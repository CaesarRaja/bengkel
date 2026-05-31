import { redirect } from "next/navigation";
import { getServiceTypes, createServiceType, updateServiceType, deleteServiceType } from "@/lib/actions/crud";
import { Table, Td } from "@/lib/components/table";
import { Toast } from "@/lib/components/toast";

export default async function ServicesPage(props: {
  searchParams?: Promise<{ modal?: string; edit?: string; success?: string }>;
}) {
  const searchParams = await props.searchParams;
  const services = await getServiceTypes();
  const editSvc = searchParams?.edit ? services.find((s: any) => s.id === searchParams.edit) : null;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Service Types</h1>
        <a href="?modal=add" className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors">Tambah Layanan</a>
      </div>

      {searchParams?.success && <Toast message={searchParams.success} />}

      <Table headers={["Nama", "Kategori", "Harga Dasar", "Durasi", "Status", "Aksi"]} rows={services} renderRow={(svc) => (
        <>
          <Td className="font-medium">{svc.nama_layanan}</Td>
          <Td className="text-zinc-500">{svc.kategori || "-"}</Td>
          <Td>Rp {Number(svc.harga_dasar).toLocaleString("id-ID")}</Td>
          <Td className="text-zinc-500">{svc.estimasi_durasi_menit} menit</Td>
          <Td>{svc.is_active ? "Aktif" : "Nonaktif"}</Td>
          <Td>
            <a href={`?edit=${svc.id}`} className="text-xs text-orange-600 hover:text-orange-700 font-medium mr-3">Edit</a>
            <form action={deleteServiceType.bind(null, svc.id)} className="inline"><button type="submit" className="text-xs text-red-500 hover:text-red-700">Hapus</button></form>
          </Td>
        </>
      )} />

      {searchParams?.modal === "add" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Tambah Layanan</h3>
              <a href="/dashboard/services" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">&times;</a>
            </div>
            <form action={async (f: FormData) => { "use server"; await createServiceType({ nama_layanan: f.get("nama_layanan") as string, kategori: f.get("kategori") as string, harga_dasar: Number(f.get("harga_dasar")), estimasi_durasi_menit: Number(f.get("estimasi_durasi_menit")) }); redirect("/dashboard/services?success=Layanan berhasil ditambahkan"); }} className="space-y-4">
              <div><label className="block text-sm font-medium mb-1">Nama Layanan</label><input name="nama_layanan" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Kategori</label><input name="kategori" className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Harga Dasar (Rp)</label><input name="harga_dasar" type="number" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Estimasi Durasi (menit)</label><input name="estimasi_durasi_menit" type="number" defaultValue={60} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div className="flex gap-3 pt-1">
                <button type="submit" className="flex-1 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors">Simpan</button>
                <a href="/dashboard/services" className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-center">Batal</a>
              </div>
            </form>
          </div>
        </div>
      )}

      {editSvc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Edit Layanan</h3>
              <a href="/dashboard/services" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">&times;</a>
            </div>
            <form action={async (f: FormData) => { "use server"; await updateServiceType(editSvc.id, { nama_layanan: f.get("nama_layanan") as string, kategori: f.get("kategori") as string, harga_dasar: Number(f.get("harga_dasar")), estimasi_durasi_menit: Number(f.get("estimasi_durasi_menit")), is_active: f.get("is_active") === "1" }); redirect("/dashboard/services?success=Layanan berhasil diperbarui"); }} className="space-y-4">
              <div><label className="block text-sm font-medium mb-1">Nama Layanan</label><input name="nama_layanan" defaultValue={editSvc.nama_layanan} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Kategori</label><input name="kategori" defaultValue={editSvc.kategori || ""} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Harga Dasar (Rp)</label><input name="harga_dasar" type="number" defaultValue={editSvc.harga_dasar} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Estimasi Durasi (menit)</label><input name="estimasi_durasi_menit" type="number" defaultValue={editSvc.estimasi_durasi_menit || 60} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div className="flex items-center gap-2"><input id="is_active" name="is_active" type="checkbox" value="1" defaultChecked={!!editSvc.is_active} className="rounded border-zinc-300 text-orange-600 focus:ring-orange-500" /><label htmlFor="is_active" className="text-sm">Aktif</label></div>
              <div className="flex gap-3 pt-1">
                <button type="submit" className="flex-1 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors">Simpan</button>
                <a href="/dashboard/services" className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-center">Batal</a>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
