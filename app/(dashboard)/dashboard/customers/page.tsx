import { redirect } from "next/navigation";
import { getCustomers, createCustomer, updateCustomer, deleteCustomer } from "@/lib/actions/crud";
import { Table, Td } from "@/lib/components/table";
import { Toast } from "@/lib/components/toast";

export default async function CustomersPage(props: {
  searchParams?: Promise<{ modal?: string; edit?: string; success?: string }>;
}) {
  const searchParams = await props.searchParams;
  const customers = await getCustomers();
  const editCust = searchParams?.edit ? customers.find((c: any) => c.id === searchParams.edit && c.has_customer_record) : null;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Customers</h1>
        <a href="?modal=add" className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors">Tambah Customer</a>
      </div>

      {searchParams?.success && <Toast message={searchParams.success} />}

      <Table headers={["Nama", "No Telepon", "Email", "Alamat", "Daftar", "Aksi"]} rows={customers} renderRow={(c) => (
        <>
          <Td className="font-medium">{c.nama || "-"}</Td>
          <Td>{c.no_telepon}</Td>
          <Td className="text-zinc-500">{c.email || "-"}</Td>
          <Td className="text-zinc-500 text-xs max-w-xs truncate">{c.alamat || "-"}</Td>
          <Td className="text-xs text-zinc-500">{new Date(c.created_at).toLocaleDateString("id-ID")}</Td>
          <Td>{c.has_customer_record ? (
            <><a href={`?edit=${c.id}`} className="text-xs text-orange-600 hover:text-orange-700 font-medium">Edit</a><form action={deleteCustomer.bind(null, c.id)} className="inline ml-3"><button type="submit" className="text-xs text-red-500 hover:text-red-700">Hapus</button></form></>
          ) : (
            <a href="/dashboard/users" className="text-xs text-zinc-400 hover:text-zinc-600">Kelola di Users</a>
          )}</Td>
        </>
      )} />

      {searchParams?.modal === "add" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Tambah Customer</h3>
              <a href="/dashboard/customers" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">&times;</a>
            </div>
            <form action={async (f: FormData) => { "use server"; await createCustomer({ no_telepon: f.get("no_telepon") as string, alamat: f.get("alamat") as string }); redirect("/dashboard/customers?success=Customer berhasil ditambahkan"); }} className="space-y-4">
              <div><label className="block text-sm font-medium mb-1">No Telepon</label><input name="no_telepon" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Alamat</label><textarea name="alamat" rows={3} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 resize-none" /></div>
              <div className="flex gap-3 pt-1">
                <button type="submit" className="flex-1 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors">Simpan</button>
                <a href="/dashboard/customers" className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-center">Batal</a>
              </div>
            </form>
          </div>
        </div>
      )}

      {editCust && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Edit Customer</h3>
              <a href="/dashboard/customers" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">&times;</a>
            </div>
            <form action={async (f: FormData) => { "use server"; await updateCustomer(editCust.id, { no_telepon: f.get("no_telepon") as string, alamat: f.get("alamat") as string }); redirect("/dashboard/customers?success=Customer berhasil diperbarui"); }} className="space-y-4">
              <div><label className="block text-sm font-medium mb-1">Nama</label><input value={editCust.nama || "-"} disabled className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-3 py-2 text-sm outline-none text-zinc-400 cursor-not-allowed" /></div>
              <div><label className="block text-sm font-medium mb-1">No Telepon</label><input name="no_telepon" defaultValue={editCust.no_telepon} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Alamat</label><textarea name="alamat" rows={3} defaultValue={editCust.alamat || ""} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 resize-none" /></div>
              <div className="flex gap-3 pt-1">
                <button type="submit" className="flex-1 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors">Simpan</button>
                <a href="/dashboard/customers" className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-center">Batal</a>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
