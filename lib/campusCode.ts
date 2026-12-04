import { prisma } from "./prisma";

export const CAMPUS_CODE_PREFIX = "HLZ";
export const CAMPUS_CODE_SEQUENCE = "hlz_campus_code_seq";

export function formatCampusCode(sequenceNumber: number): string {
  const safeNum = Math.max(1, Math.floor(sequenceNumber));
  return `${CAMPUS_CODE_PREFIX}-${String(safeNum).padStart(4, "0")}`;
}

/**
 * Atomically allocates the next sequential campus code (HLZ-0001, HLZ-0002, ...)
 * backed by a PostgreSQL sequence so concurrent registrations never collide.
 */
export async function allocateNextCampusCode(client: any = prisma): Promise<string> {
  await client.$executeRawUnsafe(
    `CREATE SEQUENCE IF NOT EXISTS "${CAMPUS_CODE_SEQUENCE}" START WITH 1 INCREMENT BY 1`
  );
  const rows: Array<{ val: bigint | number | string }> = await client.$queryRawUnsafe(
    `SELECT nextval('"${CAMPUS_CODE_SEQUENCE}"') AS val`
  );
  const nextVal = Number(rows?.[0]?.val || 1);
  return formatCampusCode(nextVal);
}
