import type { PoolConnection } from "mysql2/promise";
import { rowOf, rowsOf } from "@/lib/db";

function dateCode() {
  return new Date().toISOString().slice(0, 10).replace(/-/g, "");
}

/**
 * Menaikkan counter bernama secara atomik pada koneksi yang sama.
 * Menggunakan trik LAST_INSERT_ID agar aman dipanggil bersamaan.
 */
async function nextSequence(conn: PoolConnection, name: string): Promise<number> {
  await conn.execute(
    "INSERT INTO sequences (name, value) VALUES (?, LAST_INSERT_ID(1)) ON DUPLICATE KEY UPDATE value = LAST_INSERT_ID(value + 1)",
    [name]
  );
  const [rows] = await conn.execute("SELECT LAST_INSERT_ID() AS value");
  const row = rowOf<{ value: number | string }>(rows);
  return Number(row?.value ?? 0);
}

async function generateNumber(
  conn: PoolConnection,
  kind: "WO" | "INV",
  table: "work_orders" | "transactions",
  column: "no_wo" | "no_invoice"
): Promise<string> {
  const date = dateCode();
  for (let attempt = 0; attempt < 1000; attempt++) {
    const value = await nextSequence(conn, `${kind}-${date}`);
    const candidate = `${kind}-${date}-${String(value).padStart(4, "0")}`;

    // Lewati nomor yang sudah terpakai (mis. data lama sebelum ada counter)
    const [exists] = await conn.execute(
      `SELECT 1 FROM ${table} WHERE ${column} = ? LIMIT 1`,
      [candidate]
    );
    if (rowsOf<{ 1: number }>(exists).length === 0) return candidate;
  }
  throw new Error(`Gagal membuat nomor ${kind}`);
}

export async function nextWorkOrderNumber(conn: PoolConnection): Promise<string> {
  return generateNumber(conn, "WO", "work_orders", "no_wo");
}

export async function nextInvoiceNumber(conn: PoolConnection): Promise<string> {
  return generateNumber(conn, "INV", "transactions", "no_invoice");
}
