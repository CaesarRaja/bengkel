export function Table({
  headers,
  rows,
  renderRow,
}: {
  headers: string[];
  rows: any[];
  renderRow: (row: any, i: number) => React.ReactNode;
}) {
  if (rows.length === 0) {
    return (
      <div className="text-center py-12 text-zinc-400 text-sm">
        Tidak ada data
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
            <tr key={row.id || i} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50">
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
        colors[status] || "bg-zinc-100 text-zinc-700"
      }`}
    >
      {status}
    </span>
  );
}
