export interface TestParameterItem {
  id: string;
  code: string;
  name: string;
  nameAr?: string | null;
  unit?: string | null;
  price?: number;
}

export interface CategoryCatalogItem {
  id: string;
  code: string;
  name: string;
  nameAr: string;
  department: string;
  reportTitle?: string;
  sortOrder: number;
  tests: TestParameterItem[];
}

export interface CustomPanelItem {
  id: string;
  name: string;
  nameAr?: string | null;
  department?: string | null;
  categoryIds: string;
  testCodes?: string | null;
  sortOrder: number;
}

export interface ClinicalTest {
  id: string;
  code: string;
  name: string;
  nameAr: string;
  department: string;
  categoryId: string;
  categoryCode: string;
  categoryName: string;
  categoryTitle: string;
  testDefinitionId?: string | null;
  testParameterIds?: string[];
  parametersSummary: string;
  parametersCount: number;
  price: number;
}

export interface DepartmentTheme {
  key: string;
  titleEn: string;
  titleAr: string;
  cardClass: string;
  selectedClass: string;
  accentBarClass: string;
  headerBgClass: string;
  headerBorderClass: string;
  dotClass: string;
  badgeClass: string;
  tagTextClass: string;
}

export const DEPARTMENT_THEMES: Record<string, DepartmentTheme> = {
  hematology: {
    key: 'hematology',
    titleEn: 'Hematology & Coagulation',
    titleAr: 'أمراض الدم والسيولة',
    cardClass:
      'bg-gradient-to-br from-rose-50 via-white to-pink-100/70 border-rose-200 hover:border-rose-400 hover:shadow-md',
    selectedClass:
      'bg-gradient-to-br from-rose-600 to-pink-600 border-rose-700 text-white shadow-md shadow-rose-500/25',
    accentBarClass: 'bg-rose-500',
    headerBgClass: 'bg-gradient-to-r from-rose-100/70 via-pink-50/80 to-white',
    headerBorderClass: 'border-rose-200',
    dotClass: 'bg-rose-500',
    badgeClass: 'bg-rose-100 text-rose-800 border border-rose-200',
    tagTextClass: 'text-rose-700',
  },
  biochemistry: {
    key: 'biochemistry',
    titleEn: 'Clinical Biochemistry & ABG',
    titleAr: 'الكيمياء الحيوية وغازات الدم',
    cardClass:
      'bg-gradient-to-br from-sky-50 via-white to-blue-100/70 border-sky-200 hover:border-sky-400 hover:shadow-md',
    selectedClass:
      'bg-gradient-to-br from-blue-600 to-sky-600 border-blue-700 text-white shadow-md shadow-blue-500/25',
    accentBarClass: 'bg-sky-500',
    headerBgClass: 'bg-gradient-to-r from-sky-100/70 via-blue-50/80 to-white',
    headerBorderClass: 'border-sky-200',
    dotClass: 'bg-sky-500',
    badgeClass: 'bg-sky-100 text-sky-800 border border-sky-200',
    tagTextClass: 'text-sky-700',
  },
  endocrinology: {
    key: 'endocrinology',
    titleEn: 'Hormones & Endocrinology',
    titleAr: 'الهرمونات والغدد',
    cardClass:
      'bg-gradient-to-br from-violet-50 via-white to-purple-100/70 border-violet-200 hover:border-violet-400 hover:shadow-md',
    selectedClass:
      'bg-gradient-to-br from-violet-600 to-purple-600 border-violet-700 text-white shadow-md shadow-violet-500/25',
    accentBarClass: 'bg-violet-500',
    headerBgClass: 'bg-gradient-to-r from-violet-100/70 via-purple-50/80 to-white',
    headerBorderClass: 'border-violet-200',
    dotClass: 'bg-violet-500',
    badgeClass: 'bg-violet-100 text-violet-800 border border-violet-200',
    tagTextClass: 'text-violet-700',
  },
  immunology: {
    key: 'immunology',
    titleEn: 'Immunology, Virology & Tumor Markers',
    titleAr: 'المناعة والفيروسات ودلالات الأورام',
    cardClass:
      'bg-gradient-to-br from-amber-50 via-white to-orange-100/70 border-amber-200 hover:border-amber-400 hover:shadow-md',
    selectedClass:
      'bg-gradient-to-br from-amber-600 to-orange-600 border-amber-700 text-white shadow-md shadow-amber-500/25',
    accentBarClass: 'bg-amber-500',
    headerBgClass: 'bg-gradient-to-r from-amber-100/70 via-orange-50/80 to-white',
    headerBorderClass: 'border-amber-200',
    dotClass: 'bg-amber-500',
    badgeClass: 'bg-amber-100 text-amber-900 border border-amber-200',
    tagTextClass: 'text-amber-800',
  },
  microbiology: {
    key: 'microbiology',
    titleEn: 'Microbiology, Parasitology & Serology',
    titleAr: 'الميكروبيولوجي والطفيليات والسيرولوجي',
    cardClass:
      'bg-gradient-to-br from-emerald-50 via-white to-teal-100/70 border-emerald-200 hover:border-emerald-400 hover:shadow-md',
    selectedClass:
      'bg-gradient-to-br from-emerald-600 to-teal-600 border-emerald-700 text-white shadow-md shadow-emerald-500/25',
    accentBarClass: 'bg-emerald-500',
    headerBgClass: 'bg-gradient-to-r from-emerald-100/70 via-teal-50/80 to-white',
    headerBorderClass: 'border-emerald-200',
    dotClass: 'bg-emerald-500',
    badgeClass: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
    tagTextClass: 'text-emerald-700',
  },
  blood_bank: {
    key: 'blood_bank',
    titleEn: 'Blood Bank & Cross-matching',
    titleAr: 'بنك الدم والتوافق',
    cardClass:
      'bg-gradient-to-br from-red-50 via-white to-rose-100/70 border-red-200 hover:border-red-400 hover:shadow-md',
    selectedClass:
      'bg-gradient-to-br from-red-600 to-rose-600 border-red-700 text-white shadow-md shadow-red-500/25',
    accentBarClass: 'bg-red-500',
    headerBgClass: 'bg-gradient-to-r from-red-100/70 via-rose-50/80 to-white',
    headerBorderClass: 'border-red-200',
    dotClass: 'bg-red-500',
    badgeClass: 'bg-red-100 text-red-800 border border-red-200',
    tagTextClass: 'text-red-700',
  },
  molecular: {
    key: 'molecular',
    titleEn: 'Molecular Biology (PCR & Genetics)',
    titleAr: 'البيولوجيا الجزيئية والجينات',
    cardClass:
      'bg-gradient-to-br from-indigo-50 via-white to-blue-100/70 border-indigo-200 hover:border-indigo-400 hover:shadow-md',
    selectedClass:
      'bg-gradient-to-br from-indigo-600 to-blue-600 border-indigo-700 text-white shadow-md shadow-indigo-500/25',
    accentBarClass: 'bg-indigo-500',
    headerBgClass: 'bg-gradient-to-r from-indigo-100/70 via-blue-50/80 to-white',
    headerBorderClass: 'border-indigo-200',
    dotClass: 'bg-indigo-500',
    badgeClass: 'bg-indigo-100 text-indigo-800 border border-indigo-200',
    tagTextClass: 'text-indigo-700',
  },
  special: {
    key: 'special',
    titleEn: 'Special Chemistry, Fluids & Toxicology',
    titleAr: 'السوائل الخاصة والسموم والفحوصات المتخصصة',
    cardClass:
      'bg-gradient-to-br from-cyan-50 via-white to-teal-100/70 border-cyan-200 hover:border-cyan-400 hover:shadow-md',
    selectedClass:
      'bg-gradient-to-br from-cyan-600 to-teal-600 border-cyan-700 text-white shadow-md shadow-cyan-500/25',
    accentBarClass: 'bg-cyan-500',
    headerBgClass: 'bg-gradient-to-r from-cyan-100/70 via-teal-50/80 to-white',
    headerBorderClass: 'border-cyan-200',
    dotClass: 'bg-cyan-500',
    badgeClass: 'bg-cyan-100 text-cyan-800 border border-cyan-200',
    tagTextClass: 'text-cyan-700',
  },
};

