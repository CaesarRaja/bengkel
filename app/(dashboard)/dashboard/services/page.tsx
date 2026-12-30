import Link from "next/link";
import { redirect } from "next/navigation";
import { getServiceTypes, createServiceType, updateServiceType, deleteServiceType } from "@/lib/actions/services";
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

export default async function ServicesPage(props: {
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
  await requirePageAccess("/dashboard/services");
  const services = await getServiceTypes();
  const editSvc = searchParams?.edit ? services.find((s) => s.id === searchParams.edit) : null;

  const query = searchParams?.q;
  const filtered = filterRows(services, query, ["nama_layanan", "kategori"]);
  const paged = paginateRows(filtered, searchParams?.page, DEFAULT_PAGE_SIZE);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Service Types</h1>
        <Link href="?modal=add" className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors">
          Tambah Layanan
        </Link>
      </div>

      {searchParams?.success && <Toast message={searchParams.success} />}
      {searchParams?.error && (
        <div className="mb-4 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 px-4 py-2.5 text-sm text-red-600 dark:text-red-400">
          {searchParams.error}
        </div>
      )}

      <TableSearch action="/dashboard/services" query={query} placeholder="Cari nama layanan atau kategori..." />

      <Table
        headers={["Nama", "Kategori", "Harga Dasar", "Durasi", "Status", "Aksi"]}
        rows={paged.rows}
        emptyMessage={query ? "Tidak ada layanan yang cocok dengan pencarian" : "Tidak ada data"}
        renderRow={(svc) => (
          <>
            <Td className="font-medium">{svc.nama_layanan}</Td>
            <Td className="text-zinc-500">{svc.kategori || "-"}</Td>
            <Td>Rp {Number(svc.harga_dasar).toLocaleString("id-ID")}</Td>
            <Td className="text-zinc-500">{svc.estimasi_durasi_menit} menit</Td>
            <Td>{svc.is_active ? "Aktif" : "Nonaktif"}</Td>
            <Td>
              <Link href={`?edit=${svc.id}`} className="text-xs text-orange-600 hover:text-orange-700 font-medium mr-3">
                Edit
              </Link>
              <form
                action={async () => {
                  "use server";
                  try {
                    await deleteServiceType(svc.id);
                  } catch (err) {
                    redirect(`/dashboard/services?error=${encodeURIComponent(getActionErrorMessage(err, "Gagal menghapus layanan"))}`);
                  }
                  redirect("/dashboard/services?success=Layanan berhasil dihapus");
                }}
                className="inline"
              >
                <ConfirmButton message={`Hapus layanan ${svc.nama_layanan}? Tindakan ini tidak dapat dibatalkan.`}>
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
        basePath="/dashboard/services"
        query={query}
      />

      {searchParams?.modal === "add" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Tambah Layanan</h3>
              <Link href="/dashboard/services" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">
                &times;
              </Link>
            </div>
            <ActionForm
              action={async (_prev: ActionState, f: FormData) => {
                "use server";
                try {
                  await createServiceType({
                    nama_layanan: String(f.get("nama_layanan") || ""),
                    kategori: String(f.get("kategori") || ""),
                    harga_dasar: String(f.get("harga_dasar") || ""),
                    estimasi_durasi_menit: String(f.get("estimasi_durasi_menit") || ""),
                  });
                } catch (err) {
                  return { error: getActionErrorMessage(err, "Gagal menambahkan layanan") };
                }
                redirect("/dashboard/services?success=Layanan berhasil ditambahkan");
              }}
              cancelHref="/dashboard/services"
            >
              <div>
                <label className="block text-sm font-medium mb-1">Nama Layanan</label>
                <input name="nama_layanan" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Kategori</label>
                <input name="kategori" className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Harga Dasar (Rp)</label>
                <input name="harga_dasar" type="number" min={0} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Estimasi Durasi (menit)</label>
                <input name="estimasi_durasi_menit" type="number" min={0} defaultValue={60} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
            </ActionForm>
          </div>
        </div>
      )}

      {editSvc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Edit Layanan</h3>
              <Link href="/dashboard/services" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">
                &times;
              </Link>
            </div>
            <ActionForm
              action={async (_prev: ActionState, f: FormData) => {
                "use server";
                try {
                  await updateServiceType(editSvc.id, {
                    nama_layanan: String(f.get("nama_layanan") || ""),
                    kategori: String(f.get("kategori") || ""),
                    harga_dasar: String(f.get("harga_dasar") || ""),
                    estimasi_durasi_menit: String(f.get("estimasi_durasi_menit") || ""),
                    is_active: f.get("is_active") === "1",
                  });
                } catch (err) {
                  return { error: getActionErrorMessage(err, "Gagal memperbarui layanan") };
                }
                redirect("/dashboard/services?success=Layanan berhasil diperbarui");
              }}
              cancelHref="/dashboard/services"
            >
              <div>
                <label className="block text-sm font-medium mb-1">Nama Layanan</label>
                <input name="nama_layanan" defaultValue={editSvc.nama_layanan} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Kategori</label>
                <input name="kategori" defaultValue={editSvc.kategori || ""} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Harga Dasar (Rp)</label>
                <input name="harga_dasar" type="number" min={0} defaultValue={editSvc.harga_dasar} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Estimasi Durasi (menit)</label>
                <input name="estimasi_durasi_menit" type="number" min={0} defaultValue={editSvc.estimasi_durasi_menit ?? 60} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div className="flex items-center gap-2">
                <input id="is_active" name="is_active" type="checkbox" value="1" defaultChecked={!!editSvc.is_active} className="rounded border-zinc-300 text-orange-600 focus:ring-orange-500" />
                <label htmlFor="is_active" className="text-sm">Aktif</label>
              </div>
            </ActionForm>
          </div>
        </div>
      )}
    </div>
  );
}
