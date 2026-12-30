import type { ReportPaperSize } from '@/lib/reportPrint';
import { DEFAULT_HIDDEN_AUTO_CALC_CODES } from '@/lib/autoCalculations';

export const REPORT_HIDDEN_AUTO_CALC_SETTING_KEY = 'report_hidden_auto_calc_codes';

export type HighlightStyle = 'gray' | 'yellow' | 'none';
export type SemenTemplateMode = 'auto' | 'who4_detailed' | 'who4_compact' | 'who5';
export type LineSpacingMode = 'compact' | 'normal' | 'relaxed';

export interface ReportAppearanceOptions {
  highlightStyle: HighlightStyle;
  showPatientHistory: boolean;
  showAutoCbcComment: boolean;
  showDepartment: boolean;
  showInsurance: boolean;
  paperSize: ReportPaperSize;
  preprintedPaper: boolean;
  preprintedTopMm: number;
  headerSwapped: boolean;
  showSectionHeaders: boolean;
  showBulletSymbols: boolean;
  showDoctorSignature: boolean;
  signatureThanks: string;
  showPairedUrineInGlucose: boolean;
  lineSpacing: LineSpacingMode;
  semenTemplate: SemenTemplateMode;
  showInterpretations: boolean;
  showCommercialNames: boolean;
}

export interface OrderReportConfig {
  hiddenTestCodes?: string[];
  shownTestCodes?: string[];
  hiddenCategoryIds?: string[];
  categoryOrder?: string[]; // ordered category IDs
  refRangeOverrides?: Record<string, string>; // testDefinitionId -> custom display text
  interpretationOverrides?: Record<string, string>; // categoryCode -> custom text
  pairedGlucoseUrine?: {
    FBG?: { glucose?: string; acetone?: string };
    PPBG?: { glucose?: string; acetone?: string };
    RBS?: { glucose?: string; acetone?: string };
  };
  customReportTitle?: string;
  customReportComment?: string;
  unprintedOnly?: boolean;
  cultureVerified?: boolean;
  combinedTestIds?: string[];
  includeCultureInCombined?: boolean;
  appearanceOverrides?: Partial<ReportAppearanceOptions>;
}

export function resolveReportAppearance(
  settingsMap: Record<string, string>,
  orderConfig?: OrderReportConfig | null
): ReportAppearanceOptions {
  const base: ReportAppearanceOptions = {
    highlightStyle:
      (settingsMap['report_highlight_style'] as HighlightStyle) || 'gray',
    showPatientHistory: settingsMap['report_show_patient_history'] !== 'false',
    showAutoCbcComment: settingsMap['report_show_auto_cbc_comment'] !== 'false',
    showDepartment: settingsMap['report_show_department'] !== 'false',
    showInsurance: settingsMap['report_show_insurance'] !== 'false',
    paperSize: (settingsMap['report_paper_size'] as ReportPaperSize) || 'A4',
    preprintedPaper: settingsMap['report_preprinted_paper'] === 'true',
    preprintedTopMm: Number(settingsMap['report_preprinted_top_mm'] || '26') || 26,
    headerSwapped: settingsMap['report_header_swapped'] === 'true',
    showSectionHeaders: settingsMap['report_show_section_headers'] !== 'false',
    showBulletSymbols: settingsMap['report_show_bullet_symbols'] !== 'false',
    showDoctorSignature: settingsMap['report_show_doctor_signature'] !== 'false',
    signatureThanks: settingsMap['report_signature_thanks'] ?? 'Thanks',
    showPairedUrineInGlucose:
      settingsMap['report_show_paired_urine_glucose'] !== 'false',
    lineSpacing:
      (settingsMap['report_line_spacing'] as LineSpacingMode) || 'normal',
    semenTemplate:
      (settingsMap['report_semen_template'] as SemenTemplateMode) || 'auto',
    showInterpretations: settingsMap['report_show_interpretations'] !== 'false',
    showCommercialNames: settingsMap['report_show_commercial_names'] !== 'false',
  };

  if (!orderConfig?.appearanceOverrides) return base;
  return { ...base, ...orderConfig.appearanceOverrides };
}

export function parseHiddenAutoCalcCodes(
  settingsMap?: Record<string, string> | null
): Set<string> {
  const raw = settingsMap?.[REPORT_HIDDEN_AUTO_CALC_SETTING_KEY];
  if (raw === undefined) {
    return new Set(DEFAULT_HIDDEN_AUTO_CALC_CODES);
  }
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return new Set(DEFAULT_HIDDEN_AUTO_CALC_CODES);
    }
    return new Set(
      parsed
        .map((c) => String(c || '').trim().toUpperCase())
        .filter(Boolean)
    );
  } catch {
    return new Set(DEFAULT_HIDDEN_AUTO_CALC_CODES);
  }
}

export function resolveEffectiveHiddenTestCodes(
  settingsMap?: Record<string, string> | null,
  orderConfig?: OrderReportConfig | null
): Set<string> {
  const result = parseHiddenAutoCalcCodes(settingsMap);
  for (const c of orderConfig?.hiddenTestCodes || []) {
    const up = String(c || '').trim().toUpperCase();
    if (up) result.add(up);
  }
  for (const c of orderConfig?.shownTestCodes || []) {
    const up = String(c || '').trim().toUpperCase();
    if (up) result.delete(up);
  }
  return result;
}

export function parseOrderReportConfig(raw?: string | null): OrderReportConfig {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export interface CultureReportOptions {
  showCommercialNames?: boolean;
  verified?: boolean;
  verifiedAt?: string | null;
  verifiedBy?: string | null;
  verifiedByName?: string | null;
}

export function parseCultureReportOptions(raw?: string | null): CultureReportOptions {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function isCultureResultVerified(
  culture: { reportOptionsJson?: string | null } | null | undefined
): boolean {
  if (!culture) return false;
  return parseCultureReportOptions(culture.reportOptionsJson).verified === true;
}

export function filterVerifiedCultureResults<
  T extends { reportOptionsJson?: string | null }
>(cultures: T[] | null | undefined): T[] {
  if (!Array.isArray(cultures)) return [];
  return cultures.filter((c) => isCultureResultVerified(c));
}
