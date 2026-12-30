"use client";

import { useActionState } from "react";
import { createCustomerBooking } from "@/lib/actions/customer";
import { SubmitButton } from "@/lib/components/form";
import type { VehicleRow } from "@/lib/types";

export default function BookingForm({ vehicles }: { vehicles: VehicleRow[] }) {
  const [state, formAction] = useActionState(createCustomerBooking, null);

  if (state?.success) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 mb-4">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
        </span>
        <p className="text-sm font-medium">Booking Berhasil</p>
        <p className="text-xs text-zinc-400 mt-1">Permintaan booking Anda telah dikirim</p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && (
        <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 px-4 py-2.5 text-sm text-red-600 dark:text-red-400">
          {state.error}
        </div>
      )}
      <select
        name="vehicle_id"
        required
        className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2.5 text-sm outline-none transition-shadow focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
      >
        <option value="">Pilih Kendaraan</option>
        {vehicles.map((v) => (
          <option key={v.id} value={v.id}>
            {v.no_polisi} - {v.merek} {v.model}
          </option>
        ))}
      </select>
      <input
        name="tgl_booking"
        type="datetime-local"
        required
        className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2.5 text-sm outline-none transition-shadow focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
      />
      <textarea
        name="keluhan_awal"
        placeholder="Keluhan (opsional)"
        rows={3}
        className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2.5 text-sm outline-none transition-shadow focus:border-orange-500 focus:ring-1 focus:ring-orange-500 resize-none"
      />
      <SubmitButton
        pendingText="Memproses..."
        className="w-full rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-orange-700 transition-colors disabled:opacity-50"
      >
        Booking Sekarang
      </SubmitButton>
    </form>
  );
}
