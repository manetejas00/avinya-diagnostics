'use client';

import { formatCurrency } from '@/lib/api';

function formatPercent(value) {
  const num = Number(value || 0);
  return `${Number.isInteger(num) ? num : num.toFixed(1)}%`;
}

/**
 * Customer-facing price: Selling Amount prominently, Standard Amount struck through
 * when a discount exists, and the discount percentage badge. Never shows a negative discount.
 */
export default function PriceBlock({
  price,
  selling_amount,
  standard_amount,
  discount_percent,
  discount_available,
  size = 'md',
  note = null,
}) {
  const selling = Number(selling_amount ?? price ?? 0);
  const standard = standard_amount !== null && standard_amount !== undefined && standard_amount !== ''
    ? Number(standard_amount)
    : null;
  const percent = Number(discount_percent || 0);
  const hasDiscount = discount_available ?? percent > 0;
  const showStrike = standard !== null && standard > selling;

  return (
    <div className={`price-block price-block-${size}`}>
      <div className="price-block-row">
        <span className="price">{formatCurrency(selling)}</span>
        {showStrike && <s className="price-standard">{formatCurrency(standard)}</s>}
      </div>
      <div className="price-block-meta">
        {hasDiscount && percent > 0 && (
          <span className="price-discount-badge">{formatPercent(percent)} off</span>
        )}
        {note && <span className="price-note">{note}</span>}
      </div>
    </div>
  );
}
