import {
  filterVerifiedCultureResults,
  resolveEffectiveHiddenTestCodes,
} from '@/lib/reportAppearance';

export interface ReportCategoryGroup {
  category: any;
  tests: any[];
}

export function buildReportCategoryGroups(orderTests: any[]): ReportCategoryGroup[] {
  const categoryMap = new Map<string, ReportCategoryGroup>();

  for (const ot of orderTests || []) {
    const cat = ot.category;
    if (!cat) continue;
    if (!categoryMap.has(cat.id)) {
      categoryMap.set(cat.id, { category: cat, tests: [] });
    }
    const entry = categoryMap.get(cat.id)!;
    const testsToAdd = ot.testDefinitionId
      ? (cat.tests || []).filter((t: any) => t.id === ot.testDefinitionId)
      : cat.tests || [];

    for (const t of testsToAdd) {
      if (!entry.tests.some((et: any) => et.id === t.id)) {
        entry.tests.push(t);
      }
    }
  }

  const groups = Array.from(categoryMap.values());
  groups.sort(
    (a, b) => (a.category.sortOrder ?? 999) - (b.category.sortOrder ?? 999)
  );
  for (const group of groups) {
    group.tests.sort((a: any, b: any) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
  }
  return groups;
}

export function extractDailyOrderNumber(orderNumber: string): string {
  const parts = String(orderNumber || '').split('-');
  const num = Number.parseInt(parts[parts.length - 1], 10);
  return Number.isNaN(num) ? orderNumber : String(num);
}

export function hasEnteredResultValue(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  const trimmed = String(value).trim();
  return trimmed.length > 0 && trimmed !== '—';
}

export function isResultPrinted(result: {
  resultValue?: unknown;
  printedAt?: Date | string | null;
  printedValue?: string | null;
}): boolean {
  if (!result?.printedAt) return false;
  if (!hasEnteredResultValue(result.resultValue)) return false;
  if (result.printedValue !== null && result.printedValue !== undefined) {
    return String(result.resultValue) === String(result.printedValue);
  }
  return true;
}

export function summarizeOrderPrintState(order: {
  reportPrintedAt?: Date | string | null;
  reportPrintCount?: number | null;
  testResults?: Array<{
    resultValue?: unknown;
    printedAt?: Date | string | null;
    printedValue?: string | null;
  }>;
}) {
  const enteredResults = (order.testResults || []).filter((r) =>
    hasEnteredResultValue(r.resultValue)
  );
  const printedResultsCount = enteredResults.filter((r) => isResultPrinted(r)).length;
  const unprintedCount = Math.max(0, enteredResults.length - printedResultsCount);
  const isPrinted = Boolean(order.reportPrintedAt);

  return {
    isPrinted,
    reportPrintedAt: order.reportPrintedAt
      ? typeof order.reportPrintedAt === 'string'
        ? order.reportPrintedAt
        : order.reportPrintedAt.toISOString()
      : null,
    reportPrintCount: order.reportPrintCount ?? 0,
    totalEnteredCount: enteredResults.length,
    printedResultsCount,
    unprintedCount,
    hasNewUnprintedResults: isPrinted && unprintedCount > 0,
  };
}

export function formatReportCategoryTitle(category: {
  code?: string;
  reportTitle?: string | null;
  name?: string;
}): string {
  if (category.code === 'CBC') {
    return 'Blood Picture:';
  }
  if (category.code === 'URINE') {
    return 'Urine Examination:';
  }
  if (category.code === 'STOOL') {
    return 'Stool Examination:';
  }
  if (category.code === 'WIDAL') {
    return 'Direct Agglutination test for Widal:';
  }
  if (category.code === 'GLUCOSE') {
    return 'Blood Glucose:';
  }
  if (category.name) {
    return category.name.replace(/\s*\[[^\]]+\]\s*$/g, '').trim();
  }
  return category.reportTitle || '';
}

export function getRealLabDepartmentHeader(categories: ReportCategoryGroup[]): string {
  if (!categories || categories.length === 0) return 'LABORATORY REPORT';
  if (categories.length > 1) return 'REPORT';
  const cat = categories[0]?.category;
  const code = String(cat?.code || '').toUpperCase();
  const dept = String(cat?.department || '').toLowerCase();
  if (code === 'URINE') return 'URINALYSIS REPORT';
  if (code === 'SEMEN' || code === 'SEMEN5') return 'SEMEN ANALYSIS';
  if (code === 'STOOL' || code === 'CULTURE' || dept === 'microbiology') return 'MICROBIOLOGY REPORT';
  if (code === 'CBC' || code === 'ESR' || code === 'COAG' || code === 'ABO' || dept === 'hematology') {
    return 'HEMATOLOGY REPORT';
  }
  if (dept === 'endocrinology' || code === 'THYROID' || code === 'FERTILITY') {
    return 'ENDOCRINOLOGY REPORT';
  }
  if (dept === 'immunology' || code === 'WIDAL' || code === 'SEROLOGY' || code === 'BRUCELLA') {
    return 'SEROLOGY REPORT';
  }
  if (dept === 'biochemistry' || code === 'GLUCOSE' || code === 'LIVER' || code === 'KIDNEY' || code === 'LIPIDS') {
    return 'BIOCHEMISTRY REPORT';
  }
  return cat?.reportTitle?.toUpperCase() || 'LABORATORY REPORT';
}

export const STANDALONE_REPORT_CATEGORY_CODES = new Set(['CBC', 'URINE', 'STOOL']);

export interface SeparateReportSheet {
  key: string;
  categories: ReportCategoryGroup[];
  includeCulture: boolean;
  standaloneCode: 'CBC' | 'URINE' | 'STOOL' | 'CULTURE' | 'COMBINED';
  cultureResultId?: string;
}

