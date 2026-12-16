'use client';

import { buildSafeReportPdfFilename } from '@/lib/reportFilename';

export { buildSafeReportPdfFilename };

interface PdfAtomRange {
  top: number;
  bottom: number;
}

function collectSafePdfAtoms(bodyNode: HTMLElement): PdfAtomRange[] {
  const bodyRect = bodyNode.getBoundingClientRect();
  const atoms: PdfAtomRange[] = [];
  const sections = Array.from(bodyNode.children) as HTMLElement[];

  for (const section of sections) {
    const secRect = section.getBoundingClientRect();
    const catBlock = section.querySelector('.report-category-block') as HTMLElement | null;
    const cultureCard = section.querySelector('.report-culture-card') as HTMLElement | null;

    if (catBlock) {
      const rows = Array.from(catBlock.querySelectorAll('tbody > tr')) as HTMLElement[];
      if (rows.length > 0) {
        rows.forEach((row, idx) => {
          const rowRect = row.getBoundingClientRect();
          const top =
            idx === 0 ? secRect.top - bodyRect.top : rowRect.top - bodyRect.top;
          const bottom =
            idx === rows.length - 1
              ? Math.max(rowRect.bottom, secRect.bottom) - bodyRect.top
              : rowRect.bottom - bodyRect.top;
          if (bottom > top) {
            atoms.push({ top, bottom });
          }
        });
        continue;
      }
    }

    if (cultureCard) {
      const subAtoms = Array.from(
        cultureCard.querySelectorAll('[data-pdf-atom="true"]')
      ) as HTMLElement[];
      if (subAtoms.length > 0) {
        subAtoms.forEach((sub, idx) => {
          const subRect = sub.getBoundingClientRect();
          const top =
            idx === 0 ? secRect.top - bodyRect.top : subRect.top - bodyRect.top;
          const bottom =
            idx === subAtoms.length - 1
              ? Math.max(subRect.bottom, secRect.bottom) - bodyRect.top
              : subRect.bottom - bodyRect.top;
          if (bottom > top) {
            atoms.push({ top, bottom });
          }
        });
        continue;
      }
    }

    const top = secRect.top - bodyRect.top;
    const bottom = secRect.bottom - bodyRect.top;
    if (bottom > top) {
      atoms.push({ top, bottom });
    }
  }

  return atoms;
}

function paginateAtoms(
  atoms: PdfAtomRange[],
  totalBodyPx: number,
  maxSlicePx: number
): Array<{ startPx: number; endPx: number }> {
  if (atoms.length === 0 || totalBodyPx <= maxSlicePx) {
    return [{ startPx: 0, endPx: Math.max(1, totalBodyPx) }];
  }

  const slices: Array<{ startPx: number; endPx: number }> = [];
  let cursorY = 0;
  let atomIdx = 0;

  while (cursorY < totalBodyPx - 0.5) {
    const limitY = cursorY + maxSlicePx;
    let endY = cursorY;

    while (atomIdx < atoms.length && atoms[atomIdx].bottom <= limitY + 0.5) {
      endY = Math.max(endY, atoms[atomIdx].bottom);
      atomIdx += 1;
    }

    if (endY <= cursorY + 0.5) {
      if (atomIdx < atoms.length && atoms[atomIdx].top > cursorY + 4 && atoms[atomIdx].top < limitY) {
        endY = atoms[atomIdx].top;
      } else {
        endY = Math.min(totalBodyPx, limitY);
        while (atomIdx < atoms.length && atoms[atomIdx].bottom <= endY + 0.5) {
          atomIdx += 1;
        }
      }
    }

    slices.push({ startPx: cursorY, endPx: endY });
    cursorY = endY;
  }

  return slices;
}

