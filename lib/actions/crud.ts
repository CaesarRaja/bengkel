"use server";

import { revalidatePath } from "next/cache";
import pool from "@/lib/db";
import { getSession } from "@/lib/auth";
import { hashPassword } from "@/lib/auth";

// ─── USERS ───────────────────────────────────────────────────
export async function getUsers() {
  const rows = await pool.execute(
    "SELECT id, nama, email, role, is_active, created_at FROM users ORDER BY created_at DESC"
  );
  return rows[0] as any[];
}

export async function getUserById(id: string) {
  const [rows] = await pool.execute(
    "SELECT id, nama, email, role, is_active FROM users WHERE id = ?",
    [id]
  );
  return (rows as any[])[0];
}

// ─── CUSTOMERS ───────────────────────────────────────────────
export async function getCustomers() {
  const session = await getSession();
  if (!session) return [];

  const [rows] = await pool.execute(`
    SELECT id, no_telepon, alamat, created_at, nama, email, has_customer_record FROM (
      SELECT c.id, c.no_telepon, c.alamat, c.created_at, u.nama, u.email, 1 AS has_customer_record
      FROM customers c
      LEFT JOIN users u ON u.id = c.user_id
      UNION
      SELECT u.id AS id, '' AS no_telepon, NULL AS alamat, u.created_at, u.nama, u.email, 0 AS has_customer_record
      FROM users u
      WHERE u.role = 'customer'
        AND u.id NOT IN (SELECT user_id FROM customers WHERE user_id IS NOT NULL)
    ) AS all_customers
    ORDER BY created_at DESC
  `);
  return rows as any[];
}

export async function getCustomerById(id: string) {
  const [rows] = await pool.execute(
    `SELECT c.*, u.nama, u.email
     FROM customers c
     LEFT JOIN users u ON u.id = c.user_id
     WHERE c.id = ?`,
    [id]
  );
  return (rows as any[])[0];
}

export async function createCustomer(data: { user_id?: string; no_telepon: string; alamat?: string }) {
  const id = crypto.randomUUID();
  await pool.execute(
    "INSERT INTO customers (id, user_id, no_telepon, alamat) VALUES (?, ?, ?, ?)",
    [id, data.user_id || null, data.no_telepon, data.alamat || null]
  );
  return id;
}

export async function updateCustomer(id: string, data: { no_telepon?: string; alamat?: string }) {
  await pool.execute(
    "UPDATE customers SET no_telepon = ?, alamat = ? WHERE id = ?",
    [data.no_telepon || "", data.alamat || "", id]
  );
}

export async function deleteCustomer(id: string) {
  const session = await getSession();
  if (!session || (session.role !== "admin" && session.role !== "kasir")) return;
  const [active] = await pool.execute(
    "SELECT COUNT(*) AS cnt FROM work_orders wo JOIN vehicles v ON v.id = wo.vehicle_id WHERE v.customer_id = ? AND wo.status NOT IN ('selesai', 'diambil', 'batal')",
    [id]
  );
  if ((active as any[])[0].cnt > 0) return;
  try {
    await pool.execute("DELETE FROM customers WHERE id = ?", [id]);
  } catch (_err) {
    // ignore
  }
  revalidatePath("/dashboard/customers");
  const { redirect } = await import("next/navigation");
  redirect("/dashboard/customers?success=Customer berhasil dihapus");
}

// ─── VEHICLES ────────────────────────────────────────────────
export async function getVehicles() {
  const [rows] = await pool.execute(`
    SELECT v.*, c.no_telepon, u.nama AS customer_nama
    FROM vehicles v
    JOIN customers c ON c.id = v.customer_id
    LEFT JOIN users u ON u.id = c.user_id
    ORDER BY v.created_at DESC
  `);
  return rows as any[];
}

export async function getVehiclesByCustomer(customerId: string) {
  const [rows] = await pool.execute(
    "SELECT * FROM vehicles WHERE customer_id = ? ORDER BY created_at DESC",
    [customerId]
  );
  return rows as any[];
}

