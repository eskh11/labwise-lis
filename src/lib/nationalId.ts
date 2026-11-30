// Egyptian National ID (14 digits) Parser & Decoder

export interface DecodedNationalId {
  isValid: boolean;
  birthDate?: string; // YYYY-MM-DD
  birthDateFormatted?: string; // DD/MM/YYYY
  ageYears?: number;
  gender?: 'male' | 'female';
  genderAr?: string;
  governorate?: string;
  raw: string;
}

const GOVERNORATES: Record<string, string> = {
  '01': 'القاهرة',
  '02': 'الإسكندرية',
  '03': 'بورسعيد',
  '04': 'السويس',
  '11': 'دمياط',
  '12': 'الدقهلية',
  '13': 'الشرقية',
  '14': 'القليوبية',
  '15': 'كفر الشيخ',
  '16': 'الغربية',
  '17': 'المنوفية',
  '18': 'البحيرة',
  '19': 'الإسماعيلية',
  '21': 'الجيزة',
  '22': 'بني سويف',
  '23': 'الفيوم',
  '24': 'المنيا',
  '25': 'أسيوط',
  '26': 'سوهاج',
  '27': 'قنا',
  '28': 'أسوان',
  '29': 'الأقصر',
  '31': 'البحر الأحمر',
  '32': 'الوادي الجديد',
  '33': 'مطروح',
  '34': 'شمال سيناء',
  '35': 'جنوب سيناء',
  '88': 'خارج الجمهورية',
};

export function decodeEgyptianNationalId(id: string): DecodedNationalId {
  const clean = id.trim().replace(/\D/g, '');

  if (clean.length !== 14) {
    return { isValid: false, raw: id };
  }

  const centuryCode = clean.charAt(0);
  if (centuryCode !== '2' && centuryCode !== '3') {
    return { isValid: false, raw: id };
  }

  const century = centuryCode === '2' ? 1900 : 2000;
  const yearDigits = parseInt(clean.substring(1, 3), 10);
  const birthYear = century + yearDigits;
  const birthMonth = parseInt(clean.substring(3, 5), 10);
  const birthDay = parseInt(clean.substring(5, 7), 10);

  if (birthMonth < 1 || birthMonth > 12 || birthDay < 1 || birthDay > 31) {
    return { isValid: false, raw: id };
  }

  const govCode = clean.substring(7, 9);
  const governorate = GOVERNORATES[govCode] || 'غير محدد';

  // Digit 13 (index 12) determines gender
  const genderDigit = parseInt(clean.charAt(12), 10);
  const isMale = genderDigit % 2 !== 0;
  const gender: 'male' | 'female' = isMale ? 'male' : 'female';
  const genderAr = isMale ? 'ذكر' : 'أنثى';

  // Calculate age
  const today = new Date();
  const birthDate = new Date(birthYear, birthMonth - 1, birthDay);
  let age = today.getFullYear() - birthYear;
  const monthDiff = today.getMonth() - (birthMonth - 1);
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDay)) {
    age--;
  }

  const monthPadded = String(birthMonth).padStart(2, '0');
  const dayPadded = String(birthDay).padStart(2, '0');

  return {
    isValid: true,
    birthDate: `${birthYear}-${monthPadded}-${dayPadded}`,
    birthDateFormatted: `${dayPadded}/${monthPadded}/${birthYear}`,
    ageYears: age >= 0 ? age : 0,
    gender,
    genderAr,
    governorate,
    raw: clean,
  };
}
