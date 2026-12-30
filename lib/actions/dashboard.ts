"use server";

import pool, { rowOf } from "@/lib/db";
import { requireStaff } from "@/lib/session";
import { getMechanicId } from "@/lib/work-order-helpers";
import type { DashboardStats, TotalRow } from "@/lib/types";

export async function getDashboardStats(): Promise<DashboardStats> {
  const session = await requireStaff();

  if (session.role === "mekanik") {
    const mechanicId = await getMechanicId(session.id);
    if (!mechanicId) {
      return {
        totalWo: 0, woPending: 0, woInProgress: 0, woDone: 0, totalWoCompleted: 0,
        totalRevenue: 0, totalCustomers: 0, totalVehicles: 0, lowStockItems: 0,
      };
    }
    const [[woCount], [woPending], [woProgress], [woDone], [mechRow]] = await Promise.all([
      pool.execute("SELECT COUNT(*) AS total FROM work_orders WHERE mechanic_id = ?", [mechanicId]),
      pool.execute("SELECT COUNT(*) AS total FROM work_orders WHERE mechanic_id = ? AND status = 'pending'", [mechanicId]),
      pool.execute("SELECT COUNT(*) AS total FROM work_orders WHERE mechanic_id = ? AND status = 'dikerjakan'", [mechanicId]),
      pool.execute("SELECT COUNT(*) AS total FROM work_orders WHERE mechanic_id = ? AND status = 'selesai'", [mechanicId]),
      pool.execute("SELECT total_wo_selesai FROM mechanics WHERE id = ?", [mechanicId]),
    ]);
    return {
      totalWo: Number(rowOf<TotalRow>(woCount)?.total ?? 0),
      woPending: Number(rowOf<TotalRow>(woPending)?.total ?? 0),
      woInProgress: Number(rowOf<TotalRow>(woProgress)?.total ?? 0),
      woDone: Number(rowOf<TotalRow>(woDone)?.total ?? 0),
      totalWoCompleted: Number(rowOf<{ total_wo_selesai: number }>(mechRow)?.total_wo_selesai ?? 0),
      totalRevenue: 0,
      totalCustomers: 0,
      totalVehicles: 0,
      lowStockItems: 0,
    };
  }

  const [lowStock] = await pool.execute("SELECT COUNT(*) AS total FROM spare_parts WHERE stok <= stok_minimum");
  const lowStockItems = Number(rowOf<TotalRow>(lowStock)?.total ?? 0);

  const [woCount] = await pool.execute("SELECT COUNT(*) AS total FROM work_orders");
  const [woPending] = await pool.execute("SELECT COUNT(*) AS total FROM work_orders WHERE status = 'pending'");
  const [woProgress] = await pool.execute("SELECT COUNT(*) AS total FROM work_orders WHERE status = 'dikerjakan'");
  const [woDone] = await pool.execute("SELECT COUNT(*) AS total FROM work_orders WHERE status = 'selesai'");
  const [totalRevenue] = await pool.execute("SELECT COALESCE(SUM(jumlah_bayar), 0) AS total FROM transactions");
  const [totalCustomers] = await pool.execute("SELECT COUNT(*) AS total FROM customers WHERE deleted_at IS NULL");
  const [totalVehicles] = await pool.execute(
    `SELECT COUNT(*) AS total
     FROM vehicles v
     JOIN customers c ON c.id = v.customer_id
     WHERE v.deleted_at IS NULL AND c.deleted_at IS NULL`
  );

  return {
    totalWo: Number(rowOf<TotalRow>(woCount)?.total ?? 0),
    woPending: Number(rowOf<TotalRow>(woPending)?.total ?? 0),
    woInProgress: Number(rowOf<TotalRow>(woProgress)?.total ?? 0),
    woDone: Number(rowOf<TotalRow>(woDone)?.total ?? 0),
    totalWoCompleted: 0,
    totalRevenue: Number(rowOf<TotalRow>(totalRevenue)?.total ?? 0),
    totalCustomers: Number(rowOf<TotalRow>(totalCustomers)?.total ?? 0),
    totalVehicles: Number(rowOf<TotalRow>(totalVehicles)?.total ?? 0),
    lowStockItems,
  };
}
