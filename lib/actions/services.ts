"use server";

import { revalidatePath } from "next/cache";
import pool, { rowOf, rowsOf } from "@/lib/db";
import { requireRole, requireStaff } from "@/lib/session";
import { optionalNumber, optionalText, requireNumber, requireText } from "@/lib/validation";
import type { CountRow, ServiceTypeRow } from "@/lib/types";

export async function getServiceTypes(): Promise<ServiceTypeRow[]> {
  await requireStaff();
  const [rows] = await pool.execute(
    "SELECT * FROM service_types ORDER BY nama_layanan ASC"
  );
  return rowsOf<ServiceTypeRow>(rows);
}

export async function createServiceType(data: {
  nama_layanan: string;
  kategori?: string;
  harga_dasar: number | string;
  estimasi_durasi_menit?: number | string;
}) {
  await requireRole("admin");
  const nama = requireText(data.nama_layanan, "Nama layanan", 100);
  const kategori = optionalText(data.kategori, 50);
  const harga = requireNumber(data.harga_dasar, "Harga dasar", { min: 0 });
  const durasi =
    optionalNumber(data.estimasi_durasi_menit, "Estimasi durasi", { integer: true, min: 0 }) ?? 60;

  const id = crypto.randomUUID();
  await pool.execute(
    `INSERT INTO service_types (id, nama_layanan, kategori, harga_dasar, estimasi_durasi_menit)
     VALUES (?, ?, ?, ?, ?)`,
    [id, nama, kategori, harga, durasi]
  );
  return id;
}

export async function updateServiceType(id: string, data: {
  nama_layanan?: string;
  kategori?: string;
  harga_dasar?: number | string;
  estimasi_durasi_menit?: number | string;
  is_active?: boolean;
}) {
  await requireRole("admin");
  const nama = requireText(data.nama_layanan, "Nama layanan", 100);
  const kategori = optionalText(data.kategori, 50);
  const harga = requireNumber(data.harga_dasar ?? 0, "Harga dasar", { min: 0 });
  const durasi =
    optionalNumber(data.estimasi_durasi_menit, "Estimasi durasi", { integer: true, min: 0 }) ?? 60;

  await pool.execute(
    `UPDATE service_types SET nama_layanan = ?, kategori = ?, harga_dasar = ?, estimasi_durasi_menit = ?, is_active = ? WHERE id = ?`,
    [nama, kategori || "", harga, durasi, data.is_active ?? true, id]
  );
}

export async function deleteServiceType(id: string): Promise<void> {
  await requireRole("admin");
  const [used] = await pool.execute(
    "SELECT COUNT(*) AS cnt FROM wo_services WHERE service_type_id = ?",
    [id]
  );
  if (Number(rowOf<CountRow>(used)?.cnt ?? 0) > 0) {
    throw new Error("Layanan sedang digunakan pada work order, nonaktifkan saja");
  }
  await pool.execute("DELETE FROM service_types WHERE id = ?", [id]);
  revalidatePath("/dashboard/services");
}
