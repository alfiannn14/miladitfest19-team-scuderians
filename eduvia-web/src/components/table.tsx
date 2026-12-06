interface TableProps {
  headers: Array<{ headerText: string }>;
  rows: Array<{ rowData: Array<{ colIndex: number; value: string }> }>;
  className?: string;
}

export function Table({ headers, rows, className }: TableProps) {
  return (
    <div className="overflow-x-auto rounded-card border border-hairline-soft bg-surface shadow-elevation-1">
      <table className={`w-full text-left border-collapse ${className ?? ''}`}>
        <thead>
          <tr className="border-b border-hairline bg-surface-soft">
            {headers.map((h) => (
              <th
                key={h.headerText}
                className="whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-steel"
              >
                {h.headerText}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-hairline-soft">
          {rows.map((row, rowIndex) => (
            <tr
              key={rowIndex}
              className="transition-colors hover:bg-surface-soft"
            >
              {row.rowData.map((cell) => (
                <td
                  key={cell.colIndex}
                  className="px-4 py-3 text-sm text-ink"
                >
                  {cell.value}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}