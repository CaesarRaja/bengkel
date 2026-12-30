import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  getWorkOrderById,
  addWOService,
  addWOPart,
  updateWOServiceQty,
  deleteWOService,
  updateWOPartQty,
  deleteWOPart,
  updateWorkOrderStatus,
  getMechanicLogs,
  updateWorkOrderEstimation,
  updateWorkOrderMechanicNote,
} from "@/lib/actions/work-orders";
import { getServiceTypes } from "@/lib/actions/services";
import { getSpareParts } from "@/lib/actions/spare-parts";
import { Badge } from "@/lib/components/table";
import { Toast } from "@/lib/components/toast";
import { SubmitButton, ConfirmButton } from "@/lib/components/form";
import { requirePageAccess } from "@/lib/permissions";
import { getActionErrorMessage } from "@/lib/action-state";
import pool, { rowsOf } from "@/lib/db";
import type { WOPartRow, WOServiceRow } from "@/lib/types";

function toDateTimeLocal(value: string | Date | null) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default async function WorkOrderDetailPage(props: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ error?: string; success?: string }>;
}) {
  const { id } = await props.params;
  const searchParams = await props.searchParams;
  const session = await requirePageAccess("/dashboard/work-orders");
  const wo = await getWorkOrderById(id);
  if (!wo) notFound();

  const [services, parts, logs, woServicesRows, woPartsRows] = await Promise.all([
    getServiceTypes(),
    getSpareParts(),
    getMechanicLogs(id),
    pool.execute(
      "SELECT ws.*, st.nama_layanan FROM wo_services ws JOIN service_types st ON st.id = ws.service_type_id WHERE ws.wo_id = ?",
      [id]
    ),
    pool.execute(
      "SELECT wp.*, sp.nama_part, sp.kode_part FROM wo_spare_parts wp JOIN spare_parts sp ON sp.id = wp.spare_part_id WHERE wp.wo_id = ?",
      [id]
    ),
  ]);
  const woServices = rowsOf<WOServiceRow>(woServicesRows[0]);
  const woParts = rowsOf<WOPartRow>(woPartsRows[0]);
  const editable = wo.status === "pending" || wo.status === "dikerjakan";

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <Link href="/dashboard/work-orders" className="text-sm text-orange-600 hover:text-orange-700">
            &larr; Kembali
          </Link>
          <h1 className="text-2xl font-bold tracking-tight mt-1">{wo.no_wo}</h1>
        </div>
        <Badge status={wo.status} />
      </div>

      {searchParams?.success && <Toast message={searchParams.success} />}
      {searchParams?.error && (
        <div className="mb-4 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 px-4 py-2.5 text-sm text-red-600 dark:text-red-400">
          {searchParams.error}
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6 mb-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Services */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-5">
            <h2 className="text-sm font-semibold mb-4">Jasa Servis</h2>
            <table className="w-full text-sm mb-4">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 text-left text-zinc-500 text-xs">
                  <th className="pb-2 font-medium">Layanan</th>
                  <th className="pb-2 font-medium">Harga</th>
                  <th className="pb-2 font-medium">Qty</th>
                  <th className="pb-2 font-medium">Subtotal</th>
                  {editable && <th className="pb-2 font-medium">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {woServices.map((ws) => (
                  <tr key={ws.id}>
                    <td className="py-2">{ws.nama_layanan}</td>
                    <td className="py-2">Rp {Number(ws.harga_satuan).toLocaleString("id-ID")}</td>
                    <td className="py-2">{ws.qty}</td>
                    <td className="py-2 font-medium">Rp {Number(ws.subtotal).toLocaleString("id-ID")}</td>
                    {editable && (
                      <td className="py-2">
                        <div className="flex items-center gap-2">
                          <form
                            action={async (f: FormData) => {
                              "use server";
                              const res = await updateWOServiceQty({ id: ws.id, qty: Number(f.get("qty")) });
                              if ("error" in res) redirect(`/dashboard/work-orders/${id}?error=${encodeURIComponent(res.error ?? "Terjadi kesalahan")}`);
                              redirect(`/dashboard/work-orders/${id}?success=${encodeURIComponent("Item jasa diperbarui")}`);
                            }}
                            className="flex items-center gap-1"
                          >
                            <input name="qty" type="number" min={1} defaultValue={ws.qty} className="w-16 px-2 py-1 text-xs rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 outline-none focus:border-orange-500" />
                            <SubmitButton pendingText="..." className="text-xs text-orange-600 hover:text-orange-700 font-medium disabled:opacity-50">
                              Simpan
                            </SubmitButton>
                          </form>
                          <form
                            action={async () => {
                              "use server";
                              const res = await deleteWOService(ws.id);
                              if ("error" in res) redirect(`/dashboard/work-orders/${id}?error=${encodeURIComponent(res.error ?? "Terjadi kesalahan")}`);
                              redirect(`/dashboard/work-orders/${id}?success=${encodeURIComponent("Item jasa dihapus")}`);
                            }}
                          >
                            <ConfirmButton message="Hapus item jasa ini dari work order?">Hapus</ConfirmButton>
                          </form>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
                {woServices.length === 0 && (
                  <tr>
                    <td colSpan={editable ? 5 : 4} className="py-3 text-xs text-zinc-400">Belum ada jasa</td>
                  </tr>
                )}
              </tbody>
            </table>

            {editable ? (
              <form
                action={async (form: FormData) => {
                  "use server";
                  let failure: string | null = null;
                  try {
                    await addWOService({
                      wo_id: id,
                      service_type_id: String(form.get("service_type_id") || ""),
                      qty: Number(form.get("qty")),
                      catatan: String(form.get("catatan") || ""),
                    });
                  } catch (err) {
                    failure = getActionErrorMessage(err, "Gagal menambah jasa");
                  }
                  if (failure) redirect(`/dashboard/work-orders/${id}?error=${encodeURIComponent(failure)}`);
                  redirect(`/dashboard/work-orders/${id}?success=${encodeURIComponent("Jasa berhasil ditambahkan")}`);
                }}
                className="flex gap-2 items-end border-t border-zinc-200 dark:border-zinc-800 pt-4"
              >
                <select name="service_type_id" required className="flex-1 px-3 py-2 text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 outline-none focus:border-orange-500">
                  <option value="">Tambah Jasa</option>
                  {services.filter((s) => s.is_active).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nama_layanan} - Rp {Number(s.harga_dasar).toLocaleString("id-ID")}
                    </option>
                  ))}
                </select>
                <input name="qty" type="number" defaultValue={1} min={1} className="w-20 px-3 py-2 text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 outline-none focus:border-orange-500" />
                <input name="catatan" placeholder="Catatan" className="flex-1 px-3 py-2 text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 outline-none focus:border-orange-500" />
                <SubmitButton
                  pendingText="Menambah..."
                  className="rounded-lg bg-orange-600 px-3 py-2 text-xs font-medium text-white hover:bg-orange-700 transition-colors disabled:opacity-60"
                >
                  Tambah
                </SubmitButton>
              </form>
            ) : null}
          </div>

          {/* Parts */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-5">
            <h2 className="text-sm font-semibold mb-4">Spare Part</h2>
            <table className="w-full text-sm mb-4">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 text-left text-zinc-500 text-xs">
                  <th className="pb-2 font-medium">Part</th>
                  <th className="pb-2 font-medium">Harga</th>
                  <th className="pb-2 font-medium">Qty</th>
                  <th className="pb-2 font-medium">Subtotal</th>
                  {editable && <th className="pb-2 font-medium">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {woParts.map((wp) => (
                  <tr key={wp.id}>
                    <td className="py-2">
                      {wp.nama_part} <span className="text-zinc-400 text-xs">({wp.kode_part})</span>
                    </td>
                    <td className="py-2">Rp {Number(wp.harga_satuan).toLocaleString("id-ID")}</td>
                    <td className="py-2">{wp.qty}</td>
                    <td className="py-2 font-medium">Rp {Number(wp.subtotal).toLocaleString("id-ID")}</td>
                    {editable && (
                      <td className="py-2">
                        <div className="flex items-center gap-2">
                          <form
                            action={async (f: FormData) => {
                              "use server";
                              const res = await updateWOPartQty({ id: wp.id, qty: Number(f.get("qty")) });
                              if ("error" in res) redirect(`/dashboard/work-orders/${id}?error=${encodeURIComponent(res.error ?? "Terjadi kesalahan")}`);
                              redirect(`/dashboard/work-orders/${id}?success=${encodeURIComponent("Item spare part diperbarui")}`);
                            }}
                            className="flex items-center gap-1"
                          >
                            <input name="qty" type="number" min={1} defaultValue={wp.qty} className="w-16 px-2 py-1 text-xs rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 outline-none focus:border-orange-500" />
                            <SubmitButton pendingText="..." className="text-xs text-orange-600 hover:text-orange-700 font-medium disabled:opacity-50">
                              Simpan
                            </SubmitButton>
                          </form>
                          <form
                            action={async () => {
                              "use server";
                              const res = await deleteWOPart(wp.id);
                              if ("error" in res) redirect(`/dashboard/work-orders/${id}?error=${encodeURIComponent(res.error ?? "Terjadi kesalahan")}`);
                              redirect(`/dashboard/work-orders/${id}?success=${encodeURIComponent("Item spare part dihapus")}`);
                            }}
                          >
                            <ConfirmButton message="Hapus item spare part ini? Stok akan dikembalikan.">Hapus</ConfirmButton>
                          </form>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
                {woParts.length === 0 && (
                  <tr>
                    <td colSpan={editable ? 5 : 4} className="py-3 text-xs text-zinc-400">Belum ada spare part</td>
                  </tr>
                )}
              </tbody>
            </table>

            {editable ? (
              <form
                action={async (form: FormData) => {
                  "use server";
                  let failure: string | null = null;
                  try {
                    await addWOPart({
                      wo_id: id,
                      spare_part_id: String(form.get("spare_part_id") || ""),
                      qty: Number(form.get("qty")),
                      catatan: String(form.get("catatan") || ""),
                    });
                  } catch (err) {
                    failure = getActionErrorMessage(err, "Gagal menambah spare part");
                  }
                  if (failure) redirect(`/dashboard/work-orders/${id}?error=${encodeURIComponent(failure)}`);
                  redirect(`/dashboard/work-orders/${id}?success=${encodeURIComponent("Spare part berhasil ditambahkan")}`);
                }}
                className="flex gap-2 items-end border-t border-zinc-200 dark:border-zinc-800 pt-4"
              >
                <select name="spare_part_id" required className="flex-1 px-3 py-2 text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 outline-none focus:border-orange-500">
                  <option value="">Tambah Part</option>
                  {parts.filter((p) => p.stok > 0).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nama_part} ({p.kode_part}) - Stok: {p.stok} - Rp {Number(p.harga_jual).toLocaleString("id-ID")}
                    </option>
                  ))}
                </select>
                <input name="qty" type="number" defaultValue={1} min={1} className="w-20 px-3 py-2 text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 outline-none focus:border-orange-500" />
                <input name="catatan" placeholder="Catatan" className="flex-1 px-3 py-2 text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 outline-none focus:border-orange-500" />
                <SubmitButton
                  pendingText="Menambah..."
                  className="rounded-lg bg-orange-600 px-3 py-2 text-xs font-medium text-white hover:bg-orange-700 transition-colors disabled:opacity-60"
                >
                  Tambah
                </SubmitButton>
              </form>
            ) : null}
          </div>
        </div>

        {/* Sidebar info */}
        <div className="space-y-4">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-5">
            <h2 className="text-sm font-semibold mb-3">Informasi WO</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-zinc-500">Kendaraan</dt>
                <dd className="font-medium">{wo.merek} {wo.model}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-500">No Polisi</dt>
                <dd className="font-medium">{wo.no_polisi}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-500">Customer</dt>
                <dd className="font-medium">{wo.customer_nama}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-500">Mekanik</dt>
                <dd className="font-medium">{wo.mechanic_nama || "-"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-500">Tgl Masuk</dt>
                <dd className="text-xs">{new Date(wo.tgl_masuk).toLocaleString("id-ID")}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-500">Estimasi Selesai</dt>
                <dd className="text-xs">{wo.tgl_estimasi_selesai ? new Date(wo.tgl_estimasi_selesai).toLocaleString("id-ID") : "-"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-500">Persetujuan Customer</dt>
                <dd className={`text-xs font-medium ${wo.customer_approved ? "text-green-600 dark:text-green-400" : "text-yellow-600 dark:text-yellow-400"}`}>
                  {wo.customer_approved ? "Disetujui" : "Belum disetujui"}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-5">
            <h2 className="text-sm font-semibold mb-3">Catatan Mekanik</h2>
            {wo.catatan_mekanik ? (
              <p className="text-sm whitespace-pre-line mb-3">{wo.catatan_mekanik}</p>
            ) : (
              <p className="text-sm text-zinc-400 mb-3">Belum ada catatan</p>
            )}
            {editable && (
              <div className="space-y-4 border-t border-zinc-200 dark:border-zinc-800 pt-3">
                <form
                  action={async (f: FormData) => {
                    "use server";
                    const res = await updateWorkOrderEstimation(id, String(f.get("tgl_estimasi_selesai") || "") || null);
                    if ("error" in res) redirect(`/dashboard/work-orders/${id}?error=${encodeURIComponent(res.error ?? "Terjadi kesalahan")}`);
                    redirect(`/dashboard/work-orders/${id}?success=${encodeURIComponent("Estimasi selesai diperbarui")}`);
                  }}
                >
                  <label className="block text-xs font-medium mb-1">Estimasi Selesai</label>
                  <div className="flex gap-2">
                    <input name="tgl_estimasi_selesai" type="datetime-local" defaultValue={toDateTimeLocal(wo.tgl_estimasi_selesai)} className="flex-1 min-w-0 px-2 py-1.5 text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 outline-none focus:border-orange-500" />
                    <SubmitButton
                      pendingText="Menyimpan..."
                      className="rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-orange-700 transition-colors disabled:opacity-60"
                    >
                      Simpan
                    </SubmitButton>
                  </div>
                </form>
                <form
                  action={async (f: FormData) => {
                    "use server";
                    const res = await updateWorkOrderMechanicNote(id, String(f.get("catatan_mekanik") || ""));
                    if ("error" in res) redirect(`/dashboard/work-orders/${id}?error=${encodeURIComponent(res.error ?? "Terjadi kesalahan")}`);
                    redirect(`/dashboard/work-orders/${id}?success=${encodeURIComponent("Catatan mekanik diperbarui")}`);
                  }}
                >
                  <label className="block text-xs font-medium mb-1">Catatan Mekanik</label>
                  <textarea name="catatan_mekanik" rows={3} defaultValue={wo.catatan_mekanik || ""} className="w-full px-2 py-1.5 text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 outline-none focus:border-orange-500 resize-none" />
                  <SubmitButton
                    pendingText="Menyimpan..."
                    className="mt-2 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors disabled:opacity-60"
                  >
                    Simpan Catatan
                  </SubmitButton>
                </form>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-5">
            <h2 className="text-sm font-semibold mb-3">Rincian Biaya</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-zinc-500">Jasa</dt>
                <dd>Rp {Number(wo.total_biaya_jasa).toLocaleString("id-ID")}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-500">Spare Part</dt>
                <dd>Rp {Number(wo.total_biaya_part).toLocaleString("id-ID")}</dd>
              </div>
              <div className="flex justify-between text-xs">
                <dt className="text-zinc-500">Diskon</dt>
                <dd>Rp {Number(wo.diskon).toLocaleString("id-ID")}</dd>
              </div>
              <div className="flex justify-between border-t border-zinc-200 dark:border-zinc-800 pt-2 font-semibold">
                <dt>Total</dt>
                <dd>Rp {Number(wo.total_akhir).toLocaleString("id-ID")}</dd>
              </div>
            </dl>
          </div>

          {/* Status actions */}
          {wo.status === "pending" && (
            <form
              action={async () => {
                "use server";
                const res = await updateWorkOrderStatus(id, "dikerjakan");
                if ("error" in res) redirect(`/dashboard/work-orders/${id}?error=${encodeURIComponent(res.error ?? "Terjadi kesalahan")}`);
                redirect(`/dashboard/work-orders/${id}?success=${encodeURIComponent("Work order mulai dikerjakan")}`);
              }}
            >
              <SubmitButton
                pendingText="Memproses..."
                className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors disabled:opacity-60"
              >
                Mulai Dikerjakan
              </SubmitButton>
            </form>
          )}
          {wo.status === "dikerjakan" && (
            <form
              action={async () => {
                "use server";
                const res = await updateWorkOrderStatus(id, "selesai");
                if ("error" in res) redirect(`/dashboard/work-orders/${id}?error=${encodeURIComponent(res.error ?? "Terjadi kesalahan")}`);
                redirect(`/dashboard/work-orders/${id}?success=${encodeURIComponent("Work order selesai")}`);
              }}
            >
              <SubmitButton
                pendingText="Memproses..."
                className="w-full rounded-lg bg-green-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-700 transition-colors disabled:opacity-60"
              >
                Tandai Selesai
              </SubmitButton>
            </form>
          )}
          {editable && session.role !== "mekanik" && (
            <form
              action={async () => {
                "use server";
                const res = await updateWorkOrderStatus(id, "batal");
                if ("error" in res) redirect(`/dashboard/work-orders/${id}?error=${encodeURIComponent(res.error ?? "Terjadi kesalahan")}`);
                redirect(`/dashboard/work-orders/${id}?success=${encodeURIComponent("Work order dibatalkan")}`);
              }}
            >
              <ConfirmButton
                message="Batalkan work order ini? Stok spare part yang terpakai akan dikembalikan."
                pendingText="Memproses..."
                className="w-full rounded-lg border border-red-300 dark:border-red-800 px-4 py-2.5 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
              >
                Batalkan Work Order
              </ConfirmButton>
            </form>
          )}
          {wo.status === "selesai" && (
            <Link
              href={`/dashboard/transactions?wo_id=${wo.id}`}
              className="block text-center rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-orange-700 transition-colors"
            >
              Buat Pembayaran
            </Link>
          )}
        </div>
      </div>

      <div className="mt-8 rounded-xl border border-zinc-200 dark:border-zinc-800 p-5">
        <h2 className="text-sm font-semibold mb-4">Riwayat Aktivitas Mekanik</h2>
        {logs.length === 0 ? (
          <p className="text-sm text-zinc-400">Belum ada aktivitas</p>
        ) : (
          <ol className="space-y-3">
            {logs.map((log) => (
              <li key={log.id} className="flex items-start justify-between gap-4 border-b border-zinc-100 dark:border-zinc-800 pb-3 last:border-0 last:pb-0">
                <div>
                  <p className="text-sm font-medium">{log.aktivitas}</p>
                  {log.keterangan && <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{log.keterangan}</p>}
                  <p className="text-[11px] text-zinc-400 mt-1">{log.mechanic_nama || "-"}</p>
                </div>
                <span className="text-xs text-zinc-400 shrink-0">{new Date(log.logged_at).toLocaleString("id-ID")}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
