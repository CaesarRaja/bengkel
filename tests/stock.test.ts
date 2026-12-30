import { test } from "node:test";
import assert from "node:assert/strict";
import { hasEnoughStock, calcStockAfter } from "../lib/calc";

test("hasEnoughStock: stok cukup, pas, dan kurang", () => {
  assert.equal(hasEnoughStock(10, 3), true);
  assert.equal(hasEnoughStock(3, 3), true);
  assert.equal(hasEnoughStock(2, 3), false);
  assert.equal(hasEnoughStock(0, 1), false);
  assert.equal(hasEnoughStock("5", 5), true);
  assert.equal(hasEnoughStock("4", 5), false);
});

test("calcStockAfter mengurangi stok dan tidak pernah negatif", () => {
  assert.equal(calcStockAfter(10, 3), 7);
  assert.equal(calcStockAfter(3, 3), 0);
  assert.equal(calcStockAfter(0, 2), 0);
  assert.equal(calcStockAfter("8", 5), 3);
});

test("alur stok WO: cek lalu kurangi, tolak bila kurang", () => {
  const stokAwal = 5;
  const qty = 2;
  assert.equal(hasEnoughStock(stokAwal, qty), true);
  assert.equal(calcStockAfter(stokAwal, qty), 3);

  // Permintaan melebihi stok tidak boleh mengurangi stok
  const stokSisa = 3;
  const qtyBesar = 4;
  assert.equal(hasEnoughStock(stokSisa, qtyBesar), false);
});
