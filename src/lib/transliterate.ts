// LabWise - Arabic to English Phonetic Transliteration Engine
// Specifically optimized for Egyptian naming conventions, compound names, and medical records.

const COMMON_NAMES: Record<string, string> = {
  // Common Egyptian Male Names
  'محمد': 'Mohamed',
  'أحمد': 'Ahmed',
  'احمد': 'Ahmed',
  'محمود': 'Mahmoud',
  'إبراهيم': 'Ibrahim',
  'ابراهيم': 'Ibrahim',
  'علي': 'Ali',
  'حسن': 'Hassan',
  'حسين': 'Hussein',
  'مصطفى': 'Moustafa',
  'مصطفي': 'Moustafa',
  'عمر': 'Omar',
  'عمرو': 'Amr',
  'يوسف': 'Youssef',
  'خالد': 'Khaled',
  'طارق': 'Tarek',
  'ياسر': 'Yasser',
  'هشام': 'Hesham',
  'شريف': 'Sherif',
  'عصام': 'Essam',
  'حسام': 'Hossam',
  'عادل': 'Adel',
  'أشرف': 'Ashraf',
  'اشرف': 'Ashraf',
  'عاطف': 'Atef',
  'مجدي': 'Magdy',
  'مدحت': 'Medhat',
  'أيمن': 'Ayman',
  'ايمن': 'Ayman',
  'وليد': 'Waleed',
  'كريم': 'Karim',
  'رامي': 'Ramy',
  'هاني': 'Hany',
  'سامح': 'Sameh',
  'وائل': 'Wael',
  'علاء': 'Alaa',
  'سيد': 'Sayed',
  'جمال': 'Gamal',
  'كمال': 'Kamal',
  'صلاح': 'Salah',
  'سامي': 'Samy',
  'عماد': 'Emad',
  'سعيد': 'Saeed',
  'صابر': 'Saber',
  'مختار': 'Mokhtar',
  'سمير': 'Samir',
  'حمدي': 'Hamdy',
  'فتحي': 'Fathy',
  'شوقي': 'Shawky',
  'فاروق': 'Farouk',
  'رضا': 'Reda',
  'شعبان': 'Shaaban',
  'رمضان': 'Ramadan',
  'تامر': 'Tamer',
  'إسلام': 'Eslam',
  'اسلام': 'Eslam',
  'هيثم': 'Haitham',
  'أكرم': 'Akram',
  'اكرم': 'Akram',
  'مروان': 'Marwan',
  'زياد': 'Ziad',
  'معتز': 'Moataz',
  'حاتم': 'Hatem',
  'ماجد': 'Maged',
  'باسم': 'Bassem',
  'حازم': 'Hazem',
  'يحيى': 'Yehia',
  'يحيي': 'Yehia',
  'زكريا': 'Zakaria',
  'سليمان': 'Soliman',
  'داود': 'Dawood',
  'عثمان': 'Osman',
  'بلال': 'Belal',
  'حمزة': 'Hamza',
  'حمزه': 'Hamza',
  'أنس': 'Anas',
  'فارس': 'Fares',
  'مالك': 'Malek',
  'يونس': 'Younis',

  // Coptic Christian Egyptian Names
  'مينا': 'Mina',
  'جرجس': 'Girgis',
  'بيشوي': 'Bishoy',
  'كيرلس': 'Kyrillos',
  'شنودة': 'Shenouda',
  'شنوده': 'Shenouda',
  'ميشيل': 'Michel',
  'بولا': 'Paula',
  'ابرام': 'Ebram',
  'إبرام': 'Ebram',
  'مكاريوس': 'Makarios',
  'مرقص': 'Morcos',
  'مرقس': 'Morcos',
  'فادي': 'Fady',
  'ريمون': 'Raymond',
  'اندرو': 'Andrew',
  'أندرو': 'Andrew',
  'مايكل': 'Michael',
  'بيتر': 'Peter',
  'جورج': 'George',
  'نادر': 'Nader',

  // Common Egyptian Female Names
  'فاطمة': 'Fatma',
  'فاطمه': 'Fatma',
  'مريم': 'Mariam',
  'سارة': 'Sarah',
  'ساره': 'Sarah',
  'منى': 'Mona',
  'مني': 'Mona',
  'نورهان': 'Nourhan',
  'آية': 'Aya',
  'ايه': 'Aya',
  'هدى': 'Hoda',
  'هدي': 'Hoda',
  'دعاء': 'Doaa',
  'إيمان': 'Eman',
  'ايمان': 'Eman',
  'أسماء': 'Asmaa',
  'اسماء': 'Asmaa',
  'شيماء': 'Shaimaa',
  'ريهام': 'Reham',
  'نهى': 'Noha',
  'نهي': 'Noha',
  'ياسمين': 'Yasmine',
  'رانيا': 'Rania',
  'دينا': 'Dina',
  'هبة': 'Heba',
  'هبه': 'Heba',
  'نادية': 'Nadia',
  'ناديه': 'Nadia',
  'سلوى': 'Salwa',
  'سلوي': 'Salwa',
  'زينب': 'Zeinab',
  'وفاء': 'Wafaa',
  'أميرة': 'Amira',
  'اميرة': 'Amira',
  'اميره': 'Amira',
  'مروة': 'Marwa',
  'مروه': 'Marwa',
  'عبير': 'Abeer',
  'منال': 'Manal',
  'سهام': 'Seham',
  'نجلاء': 'Naglaa',
  'حنان': 'Hanan',
  'مي': 'Mai',
  'مى': 'Mai',
  'ندى': 'Nada',
  'ندي': 'Nada',
  'سلمى': 'Salma',
  'سلمي': 'Salma',
  'شهد': 'Shahd',
  'جنى': 'Jana',
  'جني': 'Jana',
  'مارينا': 'Marina',
  'كريستين': 'Christine',
  'مارتينا': 'Martina',
  'مونيكا': 'Monica',
};

