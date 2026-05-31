import { redirect } from "next/navigation";
import { getUsers } from "@/lib/actions/crud";
import { createUser, updateUser, deleteUser } from "@/lib/actions/auth";
import { Table, Td } from "@/lib/components/table";
import { Toast } from "@/lib/components/toast";

export default async function UsersPage(props: {
  searchParams?: Promise<{ modal?: string; edit?: string; success?: string }>;
}) {
  const searchParams = await props.searchParams;
  const users = await getUsers();

  const showAdd = searchParams?.modal === "add";
  const editId = searchParams?.edit;
  const editUser = editId ? users.find((u: any) => u.id === editId) : null;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Users</h1>
        <a
          href="?modal=add"
          className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors"
        >
          Tambah User
        </a>
      </div>

      {searchParams?.success && <Toast message={searchParams.success} />}

      <Table
        headers={["Nama", "Email", "Role", "Status", "Dibuat", "Aksi"]}
        rows={users}
        renderRow={(user) => (
          <>
            <Td className="font-medium">{user.nama}</Td>
            <Td className="text-zinc-500">{user.email}</Td>
            <Td className="capitalize">{user.role}</Td>
            <Td>{user.is_active ? "Aktif" : "Nonaktif"}</Td>
            <Td className="text-zinc-500 text-xs">{new Date(user.created_at).toLocaleDateString("id-ID")}</Td>
            <Td>
              <a href={`?edit=${user.id}`} className="text-xs text-orange-600 hover:text-orange-700 font-medium mr-3">Edit</a>
              <form action={deleteUser.bind(null, user.id)} className="inline">
                <button type="submit" className="text-xs text-red-500 hover:text-red-700">Hapus</button>
              </form>
            </Td>
          </>
        )}
      />

      {/* Add Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Tambah User</h3>
              <a href="/dashboard/users" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">&times;</a>
            </div>
            <form action={async (f: FormData) => { "use server"; await createUser(f); redirect("/dashboard/users?success=User berhasil ditambahkan"); }} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Nama</label>
                <input name="nama" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <input name="email" type="email" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Password</label>
                <input name="password" type="password" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Role</label>
                <select name="role" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500">
                  <option value="admin">Admin</option>
                  <option value="kasir">Kasir</option>
                  <option value="mekanik">Mekanik</option>
                  <option value="customer">Customer</option>
                </select>
              </div>
              <div className="flex gap-3 pt-1">
                <button type="submit" className="flex-1 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors">Simpan</button>
                <a href="/dashboard/users" className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-center">Batal</a>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Edit User</h3>
              <a href="/dashboard/users" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">&times;</a>
            </div>
            <form action={async (f: FormData) => { "use server"; await updateUser(f); redirect("/dashboard/users?success=User berhasil diperbarui"); }} className="space-y-4">
              <input type="hidden" name="id" value={editUser.id} />
              <div>
                <label className="block text-sm font-medium mb-1">Nama</label>
                <input name="nama" defaultValue={editUser.nama} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <input name="email" type="email" defaultValue={editUser.email} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Role</label>
                <select name="role" defaultValue={editUser.role} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500">
                  <option value="admin">Admin</option>
                  <option value="kasir">Kasir</option>
                  <option value="mekanik">Mekanik</option>
                  <option value="customer">Customer</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Password <span className="text-zinc-400 font-normal">(kosongkan jika tidak diganti)</span></label>
                <input name="password" type="password" className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div className="flex items-center gap-2">
                <input id="is_active" name="is_active" type="checkbox" value="1" defaultChecked={!!editUser.is_active} className="rounded border-zinc-300 text-orange-600 focus:ring-orange-500" />
                <label htmlFor="is_active" className="text-sm">Aktif</label>
              </div>
              <div className="flex gap-3 pt-1">
                <button type="submit" className="flex-1 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors">Simpan</button>
                <a href="/dashboard/users" className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-center">Batal</a>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