export async function generateReportPdfBlob({
  orderNumber = 'Report',
  patientName = 'Patient',
}: {
  orderNumber?: string;
  patientName?: string;
}): Promise<{ blob: Blob; filename: string; pageCount: number } | null> {
  const elements = Array.from(document.querySelectorAll('.print-page')) as HTMLElement[];
  if (elements.length === 0) {
    return null;
  }

  const { jsPDF } = await import('jspdf');
  const html2canvas = (await import('html2canvas')).default;

  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const pageWidthMm = 210;
  const pageHeightMm = 297;
  const marginXMm = 14;
  const marginTopMm = 12;
  const marginBottomMm = 14;
  const contentWidthMm = pageWidthMm - marginXMm * 2;

  const renderedSheets: Array<{
    headerImgData: string | null;
    headerHeightMm: number;
    headerBodyGapMm: number;
    bodyCanvas: HTMLCanvasElement;
    canvasScaleY: number;
    pageSlices: Array<{ startPx: number; endPx: number }>;
  }> = [];

  for (const element of elements) {
    let offscreenStage: HTMLDivElement | null = null;
    try {
      const sourceHeader = element.querySelector('[data-pdf-header="true"]') as HTMLElement | null;
      const sourceBody = element.querySelector('[data-pdf-body="true"]') as HTMLElement | null;

      offscreenStage = document.createElement('div');
      offscreenStage.className = 'labwise-pdf-offscreen';
      offscreenStage.style.position = 'fixed';
      offscreenStage.style.left = '-99999px';
      offscreenStage.style.top = '0';
      offscreenStage.style.width = '756px';
      offscreenStage.style.background = '#ffffff';
      offscreenStage.style.color = '#0f172a';
      offscreenStage.style.zIndex = '-1';
      offscreenStage.style.pointerEvents = 'none';

      const pdfStageStyle = document.createElement('style');
      pdfStageStyle.textContent = `
        .labwise-pdf-offscreen,
        .labwise-pdf-offscreen * {
          font-family: "Segoe UI", Tahoma, Arial, sans-serif !important;
        }
        .labwise-pdf-offscreen .font-mono {
          font-family: "Segoe UI", Arial, sans-serif !important;
          font-variant-numeric: tabular-nums !important;
        }
        .labwise-pdf-offscreen .report-pdf-badge {
          display: inline-block !important;
          line-height: 1.2 !important;
          padding: 2px 7px 4px 7px !important;
          vertical-align: middle !important;
        }
        .labwise-pdf-offscreen .report-pdf-result-pill {
          display: inline-block !important;
          line-height: 1.25 !important;
          padding: 2px 8px 4px 8px !important;
          vertical-align: middle !important;
        }
      `;
      offscreenStage.appendChild(pdfStageStyle);

      const headerWrap = document.createElement('div');
      headerWrap.style.width = '756px';
      headerWrap.style.background = '#ffffff';
      if (sourceHeader) {
        const clonedHeader = sourceHeader.cloneNode(true) as HTMLElement;
        const masthead = clonedHeader.querySelector('.report-pdf-masthead') as HTMLElement | null;
        if (masthead) {
          masthead.style.display = 'flex';
          masthead.style.flexDirection = 'row';
          masthead.style.justifyContent = 'space-between';
          masthead.style.alignItems = 'flex-start';
        }
        const meta = clonedHeader.querySelector('.report-pdf-masthead-meta') as HTMLElement | null;
        if (meta) {
          meta.style.textAlign = 'right';
          meta.style.flexShrink = '0';
        }
        const demo = clonedHeader.querySelector('.report-pdf-demographics') as HTMLElement | null;
        if (demo) {
          demo.style.display = 'grid';
          demo.style.gridTemplateColumns = 'repeat(2, minmax(0, 1fr))';
        }
        headerWrap.appendChild(clonedHeader);
      }

      const bodyWrap = document.createElement('div');
      bodyWrap.style.width = '756px';
      bodyWrap.style.background = '#ffffff';

      if (sourceBody) {
        const outerRows = Array.from(sourceBody.children) as HTMLElement[];
        for (const tr of outerRows) {
          const td = tr.querySelector(':scope > td') as HTMLElement | null;
          const sectionBlock = document.createElement('div');
          sectionBlock.className = 'bg-white';
          sectionBlock.style.paddingBottom = '16px';

          const sourceNode = td || tr;
          for (const child of Array.from(sourceNode.childNodes)) {
            sectionBlock.appendChild(child.cloneNode(true));
          }
          bodyWrap.appendChild(sectionBlock);
        }
      } else {
        bodyWrap.appendChild(element.cloneNode(true));
      }

      offscreenStage.appendChild(headerWrap);
      offscreenStage.appendChild(bodyWrap);
      document.body.appendChild(offscreenStage);

      const headerCanvas = sourceHeader
        ? await html2canvas(headerWrap, {
            scale: 2,
            useCORS: true,
            logging: false,
            backgroundColor: '#ffffff',
          })
        : null;

      const headerHeightMm = headerCanvas
        ? (headerCanvas.height * contentWidthMm) / headerCanvas.width
        : 0;
      const headerImgData = headerCanvas ? headerCanvas.toDataURL('image/png') : null;

      const bodyRect = bodyWrap.getBoundingClientRect();
      const mmPerPx = contentWidthMm / (bodyRect.width || 756);
      const headerBodyGapMm = headerCanvas ? 3 : 0;
      const availableBodyHeightMm =
        pageHeightMm - marginTopMm - marginBottomMm - headerHeightMm - headerBodyGapMm;
      const maxSlicePx = Math.max(120, Math.floor(availableBodyHeightMm / mmPerPx));

      const atoms = collectSafePdfAtoms(bodyWrap);
      const pageSlices = paginateAtoms(atoms, bodyRect.height, maxSlicePx);

      const bodyCanvas = await html2canvas(bodyWrap, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
      });
      const canvasScaleY = bodyCanvas.height / (bodyRect.height || 1);

      renderedSheets.push({
        headerImgData,
        headerHeightMm,
        headerBodyGapMm,
        bodyCanvas,
        canvasScaleY,
        pageSlices,
      });
    } finally {
      if (offscreenStage) {
        offscreenStage.remove();
      }
    }
  }

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const totalPages = renderedSheets.reduce((sum, s) => sum + s.pageSlices.length, 0);
  let globalPageIdx = 0;

  for (const sheet of renderedSheets) {
    const {
      headerImgData,
      headerHeightMm,
      headerBodyGapMm,
      bodyCanvas,
      canvasScaleY,
      pageSlices,
    } = sheet;

    for (const slice of pageSlices) {
      if (globalPageIdx > 0) {
        pdf.addPage();
      }

      if (headerImgData && headerHeightMm > 0) {
        pdf.addImage(
          headerImgData,
          'PNG',
          marginXMm,
          marginTopMm,
          contentWidthMm,
          headerHeightMm,
          undefined,
          'FAST'
        );
      }

      const srcY = Math.max(0, Math.floor(slice.startPx * canvasScaleY));
      const srcEndY = Math.min(bodyCanvas.height, Math.ceil(slice.endPx * canvasScaleY));
      const srcH = Math.max(1, srcEndY - srcY);

      const sliceCanvas = document.createElement('canvas');
      sliceCanvas.width = bodyCanvas.width;
      sliceCanvas.height = srcH;
      const ctx = sliceCanvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
        ctx.drawImage(
          bodyCanvas,
          0,
          srcY,
          bodyCanvas.width,
          srcH,
          0,
          0,
          bodyCanvas.width,
          srcH
        );
        const sliceImgData = sliceCanvas.toDataURL('image/png');
        const sliceHeightMm = (sliceCanvas.height * contentWidthMm) / sliceCanvas.width;
        pdf.addImage(
          sliceImgData,
          'PNG',
          marginXMm,
          marginTopMm + headerHeightMm + headerBodyGapMm,
          contentWidthMm,
          sliceHeightMm,
          undefined,
          'FAST'
        );
      }

      pdf.setFontSize(8);
      pdf.setTextColor(120, 130, 145);
      pdf.text(
        `Order: ${orderNumber}   |   Page ${globalPageIdx + 1} of ${totalPages}`,
        pageWidthMm / 2,
        pageHeightMm - 5,
        { align: 'center' }
      );
      globalPageIdx += 1;
    }
  }

  const filename = buildSafeReportPdfFilename(orderNumber, patientName);
  const blob = pdf.output('blob');
  return { blob, filename, pageCount: totalPages };
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