const COMPOUND_PREFIXES: Record<string, string> = {
  'عبد الرحمن': 'Abdelrahman',
  'عبدالرحمن': 'Abdelrahman',
  'عبد الله': 'Abdallah',
  'عبدالله': 'Abdallah',
  'عبد العزيز': 'Abdelaziz',
  'عبدالعزيز': 'Abdelaziz',
  'عبد الفتاح': 'Abdelfattah',
  'عبدالفتاح': 'Abdelfattah',
  'عبد الحميد': 'Abdelhamid',
  'عبدالحميد': 'Abdelhamid',
  'عبد المجيد': 'Abdelmagid',
  'عبدالمجيد': 'Abdelmagid',
  'عبد السلام': 'Abdelsalam',
  'عبدالسلام': 'Abdelsalam',
  'عبد اللطيف': 'Abdellatif',
  'عبداللطيف': 'Abdellatif',
  'عبد العليم': 'Abdelalim',
  'عبدالعليم': 'Abdelalim',
  'عبد القادر': 'Abdelkader',
  'عبدالقادر': 'Abdelkader',
  'عبد الستار': 'Abdelsettar',
  'عبدالستار': 'Abdelsettar',
  'عبد الرازق': 'Abdelrazek',
  'عبدالرازق': 'Abdelrazek',
  'عبد العظيم': 'Abdelazeem',
  'عبدالعظيم': 'Abdelazeem',
  'عبد المنعم': 'Abdelmoneim',
  'عبدالمنعم': 'Abdelmoneim',
  'عبد الرؤوف': 'Abdelraouf',
  'عبدالرؤوف': 'Abdelraouf',
  'عبد الوهاب': 'Abdelwahab',
  'عبدالوهاب': 'Abdelwahab',
  'عبد الناصر': 'Abdelnasser',
  'عبدالناصر': 'Abdelnasser',
  'سيف الدين': 'Seif Eldin',
  'سيفالدين': 'Seif Eldin',
  'حسام الدين': 'Hossam Eldin',
  'نور الدين': 'Nour Eldin',
  'بهاء الدين': 'Bahaa Eldin',
  'جمال الدين': 'Gamal Eldin',
  'ضياء الدين': 'Diaa Eldin',
  'أبو بكر': 'Abou Bakr',
  'ابو بكر': 'Abou Bakr',
  'ابوبكر': 'Abou Bakr',
};

// Fallback letter-by-letter transliteration map
const LETTER_MAP: Record<string, string> = {
  'ا': 'a',
  'أ': 'a',
  'إ': 'e',
  'آ': 'aa',
  'ء': 'a',
  'ئ': 'e',
  'ؤ': 'o',
  'ب': 'b',
  'ت': 't',
  'ث': 'th',
  'ج': 'g', // Egyptian pronunciation typically 'g'
  'ح': 'h',
  'خ': 'kh',
  'د': 'd',
  'ذ': 'th',
  'ر': 'r',
  'ز': 'z',
  'س': 's',
  'ش': 'sh',
  'ص': 's',
  'ض': 'd',
  'ط': 't',
  'ظ': 'z',
  'ع': 'a',
  'غ': 'gh',
  'ف': 'f',
  'ق': 'k',
  'ك': 'k',
  'ل': 'l',
  'م': 'm',
  'ن': 'n',
  'ه': 'h',
  'و': 'w',
  'ي': 'y',
  'ى': 'a',
  'ة': 'a',
};

export function phoneticTransliterateSingleWord(word: string): string {
  const clean = word.trim();
  if (!clean) return '';

  // Direct dictionary hit
  if (COMMON_NAMES[clean]) {
    return COMMON_NAMES[clean];
  }

  // Handle 'ال' prefix (e.g. البدري -> El-Badry)
  if (clean.startsWith('ال') && clean.length > 3) {
    const root = clean.slice(2);
    if (COMMON_NAMES[root]) {
      return `El-${COMMON_NAMES[root]}`;
    }
  }

  // Letter by letter with common Arabic dipthongs & endings
  let out = '';
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    // Check double letters or special combinations
    if (ch === 'و' && i > 0 && i < clean.length - 1) {
      out += 'ou';
    } else if (ch === 'ي' && i === clean.length - 1) {
      out += 'y';
    } else if (ch === 'ة' && i === clean.length - 1) {
      out += 'a';
    } else if (LETTER_MAP[ch]) {
      out += LETTER_MAP[ch];
    } else if (/[a-zA-Z0-9]/.test(ch)) {
      out += ch;
    }
  }

  // Capitalize first letter
  if (out.length > 0) {
    return out.charAt(0).toUpperCase() + out.slice(1).toLowerCase();
  }
  return clean;
}

export function transliterateArabicName(fullNameAr: string): string {
  if (!fullNameAr || !fullNameAr.trim()) return '';

  let normalized = fullNameAr.trim().replace(/\s+/g, ' ');

  // Check compound prefixes first
  for (const [arPrefix, enPrefix] of Object.entries(COMPOUND_PREFIXES)) {
    if (normalized.includes(arPrefix)) {
      normalized = normalized.split(arPrefix).join(`__${enPrefix}__`);
    }
  }

  const parts = normalized.split(' ');
  const resultParts: string[] = [];

  for (const part of parts) {
    if (part.startsWith('__') && part.endsWith('__')) {
      resultParts.push(part.replace(/__/g, ''));
    } else {
      resultParts.push(phoneticTransliterateSingleWord(part));
    }
  }

  return resultParts.filter(Boolean).join(' ');
}
