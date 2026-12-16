/**
 * Shared RealLab-aligned test metadata, collection notes, department log grouping,
 * and print formatting utilities for Job Order, Patient Envelope, and Worklists.
 */
import { PT_PANEL_CODES } from '@/lib/clinicalCatalog';

export interface RealLabTestMeta {
  unit: string;
  collectionNotes: string;
  logGroup: string;
  shortName: string;
}

export interface PrintableWorkItem {
  id: string;
  testCode: string;
  categoryCode: string;
  categoryName: string;
  numericTestCode: number;
  testName: string;
  unit: string;
  collectionNotes: string;
  logGroup: string;
  resultValue: string;
  isCompleted: boolean;
  sortOrder: number;
}

const LOG_GROUP_LABELS: Record<string, string> = {
  CHEMISTRY: 'CHEMISTRY',
  HORMONES: 'HORMONES',
  HEMATOLOGY: 'HEMATOLOGY',
  MICROBIOLOGY: 'MICROBIOLOGY',
  IMMUNOLOGY: 'IMMUNOLOGY',
  SEROLOGY: 'SEROLOGY',
  VIROLOGY: 'VIROLOGY',
  BLOOD_BANK: 'BLOOD BANK',
  MOLECULAR: 'PCR / MOLECULAR',
  SPECIAL: 'SPECIAL',
};

export function getLogGroupLabel(groupKey: string): string {
  const key = groupKey.toUpperCase();
  return LOG_GROUP_LABELS[key] || groupKey.toUpperCase();
}

export function normalizeDepartmentToLogGroup(
  categoryCode?: string | null,
  department?: string | null,
  testCode?: string | null
): string {
  const cat = (categoryCode || '').toUpperCase();
  const dept = (department || '').toLowerCase();
  const tCode = (testCode || '').toUpperCase();

  // Ferritin is run on the hormones immunoassay line in the lab
  if (tCode.includes('FERRITIN')) {
    return 'HORMONES';
  }

  if (['THYROID', 'FERTILITY', 'INSULIN', 'SUPRARENAL', 'PREGNANCY'].includes(cat)) {
    return 'HORMONES';
  }
  if (['HEPATITIS', 'TORCH'].includes(cat)) return 'VIROLOGY';
  if (['WIDAL', 'BRUCELLA', 'HELICOBACTER', 'ANTIPHOSPHO', 'SEROLOGY'].includes(cat)) {
    return 'SEROLOGY';
  }
  if (['URINE', 'STOOL', 'SEMEN', 'SEMEN5', 'CULTURE', 'ZN', 'BILH', 'POSTCOIT', 'TUBERCULIN'].includes(cat)) {
    return 'MICROBIOLOGY';
  }
  if (['CBC', 'ESR', 'COAG', 'COFACTOR', 'HBELECTRO', 'BONEMAR', 'FMF'].includes(cat)) {
    return 'HEMATOLOGY';
  }
  if (['ABO', 'CROSS'].includes(cat)) return 'BLOOD_BANK';
  if (cat === 'MOLECULAR') return 'MOLECULAR';

  if (dept === 'endocrinology') return 'HORMONES';
  if (dept === 'hematology') return 'HEMATOLOGY';
  if (dept === 'biochemistry') return 'CHEMISTRY';
  if (dept === 'microbiology') return 'MICROBIOLOGY';
  if (dept === 'immunology') return 'IMMUNOLOGY';
  if (dept === 'blood_bank') return 'BLOOD_BANK';
  if (dept === 'molecular') return 'MOLECULAR';
  if (dept === 'special') return 'SPECIAL';
  return 'CHEMISTRY';
}

