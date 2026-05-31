import { redirect } from "next/navigation";
import { getSpareParts, createSparePart, updateSparePart, deleteSparePart } from "@/lib/actions/crud";
import { Table, Td } from "@/lib/components/table";
import { Toast } from "@/lib/components/toast";

export default async function SparePartsPage(props: {
  searchParams?: Promise<{ modal?: string; edit?: string; success?: string }>;
}) {
  const searchParams = await props.searchParams;
  const parts = await getSpareParts();
  const editPart = searchParams?.edit ? parts.find((p: any) => p.id === searchParams.edit) : null;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Spare Parts</h1>
        <a href="?modal=add" className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors">Tambah Part</a>
      </div>

      {searchParams?.success && <Toast message={searchParams.success} />}

      <Table headers={["Kode", "Nama", "Merk", "Harga Beli", "Harga Jual", "Stok", "Min Stok", "Aksi"]} rows={parts} renderRow={(p) => (
        <>
          <Td className="font-mono text-xs">{p.kode_part}</Td>
          <Td className="font-medium">{p.nama_part}</Td>
          <Td className="text-zinc-500">{p.merk || "-"}</Td>
          <Td>Rp {Number(p.harga_beli).toLocaleString("id-ID")}</Td>
          <Td>Rp {Number(p.harga_jual).toLocaleString("id-ID")}</Td>
          <Td className={p.stok <= p.stok_minimum ? "text-red-500 font-medium" : ""}>{p.stok}</Td>
          <Td className="text-zinc-500">{p.stok_minimum}</Td>
          <Td>
            <a href={`?edit=${p.id}`} className="text-xs text-orange-600 hover:text-orange-700 font-medium mr-3">Edit</a>
            <form action={deleteSparePart.bind(null, p.id)} className="inline"><button type="submit" className="text-xs text-red-500 hover:text-red-700">Hapus</button></form>
          </Td>
        </>
      )} />

      {searchParams?.modal === "add" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Tambah Spare Part</h3>
              <a href="/dashboard/spare-parts" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">&times;</a>
            </div>
            <form action={async (f: FormData) => { "use server"; await createSparePart({ nama_part: f.get("nama_part") as string, kode_part: f.get("kode_part") as string, merk: f.get("merk") as string, harga_beli: Number(f.get("harga_beli")), harga_jual: Number(f.get("harga_jual")), stok: Number(f.get("stok")), stok_minimum: Number(f.get("stok_minimum")) }); redirect("/dashboard/spare-parts?success=Part berhasil ditambahkan"); }} className="space-y-4">
              <div><label className="block text-sm font-medium mb-1">Nama Part</label><input name="nama_part" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Kode Part</label><input name="kode_part" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Merk</label><input name="merk" className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Harga Beli (Rp)</label><input name="harga_beli" type="number" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Harga Jual (Rp)</label><input name="harga_jual" type="number" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Stok</label><input name="stok" type="number" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Stok Minimum</label><input name="stok_minimum" type="number" defaultValue={1} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div className="flex gap-3 pt-1">
                <button type="submit" className="flex-1 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors">Simpan</button>
                <a href="/dashboard/spare-parts" className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-center">Batal</a>
              </div>
            </form>
          </div>
        </div>
      )}

      {editPart && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Edit Spare Part</h3>
              <a href="/dashboard/spare-parts" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">&times;</a>
            </div>
            <form action={async (f: FormData) => { "use server"; await updateSparePart(editPart.id, { nama_part: f.get("nama_part") as string, merk: f.get("merk") as string, harga_beli: Number(f.get("harga_beli")), harga_jual: Number(f.get("harga_jual")), stok: Number(f.get("stok")), stok_minimum: Number(f.get("stok_minimum")) }); redirect("/dashboard/spare-parts?success=Part berhasil diperbarui"); }} className="space-y-4">
              <div><label className="block text-sm font-medium mb-1">Nama Part</label><input name="nama_part" defaultValue={editPart.nama_part} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Kode Part</label><input name="kode_part" defaultValue={editPart.kode_part} disabled className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-3 py-2 text-sm outline-none text-zinc-400 cursor-not-allowed" /></div>
              <div><label className="block text-sm font-medium mb-1">Merk</label><input name="merk" defaultValue={editPart.merk || ""} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Harga Beli (Rp)</label><input name="harga_beli" type="number" defaultValue={editPart.harga_beli} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Harga Jual (Rp)</label><input name="harga_jual" type="number" defaultValue={editPart.harga_jual} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Stok</label><input name="stok" type="number" defaultValue={editPart.stok} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Stok Minimum</label><input name="stok_minimum" type="number" defaultValue={editPart.stok_minimum || 1} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div className="flex gap-3 pt-1">
                <button type="submit" className="flex-1 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors">Simpan</button>
                <a href="/dashboard/spare-parts" className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-center">Batal</a>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
