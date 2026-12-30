"use server";

import { revalidatePath } from "next/cache";
import pool, { rowOf, rowsOf } from "@/lib/db";
import { nextInvoiceNumber } from "@/lib/doc-number";
import { notifyCustomerOfWO } from "@/lib/notify";
import { requireRole } from "@/lib/session";
import { calcAdditionalPayment, calcInitialPayment } from "@/lib/calc";
import type { PaymentStatus, TransactionRow } from "@/lib/types";

const METODE_BAYAR = ["tunai", "transfer", "kartu", "qris", "lainnya"];

function validatePaymentMethod(metode: string, refRaw?: string): { error?: string; ref: string } {
  if (!METODE_BAYAR.includes(metode)) return { error: "Metode pembayaran tidak valid", ref: "" };
  const ref = (refRaw || "").trim();
  if (ref.length > 100) return { error: "Ref payment maksimal 100 karakter", ref };
  if (metode !== "tunai" && !ref) {
    return { error: "Ref payment wajib diisi untuk pembayaran non-tunai", ref };
  }
  return { ref };
}

export async function getTransactions(): Promise<TransactionRow[]> {
  await requireRole("admin", "kasir");
  const [rows] = await pool.execute(`
    SELECT t.*, wo.no_wo, v.no_polisi, u.nama AS kasir_nama
    FROM transactions t
    JOIN work_orders wo ON wo.id = t.wo_id
    JOIN vehicles v ON v.id = wo.vehicle_id
    LEFT JOIN users u ON u.id = t.kasir_id
    ORDER BY t.tgl_transaksi DESC
  `);
  return rowsOf<TransactionRow>(rows);
}

export async function createTransaction(data: {
  wo_id: string;
  diskon_tambahan?: number;
  pajak?: number;
  jumlah_bayar: number;
  metode_bayar: string;
  ref_payment?: string;
}) {
  const session = await requireRole("admin", "kasir");

  const diskon = Number(data.diskon_tambahan || 0);
  const pajak = Number(data.pajak || 0);
  if (![diskon, pajak, Number(data.jumlah_bayar)].every(Number.isFinite) || diskon < 0 || pajak < 0) {
    return { error: "Nominal pembayaran tidak valid" };
  }
  const { error: metodeError, ref } = validatePaymentMethod(data.metode_bayar, data.ref_payment);
  if (metodeError) return { error: metodeError };

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [woRows] = await conn.execute(
      "SELECT id, no_wo, status, total_akhir FROM work_orders WHERE id = ? FOR UPDATE",
      [data.wo_id]
    );
    const wo = rowOf<{
      id: string;
      no_wo: string;
      status: string;
      total_akhir: number | string;
    }>(woRows);
    if (!wo) {
      await conn.rollback();
      return { error: "Work order tidak ditemukan" };
    }
    if (wo.status !== "selesai") {
      await conn.rollback();
      return { error: "Pembayaran hanya dapat diproses untuk work order berstatus selesai" };
    }

    const [existing] = await conn.execute(
      "SELECT id FROM transactions WHERE wo_id = ? LIMIT 1",
      [data.wo_id]
    );
    if (rowOf<{ id: string }>(existing)) {
      await conn.rollback();
      return { error: "Work order ini sudah memiliki transaksi" };
    }

    const totalTagihan = Number(wo.total_akhir);
    const payment = calcInitialPayment({
      totalTagihan,
      diskonTambahan: diskon,
      pajak,
      jumlahBayar: data.jumlah_bayar,
    });
    if ("error" in payment) {
      await conn.rollback();
      return { error: payment.error };
    }
    const { grandTotal, statusBayar, kembalian } = payment;
    const jumlahBayar = Number(data.jumlah_bayar);
    const lunas = statusBayar === "lunas";

    const no_invoice = await nextInvoiceNumber(conn);
    const id = crypto.randomUUID();
    await conn.execute(
      `INSERT INTO transactions (id, wo_id, kasir_id, no_invoice, total_tagihan, diskon_tambahan, pajak, grand_total, jumlah_bayar, kembalian, metode_bayar, status_bayar, ref_payment)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, data.wo_id, session.id, no_invoice, totalTagihan, diskon, pajak, grandTotal, jumlahBayar, kembalian, data.metode_bayar, statusBayar, ref || null]
    );

    if (lunas) {
      await conn.execute(
        "UPDATE work_orders SET status = 'diambil' WHERE id = ? AND status = 'selesai'",
        [data.wo_id]
      );
    }

    await notifyCustomerOfWO(
      conn,
      data.wo_id,
      lunas ? "Pembayaran lunas" : "Pembayaran diterima",
      `Invoice ${no_invoice} untuk ${wo.no_wo} berstatus ${statusBayar}.`
    );

    await conn.commit();
    revalidatePath("/dashboard/transactions");
    revalidatePath("/dashboard/work-orders");
    revalidatePath(`/dashboard/work-orders/${data.wo_id}`);
    return { id, no_invoice, status_bayar: statusBayar };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function addTransactionPayment(data: {
  transaction_id: string;
  jumlah_bayar: number;
  metode_bayar: string;
  ref_payment?: string;
}) {
  await requireRole("admin", "kasir");

  const bayar = Number(data.jumlah_bayar);
  if (!Number.isFinite(bayar) || bayar <= 0) {
    return { error: "Jumlah bayar harus lebih dari 0" };
  }
  const { error: metodeError, ref } = validatePaymentMethod(data.metode_bayar, data.ref_payment);
  if (metodeError) return { error: metodeError };

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.execute(
      `SELECT t.id, t.wo_id, t.no_invoice, t.grand_total, t.jumlah_bayar, t.status_bayar, wo.status AS wo_status
       FROM transactions t
       JOIN work_orders wo ON wo.id = t.wo_id
       WHERE t.id = ? FOR UPDATE`,
      [data.transaction_id]
    );
    const trx = rowOf<{
      id: string;
      wo_id: string;
      no_invoice: string;
      grand_total: number | string;
      jumlah_bayar: number | string;
      status_bayar: PaymentStatus;
      wo_status: string;
    }>(rows);
    if (!trx) {
      await conn.rollback();
      return { error: "Transaksi tidak ditemukan" };
    }
    if (trx.status_bayar === "lunas") {
      await conn.rollback();
      return { error: "Transaksi sudah lunas" };
    }

    const payment = calcAdditionalPayment({
      grandTotal: trx.grand_total,
      currentPaid: trx.jumlah_bayar,
      bayar,
    });
    if ("error" in payment) {
      await conn.rollback();
      return { error: payment.error };
    }
    const { newPaid, statusBayar, kembalian } = payment;
    const lunas = statusBayar === "lunas";

    await conn.execute(
      `UPDATE transactions
       SET jumlah_bayar = ?, kembalian = ?, status_bayar = ?, metode_bayar = ?, ref_payment = ?
       WHERE id = ?`,
      [newPaid, kembalian, statusBayar, data.metode_bayar, ref || null, trx.id]
    );

    if (lunas && trx.wo_status === "selesai") {
      await conn.execute("UPDATE work_orders SET status = 'diambil' WHERE id = ?", [trx.wo_id]);
    }

    await conn.commit();
    revalidatePath("/dashboard/transactions");
    revalidatePath("/dashboard/work-orders");
    revalidatePath(`/dashboard/work-orders/${trx.wo_id}`);
    return { success: true as const, status_bayar: statusBayar };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
