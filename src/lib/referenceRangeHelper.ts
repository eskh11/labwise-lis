export interface ReferenceRangeLike {
  id?: string;
  gender?: string | null;
  ageMin?: number | null;
  ageMax?: number | null;
  ageUnit?: string | null;
  lowValue?: number | null;
  highValue?: number | null;
  criticalLow?: number | null;
  criticalHigh?: number | null;
  normalText?: string | null;
  displayText?: string | null;
}

function toDays(val: number, unit?: string | null): number {
  const u = String(unit || 'years').toLowerCase();
  if (u.startsWith('day')) return val;
  if (u.startsWith('mon')) return val * 30.4375;
  return val * 365.25;
}

/**
 * Selects the best matching ReferenceRange for a patient's gender & age
 * (handling newborn days, infant months, pediatric & adult age brackets cleanly).
 */
export function selectMatchingReferenceRange<T extends ReferenceRangeLike>(
  referenceRanges: T[] | undefined | null,
  gender?: string | null,
  ageYears?: number | null,
  ageValue?: number | null,
  ageUnit?: string | null
): T | undefined {
  if (!referenceRanges || referenceRanges.length === 0) return undefined;

  const normGender = String(gender || 'both').toLowerCase();
  const effectiveGender =
    normGender === 'male' || normGender === 'm'
      ? 'male'
      : normGender === 'female' || normGender === 'f'
      ? 'female'
      : 'both';

  const hasExactAgeValue =
    ageValue !== null && ageValue !== undefined && !Number.isNaN(Number(ageValue));
  const hasAge =
    hasExactAgeValue ||
    (ageYears !== null && ageYears !== undefined && !Number.isNaN(Number(ageYears)));
  // When age is omitted on a patient chart, treat as adult (30y) rather than newborn (0d)
  const patientDays = hasExactAgeValue
    ? Math.max(0, toDays(Number(ageValue), ageUnit || 'years'))
    : hasAge
    ? Math.max(0, Number(ageYears) * 365.25)
    : 30 * 365.25;

  const scored = referenceRanges
    .map((r) => {
      const rg = String(r.gender || 'both').toLowerCase();
      const genderExact = rg === effectiveGender;
      const genderMatch = genderExact || rg === 'both';
      if (!genderMatch) return null;

      const minDays = toDays(r.ageMin ?? 0, r.ageUnit);
      const maxDays = toDays(r.ageMax ?? 120, r.ageUnit);
      const ageInBracket = patientDays >= minDays && patientDays <= maxDays;
      const span = Math.max(1, maxDays - minDays);

      // Priority: ageInBracket > genderExact > narrower age span
      const score =
        (ageInBracket ? 1_000_000 : 0) +
        (genderExact ? 100_000 : 0) -
        Math.min(90_000, span / 2);

      return { range: r, score };
    })
    .filter((x): x is { range: T; score: number } => Boolean(x));

  if (scored.length === 0) {
    return referenceRanges[0];
  }
  scored.sort((a, b) => b.score - a.score);
  return scored[0].range;
}

export function evaluateResultFlag(
  test: {
    resultType?: string | null;
    referenceRanges?: ReferenceRangeLike[] | null;
  },
  valStr: string,
  gender?: string | null,
  ageYears?: number | null,
  ageValue?: number | null,
  ageUnit?: string | null
): string {
  const trimmed = String(valStr || '').trim();
  if (!trimmed) return 'normal';

  if (test.resultType !== 'numeric') {
    const lower = trimmed.toLowerCase();
    const isNonReactive =
      lower.includes('non-reactive') ||
      lower.includes('non reactive') ||
      lower.includes('nonreactive');
    const isNegative =
      lower.includes('negative') ||
      lower.includes('not detected') ||
      lower.includes('absent') ||
      lower.includes('normal') ||
      lower.includes('compatible') && !lower.includes('incompatible');

    if (isNonReactive || isNegative) {
      return 'normal';
    }

    if (
      lower.includes('positive') ||
      lower.includes('reactive') ||
      lower.includes('detected') ||
      lower.includes('equivocal') ||
      lower.includes('borderline') ||
      lower.includes('incompatible') ||
      lower.includes('deficient')
    ) {
      return 'high';
    }
    return 'normal';
  }

  // Support qualitative+numeric strings like "Weak Positive (1.85)" on numeric-typed tests (e.g. HBsAb / TORCH IgG)
  const lowerTrimmed = trimmed.toLowerCase();
  if (
    lowerTrimmed.startsWith('negative') ||
    lowerTrimmed.startsWith('non-reactive') ||
    lowerTrimmed.startsWith('non reactive')
  ) {
    return 'normal';
  }
  if (
    lowerTrimmed.startsWith('positive') ||
    lowerTrimmed.startsWith('weak positive') ||
    lowerTrimmed.startsWith('strong positive') ||
    lowerTrimmed.startsWith('reactive') ||
    lowerTrimmed.startsWith('equivocal')
  ) {
    return 'high';
  }

  const val = parseFloat(trimmed);
  if (Number.isNaN(val)) return 'normal';

  const range = selectMatchingReferenceRange(
    test.referenceRanges,
    gender,
    ageYears,
    ageValue,
    ageUnit
  );
  if (!range) return 'normal';

  if (range.criticalLow !== null && range.criticalLow !== undefined && val <= range.criticalLow) {
    return 'critical_low';
  }
  if (range.criticalHigh !== null && range.criticalHigh !== undefined && val >= range.criticalHigh) {
    return 'critical_high';
  }

  if (range.lowValue !== null && range.lowValue !== undefined && range.lowValue > 0 && val <= range.lowValue * 0.5) {
    return 'critical_low';
  }
  if (range.highValue !== null && range.highValue !== undefined && range.highValue > 0 && val >= range.highValue * 2.5) {
    return 'critical_high';
  }

  if (range.lowValue !== null && range.lowValue !== undefined && val < range.lowValue) {
    return 'low';
  }
  if (range.highValue !== null && range.highValue !== undefined && val > range.highValue) {
    return 'high';
  }
  return 'normal';
}
