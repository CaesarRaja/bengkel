"use server";

import { revalidatePath } from "next/cache";
import pool, { rowOf, rowsOf } from "@/lib/db";
import { nextWorkOrderNumber } from "@/lib/doc-number";
import { notifyCustomerOfWO, notifyMechanicOfWO } from "@/lib/notify";
import { requireRole, requireStaff } from "@/lib/session";
import { calcSubtotal } from "@/lib/calc";
import {
  getMechanicId,
  lockEditableWorkOrder,
  logMechanic,
  parseDateTime,
  recalcWO,
} from "@/lib/work-order-helpers";
import type { MechanicLogRow, WorkOrderRow, WorkOrderStatus } from "@/lib/types";

const STATUS_TRANSITIONS: Record<WorkOrderStatus, WorkOrderStatus[]> = {
  pending: ["dikerjakan", "batal"],
  dikerjakan: ["selesai", "batal"],
  selesai: [],
  diambil: [],
  batal: [],
};

const VALID_STATUSES: WorkOrderStatus[] = ["pending", "dikerjakan", "selesai", "diambil", "batal"];

function isWorkOrderStatus(value: string): value is WorkOrderStatus {
  return (VALID_STATUSES as string[]).includes(value);
}

export async function getWorkOrders(): Promise<WorkOrderRow[]> {
  const session = await requireStaff();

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
    return rowsOf<WorkOrderRow>(rows);
  }

  query += " ORDER BY wo.created_at DESC";
  const [rows] = await pool.execute(query);
  return rowsOf<WorkOrderRow>(rows);
}

export async function getWorkOrderById(id: string): Promise<WorkOrderRow | undefined> {
  const session = await requireStaff();

  let query = `
    SELECT wo.*,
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
    WHERE wo.id = ?
  `;
  const params: string[] = [id];

  if (session.role === "mekanik") {
    query += ` AND wo.mechanic_id = (SELECT id FROM mechanics WHERE user_id = ?)`;
    params.push(session.id);
  }

  const [rows] = await pool.execute(query, params);
  return rowOf<WorkOrderRow>(rows);
}

