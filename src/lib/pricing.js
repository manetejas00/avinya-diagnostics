export const DEFAULT_MARKUP_PERCENT = 50;
export const MIN_PROFIT_MARGIN_PERCENT = 20;

const round2 = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

const toNumber = (value) => {
  if (value === '' || value === null || value === undefined) return null;
  const num = Number(value);
  return Number.isNaN(num) ? null : num;
};

/**
 * Client-side mirror of backend PricingService::compute().
 * Used for the live admin calculator; the backend remains the source of truth.
 */
export function computePricing({ net_amount, standard_amount, markup_percent, selling_amount }) {
  const net = toNumber(net_amount);
  const standard = toNumber(standard_amount);
  let markup = toNumber(markup_percent);
  if (markup === null) markup = DEFAULT_MARKUP_PERCENT;
  const sellingInput = toNumber(selling_amount);

  let selling = 0;
  let profit = null;
  let margin = null;
  let status = 'incomplete';

  if (net !== null && net > 0) {
    const fromMarkup = round2(net * (1 + markup / 100));
    if (sellingInput !== null && Math.abs(sellingInput - fromMarkup) >= 0.01) {
      selling = sellingInput;
      markup = round2((selling / net - 1) * 100);
    } else {
      selling = fromMarkup;
    }
    profit = round2(selling - net);
    margin = selling > 0 ? round2((profit / selling) * 100) : 0;
    status = margin >= MIN_PROFIT_MARGIN_PERCENT ? 'valid' : 'below_minimum_margin';
  } else {
    selling = sellingInput ?? 0;
  }

  let discountAmount = null;
  let discountPercent = null;
  if (standard !== null && standard > 0) {
    discountAmount = round2(Math.max(0, standard - selling));
    discountPercent = round2((discountAmount / standard) * 100);
  }

  return {
    net,
    standard,
    markup,
    selling: round2(selling),
    profit,
    margin,
    status,
    discountAmount,
    discountPercent,
    discountAvailable: discountAmount !== null && discountAmount > 0,
    sellingAboveStandard: standard !== null && standard > 0 && selling > standard,
    marginValid: status === 'valid',
  };
}

export function sellingFromMarkup(netValue, markupValue) {
  const net = toNumber(netValue);
  const markup = toNumber(markupValue);
  if (net === null || net <= 0 || markup === null) return '';
  return String(round2(net * (1 + markup / 100)));
}

export function markupFromSelling(netValue, sellingValue) {
  const net = toNumber(netValue);
  const selling = toNumber(sellingValue);
  if (net === null || net <= 0 || selling === null) return '';
  return String(round2((selling / net - 1) * 100));
}
