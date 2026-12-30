"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import pool, { rowOf, rowsOf } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { isDuplicateKeyError } from "@/lib/db-errors";
import { nextWorkOrderNumber } from "@/lib/doc-number";
import { notifyMechanicOfWO, notifyRoles } from "@/lib/notify";
import { requireRole } from "@/lib/session";
import { optionalNumber, optionalText, requireEmail, requireText } from "@/lib/validation";
import type {
  BookingRow,
  CustomerProfile,
  CustomerRow,
  ServiceTypeRow,
  VehicleRow,
  WorkOrderRow,
} from "@/lib/types";

export async function getCustomerProfile(): Promise<CustomerProfile | null> {
  const session = await requireRole("customer");

  const [rows] = await pool.execute(
    `SELECT c.id, c.no_telepon, c.alamat, c.created_at,
            u.nama, u.email
     FROM customers c
     JOIN users u ON u.id = c.user_id
     WHERE c.user_id = ? AND c.deleted_at IS NULL`,
    [session.id]
  );
  return rowOf<CustomerProfile>(rows) ?? null;
}

export async function updateCustomerProfile(formData: FormData) {
  const session = await requireRole("customer");

  const password = String(formData.get("password") || "");

  let nama: string;
  let email: string;
  let no_telepon: string;
  let alamat: string | null;
  try {
    nama = requireText(formData.get("nama"), "Nama", 100);
    email = requireEmail(formData.get("email"));
    no_telepon = optionalText(formData.get("no_telepon"), 20) || "";
    alamat = optionalText(formData.get("alamat"));
  } catch (err) {
    const message = err instanceof Error ? err.message : "Data profil tidak valid";
    redirect(`/customer?modal=edit-profil&error=${encodeURIComponent(message)}`);
  }
  if (password && password.length < 6) {
    redirect(`/customer?modal=edit-profil&error=${encodeURIComponent("Password minimal 6 karakter")}`);
  }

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
      "INSERT INTO customers (id, user_id, no_telepon, alamat) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE no_telepon = VALUES(no_telepon), alamat = VALUES(alamat), deleted_at = NULL",
      [crypto.randomUUID(), session.id, no_telepon, alamat]
    );
  } catch (err) {
    const message = isDuplicateKeyError(err)
      ? "Email sudah digunakan akun lain"
      : "Gagal memperbarui profil";
    redirect(`/customer?modal=edit-profil&error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/customer");
  redirect("/customer?success=Profil berhasil diperbarui");
}

export async function getAvailableServices(): Promise<ServiceTypeRow[]> {
  await requireRole("customer");
  const [rows] = await pool.execute(
    "SELECT id, nama_layanan, kategori, harga_dasar, estimasi_durasi_menit FROM service_types WHERE is_active = 1 ORDER BY nama_layanan"
  );
  return rowsOf<ServiceTypeRow>(rows);
}

export async function createCustomerWorkOrder(formData: FormData) {
  const session = await requireRole("customer");

  const vehicle_id = String(formData.get("vehicle_id") || "");
  const service_type_id = String(formData.get("service_type_id") || "");
  const keluhan = String(formData.get("keluhan") || "");

  if (!vehicle_id || !service_type_id) {
    redirect(`/customer?modal=pesan-service&error=${encodeURIComponent("Kendaraan dan layanan wajib dipilih")}`);
  }

  const [cust] = await pool.execute(
    "SELECT id FROM customers WHERE user_id = ? AND deleted_at IS NULL",
    [session.id]
  );
  const customer = rowOf<{ id: string }>(cust);
  if (!customer) {
    redirect(`/customer?modal=pesan-service&error=${encodeURIComponent("Data customer tidak ditemukan")}`);
  }

  // Pastikan kendaraan benar-benar milik customer yang sedang login
  const [veh] = await pool.execute(
    "SELECT id FROM vehicles WHERE id = ? AND customer_id = ? AND deleted_at IS NULL",
    [vehicle_id, customer.id]
  );
  if (!rowOf<{ id: string }>(veh)) {
    redirect(`/customer?modal=pesan-service&error=${encodeURIComponent("Kendaraan tidak ditemukan")}`);
  }

  const [st] = await pool.execute(
    "SELECT harga_dasar FROM service_types WHERE id = ? AND is_active = 1",
    [service_type_id]
  );
  const serviceType = rowOf<{ harga_dasar: number | string }>(st);
  if (!serviceType) {
    redirect(`/customer?modal=pesan-service&error=${encodeURIComponent("Layanan tidak ditemukan atau tidak aktif")}`);
  }

  const price = Number(serviceType.harga_dasar);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const no_wo = await nextWorkOrderNumber(conn);
    const woId = crypto.randomUUID();
    await conn.execute(
      `INSERT INTO work_orders (id, no_wo, vehicle_id, status, keluhan_customer, total_biaya_jasa, total_akhir)
       VALUES (?, ?, ?, 'pending', ?, ?, ?)`,
      [woId, no_wo, vehicle_id, keluhan.trim() || null, price, price]
    );

    await conn.execute(
      `INSERT INTO wo_services (id, wo_id, service_type_id, harga_satuan, qty, subtotal)
       VALUES (?, ?, ?, ?, 1, ?)`,
      [crypto.randomUUID(), woId, service_type_id, price, price]
    );
    await notifyRoles(conn, ["admin", "kasir"], {
      woId,
      judul: "Permintaan servis baru",
      pesan: `Customer ${session.nama} mengajukan servis dengan nomor ${no_wo}.`,
    });
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    const message = err instanceof Error && !("sqlMessage" in err) ? err.message : "Gagal mengirim permintaan servis";
    redirect(`/customer?modal=pesan-service&error=${encodeURIComponent(message)}`);
  } finally {
    conn.release();
  }

  revalidatePath("/customer");
  redirect("/customer?success=Permintaan servis berhasil dikirim");
}

export async function getCustomerVehicles(): Promise<VehicleRow[]> {
  const session = await requireRole("customer");

  const [rows] = await pool.execute(
    `SELECT v.* FROM vehicles v
     JOIN customers c ON c.id = v.customer_id
     WHERE c.user_id = ? AND v.deleted_at IS NULL AND c.deleted_at IS NULL
     ORDER BY v.created_at DESC`,
    [session.id]
  );
  return rowsOf<VehicleRow>(rows);
}

export async function getCustomerWorkOrders(): Promise<WorkOrderRow[]> {
  const session = await requireRole("customer");

  const [rows] = await pool.execute(
    `SELECT wo.*, v.no_polisi, v.merek, v.model
     FROM work_orders wo
     JOIN vehicles v ON v.id = wo.vehicle_id
     JOIN customers c ON c.id = v.customer_id
     WHERE c.user_id = ?
     ORDER BY wo.created_at DESC`,
    [session.id]
  );
  return rowsOf<WorkOrderRow>(rows);
}

export async function getCustomerBookings(): Promise<BookingRow[]> {
  const session = await requireRole("customer");

  const [rows] = await pool.execute(
    `SELECT b.*, v.no_polisi, v.merek, v.model
     FROM bookings b
     JOIN vehicles v ON v.id = b.vehicle_id
     JOIN customers c ON c.id = b.customer_id
     WHERE c.user_id = ?
     ORDER BY b.tgl_booking DESC`,
    [session.id]
  );
  return rowsOf<BookingRow>(rows);
}

export async function createCustomerVehicle(formData: FormData) {
  const session = await requireRole("customer");

  const [cust] = await pool.execute(
    "SELECT id FROM customers WHERE user_id = ? AND deleted_at IS NULL",
    [session.id]
  );
  const customer = rowOf<CustomerRow>(cust);
  if (!customer) {
    redirect(`/customer?modal=add-vehicle&error=${encodeURIComponent("Data customer tidak ditemukan")}`);
  }

  let merek: string;
  let model: string;
  let no_polisi: string;
  let tahun: number | null;
  let warna: string | null;
  try {
    merek = requireText(formData.get("merek"), "Merek", 50);
    model = requireText(formData.get("model"), "Model", 50);
    no_polisi = requireText(formData.get("no_polisi"), "No polisi", 15).toUpperCase();
    tahun = optionalNumber(formData.get("tahun"), "Tahun", { integer: true, min: 0, max: 9999 });
    warna = optionalText(formData.get("warna"), 30);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Data kendaraan tidak valid";
    redirect(`/customer?modal=add-vehicle&error=${encodeURIComponent(message)}`);
  }

  const id = crypto.randomUUID();
  try {
    await pool.execute(
      `INSERT INTO vehicles (id, customer_id, merek, model, tahun, no_polisi, warna)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, customer.id, merek, model, tahun, no_polisi, warna]
    );
  } catch (err) {
    const message = isDuplicateKeyError(err)
      ? "Nomor polisi sudah terdaftar"
      : "Gagal menambahkan kendaraan";
    redirect(`/customer?modal=add-vehicle&error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/customer");
  redirect("/customer?success=Kendaraan berhasil ditambahkan");
}

export async function createCustomerBooking(_prev: unknown, formData: FormData) {
  const session = await requireRole("customer");

  const vehicle_id = String(formData.get("vehicle_id") || "");
  const tgl_booking = String(formData.get("tgl_booking") || "");
  const keluhan_awal = String(formData.get("keluhan_awal") || "");

  if (!vehicle_id || !tgl_booking) {
    return { error: "Kendaraan dan jadwal booking wajib diisi" };
  }
  if (Number.isNaN(new Date(tgl_booking).getTime())) {
    return { error: "Jadwal booking tidak valid" };
  }

  const [cust] = await pool.execute(
    "SELECT id FROM customers WHERE user_id = ? AND deleted_at IS NULL",
    [session.id]
  );
  const customer = rowOf<{ id: string }>(cust);
  if (!customer) return { error: "Data customer tidak ditemukan" };

  // Pastikan kendaraan benar-benar milik customer yang sedang login
  const [veh] = await pool.execute(
    "SELECT id FROM vehicles WHERE id = ? AND customer_id = ? AND deleted_at IS NULL",
    [vehicle_id, customer.id]
  );
  if (!rowOf<{ id: string }>(veh)) return { error: "Kendaraan tidak ditemukan" };

  const id = crypto.randomUUID();
  try {
    await pool.execute(
      `INSERT INTO bookings (id, customer_id, vehicle_id, tgl_booking, keluhan_awal, status_booking)
       VALUES (?, ?, ?, ?, ?, 'pending')`,
      [id, customer.id, vehicle_id, tgl_booking, keluhan_awal.trim() || null]
    );
    await notifyRoles(pool, ["admin", "kasir"], {
      judul: "Booking servis baru",
      pesan: `Customer ${session.nama} membuat booking servis untuk ${new Date(tgl_booking).toLocaleString("id-ID")}.`,
    });
  } catch {
    return { error: "Gagal membuat booking. Silakan coba lagi." };
  }

  revalidatePath("/customer");
  revalidatePath("/dashboard/bookings");
  return { success: true };
}

export async function approveCustomerWorkOrder(woId: string) {
  const session = await requireRole("customer");

  let errorMessage: string | null = null;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.execute(
      `SELECT wo.id, wo.no_wo, wo.status, wo.customer_approved, wo.mechanic_id
       FROM work_orders wo
       JOIN vehicles v ON v.id = wo.vehicle_id
       JOIN customers c ON c.id = v.customer_id
       WHERE wo.id = ? AND c.user_id = ? AND c.deleted_at IS NULL AND v.deleted_at IS NULL
       FOR UPDATE`,
      [woId, session.id]
    );
    const wo = rowOf<{
      id: string;
      no_wo: string;
      status: string;
      customer_approved: number | boolean;
      mechanic_id: string | null;
    }>(rows);
    if (!wo) {
      await conn.rollback();
      errorMessage = "Work order tidak ditemukan";
    } else if (wo.customer_approved) {
      await conn.rollback();
      errorMessage = "Work order sudah disetujui";
    } else if (wo.status !== "pending" && wo.status !== "dikerjakan") {
      await conn.rollback();
      errorMessage = "Work order tidak dapat disetujui pada status ini";
    } else {
      await conn.execute(
        "UPDATE work_orders SET customer_approved = TRUE WHERE id = ?",
        [wo.id]
      );
      await notifyMechanicOfWO(
        conn,
        wo.id,
        wo.mechanic_id,
        "Work order disetujui",
        `Customer menyetujui work order ${wo.no_wo}.`
      );
      await conn.commit();
    }
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  if (errorMessage) {
    redirect(`/customer?error=${encodeURIComponent(errorMessage)}`);
  }

  revalidatePath("/customer");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/notifications");
  revalidatePath("/dashboard/work-orders");
  revalidatePath(`/dashboard/work-orders/${woId}`);
  redirect(`/customer?success=${encodeURIComponent("Work order berhasil disetujui")}`);
}
