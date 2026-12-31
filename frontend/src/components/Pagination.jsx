/**
 * Reusable pagination bar matching the commit_overflow pagination pattern
 * (items-per-page selector, prev/next buttons, and smart ellipsis page buttons).
 */
export default function Pagination({
  page,
  limit,
  totalPages,
  totalCount,
  onPageChange,
  onLimitChange,
  pageSizeOptions = [10, 25, 50, 100],
}) {
  if (!totalCount || totalCount <= 0) return null;

  const startItem = (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, totalCount);

  const pageItems = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i += 1) {
      pageItems.push({ type: 'page', value: i });
    }
  } else {
    pageItems.push({ type: 'page', value: 1 });
    if (page > 3) {
      pageItems.push({ type: 'ellipsis', key: 'left-ellipsis' });
    }
    const start = Math.max(2, page - 1);
    const end = Math.min(totalPages - 1, page + 1);
    for (let i = start; i <= end; i += 1) {
      pageItems.push({ type: 'page', value: i });
    }
    if (page < totalPages - 2) {
      pageItems.push({ type: 'ellipsis', key: 'right-ellipsis' });
    }
    pageItems.push({ type: 'page', value: totalPages });
  }

  return (
    <nav
      aria-label="Pagination"
      className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-4 py-3 shadow-xs"
    >
      {/* Left: Results count & Items per page */}
      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 text-xs text-slate-600 dark:text-neutral-400">
        <span>
          Showing <span className="font-semibold text-slate-900 dark:text-white">{startItem}</span>–
          <span className="font-semibold text-slate-900 dark:text-white">{endItem}</span> of{' '}
          <span className="font-semibold text-slate-900 dark:text-white">{totalCount}</span> events
        </span>

        <span className="hidden sm:inline text-slate-300 dark:text-neutral-700">|</span>

        <div className="flex items-center gap-2">
          <label htmlFor="pagination-limit-select" className="font-medium">
            Items per page:
          </label>
          <select
            id="pagination-limit-select"
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
            className="px-2 py-1 rounded-md border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {pageSizeOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Right: Prev, Page Numbers with Ellipsis, Next */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
          className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 disabled:opacity-40 disabled:pointer-events-none transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        {pageItems.map((item) =>
          item.type === 'ellipsis' ? (
            <span
              key={item.key}
              className="px-2 text-xs font-semibold text-slate-400 dark:text-neutral-500 select-none"
              aria-hidden="true"
            >
              ...
            </span>
          ) : (
            <button
              key={item.value}
              type="button"
              onClick={() => onPageChange(item.value)}
              aria-label={`Page ${item.value}`}
              aria-current={item.value === page ? 'page' : undefined}
              className={`inline-flex items-center justify-center min-w-[2rem] h-8 px-2 rounded-lg text-xs font-semibold border transition-colors ${
                item.value === page
                  ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                  : 'border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800'
              }`}
            >
              {item.value}
            </button>
          )
        )}

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Next page"
          className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 disabled:opacity-40 disabled:pointer-events-none transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </nav>
  );
}
