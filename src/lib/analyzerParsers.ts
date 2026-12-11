export type AnalyzerProtocol =
  | 'auto'
  | 'hl7'
  | 'astm'
  | 'erma_pce210'
  | 'sysmex_standard'
  | 'boule_xml'
  | 'vidas_xml'
  | 'text';

export type SampleIdFieldMode = 'AUTO' | 'OBR-3' | 'OBR-2' | 'PID-3' | 'PID-2' | 'SPM-2' | 'SAC-3';

export interface ParseAnalyzerOptions {
  sampleIdField?: SampleIdFieldMode | string;
}

export interface ParsedObservation {
  code: string;
  value: string;
  numericValue: number | null;
  unit?: string;
  rawFlag?: string;
}

export interface ParsedAnalyzerPacket {
  protocolDetected: Exclude<AnalyzerProtocol, 'auto'>;
  sampleId: string;
  alternateSampleIds?: string[];
  analyzerHint?: string;
  messageControlId?: string;
  observations: ParsedObservation[];
  ackPayload?: string;
  holdReason?: string;
  rawPreview: string;
}

const CTRL_VT = '\x0b';
const CTRL_FS = '\x1c';
const CTRL_STX = '\x02';
const CTRL_ETX = '\x03';
const CTRL_EOT = '\x04';
const CTRL_ENQ = '\x05';
const CTRL_ACK = '\x06';
const CTRL_ETB = '\x17';

export function buildHl7Ack(controlId = '1', sendingApp = 'LabWise', receivingApp = 'Analyzer'): string {
  const now = new Date();
  const ts =
    now.getFullYear().toString() +
    String(now.getMonth() + 1).padStart(2, '0') +
    String(now.getDate()).padStart(2, '0') +
    String(now.getHours()).padStart(2, '0') +
    String(now.getMinutes()).padStart(2, '0') +
    String(now.getSeconds()).padStart(2, '0');

  const body =
    `MSH|^~\\&|${sendingApp}|LIS|${receivingApp}|ANALYZER|${ts}||ACK^R01|ACK${ts}|P|2.3.1\r` +
    `MSA|AA|${controlId || '1'}\r`;
  return `${CTRL_VT}${body}${CTRL_FS}\r`;
}

