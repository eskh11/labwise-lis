export type ReportPaperSize = 'A4' | 'A5' | 'B5';

export function enforceA4ReportPrintCss(paperSize: ReportPaperSize = 'A4'): void {
  if (typeof document === 'undefined') return;

  // Remove any lingering thermal barcode print CSS left over from SPA navigation
  document.getElementById('barcode-custom-dimensions-style')?.remove();
  document.body.classList.remove('print-thermal-roll', 'print-a4-sheet');

  let styleTag = document.getElementById('report-a4-print-style') as HTMLStyleElement | null;
  if (!styleTag) {
    styleTag = document.createElement('style');
    styleTag.id = 'report-a4-print-style';
    document.head.appendChild(styleTag);
  }

  const pageSizeCss = paperSize === 'A5' ? 'A5 portrait' : paperSize === 'B5' ? 'B5 portrait' : 'A4 portrait';
  const pageMargin = paperSize === 'A5' ? '8mm 8mm' : '12mm 14mm';

  styleTag.textContent = `
    @media print {
      @page {
        size: ${pageSizeCss};
        margin: ${pageMargin};
      }
      * {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      html, body, main, .light-mode-canvas {
        width: 100% !important;
        max-width: 100% !important;
        min-width: 0 !important;
        height: auto !important;
        min-height: 0 !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        background-image: none !important;
        overflow: visible !important;
        display: block !important;
        box-sizing: border-box !important;
      }
      .max-w-4xl {
        width: 100% !important;
        max-width: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
      }
      .print-page,
      .print-report-item {
        width: 100% !important;
        max-width: 100% !important;
        margin: 0 !important;
        padding: 0 2mm !important;
        background: #ffffff !important;
        border: none !important;
        box-shadow: none !important;
        box-sizing: border-box !important;
      }
      .report-pdf-masthead,
      .report-pdf-demographics,
      .report-pdf-demographics *,
      [data-pdf-header="true"],
      [data-pdf-footer="true"] {
        background-color: #ffffff !important;
        background-image: none !important;
        box-shadow: none !important;
      }
      .print-page:last-of-type,
      .print-report-item:last-child {
        page-break-after: auto !important;
        break-after: auto !important;
      }
      .report-print-wrapper {
        width: 100% !important;
        max-width: 100% !important;
        table-layout: fixed !important;
        border-collapse: collapse !important;
        display: table !important;
      }
      .report-print-wrapper > thead > tr > td,
      .report-print-wrapper > tfoot > tr > td,
      .report-print-wrapper > tbody > tr > td,
      .report-print-wrapper td,
      .report-print-wrapper th {
        max-width: 100% !important;
        overflow-wrap: anywhere !important;
        word-wrap: break-word !important;
      }
      .report-repeating-header {
        display: table-header-group !important;
      }
      .report-repeating-header > tr > td {
        padding-top: 3mm !important;
      }
      .report-repeating-footer {
        display: table-footer-group !important;
      }
      .report-repeating-footer > tr > td {
        padding-bottom: 3mm !important;
      }
      .report-inner-thead {
        display: table-header-group !important;
      }
      .report-row-keep,
      .report-footer-keep,
      .report-culture-card [data-pdf-atom] {
        break-inside: avoid !important;
        page-break-inside: avoid !important;
      }
      .report-section-banner {
        break-after: avoid !important;
        page-break-after: avoid !important;
      }
    }
  `;
}

export function cleanupA4ReportPrintCss(): void {
  if (typeof document === 'undefined') return;
  document.getElementById('report-a4-print-style')?.remove();
}

export function triggerA4Print(paperSize: ReportPaperSize = 'A4'): void {
  if (typeof window === 'undefined') return;
  enforceA4ReportPrintCss(paperSize);
  window.print();
}
