/**
 * Pure TypeScript Code 128 (Auto Subset B + Subset C) SVG Generator
 * Generates crisp, analyzer-grade Code-128 vector barcodes for thermal label printers and A4 labels.
 */

// Code 128 pattern table (patterns of bars and spaces for values 0-106)
const CODE128_PATTERNS = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112' // 106 is STOP pattern
];

const CODE_C = 99;
const CODE_B = 100;
const START_B = 104;
const START_C = 105;
const STOP = 106;

export interface Code128SvgOptions {
  /** Stretch bars vertically to fill container height while preserving horizontal bar/space ratios */
  fillContainer?: boolean;
  /** Quiet zone width on each side in narrow-bar modules (minimum 10 per ISO 15417 / analyzer specs) */
  quietZoneModules?: number;
}

/**
 * Compresses standard LabWise order barcodes (`OBR-YYMMDD-NNN`) into a 10-digit
 * pure numeric Code 128 Subset C payload (`YYMMDDNNNN`), halving module count (~110 modules)
 * so narrow bars exceed analyzer optical minimums (>= 0.19 mm) on 40x25mm thermal labels.
 */
export function buildCompactSpecimenBarcode(orderNumber: string, fallbackBarcodeValue: string): string {
  const match = String(orderNumber || '').trim().match(/^OBR-(\d{6})-(\d{1,4})$/i);
  if (!match) return fallbackBarcodeValue;
  const [, yymmdd, seq] = match;
  return `${yymmdd}${seq.padStart(4, '0')}`;
}

/**
 * Expands a compact 9- or 10-digit specimen barcode (`YYMMDDNNN` / `YYMMDDNNNN`)
 * back into candidate `OBR-YYMMDD-NNN` order numbers for analyzers and scanners.
 */
export function expandCompactSpecimenBarcode(code: string): string[] {
  const match = String(code || '')
    .trim()
    .match(/^(\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01]))(\d{3,4})$/);
  if (!match) return [];
  const [, yymmdd, seqDigits] = match;
  const seqNum = parseInt(seqDigits, 10);
  if (!Number.isFinite(seqNum) || seqNum <= 0) return [];
  return Array.from(
    new Set([`OBR-${yymmdd}-${String(seqNum).padStart(3, '0')}`, `OBR-${yymmdd}-${seqDigits}`])
  );
}

/**
 * Encodes a permanent Lab ID follow-up barcode (`5` prefix, 10-digit pure Code-128C)
 * matching RealLab's red Lab ID follow-up card (`5000001001` for `P-1001`).
 */
export function buildPatientFollowUpBarcode(patientCode: string): string {
  const trimmed = String(patientCode || '').trim();
  const standardMatch = trimmed.match(/^P-(\d{1,9})$/i);
  if (standardMatch) {
    return `5${standardMatch[1].padStart(9, '0')}`;
  }
  if (/^\d{1,9}$/.test(trimmed)) {
    return `5${trimmed.padStart(9, '0')}`;
  }
  return trimmed;
}

/**
 * Expands a scanned/typed Lab ID follow-up barcode (`5000001001`) back into candidate
 * `patientCode` values (`P-1001`, `1001`, etc.) for instant patient lookup.
 */
export function expandPatientFollowUpBarcode(code: string): string[] {
  const trimmed = String(code || '').trim();
  const match = trimmed.match(/^5(\d{9})$/);
  if (!match) return [];
  const rawDigits = match[1];
  const seqNum = parseInt(rawDigits, 10);
  if (!Number.isFinite(seqNum) || seqNum <= 0) return [];
  return Array.from(
    new Set([`P-${seqNum}`, `P-${rawDigits}`, String(seqNum), trimmed])
  );
}

/**
 * Encodes an orange File Barcode (`30` + YYMMDD + NNNN = 12-digit pure Code-128C)
 * for sticking on patient files/envelopes when delivering results by barcode.
 */
export function buildOrderFileBarcode(orderNumber: string, fallbackValue: string = ''): string {
  const match = String(orderNumber || '').trim().match(/^OBR-(\d{6})-(\d{1,4})$/i);
  if (!match) return fallbackValue || String(orderNumber || '').trim();
  const [, yymmdd, seq] = match;
  return `30${yymmdd}${seq.padStart(4, '0')}`;
}

/**
 * Expands a scanned File Barcode (`30YYMMDDNNNN`) back into candidate `OBR-YYMMDD-NNN` order numbers.
 */
