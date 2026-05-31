import { redirect } from "next/navigation";
import { getTransactions, getWorkOrders, createTransaction } from "@/lib/actions/crud";
import { getSession } from "@/lib/auth";
import { Table, Td, Badge } from "@/lib/components/table";
import { Toast } from "@/lib/components/toast";

export default async function TransactionsPage(props: {
  searchParams?: Promise<{ wo_id?: string; success?: string }>;
}) {
  const searchParams = await props.searchParams;
  const [transactions, orders, session] = await Promise.all([
    getTransactions(),
    getWorkOrders(),
    getSession(),
  ]);

  const woId = searchParams?.wo_id;
  const targetWo = woId ? (orders as any[]).find((o) => o.id === woId) : null;
  const nextInvoice = `INV-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${String(transactions.length + 1).padStart(4, "0")}`;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Transactions</h1>
      </div>

      {searchParams?.success && <Toast message={searchParams.success} />}

      {targetWo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Buat Pembayaran - {targetWo.no_wo}</h3>
              <a href="/dashboard/transactions" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">&times;</a>
            </div>
            <div className="text-sm mb-4 space-y-1 p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800">
              <p>Kendaraan: {targetWo.no_polisi} - {targetWo.merek} {targetWo.model}</p>
              <p className="text-lg font-bold">Total: Rp {Number(targetWo.total_akhir).toLocaleString("id-ID")}</p>
            </div>
            <form action={async (f: FormData) => { "use server"; await createTransaction({ wo_id: targetWo.id, kasir_id: session!.id, no_invoice: nextInvoice, total_tagihan: Number(targetWo.total_akhir), diskon_tambahan: Number(f.get("diskon_tambahan")) || 0, pajak: Number(f.get("pajak")) || 0, jumlah_bayar: Number(f.get("jumlah_bayar")), metode_bayar: f.get("metode_bayar") as string, ref_payment: f.get("ref_payment") as string || undefined }); redirect("/dashboard/transactions?success=Pembayaran berhasil"); }} className="space-y-4">
              <div><label className="block text-sm font-medium mb-1">Jumlah Bayar (Rp)</label><input name="jumlah_bayar" type="number" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Metode Bayar</label><select name="metode_bayar" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"><option value="tunai">Tunai</option><option value="transfer">Transfer</option><option value="kartu">Kartu</option><option value="qris">QRIS</option><option value="lainnya">Lainnya</option></select></div>
              <div><label className="block text-sm font-medium mb-1">Diskon Tambahan (Rp)</label><input name="diskon_tambahan" type="number" defaultValue={0} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Pajak (Rp)</label><input name="pajak" type="number" defaultValue={0} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Ref Payment</label><input name="ref_payment" className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div className="flex gap-3 pt-1">
                <button type="submit" className="flex-1 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors">Proses Pembayaran</button>
                <a href="/dashboard/transactions" className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-center">Batal</a>
              </div>
            </form>
          </div>
        </div>
      )}

      <Table headers={["Invoice", "WO", "Kendaraan", "Grand Total", "Bayar", "Kembali", "Status", "Metode", "Tanggal"]} rows={transactions} renderRow={(t) => (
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
        </>
      )} />
    </div>
  );
}
