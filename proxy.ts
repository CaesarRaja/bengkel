import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth";

const publicRoutes = ["/login", "/signup", "/"];
const rolePrefixes: Record<string, string[]> = {
  admin: ["/dashboard", "/users", "/services", "/spare-parts", "/customers", "/vehicles", "/work-orders", "/transactions", "/bookings", "/reports"],
  kasir: ["/dashboard", "/customers", "/vehicles", "/work-orders", "/transactions"],
  mekanik: ["/dashboard", "/work-orders"],
  customer: ["/", "/customer"],
};

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (publicRoutes.includes(pathname)) {
    return NextResponse.next();
  }

  const token = request.cookies.get("session")?.value;
  if (!token) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const payload = await verifyToken(token);
  if (!payload) {
    const res = NextResponse.redirect(new URL("/login", request.url));
    res.cookies.delete("session");
    return res;
  }

  const allowed = rolePrefixes[payload.role] || [];
  const canAccess = allowed.some((prefix) => pathname === prefix || pathname.startsWith(prefix + "/"));
  if (!canAccess) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
