import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

const prisma = new PrismaClient();

async function main() {
  try {
    const ddl = [
      `ALTER TABLE "gate_pass_tokens" ADD COLUMN IF NOT EXISTS "tenant_id" uuid`,
      `CREATE INDEX IF NOT EXISTS "gate_pass_tokens_tenant_id_idx" ON "gate_pass_tokens" ("tenant_id")`,
      `ALTER TABLE "push_subscriptions" ADD COLUMN IF NOT EXISTS "tenant_id" uuid`,
      `CREATE INDEX IF NOT EXISTS "push_subscriptions_tenant_id_idx" ON "push_subscriptions" ("tenant_id")`,
      `CREATE INDEX IF NOT EXISTS "push_subscriptions_tenant_id_user_id_user_type_idx" ON "push_subscriptions" ("tenant_id", "user_id", "user_type")`,
      `ALTER TABLE "admin_audit_logs" ADD COLUMN IF NOT EXISTS "tenant_id" uuid`,
      `CREATE INDEX IF NOT EXISTS "admin_audit_logs_tenant_id_idx" ON "admin_audit_logs" ("tenant_id")`,
      `CREATE INDEX IF NOT EXISTS "admin_audit_logs_tenant_slug_idx" ON "admin_audit_logs" ("tenant_slug")`,
    ];

    for (const stmt of ddl) {
      await prisma.$executeRawUnsafe(stmt);
      console.log("OK:", stmt);
    }

    const rlsTables = [
      "students",
      "hostels",
      "admin_settings",
      "attendance",
      "gate_passes",
      "notifications",
      "field_enforcement",
      "push_subscriptions",
      "admin_audit_logs",
    ];

    for (const tbl of rlsTables) {
      await prisma.$executeRawUnsafe(`ALTER TABLE "${tbl}" ENABLE ROW LEVEL SECURITY`);
      await prisma.$executeRawUnsafe(`DROP POLICY IF EXISTS tenant_isolation ON "${tbl}"`);
      await prisma.$executeRawUnsafe(
        `CREATE POLICY tenant_isolation ON "${tbl}" ` +
          `USING (COALESCE(current_setting('app.current_tenant_id', true), '') = '' OR tenant_id::text = current_setting('app.current_tenant_id', true)) ` +
          `WITH CHECK (COALESCE(current_setting('app.current_tenant_id', true), '') = '' OR tenant_id::text = current_setting('app.current_tenant_id', true))`
      );
      console.log("RLS_ENABLED:", tbl);
    }

    await prisma.$executeRawUnsafe(
      `UPDATE "admin_audit_logs" a SET tenant_id = t.id FROM "tenants" t WHERE a.tenant_id IS NULL AND LOWER(COALESCE(a.tenant_slug, '')) = LOWER(t.slug)`
    );
    await prisma.$executeRawUnsafe(
      `UPDATE "push_subscriptions" p SET tenant_id = s.tenant_id FROM "students" s WHERE p.tenant_id IS NULL AND (p.user_id = s._id OR p.user_id = s.phone_number)`
    );

    const ogi = await prisma.tenant.findUnique({ where: { slug: "ogi" }, select: { id: true } });
    if (ogi) {
      await prisma.$executeRawUnsafe(
        `UPDATE "push_subscriptions" SET tenant_id = '${ogi.id}'::uuid WHERE tenant_id IS NULL`
      );
      await prisma.$executeRawUnsafe(
        `UPDATE "admin_audit_logs" SET tenant_id = '${ogi.id}'::uuid, tenant_slug = COALESCE(tenant_slug, 'ogi') WHERE tenant_id IS NULL`
      );
    }

    const roleInfo = await prisma.$queryRawUnsafe(
      `SELECT current_user, usesuper FROM pg_user WHERE usename = current_user`
    );
    console.log("DB_USER:", roleInfo);
    console.log("MIGRATION_COMPLETE");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("MIGRATION_FAILED:", err);
  process.exit(1);
});
