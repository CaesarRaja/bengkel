import { test } from "node:test";
import assert from "node:assert/strict";
import {
  normalizeQty,
  calcSubtotal,
  calcWorkOrderTotal,
  calcInitialPayment,
  calcAdditionalPayment,
} from "../lib/calc";

test("normalizeQty: bulat minimal 1 dengan fallback", () => {
  assert.equal(normalizeQty(3), 3);
  assert.equal(normalizeQty("2"), 2);
  assert.equal(normalizeQty(2.9), 2);
  assert.equal(normalizeQty(0), 1);
  assert.equal(normalizeQty(-5), 1);
  assert.equal(normalizeQty("abc"), 1);
  assert.equal(normalizeQty("abc", 4), 4);
});

test("calcSubtotal mengalikan harga dan qty", () => {
  assert.equal(calcSubtotal(50000, 2), 100000);
  assert.equal(calcSubtotal("75000", 3), 225000);
  assert.equal(calcSubtotal(0, 5), 0);
});

test("calcWorkOrderTotal: jasa + part - diskon, minimal 0", () => {
  assert.equal(calcWorkOrderTotal(100000, 50000, 10000), 140000);
  assert.equal(calcWorkOrderTotal("100000", "50000", "0"), 150000);
  assert.equal(calcWorkOrderTotal(100000, 0, 0), 100000);
  assert.equal(calcWorkOrderTotal(100000, 0, 150000), 0);
});

test("calcInitialPayment: lunas, cicil, belum_lunas", () => {
  const lunas = calcInitialPayment({
    totalTagihan: 100000,
    diskonTambahan: 0,
    pajak: 10000,
    jumlahBayar: 150000,
  });
  assert.deepEqual(lunas, { grandTotal: 110000, statusBayar: "lunas", kembalian: 40000 });

  const pas = calcInitialPayment({
    totalTagihan: 100000,
    diskonTambahan: 20000,
    pajak: 0,
    jumlahBayar: 80000,
  });
  assert.deepEqual(pas, { grandTotal: 80000, statusBayar: "lunas", kembalian: 0 });

  const cicil = calcInitialPayment({
    totalTagihan: 200000,
    diskonTambahan: 0,
    pajak: 0,
    jumlahBayar: 50000,
  });
  assert.deepEqual(cicil, { grandTotal: 200000, statusBayar: "cicil", kembalian: 0 });

  const belum = calcInitialPayment({
    totalTagihan: 200000,
    diskonTambahan: 0,
    pajak: 0,
    jumlahBayar: 0,
  });
  assert.deepEqual(belum, { grandTotal: 200000, statusBayar: "belum_lunas", kembalian: 0 });
});

test("calcInitialPayment: input tidak valid menghasilkan error", () => {
  assert.deepEqual(
    calcInitialPayment({
      totalTagihan: 100000,
      diskonTambahan: -1,
      pajak: 0,
      jumlahBayar: 100000,
    }),
    { error: "Nominal pembayaran tidak valid" }
  );
  assert.deepEqual(
    calcInitialPayment({
      totalTagihan: 100000,
      diskonTambahan: 200000,
      pajak: 0,
      jumlahBayar: 0,
    }),
    { error: "Diskon melebihi total tagihan" }
  );
  assert.deepEqual(
    calcInitialPayment({
      totalTagihan: "abc",
      diskonTambahan: 0,
      pajak: 0,
      jumlahBayar: 100000,
    }),
    { error: "Nominal pembayaran tidak valid" }
  );
});

test("calcAdditionalPayment: cicilan dan pelunasan", () => {
  const sebagian = calcAdditionalPayment({ grandTotal: 200000, currentPaid: 50000, bayar: 50000 });
  assert.deepEqual(sebagian, { newPaid: 100000, statusBayar: "cicil", kembalian: 0 });

  const lunas = calcAdditionalPayment({ grandTotal: 200000, currentPaid: 150000, bayar: 100000 });
  assert.deepEqual(lunas, { newPaid: 250000, statusBayar: "lunas", kembalian: 50000 });

  assert.deepEqual(
    calcAdditionalPayment({ grandTotal: 200000, currentPaid: 50000, bayar: 0 }),
    { error: "Jumlah bayar harus lebih dari 0" }
  );
  assert.deepEqual(
    calcAdditionalPayment({ grandTotal: 200000, currentPaid: 0, bayar: -10 }),
    { error: "Jumlah bayar harus lebih dari 0" }
  );
});
