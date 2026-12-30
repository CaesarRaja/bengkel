import { getNotifications } from "@/lib/actions/notifications";
import { NotificationList } from "@/lib/components/notifications";
import { requirePageAccess } from "@/lib/permissions";

export default async function NotificationsPage() {
  await requirePageAccess("/dashboard/notifications");
  const notifications = await getNotifications();

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight mb-1">Notifikasi</h1>
      <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6">
        Pemberitahuan terkait work order dan aktivitas Anda.
      </p>
      <NotificationList notifications={notifications} showWorkOrderLink />
    </div>
  );
}
