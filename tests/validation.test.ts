import { test } from "node:test";
import assert from "node:assert/strict";
import {
  requireText,
  optionalText,
  requireNumber,
  optionalNumber,
  isEmail,
  requireEmail,
} from "../lib/validation";

test("requireText: wajib isi, trim, batas panjang", () => {
  assert.equal(requireText("  Budi  ", "Nama"), "Budi");
  assert.throws(() => requireText("", "Nama"), /Nama wajib diisi/);
  assert.throws(() => requireText("   ", "Nama"), /Nama wajib diisi/);
  assert.throws(() => requireText(null, "Nama"), /Nama wajib diisi/);
  assert.throws(() => requireText("abcdef", "Nama", 5), /Nama maksimal 5 karakter/);
  assert.equal(requireText("abcde", "Nama", 5), "abcde");
});

test("optionalText: kosong menjadi null", () => {
  assert.equal(optionalText(""), null);
  assert.equal(optionalText("   "), null);
  assert.equal(optionalText(null), null);
  assert.equal(optionalText("  catatan "), "catatan");
  assert.throws(() => optionalText("terlalu panjang", 5), /Teks maksimal 5 karakter/);
});

test("requireNumber: validasi angka, bulat, rentang", () => {
  assert.equal(requireNumber("15000", "Harga"), 15000);
  assert.equal(requireNumber(0, "Stok", { min: 0 }), 0);
  assert.throws(() => requireNumber("", "Harga"), /Harga tidak valid/);
  assert.throws(() => requireNumber("abc", "Harga"), /Harga tidak valid/);
  assert.throws(() => requireNumber(1.5, "Qty", { integer: true }), /Qty harus berupa bilangan bulat/);
  assert.throws(() => requireNumber(-1, "Harga", { min: 0 }), /Harga minimal 0/);
  assert.throws(() => requireNumber(10000, "Tahun", { max: 9999 }), /Tahun maksimal 9999/);
});

test("optionalNumber: kosong menjadi null, selain itu divalidasi", () => {
  assert.equal(optionalNumber("", "Tahun"), null);
  assert.equal(optionalNumber(null, "Tahun"), null);
  assert.equal(optionalNumber(undefined, "Tahun"), null);
  assert.equal(optionalNumber("2020", "Tahun", { integer: true, min: 0 }), 2020);
  assert.throws(() => optionalNumber("abc", "Tahun"), /Tahun tidak valid/);
});

test("isEmail & requireEmail", () => {
  assert.equal(isEmail("a@b.com"), true);
  assert.equal(isEmail("a@b"), false);
  assert.equal(isEmail("a b@c.com"), false);
  assert.equal(requireEmail("  admin@bengkelku.com "), "admin@bengkelku.com");
  assert.throws(() => requireEmail("bukan-email"), /Email tidak valid/);
  assert.throws(() => requireEmail(""), /Email wajib diisi/);
});
