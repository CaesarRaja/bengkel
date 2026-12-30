import { test } from "node:test";
import assert from "node:assert/strict";
import { canAccess, ROLE_HOME } from "../lib/access";
import type { Role } from "../lib/types";

const ALL_ROLES: Role[] = ["admin", "kasir", "mekanik", "customer"];

test("matriks otorisasi halaman dashboard per role", () => {
  const cases: Array<[Role, string, boolean]> = [
    // users: hanya admin
    ["admin", "/dashboard/users", true],
    ["kasir", "/dashboard/users", false],
    ["mekanik", "/dashboard/users", false],
    ["customer", "/dashboard/users", false],
    // services & spare-parts: hanya admin
    ["admin", "/dashboard/services", true],
    ["kasir", "/dashboard/services", false],
    ["admin", "/dashboard/spare-parts", true],
    ["kasir", "/dashboard/spare-parts", false],
    // customers, vehicles, transactions, bookings: admin & kasir
    ["admin", "/dashboard/customers", true],
    ["kasir", "/dashboard/customers", true],
    ["mekanik", "/dashboard/customers", false],
    ["admin", "/dashboard/vehicles", true],
    ["kasir", "/dashboard/vehicles", true],
    ["mekanik", "/dashboard/vehicles", false],
    ["admin", "/dashboard/transactions", true],
    ["kasir", "/dashboard/transactions", true],
    ["mekanik", "/dashboard/transactions", false],
    ["admin", "/dashboard/bookings", true],
    ["kasir", "/dashboard/bookings", true],
    ["mekanik", "/dashboard/bookings", false],
    // work orders & notifications: semua staff
    ["admin", "/dashboard/work-orders", true],
    ["kasir", "/dashboard/work-orders", true],
    ["mekanik", "/dashboard/work-orders", true],
    ["customer", "/dashboard/work-orders", false],
    ["admin", "/dashboard/notifications", true],
    ["kasir", "/dashboard/notifications", true],
    ["mekanik", "/dashboard/notifications", true],
    ["customer", "/dashboard/notifications", false],
    // dashboard utama: staff saja
    ["admin", "/dashboard", true],
    ["kasir", "/dashboard", true],
    ["mekanik", "/dashboard", true],
    ["customer", "/dashboard", false],
    // area customer: hanya customer
    ["customer", "/customer", true],
    ["admin", "/customer", false],
    ["kasir", "/customer", false],
    ["mekanik", "/customer", false],
  ];

  for (const [role, pathname, expected] of cases) {
    assert.equal(canAccess(role, pathname), expected, `${role} -> ${pathname}`);
  }
});

test("sub-path mengikuti aturan paling spesifik", () => {
  assert.equal(canAccess("mekanik", "/dashboard/work-orders/abc-123"), true);
  assert.equal(canAccess("kasir", "/dashboard/users/abc"), false);
  assert.equal(canAccess("admin", "/dashboard/users/abc"), true);
  assert.equal(canAccess("customer", "/customer/anything"), true);
  assert.equal(canAccess("admin", "/customer/anything"), false);
});

test("path di luar aturan ditolak untuk semua role", () => {
  for (const role of ALL_ROLES) {
    assert.equal(canAccess(role, "/login"), false);
    assert.equal(canAccess(role, "/dashboardx"), false);
    assert.equal(canAccess(role, "/"), false);
  }
  // Sub-path /dashboard/* tanpa aturan khusus jatuh ke aturan /dashboard (staff)
  assert.equal(canAccess("admin", "/dashboard/tidak-ada"), true);
  assert.equal(canAccess("customer", "/dashboard/tidak-ada"), false);
});

test("ROLE_HOME mengarah ke halaman awal yang benar", () => {
  assert.equal(ROLE_HOME.admin, "/dashboard");
  assert.equal(ROLE_HOME.kasir, "/dashboard");
  assert.equal(ROLE_HOME.mekanik, "/dashboard");
  assert.equal(ROLE_HOME.customer, "/customer");
});