export function resolveRealLabTestMeta(input: {
  testCode?: string | null;
  testName?: string | null;
  categoryCode?: string | null;
  categoryName?: string | null;
  categoryDepartment?: string | null;
  sampleType?: string | null;
}): RealLabTestMeta {
  const code = (input.testCode || '').toUpperCase();
  const name = (input.testName || input.categoryName || '').trim();
  const upperName = name.toUpperCase();
  const catCode = (input.categoryCode || '').toUpperCase();
  const sample = (input.sampleType || '').toLowerCase();

  const logGroup = normalizeDepartmentToLogGroup(catCode, input.categoryDepartment, code);
  const shortName =
    name.replace(/\s*\([^)]*\)/g, '').replace(/\s*\[[^\]]*\]/g, '').trim() || name;

  // 1. Unit column (RealLab testtable.branch)
  let unit = logGroup === 'BLOOD_BANK' ? 'HEMATOLOGY' : logGroup;
  if (['CREAT', 'CREATININE', 'SGOT', 'SGPT', 'ALT', 'AST', 'BUN'].some((k) => code.includes(k))) {
    unit = 'Clinical Chemistry';
  } else if (logGroup === 'CHEMISTRY') {
    unit = 'CHEMISTRY';
  }

  // 2. Collection notes column (RealLab testtable.typeofsample)
  let collectionNotes = '1.0 ml. Serum';

  // Calculated indices / ratios have no extra blood draw
  if (
    code.includes('INDIRECT') ||
    code.includes('GLOBULIN') ||
    code.includes('AG_RATIO') ||
    code.includes('A_G') ||
    code.includes('VLDL') ||
    code.includes('NON_HDL') ||
    code.includes('MENTZER') ||
    code.includes('HOMA') ||
    code.includes('EGFR') ||
    code.includes('FREE_ANDROGEN') ||
    code.includes('COMMENT')
  ) {
    collectionNotes = 'Calculation';
  } else if (catCode === 'CBC') {
    collectionNotes = code === 'CBC' || upperName.includes('CBC') ? '' : '2.0 ml. EDTA blood';
  } else if (catCode === 'ESR' || code.includes('ESR')) {
    collectionNotes = 'Citrated Blood 0.4';
  } else if (catCode === 'COAG' || catCode === 'COFACTOR' || code.includes('PT') || code.includes('INR') || code.includes('DIMER')) {
    collectionNotes = 'Citrated Plasma';
  } else if (catCode === 'ABO' || catCode === 'CROSS' || catCode === 'HBELECTRO' || code === 'HBA1C') {
    collectionNotes = '2.0 ml. EDTA blood';
  } else if (catCode === 'ABG') {
    collectionNotes = '1.0 ml. Anaerobic blood';
  } else if (catCode === 'URINE' || catCode === 'URINE_ELEC' || catCode === 'ABUSE' || sample === 'urine') {
    collectionNotes = upperName.includes('24') ? '24 hrs. Urine' : 'Urine';
  } else if (catCode === 'STOOL' || catCode === 'BILH' || code.includes('CALPROTECTIN') || code.includes('OCCULT') || sample === 'stool') {
    collectionNotes = 'Stool';
  } else if (catCode === 'SEMEN' || catCode === 'SEMEN5' || sample === 'semen') {
    collectionNotes = 'Semen';
  } else if (catCode === 'CULTURE' || catCode === 'ZN') {
    collectionNotes = upperName.includes('URINE') ? 'Urine (Sterile)' : 'Special sterile bottles';
  } else if (catCode === 'CSF' || catCode === 'CSF_ELEC' || sample === 'csf') {
    collectionNotes = 'CSF';
  } else if (catCode === 'LIPIDS' || ['CHOL', 'TRIG', 'HDL', 'LDL', 'T_LIPIDS'].some((k) => code.includes(k))) {
    collectionNotes = '1.0 ml. Serum 12 hours Fasting';
  } else if (['ALT', 'SGPT', 'AST', 'SGOT', 'GGT', 'T_BIL', 'TBIL', 'D_BIL', 'DBIL', 'BILI'].some((k) => code.includes(k))) {
    collectionNotes = 'Serum 1.0 ml. Refrigerated';
  } else if (code === 'TP' || code === 'TOTAL_PROTEIN' || upperName.includes('TOTAL PROTEIN')) {
    collectionNotes = 'Serum 1.0 ml. Refrigerated. 6-8 hrs. fasting';
  } else if (code.includes('INSULIN')) {
    collectionNotes = '1.0 ml. fasting frozen serum';
  } else if (code.includes('AMMONIA') || code.includes('LACTATE')) {
    collectionNotes = '3.0 ml frozen heparinized plasma, avoid hemolysis';
  } else if (code.includes('PTH') || code.includes('ACTH') || code.includes('RENIN')) {
    collectionNotes = '2.0 ml. frozen EDTA plasma or serum';
  } else if (code.includes('VIT_D') || code.includes('VITD') || code.includes('B12') || code.includes('FOLATE')) {
    collectionNotes = '1.0 ml. frozen serum protected from light';
  } else if (sample === 'plasma') {
    collectionNotes = 'EDTA Plasma';
  } else if (catCode === 'STONE') {
    collectionNotes = 'Stone';
  } else if (catCode === 'TUBERCULIN') {
    collectionNotes = 'Intradermal PPD';
  }

  return { unit, collectionNotes, logGroup, shortName };
}

