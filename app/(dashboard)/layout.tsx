import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { getUnreadNotificationCount } from "@/lib/actions/notifications";
import Sidebar from "./sidebar";
import { logout } from "@/lib/actions/auth";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role === "customer") redirect("/customer");
  const unreadCount = await getUnreadNotificationCount();

  return (
    <div className="flex min-h-full">
      <Sidebar session={session} logoutAction={logout} unreadCount={unreadCount} />
      <main className="flex-1 min-w-0 w-full pt-20 px-4 pb-8 md:ml-64 md:p-8">
        {children}
      </main>
    </div>
  );
}
