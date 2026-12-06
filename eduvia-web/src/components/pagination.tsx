interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
}: PaginationProps) {
  const safeTotal = Math.max(1, totalPages);

  return (
    <div className="flex items-center justify-between gap-4">
      <button
        type="button"
        onClick={() => onPageChange(Math.max(1, currentPage - 1))}
        disabled={currentPage <= 1}
        className="inline-flex h-9 items-center rounded-full border border-hairline bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-soft disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Sebelumnya
      </button>
      <span className="text-sm font-medium text-steel">
        Halaman {Math.min(currentPage, safeTotal)} / {safeTotal}
      </span>
      <button
        type="button"
        onClick={() => onPageChange(Math.min(safeTotal, currentPage + 1))}
        disabled={currentPage >= safeTotal}
        className="inline-flex h-9 items-center rounded-full border border-hairline bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-soft disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Berikutnya
      </button>
    </div>
  );
}