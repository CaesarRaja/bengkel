import Link from "next/link";
import { redirect } from "next/navigation";
import { getCustomers, createCustomer, updateCustomer, deleteCustomer } from "@/lib/actions/customers";
import { requirePageAccess } from "@/lib/permissions";
import { getActionErrorMessage, type ActionState } from "@/lib/action-state";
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

export default async function CustomersPage(props: {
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
  await requirePageAccess("/dashboard/customers");
  const customers = await getCustomers();
  const editCust = searchParams?.edit
    ? customers.find((c) => c.id === searchParams.edit && c.has_customer_record)
    : null;

  const query = searchParams?.q;
  const filtered = filterRows(customers, query, ["nama", "no_telepon", "email", "alamat"]);
  const paged = paginateRows(filtered, searchParams?.page, DEFAULT_PAGE_SIZE);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Customers</h1>
        <Link href="?modal=add" className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors">
          Tambah Customer
        </Link>
      </div>

      {searchParams?.success && <Toast message={searchParams.success} />}
      {searchParams?.error && (
        <div className="mb-4 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 px-4 py-2.5 text-sm text-red-600 dark:text-red-400">
          {searchParams.error}
        </div>
      )}

      <TableSearch action="/dashboard/customers" query={query} placeholder="Cari nama, telepon, email, alamat..." />

      <Table
        headers={["Nama", "No Telepon", "Email", "Alamat", "Daftar", "Aksi"]}
        rows={paged.rows}
        emptyMessage={query ? "Tidak ada customer yang cocok dengan pencarian" : "Tidak ada data"}
        renderRow={(c) => (
          <>
            <Td className="font-medium">{c.nama || "-"}</Td>
            <Td>{c.no_telepon}</Td>
            <Td className="text-zinc-500">{c.email || "-"}</Td>
            <Td className="text-zinc-500 text-xs max-w-xs truncate">{c.alamat || "-"}</Td>
            <Td className="text-xs text-zinc-500">{new Date(c.created_at).toLocaleDateString("id-ID")}</Td>
            <Td>
              {c.has_customer_record ? (
                <>
                  <Link href={`?edit=${c.id}`} className="text-xs text-orange-600 hover:text-orange-700 font-medium mr-3">
                    Edit
                  </Link>
                  <form
                    action={async () => {
                      "use server";
                      try {
                        await deleteCustomer(c.id);
                      } catch (err) {
                        redirect(`/dashboard/customers?error=${encodeURIComponent(getActionErrorMessage(err, "Gagal menghapus customer"))}`);
                      }
                      redirect("/dashboard/customers?success=Customer berhasil dihapus");
                    }}
                    className="inline"
                  >
                    <ConfirmButton message={`Hapus customer ${c.nama || c.no_telepon}? Riwayat servis tetap tersimpan.`}>
                      Hapus
                    </ConfirmButton>
                  </form>
                </>
              ) : (
                <Link href="/dashboard/users" className="text-xs text-zinc-400 hover:text-zinc-600">
                  Kelola di Users
                </Link>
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
        basePath="/dashboard/customers"
        query={query}
      />

      {searchParams?.modal === "add" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Tambah Customer</h3>
              <Link href="/dashboard/customers" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">
                &times;
              </Link>
            </div>
            <ActionForm
              action={async (_prev: ActionState, f: FormData) => {
                "use server";
                try {
                  await createCustomer({
                    no_telepon: String(f.get("no_telepon") || ""),
                    alamat: String(f.get("alamat") || ""),
                  });
                } catch (err) {
                  return { error: getActionErrorMessage(err, "Gagal menambahkan customer") };
                }
                redirect("/dashboard/customers?success=Customer berhasil ditambahkan");
              }}
              cancelHref="/dashboard/customers"
            >
              <div>
                <label className="block text-sm font-medium mb-1">No Telepon</label>
                <input name="no_telepon" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Alamat</label>
                <textarea name="alamat" rows={3} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 resize-none" />
              </div>
            </ActionForm>
          </div>
        </div>
      )}

      {editCust && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Edit Customer</h3>
              <Link href="/dashboard/customers" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">
                &times;
              </Link>
            </div>
            <ActionForm
              action={async (_prev: ActionState, f: FormData) => {
                "use server";
                try {
                  await updateCustomer(editCust.id, {
                    no_telepon: String(f.get("no_telepon") || ""),
                    alamat: String(f.get("alamat") || ""),
                  });
                } catch (err) {
                  return { error: getActionErrorMessage(err, "Gagal memperbarui customer") };
                }
                redirect("/dashboard/customers?success=Customer berhasil diperbarui");
              }}
              cancelHref="/dashboard/customers"
            >
              <div>
                <label className="block text-sm font-medium mb-1">Nama</label>
                <input value={editCust.nama || "-"} disabled className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-3 py-2 text-sm outline-none text-zinc-400 cursor-not-allowed" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">No Telepon</label>
                <input name="no_telepon" defaultValue={editCust.no_telepon} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Alamat</label>
                <textarea name="alamat" rows={3} defaultValue={editCust.alamat || ""} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 resize-none" />
              </div>
            </ActionForm>
          </div>
        </div>
      )}
    </div>
  );
}
