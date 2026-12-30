"use server";

import pool, { rowOf, rowsOf } from "@/lib/db";
import { requireRole } from "@/lib/session";
import type { UserRow } from "@/lib/types";

export async function getUsers(): Promise<UserRow[]> {
  await requireRole("admin");
  const [rows] = await pool.execute(
    "SELECT id, nama, email, role, is_active, created_at FROM users ORDER BY created_at DESC"
  );
  return rowsOf<UserRow>(rows);
}

export async function getUserById(id: string): Promise<UserRow | undefined> {
  await requireRole("admin");
  const [rows] = await pool.execute(
    "SELECT id, nama, email, role, is_active FROM users WHERE id = ?",
    [id]
  );
  return rowOf<UserRow>(rows);
}
