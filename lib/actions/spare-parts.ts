"use server";

import { revalidatePath } from "next/cache";
import pool, { rowOf, rowsOf } from "@/lib/db";
import { requireRole, requireStaff } from "@/lib/session";
import { optionalNumber, optionalText, requireNumber, requireText } from "@/lib/validation";
import type { CountRow, SparePartRow } from "@/lib/types";

export async function getSpareParts(): Promise<SparePartRow[]> {
  await requireStaff();
  const [rows] = await pool.execute(
    "SELECT * FROM spare_parts ORDER BY nama_part ASC"
  );
  return rowsOf<SparePartRow>(rows);
}

export async function createSparePart(data: {
  nama_part: string;
  kode_part: string;
  merk?: string;
  harga_beli: number | string;
  harga_jual: number | string;
  stok: number | string;
  stok_minimum?: number | string;
}) {
  await requireRole("admin");
  const nama = requireText(data.nama_part, "Nama part", 150);
  const kode = requireText(data.kode_part, "Kode part", 30).toUpperCase();
  const merk = optionalText(data.merk, 50);
  const hargaBeli = requireNumber(data.harga_beli, "Harga beli", { min: 0 });
  const hargaJual = requireNumber(data.harga_jual, "Harga jual", { min: 0 });
  const stok = requireNumber(data.stok, "Stok", { integer: true, min: 0 });
  const stokMinimum =
    optionalNumber(data.stok_minimum, "Stok minimum", { integer: true, min: 0 }) ?? 1;

  const id = crypto.randomUUID();
  await pool.execute(
    `INSERT INTO spare_parts (id, nama_part, kode_part, merk, harga_beli, harga_jual, stok, stok_minimum)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, nama, kode, merk, hargaBeli, hargaJual, stok, stokMinimum]
  );
  return id;
}

export async function updateSparePart(id: string, data: {
  nama_part?: string;
  merk?: string;
  harga_beli?: number | string;
  harga_jual?: number | string;
  stok?: number | string;
  stok_minimum?: number | string;
}) {
  await requireRole("admin");
  const nama = requireText(data.nama_part, "Nama part", 150);
  const merk = optionalText(data.merk, 50);
  const hargaBeli = requireNumber(data.harga_beli, "Harga beli", { min: 0 });
  const hargaJual = requireNumber(data.harga_jual, "Harga jual", { min: 0 });
  const stok = requireNumber(data.stok, "Stok", { integer: true, min: 0 });
  const stokMinimum = requireNumber(data.stok_minimum, "Stok minimum", { integer: true, min: 0 });

  await pool.execute(
    `UPDATE spare_parts SET nama_part = ?, merk = ?, harga_beli = ?, harga_jual = ?, stok = ?, stok_minimum = ? WHERE id = ?`,
    [nama, merk, hargaBeli, hargaJual, stok, stokMinimum, id]
  );
}

export async function deleteSparePart(id: string): Promise<void> {
  await requireRole("admin");
  const [used] = await pool.execute(
    "SELECT COUNT(*) AS cnt FROM wo_spare_parts WHERE spare_part_id = ?",
    [id]
  );
  if (Number(rowOf<CountRow>(used)?.cnt ?? 0) > 0) {
    throw new Error("Spare part sedang digunakan pada work order");
  }
  await pool.execute("DELETE FROM spare_parts WHERE id = ?", [id]);
  revalidatePath("/dashboard/spare-parts");
}
