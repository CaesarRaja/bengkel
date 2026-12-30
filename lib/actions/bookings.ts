"use server";

import { revalidatePath } from "next/cache";
import pool, { rowOf, rowsOf } from "@/lib/db";
import { nextWorkOrderNumber } from "@/lib/doc-number";
import { notifyMechanicOfWO } from "@/lib/notify";
import { requireRole } from "@/lib/session";
import type { BookingRow, BookingStatus } from "@/lib/types";

const BOOKING_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  pending: ["dikonfirmasi", "batal"],
  dikonfirmasi: ["batal"],
  checkin: [],
  selesai: [],
  batal: [],
};

export async function getBookings(): Promise<BookingRow[]> {
  await requireRole("admin", "kasir");
  const [rows] = await pool.execute(`
    SELECT b.*, v.no_polisi, v.merek, v.model, c.no_telepon,
           u.nama AS customer_nama, wo.no_wo
    FROM bookings b
    JOIN vehicles v ON v.id = b.vehicle_id
    JOIN customers c ON c.id = b.customer_id
    LEFT JOIN users u ON u.id = c.user_id
    LEFT JOIN work_orders wo ON wo.id = b.wo_id
    ORDER BY b.tgl_booking DESC
  `);
  return rowsOf<BookingRow>(rows);
}

export async function updateBookingStatus(bookingId: string, status: string) {
  await requireRole("admin", "kasir");

  if (!["dikonfirmasi", "batal"].includes(status)) {
    return { error: "Status booking tidak valid" };
  }
  const nextStatus = status as BookingStatus;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.execute(
      "SELECT id, status_booking, wo_id FROM bookings WHERE id = ? FOR UPDATE",
      [bookingId]
    );
    const booking = rowOf<{ id: string; status_booking: BookingStatus; wo_id: string | null }>(rows);
    if (!booking) {
      await conn.rollback();
      return { error: "Booking tidak ditemukan" };
    }
    if (!(BOOKING_TRANSITIONS[booking.status_booking] ?? []).includes(nextStatus)) {
      await conn.rollback();
      return { error: `Status booking tidak dapat diubah dari ${booking.status_booking} ke ${status}` };
    }
    if (nextStatus === "batal" && booking.wo_id) {
      await conn.rollback();
      return { error: "Booking yang sudah memiliki work order tidak dapat dibatalkan" };
    }

    await conn.execute(
      "UPDATE bookings SET status_booking = ? WHERE id = ?",
      [nextStatus, bookingId]
    );
    await conn.commit();
    revalidatePath("/dashboard/bookings");
    revalidatePath("/customer");
    return { success: true as const };
  } catch (err) {
    await conn.rollback();
    return { error: err instanceof Error ? err.message : "Gagal memperbarui booking" };
  } finally {
    conn.release();
  }
}

export async function createWorkOrderFromBooking(data: {
  booking_id: string;
  mechanic_id?: string;
  odometer_masuk?: number;
}) {
  const session = await requireRole("admin", "kasir");

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.execute(
      `SELECT id, vehicle_id, status_booking, wo_id, keluhan_awal, tgl_booking
       FROM bookings WHERE id = ? FOR UPDATE`,
      [data.booking_id]
    );
    const booking = rowOf<{
      id: string;
      vehicle_id: string;
      status_booking: BookingStatus;
      wo_id: string | null;
      keluhan_awal: string | null;
    }>(rows);
    if (!booking) {
      await conn.rollback();
      return { error: "Booking tidak ditemukan" };
    }
    if (booking.wo_id) {
      await conn.rollback();
      return { error: "Booking ini sudah memiliki work order" };
    }
    if (booking.status_booking !== "dikonfirmasi") {
      await conn.rollback();
      return { error: "Booking harus berstatus dikonfirmasi sebelum check-in" };
    }

    const [vehRows] = await conn.execute(
      `SELECT v.id FROM vehicles v
       JOIN customers c ON c.id = v.customer_id
       WHERE v.id = ? AND v.deleted_at IS NULL AND c.deleted_at IS NULL`,
      [booking.vehicle_id]
    );
    if (!rowOf<{ id: string }>(vehRows)) {
      await conn.rollback();
      return { error: "Kendaraan tidak ditemukan" };
    }

    if (data.mechanic_id) {
      const [mechRows] = await conn.execute(
        `SELECT m.id FROM mechanics m
         LEFT JOIN users u ON u.id = m.user_id
         WHERE m.id = ? AND (m.user_id IS NULL OR (u.role = 'mekanik' AND u.is_active = 1))`,
        [data.mechanic_id]
      );
      if (!rowOf<{ id: string }>(mechRows)) {
        await conn.rollback();
        return { error: "Mekanik tidak ditemukan" };
      }
    }

    const no_wo = await nextWorkOrderNumber(conn);
    const woId = crypto.randomUUID();
    await conn.execute(
      `INSERT INTO work_orders (id, no_wo, vehicle_id, kasir_id, mechanic_id, keluhan_customer)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [woId, no_wo, booking.vehicle_id, session.id, data.mechanic_id || null, booking.keluhan_awal || null]
    );

    if (data.odometer_masuk) {
      await conn.execute(
        "UPDATE vehicles SET odometer_masuk = ? WHERE id = ?",
        [data.odometer_masuk, booking.vehicle_id]
      );
    }

    if (data.mechanic_id) {
      await notifyMechanicOfWO(
        conn,
        woId,
        data.mechanic_id,
        "Work order baru",
        `Work order ${no_wo} ditugaskan kepada Anda.`
      );
    }

    await conn.execute(
      "UPDATE bookings SET status_booking = 'checkin', wo_id = ? WHERE id = ?",
      [woId, booking.id]
    );
    await conn.commit();
    revalidatePath("/dashboard/bookings");
    revalidatePath("/dashboard/work-orders");
    revalidatePath("/customer");
    return { success: true as const, wo_id: woId, no_wo };
  } catch (err) {
    await conn.rollback();
    return { error: err instanceof Error ? err.message : "Gagal membuat work order dari booking" };
  } finally {
    conn.release();
  }
}