export function formatRealLabDate(value: Date | string): string {
  const d = typeof value === 'string' ? new Date(value) : value;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = String(d.getDate()).padStart(2, '0');
  return `${day}-${months[d.getMonth()]}-${d.getFullYear()}`;
}

export function formatRealLabNumericDate(value: Date | string): string {
  const d = typeof value === 'string' ? new Date(value) : value;
  const day = String(d.getDate()).padStart(2, '0');
  const mon = String(d.getMonth() + 1).padStart(2, '0');
  return `${day}-${mon}-${d.getFullYear()}`;
}

export function formatRealLabTime(value: Date | string): string {
  const d = typeof value === 'string' ? new Date(value) : value;
  let hours = d.getHours();
  const mins = String(d.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${hours}:${mins} ${ampm}`;
}

import { isPatientChild } from '@/lib/ageHelper';

export function formatRealLabHeaderTimestamp(value: Date | string = new Date()): string {
  const d = typeof value === 'string' ? new Date(value) : value;
  const weekday = d.toLocaleDateString('en-US', { weekday: 'long' });
  return `${weekday}, ${formatRealLabDate(d)}   ${formatRealLabTime(d)}`;
}

export function formatPatientArabicTitle(patient: {
  name: string;
  nameAr?: string | null;
  gender?: string | null;
  ageYears?: number | null;
  ageValue?: number | null;
  ageUnit?: string | null;
}): string {
  const raw = patient.nameAr?.trim() || patient.name?.trim() || 'مريض';
  if (
    raw.startsWith('السيد') ||
    raw.startsWith('السيدة') ||
    raw.startsWith('الطفل') ||
    raw.startsWith('الطفلة')
  ) {
    return raw;
  }
  const isFemale = patient.gender === 'female';
  const isChild = isPatientChild(patient, 12);
  const prefix = isFemale
    ? isChild
      ? 'الطفلة / '
      : 'السيدة / '
    : isChild
    ? 'الطفل / '
    : 'السيد / ';
  return `${prefix}${raw}`;
}

/**
 * Converts a LabWise order's requested tests into clean printable workpaper rows,
 * matching RealLab's Job Order & Workpaper semantics (individual tests OR single row for panels like CBC/Urine).
 */
export function buildOrderWorkItems(order: {
  orderTests: Array<{
    id: string;
    status: string;
    createdAt?: Date | string;
    category: {
      code: string;
      name: string;
      nameAr?: string | null;
      department: string;
      sortOrder?: number;
    };
    testDefinition?: {
      id: string;
      code: string;
      name: string;
      nameAr?: string | null;
      sampleType?: string | null;
      sortOrder?: number;
    } | null;
  }>;
  testResults?: Array<{
    testDefinitionId: string;
    resultValue: string;
  }>;
}): PrintableWorkItem[] {
  const resultByDefId = new Map<string, string>();
  for (const r of order.testResults || []) {
    if (r.testDefinitionId && r.resultValue?.trim()) {
      resultByDefId.set(r.testDefinitionId, r.resultValue.trim());
    }
  }

  const items: PrintableWorkItem[] = [];
  const seenKeys = new Set<string>();

  // Pre-aggregate bundled PT parameters (PT_PATIENT, PT_CONTROL, PT_CONC, INR)
  // so PT renders & counts as a single "PT" test (matching CBC panel behavior),
  // while individual chemistry/liver/hormone tests remain listed individually.
  const ptOrderTests = order.orderTests.filter(
    (ot) => ot.testDefinition && PT_PANEL_CODES.has(ot.testDefinition.code.toUpperCase())
  );
  let ptResultValue = '';
  let ptCompleted = false;
  if (ptOrderTests.length > 0) {
    let ptPatientVal = '';
    let ptInrVal = '';
    let firstPtVal = '';
    let ptPatientStatus = '';
    for (const ptOt of ptOrderTests) {
      const code = ptOt.testDefinition!.code.toUpperCase();
      const val = resultByDefId.get(ptOt.testDefinition!.id) || '';
      if (val && !firstPtVal) firstPtVal = val;
      if (code === 'PT_PATIENT') {
        ptPatientVal = val;
        ptPatientStatus = ptOt.status;
      } else if (code === 'INR') {
        ptInrVal = val;
      }
    }
    ptResultValue =
      ptPatientVal && ptInrVal
        ? `${ptPatientVal}s / INR ${ptInrVal}`
        : ptPatientVal || ptInrVal || firstPtVal || '';
    ptCompleted =
      ptPatientStatus === 'completed' ||
      ptPatientStatus === 'verified' ||
      Boolean(ptPatientVal) ||
      ptOrderTests.every((r) => r.status === 'completed' || r.status === 'verified') ||
      Boolean(firstPtVal);
  }

  order.orderTests.forEach((ot, idx) => {
    const td = ot.testDefinition;
    const cat = ot.category;
    const tdCodeUpper = (td?.code || '').toUpperCase();
    const isPtParam = Boolean(td && PT_PANEL_CODES.has(tdCodeUpper));

    const key = isPtParam ? 'coag:PT' : td ? `def:${td.id}` : `cat:${cat.code}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);

    const meta = resolveRealLabTestMeta({
      testCode: isPtParam ? 'PT' : td?.code || cat.code,
      testName: isPtParam ? 'PT' : td?.name || cat.name,
      categoryCode: cat.code,
      categoryName: cat.name,
      categoryDepartment: cat.department,
      sampleType: td?.sampleType,
    });

    if (isPtParam) {
      items.push({
        id: `pt-${ot.id}`,
        testCode: 'PT',
        categoryCode: cat.code,
        categoryName: cat.name,
        numericTestCode: (td?.sortOrder ?? idx + 1) + (cat.sortOrder ?? 0) * 100,
        testName: 'PT',
        unit: meta.unit,
        collectionNotes: meta.collectionNotes,
        logGroup: meta.logGroup,
        resultValue: ptResultValue,
        isCompleted: ptCompleted,
        sortOrder: (cat.sortOrder ?? 0) * 1000 + (td?.sortOrder ?? idx),
      });
      return;
    }

    const resultValue = td ? resultByDefId.get(td.id) || '' : '';
    const isCompleted =
      ot.status === 'completed' ||
      ot.status === 'verified' ||
      Boolean(resultValue);

    items.push({
      id: ot.id,
      testCode: td?.code || cat.code,
      categoryCode: cat.code,
      categoryName: cat.name,
      numericTestCode: (td?.sortOrder ?? idx + 1) + (cat.sortOrder ?? 0) * 100,
      testName: td ? td.name : cat.name,
      unit: meta.unit,
      collectionNotes: meta.collectionNotes,
      logGroup: meta.logGroup,
      resultValue,
      isCompleted,
      sortOrder: (cat.sortOrder ?? 0) * 1000 + (td?.sortOrder ?? idx),
    });
  });

  items.sort((a, b) => a.sortOrder - b.sortOrder);
  return items;
}
