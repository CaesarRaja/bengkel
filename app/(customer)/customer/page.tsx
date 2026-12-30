import { getCustomerVehicles, getCustomerWorkOrders, getCustomerBookings, getCustomerProfile, getAvailableServices, updateCustomerProfile, createCustomerWorkOrder, createCustomerVehicle, approveCustomerWorkOrder } from "@/lib/actions/customer";
import { getNotifications } from "@/lib/actions/notifications";
import Link from "next/link";
import { Badge } from "@/lib/components/table";
import { NotificationList } from "@/lib/components/notifications";
import { SubmitButton } from "@/lib/components/form";
import { IconCar, IconClipboard, IconWrench, IconCalendar, IconCheck, IconUser } from "@/lib/components/icons";
import BookingForm from "./booking-form";
import { Toast } from "@/lib/components/toast";

export default async function CustomerPage(props: {
  searchParams?: Promise<{ modal?: string; success?: string; error?: string }>;
}) {
  const searchParams = await props.searchParams;
  const [vehicles, workOrders, bookings, profile, services, notifications] = await Promise.all([
    getCustomerVehicles(),
    getCustomerWorkOrders(),
    getCustomerBookings(),
    getCustomerProfile(),
    getAvailableServices(),
    getNotifications(),
  ]);

  const activeWo = workOrders.filter((wo) => wo.status === "pending" || wo.status === "dikerjakan");

  return (
    <div>
      <div className="mb-1">
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Pantau kendaraan dan layanan servis Anda</p>
      </div>

      {/* Profile Summary */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 mt-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-50 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400"><IconUser /></span>
          <div>
            <p className="font-medium">{profile?.nama || "-"}</p>
            <p className="text-xs text-zinc-400">{profile?.email} {profile?.no_telepon ? `| ${profile.no_telepon}` : ""}</p>
          </div>
        </div>
        <a href="?modal=edit-profil" className="text-sm text-orange-600 hover:text-orange-700 font-medium">Edit Profil</a>
      </div>

      {searchParams?.success && <Toast message={searchParams.success} />}
      {searchParams?.error && (
        <div className="mt-4 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 px-4 py-2.5 text-sm text-red-600 dark:text-red-400">
          {searchParams.error}
        </div>
      )}

      <div className="grid sm:grid-cols-3 gap-5 my-8">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 transition-shadow hover:shadow-sm">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 mb-3"><IconCar /></span>
          <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{vehicles.length}</p>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">Kendaraan Terdaftar</p>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 transition-shadow hover:shadow-sm">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400 mb-3"><IconWrench /></span>
          <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">{activeWo.length}</p>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">Servis Aktif</p>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 transition-shadow hover:shadow-sm">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-50 dark:bg-green-950/30 text-green-600 dark:text-green-400 mb-3"><IconCheck /></span>
          <p className="text-2xl font-bold text-green-600 dark:text-green-400">{workOrders.length}</p>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">Total Servis</p>
        </div>
      </div>

      <div className="mb-8">
        <NotificationList notifications={notifications} limit={10} />
      </div>

      <div className="grid lg:grid-cols-3 gap-8 mb-8">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
          <div className="flex items-center gap-2 mb-5">
            <span className="text-zinc-400"><IconCalendar /></span>
            <h2 className="text-base font-semibold">Booking Servis</h2>
          </div>
          {vehicles.length === 0 ? (
            <p className="text-sm text-zinc-400">Belum ada kendaraan terdaftar. Hubungi bengkel untuk mendaftarkan kendaraan.</p>
          ) : (
            <BookingForm vehicles={vehicles} />
          )}
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <span className="text-zinc-400"><IconWrench /></span>
              <h2 className="text-base font-semibold">Pesan Service</h2>
            </div>
            {vehicles.length > 0 && <a href="?modal=pesan-service" className="text-sm text-orange-600 hover:text-orange-700 font-medium">+ Pesan</a>}
          </div>
          {vehicles.length === 0 ? (
            <p className="text-sm text-zinc-400">Daftarkan kendaraan terlebih dahulu.</p>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-zinc-400">Pilih layanan dan kendaraan untuk pesan service langsung.</p>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
          <div className="flex items-center gap-2 mb-5">
            <span className="text-zinc-400"><IconWrench /></span>
            <h2 className="text-base font-semibold">Servis Aktif</h2>
          </div>
          {activeWo.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <span className="text-zinc-300 dark:text-zinc-600 mb-3"><IconCheck /></span>
              <p className="text-sm text-zinc-400">Tidak ada servis aktif</p>
              <p className="text-xs text-zinc-400 mt-1">Semua kendaraan Anda telah selesai diservis</p>
            </div>
          ) : (
            <div className="space-y-3">
              {activeWo.map((wo) => (
                <div key={wo.id} className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-xs font-medium text-zinc-500">{wo.no_wo}</span>
                    <Badge status={wo.status} />
                  </div>
                  <p className="text-sm font-medium">{wo.merek} {wo.model}</p>
                  <p className="text-xs text-zinc-400 mt-0.5">{wo.no_polisi}</p>
                  <p className="text-xs text-zinc-400 mt-1">{new Date(wo.tgl_masuk).toLocaleString("id-ID")}</p>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    {wo.customer_approved ? (
                      <span className="text-xs font-medium text-green-600 dark:text-green-400">Pengerjaan disetujui</span>
                    ) : (
                      <form action={approveCustomerWorkOrder.bind(null, wo.id)}>
                        <SubmitButton
                          pendingText="Memproses..."
                          className="rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-orange-700 transition-colors disabled:opacity-60"
                        >
                          Setujui Pengerjaan
                        </SubmitButton>
                      </form>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 mb-8">
        <div className="flex items-center gap-2 mb-5">
          <span className="text-zinc-400"><IconClipboard /></span>
          <h2 className="text-base font-semibold">Riwayat Servis</h2>
        </div>
        {workOrders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <span className="text-zinc-300 dark:text-zinc-600 mb-3"><IconClipboard /></span>
            <p className="text-sm text-zinc-400">Belum ada riwayat servis</p>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-6">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 text-left text-zinc-400 text-xs">
                  <th className="pb-3 px-6 font-medium">No WO</th>
                  <th className="pb-3 px-6 font-medium">Kendaraan</th>
                  <th className="pb-3 px-6 font-medium">Status</th>
                  <th className="pb-3 px-6 font-medium">Total</th>
                  <th className="pb-3 px-6 font-medium">Tanggal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {workOrders.map((wo) => (
                  <tr key={wo.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/30 transition-colors">
                    <td className="py-3 px-6 font-mono text-xs">{wo.no_wo}</td>
                    <td className="py-3 px-6"><span className="font-medium">{wo.merek} {wo.model}</span><span className="text-zinc-400 ml-1.5">{wo.no_polisi}</span></td>
                    <td className="py-3 px-6"><Badge status={wo.status} /></td>
                    <td className="py-3 px-6 font-medium">Rp {Number(wo.total_akhir).toLocaleString("id-ID")}</td>
                    <td className="py-3 px-6 text-xs text-zinc-500">{new Date(wo.tgl_masuk).toLocaleDateString("id-ID")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <span className="text-zinc-400"><IconCar /></span>
              <h2 className="text-base font-semibold">Kendaraan Saya</h2>
            </div>
            <a href="?modal=add-vehicle" className="text-sm text-orange-600 hover:text-orange-700 font-medium">+ Tambah Kendaraan</a>
          </div>
          {vehicles.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <span className="text-zinc-300 dark:text-zinc-600 mb-3"><IconCar /></span>
              <p className="text-sm text-zinc-400">Belum ada kendaraan terdaftar</p>
            </div>
          ) : (
            <div className="space-y-3">
              {vehicles.map((v) => (
                <div key={v.id} className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4 hover:shadow-sm transition-shadow">
                  <p className="font-medium">{v.merek} {v.model}</p>
                  <p className="text-sm text-zinc-500 mt-1">{v.no_polisi}{v.tahun ? <span className="text-zinc-300 dark:text-zinc-600 mx-1.5">|</span> : null}{v.tahun || null}{v.warna ? <span className="text-zinc-300 dark:text-zinc-600 mx-1.5">|</span> : null}{v.warna || null}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
          <div className="flex items-center gap-2 mb-5">
            <span className="text-zinc-400"><IconCalendar /></span>
            <h2 className="text-base font-semibold">Riwayat Booking</h2>
          </div>
          {bookings.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <span className="text-zinc-300 dark:text-zinc-600 mb-3"><IconCalendar /></span>
              <p className="text-sm text-zinc-400">Belum ada booking</p>
            </div>
          ) : (
            <div className="space-y-3">
              {bookings.map((b) => (
                <div key={b.id} className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-zinc-500">{new Date(b.tgl_booking).toLocaleString("id-ID")}</span>
                    <Badge status={b.status_booking} />
                  </div>
                  <p className="text-sm">{b.merek} {b.model} ({b.no_polisi})</p>
                  {b.keluhan_awal && <p className="text-xs text-zinc-400 mt-1">{b.keluhan_awal}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Edit Profil Modal */}
      {searchParams?.modal === "edit-profil" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Edit Profil</h3>
              <Link href="/customer" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">&times;</Link>
            </div>
            {searchParams?.error && (
              <div role="alert" className="mb-4 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 px-4 py-2.5 text-sm text-red-600 dark:text-red-400">
                {searchParams.error}
              </div>
            )}
            <form action={updateCustomerProfile} className="space-y-4">
              <div><label className="block text-sm font-medium mb-1">Nama</label><input name="nama" defaultValue={profile?.nama || ""} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Email</label><input name="email" type="email" defaultValue={profile?.email || ""} required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">No Telepon</label><input name="no_telepon" defaultValue={profile?.no_telepon || ""} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Alamat</label><textarea name="alamat" rows={2} defaultValue={profile?.alamat || ""} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 resize-none" /></div>
              <div><label className="block text-sm font-medium mb-1">Password Baru <span className="text-zinc-400 font-normal">(kosongkan jika tidak diganti)</span></label><input name="password" type="password" className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div className="flex gap-3 pt-1">
                <SubmitButton pendingText="Menyimpan..." className="flex-1 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors disabled:opacity-60">Simpan</SubmitButton>
                <Link href="/customer" className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-center">Batal</Link>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Vehicle Modal */}
      {searchParams?.modal === "add-vehicle" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Tambah Kendaraan</h3>
              <Link href="/customer" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">&times;</Link>
            </div>
            {searchParams?.error && (
              <div role="alert" className="mb-4 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 px-4 py-2.5 text-sm text-red-600 dark:text-red-400">
                {searchParams.error}
              </div>
            )}
            <form action={createCustomerVehicle} className="space-y-4">
              <div><label className="block text-sm font-medium mb-1">No Polisi</label><input name="no_polisi" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Merek</label><input name="merek" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Model</label><input name="model" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Tahun</label><input name="tahun" type="number" className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div><label className="block text-sm font-medium mb-1">Warna</label><input name="warna" className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500" /></div>
              <div className="flex gap-3 pt-1">
                <SubmitButton pendingText="Menyimpan..." className="flex-1 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors disabled:opacity-60">Simpan</SubmitButton>
                <Link href="/customer" className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-center">Batal</Link>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Pesan Service Modal */}
      {searchParams?.modal === "pesan-service" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-lg text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Pesan Service</h3>
              <Link href="/customer" className="text-zinc-400 hover:text-zinc-600 text-lg leading-none">&times;</Link>
            </div>
            {searchParams?.error && (
              <div role="alert" className="mb-4 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 px-4 py-2.5 text-sm text-red-600 dark:text-red-400">
                {searchParams.error}
              </div>
            )}
            <form action={createCustomerWorkOrder} className="space-y-4">
              <div><label className="block text-sm font-medium mb-1">Kendaraan</label><select name="vehicle_id" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"><option value="">Pilih Kendaraan</option>{vehicles.map((v) => (<option key={v.id} value={v.id}>{v.no_polisi} - {v.merek} {v.model}</option>))}</select></div>
              <div><label className="block text-sm font-medium mb-1">Layanan</label><select name="service_type_id" required className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"><option value="">Pilih Layanan</option>{services.map((s) => (<option key={s.id} value={s.id}>{s.nama_layanan} — Rp {Number(s.harga_dasar).toLocaleString("id-ID")}</option>))}</select></div>
              <div><label className="block text-sm font-medium mb-1">Keluhan</label><textarea name="keluhan" rows={3} placeholder="Jelaskan masalah kendaraan Anda..." className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 resize-none" /></div>
              <div className="flex gap-3 pt-1">
                <SubmitButton pendingText="Mengirim..." className="flex-1 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors disabled:opacity-60">Kirim Permintaan</SubmitButton>
                <Link href="/customer" className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-center">Batal</Link>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
