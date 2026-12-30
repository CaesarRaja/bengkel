import type { PoolConnection } from "mysql2/promise";
import pool, { rowOf } from "@/lib/db";
import { calcWorkOrderTotal } from "@/lib/calc";
import type { SessionUser } from "@/lib/session";
import type { WorkOrderStatus } from "@/lib/types";

export function parseDateTime(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error("Tanggal estimasi tidak valid");
  return date;
}

export async function getMechanicId(userId: string, conn?: PoolConnection): Promise<string | null> {
  const executor = conn ?? pool;
  const [rows] = await executor.execute("SELECT id FROM mechanics WHERE user_id = ?", [userId]);
  return rowOf<{ id: string }>(rows)?.id ?? null;
}

type LockedWorkOrder = {
  id: string;
  status: WorkOrderStatus;
  mechanic_id: string | null;
};

export async function lockEditableWorkOrder(
  conn: PoolConnection,
  woId: string,
  session: SessionUser
): Promise<LockedWorkOrder> {
  const [rows] = await conn.execute(
    "SELECT id, status, mechanic_id FROM work_orders WHERE id = ? FOR UPDATE",
    [woId]
  );
  const wo = rowOf<LockedWorkOrder>(rows);
  if (!wo) throw new Error("Work order tidak ditemukan");

  if (session.role === "mekanik") {
    const mechanicId = await getMechanicId(session.id, conn);
    if (!mechanicId || mechanicId !== wo.mechanic_id) throw new Error("Forbidden");
  }

  if (wo.status !== "pending" && wo.status !== "dikerjakan") {
    throw new Error("Work order sudah tidak dapat diubah");
  }

  return wo;
}

export async function logMechanic(
  conn: PoolConnection,
  woId: string,
  mechanicId: string | null,
  aktivitas: string,
  keterangan?: string | null
) {
  if (!mechanicId) return;
  await conn.execute(
    "INSERT INTO mechanic_logs (id, wo_id, mechanic_id, aktivitas, keterangan) VALUES (?, ?, ?, ?, ?)",
    [crypto.randomUUID(), woId, mechanicId, aktivitas, keterangan || null]
  );
}

export async function recalcWO(conn: PoolConnection, woId: string) {
  const [jasa] = await conn.execute(
    "SELECT COALESCE(SUM(subtotal), 0) AS total FROM wo_services WHERE wo_id = ?",
    [woId]
  );
  const [parts] = await conn.execute(
    "SELECT COALESCE(SUM(subtotal), 0) AS total FROM wo_spare_parts WHERE wo_id = ?",
    [woId]
  );
  const [woRows] = await conn.execute(
    "SELECT diskon FROM work_orders WHERE id = ?",
    [woId]
  );

  const jasaTotal = Number(rowOf<{ total: number | string }>(jasa)?.total ?? 0);
  const partsTotal = Number(rowOf<{ total: number | string }>(parts)?.total ?? 0);
  const diskon = Number(rowOf<{ diskon: number | string }>(woRows)?.diskon ?? 0);
  const totalAkhir = calcWorkOrderTotal(jasaTotal, partsTotal, diskon);

  await conn.execute(
    `UPDATE work_orders SET total_biaya_jasa = ?, total_biaya_part = ?, total_akhir = ? WHERE id = ?`,
    [jasaTotal, partsTotal, totalAkhir, woId]
  );
}
