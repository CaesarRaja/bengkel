import { test } from "node:test";
import assert from "node:assert/strict";
import {
  signToken,
  verifyToken,
  hashPassword,
  comparePassword,
  type UserPayload,
} from "../lib/auth";

const payload: UserPayload = {
  id: "user-1",
  nama: "Admin Demo",
  email: "admin@bengkelku.com",
  role: "admin",
};

test("signToken -> verifyToken mengembalikan payload yang sama", async () => {
  process.env.JWT_SECRET = "test-secret-unit-test";
  const token = await signToken(payload);
  assert.equal(typeof token, "string");
  assert.ok(token.split(".").length === 3);

  const decoded = await verifyToken(token);
  assert.ok(decoded);
  assert.equal(decoded.id, payload.id);
  assert.equal(decoded.email, payload.email);
  assert.equal(decoded.role, payload.role);
});

test("verifyToken menolak token rusak dan secret berbeda", async () => {
  process.env.JWT_SECRET = "test-secret-unit-test";
  const token = await signToken(payload);

  assert.equal(await verifyToken("bukan-token-jwt"), null);
  assert.equal(await verifyToken(`${token}x`), null);

  process.env.JWT_SECRET = "secret-lain";
  assert.equal(await verifyToken(token), null);

  process.env.JWT_SECRET = "test-secret-unit-test";
});

test("signToken gagal jika JWT_SECRET kosong", async () => {
  const previous = process.env.JWT_SECRET;
  delete process.env.JWT_SECRET;
  try {
    await assert.rejects(() => signToken(payload), /JWT_SECRET/);
  } finally {
    process.env.JWT_SECRET = previous ?? "test-secret-unit-test";
  }
});

test("hashPassword & comparePassword memverifikasi password dengan benar", async () => {
  const hash = await hashPassword("rahasia123");
  assert.notEqual(hash, "rahasia123");
  assert.equal(await comparePassword("rahasia123", hash), true);
  assert.equal(await comparePassword("salah", hash), false);
});
