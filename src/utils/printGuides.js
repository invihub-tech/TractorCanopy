function triggerHtmlDownloadOrPrint(filename, title, bodyHtml) {
  const fullHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <style>
    body { font-family: Arial, Helvetica, sans-serif; color: #122014; margin: 32px; line-height: 1.55; }
    h1 { color: #29512F; margin: 0 0 6px; font-size: 24px; }
    h2 { color: #29512F; font-size: 16px; border-bottom: 2px solid #29512F; padding-bottom: 4px; margin-top: 22px; }
    .meta { color: #555; font-size: 13px; margin-bottom: 18px; }
    .box { border: 1px solid #C8D6CA; background: #F7FAF7; padding: 14px 16px; border-radius: 6px; margin: 12px 0; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px; }
    th, td { border: 1px solid #DADADA; padding: 8px 10px; text-align: left; }
    th { background: #F0F4F0; font-weight: 700; }
    ul { margin: 8px 0 0 18px; }
    .footer { margin-top: 28px; padding-top: 12px; border-top: 1px solid #DADADA; font-size: 12px; color: #666; }
    @media print { .no-print { display: none; } body { margin: 16px; } }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom:14px;">
    <button onclick="window.print()" style="background:#005829;color:#fff;border:none;padding:8px 14px;border-radius:4px;cursor:pointer;font-weight:700;">Print / Save as PDF</button>
  </div>
  ${bodyHtml}
  <div class="footer">Tractorcanopz · 8530 Colonial Place, Duluth, GA 30097 · (470) 839-5919 · info@tractorcanopz.com</div>
</body>
</html>`;

  const win = typeof window !== 'undefined' ? window.open('', '_blank', 'width=860,height=900') : null;
  if (win) {
    win.document.open();
    win.document.write(fullHtml);
    win.document.close();
    return;
  }

  const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function openPrintableRopsWorksheet() {
  triggerHtmlDownloadOrPrint(
    'tractorcanopz-rops-measurement-worksheet.html',
    'Tractorcanopz ROPS Measurement Worksheet',
    `
    <h1>Tractorcanopz ROPS Fitment &amp; Measurement Worksheet</h1>
    <p class="meta">Complete these measurements before ordering to confirm 100% bolt-on ROPS compatibility.</p>
    <div class="box">
      <strong>Step 1 — Equipment Information</strong>
      <table>
        <tr><th>Tractor / Mower Brand</th><td>______________________________</td></tr>
        <tr><th>Model &amp; Series</th><td>______________________________</td></tr>
        <tr><th>Model Year &amp; Serial #</th><td>______________________________</td></tr>
      </table>
    </div>
    <div class="box">
      <strong>Step 2 — ROPS Bar Profile &amp; Dimensions</strong>
      <table>
        <tr><th>ROPS Bar Shape</th><td>[ ] 2x2 Square &nbsp;&nbsp; [ ] 2x3 Rectangular &nbsp;&nbsp; [ ] 3x2 Rectangular &nbsp;&nbsp; [ ] Round / Other</td></tr>
        <tr><th>ROPS Upright Angle</th><td>[ ] Vertical (90&deg;) &nbsp;&nbsp; [ ] Leaning Forward / Back (Specify &deg;): ________</td></tr>
        <tr><th>Outer-to-Outer ROPS Width (A)</th><td>________ inches</td></tr>
        <tr><th>Top Bar Depth &times; Thickness (B &times; C)</th><td>________ in &times; ________ in</td></tr>
        <tr><th>Overhead Clearance Needed</th><td>________ inches above operator seat</td></tr>
      </table>
    </div>
    <h2>Installation Readiness Checklist</h2>
    <ul>
      <li>All Tractorcanopz kits bolt cleanly around your ROPS frame — <strong>zero drilling or welding required</strong>.</li>
      <li>Typical install time: 20–30 minutes using a standard socket/wrench set.</li>
      <li>Send a photo + this worksheet to <strong>info@tractorcanopz.com</strong> or via <strong>Find My Canopy</strong> for 1-business-day confirmation.</li>
    </ul>`
  );
}

export function openPrintableSpecSheet(product, matchedRows = []) {
  if (!product) return;
  const partNumber = product.sku || String(product.id || '').toUpperCase();
  const specsHtml = (product.specs || []).map((s) => `<li>${s}</li>`).join('');
  const fitRowsHtml = matchedRows
    .slice(0, 12)
    .map(
      (r) =>
        `<tr><td>${r.brand}</td><td>${r.series}</td><td>${r.model}</td><td>${r.year_start}–${r.year_end}</td><td>${r.rops_profile}</td></tr>`
    )
    .join('');

  triggerHtmlDownloadOrPrint(
    `${String(product.slug || product.id || 'spec-sheet')}.html`,
    `${product.name} Spec Sheet`,
    `
    <h1>${product.name}</h1>
    <p class="meta"><strong>Brand:</strong> ${product.brand} &nbsp;|&nbsp; <strong>Category:</strong> ${product.category} &nbsp;|&nbsp; <strong>Part #:</strong> ${partNumber}</p>
    <div class="box">${product.descriptionTab || product.shortDesc || ''}</div>
    <h2>Technical Specifications</h2>
    <table>
      <tr><th>Part Number / SKU</th><td>${partNumber}</td></tr>
      <tr><th>Status / Lead Time</th><td>${product.stockStatus || 'In Stock'} (Dispatches in ${product.leadTimeDays || 3}–${Number(product.leadTimeDays || 3) + 2} business days)</td></tr>
      ${product.weight ? `<tr><th>Weight</th><td>${product.weight}</td></tr>` : ''}
      ${product.dimensions ? `<tr><th>Dimensions</th><td>${product.dimensions}</td></tr>` : ''}
      ${product.salePrice !== null ? `<tr><th>MSRP / Price</th><td>$${Number(product.salePrice).toFixed(2)}</td></tr>` : ''}
    </table>
    ${specsHtml ? `<h2>Key Highlights</h2><ul>${specsHtml}</ul>` : ''}
    ${
      fitRowsHtml
        ? `<h2>Compatible Tractor Models Sample</h2><table><thead><tr><th>Brand</th><th>Series</th><th>Model</th><th>Years</th><th>ROPS Profile</th></tr></thead><tbody>${fitRowsHtml}</tbody></table>`
        : ''
    }`
  );
}
