import Link from "next/link";
import { redirect } from "next/navigation";
import { getWorkOrders, createWorkOrder } from "@/lib/actions/work-orders";
import { getVehicles } from "@/lib/actions/vehicles";
import { getMechanics } from "@/lib/actions/mechanics";
import { requirePageAccess } from "@/lib/permissions";
import { getActionErrorMessage, type ActionState } from "@/lib/action-state";
import { ActionForm } from "@/lib/components/form";
import {
  Table,
  Td,
  Badge,
  TableSearch,
  Pagination,
  filterRows,
  paginateRows,
  DEFAULT_PAGE_SIZE,
} from "@/lib/components/table";
import { Toast } from "@/lib/components/toast";
import type { MechanicRow, VehicleRow } from "@/lib/types";

export default async function WorkOrdersPage(props: {
  searchParams?: Promise<{
    modal?: string;
    success?: string;
    error?: string;
    q?: string;
    page?: string;
  }>;
}) {
  const searchParams = await props.searchParams;
  const session = await requirePageAccess("/dashboard/work-orders");
  const canCreate = session.role === "admin" || session.role === "kasir";

  const orders = await getWorkOrders();
  let vehicles: VehicleRow[] = [];
  let mechanics: MechanicRow[] = [];
  if (canCreate) {
    [vehicles, mechanics] = await Promise.all([getVehicles(), getMechanics()]);
  }

  const query = searchParams?.q;
  const filtered = filterRows(orders, query, [
    "no_wo",
    "no_polisi",
    "merek",
    "model",
    "status",
    "customer_nama",
    "no_telepon",
    "mechanic_nama",
  ]);
  const paged = paginateRows(filtered, searchParams?.page, DEFAULT_PAGE_SIZE);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Work Orders</h1>
        {canCreate && (
          <Link href="?modal=add" className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors">
            Buat WO
          </Link>
        )}
      </div>

      {searchParams?.success && <Toast message={searchParams.success} />}
      {searchParams?.error && (
        <div className="mb-4 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 px-4 py-2.5 text-sm text-red-600 dark:text-red-400">
          {searchParams.error}
        </div>
      )}

      <TableSearch action="/dashboard/work-orders" query={query} placeholder="Cari no WO, kendaraan, customer, mekanik..." />

      <Table
        headers={["No WO", "Kendaraan", "Status", "Total", "Mekanik", "Tgl Masuk", "Aksi"]}
        rows={paged.rows}
        emptyMessage={query ? "Tidak ada work order yang cocok dengan pencarian" : "Tidak ada data"}
        renderRow={(wo) => (
          <>
            <Td className="font-mono text-xs font-medium">{wo.no_wo}</Td>
            <Td className="text-xs">
              {wo.no_polisi} - {wo.merek} {wo.model}
              <br />
              <span className="text-zinc-400">{wo.customer_nama || wo.no_telepon}</span>
            </Td>
            <Td><Badge status={wo.status} /></Td>
            <Td className="font-medium">Rp {Number(wo.total_akhir).toLocaleString("id-ID")}</Td>
            <Td className="text-xs text-zinc-500">{wo.mechanic_nama || "-"}</Td>
            <Td className="text-xs text-zinc-500">{new Date(wo.tgl_masuk).toLocaleDateString("id-ID")}</Td>
            <Td>
              <Link href={`/dashboard/work-orders/${wo.id}`} className="text-xs text-orange-600 hover:text-orange-700 font-medium">
                Detail
              </Link>
            </Td>
          </>
        )}
      />

      <Pagination
        page={paged.page}
        totalPages={paged.totalPages}
        totalItems={paged.totalItems}
        pageSize={paged.pageSize}
        basePath="/dashboard/work-orders"
        query={query}
      />

      {canCreate && searchParams?.modal === "add" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-900 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Buat Work Order Baru</h3>
              <Link href="/dashboard/work-orders" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">
                &times;
              </Link>
            </div>
            <ActionForm
              action={async (_prev: ActionState, f: FormData) => {
                "use server";
                try {
                  await createWorkOrder({
                    vehicle_id: String(f.get("vehicle_id") || ""),
                    mechanic_id: String(f.get("mechanic_id") || "") || undefined,
                    keluhan_customer: String(f.get("keluhan_customer") || ""),
                    odometer_masuk: Number(f.get("odometer_masuk")) || undefined,
                    tgl_estimasi_selesai: String(f.get("tgl_estimasi_selesai") || "") || null,
                  });
                } catch (err) {
                  return { error: getActionErrorMessage(err, "Gagal membuat work order") };
                }
                redirect("/dashboard/work-orders?success=WO berhasil dibuat");
              }}
              cancelHref="/dashboard/work-orders"
              submitLabel="Simpan"
            >
              <div>
                <label className="block text-sm font-medium mb-1">Kendaraan</label>
                <select name="vehicle_id" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500">
                  <option value="">Pilih Kendaraan</option>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.no_polisi} - {v.merek} {v.model} ({v.customer_nama || v.no_telepon})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Mekanik</label>
                <select name="mechanic_id" className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500">
                  <option value="">Pilih Mekanik</option>
                  {mechanics.map((m) => (
                    <option key={m.id} value={m.id}>{m.nama}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Odometer (km)</label>
                <input name="odometer_masuk" type="number" min={0} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Estimasi Selesai <span className="text-zinc-400 font-normal">(opsional)</span>
                </label>
                <input name="tgl_estimasi_selesai" type="datetime-local" className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Keluhan Customer</label>
                <textarea name="keluhan_customer" rows={3} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 resize-none" />
              </div>
            </ActionForm>
          </div>
        </div>
      )}
    </div>
  );
}
