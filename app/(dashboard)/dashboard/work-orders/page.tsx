import { redirect } from "next/navigation";
import { getWorkOrders, getVehicles, getMechanics, createWorkOrder } from "@/lib/actions/crud";
import { getSession } from "@/lib/auth";
import { Table, Td, Badge } from "@/lib/components/table";
import { Toast } from "@/lib/components/toast";

export default async function WorkOrdersPage(props: {
  searchParams?: Promise<{ modal?: string; success?: string }>;
}) {
  const searchParams = await props.searchParams;
  const [orders, vehicles, mechanics, session] = await Promise.all([
    getWorkOrders(),
    getVehicles(),
    getMechanics(),
    getSession(),
  ]);

  const nextNumber = String(orders.length + 1).padStart(4, "0");

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Work Orders</h1>
        {session?.role !== "mekanik" && (
          <a href="?modal=add" className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors">Buat WO</a>
        )}
      </div>

      {searchParams?.success && <Toast message={searchParams.success} />}

      <Table headers={["No WO", "Kendaraan", "Status", "Total", "Mekanik", "Tgl Masuk", "Aksi"]} rows={orders} renderRow={(wo) => (
        <>
          <Td className="font-mono text-xs font-medium">{wo.no_wo}</Td>
          <Td className="text-xs">{wo.no_polisi} - {wo.merek} {wo.model}<br /><span className="text-zinc-400">{wo.customer_nama || wo.no_telepon}</span></Td>
          <Td><Badge status={wo.status} /></Td>
          <Td className="font-medium">Rp {Number(wo.total_akhir).toLocaleString("id-ID")}</Td>
          <Td className="text-xs text-zinc-500">{wo.mechanic_nama || "-"}</Td>
          <Td className="text-xs text-zinc-500">{new Date(wo.tgl_masuk).toLocaleDateString("id-ID")}</Td>
          <Td><a href={`/dashboard/work-orders/${wo.id}`} className="text-xs text-orange-600 hover:text-orange-700 font-medium">Detail</a></Td>
        </>
      )} />

      {searchParams?.modal === "add" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Buat Work Order Baru</h3>
              <a href="/dashboard/work-orders" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">&times;</a>
            </div>
            <form action={async (f: FormData) => { "use server"; const noWo = `WO-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${nextNumber}`; await createWorkOrder({ no_wo: noWo, vehicle_id: f.get("vehicle_id") as string, kasir_id: session!.id, mechanic_id: f.get("mechanic_id") as string || undefined, keluhan_customer: f.get("keluhan_customer") as string, odometer_masuk: Number(f.get("odometer_masuk")) || undefined }); redirect("/dashboard/work-orders?success=WO berhasil dibuat"); }} className="space-y-4">
              <div><label className="block text-sm font-medium mb-1">Kendaraan</label><select name="vehicle_id" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"><option value="">Pilih Kendaraan</option>{vehicles.map((v: any) => (<option key={v.id} value={v.id}>{v.no_polisi} - {v.merek} {v.model} ({v.customer_nama || v.no_telepon})</option>))}</select></div>
              <div><label className="block text-sm font-medium mb-1">Mekanik</label><select name="mechanic_id" className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"><option value="">Pilih Mekanik</option>{mechanics.map((m: any) => (<option key={m.id} value={m.id}>{m.nama}</option>))}</select></div>
              <div><label className="block text-sm font-medium mb-1">Odometer (km)</label><input name="odometer_masuk" type="number" className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Keluhan Customer</label><textarea name="keluhan_customer" rows={3} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 resize-none" /></div>
              <div className="flex gap-3 pt-1">
                <button type="submit" className="flex-1 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors">Simpan</button>
                <a href="/dashboard/work-orders" className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-center">Batal</a>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
