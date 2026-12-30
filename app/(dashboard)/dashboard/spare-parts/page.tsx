import Link from "next/link";
import { redirect } from "next/navigation";
import { getSpareParts, createSparePart, updateSparePart, deleteSparePart } from "@/lib/actions/spare-parts";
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

export default async function SparePartsPage(props: {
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
  await requirePageAccess("/dashboard/spare-parts");
  const parts = await getSpareParts();
  const editPart = searchParams?.edit ? parts.find((p) => p.id === searchParams.edit) : null;

  const query = searchParams?.q;
  const filtered = filterRows(parts, query, ["kode_part", "nama_part", "merk"]);
  const paged = paginateRows(filtered, searchParams?.page, DEFAULT_PAGE_SIZE);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Spare Parts</h1>
        <Link href="?modal=add" className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors">
          Tambah Part
        </Link>
      </div>

      {searchParams?.success && <Toast message={searchParams.success} />}
      {searchParams?.error && (
        <div className="mb-4 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 px-4 py-2.5 text-sm text-red-600 dark:text-red-400">
          {searchParams.error}
        </div>
      )}

      <TableSearch action="/dashboard/spare-parts" query={query} placeholder="Cari kode, nama, atau merk part..." />

      <Table
        headers={["Kode", "Nama", "Merk", "Harga Beli", "Harga Jual", "Stok", "Min Stok", "Aksi"]}
        rows={paged.rows}
        emptyMessage={query ? "Tidak ada spare part yang cocok dengan pencarian" : "Tidak ada data"}
        renderRow={(p) => (
          <>
            <Td className="font-mono text-xs">{p.kode_part}</Td>
            <Td className="font-medium">{p.nama_part}</Td>
            <Td className="text-zinc-500">{p.merk || "-"}</Td>
            <Td>Rp {Number(p.harga_beli).toLocaleString("id-ID")}</Td>
            <Td>Rp {Number(p.harga_jual).toLocaleString("id-ID")}</Td>
            <Td className={p.stok <= p.stok_minimum ? "text-red-500 font-medium" : ""}>{p.stok}</Td>
            <Td className="text-zinc-500">{p.stok_minimum}</Td>
            <Td>
              <Link href={`?edit=${p.id}`} className="text-xs text-orange-600 hover:text-orange-700 font-medium mr-3">
                Edit
              </Link>
              <form
                action={async () => {
                  "use server";
                  try {
                    await deleteSparePart(p.id);
                  } catch (err) {
                    redirect(`/dashboard/spare-parts?error=${encodeURIComponent(getActionErrorMessage(err, "Gagal menghapus spare part"))}`);
                  }
                  redirect("/dashboard/spare-parts?success=Part berhasil dihapus");
                }}
                className="inline"
              >
                <ConfirmButton message={`Hapus spare part ${p.nama_part} (${p.kode_part})? Tindakan ini tidak dapat dibatalkan.`}>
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
        basePath="/dashboard/spare-parts"
        query={query}
      />

      {searchParams?.modal === "add" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Tambah Spare Part</h3>
              <Link href="/dashboard/spare-parts" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">
                &times;
              </Link>
            </div>
            <ActionForm
              action={async (_prev: ActionState, f: FormData) => {
                "use server";
                try {
                  await createSparePart({
                    nama_part: String(f.get("nama_part") || ""),
                    kode_part: String(f.get("kode_part") || ""),
                    merk: String(f.get("merk") || ""),
                    harga_beli: String(f.get("harga_beli") || ""),
                    harga_jual: String(f.get("harga_jual") || ""),
                    stok: String(f.get("stok") || ""),
                    stok_minimum: String(f.get("stok_minimum") || ""),
                  });
                } catch (err) {
                  return {
                    error: getActionErrorMessage(err, "Gagal menambahkan spare part", "Kode part sudah digunakan"),
                  };
                }
                redirect("/dashboard/spare-parts?success=Part berhasil ditambahkan");
              }}
              cancelHref="/dashboard/spare-parts"
            >
              <div>
                <label className="block text-sm font-medium mb-1">Nama Part</label>
                <input name="nama_part" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Kode Part</label>
                <input name="kode_part" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Merk</label>
                <input name="merk" className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Harga Beli (Rp)</label>
                <input name="harga_beli" type="number" min={0} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Harga Jual (Rp)</label>
                <input name="harga_jual" type="number" min={0} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Stok</label>
                <input name="stok" type="number" min={0} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Stok Minimum</label>
                <input name="stok_minimum" type="number" min={0} defaultValue={1} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
            </ActionForm>
          </div>
        </div>
      )}

      {editPart && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Edit Spare Part</h3>
              <Link href="/dashboard/spare-parts" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">
                &times;
              </Link>
            </div>
            <ActionForm
              action={async (_prev: ActionState, f: FormData) => {
                "use server";
                try {
                  await updateSparePart(editPart.id, {
                    nama_part: String(f.get("nama_part") || ""),
                    merk: String(f.get("merk") || ""),
                    harga_beli: String(f.get("harga_beli") || ""),
                    harga_jual: String(f.get("harga_jual") || ""),
                    stok: String(f.get("stok") || ""),
                    stok_minimum: String(f.get("stok_minimum") || ""),
                  });
                } catch (err) {
                  return { error: getActionErrorMessage(err, "Gagal memperbarui spare part") };
                }
                redirect("/dashboard/spare-parts?success=Part berhasil diperbarui");
              }}
              cancelHref="/dashboard/spare-parts"
            >
              <div>
                <label className="block text-sm font-medium mb-1">Nama Part</label>
                <input name="nama_part" defaultValue={editPart.nama_part} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Kode Part</label>
                <input name="kode_part" defaultValue={editPart.kode_part} disabled className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-3 py-2 text-sm outline-none text-zinc-400 cursor-not-allowed" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Merk</label>
                <input name="merk" defaultValue={editPart.merk || ""} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Harga Beli (Rp)</label>
                <input name="harga_beli" type="number" min={0} defaultValue={editPart.harga_beli} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Harga Jual (Rp)</label>
                <input name="harga_jual" type="number" min={0} defaultValue={editPart.harga_jual} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Stok</label>
                <input name="stok" type="number" min={0} defaultValue={editPart.stok} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Stok Minimum</label>
                <input name="stok_minimum" type="number" min={0} defaultValue={editPart.stok_minimum ?? 1} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
            </ActionForm>
          </div>
        </div>
      )}
    </div>
  );
}
