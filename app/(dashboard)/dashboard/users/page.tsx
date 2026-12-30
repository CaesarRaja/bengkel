import Link from "next/link";
import { redirect } from "next/navigation";
import { getUsers } from "@/lib/actions/users";
import { createUser, updateUser, deleteUser } from "@/lib/actions/auth";
import { requirePageAccess } from "@/lib/permissions";
import { ActionForm, ConfirmButton } from "@/lib/components/form";
import {
  Table,
  Td,
  TableSearch,
  Pagination,
  filterRows,
  paginateRows,
  DEFAULT_PAGE_SIZE,
} from "@/lib/components/table";
import { Toast } from "@/lib/components/toast";
import type { ActionState } from "@/lib/action-state";

export default async function UsersPage(props: {
  searchParams?: Promise<{
    modal?: string;
    edit?: string;
    success?: string;
    error?: string;
    q?: string;
    page?: string;
  }>;
}) {
  const searchParams = await props.searchParams;
  await requirePageAccess("/dashboard/users");
  const users = await getUsers();

  const showAdd = searchParams?.modal === "add";
  const editId = searchParams?.edit;
  const editUser = editId ? users.find((u) => u.id === editId) : null;

  const query = searchParams?.q;
  const filtered = filterRows(users, query, ["nama", "email", "role"]);
  const paged = paginateRows(filtered, searchParams?.page, DEFAULT_PAGE_SIZE);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Users</h1>
        <Link
          href="?modal=add"
          className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors"
        >
          Tambah User
        </Link>
      </div>

      {searchParams?.success && <Toast message={searchParams.success} />}
      {searchParams?.error && (
        <div className="mb-4 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 px-4 py-2.5 text-sm text-red-600 dark:text-red-400">
          {searchParams.error}
        </div>
      )}

      <TableSearch action="/dashboard/users" query={query} placeholder="Cari nama, email, role..." />

      <Table
        headers={["Nama", "Email", "Role", "Status", "Dibuat", "Aksi"]}
        rows={paged.rows}
        emptyMessage={query ? "Tidak ada user yang cocok dengan pencarian" : "Tidak ada data"}
        renderRow={(user) => (
          <>
            <Td className="font-medium">{user.nama}</Td>
            <Td className="text-zinc-500">{user.email}</Td>
            <Td className="capitalize">{user.role}</Td>
            <Td>{user.is_active ? "Aktif" : "Nonaktif"}</Td>
            <Td className="text-zinc-500 text-xs">{new Date(user.created_at).toLocaleDateString("id-ID")}</Td>
            <Td>
              <Link href={`?edit=${user.id}`} className="text-xs text-orange-600 hover:text-orange-700 font-medium mr-3">
                Edit
              </Link>
              <form action={deleteUser.bind(null, user.id)} className="inline">
                <ConfirmButton message={`Hapus user ${user.nama} (${user.email})? Tindakan ini tidak dapat dibatalkan.`}>
                  Hapus
                </ConfirmButton>
              </form>
            </Td>
          </>
        )}
      />

      <Pagination
        page={paged.page}
        totalPages={paged.totalPages}
        totalItems={paged.totalItems}
        pageSize={paged.pageSize}
        basePath="/dashboard/users"
        query={query}
      />

      {/* Add Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Tambah User</h3>
              <Link href="/dashboard/users" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">
                &times;
              </Link>
            </div>
            <ActionForm
              action={async (_prev: ActionState, f: FormData) => {
                "use server";
                const res = await createUser(f);
                if ("error" in res) return { error: res.error ?? "Terjadi kesalahan" };
                redirect("/dashboard/users?success=User berhasil ditambahkan");
              }}
              cancelHref="/dashboard/users"
            >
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
                <input name="password" type="password" required minLength={6} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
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
            </ActionForm>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Edit User</h3>
              <Link href="/dashboard/users" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">
                &times;
              </Link>
            </div>
            <ActionForm
              action={async (_prev: ActionState, f: FormData) => {
                "use server";
                const res = await updateUser(f);
                if ("error" in res) return { error: res.error ?? "Terjadi kesalahan" };
                redirect("/dashboard/users?success=User berhasil diperbarui");
              }}
              cancelHref="/dashboard/users"
            >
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
                <label className="block text-sm font-medium mb-1">
                  Password <span className="text-zinc-400 font-normal">(kosongkan jika tidak diganti)</span>
                </label>
                <input name="password" type="password" className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div className="flex items-center gap-2">
                <input id="is_active" name="is_active" type="checkbox" value="1" defaultChecked={!!editUser.is_active} className="rounded border-zinc-300 text-orange-600 focus:ring-orange-500" />
                <label htmlFor="is_active" className="text-sm">Aktif</label>
              </div>
            </ActionForm>
          </div>
        </div>
      )}
    </div>
  );
}