export function cleanSampleIdentifier(raw: string | undefined | null): string {
  if (!raw) return '';
  const stripped = raw.replace(/[\x00-\x1f\x7f]/g, '').trim();
  if (!stripped || stripped === '""' || stripped === "''") return '';

  // Support IHE/HL7 EIP format in SPM-2 like '""&&OBR-261202-001-E' or 'OBR-261202-001-E^LIS&1'
  const parts = stripped
    .split(/[\^&]+/)
    .map((p) => p.replace(/^["']+|["']+$/g, '').trim())
    .filter((p) => p.length > 0 && p !== 'LN' && p !== 'LIS' && p !== '99UNK');

  if (parts.length === 0) return '';
  const obrPart = parts.find((p) => /^OBR-/i.test(p));
  return obrPart || parts[0];
}

function normalizeNumeric(val: string): number | null {
  const cleaned = val.trim().replace(/[<>=*]/g, '');
  if (!cleaned || /^[-*?.]+$/.test(cleaned)) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function normalizeErmaNumberField(rawSlice: string): { value: string; numericValue: number | null } | null {
  const trimmed = rawSlice.trim();
  if (!trimmed || /^[-*?.\s]+$/.test(trimmed)) return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num)) return null;
  // Format cleanly (strip leading zeroes like "007.4" -> "7.4", "0245" -> "245", preserving significant decimals)
  const formatted = Number.isInteger(num)
    ? String(num)
    : trimmed.includes('.')
    ? String(parseFloat(trimmed))
    : String(num);
  return { value: formatted, numericValue: num };
}

function parseHl7Packet(raw: string, options?: ParseAnalyzerOptions): ParsedAnalyzerPacket {
  const stripped = raw.replace(/^\x0b+/, '').replace(/\x1c\r?$/, '').trim();
  const lines = stripped
    .split(/\r\n|\r|\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let sampleId = '';
  let analyzerHint = '';
  let messageControlId = '1';
  let pid2Val = '';
  let pid3Val = '';
  let obr2Val = '';
  let obr3Val = '';
  let spm2Val = '';
  let sac3Val = '';
  const observations: ParsedObservation[] = [];

  for (const line of lines) {
    const fields = line.split('|');
    const seg = fields[0];

    if (seg === 'MSH') {
      analyzerHint = [fields[2], fields[3]].filter(Boolean).join(' ').trim();
      messageControlId = fields[9]?.trim() || '1';
    } else if (seg === 'PID') {
      const pid2 = cleanSampleIdentifier(fields[2]);
      const pid3 = cleanSampleIdentifier(fields[3]);
      if (pid2 && !pid2Val) pid2Val = pid2;
      if (pid3 && !pid3Val) pid3Val = pid3;
    } else if (seg === 'OBR') {
      // OBR-3 (Filler Order Number / Barcode) preferred in AUTO mode, OBR-2 (Placer) configurable
      const obr3 = cleanSampleIdentifier(fields[3]);
      const obr2 = cleanSampleIdentifier(fields[2]);
      if (obr3 && !obr3Val) obr3Val = obr3;
      if (obr2 && !obr2Val) obr2Val = obr2;
    } else if (seg === 'SPM') {
      const spm2 = cleanSampleIdentifier(fields[2]);
      if (spm2 && !spm2Val) spm2Val = spm2;
    } else if (seg === 'SAC') {
      // SAC-3 carries Container / Tube Barcode ID in IHE LAB-29 (e.g., Nihon Kohden MEK-9100)
      const sac3 = cleanSampleIdentifier(fields[3]);
      if (
        sac3 &&
        !/^0+$/.test(sac3) &&
        (sac3.length >= 3 || /[A-Za-z_-]/.test(sac3)) &&
        !sac3Val
      ) {
        sac3Val = sac3;
      }
    } else if (seg === 'OBX') {
      let valType = (fields[2] || '').trim().toUpperCase();
      let rawIdField = (fields[3] || '').trim();
      const rawVal = (fields[5] || '').trim();
      const unit = (fields[6] || '').trim() || undefined;
      const rawFlag = (fields[8] || '').trim() || undefined;

      // Support Goldsite / non-standard OBX layout where OBX-2 holds item code and OBX-3 holds "NM"/"ST"
      if (['NM', 'ST', 'CE', 'CWE', 'TX'].includes(rawIdField.toUpperCase()) && valType && !['ED', 'NA'].includes(valType)) {
        rawIdField = (fields[2] || '').trim();
        valType = (fields[3] || '').trim().toUpperCase();
      }

      // Skip histogram binary / base64 / large vector segments cleanly
      if (
        valType === 'ED' ||
        valType === 'NA' ||
        rawVal.length > 80 ||
        /HIST|CURVE|PLOT|WAVE/i.test(rawIdField)
      ) {
        continue;
      }

      const comps = rawIdField
        .split('^')
        .map((c) => c.trim().replace(/:+$/, ''))
        .filter(Boolean);
      let code = comps[0] || '';
      if (comps.length >= 2 && /^\d+(-\d+)?$/.test(code) && /[A-Za-z]/.test(comps[1])) {
        // e.g. "6690-2^WBC^LN" or "6690-2^LEUKOCYTES^LN"
        code = comps[1];
      } else if (!code && comps.length >= 2) {
        code = comps[1];
      }
      if (!code && fields[4]) {
        code = (fields[4] || '').trim();
      }
      if (!code || !rawVal) continue;

      observations.push({
        code,
        value: rawVal,
        numericValue: normalizeNumeric(rawVal),
        unit,
        rawFlag,
      });
    }
  }

  const fieldLookup: Record<string, string> = {
    'OBR-3': obr3Val,
    'OBR-2': obr2Val,
    'SPM-2': spm2Val,
    'PID-3': pid3Val,
    'SAC-3': sac3Val,
    'PID-2': pid2Val,
  };
  const preferredField = String(options?.sampleIdField || 'AUTO').toUpperCase();
  const explicitVal = preferredField !== 'AUTO' ? fieldLookup[preferredField] : '';

  const defaultCandidates = [obr3Val, obr2Val, spm2Val, pid3Val, sac3Val, pid2Val].filter(Boolean);
  const prioritized = explicitVal
    ? [explicitVal, ...defaultCandidates.filter((c) => c !== explicitVal)]
    : [
        ...defaultCandidates.filter((c) => /^OBR-/i.test(c)),
        ...defaultCandidates.filter((c) => !/^OBR-/i.test(c)),
      ];
  const uniqueCandidates = Array.from(new Set(prioritized));
  sampleId = uniqueCandidates[0] || '';
  const alternateSampleIds = uniqueCandidates.slice(1);

  return {
    protocolDetected: 'hl7',
    sampleId,
    alternateSampleIds: alternateSampleIds.length > 0 ? alternateSampleIds : undefined,
    analyzerHint: analyzerHint || undefined,
    messageControlId,
    observations,
    ackPayload: buildHl7Ack(messageControlId, 'LabWise', analyzerHint || 'ERMA_PCE210N'),
    rawPreview: stripped.slice(0, 4000),
  };
}

function stripAstmFraming(raw: string): string[] {
  const withoutCtrl = raw
    .replace(/\x05/g, '')
    .replace(/\x04/g, '')
    .replace(/\x17[0-9A-Fa-f]{2}\r?\n?\x02[0-7]?/g, '')
    .replace(/\x02[0-7]?/g, '')
    .replace(/\x17[0-9A-Fa-f]{2}\r?\n?/g, '')
    .replace(/\x03[0-9A-Fa-f]{2}\r?\n?/g, '\n');

  return withoutCtrl
    .split(/\r\n|\r|\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}

/**
 * Extracts Sample ID from ASTM O| record, handling Sysmex XN-L format like "1^1^12345^M" or "^^12345^M".
 */
function extractAstmSampleId(field2: string | undefined, field3: string | undefined): string {
  const f2 = cleanSampleIdentifier(field2);
  if (f2) return f2;

  const raw3 = (field3 || '').replace(/[\x00-\x1f\x7f]/g, '').trim();
  if (!raw3) return '';

  if (raw3.includes('^')) {
    const rawParts = raw3.split('^').map((p) => p.replace(/^["']+|["']+$/g, '').trim());
    const obrPart = rawParts.find((p) => /^OBR-/i.test(p));
    if (obrPart) return obrPart;

    // Sysmex XN-L Instrument Specimen ID: RackNo^Position^SampleID^Attribute
    if (rawParts.length >= 3 && rawParts[2] && rawParts[2] !== 'LN' && rawParts[2] !== 'LIS') {
      return rawParts[2];
    }
  }

  return cleanSampleIdentifier(raw3);
}

/**
 * Extracts test code from ASTM R| Universal Test ID field (e.g. "^^^^WBC^1" or "^^^ALT").
 */
function extractAstmTestCode(rawField2: string | undefined): string {
  const raw = (rawField2 || '').trim();
  if (!raw) return '';

  const rawParts = raw.split('^').map((s) => s.trim().replace(/:+$/, ''));
  // Sysmex XN-L format: ^^^^TEST_CODE^DILUTION_OR_CHANNEL (index 4 is code, index 5 is "1")
  if (rawParts.length >= 5 && rawParts[4]) {
    return rawParts[4];
  }

  const nonEmpty = rawParts.filter(Boolean);
  if (nonEmpty.length === 0) return '';
  const last = nonEmpty[nonEmpty.length - 1];
  if (nonEmpty.length >= 2 && /^\d{1,2}$/.test(last) && /[A-Za-z]/.test(nonEmpty[nonEmpty.length - 2])) {
    return nonEmpty[nonEmpty.length - 2];
  }
  return last;
}

function parseAstmPacket(raw: string): ParsedAnalyzerPacket {
  const lines = stripAstmFraming(raw);
  let sampleId = '';
  let analyzerHint = '';
  const observations: ParsedObservation[] = [];

  for (const line of lines) {
    const fields = line.split('|');
    const rec = fields[0]?.replace(/^[0-7]/, '').trim();

    if (rec === 'H') {
      analyzerHint = cleanSampleIdentifier(fields[4]) || '';
    } else if (rec === 'P' && !sampleId) {
      const pid = cleanSampleIdentifier(fields[3]) || cleanSampleIdentifier(fields[2]);
      if (pid) sampleId = pid;
    } else if (rec === 'O') {
      // ASTM O|seq|SpecimenID|InstrumentSpecimenID|...
      sampleId = extractAstmSampleId(fields[2], fields[3]) || sampleId;
    } else if (rec === 'R') {
      // ASTM R|seq|^^^Code|Value|Unit|Ref|Flag|...
      const code = extractAstmTestCode(fields[2]);
      const rawVal = (fields[3] || '').trim().split('^')[0].trim();
      const unit = (fields[4] || '').trim() || undefined;
      const rawFlag = (fields[6] || '').trim() || undefined;

      if (
        !code ||
        !rawVal ||
        rawVal.length > 80 ||
        /HIST|SCAT|CURVE|PLOT|GRAPH|WAVE|Q-FLAG|_FLAG/i.test(code)
      ) {
        continue;
      }
      observations.push({
        code,
        value: rawVal,
        numericValue: normalizeNumeric(rawVal),
        unit,
        rawFlag,
      });
    }
  }

  return {
    protocolDetected: 'astm',
    sampleId,
    analyzerHint: analyzerHint || undefined,
    observations,
    ackPayload: CTRL_ACK,
    rawPreview: lines.join('\n').slice(0, 4000),
  };
}

/**
 * ERMA PCE-210 / PCE-210N Fixed-Width STX..ETX Serial/TCP Frame Spec:
 * STX (0x02)
 *   + Sample No (5 chars, e.g. "00122")
 *   + Timestamp (10 chars yymmddhhmm)
 *   + WBC (5) + LY (5) + MO (5) + GR (5) + LY% (5) + MO% (5) + GR% (5)
 *   + RBC (5) + Hgb (5) + HCT (5) + MCV (5) + MCH (5) + MCHC (5) + RDW (5)
 *   + PLT (4) + PCT (5) + MPV (5) + PDW (5)
 *   + optional 3x200x3 histogram digits
 * + ETX (0x03)
 */
function parseErmaFixedPacket(raw: string): ParsedAnalyzerPacket {
  const cleaned = raw.replace(/\x02/g, '').replace(/\x03/g, '').replace(/[\r\n]/g, '').trim();

  // Read fixed field slots in documented order
  const slots: Array<{ code: string; len: number; unit: string }> = [
    { code: 'WBC', len: 5, unit: '10^3/uL' },
    { code: 'LY', len: 5, unit: '10^3/uL' },
    { code: 'MO', len: 5, unit: '10^3/uL' },
    { code: 'GR', len: 5, unit: '10^3/uL' },
    { code: 'LY%', len: 5, unit: '%' },
    { code: 'MO%', len: 5, unit: '%' },
    { code: 'GR%', len: 5, unit: '%' },
    { code: 'RBC', len: 5, unit: '10^6/uL' },
    { code: 'HGB', len: 5, unit: 'g/dL' },
    { code: 'HCT', len: 5, unit: '%' },
    { code: 'MCV', len: 5, unit: 'fL' },
    { code: 'MCH', len: 5, unit: 'pg' },
    { code: 'MCHC', len: 5, unit: 'g/dL' },
    { code: 'RDW', len: 5, unit: '%' },
    { code: 'PLT', len: 4, unit: '10^3/uL' },
    { code: 'PCT', len: 5, unit: '%' },
    { code: 'MPV', len: 5, unit: 'fL' },
    { code: 'PDW', len: 5, unit: 'fL' },
  ];

  // Extract sample number & datetime
  const rawSample = cleaned.slice(0, 5).trim();
  const sampleId = /^\d+$/.test(rawSample) ? String(parseInt(rawSample, 10)) : rawSample;
  let cursor = 15; // 5 (Sample No) + 10 (yymmddhhmm)

  // Support optional separator spaces/tabs between header and values if present in firmware variants
  if (cleaned.slice(cursor, cursor + 1) === ' ' || cleaned.slice(cursor, cursor + 1) === ',') {
    cursor += 1;
  }

  const observations: ParsedObservation[] = [];
  for (const slot of slots) {
    if (cursor + slot.len > cleaned.length) break;
    const rawSlice = cleaned.slice(cursor, cursor + slot.len);
    cursor += slot.len;
    const parsed = normalizeErmaNumberField(rawSlice);
    if (parsed) {
      observations.push({
        code: slot.code,
        value: parsed.value,
        numericValue: parsed.numericValue,
        unit: slot.unit,
      });
    }
  }

  return {
    protocolDetected: 'erma_pce210',
    sampleId,
    analyzerHint: 'ERMA PCE-210N',
    observations,
    ackPayload: CTRL_ACK,
    rawPreview: cleaned.slice(0, 260) + (cleaned.length > 260 ? ' ... [Histogram omitted]' : ''),
  };
}

/**
 * Sysmex XN-L / XN-530 "XN-L series Sysmex Standard" Fixed-Width D1U + D2U Format.
 * Frame 1: <STX>D1U ... (Date/Time + 22-char Sample ID at offset 66..88) ...<ETX>
 * Frame 2: <STX>D2U ... (Fixed-width CBC + 5-Part Diff + Platelet indices from offset 54) ...<ETX>
 */
function parseSysmexStandardPacket(raw: string): ParsedAnalyzerPacket {
  const frames = raw
    .split(/[\x02\x03\r\n]+/)
    .map((f) => f.replace(/[\x00-\x1f\x7f]/g, ''))
    .filter(Boolean);

  const d1 = frames.find((f) => /^D1[A-Z]/i.test(f));
  const d2 = frames.find((f) => /^D2[A-Z]/i.test(f));

  let sampleId = '';
  const alternateSampleIds: string[] = [];
  let analyzerHint = 'Sysmex XN-530';

  const headerSource = d1 || d2 || '';
  if (headerSource.length >= 20) {
    const modelHint = headerSource.slice(3, 18).trim();
    if (modelHint) analyzerHint = modelHint;
  }

  const extractSysmexIdInfo = (rawValue: string) => {
    const trimmed = rawValue.trim();
    if (!trimmed) {
      return {
        raw: '',
        explicitIds: [] as string[],
        normalizedIds: [] as string[],
        isDefaultSequenceOne: false,
      };
    }

    const explicitIds: string[] = [];
    const orderMatch = trimmed.match(/OBR-\d{6}-\d+(?:-[A-Za-z0-9]+)?/i);
    if (orderMatch) {
      explicitIds.push(orderMatch[0].toUpperCase());
    }
    const patientMatch = trimmed.match(/(?:^|[\d\s])(P-\d{3,})(?=$|[^A-Za-z0-9])/i);
    if (patientMatch) {
      explicitIds.push(patientMatch[1].toUpperCase());
    }
    // Also detect 10-digit compact Code-128 specimen barcode (YYMMDDNNNN) if appended after default 000000000001
    const appendedCompactMatch = trimmed.match(
      /^0{6,}1(\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{4})$/
    );
    if (appendedCompactMatch) {
      explicitIds.push(appendedCompactMatch[1]);
    }

    const normalizedIds: string[] = [];
    let isDefaultSequenceOne = false;
    if (/^\d+$/.test(trimmed)) {
      const unpadded = trimmed.replace(/^0+/, '') || '0';
      if (unpadded === '1' && trimmed.length >= 6) {
        isDefaultSequenceOne = true;
      }
      normalizedIds.push(unpadded);
      if (trimmed !== unpadded) {
        normalizedIds.push(trimmed);
      }
    } else {
      const cleaned = cleanSampleIdentifier(trimmed);
      if (cleaned) {
        normalizedIds.push(cleaned);
        const upper = cleaned.toUpperCase();
        if (upper !== cleaned) normalizedIds.push(upper);
      }
      if (trimmed !== cleaned) {
        normalizedIds.push(trimmed);
      }
    }

    return {
      raw: trimmed,
      explicitIds: Array.from(new Set(explicitIds)),
      normalizedIds: Array.from(new Set(normalizedIds)),
      isDefaultSequenceOne,
    };
  };

  if (d1 && d1.length >= 68) {
    // D1U fixed-width layout: Patient ID at offsets 32..54 (22 chars), Sample No. at offsets 66..94 (28 chars)
    const patientInfo = extractSysmexIdInfo(d1.slice(32, 54));
    const sampleInfo = extractSysmexIdInfo(d1.slice(66, 94));

    const orderedCandidates: string[] = [];
    const addCandidates = (list: string[]) => {
      for (const item of list) {
        if (item && !orderedCandidates.includes(item)) {
          orderedCandidates.push(item);
        }
      }
    };

    if (sampleInfo.explicitIds.length > 0) {
      // Explicit OBR-/P- barcode in Sample No. (even if prepended by default 000000000001) always wins
      addCandidates(sampleInfo.explicitIds);
    } else if (patientInfo.explicitIds.length > 0) {
      // Explicit OBR-/P- barcode entered in Patient ID takes priority over untouched Sample No.
      addCandidates(patientInfo.explicitIds);
      if (!sampleInfo.isDefaultSequenceOne) {
        addCandidates(sampleInfo.normalizedIds);
      }
    } else if (sampleInfo.isDefaultSequenceOne && patientInfo.raw.length >= 3) {
      // If Sample No. was left at default 000000000001 and a specific >=3-char Patient ID was entered, try Patient ID first
      addCandidates(patientInfo.normalizedIds);
      addCandidates(sampleInfo.normalizedIds);
    } else {
      addCandidates(sampleInfo.normalizedIds);
      if (patientInfo.raw.length >= 3) {
        addCandidates(patientInfo.normalizedIds);
      }
    }

    if (orderedCandidates.length > 0) {
      sampleId = orderedCandidates[0];
      alternateSampleIds.push(...orderedCandidates.slice(1));
    }
  }

  const observations: ParsedObservation[] = [];
  if (d2 && d2.length >= 175) {
    const flagMap: Record<string, string> = {
      '0': 'N',
      '1': 'H',
      '2': 'L',
      '3': 'LL',
      '4': 'A',
    };

    const slots: Array<{ code: string; start: number; len: number; dec: number; unit: string }> = [
      { code: 'WBC', start: 54, len: 6, dec: 2, unit: '10^3/uL' },
      { code: 'RBC', start: 60, len: 5, dec: 2, unit: '10^6/uL' },
      { code: 'HGB', start: 65, len: 5, dec: 1, unit: 'g/dL' },
      { code: 'HCT', start: 70, len: 5, dec: 1, unit: '%' },
      { code: 'MCV', start: 75, len: 5, dec: 1, unit: 'fL' },
      { code: 'MCH', start: 80, len: 5, dec: 1, unit: 'pg' },
      { code: 'MCHC', start: 85, len: 5, dec: 1, unit: 'g/dL' },
      { code: 'PLT', start: 90, len: 5, dec: 0, unit: '10^3/uL' },
      { code: 'LYM%', start: 95, len: 5, dec: 1, unit: '%' },
      { code: 'MONO%', start: 100, len: 5, dec: 1, unit: '%' },
      { code: 'NEUT%', start: 105, len: 5, dec: 1, unit: '%' },
      { code: 'EO%', start: 110, len: 5, dec: 1, unit: '%' },
      { code: 'BASO%', start: 115, len: 5, dec: 1, unit: '%' },
      { code: 'LYM#', start: 120, len: 6, dec: 2, unit: '10^3/uL' },
      { code: 'MONO#', start: 126, len: 6, dec: 2, unit: '10^3/uL' },
      { code: 'NEUT#', start: 132, len: 6, dec: 2, unit: '10^3/uL' },
      { code: 'EO#', start: 138, len: 6, dec: 2, unit: '10^3/uL' },
      { code: 'BASO#', start: 144, len: 6, dec: 2, unit: '10^3/uL' },
      { code: 'RDW-CV', start: 150, len: 5, dec: 1, unit: '%' },
      { code: 'RDW-SD', start: 155, len: 5, dec: 1, unit: 'fL' },
      { code: 'PDW', start: 160, len: 5, dec: 1, unit: 'fL' },
      { code: 'MPV', start: 165, len: 5, dec: 1, unit: 'fL' },
      { code: 'P-LCR', start: 170, len: 5, dec: 1, unit: '%' },
      { code: 'RET%', start: 175, len: 5, dec: 2, unit: '%' },
      { code: 'PCT', start: 205, len: 5, dec: 2, unit: '%' },
    ];

    for (const slot of slots) {
      if (d2.length < slot.start + slot.len) continue;
      const chunk = d2.slice(slot.start, slot.start + slot.len);
      const valRaw = chunk.slice(0, slot.len - 1);
      const flagChar = chunk.slice(slot.len - 1);
      if (!/^\d+$/.test(valRaw)) continue;

      const num = Number(valRaw) / Math.pow(10, slot.dec);
      if (!Number.isFinite(num)) continue;

      observations.push({
        code: slot.code,
        value: slot.dec > 0 ? num.toFixed(slot.dec) : String(num),
        numericValue: num,
        unit: slot.unit,
        rawFlag: flagMap[flagChar] || undefined,
      });
    }
  }

  return {
    protocolDetected: 'sysmex_standard',
    sampleId,
    alternateSampleIds: alternateSampleIds.length > 0 ? alternateSampleIds : undefined,
    analyzerHint,
    observations,
    ackPayload: CTRL_ACK,
    rawPreview: frames.join('\n').slice(0, 4000),
  };
}

function parseBouleXmlPacket(raw: string): ParsedAnalyzerPacket {
  const cleaned = raw.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '').trim();
  const pickTag = (tag: string) => {
    const m = cleaned.match(new RegExp(`<${tag}[^>]*>([^<]+)</${tag}>`, 'i'));
    return m ? cleanSampleIdentifier(m[1]) : '';
  };

  const candidates = [pickTag('id'), pickTag('smpid'), pickTag('sampleid'), pickTag('smpno'), pickTag('seq')].filter(Boolean);
  const sampleId = candidates[0] || '';
  const alternateSampleIds = Array.from(new Set(candidates.slice(1)));
  const observations: ParsedObservation[] = [];

  const paramMatches = Array.from(
    cleaned.matchAll(/<p>[\s\S]*?<n>([^<]+)<\/n>[\s\S]*?<v>([^<]+)<\/v>[\s\S]*?(?:<u>([^<]*)<\/u>)?[\s\S]*?<\/p>/gi)
  );
  for (const m of paramMatches) {
    const code = m[1].trim();
    const val = m[2].trim();
    const unit = m[3]?.trim() || undefined;
    if (code && val) {
      observations.push({ code, value: val, numericValue: normalizeNumeric(val), unit });
    }
  }

  return {
    protocolDetected: 'boule_xml',
    sampleId,
    alternateSampleIds: alternateSampleIds.length > 0 ? alternateSampleIds : undefined,
    analyzerHint: 'Boule Medonic',
    observations,
    ackPayload: CTRL_ACK,
    rawPreview: cleaned.slice(0, 4000),
  };
}

function parseVidasXmlPacket(raw: string): ParsedAnalyzerPacket {
  const cleaned = raw.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '').trim();
  const sampleMatch = cleaned.match(/<(?:sampleId|specimenId|patientId|barCode)[^>]*>([^<]+)</i);
  const sampleId = sampleMatch ? cleanSampleIdentifier(sampleMatch[1]) : '';
  const isQcOrControl = /<(?:type|sampleType|category)[^>]*>\s*(?:QC|CONTROL|C1|C2)\s*</i.test(cleaned);
  const hasErrorFlag = /<(?:status|flag|error|validity)[^>]*>[^<]*(?:EXPIRED|INVALID|FAIL|ERROR|OUT OF RANGE)[^<]*</i.test(cleaned);

  const observations: ParsedObservation[] = [];
  const blockRegex = /<(?:result|test|assay)[^>]*>([\s\S]*?)<\/(?:result|test|assay)>/gi;
  for (const blk of Array.from(cleaned.matchAll(blockRegex))) {
    const inner = blk[1];
    const codeM = inner.match(/<(?:code|assayCode|testCode|name)[^>]*>([^<]+)</i);
    const valM = inner.match(/<(?:value|quantitativeValue|qualitativeValue|resultValue)[^>]*>([^<]+)</i);
    const unitM = inner.match(/<(?:unit|units)[^>]*>([^<]+)</i);
    if (codeM && valM) {
      const code = codeM[1].trim();
      const val = valM[1].trim();
      observations.push({
        code,
        value: val,
        numericValue: normalizeNumeric(val),
        unit: unitM?.[1]?.trim() || undefined,
      });
    }
  }

  return {
    protocolDetected: 'vidas_xml',
    sampleId,
    analyzerHint: 'bioMérieux VIDAS KUBE',
    observations,
    holdReason: isQcOrControl
      ? 'QC / Control run held from patient charting'
      : hasErrorFlag
      ? 'Analyzer flagged calibration/control warning — held for manual review'
      : undefined,
    rawPreview: cleaned.slice(0, 4000),
  };
}

function parseTextOrCsvPacket(raw: string): ParsedAnalyzerPacket {
  const cleaned = raw.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '').trim();
  let sampleId = '';
  const sampleMatch = cleaned.match(
    /(?:Sample\s*(?:ID|No\.?|Barcode)?|PATIENT\s*ID|SN|Order(?:\s*No\.?)?|ID|Barcode)\s*[:=#]\s*([A-Za-z0-9_-]+)/i
  );
  if (sampleMatch?.[1]) {
    const candidate = sampleMatch[1].trim();
    // Ignore analyzer placeholder "0" when no ID was typed (e.g. "PATIENT ID:0")
    if (!/^0+$/.test(candidate)) {
      sampleId = candidate;
    }
  }

  const seen = new Map<string, ParsedObservation>();
  const lines = cleaned.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  for (const line of lines) {
    // Skip raw electrode mV / sample-id header lines (e.g. "Na = -16.68 mV", "PATIENT ID:0")
    if (/\bmV\b/i.test(line) || /^(?:PATIENT|SAMPLE|SN|ORDER|ID|BARCODE)\b/i.test(line)) {
      continue;
    }

    // Format 1: Electrolyte / Strip key = value [unit] (e.g. "Na = 138.4 mmol/L" or "WBC: 7.4")
    const kvMatch = line.match(
      /^[*]?([A-Za-z][A-Za-z0-9_%-]{0,14})\s*[:=,\s]+\s*([+-]?\d+(?:\.\d+)?|Negative|Positive|Trace|Normal|\+-|\+{1,4}|-)(?:\s+([A-Za-z0-9/^%.-]+))?/i
    );
    if (kvMatch) {
      const code = kvMatch[1].trim().replace(/^\*/, '');
      const valStr = kvMatch[2].trim();
      const unit = kvMatch[3]?.trim();
      if (!/^(?:DATE|TIME|LOT|TEMP|QC)$/i.test(code) && !seen.has(code.toUpperCase())) {
        seen.set(code.toUpperCase(), {
          code,
          value: valStr,
          numericValue: normalizeNumeric(valStr),
          unit,
        });
      }
      continue;
    }
  }

  // Fallback inline multi-pair text format (e.g. CSV or single-line KEY: VAL pairs)
  if (seen.size === 0) {
    const pairRegex = /\b([A-Za-z][A-Za-z0-9_%-]{0,10})\s*[:=]\s*([0-9]+(?:\.[0-9]+)?)/gi;
    let m: RegExpExecArray | null;
    while ((m = pairRegex.exec(cleaned)) !== null) {
      const code = m[1].trim();
      const valStr = m[2].trim();
      const num = normalizeNumeric(valStr);
      if (num !== null && !seen.has(code.toUpperCase()) && !/^(?:SN|ID|SAMPLE|ORDER|DAY|TIME)$/i.test(code)) {
        seen.set(code.toUpperCase(), { code, value: valStr, numericValue: num });
      }
    }
  }

  return {
    protocolDetected: 'text',
    sampleId,
    observations: Array.from(seen.values()),
    rawPreview: cleaned.slice(0, 4000),
  };
}

export function detectProtocol(raw: string, preferred: AnalyzerProtocol = 'auto'): Exclude<AnalyzerProtocol, 'auto'> {
  if (/(?:^|[\x02\r\n])D[12][UCQS]/i.test(raw)) {
    return 'sysmex_standard';
  }
  if (preferred !== 'auto') return preferred;

  const trimmed = raw.replace(/^\x0b+|\x02+|\x05+/g, '').trim();
  if (/<\?xml|<sample[\s>]|<smpresults[\s>]/i.test(trimmed)) {
    return /<aiMessage|<specimenId|<assayCode/i.test(trimmed) ? 'vidas_xml' : 'boule_xml';
  }
  if (/^MSH\|/m.test(trimmed) || (trimmed.includes('OBR|') && trimmed.includes('OBX|'))) {
    return 'hl7';
  }
  if (/^[0-7]?H\|/m.test(trimmed) || (/(?:^|\n)[0-7]?O\|/.test(trimmed) && /(?:^|\n)[0-7]?R\|/.test(trimmed))) {
    return 'astm';
  }
  // ERMA fixed-width packet starts with 5 sample digits + 10 date digits + numeric decimals
  const compact = trimmed.replace(/\x03/g, '').replace(/[\r\n]/g, '');
  if (/^[A-Za-z0-9]{5}\d{10}[\d.\s*-]{40,}/.test(compact) && !compact.includes('|')) {
    return 'erma_pce210';
  }
  return 'text';
}

export function parseAnalyzerPayload(
  raw: string,
  preferredProtocol: AnalyzerProtocol = 'auto',
  options?: ParseAnalyzerOptions
): ParsedAnalyzerPacket {
  const detected = detectProtocol(raw, preferredProtocol);
  if (detected === 'sysmex_standard') return parseSysmexStandardPacket(raw);
  if (detected === 'hl7') return parseHl7Packet(raw, options);
  if (detected === 'astm') return parseAstmPacket(raw);
  if (detected === 'erma_pce210') return parseErmaFixedPacket(raw);
  if (detected === 'boule_xml') return parseBouleXmlPacket(raw);
  if (detected === 'vidas_xml') return parseVidasXmlPacket(raw);
  return parseTextOrCsvPacket(raw);
}

/**
 * Splits a rolling TCP/Serial stream buffer into framed analyzer transmissions.
 */
export function extractFramedPackets(
  incomingBuffer: string,
  protocol: AnalyzerProtocol = 'auto'
): {
  packets: Array<{ raw: string; immediateAck?: string; isIntermediateAstm?: boolean; isAstmEot?: boolean }>;
  remainder: string;
} {
  let buf = incomingBuffer;
  const packets: Array<{ raw: string; immediateAck?: string; isIntermediateAstm?: boolean; isAstmEot?: boolean }> = [];

  while (buf.length > 0) {
    // 1. Standalone ASTM ENQ handshake -> reply ACK and consume ENQ
    if (buf.startsWith(CTRL_ENQ)) {
      buf = buf.slice(1);
      // Consume leading ACK/CR noise cleanly
      packets.push({ raw: '', immediateAck: CTRL_ACK });
      continue;
    }

    // 2. HL7 MLLP frame: <VT> ... <FS><CR>
    const vtIdx = buf.indexOf(CTRL_VT);
    if (vtIdx !== -1) {
      const fsIdx = buf.indexOf(CTRL_FS, vtIdx + 1);
      if (fsIdx === -1) break; // wait for end of MLLP packet
      let endIdx = fsIdx + 1;
      if (buf[endIdx] === '\r') endIdx += 1;
      if (buf[endIdx] === '\n') endIdx += 1;
      const frame = buf.slice(vtIdx, endIdx);
      buf = buf.slice(endIdx);
      packets.push({ raw: frame });
      continue;
    }

    // 3. STX ... ETX/ETB frame (ASTM frame or ERMA fixed-width frame)
    const stxIdx = buf.indexOf(CTRL_STX);
    if (stxIdx !== -1) {
      const etxIdx = buf.indexOf(CTRL_ETX, stxIdx + 1);
      const etbIdx = buf.indexOf(CTRL_ETB, stxIdx + 1);
      const endCtrlIdx =
        etxIdx !== -1 && etbIdx !== -1
          ? Math.min(etxIdx, etbIdx)
          : etxIdx !== -1
          ? etxIdx
          : etbIdx;

      if (endCtrlIdx === -1) break; // wait for end of frame

      const after = buf.slice(endCtrlIdx + 1);
      const innerContent = buf.slice(stxIdx + 1, endCtrlIdx);
      const isSysmexStandard = /^D[12][UCQS]/i.test(innerContent);
      if (isSysmexStandard) {
        const frame = buf.slice(stxIdx, endCtrlIdx + 1);
        buf = buf.slice(endCtrlIdx + 1);
        const isD1Header = /^D1/i.test(innerContent);
        packets.push({
          raw: frame,
          immediateAck: CTRL_ACK,
          isIntermediateAstm: isD1Header,
        });
        continue;
      }

      const hasAstmChecksum = /^[0-9A-Fa-f]{2}(?:\r|\n|$)/.test(after);
      const isAstmContent =
        /^[0-7]?[HPORLCQM]\|/.test(innerContent) ||
        (/^[0-7]/.test(innerContent) && innerContent.includes('|') && hasAstmChecksum) ||
        protocol === 'astm';

      if (isAstmContent || endCtrlIdx === etbIdx) {
        // Wait for 2-byte hex checksum + CR/LF if ASTM framing
        const matchChk = after.match(/^([0-9A-Fa-f]{2}\r?\n?)/);
        if (!matchChk && after.length < 4) break;
        const consumeExtra = matchChk ? matchChk[1].length : 0;
        const frame = buf.slice(stxIdx, endCtrlIdx + 1 + consumeExtra);
        buf = buf.slice(endCtrlIdx + 1 + consumeExtra);

        const isEtb = endCtrlIdx === etbIdx;
        const eotIdx = buf.indexOf(CTRL_EOT);
        if (eotIdx !== -1 && eotIdx <= 4) {
          buf = buf.slice(eotIdx + 1);
        }
        const hasTerminator = /(?:^|[\r\n\x02])[0-7]?L\|/.test(frame) || eotIdx !== -1;
        packets.push({
          raw: frame,
          immediateAck: CTRL_ACK,
          isIntermediateAstm: isEtb || !hasTerminator,
        });
        continue;
      }

      // ERMA PCE-210 STX..ETX block
      const frame = buf.slice(stxIdx, endCtrlIdx + 1);
      buf = buf.slice(endCtrlIdx + 1);
      packets.push({ raw: frame, immediateAck: CTRL_ACK });
      continue;
    }

    // 3b. Complete XML analyzer payload (<smpresults>...</smpresults>, <sample>...</sample>, <aiMessage>...</aiMessage>)
    const lowerBuf = buf.toLowerCase();
    let xmlMatched = false;
    for (const rootTag of ['smpresults', 'sample', 'aimessage']) {
      const openIdx = lowerBuf.indexOf(`<${rootTag}`);
      if (openIdx === -1) continue;
      const closeTag = `</${rootTag}>`;
      const closeIdx = lowerBuf.indexOf(closeTag, openIdx);
      if (closeIdx === -1) continue;
      let startIdx = openIdx;
      const declWindowStart = Math.max(0, openIdx - 120);
      const declIdx = lowerBuf.lastIndexOf('<?xml', openIdx);
      if (declIdx >= declWindowStart && declIdx < openIdx) {
        startIdx = declIdx;
      }
      const frame = buf.slice(startIdx, closeIdx + closeTag.length);
      buf = buf.slice(closeIdx + closeTag.length);
      packets.push({ raw: frame });
      xmlMatched = true;
      break;
    }
    if (xmlMatched) {
      continue;
    }

    // 4. Plain unframed HL7 or Text ending with double newline or ASTM EOT
    const eotOnly = buf.indexOf(CTRL_EOT);
    if (eotOnly !== -1) {
      const chunk = buf.slice(0, eotOnly).trim();
      buf = buf.slice(eotOnly + 1);
      if (chunk) {
        packets.push({ raw: chunk });
      } else {
        packets.push({ raw: '', isAstmEot: true });
      }
      continue;
    }

    // Check unframed full HL7/ASTM message when followed by \n\n or complete text flush
    if (protocol === 'text' || /^MSH\|/.test(buf) || /^[0-7]?H\|/.test(buf)) {
      const dblNl = buf.search(/\r?\n\r?\n/);
      if (dblNl !== -1) {
        const chunk = buf.slice(0, dblNl).trim();
        buf = buf.slice(dblNl).replace(/^[\r\n]+/, '');
        if (chunk) packets.push({ raw: chunk });
        continue;
      }
      // If buffer contains HL7 L/OBX or ASTM L| terminator line already, flush cleanly
      if (/(?:^|\r|\n)[0-7]?L\|/.test(buf)) {
        const chunk = buf.trim();
        buf = '';
        if (chunk) packets.push({ raw: chunk });
        continue;
      }
    }

    break;
  }

  return { packets, remainder: buf };
}

/**
 * Generates authentic test packets for ERMA PCE-210N across HL7, ASTM, and Fixed-Width STX/ETX.
 */
export function buildSamplePce210nPacket(
  format: 'hl7' | 'astm' | 'erma_pce210',
  sampleId: string,
  customValues?: Partial<Record<string, number>>
): string {
  const vals = {
    WBC: customValues?.WBC ?? 7.8,
    LY_ABS: customValues?.LY ?? 2.3,
    MO_ABS: customValues?.MO ?? 0.5,
    GR_ABS: customValues?.GR ?? 5.0,
    LY_PCT: customValues?.['LY%'] ?? 29.5,
    MO_PCT: customValues?.['MO%'] ?? 6.4,
    GR_PCT: customValues?.['GR%'] ?? 64.1,
    RBC: customValues?.RBC ?? 4.72,
    HGB: customValues?.HGB ?? 13.9,
    HCT: customValues?.HCT ?? 41.8,
    MCV: customValues?.MCV ?? 88.6,
    MCH: customValues?.MCH ?? 29.4,
    MCHC: customValues?.MCHC ?? 33.3,
    RDW: customValues?.RDW ?? 13.2,
    PLT: customValues?.PLT ?? 248,
    PCT: customValues?.PCT ?? 0.22,
    MPV: customValues?.MPV ?? 8.9,
    PDW: customValues?.PDW ?? 15.6,
  };

  const now = new Date();
  const ts14 =
    now.getFullYear().toString() +
    String(now.getMonth() + 1).padStart(2, '0') +
    String(now.getDate()).padStart(2, '0') +
    String(now.getHours()).padStart(2, '0') +
    String(now.getMinutes()).padStart(2, '0') +
    String(now.getSeconds()).padStart(2, '0');

  if (format === 'hl7') {
    const hl7 = [
      `MSH|^~\\&|PCE-210N|ERMA|LabWise|LIS|${ts14}||ORU^R01|MSG${ts14}|P|2.3.1`,
      `PID|1||${sampleId}^^^LIS||Test^Patient`,
      `OBR|1|${sampleId}|${sampleId}|CBC^Complete Blood Count|||${ts14}`,
      `OBX|1|NM|WBC^WBC||${vals.WBC}|10^3/uL|4.0-11.0|N|||F`,
      `OBX|2|NM|LY%^LY%||${vals.LY_PCT}|%|20.0-45.0|N|||F`,
      `OBX|3|NM|MO%^MO%||${vals.MO_PCT}|%|2.0-10.0|N|||F`,
      `OBX|4|NM|GR%^GR%||${vals.GR_PCT}|%|40.0-75.0|N|||F`,
      `OBX|5|NM|RBC^RBC||${vals.RBC}|10^6/uL|4.5-5.9|N|||F`,
      `OBX|6|NM|HGB^HGB||${vals.HGB}|g/dL|13.5-17.5|N|||F`,
      `OBX|7|NM|HCT^HCT||${vals.HCT}|%|41.0-53.0|N|||F`,
      `OBX|8|NM|MCV^MCV||${vals.MCV}|fL|80.0-100.0|N|||F`,
      `OBX|9|NM|MCH^MCH||${vals.MCH}|pg|27.0-33.0|N|||F`,
      `OBX|10|NM|MCHC^MCHC||${vals.MCHC}|g/dL|32.0-36.0|N|||F`,
      `OBX|11|NM|RDW^RDW-CV||${vals.RDW}|%|11.5-14.5|N|||F`,
      `OBX|12|NM|PLT^PLT||${vals.PLT}|10^3/uL|150-450|N|||F`,
      `OBX|13|NM|MPV^MPV||${vals.MPV}|fL|7.0-11.0|N|||F`,
    ].join('\r');
    return `${CTRL_VT}${hl7}\r${CTRL_FS}\r`;
  }

  if (format === 'astm') {
    const astm = [
      `H|\\^&|||ERMA^PCE-210N^v2.1|||||||P|1|${ts14}`,
      `P|1||${sampleId}||Test^Patient`,
      `O|1|${sampleId}||^^^CBC|R|${ts14}`,
      `R|1|^^^WBC|${vals.WBC}|10^3/uL||N||F`,
      `R|2|^^^LY%|${vals.LY_PCT}|%||N||F`,
      `R|3|^^^MO%|${vals.MO_PCT}|%||N||F`,
      `R|4|^^^GR%|${vals.GR_PCT}|%||N||F`,
      `R|5|^^^RBC|${vals.RBC}|10^6/uL||N||F`,
      `R|6|^^^HGB|${vals.HGB}|g/dL||N||F`,
      `R|7|^^^HCT|${vals.HCT}|%||N||F`,
      `R|8|^^^MCV|${vals.MCV}|fL||N||F`,
      `R|9|^^^MCH|${vals.MCH}|pg||N||F`,
      `R|10|^^^MCHC|${vals.MCHC}|g/dL||N||F`,
      `R|11|^^^RDW|${vals.RDW}|%||N||F`,
      `R|12|^^^PLT|${vals.PLT}|10^3/uL||N||F`,
      `R|13|^^^MPV|${vals.MPV}|fL||N||F`,
      `L|1|N`,
    ].join('\r');
    return `${CTRL_STX}1${astm}\r${CTRL_ETX}00\r\n${CTRL_EOT}`;
  }

  // ERMA PCE-210 Fixed-Width STX..ETX frame
  const snMatch = sampleId.match(/(\d+)$/);
  const sn5 = (snMatch ? snMatch[1].slice(-5) : '00122').padStart(5, '0');
  const dt10 = ts14.slice(2, 12);
  const f5 = (n: number, dec = 1) => n.toFixed(dec).padStart(5, '0');
  const f4 = (n: number) => String(Math.round(n)).padStart(4, '0');

  const body =
    sn5 +
    dt10 +
    f5(vals.WBC, 1) +
    f5(vals.LY_ABS, 1) +
    f5(vals.MO_ABS, 1) +
    f5(vals.GR_ABS, 1) +
    f5(vals.LY_PCT, 1) +
    f5(vals.MO_PCT, 1) +
    f5(vals.GR_PCT, 1) +
    f5(vals.RBC, 2) +
    f5(vals.HGB, 1) +
    f5(vals.HCT, 1) +
    f5(vals.MCV, 1) +
    f5(vals.MCH, 1) +
    f5(vals.MCHC, 1) +
    f5(vals.RDW, 1) +
    f4(vals.PLT) +
    f5(vals.PCT, 3) +
    f5(vals.MPV, 1) +
    f5(vals.PDW, 1);

  return `${CTRL_STX}${body}${CTRL_ETX}`;
}
