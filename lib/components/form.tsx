"use client";

import Link from "next/link";
import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/lib/action-state";

const PRIMARY_BUTTON =
  "rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors disabled:cursor-not-allowed disabled:opacity-60";

/** Tombol submit yang otomatis menampilkan status pending (useFormStatus). */
export function SubmitButton({
  children,
  pendingText = "Memproses...",
  className = PRIMARY_BUTTON,
}: {
  children: ReactNode;
  pendingText?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? pendingText : children}
    </button>
  );
}

/** Tombol submit dengan dialog konfirmasi sebelum aksi dijalankan. */
export function ConfirmButton({
  children,
  message,
  pendingText = "Memproses...",
  className = "text-xs text-red-500 hover:text-red-700",
}: {
  children: ReactNode;
  message: string;
  pendingText?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      onClick={(event) => {
        if (pending || !window.confirm(message)) {
          event.preventDefault();
        }
      }}
      className={`${className} disabled:cursor-not-allowed disabled:opacity-60`}
    >
      {pending ? pendingText : children}
    </button>
  );
}

/**
 * Form modal dengan useActionState: menampilkan error dari server tanpa
 * menutup modal, dan tombol submit memiliki pending state.
 */
export function ActionForm({
  action,
  children,
  className = "space-y-4",
  submitLabel = "Simpan",
  pendingText = "Menyimpan...",
  cancelHref,
  cancelLabel = "Batal",
  submitClassName = "flex-1 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition-colors disabled:cursor-not-allowed disabled:opacity-60",
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  children: ReactNode;
  className?: string;
  submitLabel?: string;
  pendingText?: string;
  cancelHref?: string;
  cancelLabel?: string;
  submitClassName?: string;
}) {
  const [state, formAction] = useActionState(action, null);

  return (
    <form action={formAction} className={className}>
      {state?.error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 px-4 py-2.5 text-sm text-red-600 dark:text-red-400"
        >
          {state.error}
        </div>
      )}
      {children}
      <div className="flex gap-3 pt-1">
        <SubmitButton pendingText={pendingText} className={submitClassName}>
          {submitLabel}
        </SubmitButton>
        {cancelHref && (
          <Link
            href={cancelHref}
            className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-center"
          >
            {cancelLabel}
          </Link>
        )}
      </div>
    </form>
  );
}