export async function createVehicle(data: {
  customer_id: string;
  merek: string;
  model: string;
  tahun?: number;
  no_polisi: string;
  warna?: string;
  odometer_masuk?: number;
}) {
  const id = crypto.randomUUID();
  await pool.execute(
    `INSERT INTO vehicles (id, customer_id, merek, model, tahun, no_polisi, warna, odometer_masuk)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, data.customer_id, data.merek, data.model, data.tahun || null, data.no_polisi, data.warna || null, data.odometer_masuk || null]
  );
  return id;
}

export async function updateVehicle(id: string, data: {
  customer_id?: string;
  merek?: string;
  model?: string;
  tahun?: number;
  no_polisi?: string;
  warna?: string;
}) {
  await pool.execute(
    `UPDATE vehicles SET customer_id = ?, merek = ?, model = ?, tahun = ?, no_polisi = ?, warna = ? WHERE id = ?`,
    [data.customer_id || "", data.merek || "", data.model || "", data.tahun || null, data.no_polisi || "", data.warna || "", id]
  );
}

export async function deleteVehicle(id: string) {
  const session = await getSession();
  if (!session || (session.role !== "admin" && session.role !== "kasir")) return;
  const [active] = await pool.execute(
    "SELECT COUNT(*) AS cnt FROM work_orders WHERE vehicle_id = ? AND status NOT IN ('selesai', 'diambil', 'batal')",
    [id]
  );
  if ((active as any[])[0].cnt > 0) return;
  try {
    await pool.execute("DELETE FROM vehicles WHERE id = ?", [id]);
  } catch (_err) {
    // ignore
  }
  revalidatePath("/dashboard/vehicles");
  const { redirect } = await import("next/navigation");
  redirect("/dashboard/vehicles?success=Kendaraan berhasil dihapus");
}

// ─── SERVICE TYPES ───────────────────────────────────────────
export async function getServiceTypes() {
  const [rows] = await pool.execute(
    "SELECT * FROM service_types ORDER BY nama_layanan ASC"
  );
  return rows as any[];
}

export async function createServiceType(data: {
  nama_layanan: string;
  kategori?: string;
  harga_dasar: number;
  estimasi_durasi_menit?: number;
}) {
  const id = crypto.randomUUID();
  await pool.execute(
    `INSERT INTO service_types (id, nama_layanan, kategori, harga_dasar, estimasi_durasi_menit)
     VALUES (?, ?, ?, ?, ?)`,
    [id, data.nama_layanan, data.kategori || null, data.harga_dasar, data.estimasi_durasi_menit || 60]
  );
  return id;
}

export async function updateServiceType(id: string, data: {
  nama_layanan?: string;
  kategori?: string;
  harga_dasar?: number;
  estimasi_durasi_menit?: number;
  is_active?: boolean;
}) {
  await pool.execute(
    `UPDATE service_types SET nama_layanan = ?, kategori = ?, harga_dasar = ?, estimasi_durasi_menit = ?, is_active = ? WHERE id = ?`,
    [data.nama_layanan || "", data.kategori || "", data.harga_dasar || 0, data.estimasi_durasi_menit || 60, data.is_active ?? true, id]
  );
}

export async function deleteServiceType(id: string) {
  const session = await getSession();
  if (!session || (session.role !== "admin" && session.role !== "kasir")) return;
  const [used] = await pool.execute(
    "SELECT COUNT(*) AS cnt FROM wo_services WHERE service_type_id = ?",
    [id]
  );
  if ((used as any[])[0].cnt > 0) return;
  try {
    await pool.execute("DELETE FROM service_types WHERE id = ?", [id]);
  } catch (_err) {
    // ignore
  }
  revalidatePath("/dashboard/services");
  const { redirect } = await import("next/navigation");
  redirect("/dashboard/services?success=Layanan berhasil dihapus");
}

// ─── SPARE PARTS ─────────────────────────────────────────────
export async function getSpareParts() {
  const [rows] = await pool.execute(
    "SELECT * FROM spare_parts ORDER BY nama_part ASC"
  );
  return rows as any[];
}

export async function createSparePart(data: {
  nama_part: string;
  kode_part: string;
  merk?: string;
  harga_beli: number;
  harga_jual: number;
  stok: number;
  stok_minimum?: number;
}) {
  const id = crypto.randomUUID();
  await pool.execute(
    `INSERT INTO spare_parts (id, nama_part, kode_part, merk, harga_beli, harga_jual, stok, stok_minimum)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, data.nama_part, data.kode_part, data.merk || null, data.harga_beli, data.harga_jual, data.stok, data.stok_minimum || 1]
  );
  return id;
}

export async function updateSparePart(id: string, data: {
  nama_part?: string;
  merk?: string;
  harga_beli?: number;
  harga_jual?: number;
  stok?: number;
  stok_minimum?: number;
}) {
  await pool.execute(
    `UPDATE spare_parts SET nama_part = ?, merk = ?, harga_beli = ?, harga_jual = ?, stok = ?, stok_minimum = ? WHERE id = ?`,
    [data.nama_part, data.merk, data.harga_beli, data.harga_jual, data.stok, data.stok_minimum, id] as any[]
  );
}

export async function deleteSparePart(id: string) {
  const session = await getSession();
  if (!session || (session.role !== "admin" && session.role !== "kasir")) return;
  const [used] = await pool.execute(
    "SELECT COUNT(*) AS cnt FROM wo_spare_parts WHERE spare_part_id = ?",
    [id]
  );
  if ((used as any[])[0].cnt > 0) return;
  try {
    await pool.execute("DELETE FROM spare_parts WHERE id = ?", [id]);
  } catch (_err) {
    // ignore
  }
  revalidatePath("/dashboard/spare-parts");
  const { redirect } = await import("next/navigation");
  redirect("/dashboard/spare-parts?success=Part berhasil dihapus");
}

