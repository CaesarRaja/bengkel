import { redirect } from "next/navigation";
import { getSession, type SessionUser } from "@/lib/session";
import { canAccess, ROLE_HOME } from "@/lib/access";

export { canAccess, ROLE_HOME } from "@/lib/access";

/**
 * Guard untuk Server Component halaman. Melempar redirect bila belum login
 * atau role tidak berhak atas halaman tersebut.
 */
export async function requirePageAccess(pathname: string): Promise<SessionUser> {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!canAccess(session.role, pathname)) redirect(ROLE_HOME[session.role]);
  return session;
}
