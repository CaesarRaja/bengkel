import type { PoolConnection } from "mysql2/promise";
import { rowOf, rowsOf } from "@/lib/db";

type Executor = Pick<PoolConnection, "execute">;

export async function createNotification(
  executor: Executor,
  userId: string,
  data: { woId?: string | null; judul: string; pesan: string }
) {
  await executor.execute(
    "INSERT INTO notifications (id, user_id, wo_id, judul, pesan, channel) VALUES (?, ?, ?, ?, ?, 'in_app')",
    [crypto.randomUUID(), userId, data.woId || null, data.judul, data.pesan]
  );
}

export async function notifyCustomerOfWO(
  executor: Executor,
  woId: string,
  judul: string,
  pesan: string
) {
  const [rows] = await executor.execute(
    `SELECT c.user_id FROM work_orders wo
     JOIN vehicles v ON v.id = wo.vehicle_id
     JOIN customers c ON c.id = v.customer_id
     WHERE wo.id = ?`,
    [woId]
  );
  const userId = rowOf<{ user_id: string }>(rows)?.user_id;
  if (!userId) return;
  await createNotification(executor, userId, { woId, judul, pesan });
}

export async function notifyMechanicOfWO(
  executor: Executor,
  woId: string,
  mechanicId: string | null | undefined,
  judul: string,
  pesan: string
) {
  if (!mechanicId) return;
  const [rows] = await executor.execute(
    "SELECT user_id FROM mechanics WHERE id = ?",
    [mechanicId]
  );
  const userId = rowOf<{ user_id: string }>(rows)?.user_id;
  if (!userId) return;
  await createNotification(executor, userId, { woId, judul, pesan });
}

export async function notifyRoles(
  executor: Executor,
  roles: string[],
  data: { woId?: string | null; judul: string; pesan: string }
) {
  if (roles.length === 0) return;
  const placeholders = roles.map(() => "?").join(", ");
  const [rows] = await executor.execute(
    `SELECT id FROM users WHERE role IN (${placeholders}) AND is_active = 1`,
    roles
  );
  for (const row of rowsOf<{ id: string }>(rows)) {
    await createNotification(executor, row.id, data);
  }
}
