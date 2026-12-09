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
    return 'CBC';
  }
  if (category.name) {
    // Match exact Workstation entry section title (strip internal analyzer tags like "[Cobas e411]")
    return category.name.replace(/\s*\[[^\]]+\]\s*$/g, '').trim();
  }
  return category.reportTitle || '';
}
