import type { PaymentStatus } from "@/lib/types";

/** Memastikan qty berupa bilangan bulat minimal 1. */
export function normalizeQty(value: number | string, fallback = 1): number {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) && n >= 1 ? n : fallback;
}

/** Subtotal satu item jasa/spare part. */
export function calcSubtotal(hargaSatuan: number | string, qty: number): number {
  return Math.round(Number(hargaSatuan) * qty * 100) / 100;
}

/** Total akhir work order: jasa + part - diskon, tidak pernah negatif. */
export function calcWorkOrderTotal(
  totalJasa: number | string,
  totalPart: number | string,
  diskon: number | string
): number {
  return Math.max(0, Number(totalJasa) + Number(totalPart) - Number(diskon || 0));
}

export type InitialPaymentResult =
  | { error: string }
  | { grandTotal: number; statusBayar: PaymentStatus; kembalian: number };

/** Validasi & hitung grand total + status pembayaran awal transaksi. */
export function calcInitialPayment(input: {
  totalTagihan: number | string;
  diskonTambahan: number | string;
  pajak: number | string;
  jumlahBayar: number | string;
}): InitialPaymentResult {
  const totalTagihan = Number(input.totalTagihan);
  const diskon = Number(input.diskonTambahan || 0);
  const pajak = Number(input.pajak || 0);
  const jumlahBayar = Number(input.jumlahBayar);

  if (
    ![totalTagihan, diskon, pajak, jumlahBayar].every(Number.isFinite) ||
    diskon < 0 ||
    pajak < 0 ||
    jumlahBayar < 0
  ) {
    return { error: "Nominal pembayaran tidak valid" };
  }
  if (diskon > totalTagihan) {
    return { error: "Diskon melebihi total tagihan" };
  }

  const grandTotal = totalTagihan - diskon + pajak;
  if (grandTotal < 0) {
    return { error: "Total tagihan tidak valid" };
  }

  const lunas = jumlahBayar >= grandTotal;
  const statusBayar: PaymentStatus = lunas
    ? "lunas"
    : jumlahBayar > 0
      ? "cicil"
      : "belum_lunas";
  const kembalian = lunas ? jumlahBayar - grandTotal : 0;

  return { grandTotal, statusBayar, kembalian };
}

export type AdditionalPaymentResult =
  | { error: string }
  | { newPaid: number; statusBayar: PaymentStatus; kembalian: number };

/** Hitung pembayaran tambahan (cicilan/pelunasan). */
export function calcAdditionalPayment(input: {
  grandTotal: number | string;
  currentPaid: number | string;
  bayar: number | string;
}): AdditionalPaymentResult {
  const grandTotal = Number(input.grandTotal);
  const currentPaid = Number(input.currentPaid);
  const bayar = Number(input.bayar);

  if (!Number.isFinite(bayar) || bayar <= 0) {
    return { error: "Jumlah bayar harus lebih dari 0" };
  }
  if (!Number.isFinite(grandTotal) || !Number.isFinite(currentPaid)) {
    return { error: "Data transaksi tidak valid" };
  }

  const newPaid = currentPaid + bayar;
  const lunas = newPaid >= grandTotal;
  return {
    newPaid,
    statusBayar: lunas ? "lunas" : "cicil",
    kembalian: lunas ? newPaid - grandTotal : 0,
  };
}

/** Cek ketersediaan stok. */
export function hasEnoughStock(stok: number | string, qty: number): boolean {
  return Number(stok) >= qty;
}

/** Stok setelah pemakaian; minimal 0. */
export function calcStockAfter(stok: number | string, qty: number): number {
  return Math.max(0, Number(stok) - qty);
}
