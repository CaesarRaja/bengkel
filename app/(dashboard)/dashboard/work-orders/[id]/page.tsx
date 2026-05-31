import { notFound } from "next/navigation";
import {
  getWorkOrderById,
  getServiceTypes,
  getSpareParts,
  addWOService,
  addWOPart,
  updateWorkOrderStatus,
} from "@/lib/actions/crud";
import { Badge } from "@/lib/components/table";
import pool from "@/lib/db";

export default async function WorkOrderDetailPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const wo = await getWorkOrderById(id);
  if (!wo) notFound();

  const [services, parts] = await Promise.all([getServiceTypes(), getSpareParts()]);

  const [woServices] = await pool.execute(
    "SELECT ws.*, st.nama_layanan FROM wo_services ws JOIN service_types st ON st.id = ws.service_type_id WHERE ws.wo_id = ?",
    [id]
  );
  const [woParts] = await pool.execute(
    "SELECT wp.*, sp.nama_part, sp.kode_part FROM wo_spare_parts wp JOIN spare_parts sp ON sp.id = wp.spare_part_id WHERE wp.wo_id = ?",
    [id]
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <a href="/dashboard/work-orders" className="text-sm text-orange-600 hover:text-orange-700">&larr; Kembali</a>
          <h1 className="text-2xl font-bold tracking-tight mt-1">{wo.no_wo}</h1>
        </div>
        <Badge status={wo.status} />
      </div>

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
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {(woServices as any[]).map((ws: any) => (
                  <tr key={ws.id}>
                    <td className="py-2">{ws.nama_layanan}</td>
                    <td className="py-2">Rp {Number(ws.harga_satuan).toLocaleString("id-ID")}</td>
                    <td className="py-2">{ws.qty}</td>
                    <td className="py-2 font-medium">Rp {Number(ws.subtotal).toLocaleString("id-ID")}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {wo.status === "pending" || wo.status === "dikerjakan" ? (
              <form action={async (form: FormData) => {
                "use server";
                const serviceTypeId = form.get("service_type_id") as string;
                const st = services.find((s: any) => s.id === serviceTypeId);
                await addWOService({
                  wo_id: id,
                  service_type_id: serviceTypeId,
                  harga_satuan: st ? Number(st.harga_dasar) : 0,
                  qty: Number(form.get("qty")),
                  catatan: form.get("catatan") as string,
                });
              }} className="flex gap-2 items-end border-t border-zinc-200 dark:border-zinc-800 pt-4">
                <select name="service_type_id" required className="flex-1 px-3 py-2 text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 outline-none focus:border-orange-500">
                  <option value="">Tambah Jasa</option>
                  {services.filter((s: any) => s.is_active).map((s: any) => (
                    <option key={s.id} value={s.id}>{s.nama_layanan} - Rp {Number(s.harga_dasar).toLocaleString("id-ID")}</option>
                  ))}
                </select>
                <input name="qty" type="number" defaultValue={1} min={1} className="w-20 px-3 py-2 text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 outline-none focus:border-orange-500" />
                <input name="catatan" placeholder="Catatan" className="flex-1 px-3 py-2 text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 outline-none focus:border-orange-500" />
                <button type="submit" className="rounded-lg bg-orange-600 px-3 py-2 text-xs font-medium text-white hover:bg-orange-700 transition-colors">Tambah</button>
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
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:border-zinc-800">
                {(woParts as any[]).map((wp: any) => (
                  <tr key={wp.id}>
                    <td className="py-2">{wp.nama_part} <span className="text-zinc-400 text-xs">({wp.kode_part})</span></td>
                    <td className="py-2">Rp {Number(wp.harga_satuan).toLocaleString("id-ID")}</td>
                    <td className="py-2">{wp.qty}</td>
                    <td className="py-2 font-medium">Rp {Number(wp.subtotal).toLocaleString("id-ID")}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {wo.status === "pending" || wo.status === "dikerjakan" ? (
              <form action={async (form: FormData) => {
                "use server";
                const partId = form.get("spare_part_id") as string;
                const sp = parts.find((p: any) => p.id === partId);
                await addWOPart({
                  wo_id: id,
                  spare_part_id: partId,
                  qty: Number(form.get("qty")),
                  harga_satuan: sp ? Number(sp.harga_jual) : 0,
                  catatan: form.get("catatan") as string,
                });
              }} className="flex gap-2 items-end border-t border-zinc-200 dark:border-zinc-800 pt-4">
                <select name="spare_part_id" required className="flex-1 px-3 py-2 text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 outline-none focus:border-orange-500">
                  <option value="">Tambah Part</option>
                  {parts.filter((p: any) => p.stok > 0).map((p: any) => (
                    <option key={p.id} value={p.id}>{p.nama_part} ({p.kode_part}) - Stok: {p.stok} - Rp {Number(p.harga_jual).toLocaleString("id-ID")}</option>
                  ))}
                </select>
                <input name="qty" type="number" defaultValue={1} min={1} className="w-20 px-3 py-2 text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 outline-none focus:border-orange-500" />
                <input name="catatan" placeholder="Catatan" className="flex-1 px-3 py-2 text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 outline-none focus:border-orange-500" />
                <button type="submit" className="rounded-lg bg-orange-600 px-3 py-2 text-xs font-medium text-white hover:bg-orange-700 transition-colors">Tambah</button>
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
            </dl>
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
              <div className="flex justify-between border-t border-zinc-200 dark:border-zinc-800 pt-2 font-semibold">
                <dt>Total</dt>
                <dd>Rp {Number(wo.total_akhir).toLocaleString("id-ID")}</dd>
              </div>
              <div className="flex justify-between text-xs">
                <dt className="text-zinc-500">Diskon</dt>
                <dd>Rp {Number(wo.diskon).toLocaleString("id-ID")}</dd>
              </div>
            </dl>
          </div>

          {/* Status actions */}
          {wo.status === "pending" && (
            <form action={async () => {
              "use server";
              await updateWorkOrderStatus(id, "dikerjakan");
            }}>
              <button type="submit" className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors">
                Mulai Dikerjakan
              </button>
            </form>
          )}
          {wo.status === "dikerjakan" && (
            <form action={async () => {
              "use server";
              await updateWorkOrderStatus(id, "selesai");
            }}>
              <button type="submit" className="w-full rounded-lg bg-green-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-700 transition-colors">
                Tandai Selesai
              </button>
            </form>
          )}
          {wo.status === "selesai" && (
            <a
              href={`/dashboard/transactions?wo_id=${wo.id}`}
              className="block text-center rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-orange-700 transition-colors"
            >
              Buat Pembayaran
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
