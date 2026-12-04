import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

const prisma = new PrismaClient();

function formatCode(num) {
  return `HLZ-${String(num).padStart(4, "0")}`;
}

async function main() {
  try {
    await prisma.$executeRawUnsafe(`ALTER TABLE "tenants" ADD COLUMN IF NOT EXISTS "campus_code" text`);
    await prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "tenants_campus_code_key" ON "tenants" ("campus_code")`);
    await prisma.$executeRawUnsafe(`CREATE SEQUENCE IF NOT EXISTS "hlz_campus_code_seq" START WITH 1 INCREMENT BY 1`);

    const tenants = await prisma.$queryRawUnsafe(`
      SELECT id, slug, campus_code, created_at
      FROM "tenants"
      ORDER BY CASE WHEN LOWER(slug) = 'ogi' THEN 0 ELSE 1 END, created_at ASC
    `);

    const usedCodes = new Set();
    let maxAssigned = 0;

    for (const t of tenants) {
      if (t.campus_code) {
        usedCodes.add(t.campus_code);
        const m = String(t.campus_code).match(/^HLZ-(\d+)$/);
        if (m) maxAssigned = Math.max(maxAssigned, Number(m[1]));
      }
    }

    let nextNum = 1;
    const ogi = tenants.find((t) => String(t.slug || "").toLowerCase() === "ogi");
    if (ogi && !ogi.campus_code && !usedCodes.has("HLZ-0001")) {
      await prisma.$executeRawUnsafe(`UPDATE "tenants" SET campus_code = 'HLZ-0001' WHERE id = $1::uuid`, ogi.id);
      usedCodes.add("HLZ-0001");
      maxAssigned = Math.max(maxAssigned, 1);
      console.log(`Assigned HLZ-0001 to OGI (${ogi.id})`);
    }

    for (const t of tenants) {
      if (t.campus_code || (ogi && t.id === ogi.id)) continue;
      while (usedCodes.has(formatCode(nextNum))) {
        nextNum++;
      }
      const code = formatCode(nextNum);
      await prisma.$executeRawUnsafe(`UPDATE "tenants" SET campus_code = $1 WHERE id = $2::uuid`, code, t.id);
      usedCodes.add(code);
      maxAssigned = Math.max(maxAssigned, nextNum);
      console.log(`Assigned ${code} to ${t.slug} (${t.id})`);
      nextNum++;
    }

    const seqVal = Math.max(1, maxAssigned);
    await prisma.$executeRawUnsafe(`SELECT setval('"hlz_campus_code_seq"', ${seqVal}, ${maxAssigned > 0 ? "true" : "false"})`);

    const finalRows = await prisma.$queryRawUnsafe(
      `SELECT slug, campus_code FROM "tenants" ORDER BY campus_code ASC`
    );
    console.log("TENANT_CAMPUS_CODES:", finalRows);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("CAMPUS_CODE_MIGRATION_FAILED:", err);
  process.exit(1);
});
