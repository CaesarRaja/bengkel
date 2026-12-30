import Link from "next/link";

export function Table<T>({
  headers,
  rows,
  renderRow,
  getRowKey,
  emptyMessage = "Tidak ada data",
}: {
  headers: string[];
  rows: T[];
  renderRow: (row: T, i: number) => React.ReactNode;
  getRowKey?: (row: T, i: number) => string;
  emptyMessage?: string;
}) {
  if (rows.length === 0) {
    return (
      <div className="text-center py-12 text-zinc-400 text-sm">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-zinc-50 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
            {headers.map((h) => (
              <th key={h} className="text-left px-4 py-3 font-medium text-zinc-500 dark:text-zinc-400">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
          {rows.map((row, i) => (
            <tr
              key={getRowKey ? getRowKey(row, i) : ((row as { id?: string })?.id ?? i)}
              className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50"
            >
              {renderRow(row, i)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Td({ children, className }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-4 py-3 ${className || ""}`}>{children}</td>;
}

export function Badge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300",
    dikerjakan: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
    selesai: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
    diambil: "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-300",
    batal: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
    lunas: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
    belum_lunas: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300",
    cicil: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
    dikonfirmasi: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300",
    checkin: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300",
  };

  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
        colors[status] || "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
      }`}
    >
      {status}
    </span>
  );
}

// ─── Pencarian & Paginasi (server-side via searchParams) ──────

export const DEFAULT_PAGE_SIZE = 10;

/** Filter baris tabel berdasarkan kata kunci (case-insensitive) pada field tertentu. */
export function filterRows<T>(
  rows: T[],
  query: string | undefined,
  fields: (keyof T | ((row: T) => unknown))[]
): T[] {
  const q = (query || "").trim().toLowerCase();
  if (!q) return rows;
  return rows.filter((row) =>
    fields.some((field) => {
      const value = typeof field === "function" ? field(row) : row[field];
      if (value === null || value === undefined) return false;
      return String(value).toLowerCase().includes(q);
    })
  );
}

export type PaginatedRows<T> = {
  rows: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
};

/** Potong data sesuai nomor halaman dari query string (?page=). */
export function paginateRows<T>(
  rows: T[],
  pageParam: string | number | undefined,
  pageSize: number = DEFAULT_PAGE_SIZE
): PaginatedRows<T> {
  const totalItems = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const parsed = Math.floor(Number(pageParam));
  const page = Number.isFinite(parsed) && parsed >= 1 ? Math.min(parsed, totalPages) : 1;
  const start = (page - 1) * pageSize;
  return {
    rows: rows.slice(start, start + pageSize),
    page,
    pageSize,
    totalItems,
    totalPages,
  };
}

type QueryParams = Record<string, string | undefined>;

function buildListHref(
  basePath: string,
  params: { q?: string; page?: number; extra?: QueryParams }
): string {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  for (const [key, value] of Object.entries(params.extra || {})) {
    if (value) search.set(key, value);
  }
  if (params.page && params.page > 1) search.set("page", String(params.page));
  const qs = search.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

/** Form pencarian GET sederhana yang mempertahankan parameter tambahan. */
export function TableSearch({
  action,
  query,
  placeholder = "Cari...",
  extra,
}: {
  action: string;
  query?: string;
  placeholder?: string;
  extra?: QueryParams;
}) {
  return (
    <form method="get" action={action} className="flex flex-wrap items-center gap-2 mb-4">
      {Object.entries(extra || {}).map(([key, value]) =>
        value ? <input key={key} type="hidden" name={key} value={value} /> : null
      )}
      <input
        type="search"
        name="q"
        defaultValue={query || ""}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full max-w-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
      />
      <button
        type="submit"
        className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
      >
        Cari
      </button>
      {query && (
        <Link
          href={buildListHref(action, { extra })}
          className="text-sm text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
        >
          Reset
        </Link>
      )}
    </form>
  );
}

/** Navigasi halaman sebelumnya/berikutnya berbasis link (?page=). */
export function Pagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  basePath,
  query,
  extra,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  basePath: string;
  query?: string;
  extra?: QueryParams;
}) {
  if (totalItems === 0) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(totalItems, page * pageSize);
  const linkClass =
    "rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors";
  const disabledClass =
    "rounded-lg border border-zinc-200 dark:border-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-300 dark:text-zinc-700 cursor-not-allowed";

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 mt-4">
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        Menampilkan {from}–{to} dari {totalItems} data
      </p>
      {totalPages > 1 && (
        <div className="flex items-center gap-2">
          {page > 1 ? (
            <Link
              href={buildListHref(basePath, { q: query, page: page - 1, extra })}
              className={linkClass}
            >
              &larr; Sebelumnya
            </Link>
          ) : (
            <span className={disabledClass}>&larr; Sebelumnya</span>
          )}
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            Halaman {page} / {totalPages}
          </span>
          {page < totalPages ? (
            <Link
              href={buildListHref(basePath, { q: query, page: page + 1, extra })}
              className={linkClass}
            >
              Berikutnya &rarr;
            </Link>
          ) : (
            <span className={disabledClass}>Berikutnya &rarr;</span>
          )}
        </div>
      )}
    </div>
  );
}