export function getDepartmentTheme(department?: string | null): DepartmentTheme {
  const key = String(department || 'biochemistry').toLowerCase();
  return DEPARTMENT_THEMES[key] || DEPARTMENT_THEMES.biochemistry;
}

export const MULTI_PARAMETER_CATEGORY_CODES = new Set([
  'CBC',
  'URINE',
  'STOOL',
  'ESR',
  'ABO',
  'ABG',
  'SEMEN',
  'SEMEN5',
  'BONEMAR',
  'CSF',
  'STONE',
  'HBELECTRO',
  'PROTELECTRO',
  'WIDAL',
  'BRUCELLA',
  'CROSS',
  'SUGARCURVE',
  'POSTCOIT',
  'TUBERCULIN',
  'ZN',
  'FMF',
]);

export const PT_PANEL_CODES = new Set(['PT_PATIENT', 'PT_CONTROL', 'INR', 'PT_CONC']);

export function buildClinicalCatalog(categories: CategoryCatalogItem[]): ClinicalTest[] {
  const catalog: ClinicalTest[] = [];

  categories.forEach((cat) => {
    const code = cat.code.toUpperCase();

    if (MULTI_PARAMETER_CATEGORY_CODES.has(code)) {
      catalog.push({
        id: `cat-${cat.id}`,
        code: cat.code,
        name: cat.name,
        nameAr: cat.nameAr,
        department: cat.department || 'other',
        categoryId: cat.id,
        categoryCode: cat.code,
        categoryName: cat.name,
        categoryTitle: cat.reportTitle || cat.name,
        testDefinitionId: null,
        parametersSummary: `يشمل: ${cat.tests
          .map((t) => t.nameAr || t.name)
          .slice(0, 4)
          .join(', ')}${cat.tests.length > 4 ? ` +${cat.tests.length - 4}` : ''} (${cat.tests.length} عنصر)`,
        parametersCount: cat.tests.length,
        price: cat.tests.reduce((s, t) => s + (t.price || 0), 0) || 50,
      });
      return;
    }

    if (code === 'CULTURE') {
      const namedCultures = cat.tests.filter((t) => /^CULT_1\d{2}$/i.test(t.code));
      const sourceList = namedCultures.length > 0 ? namedCultures : cat.tests;
      sourceList.forEach((t) => {
        catalog.push({
          id: `test-culture-${t.id}`,
          code: t.code,
          name: t.name,
          nameAr: t.nameAr || t.name,
          department: cat.department || 'microbiology',
          categoryId: cat.id,
          categoryCode: cat.code,
          categoryName: cat.name,
          categoryTitle: cat.reportTitle || 'MICROBIOLOGY REPORT',
          testDefinitionId: t.id,
          parametersSummary: `مزرعة وحساسية للمضادات الحيوية — ${t.nameAr || t.name}`,
          parametersCount: 1,
          price: t.price || 180,
        });
      });
      return;
    }

    if (code === 'COAG') {
      const ptTests = cat.tests.filter((t) => PT_PANEL_CODES.has(t.code.toUpperCase()));
      if (ptTests.length > 0) {
        catalog.push({
          id: `test-coag-pt-${cat.id}`,
          code: 'PT',
          name: 'Prothrombin Time (PT, Conc & INR)',
          nameAr: 'زمن البروثرومبين والتركيز والسيولة (PT & INR)',
          department: cat.department || 'hematology',
          categoryId: cat.id,
          categoryCode: cat.code,
          categoryName: cat.name,
          categoryTitle: cat.reportTitle || 'COAGULATION PROFILE',
          testParameterIds: ptTests.map((t) => t.id),
          parametersSummary: `يشمل: PT Patient, PT Control (13s), Concentration %, INR (${ptTests.length} عناصر)`,
          parametersCount: ptTests.length,
          price: 70,
        });
      }

      cat.tests
        .filter((t) => !PT_PANEL_CODES.has(t.code.toUpperCase()))
        .forEach((t) => {
          catalog.push({
            id: `test-coag-${t.id}`,
            code: t.code,
            name: t.name,
            nameAr: t.nameAr || t.name,
            department: cat.department || 'hematology',
            categoryId: cat.id,
            categoryCode: cat.code,
            categoryName: cat.name,
            categoryTitle: cat.reportTitle || 'COAGULATION PROFILE',
            testDefinitionId: t.id,
            parametersSummary: `فحص ${t.nameAr || t.name}`,
            parametersCount: 1,
            price: t.price || 60,
          });
        });
      return;
    }

    cat.tests.forEach((t) => {
      catalog.push({
        id: `test-${cat.code}-${t.id}`,
        code: t.code,
        name: t.name,
        nameAr: t.nameAr || t.name,
        department: cat.department || 'other',
        categoryId: cat.id,
        categoryCode: cat.code,
        categoryName: cat.name,
        categoryTitle: cat.reportTitle || cat.name,
        testDefinitionId: t.id,
        parametersSummary: `فحص ${t.nameAr || t.name} (${cat.nameAr || cat.name})`,
        parametersCount: 1,
        price: t.price || 50,
      });
    });
  });

  return catalog;
}