export function expandOrderFileBarcode(code: string): string[] {
  const match = String(code || '')
    .trim()
    .match(/^30(\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01]))(\d{3,4})$/);
  if (!match) return [];
  const [, yymmdd, seqDigits] = match;
  const seqNum = parseInt(seqDigits, 10);
  if (!Number.isFinite(seqNum) || seqNum <= 0) return [];
  return Array.from(
    new Set([`OBR-${yymmdd}-${String(seqNum).padStart(3, '0')}`, `OBR-${yymmdd}-${seqDigits}`])
  );
}

function countConsecutiveDigits(text: string, start: number): number {
  let count = 0;
  for (let i = start; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    if (ch >= 48 && ch <= 57) {
      count += 1;
    } else {
      break;
    }
  }
  return count;
}

export function encodeCode128Values(text: string): number[] {
  const sanitized = Array.from(text)
    .filter((ch) => {
      const c = ch.charCodeAt(0) - 32;
      return c >= 0 && c <= 95;
    })
    .join('');

  if (!sanitized) return [];

  const initialDigits = countConsecutiveDigits(sanitized, 0);
  let mode: 'B' | 'C' =
    initialDigits >= 4 || (sanitized.length === 2 && initialDigits === 2) ? 'C' : 'B';

  const values: number[] = [mode === 'C' ? START_C : START_B];
  let i = 0;

  while (i < sanitized.length) {
    if (mode === 'C') {
      const digits = countConsecutiveDigits(sanitized, i);
      if (digits >= 2) {
        values.push(parseInt(sanitized.slice(i, i + 2), 10));
        i += 2;
      } else {
        values.push(CODE_B);
        mode = 'B';
      }
      continue;
    }

    const digits = countConsecutiveDigits(sanitized, i);
    const atEnd = i + digits === sanitized.length;
    if ((digits >= 6 || (digits >= 4 && atEnd)) && !(digits % 2 === 1 && atEnd && digits >= 5)) {
      values.push(CODE_C);
      mode = 'C';
      continue;
    }

    values.push(sanitized.charCodeAt(i) - 32);
    i += 1;
  }

  let checksum = values[0];
  for (let k = 1; k < values.length; k++) {
    checksum += values[k] * k;
  }

  values.push(checksum % 103);
  values.push(STOP);
  return values;
}

export interface Code128BarLayout {
  bars: Array<{ x: number; width: number }>;
  totalWidth: number;
}

export function getCode128BarLayout(
  text: string,
  barWidth: number = 1,
  quietZoneModules: number = 12
): Code128BarLayout | null {
  if (!text) return null;
  const values = encodeCode128Values(text);
  if (values.length === 0) return null;

  let patternString = '';
  for (const v of values) {
    patternString += CODE128_PATTERNS[v] || '';
  }

  const quietModules = Math.max(10, quietZoneModules);
  const quietZone = quietModules * barWidth;

  const bars: Array<{ x: number; width: number }> = [];
  let currentX = quietZone;

  for (let i = 0; i < patternString.length; i++) {
    const width = parseInt(patternString[i], 10) * barWidth;
    const isBar = i % 2 === 0;
    if (isBar) {
      bars.push({ x: currentX, width });
    }
    currentX += width;
  }

  return {
    bars,
    totalWidth: currentX + quietZone,
  };
}

export function generateCode128Svg(
  text: string,
  height: number = 60,
  barWidth: number = 1,
  options: Code128SvgOptions = {}
): string {
  const layout = getCode128BarLayout(text, barWidth, options.quietZoneModules ?? 12);
  if (!layout) return '';

  const { bars: rects, totalWidth } = layout;

  const svgRects = rects
    .map(
      (r) =>
        `<rect x="${r.x}" y="0" width="${r.width}" height="${height}" fill="#000000" shape-rendering="crispEdges" />`
    )
    .join('');

  const svgClass = options.fillContainer
    ? 'w-full h-full max-w-full block'
    : 'w-full h-auto max-w-full block';
  const preserveAspect = options.fillContainer ? 'none' : 'xMidYMid meet';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} ${height}" class="${svgClass}" preserveAspectRatio="${preserveAspect}" shape-rendering="crispEdges"><rect x="0" y="0" width="${totalWidth}" height="${height}" fill="#ffffff" />${svgRects}</svg>`;
}
