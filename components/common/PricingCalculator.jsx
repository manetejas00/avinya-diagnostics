'use client';

import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { computePricing, DEFAULT_MARKUP_PERCENT, MIN_PROFIT_MARGIN_PERCENT } from '@/lib/pricing';
import { formatCurrency } from '@/lib/api';

function formatPercent(value) {
  if (value === null || value === undefined) return 'â€”';
  return `${Number(value).toFixed(2)}%`;
}

/**
 * Live admin pricing calculator. Displays Net Amount, Standard Amount, Markup %,
 * Selling Amount and every derived value, plus validation status and formulas.
 */
export default function PricingCalculator({ value, errors = {}, onFieldChange, disabled = false }) {
  const calc = computePricing(value);
  const invalidMargin = calc.status === 'below_minimum_margin';
  const incomplete = calc.status === 'incomplete';

  return (
    <div className="pricing-calculator">
      <div className="form-section-title">Pricing calculator</div>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="pr-net">Net Amount (â‚¹) *</label>
          <input
            id="pr-net"
            type="number"
            step="0.01"
            min="0"
            className={`input ${errors.net_amount ? 'has-error' : ''}`}
            value={value.net_amount}
            onChange={(e) => onFieldChange('net_amount', e.target.value)}
            disabled={disabled}
            placeholder="What we pay the laboratory"
          />
          {errors.net_amount && <span className="field-error">{errors.net_amount}</span>}
        </div>
        <div className="field">
          <label htmlFor="pr-standard">Standard Amount (â‚¹)</label>
          <input
            id="pr-standard"
            type="number"
            step="0.01"
            min="0"
            className={`input ${errors.standard_amount ? 'has-error' : ''}`}
            value={value.standard_amount}
            onChange={(e) => onFieldChange('standard_amount', e.target.value)}
            disabled={disabled}
            placeholder="Reference provider price"
          />
          {errors.standard_amount && <span className="field-error">{errors.standard_amount}</span>}
        </div>
        <div className="field">
          <label htmlFor="pr-markup">Markup % (default {DEFAULT_MARKUP_PERCENT}%)</label>
          <input
            id="pr-markup"
            type="number"
            step="0.01"
            min="0"
            max="1000"
            className={`input ${errors.markup_percent ? 'has-error' : ''}`}
            value={value.markup_percent}
            onChange={(e) => onFieldChange('markup_percent', e.target.value)}
            disabled={disabled}
          />
          {errors.markup_percent && <span className="field-error">{errors.markup_percent}</span>}
        </div>
        <div className="field">
          <label htmlFor="pr-selling">Selling Amount (â‚¹) *</label>
          <input
            id="pr-selling"
            type="number"
            step="0.01"
            min="0"
            className={`input ${errors.selling_amount || errors.price ? 'has-error' : ''}`}
            value={value.selling_amount}
            onChange={(e) => onFieldChange('selling_amount', e.target.value)}
            disabled={disabled}
            placeholder="Final customer price"
          />
          {(errors.selling_amount || errors.price) && (
            <span className="field-error">{errors.selling_amount || errors.price}</span>
          )}
        </div>
      </div>

      <div className="pricing-results" aria-live="polite">
        <div className="pricing-result">
          <span className="pricing-result-label">Discount Amount</span>
          <strong>{calc.discountAmount === null ? 'â€”' : formatCurrency(calc.discountAmount)}</strong>
        </div>
        <div className="pricing-result">
          <span className="pricing-result-label">Discount %</span>
          <strong>{calc.discountPercent === null ? 'â€”' : formatPercent(calc.discountPercent)}</strong>
        </div>
        <div className="pricing-result">
          <span className="pricing-result-label">Profit Amount</span>
          <strong>{calc.profit === null ? 'â€”' : formatCurrency(calc.profit)}</strong>
        </div>
        <div className="pricing-result">
          <span className="pricing-result-label">Profit Margin %</span>
          <strong className={invalidMargin ? 'text-danger' : calc.marginValid ? 'text-success' : ''}>
            {calc.margin === null ? 'â€”' : formatPercent(calc.margin)}
          </strong>
        </div>
        <div className="pricing-result">
          <span className="pricing-result-label">Pricing Validation Status</span>
          {calc.marginValid && (
            <span className="pricing-pill pricing-pill-valid"><CheckCircle2 size={13} /> VALID</span>
          )}
          {invalidMargin && (
            <span className="pricing-pill pricing-pill-danger"><AlertTriangle size={13} /> BELOW MINIMUM MARGIN</span>
          )}
          {incomplete && (
            <span className="pricing-pill pricing-pill-warn"><Info size={13} /> PRICING INCOMPLETE</span>
          )}
        </div>
      </div>

      <div className="pricing-indicators">
        {calc.marginValid && (
          <span className="pricing-indicator pricing-indicator-ok"><CheckCircle2 size={13} /> Gross margin is at or above {MIN_PROFIT_MARGIN_PERCENT}%</span>
        )}
        {invalidMargin && (
          <span className="pricing-indicator pricing-indicator-bad"><AlertTriangle size={13} /> Gross margin is below {MIN_PROFIT_MARGIN_PERCENT}% â€” saving is blocked</span>
        )}
        {calc.discountAvailable && (
          <span className="pricing-indicator pricing-indicator-ok"><CheckCircle2 size={13} /> Customer discount is available ({formatPercent(calc.discountPercent)})</span>
        )}
        {calc.sellingAboveStandard && (
          <span className="pricing-indicator pricing-indicator-warn"><AlertTriangle size={13} /> Selling amount exceeds the Standard Amount â€” no discount is shown</span>
        )}
        {incomplete && (
          <span className="pricing-indicator pricing-indicator-warn"><Info size={13} /> Enter the Net Amount to calculate profit and margin</span>
        )}
      </div>

      <div className="pricing-formulas">
        <div className="pricing-formulas-title">Formulas</div>
        <ul>
          <li>Selling Amount = Net Amount Ã— (1 + Markup % Ã· 100) &nbsp;Â·&nbsp; default markup {DEFAULT_MARKUP_PERCENT}% â†’ {formatCurrency((calc.net ?? 100) * 1.5)} on Net 100</li>
          <li>Profit Amount = Selling Amount âˆ’ Net Amount</li>
          <li>Profit Margin % = (Profit Amount Ã· Selling Amount) Ã— 100 &nbsp;Â·&nbsp; minimum {MIN_PROFIT_MARGIN_PERCENT}% required ({((MIN_PROFIT_MARGIN_PERCENT / (100 - MIN_PROFIT_MARGIN_PERCENT)) * 100).toFixed(2)}% markup)</li>
          <li>Discount Amount = Standard Amount âˆ’ Selling Amount &nbsp;Â·&nbsp; Discount % = (Discount Amount Ã· Standard Amount) Ã— 100</li>
          <li>A {DEFAULT_MARKUP_PERCENT}% markup produces a 33.33% gross profit margin. Markup and profit margin are different calculations.</li>
        </ul>
      </div>
    </div>
  );
}