export function buildSeparateReportSheets(params: {
  order: any;
  categories: ReportCategoryGroup[];
  skipEmptyTests?: boolean;
  blankMode?: boolean;
  settingsMap?: Record<string, string>;
  orderConfig?: {
    hiddenCategoryIds?: string[];
    hiddenTestCodes?: string[];
    shownTestCodes?: string[];
    categoryOrder?: string[];
    unprintedOnly?: boolean;
  };
}): SeparateReportSheet[] {
  const {
    order,
    categories,
    skipEmptyTests = true,
    blankMode = false,
    settingsMap,
    orderConfig,
  } = params;
  const hiddenCatSet = new Set(orderConfig?.hiddenCategoryIds || []);
  const hiddenTestSet = resolveEffectiveHiddenTestCodes(settingsMap, orderConfig);
  const unprintedOnly = Boolean(orderConfig?.unprintedOnly);

  const ordered = [...(categories || [])].filter((g) => !hiddenCatSet.has(g.category.id));
  if (orderConfig?.categoryOrder && orderConfig.categoryOrder.length > 0) {
    const idxMap = new Map(orderConfig.categoryOrder.map((id, idx) => [id, idx]));
    ordered.sort(
      (a, b) => (idxMap.get(a.category.id) ?? 9999) - (idxMap.get(b.category.id) ?? 9999)
    );
  }

  const testResults = order?.testResults || [];
  const verifiedCultures = blankMode ? [] : filterVerifiedCultureResults<any>(order?.cultureResults);
  const hasCulture = verifiedCultures.length > 0;
  const hasOrderedCultureCategory = ordered.some(
    (g) => String(g.category?.code || '').toUpperCase() === 'CULTURE'
  );

  const activeGroups = ordered.filter((g) => {
    const catCode = String(g.category?.code || '').toUpperCase();
    // Culture reports are driven exclusively by order.cultureResults in ReportCultureRows
    if (catCode === 'CULTURE') return false;

    if (blankMode || !skipEmptyTests) return g.tests.length > 0;
    return g.tests.some((test: any) => {
      if (hiddenTestSet.has(String(test.code || '').toUpperCase())) return false;
      const res = testResults.find((r: any) => r.testDefinitionId === test.id);
      if (!(res && hasEnteredResultValue(res.resultValue))) return false;
      if (unprintedOnly && isResultPrinted(res)) return false;
      return true;
    });
  });

  if (activeGroups.length === 0 && !hasCulture) {
    // Fallback for empty/unentered orders or blank culture orders
    return [
      {
        key: 'default',
        categories: ordered.filter(
          (g) => String(g.category?.code || '').toUpperCase() !== 'CULTURE'
        ),
        includeCulture: hasOrderedCultureCategory || hasCulture,
        standaloneCode: hasOrderedCultureCategory ? 'CULTURE' : 'COMBINED',
      },
    ];
  }

  const combinedGroups = activeGroups.filter(
    (g) => !STANDALONE_REPORT_CATEGORY_CODES.has(String(g.category?.code || '').toUpperCase())
  );

  const sheets: SeparateReportSheet[] = [];
  let emittedCombined = false;

  for (const g of activeGroups) {
    const code = String(g.category?.code || '').toUpperCase();
    if (STANDALONE_REPORT_CATEGORY_CODES.has(code)) {
      sheets.push({
        key: `standalone-${code}`,
        categories: [g],
        includeCulture: false,
        standaloneCode: code as 'CBC' | 'URINE' | 'STOOL',
      });
    } else if (!emittedCombined && combinedGroups.length > 0) {
      emittedCombined = true;
      sheets.push({
        key: 'combined',
        categories: combinedGroups,
        includeCulture: false,
        standaloneCode: 'COMBINED',
      });
    }
  }

  if (hasCulture) {
    if (verifiedCultures.length > 1) {
      for (const c of verifiedCultures) {
        sheets.push({
          key: `standalone-CULTURE-${c.id}`,
          categories: [],
          includeCulture: true,
          standaloneCode: 'CULTURE',
          cultureResultId: c.id,
        });
      }
    } else {
      sheets.push({
        key: 'standalone-CULTURE',
        categories: [],
        includeCulture: true,
        standaloneCode: 'CULTURE',
      });
    }
  } else if (blankMode && hasOrderedCultureCategory) {
    sheets.push({
      key: 'standalone-CULTURE',
      categories: [],
      includeCulture: true,
      standaloneCode: 'CULTURE',
    });
  }

  return sheets;
}

export function scopeOrderForSeparateSheet(
  order: any,
  sheet: SeparateReportSheet,
  totalSheets: number
) {
  const verifiedCultures = filterVerifiedCultureResults<any>(order.cultureResults);
  const scopedCultures = sheet.includeCulture
    ? sheet.cultureResultId
      ? verifiedCultures.filter((c: any) => c.id === sheet.cultureResultId)
      : verifiedCultures
    : [];

  if (totalSheets <= 1) {
    return sheet.includeCulture ? { ...order, cultureResults: scopedCultures } : { ...order, cultureResults: [] };
  }

  const images = Array.isArray(order?.microscopyImages) ? order.microscopyImages : [];
  const standaloneSet = new Set(['CBC', 'URINE', 'STOOL', 'CULTURE']);
  const scopedImages =
    sheet.standaloneCode === 'COMBINED'
      ? images.filter((img: any) => !standaloneSet.has(String(img?.categoryCode || '').toUpperCase()))
      : images.filter(
          (img: any) => String(img?.categoryCode || '').toUpperCase() === sheet.standaloneCode
        );

  return {
    ...order,
    cultureResults: scopedCultures,
    microscopyImages: scopedImages,
  };
}
