import Link from "next/link";
import { redirect } from "next/navigation";
import { getVehicles, createVehicle, updateVehicle, deleteVehicle } from "@/lib/actions/vehicles";
import { getCustomers } from "@/lib/actions/customers";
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

export default async function VehiclesPage(props: {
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
  await requirePageAccess("/dashboard/vehicles");
  const vehicles = await getVehicles();
  const customers = await getCustomers();
  const editVeh = searchParams?.edit ? vehicles.find((v) => v.id === searchParams.edit) : null;

  const query = searchParams?.q;
  const filtered = filterRows(vehicles, query, [
    "no_polisi",
    "merek",
    "model",
    "tahun",
    "warna",
    "customer_nama",
    "no_telepon",
  ]);
  const paged = paginateRows(filtered, searchParams?.page, DEFAULT_PAGE_SIZE);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Vehicles</h1>
        <Link href="?modal=add" className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors">
          Tambah Kendaraan
        </Link>
      </div>

      {searchParams?.success && <Toast message={searchParams.success} />}
      {searchParams?.error && (
        <div className="mb-4 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 px-4 py-2.5 text-sm text-red-600 dark:text-red-400">
          {searchParams.error}
        </div>
      )}

      <TableSearch action="/dashboard/vehicles" query={query} placeholder="Cari no polisi, merek, model, customer..." />

      <Table
        headers={["No Polisi", "Merek", "Model", "Tahun", "Warna", "Customer", "Odometer", "Aksi"]}
        rows={paged.rows}
        emptyMessage={query ? "Tidak ada kendaraan yang cocok dengan pencarian" : "Tidak ada data"}
        renderRow={(v) => (
          <>
            <Td className="font-mono text-xs font-medium">{v.no_polisi}</Td>
            <Td>{v.merek}</Td>
            <Td>{v.model}</Td>
            <Td className="text-zinc-500">{v.tahun || "-"}</Td>
            <Td className="text-zinc-500">{v.warna || "-"}</Td>
            <Td className="text-zinc-500 text-xs">{v.customer_nama || v.no_telepon}</Td>
            <Td className="text-zinc-500 text-xs">{v.odometer_masuk ? `${v.odometer_masuk} km` : "-"}</Td>
            <Td>
              <Link href={`?edit=${v.id}`} className="text-xs text-orange-600 hover:text-orange-700 font-medium mr-3">
                Edit
              </Link>
              <form
                action={async () => {
                  "use server";
                  try {
                    await deleteVehicle(v.id);
                  } catch (err) {
                    redirect(`/dashboard/vehicles?error=${encodeURIComponent(getActionErrorMessage(err, "Gagal menghapus kendaraan"))}`);
                  }
                  redirect("/dashboard/vehicles?success=Kendaraan berhasil dihapus");
                }}
                className="inline"
              >
                <ConfirmButton message={`Hapus kendaraan ${v.no_polisi} (${v.merek} ${v.model})? Riwayat servis tetap tersimpan.`}>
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
        basePath="/dashboard/vehicles"
        query={query}
      />

      {searchParams?.modal === "add" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Tambah Kendaraan</h3>
              <Link href="/dashboard/vehicles" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">
                &times;
              </Link>
            </div>
            <ActionForm
              action={async (_prev: ActionState, f: FormData) => {
                "use server";
                try {
                  await createVehicle({
                    customer_id: String(f.get("customer_id") || ""),
                    merek: String(f.get("merek") || ""),
                    model: String(f.get("model") || ""),
                    tahun: (f.get("tahun") as string) || null,
                    no_polisi: String(f.get("no_polisi") || ""),
                    warna: String(f.get("warna") || ""),
                    odometer_masuk: (f.get("odometer_masuk") as string) || null,
                  });
                } catch (err) {
                  return {
                    error: getActionErrorMessage(err, "Gagal menambahkan kendaraan", "Nomor polisi sudah terdaftar"),
                  };
                }
                redirect("/dashboard/vehicles?success=Kendaraan berhasil ditambahkan");
              }}
              cancelHref="/dashboard/vehicles"
            >
              <div>
                <label className="block text-sm font-medium mb-1">Customer</label>
                <select name="customer_id" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500">
                  <option value="">Pilih Customer</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>{c.nama || c.no_telepon}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">No Polisi</label>
                <input name="no_polisi" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Merek</label>
                <input name="merek" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Model</label>
                <input name="model" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Tahun</label>
                <input name="tahun" type="number" className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Warna</label>
                <input name="warna" className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Odometer (km)</label>
                <input name="odometer_masuk" type="number" className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
            </ActionForm>
          </div>
        </div>
      )}

      {editVeh && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Edit Kendaraan</h3>
              <Link href="/dashboard/vehicles" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">
                &times;
              </Link>
            </div>
            <ActionForm
              action={async (_prev: ActionState, f: FormData) => {
                "use server";
                try {
                  await updateVehicle(editVeh.id, {
                    customer_id: String(f.get("customer_id") || ""),
                    merek: String(f.get("merek") || ""),
                    model: String(f.get("model") || ""),
                    tahun: (f.get("tahun") as string) || null,
                    no_polisi: String(f.get("no_polisi") || ""),
                    warna: String(f.get("warna") || ""),
                  });
                } catch (err) {
                  return {
                    error: getActionErrorMessage(err, "Gagal memperbarui kendaraan", "Nomor polisi sudah terdaftar"),
                  };
                }
                redirect("/dashboard/vehicles?success=Kendaraan berhasil diperbarui");
              }}
              cancelHref="/dashboard/vehicles"
            >
              <div>
                <label className="block text-sm font-medium mb-1">Customer</label>
                <select name="customer_id" defaultValue={editVeh.customer_id} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500">
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>{c.nama || c.no_telepon}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">No Polisi</label>
                <input name="no_polisi" defaultValue={editVeh.no_polisi} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Merek</label>
                <input name="merek" defaultValue={editVeh.merek} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Model</label>
                <input name="model" defaultValue={editVeh.model} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Tahun</label>
                <input name="tahun" type="number" defaultValue={editVeh.tahun || ""} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Warna</label>
                <input name="warna" defaultValue={editVeh.warna || ""} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
            </ActionForm>
          </div>
        </div>
      )}
    </div>
  );
}
