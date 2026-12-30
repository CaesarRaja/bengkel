"use server";

import { revalidatePath } from "next/cache";
import pool, { rowOf, rowsOf } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { optionalNumber, optionalText, requireText } from "@/lib/validation";
import type { CountRow, VehicleRow } from "@/lib/types";

export async function getVehicles(): Promise<VehicleRow[]> {
  await requireRole("admin", "kasir");
  const [rows] = await pool.execute(`
    SELECT v.*, c.no_telepon, u.nama AS customer_nama
    FROM vehicles v
    JOIN customers c ON c.id = v.customer_id
    LEFT JOIN users u ON u.id = c.user_id
    WHERE v.deleted_at IS NULL AND c.deleted_at IS NULL
    ORDER BY v.created_at DESC
  `);
  return rowsOf<VehicleRow>(rows);
}

export async function getVehiclesByCustomer(customerId: string): Promise<VehicleRow[]> {
  await requireRole("admin", "kasir");
  const [rows] = await pool.execute(
    "SELECT * FROM vehicles WHERE customer_id = ? AND deleted_at IS NULL ORDER BY created_at DESC",
    [customerId]
  );
  return rowsOf<VehicleRow>(rows);
}

export type VehicleInput = {
  customer_id: string;
  merek: string;
  model: string;
  tahun?: number | string | null;
  no_polisi: string;
  warna?: string;
  odometer_masuk?: number | string | null;
};

export async function createVehicle(data: VehicleInput) {
  await requireRole("admin", "kasir");
  const customerId = requireText(data.customer_id, "Customer");
  const merek = requireText(data.merek, "Merek", 50);
  const model = requireText(data.model, "Model", 50);
  const noPolisi = requireText(data.no_polisi, "No polisi", 15).toUpperCase();
  const tahun = optionalNumber(data.tahun, "Tahun", { integer: true, min: 0, max: 9999 });
  const warna = optionalText(data.warna, 30);
  const odometer = optionalNumber(data.odometer_masuk, "Odometer", { integer: true, min: 0 });

  const id = crypto.randomUUID();
  await pool.execute(
    `INSERT INTO vehicles (id, customer_id, merek, model, tahun, no_polisi, warna, odometer_masuk)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, customerId, merek, model, tahun, noPolisi, warna, odometer]
  );
  return id;
}

export async function updateVehicle(id: string, data: Omit<VehicleInput, "odometer_masuk">) {
  await requireRole("admin", "kasir");
  const customerId = requireText(data.customer_id, "Customer");
  const merek = requireText(data.merek, "Merek", 50);
  const model = requireText(data.model, "Model", 50);
  const noPolisi = requireText(data.no_polisi, "No polisi", 15).toUpperCase();
  const tahun = optionalNumber(data.tahun, "Tahun", { integer: true, min: 0, max: 9999 });
  const warna = optionalText(data.warna, 30);

  await pool.execute(
    `UPDATE vehicles SET customer_id = ?, merek = ?, model = ?, tahun = ?, no_polisi = ?, warna = ? WHERE id = ?`,
    [customerId, merek, model, tahun, noPolisi, warna || "", id]
  );
}

export async function deleteVehicle(id: string): Promise<void> {
  await requireRole("admin", "kasir");
  const [active] = await pool.execute(
    "SELECT COUNT(*) AS cnt FROM work_orders WHERE vehicle_id = ? AND status NOT IN ('selesai', 'diambil', 'batal')",
    [id]
  );
  if (Number(rowOf<CountRow>(active)?.cnt ?? 0) > 0) {
    throw new Error("Kendaraan masih memiliki work order aktif");
  }

  // Soft delete: riwayat work order & transaksi tetap tersimpan
  await pool.execute(
    "UPDATE vehicles SET deleted_at = NOW() WHERE id = ? AND deleted_at IS NULL",
    [id]
  );
  revalidatePath("/dashboard/vehicles");
}
