/**
 * Safe, Additive Backfill Script for 512-D ArcFace MobileFaceNet (w600k_mbf.onnx)
 * -------------------------------------------------------------------------------
 * - Uses persistent Python worker (scripts/arcface_mbf_worker.py) running:
 *     * InsightFace SCRFD detector + 5-pt canonical norm_crop(112x112)
 *     * HostelEaze's exact public/models/w600k_mbf.onnx (matches browser WASM!)
 * - Reads students from Railway PostgreSQL (DATABASE_URL) who have a valid Cloudflare R2
 *   profile_picture URL and empty face_descriptor_512.
 * - Updates ONLY the single column `face_descriptor_512` (never touches face_descriptor,
 *   parental numbers, tokens, device bindings, or any other student field).
 *
 * Usage:
 *   node scripts/backfill-arcface-512.mjs --dry-run --limit=5
 *   node scripts/backfill-arcface-512.mjs --tenant=your-slug
 *   node scripts/backfill-arcface-512.mjs
 */

import path from "path";
import readline from "readline";
import { spawn } from "child_process";
import { fileURLToPath } from "url";
import { createRequire } from "module";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
dotenv.config({ path: path.join(ROOT, ".env.local") });
dotenv.config({ path: path.join(ROOT, ".env") });

// Support Railway external TLS proxy when sslmode=require is in DATABASE_URL
process.env.NODE_TLS_REJECT_UNAUTHORIZED = process.env.NODE_TLS_REJECT_UNAUTHORIZED || "0";

const require = createRequire(import.meta.url);
const { Pool } = require("pg");

function parseArgs(argv) {
  const opts = { dryRun: false, force: false, limit: 0, tenant: null };
  for (const arg of argv) {
    if (arg === "--dry-run") opts.dryRun = true;
    else if (arg === "--force") opts.force = true;
    else if (arg.startsWith("--limit=")) opts.limit = Math.max(0, Number(arg.slice(8)) || 0);
    else if (arg.startsWith("--tenant=")) opts.tenant = arg.slice(9).trim().toLowerCase() || null;
  }
  return opts;
}

