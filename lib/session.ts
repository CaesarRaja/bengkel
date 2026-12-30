import { cache } from "react";
import { cookies } from "next/headers";
import pool, { rowOf } from "@/lib/db";
import { verifyToken, type UserPayload } from "@/lib/auth";
import type { Role as RoleType, UserRow } from "@/lib/types";

export type Role = UserPayload["role"];
export type SessionUser = UserPayload;

/**
 * Mengembalikan user yang sedang login berdasarkan cookie `session`.
 * Token JWT diverifikasi lalu datanya diambil ulang dari database,
 * sehingga user nonaktif/terhapus langsung ditolak dan perubahan role
 * langsung berlaku tanpa menunggu token kedaluwarsa.
 */
export const getSession = cache(async (): Promise<SessionUser | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get("session")?.value;
  if (!token) return null;

  const payload = await verifyToken(token);
  if (!payload?.id) return null;

  const [rows] = await pool.execute(
    "SELECT id, nama, email, role, is_active FROM users WHERE id = ?",
    [payload.id]
  );
  const user = rowOf<UserRow>(rows);
  if (!user || !user.is_active) return null;

  return {
    id: user.id,
    nama: user.nama,
    email: user.email,
    role: user.role as RoleType,
  };
});

export async function requireUser(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  return session;
}

export async function requireRole(...roles: Role[]): Promise<SessionUser> {
  const session = await requireUser();
  if (!roles.includes(session.role)) throw new Error("Forbidden");
  return session;
}

export async function requireStaff(): Promise<SessionUser> {
  return requireRole("admin", "kasir", "mekanik");
}
