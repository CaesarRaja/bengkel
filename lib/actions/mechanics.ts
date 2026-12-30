"use server";

import pool, { rowsOf } from "@/lib/db";
import { requireRole } from "@/lib/session";
import type { MechanicRow } from "@/lib/types";

export async function getMechanics(): Promise<MechanicRow[]> {
  await requireRole("admin", "kasir");
  const [rows] = await pool.execute(`
    SELECT m.*, COALESCE(u.nama, CONCAT('Mekanik ', LEFT(m.id, 8))) AS nama, u.email
    FROM mechanics m
    LEFT JOIN users u ON u.id = m.user_id
    WHERE m.user_id IS NULL OR (u.role = 'mekanik' AND u.is_active = 1)
    ORDER BY nama ASC
  `);
  return rowsOf<MechanicRow>(rows);
}
