import Link from "next/link";
import { redirect } from "next/navigation";
import { getTransactions, createTransaction, addTransactionPayment } from "@/lib/actions/transactions";
import { getWorkOrders } from "@/lib/actions/work-orders";
import { requirePageAccess } from "@/lib/permissions";
import { getActionErrorMessage } from "@/lib/action-state";
import { SubmitButton } from "@/lib/components/form";
import {
  Table,
  Td,
  Badge,
  TableSearch,
  Pagination,
  filterRows,
  paginateRows,
  DEFAULT_PAGE_SIZE,
} from "@/lib/components/table";
import { Toast } from "@/lib/components/toast";

export default async function TransactionsPage(props: {
  searchParams?: Promise<{
    wo_id?: string;
    bayar?: string;
    success?: string;
    error?: string;
    q?: string;
    page?: string;
  }>;
}) {
  const searchParams = await props.searchParams;
  await requirePageAccess("/dashboard/transactions");
  const [transactions, orders] = await Promise.all([
    getTransactions(),
    getWorkOrders(),
  ]);

  const woId = searchParams?.wo_id;
  const targetWo = woId ? orders.find((o) => o.id === woId) : null;
  const existingTrx = targetWo
    ? transactions.find((t) => t.wo_id === targetWo.id)
    : null;

  const bayarId = searchParams?.bayar;
  const targetTrx = bayarId ? transactions.find((t) => t.id === bayarId) : null;

  const query = searchParams?.q;
  const filtered = filterRows(transactions, query, [
    "no_invoice",
    "no_wo",
    "no_polisi",
    "metode_bayar",
    "status_bayar",
    "kasir_nama",
  ]);
  const paged = paginateRows(filtered, searchParams?.page, DEFAULT_PAGE_SIZE);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Transactions</h1>
      </div>

      {searchParams?.success && <Toast message={searchParams.success} />}
      {searchParams?.error && (
        <div className="mb-4 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 px-4 py-2.5 text-sm text-red-600 dark:text-red-400">
          {searchParams.error}
        </div>
      )}

      {targetWo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Buat Pembayaran - {targetWo.no_wo}</h3>
              <Link href="/dashboard/transactions" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">
                &times;
              </Link>
            </div>
            <div className="text-sm mb-4 space-y-1 p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800">
              <p>Kendaraan: {targetWo.no_polisi} - {targetWo.merek} {targetWo.model}</p>
              <p className="text-lg font-bold">Total: Rp {Number(targetWo.total_akhir).toLocaleString("id-ID")}</p>
            </div>
            {targetWo.status !== "selesai" ? (
              <div className="space-y-4">
                <p className="text-sm text-red-600 dark:text-red-400">
                  Pembayaran hanya dapat diproses untuk work order berstatus selesai.
                </p>
                <Link href="/dashboard/work-orders" className="block text-center rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors">
                  Kembali ke Work Orders
                </Link>
              </div>
            ) : existingTrx ? (
              <div className="space-y-4">
                <p className="text-sm text-red-600 dark:text-red-400">
                  Work order ini sudah memiliki transaksi ({existingTrx.no_invoice}, status: {existingTrx.status_bayar}).
                </p>
                {existingTrx.status_bayar !== "lunas" && (
                  <Link href={`/dashboard/transactions?bayar=${existingTrx.id}`} className="block text-center rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors">
                    Tambah Pembayaran
                  </Link>
                )}
                <Link href="/dashboard/transactions" className="block text-center rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors">
                  Tutup
                </Link>
              </div>
            ) : (
              <form
                action={async (f: FormData) => {
                  "use server";
                  const res = await createTransaction({
                    wo_id: targetWo.id,
                    diskon_tambahan: Number(f.get("diskon_tambahan")) || 0,
                    pajak: Number(f.get("pajak")) || 0,
                    jumlah_bayar: Number(f.get("jumlah_bayar")),
                    metode_bayar: String(f.get("metode_bayar") || ""),
                    ref_payment: String(f.get("ref_payment") || "") || undefined,
                  }).catch((err) => ({
                    error: getActionErrorMessage(err, "Gagal memproses pembayaran"),
                  }));
                  if ("error" in res) {
                    redirect(`/dashboard/transactions?wo_id=${targetWo.id}&error=${encodeURIComponent(res.error ?? "Terjadi kesalahan")}`);
                  }
                  redirect(`/dashboard/transactions?success=${encodeURIComponent(res.status_bayar === "lunas" ? "Pembayaran berhasil dan lunas" : "Pembayaran sebagian dicatat (cicil)")}`);
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-sm font-medium mb-1">Jumlah Bayar (Rp)</label>
                  <input name="jumlah_bayar" type="number" min={0} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
                  <p className="text-xs text-zinc-400 mt-1">Bayar kurang dari grand total akan dicatat sebagai pembayaran sebagian (cicil).</p>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Metode Bayar</label>
                  <select name="metode_bayar" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500">
                    <option value="tunai">Tunai</option>
                    <option value="transfer">Transfer</option>
                    <option value="kartu">Kartu</option>
                    <option value="qris">QRIS</option>
                    <option value="lainnya">Lainnya</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Diskon Tambahan (Rp)</label>
                  <input name="diskon_tambahan" type="number" min={0} defaultValue={0} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Pajak (Rp)</label>
                  <input name="pajak" type="number" min={0} defaultValue={0} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Ref Payment <span className="text-zinc-400 font-normal">(wajib untuk non-tunai)</span>
                  </label>
                  <input name="ref_payment" maxLength={100} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
                </div>
                <div className="flex gap-3 pt-1">
                  <SubmitButton pendingText="Memproses..." className="flex-1 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors disabled:opacity-60">
                    Proses Pembayaran
                  </SubmitButton>
                  <Link href="/dashboard/transactions" className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-center">
                    Batal
                  </Link>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {targetTrx && targetTrx.status_bayar !== "lunas" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Tambah Pembayaran - {targetTrx.no_invoice}</h3>
              <Link href="/dashboard/transactions" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">
                &times;
              </Link>
            </div>
            <div className="text-sm mb-4 space-y-1 p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800">
              <p>Grand Total: Rp {Number(targetTrx.grand_total).toLocaleString("id-ID")}</p>
              <p>Sudah Dibayar: Rp {Number(targetTrx.jumlah_bayar).toLocaleString("id-ID")}</p>
              <p className="font-semibold">
                Sisa: Rp {Math.max(0, Number(targetTrx.grand_total) - Number(targetTrx.jumlah_bayar)).toLocaleString("id-ID")}
              </p>
            </div>
            <form
              action={async (f: FormData) => {
                "use server";
                const res = await addTransactionPayment({
                  transaction_id: targetTrx.id,
                  jumlah_bayar: Number(f.get("jumlah_bayar")),
                  metode_bayar: String(f.get("metode_bayar") || ""),
                  ref_payment: String(f.get("ref_payment") || "") || undefined,
                }).catch((err) => ({
                  error: getActionErrorMessage(err, "Gagal menambah pembayaran"),
                }));
                if ("error" in res) {
                  redirect(`/dashboard/transactions?bayar=${targetTrx.id}&error=${encodeURIComponent(res.error ?? "Terjadi kesalahan")}`);
                }
                redirect(`/dashboard/transactions?success=${encodeURIComponent(res.status_bayar === "lunas" ? "Pembayaran lunas" : "Pembayaran sebagian ditambahkan")}`);
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-sm font-medium mb-1">Jumlah Bayar (Rp)</label>
                <input name="jumlah_bayar" type="number" min={1} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Metode Bayar</label>
                <select name="metode_bayar" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500">
                  <option value="tunai">Tunai</option>
                  <option value="transfer">Transfer</option>
                  <option value="kartu">Kartu</option>
                  <option value="qris">QRIS</option>
                  <option value="lainnya">Lainnya</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Ref Payment <span className="text-zinc-400 font-normal">(wajib untuk non-tunai)</span>
                </label>
                <input name="ref_payment" maxLength={100} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div className="flex gap-3 pt-1">
                <SubmitButton pendingText="Menyimpan..." className="flex-1 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors disabled:opacity-60">
                  Simpan Pembayaran
                </SubmitButton>
                <Link href="/dashboard/transactions" className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-center">
                  Batal
                </Link>
              </div>
            </form>
          </div>
        </div>
      )}

      <TableSearch action="/dashboard/transactions" query={query} placeholder="Cari invoice, WO, kendaraan, metode..." />

      <Table
        headers={["Invoice", "WO", "Kendaraan", "Grand Total", "Bayar", "Kembali", "Status", "Metode", "Tanggal", "Aksi"]}
        rows={paged.rows}
        emptyMessage={query ? "Tidak ada transaksi yang cocok dengan pencarian" : "Tidak ada data"}
        renderRow={(t) => (
          <>
            <Td className="font-mono text-xs font-medium">{t.no_invoice}</Td>
            <Td className="font-mono text-xs">{t.no_wo}</Td>
            <Td className="text-xs text-zinc-500">{t.no_polisi}</Td>
            <Td className="font-medium">Rp {Number(t.grand_total).toLocaleString("id-ID")}</Td>
            <Td>Rp {Number(t.jumlah_bayar).toLocaleString("id-ID")}</Td>
            <Td className="text-xs">Rp {Number(t.kembalian).toLocaleString("id-ID")}</Td>
            <Td><Badge status={t.status_bayar} /></Td>
            <Td className="text-xs capitalize">{t.metode_bayar}</Td>
            <Td className="text-xs text-zinc-500">{new Date(t.tgl_transaksi).toLocaleDateString("id-ID")}</Td>
            <Td>
              {t.status_bayar !== "lunas" ? (
                <Link href={`/dashboard/transactions?bayar=${t.id}`} className="text-xs text-orange-600 hover:text-orange-700 font-medium">
                  Bayar
                </Link>
              ) : (
                <span className="text-xs text-zinc-400">Lunas</span>
              )}
            </Td>
          </>
        )}
      />

      <Pagination
        page={paged.page}
        totalPages={paged.totalPages}
        totalItems={paged.totalItems}
        pageSize={paged.pageSize}
        basePath="/dashboard/transactions"
        query={query}
      />
    </div>
  );
}
