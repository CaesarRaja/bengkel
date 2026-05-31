"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import pool from "@/lib/db";
import { getSession, hashPassword } from "@/lib/auth";

export async function getCustomerProfile() {
  const session = await getSession();
  if (!session || session.role !== "customer") return null;

  const [rows] = await pool.execute(
    `SELECT c.id, c.no_telepon, c.alamat, c.created_at,
            u.nama, u.email
     FROM customers c
     JOIN users u ON u.id = c.user_id
     WHERE c.user_id = ?`,
    [session.id]
  );
  return (rows as any[])[0] || null;
}

export async function updateCustomerProfile(formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== "customer") { redirect("/login"); return; }

  const nama = formData.get("nama") as string;
  const email = formData.get("email") as string;
  const no_telepon = formData.get("no_telepon") as string;
  const alamat = formData.get("alamat") as string;
  const password = formData.get("password") as string;

  if (!nama || !email) { redirect("/customer"); return; }

  try {
    if (password) {
      const password_hash = await hashPassword(password);
      await pool.execute(
        "UPDATE users SET nama = ?, email = ?, password_hash = ? WHERE id = ?",
        [nama, email, password_hash, session.id]
      );
    } else {
      await pool.execute(
        "UPDATE users SET nama = ?, email = ? WHERE id = ?",
        [nama, email, session.id]
      );
    }

    await pool.execute(
      "INSERT INTO customers (id, user_id, no_telepon, alamat) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE no_telepon = VALUES(no_telepon), alamat = VALUES(alamat)",
      [crypto.randomUUID(), session.id, no_telepon || "", alamat || null]
    );

    revalidatePath("/customer");
    redirect("/customer?success=Profil berhasil diperbarui");
  } catch {
    redirect("/customer");
  }
}

export async function getAvailableServices() {
  const [rows] = await pool.execute(
    "SELECT id, nama_layanan, kategori, harga_dasar, estimasi_durasi_menit FROM service_types WHERE is_active = 1 ORDER BY nama_layanan"
  );
  return rows as any[];
}

export async function createCustomerWorkOrder(formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== "customer") { redirect("/login"); return; }

  const vehicle_id = formData.get("vehicle_id") as string;
  const service_type_id = formData.get("service_type_id") as string;
  const keluhan = formData.get("keluhan") as string;

  if (!vehicle_id || !service_type_id) { redirect("/customer"); return; }

  const [cust] = await pool.execute(
    "SELECT id FROM customers WHERE user_id = ?",
    [session.id]
  );
  const customer = (cust as any[])[0];
  if (!customer) { redirect("/customer"); return; }

  const [st] = await pool.execute(
    "SELECT harga_dasar FROM service_types WHERE id = ? AND is_active = 1",
    [service_type_id]
  );
  const serviceType = (st as any[])[0];
  if (!serviceType) { redirect("/customer"); return; }

  const [woRows] = await pool.execute("SELECT COUNT(*) AS cnt FROM work_orders");
  const nextNo = String((woRows as any[])[0].cnt + 1).padStart(4, "0");
  const no_wo = `WO-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${nextNo}`;

  const woId = crypto.randomUUID();
  await pool.execute(
    `INSERT INTO work_orders (id, no_wo, vehicle_id, status, keluhan_customer, total_biaya_jasa, total_akhir)
     VALUES (?, ?, ?, 'pending', ?, ?, ?)`,
    [woId, no_wo, vehicle_id, keluhan || null, Number(serviceType.harga_dasar), Number(serviceType.harga_dasar)]
  );

  const wsId = crypto.randomUUID();
  await pool.execute(
    `INSERT INTO wo_services (id, wo_id, service_type_id, harga_satuan, qty, subtotal)
     VALUES (?, ?, ?, ?, 1, ?)`,
    [wsId, woId, service_type_id, Number(serviceType.harga_dasar), Number(serviceType.harga_dasar)]
  );

  revalidatePath("/customer");
  redirect("/customer?success=Permintaan servis berhasil dikirim");
}

export async function getCustomerVehicles() {
  const session = await getSession();
  if (!session || session.role !== "customer") return [];

  const [rows] = await pool.execute(
    `SELECT v.* FROM vehicles v
     JOIN customers c ON c.id = v.customer_id
     WHERE c.user_id = ?
     ORDER BY v.created_at DESC`,
    [session.id]
  );
  return rows as any[];
}

export async function getCustomerWorkOrders() {
  const session = await getSession();
  if (!session || session.role !== "customer") return [];

  const [rows] = await pool.execute(
    `SELECT wo.*, v.no_polisi, v.merek, v.model
     FROM work_orders wo
     JOIN vehicles v ON v.id = wo.vehicle_id
     JOIN customers c ON c.id = v.customer_id
     WHERE c.user_id = ?
     ORDER BY wo.created_at DESC`,
    [session.id]
  );
  return rows as any[];
}

export async function getCustomerBookings() {
  const session = await getSession();
  if (!session || session.role !== "customer") return [];

  const [rows] = await pool.execute(
    `SELECT b.*, v.no_polisi, v.merek, v.model
     FROM bookings b
     JOIN vehicles v ON v.id = b.vehicle_id
     JOIN customers c ON c.id = b.customer_id
     WHERE c.user_id = ?
     ORDER BY b.tgl_booking DESC`,
    [session.id]
  );
  return rows as any[];
}

export async function createCustomerVehicle(formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== "customer") { redirect("/login"); return; }

  const [cust] = await pool.execute(
    "SELECT id FROM customers WHERE user_id = ?",
    [session.id]
  );
  const customer = (cust as any[])[0];
  if (!customer) { redirect("/customer"); return; }

  const id = crypto.randomUUID();
  await pool.execute(
    `INSERT INTO vehicles (id, customer_id, merek, model, tahun, no_polisi, warna)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, customer.id, formData.get("merek"), formData.get("model"), Number(formData.get("tahun")) || null, formData.get("no_polisi"), formData.get("warna") || null]
  );

  revalidatePath("/customer");
  redirect("/customer?success=Kendaraan berhasil ditambahkan");
}

export async function createCustomerBooking(_prev: unknown, formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== "customer") return { error: "Unauthorized" };

  const vehicle_id = formData.get("vehicle_id") as string;
  const tgl_booking = formData.get("tgl_booking") as string;
  const keluhan_awal = formData.get("keluhan_awal") as string;

  if (!vehicle_id || !tgl_booking) {
    return { error: "Kendaraan dan jadwal booking wajib diisi" };
  }

  const [cust] = await pool.execute(
    "SELECT id FROM customers WHERE user_id = ?",
    [session.id]
  );
  const customer = (cust as any[])[0];
  if (!customer) return { error: "Customer not found" };

  const id = crypto.randomUUID();
  await pool.execute(
    `INSERT INTO bookings (id, customer_id, vehicle_id, tgl_booking, keluhan_awal, status_booking)
     VALUES (?, ?, ?, ?, ?, 'pending')`,
    [id, customer.id, vehicle_id, tgl_booking, keluhan_awal || null]
  );

  return { success: true };
}
