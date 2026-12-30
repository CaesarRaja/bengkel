import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getBookings,
  updateBookingStatus,
  createWorkOrderFromBooking,
} from "@/lib/actions/bookings";
import { getMechanics } from "@/lib/actions/mechanics";
import { requirePageAccess } from "@/lib/permissions";
import { getActionErrorMessage } from "@/lib/action-state";
import { SubmitButton, ConfirmButton } from "@/lib/components/form";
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

export default async function BookingsPage(props: {
  searchParams?: Promise<{
    success?: string;
    error?: string;
    q?: string;
    page?: string;
  }>;
}) {
  const searchParams = await props.searchParams;
  await requirePageAccess("/dashboard/bookings");
  const [bookings, mechanics] = await Promise.all([getBookings(), getMechanics()]);

  const query = searchParams?.q;
  const filtered = filterRows(bookings, query, [
    "customer_nama",
    "no_telepon",
    "no_polisi",
    "merek",
    "model",
    "status_booking",
    "keluhan_awal",
    "no_wo",
  ]);
  const paged = paginateRows(filtered, searchParams?.page, DEFAULT_PAGE_SIZE);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Bookings</h1>
      </div>

      {searchParams?.success && <Toast message={searchParams.success} />}
      {searchParams?.error && (
        <div className="mb-4 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 px-4 py-2.5 text-sm text-red-600 dark:text-red-400">
          {searchParams.error}
        </div>
      )}

      <TableSearch action="/dashboard/bookings" query={query} placeholder="Cari customer, kendaraan, status..." />

      <Table
        headers={["Customer", "Kendaraan", "Tgl Booking", "Status", "Keluhan", "WO", "Aksi"]}
        rows={paged.rows}
        emptyMessage={query ? "Tidak ada booking yang cocok dengan pencarian" : "Tidak ada data"}
        renderRow={(b) => (
          <>
            <Td className="font-medium">
              {b.customer_nama || "-"}
              {b.no_telepon ? <div className="text-xs text-zinc-400 font-normal">{b.no_telepon}</div> : null}
            </Td>
            <Td className="text-xs">{b.no_polisi} - {b.merek} {b.model}</Td>
            <Td className="text-xs text-zinc-500">{new Date(b.tgl_booking).toLocaleString("id-ID")}</Td>
            <Td><Badge status={b.status_booking} /></Td>
            <Td className="text-xs text-zinc-500 max-w-xs truncate">{b.keluhan_awal || "-"}</Td>
            <Td className="text-xs">
              {b.wo_id ? (
                <Link href={`/dashboard/work-orders/${b.wo_id}`} className="font-mono text-orange-600 hover:text-orange-700">
                  {b.no_wo || "Lihat WO"}
                </Link>
              ) : (
                <span className="text-zinc-400">-</span>
              )}
            </Td>
            <Td>
              {b.status_booking === "pending" && (
                <div className="flex items-center gap-3">
                  <form action={async () => {
                    "use server";
                    const res = await updateBookingStatus(b.id, "dikonfirmasi");
                    if ("error" in res) redirect(`/dashboard/bookings?error=${encodeURIComponent(res.error ?? "Terjadi kesalahan")}`);
                    redirect(`/dashboard/bookings?success=${encodeURIComponent("Booking dikonfirmasi")}`);
                  }}>
                    <SubmitButton
                      pendingText="..."
                      className="text-xs text-green-600 hover:text-green-700 font-medium disabled:opacity-50"
                    >
                      Konfirmasi
                    </SubmitButton>
                  </form>
                  <form action={async () => {
                    "use server";
                    const res = await updateBookingStatus(b.id, "batal");
                    if ("error" in res) redirect(`/dashboard/bookings?error=${encodeURIComponent(res.error ?? "Terjadi kesalahan")}`);
                    redirect(`/dashboard/bookings?success=${encodeURIComponent("Booking dibatalkan")}`);
                  }}>
                    <ConfirmButton
                      message="Batalkan booking ini?"
                      pendingText="..."
                      className="text-xs text-red-500 hover:text-red-700"
                    >
                      Batalkan
                    </ConfirmButton>
                  </form>
                </div>
              )}
              {b.status_booking === "dikonfirmasi" && (
                <div className="flex flex-wrap items-center gap-2">
                  <form action={async (f: FormData) => {
                    "use server";
                    const res = await createWorkOrderFromBooking({
                      booking_id: b.id,
                      mechanic_id: String(f.get("mechanic_id") || "") || undefined,
                    }).catch((err) => ({
                      error: getActionErrorMessage(err, "Gagal membuat work order dari booking"),
                    }));
                    if ("error" in res) redirect(`/dashboard/bookings?error=${encodeURIComponent(res.error ?? "Terjadi kesalahan")}`);
                    redirect(`/dashboard/bookings?success=${encodeURIComponent(`WO ${res.no_wo} berhasil dibuat dari booking`)}`);
                  }} className="flex items-center gap-1">
                    <select name="mechanic_id" className="px-2 py-1 text-xs rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 outline-none focus:border-orange-500">
                      <option value="">Mekanik</option>
                      {mechanics.map((m) => (
                        <option key={m.id} value={m.id}>{m.nama}</option>
                      ))}
                    </select>
                    <SubmitButton
                      pendingText="Memproses..."
                      className="text-xs text-orange-600 hover:text-orange-700 font-medium whitespace-nowrap disabled:opacity-50"
                    >
                      Check-in &amp; Buat WO
                    </SubmitButton>
                  </form>
                  <form action={async () => {
                    "use server";
                    const res = await updateBookingStatus(b.id, "batal");
                    if ("error" in res) redirect(`/dashboard/bookings?error=${encodeURIComponent(res.error ?? "Terjadi kesalahan")}`);
                    redirect(`/dashboard/bookings?success=${encodeURIComponent("Booking dibatalkan")}`);
                  }}>
                    <ConfirmButton
                      message="Batalkan booking ini?"
                      pendingText="..."
                      className="text-xs text-red-500 hover:text-red-700"
                    >
                      Batalkan
                    </ConfirmButton>
                  </form>
                </div>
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
        basePath="/dashboard/bookings"
        query={query}
      />
    </div>
  );
}