export function resolveCustomPanelTests(
  panel: CustomPanelItem,
  catalog: ClinicalTest[]
): ClinicalTest[] {
  let testCodes: string[] = [];
  try {
    testCodes = JSON.parse(panel.testCodes || '[]');
  } catch {}

  let catIds: string[] = [];
  try {
    catIds = JSON.parse(panel.categoryIds || '[]');
  } catch {}

  const results: ClinicalTest[] = [];

  if (testCodes.length > 0) {
    testCodes.forEach((code) => {
      const uCode = code.toUpperCase();

      if (MULTI_PARAMETER_CATEGORY_CODES.has(uCode)) {
        const catTest = catalog.find(
          (c) => c.categoryCode.toUpperCase() === uCode && c.testDefinitionId === null
        );
        if (catTest && !results.some((r) => r.id === catTest.id)) results.push(catTest);
        return;
      }

      if (uCode === 'CULTURE') {
        const cultFallback =
          catalog.find((c) => c.code.toUpperCase() === 'CULT_100') ||
          catalog.find((c) => c.categoryCode.toUpperCase() === 'CULTURE');
        if (cultFallback && !results.some((r) => r.id === cultFallback.id)) {
          results.push(cultFallback);
        }
        return;
      }

      if (uCode === 'PT' || PT_PANEL_CODES.has(uCode)) {
        const ptTest = catalog.find((c) => c.code === 'PT');
        if (ptTest && !results.some((r) => r.id === ptTest.id)) results.push(ptTest);
        return;
      }

      const match = catalog.find((c) => c.code.toUpperCase() === uCode);
      if (match && !results.some((r) => r.id === match.id)) {
        results.push(match);
      }
    });
  } else if (catIds.length > 0) {
    catIds.forEach((catIdOrCode) => {
      const matchingTests = catalog.filter(
        (c) => c.categoryId === catIdOrCode || c.categoryCode === catIdOrCode
      );
      matchingTests.forEach((t) => {
        if (!results.some((r) => r.id === t.id)) results.push(t);
      });
    });
  }

  return results;
}

export function isClinicalTestInOrder(
  item: ClinicalTest,
  orderTests: Array<{ categoryId: string; testDefinitionId?: string | null }>
): boolean {
  const hasWholeCategory = orderTests.some(
    (ot) => ot.categoryId === item.categoryId && !ot.testDefinitionId
  );
  if (hasWholeCategory) return true;

  if (item.testParameterIds && item.testParameterIds.length > 0) {
    return item.testParameterIds.every((pid) =>
      orderTests.some((ot) => ot.testDefinitionId === pid)
    );
  }

  if (item.testDefinitionId) {
    return orderTests.some((ot) => ot.testDefinitionId === item.testDefinitionId);
  }

  return false;
}
