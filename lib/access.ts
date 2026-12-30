import type { Role } from "@/lib/types";

export const ROLE_HOME: Record<Role, string> = {
  admin: "/dashboard",
  kasir: "/dashboard",
  mekanik: "/dashboard",
  customer: "/customer",
};

type RouteRule = {
  path: string;
  roles: Role[];
};

const STAFF: Role[] = ["admin", "kasir", "mekanik"];

/**
 * Daftar aturan akses halaman /dashboard/*.
 * Aturan paling spesifik (path terpanjang) yang berlaku.
 */
export const ROUTE_RULES: RouteRule[] = [
  { path: "/dashboard/users", roles: ["admin"] },
  { path: "/dashboard/services", roles: ["admin"] },
  { path: "/dashboard/spare-parts", roles: ["admin"] },
  { path: "/dashboard/bookings", roles: ["admin", "kasir"] },
  { path: "/dashboard/customers", roles: ["admin", "kasir"] },
  { path: "/dashboard/vehicles", roles: ["admin", "kasir"] },
  { path: "/dashboard/transactions", roles: ["admin", "kasir"] },
  { path: "/dashboard/work-orders", roles: STAFF },
  { path: "/dashboard/notifications", roles: STAFF },
  { path: "/dashboard", roles: STAFF },
  { path: "/customer", roles: ["customer"] },
];

export function canAccess(role: Role, pathname: string): boolean {
  const match = ROUTE_RULES.filter(
    (rule) => pathname === rule.path || pathname.startsWith(rule.path + "/")
  ).sort((a, b) => b.path.length - a.path.length)[0];

  return match ? match.roles.includes(role) : false;
}
