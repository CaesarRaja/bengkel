"use server";

import { revalidatePath } from "next/cache";
import pool, { rowOf, rowsOf } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { optionalText, requireText } from "@/lib/validation";
import type { CountRow, CustomerRow } from "@/lib/types";

export async function getCustomers(): Promise<CustomerRow[]> {
  await requireRole("admin", "kasir");

  const [rows] = await pool.execute(`
    SELECT id, no_telepon, alamat, created_at, nama, email, has_customer_record FROM (
      SELECT c.id, c.no_telepon, c.alamat, c.created_at, u.nama, u.email, 1 AS has_customer_record
      FROM customers c
      LEFT JOIN users u ON u.id = c.user_id
      WHERE c.deleted_at IS NULL
        AND (c.user_id IS NULL OR u.role = 'customer')
      UNION
      SELECT u.id AS id, '' AS no_telepon, NULL AS alamat, u.created_at, u.nama, u.email, 0 AS has_customer_record
      FROM users u
      WHERE u.role = 'customer'
        AND u.id NOT IN (SELECT user_id FROM customers WHERE user_id IS NOT NULL)
    ) AS all_customers
    ORDER BY created_at DESC
  `);
  return rowsOf<CustomerRow>(rows);
}

export async function getCustomerById(id: string): Promise<CustomerRow | undefined> {
  await requireRole("admin", "kasir");
  const [rows] = await pool.execute(
    `SELECT c.*, u.nama, u.email
     FROM customers c
     LEFT JOIN users u ON u.id = c.user_id
     WHERE c.id = ? AND c.deleted_at IS NULL`,
    [id]
  );
  return rowOf<CustomerRow>(rows);
}

export async function createCustomer(data: {
  user_id?: string;
  no_telepon: string;
  alamat?: string;
}) {
  await requireRole("admin", "kasir");
  const no_telepon = requireText(data.no_telepon, "No telepon", 20);
  const alamat = optionalText(data.alamat);
  const id = crypto.randomUUID();
  await pool.execute(
    "INSERT INTO customers (id, user_id, no_telepon, alamat) VALUES (?, ?, ?, ?)",
    [id, data.user_id || null, no_telepon, alamat]
  );
  return id;
}

export async function updateCustomer(id: string, data: { no_telepon?: string; alamat?: string }) {
  await requireRole("admin", "kasir");
  const no_telepon = requireText(data.no_telepon, "No telepon", 20);
  const alamat = optionalText(data.alamat);
  await pool.execute(
    "UPDATE customers SET no_telepon = ?, alamat = ? WHERE id = ?",
    [no_telepon, alamat || "", id]
  );
}

export async function deleteCustomer(id: string): Promise<void> {
  await requireRole("admin", "kasir");
  const [active] = await pool.execute(
    "SELECT COUNT(*) AS cnt FROM work_orders wo JOIN vehicles v ON v.id = wo.vehicle_id WHERE v.customer_id = ? AND wo.status NOT IN ('selesai', 'diambil', 'batal')",
    [id]
  );
  if (Number(rowOf<CountRow>(active)?.cnt ?? 0) > 0) {
    throw new Error("Customer masih memiliki work order aktif");
  }

  // Soft delete: riwayat work order & transaksi tetap tersimpan
  await pool.execute(
    "UPDATE customers SET deleted_at = NOW() WHERE id = ? AND deleted_at IS NULL",
    [id]
  );
  revalidatePath("/dashboard/customers");
}
