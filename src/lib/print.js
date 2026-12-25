/**
 * Opens a print window containing only the provided HTML.
 * Used for appointment receipts and invoices.
 */
export function openPrintWindow(title, bodyHtml) {
  const printWindow = window.open('', '_blank', 'width=860,height=920');
  if (!printWindow) {
    return false;
  }
  printWindow.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(title)}</title>
<style>
  body { font-family: 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif; color: #10242b; padding: 32px; font-size: 13px; line-height: 1.5; }
  .brand-head { display:flex; justify-content:space-between; gap:16px; border-bottom: 3px solid #0b1c3f; padding-bottom: 14px; margin-bottom: 18px; }
  .brand-lock { display:flex; align-items:center; gap:12px; }
  .brand-logo { height: 64px; width: 64px; object-fit: contain; }
  .brand-name { font-size: 20px; font-weight: 800; color: #0b1c3f; letter-spacing: -0.01em; }
  .brand-slogan { font-size: 11px; color: #5c6678; }
  .doc-title { font-size: 16px; font-weight: 800; text-align: right; color: #f26b0f; }
  .doc-meta { font-size: 11px; color: #5c6678; text-align: right; margin-top: 4px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 16px; }
  .box { border: 1px solid #e8dfd5; border-radius: 8px; padding: 10px 12px; }
  .box h4 { margin: 0 0 6px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #5c6678; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
  th, td { text-align: left; padding: 7px 9px; border-bottom: 1px solid #f1eae2; font-size: 12px; }
  th { background: #fcf7f2; font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; color: #5b6274; }
  td.right, th.right { text-align: right; }
  .total-row td { font-weight: 800; font-size: 14px; border-top: 2px solid #f26b0f; }
  .note { font-size: 11px; color: #5c6678; margin-top: 18px; border-top: 1px dashed #e8dfd5; padding-top: 10px; }
  .status { display: inline-block; padding: 2px 8px; border-radius: 999px; background: #fff4ea; border: 1px solid #ffd9b8; font-weight: 700; font-size: 11px; color: #d75900; }
</style>
</head>
<body>${bodyHtml}</body>
</html>`);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => {
    printWindow.print();
  }, 350);
  return true;
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
