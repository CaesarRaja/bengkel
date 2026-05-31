"use client";

import { useActionState } from "react";
import { signup } from "@/lib/actions/auth";

export default function SignupPage() {
  const [state, formAction, pending] = useActionState(signup, null);

  if (state?.success) {
    return (
      <div className="flex min-h-full items-center justify-center px-4 py-32">
        <div className="w-full max-w-sm text-center">
          <div className="mb-6 mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Pendaftaran Berhasil</h1>
          <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
            Akun Anda telah dibuat. Silakan masuk untuk mulai menggunakan layanan kami.
          </p>
          <a
            href="/login"
            className="mt-8 inline-flex h-11 items-center justify-center rounded-lg bg-orange-600 px-8 text-sm font-semibold text-white hover:bg-orange-700 transition-colors"
          >
            Masuk Sekarang
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-full items-center justify-center px-4 py-24">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold tracking-tight">Daftar Akun</h1>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            Buat akun untuk memesan layanan bengkel
          </p>
        </div>
        <form action={formAction} className="space-y-4">
          {state?.error && (
            <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 px-4 py-2.5 text-sm text-red-700 dark:text-red-300">
              {state.error}
            </div>
          )}
          <div>
            <label htmlFor="nama" className="block text-sm font-medium mb-1.5">
              Nama Lengkap
            </label>
            <input
              id="nama"
              name="nama"
              type="text"
              required
              className="block w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
            />
          </div>
          <div>
            <label htmlFor="email" className="block text-sm font-medium mb-1.5">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className="block w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
            />
          </div>
          <div>
            <label htmlFor="no_telepon" className="block text-sm font-medium mb-1.5">
              No Telepon
            </label>
            <input
              id="no_telepon"
              name="no_telepon"
              type="tel"
              required
              className="block w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
            />
          </div>
          <div>
            <label htmlFor="alamat" className="block text-sm font-medium mb-1.5">
              Alamat
            </label>
            <textarea
              id="alamat"
              name="alamat"
              rows={2}
              className="block w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium mb-1.5">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="new-password"
              minLength={6}
              className="block w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
            />
          </div>
          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 transition-colors disabled:opacity-50"
          >
            {pending ? "Memproses..." : "Daftar"}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
          Sudah punya akun?{" "}
          <a href="/login" className="text-orange-600 hover:text-orange-700 font-medium">
            Masuk di sini
          </a>
        </p>
      </div>
    </div>
  );
}
