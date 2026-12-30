"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { UserPayload } from "@/lib/auth";
import {
  IconDashboard,
  IconUser,
  IconUsers,
  IconCar,
  IconWrench,
  IconGear,
  IconClipboard,
  IconCreditCard,
  IconCalendar,
  IconBell,
  IconLogOut,
} from "@/lib/components/icons";

const menuItems = {
  admin: [
    { label: "Dashboard", href: "/dashboard", icon: IconDashboard },
    { label: "Users", href: "/dashboard/users", icon: IconUser },
    { label: "Customers", href: "/dashboard/customers", icon: IconUsers },
    { label: "Vehicles", href: "/dashboard/vehicles", icon: IconCar },
    { label: "Services", href: "/dashboard/services", icon: IconWrench },
    { label: "Spare Parts", href: "/dashboard/spare-parts", icon: IconGear },
    { label: "Work Orders", href: "/dashboard/work-orders", icon: IconClipboard },
    { label: "Transactions", href: "/dashboard/transactions", icon: IconCreditCard },
    { label: "Bookings", href: "/dashboard/bookings", icon: IconCalendar },
    { label: "Notifications", href: "/dashboard/notifications", icon: IconBell },
  ],
  kasir: [
    { label: "Dashboard", href: "/dashboard", icon: IconDashboard },
    { label: "Customers", href: "/dashboard/customers", icon: IconUsers },
    { label: "Vehicles", href: "/dashboard/vehicles", icon: IconCar },
    { label: "Work Orders", href: "/dashboard/work-orders", icon: IconClipboard },
    { label: "Transactions", href: "/dashboard/transactions", icon: IconCreditCard },
    { label: "Bookings", href: "/dashboard/bookings", icon: IconCalendar },
    { label: "Notifications", href: "/dashboard/notifications", icon: IconBell },
  ],
  mekanik: [
    { label: "Dashboard", href: "/dashboard", icon: IconDashboard },
    { label: "Work Orders", href: "/dashboard/work-orders", icon: IconClipboard },
    { label: "Notifications", href: "/dashboard/notifications", icon: IconBell },
  ],
  customer: [],
};

export default function Sidebar({
  session,
  logoutAction,
  unreadCount = 0,
}: {
  session: UserPayload;
  logoutAction: () => Promise<void>;
  unreadCount?: number;
}) {
  const pathname = usePathname();
  const items = menuItems[session.role] || [];
  // Drawer hanya terbuka untuk pathname saat tombol menu diklik; otomatis
  // tertutup ketika navigasi mengubah pathname tanpa perlu effect.
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;
  const setOpen = (value: boolean) => setOpenPath(value ? pathname : null);

  return (
    <>
      {/* Top bar mobile */}
      <header className="md:hidden fixed top-0 inset-x-0 z-30 h-16 flex items-center gap-3 border-b border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-black/90 backdrop-blur-sm px-4">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Buka menu navigasi"
          aria-expanded={open}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="4" y1="6" x2="20" y2="6" />
            <line x1="4" y1="12" x2="20" y2="12" />
            <line x1="4" y1="18" x2="20" y2="18" />
          </svg>
        </button>
        <Link href="/dashboard" className="text-lg font-bold tracking-tight flex items-center gap-2">
          <IconGear />
          BengkelKu
        </Link>
      </header>

      {/* Overlay drawer */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed left-0 top-0 bottom-0 z-50 w-64 border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex flex-col transition-transform duration-200 md:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="Navigasi utama"
      >
        <div className="h-16 flex items-center justify-between px-6 border-b border-zinc-200 dark:border-zinc-800">
          <Link href="/dashboard" className="text-lg font-bold tracking-tight flex items-center gap-2">
            <IconGear />
            BengkelKu
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Tutup menu navigasi"
            className="md:hidden text-zinc-400 hover:text-zinc-600 text-xl leading-none"
          >
            &times;
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">
          {items.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={isActive ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                  isActive
                    ? "bg-orange-50 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400 shadow-sm"
                    : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                }`}
              >
                <span className={`shrink-0 ${isActive ? "text-orange-500" : "text-zinc-400 dark:text-zinc-500"}`}>
                  <Icon />
                </span>
                {item.label}
                {item.href === "/dashboard/notifications" && unreadCount > 0 && (
                  <span className="ml-auto rounded-full bg-orange-500 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
                    {unreadCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-zinc-200 dark:border-zinc-800 p-4">
          <div className="mb-3 text-xs">
            <div className="font-medium text-zinc-700 dark:text-zinc-300 truncate">
              {session.nama}
            </div>
            <div className="text-zinc-400 dark:text-zinc-500 capitalize mt-0.5">
              {session.role}
            </div>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-all"
            >
              <IconLogOut />
              Logout
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