function startPythonWorker() {
  const workerPath = path.join(__dirname, "arcface_mbf_worker.py");
  const proc = spawn("python", [workerPath], {
    stdio: ["pipe", "pipe", "pipe"],
  });

  const rl = readline.createInterface({ input: proc.stdout });
  const queue = [];
  let closed = false;

  rl.on("line", (line) => {
    const waiter = queue.shift();
    if (waiter) {
      try {
        waiter.resolve(JSON.parse(line));
      } catch (e) {
        waiter.reject(new Error(`Invalid JSON from worker: ${line.slice(0, 120)}`));
      }
    }
  });

  proc.stderr.on("data", (chunk) => {
    const txt = chunk.toString().trim();
    if (txt && !txt.includes("Applied providers") && !txt.includes("find model") && !txt.includes("set det-size")) {
      // Suppress verbose InsightFace init chatter; surface real errors only
      if (/error|exception|traceback/i.test(txt)) {
        console.error("[py-worker]", txt);
      }
    }
  });

  proc.on("close", (code) => {
    closed = true;
    while (queue.length > 0) {
      queue.shift().reject(new Error(`Python worker exited unexpectedly (code ${code})`));
    }
  });

  const nextResponse = () =>
    new Promise((resolve, reject) => {
      if (closed) return reject(new Error("Python worker is closed"));
      queue.push({ resolve, reject });
    });

  const send = async (payload) => {
    const wait = nextResponse();
    proc.stdin.write(JSON.stringify(payload) + "\n");
    return wait;
  };

  const close = () => {
    try {
      proc.stdin.write(JSON.stringify({ cmd: "quit" }) + "\n");
      proc.stdin.end();
    } catch {}
  };

  return { waitReady: nextResponse, send, close };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error("Missing DATABASE_URL in environment.");
    process.exit(1);
  }

  const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });
  const worker = startPythonWorker();

  try {
    const colCheck = await pool.query(`
      SELECT column_name FROM information_schema.columns
      WHERE table_name = 'students' AND column_name = 'face_descriptor_512'
    `);
    if (colCheck.rowCount === 0) {
      console.error("Column face_descriptor_512 does not exist yet. Run add_face_descriptor_512.sql first.");
      process.exit(1);
    }

    console.log("Starting InsightFace SCRFD + w600k_mbf.onnx Python worker...");
    const ready = await worker.waitReady();
    if (!ready?.ready) {
      throw new Error("Python worker did not report ready");
    }
    console.log("Worker ready!");

    const params = [];
    const clauses = ["s.profile_picture IS NOT NULL", "length(s.profile_picture) > 20"];
    if (!opts.force) {
      clauses.push("(s.face_descriptor_512 IS NULL OR array_length(s.face_descriptor_512, 1) IS DISTINCT FROM 512)");
    }
    if (opts.tenant) {
      params.push(opts.tenant);
      clauses.push(`lower(t.slug) = $${params.length}`);
    }
    let limitSql = "";
    if (opts.limit > 0) {
      params.push(opts.limit);
      limitSql = `LIMIT $${params.length}`;
    }

    const query = `
      SELECT s._id AS id, s.registration_id, s.name, s.profile_picture
      FROM students s
      LEFT JOIN tenants t ON t.id = s.tenant_id
      WHERE ${clauses.join(" AND ")}
      ORDER BY s.created_at ASC
      ${limitSql}
    `;
    const { rows } = await pool.query(query, params);
    console.log(`Found ${rows.length} student(s) to process (dryRun=${opts.dryRun}, force=${opts.force}).`);

    let okCount = 0;
    let skipCount = 0;
    let failCount = 0;
    const t0 = Date.now();
    const BATCH = 10;

    async function fetchAsDataUrl(url) {
      if (!url || url.startsWith("data:")) return url;
      const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      return `data:image/jpeg;base64,${buf.toString("base64")}`;
    }

    for (let start = 0; start < rows.length; start += BATCH) {
      const slice = rows.slice(start, start + BATCH);
      const fetched = await Promise.all(
        slice.map(async (row) => {
          try {
            const dataUrl = await fetchAsDataUrl(row.profile_picture);
            return { row, dataUrl, err: null };
          } catch (err) {
            return { row, dataUrl: null, err };
          }
        })
      );

      const writes = [];
      for (let j = 0; j < fetched.length; j++) {
        const i = start + j;
        const { row, dataUrl, err } = fetched[j];
        const label = `[${i + 1}/${rows.length}] ${row.registration_id || row.id} (${row.name})`;
        if (err || !dataUrl) {
          console.warn(`${label} -> SKIP (download: ${err?.message || "empty"})`);
          skipCount++;
          continue;
        }
        try {
          const resp = await worker.send({ dataUrl });
          if (!resp?.ok || !Array.isArray(resp.vec512) || resp.vec512.length !== 512) {
            console.warn(`${label} -> SKIP (${resp?.reason || "invalid_output"})`);
            skipCount++;
            continue;
          }
          if (!opts.dryRun) {
            // STRICTLY updates only face_descriptor_512
            writes.push(
              pool.query(`UPDATE students SET face_descriptor_512 = $2 WHERE _id = $1`, [row.id, resp.vec512])
            );
          }
          okCount++;
        } catch (wErr) {
          failCount++;
          console.error(`${label} -> ERROR: ${wErr?.message || wErr}`);
        }
      }
      if (writes.length > 0) await Promise.all(writes);
      const done = Math.min(rows.length, start + slice.length);
      if (rows.length <= 25 || done % 50 === 0 || done === rows.length) {
        const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
        console.log(`Progress ${done}/${rows.length} -> ok=${okCount}, skipped=${skipCount}, failed=${failCount} (${elapsed}s)`);
      }
    }

    const totalSec = ((Date.now() - t0) / 1000).toFixed(1);
    console.log(`\nDone in ${totalSec}s. ok=${okCount}, skipped=${skipCount}, failed=${failCount}`);
  } finally {
    worker.close();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Backfill failed:", err);
  process.exit(1);
});
