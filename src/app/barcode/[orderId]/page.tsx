import React from 'react';
import prisma from '@/lib/prisma';
import { requireAuthenticatedPage } from '@/lib/auth';
import BarcodePrintClient, { type PreparedTubeLabel, type BarcodeOrderSummary } from './BarcodePrintClient';
import {
  buildCompactSpecimenBarcode,
  buildOrderFileBarcode,
  buildPatientFollowUpBarcode,
  generateCode128Svg,
} from '@/lib/barcode128';
import { getPatientAgeDisplayEn, isPatientChild } from '@/lib/ageHelper';

export const dynamic = 'force-dynamic';

interface TubeConfig {
  tubeName: string;
  specimenType: string;
  capColor: string;
  capHex: string;
  tintClass: string;
  capNameAr: string;
  tests: string;
  testList: string[];
  analyzer: string;
  barcodeSuffix: string;
}

export default async function BarcodePage({
  params,
}: {
  params: { orderId: string };
}) {
  await requireAuthenticatedPage();
  const order = await prisma.order.findUnique({
    where: { id: params.orderId },
    include: {
      patient: true,
      orderTests: {
        include: {
          category: true,
          testDefinition: true,
        },
      },
    },
  });

  if (!order) {
    return (
      <div className="text-center py-20 text-slate-500 font-sans">
        <h2 className="text-xl font-bold">Order not found (الطلب غير موجود)</h2>
      </div>
    );
  }

  // Load Saved Barcode Label Dimension Settings from Database
  const savedSettings = await prisma.labSetting.findMany({
    where: {
      key: {
        in: [
          'barcode_label_width',
          'barcode_label_height',
          'barcode_label_scale',
          'barcode_label_top_offset',
          'barcode_label_side_margin',
          'barcode_label_horizontal_offset',
        ],
      },
    },
  });
  const settingsMap = Object.fromEntries(savedSettings.map((s) => [s.key, s.value]));
  const initialWidth = parseInt(settingsMap.barcode_label_width || '40', 10);
  const initialHeight = parseInt(settingsMap.barcode_label_height || '25', 10);
  const parsedScale = parseInt(settingsMap.barcode_label_scale || '100', 10);
  const initialScale = Number.isFinite(parsedScale) && parsedScale >= 75 ? parsedScale : 100;
  const parsedTop = parseFloat(settingsMap.barcode_label_top_offset || '2.0');
  const initialTopOffset = Number.isFinite(parsedTop) && parsedTop >= 1.0 ? parsedTop : 2.0;
  const parsedSide = parseFloat(settingsMap.barcode_label_side_margin || '2.5');
  const initialSideMargin = Number.isFinite(parsedSide) && parsedSide >= 1.0 ? parsedSide : 2.5;
  const initialHorizontalOffset = parseFloat(settingsMap.barcode_label_horizontal_offset || '0');

  // 1. Calculate Daily Workstation Sequence Number (#1, #2, #3...)
  let dailySeqNumber = 1;
  const matchDaily = order.orderNumber.match(/OBR-\d{6}-(\d+)/);
  if (matchDaily && matchDaily[1]) {
    dailySeqNumber = parseInt(matchDaily[1], 10);
  } else {
    const orderDate = new Date(order.createdAt);
    const startOfDay = new Date(orderDate);
    startOfDay.setHours(0, 0, 0, 0);

    const countEarlier = await prisma.order.count({
      where: {
        createdAt: {
          gte: startOfDay,
          lte: order.createdAt,
        },
      },
    });
    dailySeqNumber = countEarlier || 1;
  }

  // 2. Format Date and Time: YYYY-MM-DD hh:mm A (compact and clean)
  const orderDate = new Date(order.createdAt);
  const pad = (n: number) => String(n).padStart(2, '0');
  const year = orderDate.getFullYear();
  const month = pad(orderDate.getMonth() + 1);
  const day = pad(orderDate.getDate());
  let hours = orderDate.getHours();
  const minutes = pad(orderDate.getMinutes());
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  const formattedDateTime = `${year}-${month}-${day} ${hours}:${minutes} ${ampm}`;

  // 3. Demographics (Gender - Age) e.g. Male-5 Years / Male-15 Days
  const genderStr = order.patient.gender === 'female' ? 'Female' : 'Male';
  const ageStr = getPatientAgeDisplayEn(order.patient);
  const demographicsStr = `${genderStr}-${ageStr}`;

  // 4. Arabic Title and Name: "الاسم بس بالعربي"
  const rawArabicName = order.patient.nameAr?.trim() || order.patient.name?.trim() || 'مريض';
  const isFemale = order.patient.gender === 'female';
  const isChild = isPatientChild(order.patient, 12);
  const titlePrefix = isFemale
    ? isChild
      ? 'الطفلة / '
      : 'السيدة / '
    : isChild
    ? 'الطفل / '
    : 'السيد / ';
  const fullArabicName =
    rawArabicName.startsWith('السيد') ||
    rawArabicName.startsWith('السيدة') ||
    rawArabicName.startsWith('الطفل') ||
    rawArabicName.startsWith('الطفلة')
      ? rawArabicName
      : `${titlePrefix}${rawArabicName}`;

  // 5. Insurance Number (الرقم التأميني)
  const insuranceDisplay = order.patient.insuranceNumber?.trim() || order.orderNumber;

  // 4. Map & Categorize requested tests into specific tubes
  // Helper to extract clean, concise, standard test names
  const SHORT_NAME_BY_CODE: Record<string, string> = {
    ALT: 'ALT',
    AST: 'AST',
    AST_ALT_RATIO: 'AST/ALT',
    T_BIL: 'T.Bil',
    D_BIL: 'D.Bil',
    I_BIL: 'I.Bil',
    ALB: 'Alb',
    ALP: 'ALP',
    T_PROT: 'T.Prot',
    A_G_RATIO: 'A/G',
    GGT: 'GGT',
    CREAT: 'Creat',
    UREA: 'Urea',
    BUN: 'BUN',
    URIC: 'U.A',
    EGFR: 'eGFR',
    FBG: 'FBG',
    FBS: 'FBG',
    PPBG: '2hPP',
    PPBS: '2hPP',
    RBS: 'RBS',
    HBA1C: 'HbA1c',
    CHOL: 'Chol',
    TRIG: 'TG',
    HDL: 'HDL',
    LDL: 'LDL',
    VLDL: 'VLDL',
    NON_HDL: 'Non-HDL',
    LIPID_RISK_1: 'Risk I',
    LIPID_RISK_2: 'Risk II',
    CA_TOT: 'Ca',
    CA_ION: 'Ca++',
    PHOS: 'Ph',
    NA: 'Na+',
    K: 'K+',
    CL: 'Cl-',
    TRACE_MAGNESIUM: 'Mg',
    IRON_SERUM: 'Iron',
    TIBC: 'TIBC',
    UIBC: 'UIBC',
    FERRITIN: 'Ferritin',
    LDH: 'LDH',
    CK_MB: 'CK-MB',
    TOTAL_CK: 'CPK',
    TROP_I: 'cTnI',
    PRO_BNP: 'proBNP',
    CRP: 'CRP',
    CRP_QUANT: 'CRP',
    CRP_HS: 'hs-CRP',
    ESR: 'ESR',
    ESR_1ST: 'ESR',
    ESR_2ND: 'ESR 2h',
    PT_PATIENT: 'PT/INR',
    PT_CONC: 'PT/INR',
    INR: 'INR',
    PTT: 'aPTT',
    D_DIMER: 'D-Dimer',
    TSH: 'TSH',
    TT3: 'T3',
    TT4: 'T4',
    FT3: 'FT3',
    FT4: 'FT4',
    PTH: 'PTH',
    VIT_D: 'Vit.D',
    VIT_B12: 'B12',
    FSH: 'FSH',
    LH: 'LH',
    PRL: 'PRL',
    E2: 'E2',
    TESTO: 'Testo',
    TESTO_FREE: 'Free Testo',
    BETA_HCG: 'b-HCG',
    AFP: 'AFP',
    CEA: 'CEA',
    CA_125: 'CA125',
    CA_153: 'CA15.3',
    CA_199: 'CA19.9',
    PSA_TOT: 'T.PSA',
    PSA_FREE: 'F.PSA',
    HBSAG: 'HBsAg',
    HCV_AB: 'HCV',
    HCV: 'HCV',
    HIV: 'HIV',
    ASO: 'ASO',
    ASOT: 'ASOT',
    RF: 'RF',
    RF_QUANT: 'RF',
    ANA: 'ANA',
    CBC: 'CBC',
    RETIC: 'Retics',
    AMYLASE: 'Amylase',
    LIPASE: 'Lipase',
    MICROALB: 'uAlb',
    RENAL_MICROALBUMIN: 'uAlb',
    RENAL_ACR: 'ACR',
    RENAL_CREAT_CLEARANCE: 'CrCl',
  };

  const getShortTestName = (ot: any): string => {
    if (ot.testDefinition) {
      const code = (ot.testDefinition.code || '').toUpperCase();
      if (SHORT_NAME_BY_CODE[code]) {
        return SHORT_NAME_BY_CODE[code];
      }
      const name = ot.testDefinition.name || '';

      if (code.includes('SODIUM')) return 'Na+';
      if (code.includes('POTASSIUM')) return 'K+';
      if (code.includes('CHLORIDE')) return 'Cl-';
      if (code.includes('CALCIUM')) return 'Ca';
      if (code.includes('SGPT')) return 'ALT';
      if (code.includes('SGOT')) return 'AST';
      if (code.includes('CREATININE')) return 'Creat';
      if (code.includes('URIC_ACID')) return 'U.A';
      if (code.includes('FASTING')) return 'FBG';
      if (code.includes('POSTPRANDIAL')) return '2hPP';
      if (code.includes('ALBUMIN')) return 'Alb';
      if (code.includes('BILIRUBIN')) return 'Bil';
      if (code.includes('ALKALINE')) return 'ALP';
      if (code.includes('CHOLESTEROL')) return 'Chol';
      if (code.includes('TRIGLYCERIDES')) return 'TG';
      if (code.includes('TROPONIN')) return 'cTnI';
      if (code.includes('CK_MB')) return 'CK-MB';
      if (code.includes('HCG')) return 'b-HCG';
      if (code.includes('HBS')) return 'HBsAg';
      if (code.includes('HCV')) return 'HCV';
      if (code.includes('HIV')) return 'HIV';
      if (code.includes('ASO')) return 'ASOT';
      if (code.includes('FILM') || code.includes('BLOOD_FILM')) return 'Film';
      if (code.includes('RETIC')) return 'Retics';
      if (code.includes('PT_')) return 'PT/INR';
      if (code.includes('APTT')) return 'aPTT';
      if (code.includes('DIMER')) return 'D-Dimer';

      return name.replace(/\s*\([^)]*\)/g, '').replace(/\s*\[[^\]]*\]/g, '').trim() || name;
    }

    // Whole Category
    const catCode = (ot.category.code || '').toUpperCase();
    if (catCode === 'CBC') return 'CBC';
    if (catCode === 'ESR') return 'ESR';
    if (catCode === 'ABO') return 'Blood Group';
    if (catCode === 'HBELECTRO') return 'Hb Electro';
    if (catCode === 'COAG') return 'PT & INR';
    if (catCode === 'LIVER') return 'Liver Function (LFT)';
    if (catCode === 'KIDNEY') return 'Kidney Function (KFT)';
    if (catCode === 'LIPIDS') return 'Lipid Profile';
    if (catCode === 'ELECTROLYTES') return 'Electrolytes';
    if (catCode === 'CARDIAC') return 'Cardiac Profile';
    if (catCode === 'GLUCOSE') return 'Blood Glucose';
    if (catCode === 'THYROID') return 'Thyroid Panel';
    if (catCode === 'FERTILITY') return 'Fertility Hormones';
    if (catCode === 'TUMORS') return 'Tumor Markers';
    if (catCode === 'HEPATITIS') return 'Viral Hepatitis';
    if (catCode === 'URINE') return 'Urinalysis';
    if (catCode === 'STOOL') return 'Stool Analysis';
    if (catCode === 'CULTURE') return 'Culture & Sensitivity';
    if (catCode === 'ABG') return 'ABG';

    return (
      ot.category.name.replace(/\s*\([^)]*\)/g, '').replace(/\s*\[[^\]]*\]/g, '').trim() ||
      ot.category.name
    );
  };

  // Tube Buckets
  const tubes: TubeConfig[] = [];

  // Group 1: Purple Cap - EDTA (Hematology)
  const edtaTests: string[] = [];
  const edtaCodes = ['CBC', 'ESR', 'ABO', 'HBELECTRO', 'FMF', 'BONEMAR'];

  // Group 2: Light Blue Cap - Sodium Citrate 3.2% (Coagulation)
  const coagTests: string[] = [];
  const coagCodes = ['COAG', 'COFACTOR'];

  // Group 3: Yellow Cap - Serum Gel / Plain (Chemistry ONLY)
  const chemTests: string[] = [];
  const chemCodes = [
    'LIVER',
    'KIDNEY',
    'LIPIDS',
    'ELECTROLYTES',
    'CARDIAC',
    'GLUCOSE',
    'SUGARCURVE',
    'IRON',
    'PANCREAS',
    'TRACE',
    'PROTELECTRO',
    'DRUGS',
    'RENALF',
  ];

  // Group 4: Red/Rose Cap - Hormones, Tumor Markers, Virology & Immunology (SEPARATE FROM CHEMISTRY)
  const immunoHormoneTests: string[] = [];
  const immunoCodes = [
    'THYROID',
    'FERTILITY',
    'INSULIN',
    'SUPRARENAL',
    'VITAMINS',
    'TUMORS',
    'HEPATITIS',
    'IMMUNOLOGY',
    'IMMUNOGLOB',
    'WIDAL',
    'BRUCELLA',
    'TORCH',
    'HELICOBACTER',
    'TUBERCULIN',
  ];

  // Group 5: Sterile Urine Container
  const urineTests: string[] = [];

  // Group 6: Stool Container
  const stoolTests: string[] = [];

  // Group 7: Microbiology Swab / Culture Media
  const cultureTests: string[] = [];

  // Group 8: Heparin Syringe (ABG)
  const abgTests: string[] = [];

  // Group 9: Semen Cup
  const semenTests: string[] = [];

  // Sort each test from orderTests into its respective bucket
  order.orderTests.forEach((ot: any) => {
    const catCode = (ot.category.code || '').toUpperCase();
    const testName = getShortTestName(ot);

    if (edtaCodes.includes(catCode)) {
      edtaTests.push(testName);
    } else if (coagCodes.includes(catCode)) {
      coagTests.push(testName);
    } else if (chemCodes.includes(catCode)) {
      chemTests.push(testName);
    } else if (immunoCodes.includes(catCode)) {
      immunoHormoneTests.push(testName);
    } else if (catCode === 'URINE' || catCode === 'ABUSE') {
      urineTests.push(testName);
    } else if (catCode === 'STOOL' || catCode === 'BILH') {
      stoolTests.push(testName);
    } else if (catCode === 'CULTURE' || catCode === 'ZN') {
      cultureTests.push(testName);
    } else if (catCode === 'ABG') {
      abgTests.push(testName);
    } else if (catCode === 'SEMEN' || catCode === 'SEMEN5') {
      semenTests.push(testName);
    } else {
      // Default to chemistry tube if uncategorized
      chemTests.push(testName);
    }
  });

  // Helper to deduplicate array while preserving order
  const dedupe = (arr: string[]) => Array.from(new Set(arr));

  // 1. EDTA Tube (Only if requested)
  if (edtaTests.length > 0) {
    const list = dedupe(edtaTests);
    tubes.push({
      tubeName: 'EDTA K3 (Purple Cap)',
      specimenType: 'EDTA',
      capColor: 'bg-purple-600',
      capHex: '#9333ea',
      tintClass: 'bg-purple-50 text-purple-800 border-purple-200',
      capNameAr: 'أنبوبة EDTA (غطاء بنفسجي)',
      tests: list.join(', '),
      testList: list,
      analyzer: 'Sysmex XN-550 / Celltac',
      barcodeSuffix: 'E',
    });
  }

  // 2. Coagulation Tube (Only if requested)
  if (coagTests.length > 0) {
    const list = dedupe(coagTests);
    tubes.push({
      tubeName: 'Sodium Citrate 3.2% (Light Blue)',
      specimenType: 'CITRATE',
      capColor: 'bg-sky-500',
      capHex: '#0ea5e9',
      tintClass: 'bg-sky-50 text-sky-800 border-sky-200',
      capNameAr: 'سترات صوديوم (غطاء أزرق)',
      tests: list.join(', '),
      testList: list,
      analyzer: 'Coagulation Workstation',
      barcodeSuffix: 'C',
    });
  }

  // 3. Chemistry Tube (Serum Gel / Plain - Yellow Cap)
  if (chemTests.length > 0) {
    const list = dedupe(chemTests);
    tubes.push({
      tubeName: 'Serum Gel (Chemistry)',
      specimenType: 'SERUM',
      capColor: 'bg-amber-500',
      capHex: '#f59e0b',
      tintClass: 'bg-amber-50 text-amber-800 border-amber-200',
      capNameAr: 'سيرم كيمياء الدم (غطاء أصفر)',
      tests: list.join(', '),
      testList: list,
      analyzer: 'Cobas c311 Chemistry',
      barcodeSuffix: 'CH',
    });
  }

  // 4. Hormones, Tumor Markers & Virology Tube (Red/Rose Cap) - SEPARATE FROM CHEMISTRY
  if (immunoHormoneTests.length > 0) {
    const list = dedupe(immunoHormoneTests);
    tubes.push({
      tubeName: 'Serum Gel (Hormones & Immuno)',
      specimenType: 'SERUM (IMMUNO)',
      capColor: 'bg-rose-600',
      capHex: '#e11d48',
      tintClass: 'bg-rose-50 text-rose-800 border-rose-200',
      capNameAr: 'سيرم هرمونات وفيروسات (غطاء أحمر)',
      tests: list.join(', '),
      testList: list,
      analyzer: 'Cobas e411 Immuno/Hormones',
      barcodeSuffix: 'IM',
    });
  }

  // 5. Urine Container
  if (urineTests.length > 0) {
    const list = dedupe(urineTests);
    tubes.push({
      tubeName: 'Sterile Urine Container',
      specimenType: 'URINE',
      capColor: 'bg-yellow-400',
      capHex: '#eab308',
      tintClass: 'bg-yellow-50 text-yellow-800 border-yellow-200',
      capNameAr: 'عبوة بول معقمة (أصفر)',
      tests: list.join(', '),
      testList: list,
      analyzer: 'Clinical Microscopy & Strip',
      barcodeSuffix: 'UR',
    });
  }

  // 6. Stool Container
  if (stoolTests.length > 0) {
    const list = dedupe(stoolTests);
    tubes.push({
      tubeName: 'Stool Container with Spoon',
      specimenType: 'STOOL',
      capColor: 'bg-amber-800',
      capHex: '#92400e',
      tintClass: 'bg-orange-50 text-orange-900 border-orange-200',
      capNameAr: 'عبوة براز (بني)',
      tests: list.join(', '),
      testList: list,
      analyzer: 'Parasitology Workstation',
      barcodeSuffix: 'ST',
    });
  }

  // 7. Microbiology Swab / Culture Media
  if (cultureTests.length > 0) {
    const list = dedupe(cultureTests);
    tubes.push({
      tubeName: 'Microbiology Swab / Culture Media',
      specimenType: 'CULTURE',
      capColor: 'bg-pink-600',
      capHex: '#db2777',
      tintClass: 'bg-pink-50 text-pink-800 border-pink-200',
      capNameAr: 'مسحة / مزرعة ميكروبيولوجي (وردي)',
      tests: list.join(', '),
      testList: list,
      analyzer: 'Microbiology Incubator',
      barcodeSuffix: 'MB',
    });
  }

  // 8. ABG Heparin Syringe
  if (abgTests.length > 0) {
    const list = dedupe(abgTests);
    tubes.push({
      tubeName: 'Heparinized Syringe (Arterial)',
      specimenType: 'ABG',
      capColor: 'bg-emerald-600',
      capHex: '#059669',
      tintClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      capNameAr: 'غازات دم شرياني ABG (أخضر)',
      tests: list.join(', '),
      testList: list,
      analyzer: 'GEM Premier 3500 ABG',
      barcodeSuffix: 'ABG',
    });
  }

  // 9. Semen Container
  if (semenTests.length > 0) {
    const list = dedupe(semenTests);
    tubes.push({
      tubeName: 'Sterile Semen Container',
      specimenType: 'SEMEN',
      capColor: 'bg-teal-500',
      capHex: '#14b8a6',
      tintClass: 'bg-teal-50 text-teal-800 border-teal-200',
      capNameAr: 'عبوة سائل منوي (فيروزي)',
      tests: list.join(', '),
      testList: list,
      analyzer: 'Andrology Microscope',
      barcodeSuffix: 'SE',
    });
  }

  // Fallback: If no tube matched, add a primary general tube
  if (tubes.length === 0) {
    const fallbackList = dedupe(order.orderTests.map(getShortTestName));
    tubes.push({
      tubeName: 'Primary Specimen Container',
      specimenType: 'SPECIMEN',
      capColor: 'bg-teal-600',
      capHex: '#0d9488',
      tintClass: 'bg-teal-50 text-teal-800 border-teal-200',
      capNameAr: 'عينة المعمل المركزية',
      tests: fallbackList.join(', '),
      testList: fallbackList,
      analyzer: 'Central Laboratory Workstation',
      barcodeSuffix: '0',
    });
  }

  const preparedTubes: PreparedTubeLabel[] = tubes.map((tube) => {
    const barcodeValue = `${order.orderNumber}-${tube.barcodeSuffix}`;
    const barcodeScanValue = buildCompactSpecimenBarcode(order.orderNumber, barcodeValue);
    return {
      ...tube,
      id: tube.barcodeSuffix,
      barcodeValue,
      barcodeScanValue,
      barcodeSvg: generateCode128Svg(barcodeScanValue, 64, 1, {
        fillContainer: true,
        quietZoneModules: 10,
      }),
    };
  });

  const fileBarcodeScan = buildOrderFileBarcode(order.orderNumber, order.orderNumber);
  const fileLabel: PreparedTubeLabel = {
    id: 'FILE',
    tubeName: 'File Barcode (ملصق ملف المريض)',
    specimenType: 'FILE / تسليم النتائج',
    capColor: 'bg-amber-500',
    capHex: '#f59e0b',
    tintClass: 'bg-amber-50 text-amber-800 border-amber-300',
    capNameAr: 'يلصق على ملف المريض في حالة تسليم النتائج بالباركود',
    tests: '',
    testList: [],
    analyzer: 'Result Delivery Desk',
    barcodeSuffix: 'FILE',
    barcodeValue: order.orderNumber,
    barcodeScanValue: fileBarcodeScan,
    barcodeSvg: generateCode128Svg(fileBarcodeScan, 64, 1, {
      fillContainer: true,
      quietZoneModules: 10,
    }),
    isFileSticker: true,
  };

  const followUpBarcode = buildPatientFollowUpBarcode(order.patient.patientCode);

  const orderSummary: BarcodeOrderSummary = {
    orderId: order.id,
    orderNumber: order.orderNumber,
    dailySeqNumber,
    fullArabicName,
    patientNameEn: order.patient.name,
    patientId: order.patient.id,
    patientCode: order.patient.patientCode,
    patientGender: order.patient.gender,
    patientAgeYears: order.patient.ageYears,
    patientAgeValue: order.patient.ageValue,
    patientAgeUnit: order.patient.ageUnit,
    patientCreatedAt: order.patient.createdAt.toISOString(),
    followUpBarcode,
    department: order.patient.department || null,
    demographicsStr,
    formattedDateTime,
    insuranceDisplay,
    priority: order.priority || 'routine',
  };

  return (
    <BarcodePrintClient
      orderSummary={orderSummary}
      tubes={preparedTubes}
      fileLabel={fileLabel}
      initialWidth={initialWidth}
      initialHeight={initialHeight}
      initialScale={initialScale}
      initialTopOffset={initialTopOffset}
      initialSideMargin={initialSideMargin}
      initialHorizontalOffset={initialHorizontalOffset}
    />
  );
}
