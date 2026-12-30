import { requirePageAccess } from "@/lib/permissions";
import { getDashboardStats } from "@/lib/actions/dashboard";
import { getNotifications } from "@/lib/actions/notifications";
import { NotificationList } from "@/lib/components/notifications";
import { IconClipboard, IconTrendUp, IconUsers, IconCar, IconCheck } from "@/lib/components/icons";

export default async function DashboardPage() {
  const session = await requirePageAccess("/dashboard");
  const [stats, notifications] = await Promise.all([getDashboardStats(), getNotifications()]);

  const cards = [
    {
      label: "Total Work Order",
      value: stats.totalWo,
      icon: IconClipboard,
      color: "text-blue-600 dark:text-blue-400",
      bg: "bg-blue-50 dark:bg-blue-950/30",
    },
    ...(session.role === "mekanik"
      ? [
          {
            label: "Total WO Selesai",
            value: stats.totalWoCompleted,
            icon: IconCheck,
            color: "text-emerald-600 dark:text-emerald-400",
            bg: "bg-emerald-50 dark:bg-emerald-950/30",
          },
        ]
      : []),
    ...(session.role !== "mekanik"
      ? [
          {
            label: "Pendapatan",
            value: `Rp ${(stats.totalRevenue || 0).toLocaleString("id-ID")}`,
            icon: IconTrendUp,
            color: "text-emerald-600 dark:text-emerald-400",
            bg: "bg-emerald-50 dark:bg-emerald-950/30",
          },
          {
            label: "Pelanggan",
            value: stats.totalCustomers,
            icon: IconUsers,
            color: "text-purple-600 dark:text-purple-400",
            bg: "bg-purple-50 dark:bg-purple-950/30",
          },
          {
            label: "Kendaraan",
            value: stats.totalVehicles,
            icon: IconCar,
            color: "text-indigo-600 dark:text-indigo-400",
            bg: "bg-indigo-50 dark:bg-indigo-950/30",
          },
        ]
      : []),
  ];

  const statusCards = [
    { label: "Pending", value: stats.woPending, color: "text-yellow-600 dark:text-yellow-400" },
    { label: "Dikerjakan", value: stats.woInProgress, color: "text-orange-600 dark:text-orange-400" },
    { label: "Selesai", value: stats.woDone, color: "text-green-600 dark:text-green-400" },
    ...(session.role === "mekanik"
      ? []
      : [{ label: "Stok Menipis", value: stats.lowStockItems, color: "text-red-600 dark:text-red-400" }]),
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight mb-1">Dashboard</h1>
      <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-8">
        Selamat datang kembali, {session.nama}
      </p>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 transition-shadow hover:shadow-sm"
            >
              <div className="flex items-center justify-between mb-3">
                <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${card.bg} ${card.color}`}>
                  <Icon />
                </span>
              </div>
              <p className={`text-2xl font-bold ${card.color}`}>{card.value}</p>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">{card.label}</p>
            </div>
          );
        })}
      </div>

      <h2 className="text-base font-semibold mb-4">Status Work Order</h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statusCards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5"
          >
            <p className={`text-2xl font-bold ${card.color}`}>{card.value}</p>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold">Notifikasi Terbaru</h2>
          <a href="/dashboard/notifications" className="text-sm text-orange-600 hover:text-orange-700 font-medium">
            Lihat semua
          </a>
        </div>
        <NotificationList notifications={notifications} limit={5} showWorkOrderLink />
      </div>
    </div>
  );
}
