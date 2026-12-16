export type AgeUnit = 'years' | 'months' | 'days';

export interface PatientAgeLike {
  ageYears?: number | null;
  ageValue?: number | null;
  ageUnit?: string | null;
}

export function normalizeAgeUnit(unit?: string | null): AgeUnit {
  const u = String(unit || '').trim().toLowerCase();
  if (u === 'days' || u === 'day') return 'days';
  if (u === 'months' || u === 'month') return 'months';
  return 'years';
}

export function getPatientAgeInputParts(patient?: PatientAgeLike | null): {
  ageValueStr: string;
  ageUnit: AgeUnit;
} {
  if (!patient) return { ageValueStr: '', ageUnit: 'years' };
  const unit = normalizeAgeUnit(patient.ageUnit);
  const rawVal =
    patient.ageValue !== null && patient.ageValue !== undefined
      ? patient.ageValue
      : patient.ageYears;
  return {
    ageValueStr: rawVal !== null && rawVal !== undefined ? String(rawVal) : '',
    ageUnit: rawVal === null || rawVal === undefined ? 'years' : unit,
  };
}

export function computeNormalizedAgeFields(
  rawValue: unknown,
  rawUnit?: unknown
): { ageValue: number; ageUnit: AgeUnit; ageYears: number } | null {
  const str = rawValue === null || rawValue === undefined ? '' : String(rawValue).trim();
  if (!str) return null;
  const num = Number(str);
  if (!Number.isFinite(num) || num < 0) return null;

  const val = Math.trunc(num);
  const unit = normalizeAgeUnit(typeof rawUnit === 'string' ? rawUnit : 'years');

  if (unit === 'days' && val > 3650) return null;
  if (unit === 'months' && val > 240) return null;
  if (unit === 'years' && val > 125) return null;

  const ageYears =
    unit === 'days' ? 0 : unit === 'months' ? Math.floor(val / 12) : val;

  return { ageValue: val, ageUnit: unit, ageYears };
}

export function getPatientAgeInDays(patient?: PatientAgeLike | null): number | null {
  if (!patient) return null;
  if (patient.ageValue !== null && patient.ageValue !== undefined) {
    const unit = normalizeAgeUnit(patient.ageUnit);
    if (unit === 'days') return Math.max(0, patient.ageValue);
    if (unit === 'months') return Math.max(0, patient.ageValue * 30.4375);
    return Math.max(0, patient.ageValue * 365.25);
  }
  if (patient.ageYears !== null && patient.ageYears !== undefined) {
    return Math.max(0, patient.ageYears * 365.25);
  }
  return null;
}

export function isPatientChild(patient?: PatientAgeLike | null, maxYears = 12): boolean {
  const days = getPatientAgeInDays(patient);
  if (days === null) return false;
  return days < maxYears * 365.25;
}

export function getPatientAgeEnParts(patient?: PatientAgeLike | null): {
  numStr: string;
  unitStr: string;
  compactUnit: string;
} {
  if (!patient) return { numStr: '—', unitStr: '', compactUnit: '' };
  const hasAgeValue = patient.ageValue !== null && patient.ageValue !== undefined;
  const val = hasAgeValue ? patient.ageValue! : patient.ageYears;
  if (val === null || val === undefined) {
    return { numStr: '—', unitStr: '', compactUnit: '' };
  }
  const unit = hasAgeValue ? normalizeAgeUnit(patient.ageUnit) : 'years';
  if (unit === 'days') {
    return { numStr: String(val), unitStr: val === 1 ? 'Day' : 'Days', compactUnit: 'd' };
  }
  if (unit === 'months') {
    return { numStr: String(val), unitStr: val === 1 ? 'Month' : 'Months', compactUnit: 'm' };
  }
  return { numStr: String(val), unitStr: val === 1 ? 'Year' : 'Years', compactUnit: 'yrs' };
}

export function getPatientAgeDisplayEn(
  patient?: PatientAgeLike | null,
  compact = false
): string {
  const { numStr, unitStr, compactUnit } = getPatientAgeEnParts(patient);
  if (numStr === '—') return '—';
  return compact ? `${numStr} ${compactUnit}` : `${numStr} ${unitStr}`;
}

export function getPatientAgeDisplayAr(
  patient?: PatientAgeLike | null,
  compact = false
): string {
  if (!patient) return '—';
  const hasAgeValue = patient.ageValue !== null && patient.ageValue !== undefined;
  const val = hasAgeValue ? patient.ageValue! : patient.ageYears;
  if (val === null || val === undefined) return '—';
  const unit = hasAgeValue ? normalizeAgeUnit(patient.ageUnit) : 'years';

  if (compact) {
    if (unit === 'days') return `${val} ي`;
    if (unit === 'months') return `${val} ش`;
    return `${val} س`;
  }

  if (unit === 'days') return val === 1 ? 'يوم واحد' : val === 2 ? 'يومان' : val <= 10 ? `${val} أيام` : `${val} يوم`;
  if (unit === 'months') return val === 1 ? 'شهر واحد' : val === 2 ? 'شهران' : val <= 10 ? `${val} شهور` : `${val} شهر`;
  return val === 1 ? 'سنة واحدة' : val === 2 ? 'سنتان' : val <= 10 ? `${val} سنوات` : `${val} سنة`;
}
