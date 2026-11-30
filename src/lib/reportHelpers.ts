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
