"use server";

import { revalidatePath } from "next/cache";
import pool, { rowOf, rowsOf } from "@/lib/db";
import { requireUser } from "@/lib/session";
import type { CountRow, NotificationRow } from "@/lib/types";

function revalidateNotificationPages() {
  revalidatePath("/customer");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/notifications");
}

export async function getNotifications(): Promise<NotificationRow[]> {
  const session = await requireUser();
  const [rows] = await pool.execute(
    `SELECT n.id, n.wo_id, n.judul, n.pesan, n.channel, n.is_read, n.sent_at, wo.no_wo
     FROM notifications n
     LEFT JOIN work_orders wo ON wo.id = n.wo_id
     WHERE n.user_id = ?
     ORDER BY n.sent_at DESC, n.id DESC
     LIMIT 50`,
    [session.id]
  );
  return rowsOf<NotificationRow>(rows);
}

export async function getUnreadNotificationCount() {
  const session = await requireUser();
  const [rows] = await pool.execute(
    "SELECT COUNT(*) AS cnt FROM notifications WHERE user_id = ? AND is_read = FALSE",
    [session.id]
  );
  return Number(rowOf<CountRow>(rows)?.cnt ?? 0);
}

export async function markNotificationRead(id: string): Promise<void> {
  const session = await requireUser();
  await pool.execute(
    "UPDATE notifications SET is_read = TRUE WHERE id = ? AND user_id = ?",
    [id, session.id]
  );
  revalidateNotificationPages();
}

export async function markAllNotificationsRead(): Promise<void> {
  const session = await requireUser();
  await pool.execute(
    "UPDATE notifications SET is_read = TRUE WHERE user_id = ? AND is_read = FALSE",
    [session.id]
  );
  revalidateNotificationPages();
}
