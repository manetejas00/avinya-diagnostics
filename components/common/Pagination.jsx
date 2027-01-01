'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ pagination, onPageChange }) {
  if (!pagination) return null;
  const { page, per_page: perPage, total, total_pages: totalPages } = pagination;
  if (!total || totalPages <= 1) {
    return (
      <div className="pagination">
        <span className="pagination-info">
          {total > 0 ? `Showing ${(page - 1) * perPage + 1}â€“${Math.min(page * perPage, total)} of ${total}` : 'No results'}
        </span>
      </div>
    );
  }

  const start = (page - 1) * perPage + 1;
  const end = Math.min(page * perPage, total);

  const pages = [];
  const windowStart = Math.max(1, page - 2);
  const windowEnd = Math.min(totalPages, page + 2);
  if (windowStart > 1) pages.push(1, windowStart > 2 ? 'â€¦' : null);
  for (let p = windowStart; p <= windowEnd; p += 1) pages.push(p);
  if (windowEnd < totalPages) pages.push(windowEnd < totalPages - 1 ? 'â€¦' : null, totalPages);

  return (
    <div className="pagination">
      <span className="pagination-info">
        Showing {start}â€“{end} of {total}
      </span>
      <div className="pagination-btns">
        <button
          type="button"
          className="page-btn"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
        >
          <ChevronLeft size={16} />
        </button>
        {pages.filter(Boolean).map((p, i) =>
          p === 'â€¦' ? (
            <span key={`gap-${i}`} className="pagination-info">â€¦</span>
          ) : (
            <button
              key={p}
              type="button"
              className={`page-btn ${p === page ? 'active' : ''}`}
              onClick={() => onPageChange(p)}
            >
              {p}
            </button>
          )
        )}
        <button
          type="button"
          className="page-btn"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Next page"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