// ─── WORK ORDERS ─────────────────────────────────────────────
export async function getWorkOrders() {
  const session = await getSession();
  if (!session) return [];

  let query = `
    SELECT wo.*,
           v.no_polisi, v.merek, v.model,
           c.no_telepon,
           u.nama AS customer_nama,
           m.id AS mechanic_id_ref, mu.nama AS mechanic_nama
    FROM work_orders wo
    JOIN vehicles v ON v.id = wo.vehicle_id
    JOIN customers c ON c.id = v.customer_id
    LEFT JOIN users u ON u.id = c.user_id
    LEFT JOIN mechanics m ON m.id = wo.mechanic_id
    LEFT JOIN users mu ON mu.id = m.user_id
  `;

  if (session.role === "mekanik") {
    query += ` WHERE wo.mechanic_id = (SELECT id FROM mechanics WHERE user_id = ?)`;
    const [rows] = await pool.execute(query + " ORDER BY wo.created_at DESC", [session.id]);
    return rows as any[];
  }

  query += " ORDER BY wo.created_at DESC";
  const [rows] = await pool.execute(query);
  return rows as any[];
}

export async function getWorkOrderById(id: string) {
  const [rows] = await pool.execute(
    `SELECT wo.*,
            v.no_polisi, v.merek, v.model, v.tahun, v.warna, v.odometer_masuk,
            c.no_telepon, c.alamat,
            u.nama AS customer_nama, u.email AS customer_email,
            mu.nama AS mechanic_nama
     FROM work_orders wo
     JOIN vehicles v ON v.id = wo.vehicle_id
     JOIN customers c ON c.id = v.customer_id
     LEFT JOIN users u ON u.id = c.user_id
     LEFT JOIN mechanics m ON m.id = wo.mechanic_id
     LEFT JOIN users mu ON mu.id = m.user_id
     WHERE wo.id = ?`,
    [id]
  );
  return (rows as any[])[0];
}

export async function createWorkOrder(data: {
  no_wo: string;
  vehicle_id: string;
  kasir_id?: string;
  mechanic_id?: string;
  keluhan_customer?: string;
  odometer_masuk?: number;
}) {
  const id = crypto.randomUUID();
  await pool.execute(
    `INSERT INTO work_orders (id, no_wo, vehicle_id, kasir_id, mechanic_id, keluhan_customer)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, data.no_wo, data.vehicle_id, data.kasir_id || null, data.mechanic_id || null, data.keluhan_customer || null]
  );

  if (data.odometer_masuk) {
    await pool.execute(
      "UPDATE vehicles SET odometer_masuk = ? WHERE id = ?",
      [data.odometer_masuk, data.vehicle_id]
    );
  }

  return id;
}

export async function updateWorkOrderStatus(id: string, status: string) {
  const session = await getSession();
  if (!session) return { error: "Unauthorized" };

  const data: any = { status };

  if (status === "selesai") {
    data.tgl_selesai = new Date().toISOString().slice(0, 19).replace("T", " ");
  }

  await pool.execute(
    `UPDATE work_orders SET status = ?, tgl_selesai = ? WHERE id = ?`,
    [data.status, data.tgl_selesai || null, id]
  );
  return { success: true };
}

export async function addWOService(data: {
  wo_id: string;
  service_type_id: string;
  harga_satuan: number;
  qty: number;
  catatan?: string;
}) {
  const id = crypto.randomUUID();
  const subtotal = data.harga_satuan * data.qty;
  await pool.execute(
    `INSERT INTO wo_services (id, wo_id, service_type_id, harga_satuan, qty, subtotal, catatan)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, data.wo_id, data.service_type_id, data.harga_satuan, data.qty, subtotal, data.catatan || null]
  );
  await recalcWO(data.wo_id);
  return id;
}

