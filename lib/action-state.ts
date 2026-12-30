import { isDuplicateKeyError } from "@/lib/db-errors";

export type ActionState = { error?: string; success?: boolean } | null;

function isDatabaseError(err: unknown): boolean {
  if (typeof err !== "object" || err === null) return false;
  return "sqlMessage" in err || "sqlState" in err || "sql" in err;
}

/**
 * Mengubah error yang dilempar action menjadi pesan yang aman ditampilkan.
 * Error validasi/domain (Error biasa) memakai pesannya; error database
 * memakai pesan ramah sesuai konteks.
 */
export function getActionErrorMessage(
  err: unknown,
  fallback: string,
  duplicateMessage = "Data sudah terdaftar"
): string {
  if (isDuplicateKeyError(err)) return duplicateMessage;
  if (err instanceof Error && err.message && !isDatabaseError(err)) {
    return err.message;
  }
  return fallback;
}
