import { markAllNotificationsRead, markNotificationRead } from "@/lib/actions/notifications";
import { IconBell } from "@/lib/components/icons";
import type { NotificationRow } from "@/lib/types";

export function NotificationList({
  notifications,
  limit,
  showWorkOrderLink = false,
}: {
  notifications: NotificationRow[];
  limit?: number;
  showWorkOrderLink?: boolean;
}) {
  const list = limit ? notifications.slice(0, limit) : notifications;
  const unread = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <span className="text-zinc-400"><IconBell /></span>
          <h2 className="text-base font-semibold">Notifikasi</h2>
          {unread > 0 && (
            <span className="rounded-full bg-orange-100 dark:bg-orange-950/40 px-2 py-0.5 text-xs font-medium text-orange-700 dark:text-orange-300">
              {unread} belum dibaca
            </span>
          )}
        </div>
        {unread > 0 && (
          <form action={markAllNotificationsRead}>
            <button type="submit" className="text-xs font-medium text-orange-600 hover:text-orange-700">
              Tandai semua dibaca
            </button>
          </form>
        )}
      </div>

      {list.length === 0 ? (
        <p className="text-sm text-zinc-400">Belum ada notifikasi</p>
      ) : (
        <ul className="space-y-3">
          {list.map((n) => {
            const isUnread = !n.is_read;
            return (
              <li
                key={n.id}
                className={`rounded-lg border p-4 ${
                  isUnread
                    ? "border-orange-200 dark:border-orange-900 bg-orange-50/60 dark:bg-orange-950/20"
                    : "border-zinc-200 dark:border-zinc-800"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {isUnread && <span className="h-2 w-2 shrink-0 rounded-full bg-orange-500" />}
                      <p className="text-sm font-medium">{n.judul}</p>
                    </div>
                    {n.pesan && <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">{n.pesan}</p>}
                    <p className="text-[11px] text-zinc-400 mt-1.5">
                      {new Date(n.sent_at).toLocaleString("id-ID")}
                      {n.no_wo ? (
                        showWorkOrderLink && n.wo_id ? (
                          <>
                            {" · "}
                            <a href={`/dashboard/work-orders/${n.wo_id}`} className="text-orange-600 hover:text-orange-700 font-medium">
                              {n.no_wo}
                            </a>
                          </>
                        ) : (
                          ` · ${n.no_wo}`
                        )
                      ) : null}
                    </p>
                  </div>
                  {isUnread && (
                    <form action={markNotificationRead.bind(null, n.id)}>
                      <button type="submit" className="shrink-0 text-xs font-medium text-orange-600 hover:text-orange-700">
                        Tandai dibaca
                      </button>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