export async function addWOPart(data: {
  wo_id: string;
  spare_part_id: string;
  qty: number;
  harga_satuan: number;
  catatan?: string;
}) {
  const id = crypto.randomUUID();
  const subtotal = data.harga_satuan * data.qty;
  await pool.execute(
    `INSERT INTO wo_spare_parts (id, wo_id, spare_part_id, qty, harga_satuan, subtotal, catatan)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, data.wo_id, data.spare_part_id, data.qty, data.harga_satuan, subtotal, data.catatan || null]
  );
  await recalcWO(data.wo_id);
  return id;
}

async function recalcWO(woId: string) {
  const [jasa] = await pool.execute(
    "SELECT COALESCE(SUM(subtotal), 0) AS total FROM wo_services WHERE wo_id = ?",
    [woId]
  );
  const [parts] = await pool.execute(
    "SELECT COALESCE(SUM(subtotal), 0) AS total FROM wo_spare_parts WHERE wo_id = ?",
    [woId]
  );

  const jasaTotal = (jasa as any[])[0].total;
  const partsTotal = (parts as any[])[0].total;
  const totalAkhir = jasaTotal + partsTotal;

  await pool.execute(
    `UPDATE work_orders SET total_biaya_jasa = ?, total_biaya_part = ?, total_akhir = ? WHERE id = ?`,
    [jasaTotal, partsTotal, totalAkhir, woId]
  );
}

// ─── TRANSACTIONS ────────────────────────────────────────────
export async function getTransactions() {
  const [rows] = await pool.execute(`
    SELECT t.*, wo.no_wo, v.no_polisi, u.nama AS kasir_nama
    FROM transactions t
    JOIN work_orders wo ON wo.id = t.wo_id
    JOIN vehicles v ON v.id = wo.vehicle_id
    LEFT JOIN users u ON u.id = t.kasir_id
    ORDER BY t.tgl_transaksi DESC
  `);
  return rows as any[];
}

export async function createTransaction(data: {
  wo_id: string;
  kasir_id: string;
  no_invoice: string;
  total_tagihan: number;
  diskon_tambahan?: number;
  pajak?: number;
  jumlah_bayar: number;
  metode_bayar: string;
  ref_payment?: string;
}) {
  const id = crypto.randomUUID();
  const grandTotal = data.total_tagihan - (data.diskon_tambahan || 0) + (data.pajak || 0);
  const kembalian = data.jumlah_bayar - grandTotal;
  const statusBayar = kembalian >= 0 ? "lunas" : "belum_lunas";

  await pool.execute(
    `INSERT INTO transactions (id, wo_id, kasir_id, no_invoice, total_tagihan, diskon_tambahan, pajak, grand_total, jumlah_bayar, kembalian, metode_bayar, status_bayar, ref_payment)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, data.wo_id, data.kasir_id, data.no_invoice, data.total_tagihan, data.diskon_tambahan || 0, data.pajak || 0, grandTotal, data.jumlah_bayar, kembalian, data.metode_bayar, statusBayar, data.ref_payment || null]
  );

  await pool.execute(
    "UPDATE work_orders SET status = 'diambil' WHERE id = ?",
    [data.wo_id]
  );

  return id;
}

// ─── BOOKINGS ────────────────────────────────────────────────
export async function getBookings() {
  const [rows] = await pool.execute(`
    SELECT b.*, v.no_polisi, v.merek, v.model, u.nama AS customer_nama
    FROM bookings b
    JOIN vehicles v ON v.id = b.vehicle_id
    JOIN customers c ON c.id = b.customer_id
    LEFT JOIN users u ON u.id = c.user_id
    ORDER BY b.tgl_booking DESC
  `);
  return rows as any[];
}

// ─── MECHANICS ───────────────────────────────────────────────
export async function getMechanics() {
  const [rows] = await pool.execute(`
    SELECT m.*, u.nama, u.email
    FROM mechanics m
    JOIN users u ON u.id = m.user_id
  `);
  return rows as any[];
}

// ─── DASHBOARD STATS ─────────────────────────────────────────
export async function getDashboardStats() {
  const [woCount] = await pool.execute("SELECT COUNT(*) AS total FROM work_orders");
  const [woPending] = await pool.execute("SELECT COUNT(*) AS total FROM work_orders WHERE status = 'pending'");
  const [woProgress] = await pool.execute("SELECT COUNT(*) AS total FROM work_orders WHERE status = 'dikerjakan'");
  const [woDone] = await pool.execute("SELECT COUNT(*) AS total FROM work_orders WHERE status = 'selesai'");
  const [totalRevenue] = await pool.execute("SELECT COALESCE(SUM(grand_total), 0) AS total FROM transactions WHERE status_bayar = 'lunas'");
  const [totalCustomers] = await pool.execute("SELECT COUNT(*) AS total FROM customers");
  const [totalVehicles] = await pool.execute("SELECT COUNT(*) AS total FROM vehicles");
  const [lowStock] = await pool.execute("SELECT COUNT(*) AS total FROM spare_parts WHERE stok <= stok_minimum");

  return {
    totalWo: (woCount as any[])[0].total,
    woPending: (woPending as any[])[0].total,
    woInProgress: (woProgress as any[])[0].total,
    woDone: (woDone as any[])[0].total,
    totalRevenue: (totalRevenue as any[])[0].total,
    totalCustomers: (totalCustomers as any[])[0].total,
    totalVehicles: (totalVehicles as any[])[0].total,
    lowStockItems: (lowStock as any[])[0].total,
  };
}
