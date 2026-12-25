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
  .brand-head { display:flex; justify-content:space-between; gap:16px; border-bottom: 2px solid #063b45; padding-bottom: 14px; margin-bottom: 18px; }
  .brand-name { font-size: 20px; font-weight: 800; color: #063b45; letter-spacing: -0.01em; }
  .brand-slogan { font-size: 11px; color: #5a7078; }
  .doc-title { font-size: 16px; font-weight: 800; text-align: right; }
  .doc-meta { font-size: 11px; color: #5a7078; text-align: right; margin-top: 4px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 16px; }
  .box { border: 1px solid #d9e6e9; border-radius: 8px; padding: 10px 12px; }
  .box h4 { margin: 0 0 6px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #5a7078; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
  th, td { text-align: left; padding: 7px 9px; border-bottom: 1px solid #e8f1f3; font-size: 12px; }
  th { background: #f2fbfc; font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; color: #42606a; }
  td.right, th.right { text-align: right; }
  .total-row td { font-weight: 800; font-size: 14px; border-top: 2px solid #063b45; }
  .note { font-size: 11px; color: #5a7078; margin-top: 18px; border-top: 1px dashed #d9e6e9; padding-top: 10px; }
  .status { display: inline-block; padding: 2px 8px; border-radius: 999px; background: #effafb; border: 1px solid #d9f1f5; font-weight: 700; font-size: 11px; color: #084e5b; }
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
