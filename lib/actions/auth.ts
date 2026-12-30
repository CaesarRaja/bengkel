"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import pool, { rowOf } from "@/lib/db";
import { signToken, hashPassword, comparePassword, type UserPayload } from "@/lib/auth";
import { isDuplicateKeyError } from "@/lib/db-errors";
import { requireRole, type Role } from "@/lib/session";
import { requireEmail, requireText } from "@/lib/validation";
import type { CountRow, UserAuthRow } from "@/lib/types";

const VALID_ROLES: Role[] = ["admin", "kasir", "mekanik", "customer"];

function isValidRole(role: string): role is Role {
  return (VALID_ROLES as string[]).includes(role);
}

export async function login(_prev: unknown, formData: FormData) {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");

  if (!email || !password) {
    return { error: "Email dan password wajib diisi" };
  }

  const [rows] = await pool.execute(
    "SELECT id, nama, email, password_hash, role, is_active FROM users WHERE email = ?",
    [email]
  );
  const user = rowOf<UserAuthRow>(rows);

  if (!user) {
    return { error: "Email atau password salah" };
  }

  if (!user.is_active) {
    return { error: "Akun telah dinonaktifkan" };
  }

  const valid = await comparePassword(password, user.password_hash);
  if (!valid) {
    return { error: "Email atau password salah" };
  }

  const payload: UserPayload = {
    id: user.id,
    nama: user.nama,
    email: user.email,
    role: user.role,
  };

  const token = await signToken(payload);
  const cookieStore = await cookies();
  cookieStore.set("session", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 8 * 60 * 60,
    path: "/",
  });

  if (user.role === "customer") {
    redirect("/customer");
  } else {
    redirect("/dashboard");
  }
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete("session");
  redirect("/login");
}

export async function createUser(formData: FormData) {
  await requireRole("admin");

  let nama: string;
  let email: string;
  const password = String(formData.get("password") || "");
  const role = String(formData.get("role") || "");

  try {
    nama = requireText(formData.get("nama"), "Nama", 100);
    email = requireEmail(formData.get("email"));
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Data user belum lengkap" };
  }
  if (!password || !role) return { error: "Data user belum lengkap" };
  if (password.length < 6) return { error: "Password minimal 6 karakter" };
  if (!isValidRole(role)) return { error: "Role tidak valid" };

  const id = crypto.randomUUID();
  const password_hash = await hashPassword(password);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.execute(
      "INSERT INTO users (id, nama, email, password_hash, role) VALUES (?, ?, ?, ?, ?)",
      [id, nama, email, password_hash, role]
    );

    if (role === "customer") {
      await conn.execute(
        "INSERT INTO customers (id, user_id, no_telepon, alamat) VALUES (?, ?, '', NULL)",
        [crypto.randomUUID(), id]
      );
    } else if (role === "mekanik") {
      await conn.execute(
        "INSERT INTO mechanics (id, user_id) VALUES (?, ?)",
        [crypto.randomUUID(), id]
      );
    }

    await conn.commit();
    return { success: true as const };
  } catch (err) {
    await conn.rollback();
    return {
      error: isDuplicateKeyError(err) ? "Email sudah terdaftar" : "Gagal menambahkan user",
    };
  } finally {
    conn.release();
  }
}