export async function createWorkOrder(data: {
  vehicle_id: string;
  mechanic_id?: string;
  keluhan_customer?: string;
  odometer_masuk?: number;
  tgl_estimasi_selesai?: string | null;
}) {
  const session = await requireRole("admin", "kasir");
  const estimasi = parseDateTime(data.tgl_estimasi_selesai);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [vehRows] = await conn.execute(
      `SELECT v.id FROM vehicles v
       JOIN customers c ON c.id = v.customer_id
       WHERE v.id = ? AND v.deleted_at IS NULL AND c.deleted_at IS NULL`,
      [data.vehicle_id]
    );
    if (!rowOf<{ id: string }>(vehRows)) throw new Error("Kendaraan tidak ditemukan");

    if (data.mechanic_id) {
      const [mechRows] = await conn.execute(
        `SELECT m.id FROM mechanics m
         LEFT JOIN users u ON u.id = m.user_id
         WHERE m.id = ? AND (m.user_id IS NULL OR (u.role = 'mekanik' AND u.is_active = 1))`,
        [data.mechanic_id]
      );
      if (!rowOf<{ id: string }>(mechRows)) throw new Error("Mekanik tidak ditemukan");
    }

    const no_wo = await nextWorkOrderNumber(conn);
    const id = crypto.randomUUID();
    await conn.execute(
      `INSERT INTO work_orders (id, no_wo, vehicle_id, kasir_id, mechanic_id, keluhan_customer, tgl_estimasi_selesai)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, no_wo, data.vehicle_id, session.id, data.mechanic_id || null, data.keluhan_customer || null, estimasi]
    );

    if (data.odometer_masuk) {
      await conn.execute(
        "UPDATE vehicles SET odometer_masuk = ? WHERE id = ?",
        [data.odometer_masuk, data.vehicle_id]
      );
    }

    if (data.mechanic_id) {
      await notifyMechanicOfWO(
        conn,
        id,
        data.mechanic_id,
        "Work order baru",
        `Work order ${no_wo} ditugaskan kepada Anda.`
      );
    }

    await conn.commit();
    return id;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function updateWorkOrderStatus(id: string, status: string) {
  const session = await requireStaff();

  if (!isWorkOrderStatus(status)) {
    return { error: "Status work order tidak valid" };
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.execute(
      "SELECT id, no_wo, status, mechanic_id FROM work_orders WHERE id = ? FOR UPDATE",
      [id]
    );
    const wo = rowOf<{
      id: string;
      no_wo: string;
      status: WorkOrderStatus;
      mechanic_id: string | null;
    }>(rows);
    if (!wo) {
      await conn.rollback();
      return { error: "Work order tidak ditemukan" };
    }

    if (session.role === "mekanik") {
      if (status === "batal") {
        await conn.rollback();
        return { error: "Mekanik tidak dapat membatalkan work order" };
      }
      const mechanicId = await getMechanicId(session.id, conn);
      if (!mechanicId || mechanicId !== wo.mechanic_id) {
        await conn.rollback();
        return { error: "Forbidden" };
      }
    }

    const allowed = STATUS_TRANSITIONS[wo.status] ?? [];
    if (!allowed.includes(status)) {
      await conn.rollback();
      return { error: `Status tidak dapat diubah dari ${wo.status} ke ${status}` };
    }

    if (status === "selesai") {
      await conn.execute(
        "UPDATE work_orders SET status = ?, tgl_selesai = NOW() WHERE id = ?",
        [status, id]
      );
      if (wo.mechanic_id) {
        await conn.execute(
          "UPDATE mechanics SET total_wo_selesai = total_wo_selesai + 1 WHERE id = ?",
          [wo.mechanic_id]
        );
      }
      await conn.execute(
        "UPDATE bookings SET status_booking = 'selesai' WHERE wo_id = ?",
        [id]
      );
      await logMechanic(conn, id, wo.mechanic_id, "WO selesai", `Status ${wo.status} -> selesai`);
      await notifyCustomerOfWO(
        conn,
        id,
        "Servis selesai",
        `Work order ${wo.no_wo} telah selesai dan siap diambil.`
      );
    } else {
      if (status === "batal") {
        // Kembalikan stok spare part yang sudah dipakai pada WO yang dibatalkan
        const [usedParts] = await conn.execute(
          "SELECT spare_part_id, qty FROM wo_spare_parts WHERE wo_id = ?",
          [id]
        );
        for (const part of rowsOf<{ spare_part_id: string; qty: number }>(usedParts)) {
          await conn.execute(
            "UPDATE spare_parts SET stok = stok + ? WHERE id = ?",
            [Number(part.qty), part.spare_part_id]
          );
        }
      }
      await conn.execute("UPDATE work_orders SET status = ? WHERE id = ?", [status, id]);
      const aktivitas =
        status === "dikerjakan" ? "Mulai dikerjakan" : status === "batal" ? "Dibatalkan" : "Status diubah";
      await logMechanic(conn, id, wo.mechanic_id, aktivitas, `Status ${wo.status} -> ${status}`);
      await notifyCustomerOfWO(
        conn,
        id,
        "Status servis diperbarui",
        `Work order ${wo.no_wo} sekarang berstatus ${status}.`
      );
    }

    await conn.commit();
    revalidatePath("/dashboard/work-orders");
    revalidatePath(`/dashboard/work-orders/${id}`);
    revalidatePath("/dashboard/bookings");
    return { success: true as const };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function getMechanicLogs(woId: string): Promise<MechanicLogRow[]> {
  const session = await requireStaff();

  if (session.role === "mekanik") {
    const [woRows] = await pool.execute(
      `SELECT wo.id FROM work_orders wo
       WHERE wo.id = ? AND wo.mechanic_id = (SELECT id FROM mechanics WHERE user_id = ?)`,
      [woId, session.id]
    );
    if (!rowOf<{ id: string }>(woRows)) return [];
  }

  const [rows] = await pool.execute(
    `SELECT ml.*, u.nama AS mechanic_nama
     FROM mechanic_logs ml
     JOIN mechanics m ON m.id = ml.mechanic_id
     LEFT JOIN users u ON u.id = m.user_id
     WHERE ml.wo_id = ?
     ORDER BY ml.logged_at DESC, ml.id DESC`,
    [woId]
  );
  return rowsOf<MechanicLogRow>(rows);
}

export async function updateWorkOrderEstimation(id: string, value: string | null) {
  const session = await requireStaff();

  let estimasi: Date | null;
  try {
    estimasi = parseDateTime(value);
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Tanggal estimasi tidak valid" };
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await lockEditableWorkOrder(conn, id, session);
    await conn.execute(
      "UPDATE work_orders SET tgl_estimasi_selesai = ? WHERE id = ?",
      [estimasi, id]
    );
    await conn.commit();
    revalidatePath(`/dashboard/work-orders/${id}`);
    return { success: true as const };
  } catch (err) {
    await conn.rollback();
    return { error: err instanceof Error ? err.message : "Gagal memperbarui estimasi" };
  } finally {
    conn.release();
  }
}

export async function updateWorkOrderMechanicNote(id: string, note: string | null) {
  const session = await requireStaff();
  const catatan = (note || "").trim();
  if (catatan.length > 2000) {
    return { error: "Catatan mekanik maksimal 2000 karakter" };
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await lockEditableWorkOrder(conn, id, session);
    await conn.execute(
      "UPDATE work_orders SET catatan_mekanik = ? WHERE id = ?",
      [catatan || null, id]
    );
    await conn.commit();
    revalidatePath(`/dashboard/work-orders/${id}`);
    return { success: true as const };
  } catch (err) {
    await conn.rollback();
    return { error: err instanceof Error ? err.message : "Gagal memperbarui catatan mekanik" };
  } finally {
    conn.release();
  }
}

export async function addWOService(data: {
  wo_id: string;
  service_type_id: string;
  qty: number;
  catatan?: string;
}) {
  const session = await requireStaff();

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await lockEditableWorkOrder(conn, data.wo_id, session);

    const qty = Math.max(1, Math.floor(Number(data.qty) || 1));
    const [stRows] = await conn.execute(
      "SELECT id, harga_dasar FROM service_types WHERE id = ? AND is_active = 1",
      [data.service_type_id]
    );
    const serviceType = rowOf<{ id: string; harga_dasar: number | string }>(stRows);
    if (!serviceType) throw new Error("Layanan tidak ditemukan");

    const id = crypto.randomUUID();
    const harga_satuan = Number(serviceType.harga_dasar);
    const subtotal = calcSubtotal(harga_satuan, qty);
    await conn.execute(
      `INSERT INTO wo_services (id, wo_id, service_type_id, harga_satuan, qty, subtotal, catatan)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, data.wo_id, data.service_type_id, harga_satuan, qty, subtotal, data.catatan || null]
    );
    await recalcWO(conn, data.wo_id);
    await conn.commit();
    return id;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function addWOPart(data: {
  wo_id: string;
  spare_part_id: string;
  qty: number;
  catatan?: string;
}) {
  const session = await requireStaff();

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await lockEditableWorkOrder(conn, data.wo_id, session);

    const qty = Math.max(1, Math.floor(Number(data.qty) || 1));
    const [spRows] = await conn.execute(
      "SELECT id, nama_part, harga_jual, stok FROM spare_parts WHERE id = ? FOR UPDATE",
      [data.spare_part_id]
    );
    const sparePart = rowOf<{
      id: string;
      nama_part: string;
      harga_jual: number | string;
      stok: number;
    }>(spRows);
    if (!sparePart) throw new Error("Spare part tidak ditemukan");
    if (Number(sparePart.stok) < qty) {
      throw new Error(`Stok ${sparePart.nama_part} tidak cukup (tersedia ${sparePart.stok})`);
    }

    const [upd] = await conn.execute(
      "UPDATE spare_parts SET stok = stok - ? WHERE id = ? AND stok >= ?",
      [qty, data.spare_part_id, qty]
    );
    if ((upd as { affectedRows: number }).affectedRows !== 1) {
      throw new Error(`Stok ${sparePart.nama_part} tidak cukup`);
    }

    const id = crypto.randomUUID();
    const harga_satuan = Number(sparePart.harga_jual);
    const subtotal = calcSubtotal(harga_satuan, qty);
    await conn.execute(
      `INSERT INTO wo_spare_parts (id, wo_id, spare_part_id, qty, harga_satuan, subtotal, catatan)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, data.wo_id, data.spare_part_id, qty, harga_satuan, subtotal, data.catatan || null]
    );
    await recalcWO(conn, data.wo_id);
    await conn.commit();
    return id;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function updateWOServiceQty(data: { id: string; qty: number }) {
  const session = await requireStaff();
  const qty = Math.floor(Number(data.qty));
  if (!Number.isFinite(qty) || qty < 1) return { error: "Qty minimal 1" };

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [itemRows] = await conn.execute(
      "SELECT id, wo_id FROM wo_services WHERE id = ? FOR UPDATE",
      [data.id]
    );
    const item = rowOf<{ id: string; wo_id: string }>(itemRows);
    if (!item) {
      await conn.rollback();
      return { error: "Item jasa tidak ditemukan" };
    }

    await lockEditableWorkOrder(conn, item.wo_id, session);
    const [rows] = await conn.execute(
      "SELECT harga_satuan FROM wo_services WHERE id = ? FOR UPDATE",
      [data.id]
    );
    const current = rowOf<{ harga_satuan: number | string }>(rows);
    if (!current) {
      await conn.rollback();
      return { error: "Item jasa tidak ditemukan" };
    }

    const subtotal = calcSubtotal(current.harga_satuan, qty);
    await conn.execute(
      "UPDATE wo_services SET qty = ?, subtotal = ? WHERE id = ?",
      [qty, subtotal, data.id]
    );
    await recalcWO(conn, item.wo_id);
    await conn.commit();
    revalidatePath(`/dashboard/work-orders/${item.wo_id}`);
    return { success: true as const };
  } catch (err) {
    await conn.rollback();
    return { error: err instanceof Error ? err.message : "Gagal memperbarui item jasa" };
  } finally {
    conn.release();
  }
}

export async function deleteWOService(id: string) {
  const session = await requireStaff();

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [itemRows] = await conn.execute(
      "SELECT id, wo_id FROM wo_services WHERE id = ? FOR UPDATE",
      [id]
    );
    const item = rowOf<{ id: string; wo_id: string }>(itemRows);
    if (!item) {
      await conn.rollback();
      return { error: "Item jasa tidak ditemukan" };
    }

    await lockEditableWorkOrder(conn, item.wo_id, session);
    await conn.execute("DELETE FROM wo_services WHERE id = ?", [id]);
    await recalcWO(conn, item.wo_id);
    await conn.commit();
    revalidatePath(`/dashboard/work-orders/${item.wo_id}`);
    return { success: true as const };
  } catch (err) {
    await conn.rollback();
    return { error: err instanceof Error ? err.message : "Gagal menghapus item jasa" };
  } finally {
    conn.release();
  }
}

export async function updateWOPartQty(data: { id: string; qty: number }) {
  const session = await requireStaff();
  const qty = Math.floor(Number(data.qty));
  if (!Number.isFinite(qty) || qty < 1) return { error: "Qty minimal 1" };

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [itemRows] = await conn.execute(
      "SELECT id, wo_id FROM wo_spare_parts WHERE id = ? FOR UPDATE",
      [data.id]
    );
    const item = rowOf<{ id: string; wo_id: string }>(itemRows);
    if (!item) {
      await conn.rollback();
      return { error: "Item spare part tidak ditemukan" };
    }

    await lockEditableWorkOrder(conn, item.wo_id, session);
    const [rows] = await conn.execute(
      `SELECT wp.id, wp.spare_part_id, wp.qty, wp.harga_satuan, sp.nama_part
       FROM wo_spare_parts wp
       JOIN spare_parts sp ON sp.id = wp.spare_part_id
       WHERE wp.id = ? FOR UPDATE`,
      [data.id]
    );
    const current = rowOf<{
      id: string;
      spare_part_id: string;
      qty: number | string;
      harga_satuan: number | string;
      nama_part: string;
    }>(rows);
    if (!current) {
      await conn.rollback();
      return { error: "Item spare part tidak ditemukan" };
    }

    const oldQty = Number(current.qty);
    const delta = qty - oldQty;
    if (delta > 0) {
      const [upd] = await conn.execute(
        "UPDATE spare_parts SET stok = stok - ? WHERE id = ? AND stok >= ?",
        [delta, current.spare_part_id, delta]
      );
      if ((upd as { affectedRows: number }).affectedRows !== 1) {
        await conn.rollback();
        return { error: `Stok ${current.nama_part} tidak cukup` };
      }
    } else if (delta < 0) {
      await conn.execute(
        "UPDATE spare_parts SET stok = stok + ? WHERE id = ?",
        [-delta, current.spare_part_id]
      );
    }

    const subtotal = calcSubtotal(current.harga_satuan, qty);
    await conn.execute(
      "UPDATE wo_spare_parts SET qty = ?, subtotal = ? WHERE id = ?",
      [qty, subtotal, data.id]
    );
    await recalcWO(conn, item.wo_id);
    await conn.commit();
    revalidatePath(`/dashboard/work-orders/${item.wo_id}`);
    return { success: true as const };
  } catch (err) {
    await conn.rollback();
    return { error: err instanceof Error ? err.message : "Gagal memperbarui item spare part" };
  } finally {
    conn.release();
  }
}

export async function deleteWOPart(id: string) {
  const session = await requireStaff();

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [itemRows] = await conn.execute(
      "SELECT id, wo_id FROM wo_spare_parts WHERE id = ? FOR UPDATE",
      [id]
    );
    const item = rowOf<{ id: string; wo_id: string }>(itemRows);
    if (!item) {
      await conn.rollback();
      return { error: "Item spare part tidak ditemukan" };
    }

    await lockEditableWorkOrder(conn, item.wo_id, session);
    const [rows] = await conn.execute(
      "SELECT spare_part_id, qty FROM wo_spare_parts WHERE id = ? FOR UPDATE",
      [id]
    );
    const current = rowOf<{ spare_part_id: string; qty: number }>(rows);
    if (!current) {
      await conn.rollback();
      return { error: "Item spare part tidak ditemukan" };
    }

    // Kembalikan stok karena part batal dipakai
    await conn.execute(
      "UPDATE spare_parts SET stok = stok + ? WHERE id = ?",
      [Number(current.qty), current.spare_part_id]
    );
    await conn.execute("DELETE FROM wo_spare_parts WHERE id = ?", [id]);
    await recalcWO(conn, item.wo_id);
    await conn.commit();
    revalidatePath(`/dashboard/work-orders/${item.wo_id}`);
    return { success: true as const };
  } catch (err) {
    await conn.rollback();
    return { error: err instanceof Error ? err.message : "Gagal menghapus item spare part" };
  } finally {
    conn.release();
  }
}
