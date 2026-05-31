import { getBookings } from "@/lib/actions/crud";
import { Table, Td, Badge } from "@/lib/components/table";

export default async function BookingsPage() {
  const bookings = await getBookings();

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Bookings</h1>
      </div>

      <Table
        headers={["Customer", "Kendaraan", "Tgl Booking", "Status", "Keluhan"]}
        rows={bookings}
        renderRow={(b) => (
          <>
            <Td className="font-medium">{b.customer_nama || "-"}</Td>
            <Td className="text-xs">{b.no_polisi} - {b.merek} {b.model}</Td>
            <Td className="text-xs text-zinc-500">{new Date(b.tgl_booking).toLocaleString("id-ID")}</Td>
            <Td><Badge status={b.status_booking} /></Td>
            <Td className="text-xs text-zinc-500 max-w-xs truncate">{b.keluhan_awal || "-"}</Td>
          </>
        )}
      />
    </div>
  );
}