export async function updateUser(formData: FormData) {
  await requireRole("admin");

  const id = String(formData.get("id") || "");
  const role = String(formData.get("role") || "");
  const isActive = formData.get("is_active") === "1";
  const password = String(formData.get("password") || "");

  let nama: string;
  let email: string;
  try {
    nama = requireText(formData.get("nama"), "Nama", 100);
    email = requireEmail(formData.get("email"));
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Data user belum lengkap" };
  }
  if (!id || !role) return { error: "Data user belum lengkap" };
  if (!isValidRole(role)) return { error: "Role tidak valid" };
  if (password && password.length < 6) return { error: "Password minimal 6 karakter" };

  const password_hash = password ? await hashPassword(password) : null;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.execute(
      "SELECT id, role FROM users WHERE id = ? FOR UPDATE",
      [id]
    );
    const existing = rowOf<{ id: string; role: Role }>(rows);
    if (!existing) {
      await conn.rollback();
      return { error: "User tidak ditemukan" };
    }

    if (password_hash) {
      await conn.execute(
        "UPDATE users SET nama = ?, email = ?, password_hash = ?, role = ?, is_active = ? WHERE id = ?",
        [nama, email, password_hash, role, isActive, id]
      );
    } else {
      await conn.execute(
        "UPDATE users SET nama = ?, email = ?, role = ?, is_active = ? WHERE id = ?",
        [nama, email, role, isActive, id]
      );
    }

    // Sinkronkan record customers / mechanics sesuai role baru
    if (role === "customer") {
      const [cust] = await conn.execute(
        "SELECT id, deleted_at FROM customers WHERE user_id = ? FOR UPDATE",
        [id]
      );
      const customer = rowOf<{ id: string; deleted_at: string | Date | null }>(cust);
      if (!customer) {
        await conn.execute(
          "INSERT INTO customers (id, user_id, no_telepon, alamat) VALUES (?, ?, '', NULL)",
          [crypto.randomUUID(), id]
        );
      } else if (customer.deleted_at) {
        await conn.execute("UPDATE customers SET deleted_at = NULL WHERE id = ?", [customer.id]);
      }
    } else if (role === "mekanik") {
      const [mech] = await conn.execute(
        "SELECT id FROM mechanics WHERE user_id = ? FOR UPDATE",
        [id]
      );
      if (!rowOf<{ id: string }>(mech)) {
        await conn.execute(
          "INSERT INTO mechanics (id, user_id) VALUES (?, ?)",
          [crypto.randomUUID(), id]
        );
      }
    }

    await conn.commit();
    revalidatePath("/dashboard/users");
    return { success: true as const };
  } catch (err) {
    await conn.rollback();
    return {
      error: isDuplicateKeyError(err) ? "Email sudah terdaftar" : "Gagal memperbarui user",
    };
  } finally {
    conn.release();
  }
}

export async function signup(_prev: unknown, formData: FormData) {
  const password = String(formData.get("password") || "");
  const alamat = String(formData.get("alamat") || "");

  let nama: string;
  let email: string;
  let no_telepon: string;
  try {
    nama = requireText(formData.get("nama"), "Nama", 100);
    email = requireEmail(formData.get("email"));
    no_telepon = requireText(formData.get("no_telepon"), "No telepon", 20);
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Data pendaftaran belum lengkap" };
  }

  if (!password) {
    return { error: "Password wajib diisi" };
  }
  if (password.length < 6) {
    return { error: "Password minimal 6 karakter" };
  }

  const userId = crypto.randomUUID();
  const password_hash = await hashPassword(password);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.execute(
      "INSERT INTO users (id, nama, email, password_hash, role) VALUES (?, ?, ?, ?, 'customer')",
      [userId, nama, email, password_hash]
    );
    await conn.execute(
      "INSERT INTO customers (id, user_id, no_telepon, alamat) VALUES (?, ?, ?, ?)",
      [crypto.randomUUID(), userId, no_telepon, alamat.trim() || null]
    );
    await conn.commit();
    return { success: true as const };
  } catch (err) {
    await conn.rollback();
    if (isDuplicateKeyError(err)) {
      return { error: "Email sudah terdaftar" };
    }
    return { error: "Gagal mendaftar. Silakan coba lagi." };
  } finally {
    conn.release();
  }
}

export async function deleteUser(id: string) {
  const session = await requireRole("admin");

  if (id === session.id) {
    redirect(`/dashboard/users?error=${encodeURIComponent("Tidak dapat menghapus akun sendiri")}`);
  }

  const [targetRows] = await pool.execute(
    "SELECT id, role, is_active FROM users WHERE id = ?",
    [id]
  );
  const target = rowOf<{ id: string; role: Role; is_active: number | boolean }>(targetRows);
  if (!target) {
    redirect(`/dashboard/users?error=${encodeURIComponent("User tidak ditemukan")}`);
  }

  if (target.role === "admin" && target.is_active) {
    const [admins] = await pool.execute(
      "SELECT COUNT(*) AS cnt FROM users WHERE role = 'admin' AND is_active = 1"
    );
    if (Number(rowOf<CountRow>(admins)?.cnt ?? 0) <= 1) {
      redirect(`/dashboard/users?error=${encodeURIComponent("Tidak dapat menghapus admin aktif terakhir")}`);
    }
  }

  try {
    await pool.execute("DELETE FROM users WHERE id = ?", [id]);
  } catch {
    redirect(`/dashboard/users?error=${encodeURIComponent("User tidak dapat dihapus karena masih memiliki data terkait")}`);
  }
  revalidatePath("/dashboard/users");
  redirect("/dashboard/users?success=User berhasil dihapus");
}
