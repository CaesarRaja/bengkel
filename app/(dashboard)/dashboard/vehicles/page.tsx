import { redirect } from "next/navigation";
import { getVehicles, getCustomers, createVehicle, updateVehicle, deleteVehicle } from "@/lib/actions/crud";
import { Table, Td } from "@/lib/components/table";
import { Toast } from "@/lib/components/toast";

export default async function VehiclesPage(props: {
  searchParams?: Promise<{ modal?: string; edit?: string; success?: string }>;
}) {
  const searchParams = await props.searchParams;
  const vehicles = await getVehicles();
  const customers = await getCustomers();
  const editVeh = searchParams?.edit ? vehicles.find((v: any) => v.id === searchParams.edit) : null;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Vehicles</h1>
        <a href="?modal=add" className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors">Tambah Kendaraan</a>
      </div>

      {searchParams?.success && <Toast message={searchParams.success} />}

      <Table headers={["No Polisi", "Merek", "Model", "Tahun", "Warna", "Customer", "Odometer", "Aksi"]} rows={vehicles} renderRow={(v) => (
        <>
          <Td className="font-mono text-xs font-medium">{v.no_polisi}</Td>
          <Td>{v.merek}</Td>
          <Td>{v.model}</Td>
          <Td className="text-zinc-500">{v.tahun || "-"}</Td>
          <Td className="text-zinc-500">{v.warna || "-"}</Td>
          <Td className="text-zinc-500 text-xs">{v.customer_nama || v.no_telepon}</Td>
          <Td className="text-zinc-500 text-xs">{v.odometer_masuk ? `${v.odometer_masuk} km` : "-"}</Td>
          <Td>
            <a href={`?edit=${v.id}`} className="text-xs text-orange-600 hover:text-orange-700 font-medium mr-3">Edit</a>
            <form action={deleteVehicle.bind(null, v.id)} className="inline"><button type="submit" className="text-xs text-red-500 hover:text-red-700">Hapus</button></form>
          </Td>
        </>
      )} />

      {searchParams?.modal === "add" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Tambah Kendaraan</h3>
              <a href="/dashboard/vehicles" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">&times;</a>
            </div>
            <form action={async (f: FormData) => { "use server"; await createVehicle({ customer_id: f.get("customer_id") as string, merek: f.get("merek") as string, model: f.get("model") as string, tahun: Number(f.get("tahun")) || undefined, no_polisi: f.get("no_polisi") as string, warna: f.get("warna") as string, odometer_masuk: Number(f.get("odometer_masuk")) || undefined }); redirect("/dashboard/vehicles?success=Kendaraan berhasil ditambahkan"); }} className="space-y-4">
              <div><label className="block text-sm font-medium mb-1">Customer</label><select name="customer_id" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"><option value="">Pilih Customer</option>{customers.map((c: any) => (<option key={c.id} value={c.id}>{c.nama || c.no_telepon}</option>))}</select></div>
              <div><label className="block text-sm font-medium mb-1">No Polisi</label><input name="no_polisi" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Merek</label><input name="merek" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Model</label><input name="model" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Tahun</label><input name="tahun" type="number" className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Warna</label><input name="warna" className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Odometer (km)</label><input name="odometer_masuk" type="number" className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div className="flex gap-3 pt-1">
                <button type="submit" className="flex-1 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors">Simpan</button>
                <a href="/dashboard/vehicles" className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-center">Batal</a>
              </div>
            </form>
          </div>
        </div>
      )}

      {editVeh && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Edit Kendaraan</h3>
              <a href="/dashboard/vehicles" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">&times;</a>
            </div>
            <form action={async (f: FormData) => { "use server"; await updateVehicle(editVeh.id, { customer_id: f.get("customer_id") as string, merek: f.get("merek") as string, model: f.get("model") as string, tahun: Number(f.get("tahun")) || undefined, no_polisi: f.get("no_polisi") as string, warna: f.get("warna") as string }); redirect("/dashboard/vehicles?success=Kendaraan berhasil diperbarui"); }} className="space-y-4">
              <div><label className="block text-sm font-medium mb-1">Customer</label><select name="customer_id" defaultValue={editVeh.customer_id} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500">{customers.map((c: any) => (<option key={c.id} value={c.id}>{c.nama || c.no_telepon}</option>))}</select></div>
              <div><label className="block text-sm font-medium mb-1">No Polisi</label><input name="no_polisi" defaultValue={editVeh.no_polisi} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Merek</label><input name="merek" defaultValue={editVeh.merek} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Model</label><input name="model" defaultValue={editVeh.model} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Tahun</label><input name="tahun" type="number" defaultValue={editVeh.tahun || ""} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Warna</label><input name="warna" defaultValue={editVeh.warna || ""} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div className="flex gap-3 pt-1">
                <button type="submit" className="flex-1 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors">Simpan</button>
                <a href="/dashboard/vehicles" className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-center">Batal</a>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
