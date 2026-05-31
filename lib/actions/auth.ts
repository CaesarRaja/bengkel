"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import pool from "@/lib/db";
import { signToken, hashPassword, comparePassword, getSession } from "@/lib/auth";
import type { UserPayload } from "@/lib/auth";

export async function login(_prev: unknown, formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { error: "Email dan password wajib diisi" };
  }

  const [rows] = await pool.execute(
    "SELECT id, nama, email, password_hash, role, is_active FROM users WHERE email = ?",
    [email]
  );
  const users = rows as any[];

  if (users.length === 0) {
    return { error: "Email atau password salah" };
  }

  const user = users[0];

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
  const session = await getSession();
  if (!session || session.role !== "admin") {
    throw new Error("Unauthorized");
  }

  const nama = formData.get("nama") as string;
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const role = formData.get("role") as string;

  if (!nama || !email || !password || !role) return;

  const id = crypto.randomUUID();
  const password_hash = await hashPassword(password);

  try {
    await pool.execute(
      "INSERT INTO users (id, nama, email, password_hash, role) VALUES (?, ?, ?, ?, ?)",
      [id, nama, email, password_hash, role]
    );

    if (role === "customer") {
      await pool.execute(
        "INSERT INTO customers (id, user_id, no_telepon, alamat) VALUES (?, ?, '', NULL)",
        [crypto.randomUUID(), id]
      );
    } else if (role === "mekanik") {
      await pool.execute(
        "INSERT INTO mechanics (id, user_id) VALUES (?, ?)",
        [crypto.randomUUID(), id]
      );
    }
  } catch (_err) {
    // ignore duplicate
  }
}

export async function updateUser(formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== "admin") return;

  const id = formData.get("id") as string;
  const nama = formData.get("nama") as string;
  const email = formData.get("email") as string;
  const role = formData.get("role") as string;
  const isActive = formData.get("is_active") === "1";

  if (!id || !nama || !email || !role) return;

  const password = formData.get("password") as string;

  try {
    if (password) {
      const password_hash = await hashPassword(password);
      await pool.execute(
        "UPDATE users SET nama = ?, email = ?, password_hash = ?, role = ?, is_active = ? WHERE id = ?",
        [nama, email, password_hash, role, isActive, id]
      );
    } else {
      await pool.execute(
        "UPDATE users SET nama = ?, email = ?, role = ?, is_active = ? WHERE id = ?",
        [nama, email, role, isActive, id]
      );
    }
  } catch (_err) {
    // ignore
  }
}

export async function signup(_prev: unknown, formData: FormData) {
  const nama = formData.get("nama") as string;
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const no_telepon = formData.get("no_telepon") as string;
  const alamat = formData.get("alamat") as string;

  if (!nama || !email || !password || !no_telepon) {
    return { error: "Nama, email, password, dan no telepon wajib diisi" };
  }

  if (password.length < 6) {
    return { error: "Password minimal 6 karakter" };
  }

  const userId = crypto.randomUUID();
  const password_hash = await hashPassword(password);

  try {
    await pool.execute(
      "INSERT INTO users (id, nama, email, password_hash, role) VALUES (?, ?, ?, ?, 'customer')",
      [userId, nama, email, password_hash]
    );

    const custId = crypto.randomUUID();
    await pool.execute(
      "INSERT INTO customers (id, user_id, no_telepon, alamat) VALUES (?, ?, ?, ?)",
      [custId, userId, no_telepon, alamat || null]
    );

    return { success: true };
  } catch (err: any) {
    if (err.code === "ER_DUP_ENTRY") {
      return { error: "Email sudah terdaftar" };
    }
    return { error: "Gagal mendaftar. Silakan coba lagi." };
  }
}

export async function deleteUser(id: string) {
  const session = await getSession();
  if (!session || session.role !== "admin") return;

  try {
    await pool.execute("DELETE FROM users WHERE id = ?", [id]);
  } catch {
    // ignore
  }
  revalidatePath("/dashboard/users");
  const { redirect } = await import("next/navigation");
  redirect("/dashboard/users?success=User berhasil dihapus");
}
