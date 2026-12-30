'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  FileText,
  FlaskConical,
  Pencil,
  Phone,
  QrCode,
  RefreshCw,
  Search,
  Sparkles,
  TrendingUp,
  UserCheck,
  X,
  Zap,
} from 'lucide-react';
import { MotionModal, springSmooth } from '@/components/ui/Motion';
import { useFeedback } from '@/components/ui/Feedback';
import { RowsListSkeleton } from '@/components/ui/Skeleton';
import MobileCameraTrigger from '@/components/MobileCameraTrigger';
import dynamic from 'next/dynamic';
import type { ScanLookupResponse } from '@/components/MobileCameraScannerModal';
const FollowUpCardModal = dynamic(() => import('@/components/FollowUpCardModal'), {
  ssr: false,
});
import { computeNormalizedAgeFields, getPatientAgeDisplayAr, normalizeAgeUnit } from '@/lib/ageHelper';
import { handleForceArabicKeyDown, mapEnKeysToAr } from '@/lib/keyboardLayout';

interface Patient {
  id: string;
  patientCode: string;
  name: string;
  nameAr?: string | null;
  ageYears?: number | null;
  ageValue?: number | null;
  ageUnit?: string | null;
  gender: string;
  phone?: string | null;
  nationalId?: string | null;
  insuranceNumber?: string | null;
  department?: string | null;
  bloodGroup?: string | null;
  address?: string | null;
  notes?: string | null;
  createdAt: string;
  _count?: {
    orders: number;
  };
}

interface HospitalDepartment {
  id: string;
  name: string;
  nameAr?: string | null;
}

interface DuplicatePatientMatch extends Patient {
  matchReasons?: Array<'name' | 'insurance' | 'nationalId'>;
  isExactIdMatch?: boolean;
}

const MATCH_REASON_LABELS: Record<string, string> = {
  name: 'نفس الاسم',
  insurance: 'نفس الرقم التأميني',
  nationalId: 'نفس الرقم القومي',
};

export default function PatientsPage() {
  const router = useRouter();
  const { notify } = useFeedback();
  const [mounted, setMounted] = useState(false);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [departments, setDepartments] = useState<HospitalDepartment[]>([]);
  const [search, setSearch] = useState('');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState('');
  const [loading, setLoading] = useState(true);

  // Modal and barcode state
  const [showModal, setShowModal] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [savingPatient, setSavingPatient] = useState(false);
  const [scanQuery, setScanQuery] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<any | null>(null);
  const [customDeptMode, setCustomDeptMode] = useState(false);
  const [customDeptName, setCustomDeptName] = useState('');

  // Patient Edit & Follow-Up Card Modal State
  const [patientToEdit, setPatientToEdit] = useState<Patient | null>(null);
  const [followUpPatient, setFollowUpPatient] = useState<Patient | null>(null);
  const [editCustomDeptMode, setEditCustomDeptMode] = useState(false);
  const [editCustomDeptName, setEditCustomDeptName] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // AI Transliteration state
  const [isTransliterating, setIsTransliterating] = useState(false);
  const [transliterationSource, setTransliterationSource] = useState<string | null>(null);

  // Live Duplicate Detection inside New Patient Modal
  const [duplicateMatches, setDuplicateMatches] = useState<DuplicatePatientMatch[]>([]);
  const [checkingDuplicates, setCheckingDuplicates] = useState(false);
  const [existingPatientDialog, setExistingPatientDialog] = useState<{
    patient: DuplicatePatientMatch;
    matchReasons: string[];
    fromSubmit?: boolean;
  } | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    nameAr: '',
    name: '',
    department: '',
    insuranceNumber: '',
    nationalId: '',
    ageValue: '',
    ageUnit: 'years' as 'years' | 'months' | 'days',
    gender: '',
    phone: '',
    bloodGroup: '',
    address: '',
    notes: '',
  });

  const scanInputRef = useRef<HTMLInputElement>(null);

  const resetRegistrationModal = () => {
    setShowModal(false);
    setFormError(null);
    setScanResult(null);
    setCustomDeptMode(false);
    setCustomDeptName('');
    setDuplicateMatches([]);
    setExistingPatientDialog(null);
    setTransliterationSource(null);
    setFormData({
      nameAr: '',
      name: '',
      department: '',
      insuranceNumber: '',
      nationalId: '',
      ageValue: '',
      ageUnit: 'years',
      gender: '',
      phone: '',
      bloodGroup: '',
      address: '',
      notes: '',
    });
  };

  // Live duplicate lookup as user types name / insurance number / national ID
  useEffect(() => {
    if (!showModal) {
      setDuplicateMatches([]);
      setCheckingDuplicates(false);
      return;
    }

    const nameAr = formData.nameAr.trim();
    const name = formData.name.trim();
    const insuranceNumber = formData.insuranceNumber.trim();
    const nationalId = formData.nationalId.trim();

    if (
      nameAr.length < 2 &&
      name.length < 2 &&
      insuranceNumber.length < 3 &&
      nationalId.length < 6
    ) {
      setDuplicateMatches([]);
      setCheckingDuplicates(false);
      return;
    }

    const controller = new AbortController();
    setCheckingDuplicates(true);
    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({ checkDuplicate: '1' });
        if (nameAr.length >= 2) params.set('nameAr', nameAr);
        if (name.length >= 2) params.set('name', name);
        if (insuranceNumber.length >= 3) params.set('insuranceNumber', insuranceNumber);
        if (nationalId.length >= 6) params.set('nationalId', nationalId);

        const res = await fetch(`/api/patients?${params.toString()}`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!controller.signal.aborted && Array.isArray(data?.matches)) {
          setDuplicateMatches(data.matches);
        }
      } catch {
        // Ignore aborted or transient lookup errors
      } finally {
        if (!controller.signal.aborted) {
          setCheckingDuplicates(false);
        }
      }
    }, 200);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [showModal, formData.nameAr, formData.name, formData.insuranceNumber, formData.nationalId]);

  const exactInsuranceMatch = duplicateMatches.find(
    (m) =>
      formData.insuranceNumber.trim().length >= 3 &&
      m.insuranceNumber?.trim().toLowerCase() ===
        formData.insuranceNumber.trim().toLowerCase()
  );

  // Load patients and departments
  const loadPatients = async (query = '', dept = '') => {
    setLoading(true);
    try {
      let url = `/api/patients?search=${encodeURIComponent(query)}`;
      if (dept) url += `&department=${encodeURIComponent(dept)}`;
      const res = await fetch(url);
      const data = await res.json();
      setPatients(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load patients:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadDepartments = async () => {
    try {
      const res = await fetch('/api/departments');
      const data = await res.json();
      if (Array.isArray(data)) {
        setDepartments(data);
      }
    } catch (err) {
      console.error('Failed to load departments:', err);
    }
  };

  useEffect(() => {
    setMounted(true);
    loadPatients();
    loadDepartments();
  }, []);

  const applyScanLookupResult = (query: string, data: any) => {
    setScanResult(data);

    // If new patient with decoded National ID, pre-fill form
    if (!data.found && data.isNationalId && data.decoded) {
      setFormData((prev) => ({
        ...prev,
        nationalId: data.decoded.raw,
        ageValue: data.decoded.ageYears?.toString() || '',
        ageUnit: 'years',
        gender: data.decoded.gender || prev.gender || '',
        notes: `المحافظة: ${data.decoded.governorate} | تاريخ الميلاد: ${data.decoded.birthDateFormatted}`,
      }));
    } else if (!data.found) {
      // Pre-fill barcode/ID into insurance or national ID if applicable
      if (query.length === 14 && /^\d+$/.test(query)) {
        setFormData((prev) => ({ ...prev, nationalId: query }));
      } else {
        setFormData((prev) => ({ ...prev, insuranceNumber: query }));
      }
    }
  };

  // Quick Barcode / National ID / Code Scan Lookup
  const handleScanLookup = async (e?: React.FormEvent, overrideQuery?: string) => {
    if (e) e.preventDefault();
    const query = (overrideQuery ?? scanQuery).trim();
    if (!query) return;

    setScanning(true);
    setScanResult(null);

    try {
      const res = await fetch(`/api/patients/lookup?query=${encodeURIComponent(query)}`);
      const data = await res.json();
      applyScanLookupResult(query, data);
    } catch (err) {
      console.error('Lookup failed:', err);
    } finally {
      setScanning(false);
    }
  };

  // Live Auto Transliteration from Arabic Name to English
  const handleArabicNameChange = async (rawVal: string) => {
    const nameArVal = mapEnKeysToAr(rawVal);
    setFormData((prev) => ({ ...prev, nameAr: nameArVal }));

    if (!nameArVal.trim()) {
      return;
    }

    setIsTransliterating(true);
    try {
      const res = await fetch('/api/ai/transliterate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nameAr: nameArVal }),
      });
      const data = await res.json();
      if (data.nameEn) {
        setFormData((prev) => ({
          ...prev,
          name: data.nameEn,
        }));
        setTransliterationSource(data.source || 'ai');
      }
    } catch (err) {
      console.error('Transliteration failed:', err);
    } finally {
      setIsTransliterating(false);
    }
  };

  // Live Egyptian National ID decoder inside modal
  const handleNationalIdChange = (rawId: string) => {
    setFormData((prev) => ({ ...prev, nationalId: rawId }));
    const clean = rawId.replace(/\D/g, '');

    if (clean.length === 14) {
      const centuryCode = clean.charAt(0);
      if (centuryCode === '2' || centuryCode === '3') {
        const century = centuryCode === '2' ? 1900 : 2000;
        const year = century + parseInt(clean.substring(1, 3), 10);
        const month = parseInt(clean.substring(3, 5), 10);
        const day = parseInt(clean.substring(5, 7), 10);

        if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
          const today = new Date();
          let age = today.getFullYear() - year;
          const monthDiff = today.getMonth() - (month - 1);
          if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < day)) {
            age--;
          }

          const genderDigit = parseInt(clean.charAt(12), 10);
          const gender = genderDigit % 2 !== 0 ? 'male' : 'female';

          setFormData((prev) => ({
            ...prev,
            ageValue: age >= 0 ? age.toString() : prev.ageValue,
            ageUnit: age >= 0 ? 'years' : prev.ageUnit,
            gender: gender,
          }));
        }
      }
    }
  };

  // Submit new patient
  const submitNewPatient = async (allowDuplicate = false) => {
    setFormError(null);

    const missingFields: string[] = [];
    if (!formData.nameAr.trim() && !formData.name.trim()) {
      missingFields.push('اسم المريض');
    }
    const normalizedAge = computeNormalizedAgeFields(formData.ageValue, formData.ageUnit);
    if (!normalizedAge) {
      missingFields.push('السن');
    }
    if (formData.gender !== 'male' && formData.gender !== 'female') {
      missingFields.push('النوع');
    }
    if (!formData.insuranceNumber.trim()) {
      missingFields.push('الرقم التأميني');
    }

    if (missingFields.length > 0 || !normalizedAge) {
      setFormError(`يرجى استيفاء الحقول المطلوبة قبل الحفظ: ${missingFields.join('، ')}`);
      return;
    }

    const finalDept = customDeptMode ? customDeptName.trim() : formData.department;

    setSavingPatient(true);
    try {
      const payload = {
        ...formData,
        ageYears: String(normalizedAge.ageYears),
        ageValue: String(normalizedAge.ageValue),
        ageUnit: normalizedAge.ageUnit,
        insuranceNumber: formData.insuranceNumber.trim(),
        department: finalDept || null,
        allowDuplicate,
      };

      const res = await fetch('/api/patients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.status === 409) {
        const dupData = await res.json().catch(() => ({}));
        if (dupData?.duplicatePatient) {
          setExistingPatientDialog({
            patient: dupData.duplicatePatient,
            matchReasons: Array.isArray(dupData.matchReasons) ? dupData.matchReasons : ['insurance'],
            fromSubmit: true,
          });
          return;
        }
        setFormError(dupData?.error || 'هذا المريض مسجل بالفعل');
        return;
      }

      if (res.ok) {
        await res.json();
        resetRegistrationModal();
        loadPatients(search, selectedDeptFilter);
        loadDepartments(); // reload in case new department was added
      } else {
        const err = await res.json();
        setFormError(err.error || 'فشل حفظ بيانات المريض');
      }
    } catch (err) {
      console.error(err);
      setFormError('حدث خطأ في الاتصال بالشبكة أثناء حفظ المريض.');
    } finally {
      setSavingPatient(false);
    }
  };

  const handleCreatePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitNewPatient(false);
  };

  const handleSavePatientEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientToEdit) return;

    setSavingEdit(true);
    try {
      const finalDept = editCustomDeptMode ? editCustomDeptName.trim() : patientToEdit.department;
      const res = await fetch(`/api/patients/${patientToEdit.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: patientToEdit.name,
          nameAr: patientToEdit.nameAr,
          department: finalDept || null,
          insuranceNumber: patientToEdit.insuranceNumber || null,
          phone: patientToEdit.phone || null,
          nationalId: patientToEdit.nationalId || null,
          gender: patientToEdit.gender,
          ageYears: patientToEdit.ageYears,
          ageValue: patientToEdit.ageValue ?? patientToEdit.ageYears,
          ageUnit: normalizeAgeUnit(patientToEdit.ageUnit),
          bloodGroup: patientToEdit.bloodGroup,
          notes: patientToEdit.notes,
        }),
      });

      if (res.ok) {
        setPatientToEdit(null);
        setEditCustomDeptMode(false);
        setEditCustomDeptName('');
        loadPatients(search, selectedDeptFilter);
        loadDepartments();
      } else {
        const err = await res.json();
        notify(`Error: ${err.error || 'Failed to update patient'}`, 'error');
      }
    } catch (err) {
      console.error(err);
      notify('Network error while updating patient', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6 max-w-7xl mx-auto pb-16">
      {/* ── Page Header / Banner ── */}
      <div className="relative overflow-hidden bg-white rounded-[20px] p-5 sm:p-7 border border-[#F0F0F0] shadow-vora-card flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="relative z-10 space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-semibold text-[#0F0F0F] tracking-tight">
              Patients Reception & Registration
            </h1>
            <span className="bg-[#EEF2FF] text-[#2953E8] text-xs px-3 py-1 rounded-full font-semibold whitespace-nowrap shrink-0">
              معمل مستشفى العبور
            </span>
          </div>
          <p className="text-xs text-[#858585] font-medium font-arabic">
            تسجيل واستقبال المرضى — فحص فوري بالباركود والرقم القومي المصري مع الترجمة الذكية للأسماء
          </p>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          transition={{ duration: 0.14 }}
          onClick={() => {
            setFormError(null);
            setScanResult(null);
            setShowModal(true);
          }}
          className="relative z-10 w-full sm:w-auto min-h-[46px] px-5 py-2.5 brand-blue-pill hover:brightness-105 text-white font-semibold rounded-full text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
        >
          <span className="text-lg leading-none font-bold">+</span>
          <span>تسجيل مريض جديد (Register Patient)</span>
        </motion.button>
      </div>

      {/* ── Barcode & Egyptian National ID Instant Scanner Bar ── */}
      <div className="relative overflow-hidden bg-white rounded-[20px] p-5 sm:p-6 text-[#0F0F0F] shadow-vora-card border border-[#F0F0F0] space-y-4">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 shrink-0 rounded-2xl bg-[#ECF0FF] flex items-center justify-center text-[#2953E8] text-xl sm:text-2xl font-mono">
              ║▌║
            </div>
            <div className="min-w-0">
              <h3 className="font-semibold text-sm text-[#0F0F0F] flex flex-wrap items-center gap-2">
                <span>ماسح الباركود والرقم القومي السريع</span>
                <span className="text-[10px] bg-[#E2FFE7] text-[#379941] px-2.5 py-0.5 rounded-full font-mono font-semibold whitespace-nowrap shrink-0">
                  Laser Scanner Ready
                </span>
              </h3>
              <p className="text-xs text-[#858585]">
                امسح كارت المتابعة (Lab ID) / الرقم القومي / كود المريض (P-1001) / باركود الملف للتحقق الفوري
              </p>
            </div>
          </div>

          <form onSubmit={handleScanLookup} className="flex-1 max-w-2xl flex flex-wrap sm:flex-nowrap gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <input
                ref={scanInputRef}
                type="text"
                placeholder="امسح باركود المتابعة (Lab ID) أو أدخل الرقم القومي / P-1001..."
                value={scanQuery}
                onChange={(e) => setScanQuery(e.target.value)}
                className="w-full min-h-[44px] pl-3 pr-10 py-2.5 text-base sm:text-sm bg-white text-slate-800 placeholder-slate-400 border border-slate-200/90 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500/30 font-mono tracking-wide transition-[background-color,border-color,color,box-shadow,transform] shadow-xs"
              />
              <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" strokeWidth={2} />
            </div>
            <motion.button
              type="submit"
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.14 }}
              disabled={scanning || !scanQuery.trim()}
              className="min-h-[44px] px-5 py-2.5 brand-blue-pill hover:brightness-105 disabled:opacity-50 text-white font-bold rounded-full text-sm transition-colors shadow-brand-blue flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              {scanning ? 'جاري الفحص...' : 'فحص بالباركود'}
            </motion.button>
            <MobileCameraTrigger
              label="كاميرا"
              title="مسح باركود المريض أو الأنبوبة بالكاميرا"
              onDetected={(decodedText: string, resolved: ScanLookupResponse | null) => {
                setScanQuery(decodedText);
                if (resolved) {
                  applyScanLookupResult(decodedText, resolved);
                } else {
                  void handleScanLookup(undefined, decodedText);
                }
              }}
            />
          </form>
        </div>

        {/* Scan Result Banner */}
        {scanResult && (
          <div className="pt-4 border-t border-slate-200/70 animate-in fade-in duration-200">
            {scanResult.found ? (
              /* Case 1: Patient Already Exists */
              <div className="bg-emerald-50/90 border border-emerald-200 rounded-2xl p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-xs">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-700 flex items-center justify-center shrink-0">
                    <Check className="w-5 h-5" strokeWidth={2.5} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 rounded-full border border-emerald-200">
                        مريض مسجل بالفعل
                      </span>
                      <span className="font-mono font-bold text-blue-700">
                        {scanResult.patient.patientCode}
                      </span>
                    </div>
                    <h4 className="text-base font-bold text-slate-900 mt-1">
                      {scanResult.patient.nameAr || scanResult.patient.name}
                      {scanResult.patient.nameAr && (
                        <span className="text-xs text-slate-500 font-normal mr-2">
                          ({scanResult.patient.name})
                        </span>
                      )}
                    </h4>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 mt-1">
                      <span>العمر: {getPatientAgeDisplayAr(scanResult.patient)}</span>
                      <span>النوع: {scanResult.patient.gender === 'male' ? 'ذكر' : 'أنثى'}</span>
                      {scanResult.patient.department && (
                        <span className="text-blue-700 font-medium">القسم: {scanResult.patient.department}</span>
                      )}
                      {scanResult.patient.insuranceNumber && (
                        <span className="text-blue-700 font-mono font-bold">تأمين: {scanResult.patient.insuranceNumber}</span>
                      )}
                      <span>الزيارات السابقة: {scanResult.patient._count?.orders || 0}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-end md:self-center">
                  {scanResult.matchedOrder && (
                    <>
                      <Link
                        href={`/workstation/${scanResult.matchedOrder.id}`}
                        className="px-4 py-2 brand-blue-pill text-white keep-white font-bold rounded-full text-xs shadow-brand-blue transition active:scale-95 flex items-center gap-1.5"
                      >
                        <FlaskConical className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                        <span>نتائج {scanResult.matchedOrder.orderNumber}</span>
                      </Link>
                      <Link
                        href={`/reports/${scanResult.matchedOrder.id}`}
                        className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 rounded-full text-xs font-semibold border border-slate-200 transition active:scale-95 shadow-xs inline-flex items-center gap-1.5"
                      >
                        <FileText className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                        <span>التقرير</span>
                      </Link>
                    </>
                  )}
                  <Link
                    href={`/orders/new?patientId=${scanResult.patient.id}`}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-full text-xs shadow-xs transition active:scale-95 flex items-center gap-1.5"
                  >
                    <span>+</span> طلب تحليل جديد فوراً
                  </Link>
                  <Link
                    href={`/patients/${scanResult.patient.id}`}
                    className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 rounded-full text-xs font-semibold border border-slate-200 transition active:scale-95 shadow-xs"
                  >
                    الملف الطبي
                  </Link>
                  <button
                    type="button"
                    onClick={() => setFollowUpPatient(scanResult.patient)}
                    className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-full text-xs font-bold border border-rose-200 transition active:scale-95 shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
                    title="طباعة باركود المتابعة لكارت المريض"
                  >
                    <QrCode className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                    <span>كارت Lab ID</span>
                  </button>
                  <button
                    type="button"
                    aria-label="إغلاق"
                    onClick={() => setScanResult(null)}
                    className="p-2 text-slate-400 hover:text-slate-700 cursor-pointer inline-flex items-center justify-center"
                  >
                    <X className="w-4 h-4" strokeWidth={2.2} />
                  </button>
                </div>
              </div>
            ) : (
              /* Case 2: New Patient */
              <div className="bg-blue-50/90 border border-blue-200 rounded-2xl p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-xs">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 border border-blue-300 text-blue-700 flex items-center justify-center text-xl font-bold">
                    i
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs bg-blue-100 text-blue-800 font-bold px-2.5 py-0.5 rounded-full border border-blue-200">
                        مريض جديد غير مسجل
                      </span>
                      <span className="font-mono text-xs font-bold text-slate-700">{scanResult.query}</span>
                    </div>

                    {scanResult.isNationalId && scanResult.decoded ? (
                      <div className="mt-1">
                        <p className="text-xs text-emerald-700 font-medium inline-flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                          <span>تم استخراج البيانات تلقائياً من الرقم القومي المصري:</span>
                        </p>
                        <div className="flex flex-wrap gap-3 text-xs text-slate-600 mt-1">
                          <span>تاريخ الميلاد: <b className="text-slate-900">{scanResult.decoded.birthDateFormatted}</b></span>
                          <span>السن: <b className="text-slate-900">{scanResult.decoded.ageYears} سنة</b></span>
                          <span>النوع: <b className="text-slate-900">{scanResult.decoded.genderAr}</b></span>
                          <span>المحافظة: <b className="text-slate-900">{scanResult.decoded.governorate}</b></span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 mt-1">
                        لم يتم العثور على مريض مسجل بهذا الرقم. يمكنك تسجيل المريض الآن بكل سهولة.
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end md:self-center">
                  <button
                    type="button"
                    onClick={() => {
                      setFormError(null);
                      setShowModal(true);
                    }}
                    className="px-4 py-2 brand-blue-pill hover:opacity-95 text-white font-bold rounded-full text-xs shadow-brand-blue transition active:scale-95 flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>+</span> إكمال تسجيل المريض الجديد
                  </button>
                  <button
                    type="button"
                    aria-label="إغلاق"
                    onClick={() => setScanResult(null)}
                    className="p-2 text-slate-400 hover:text-slate-700 cursor-pointer inline-flex items-center justify-center"
                  >
                    <X className="w-4 h-4" strokeWidth={2.2} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Filter and Search Bar ── */}
      <div className="bg-white p-4 sm:p-5 rounded-[20px] border border-[#F0F0F0] shadow-vora-card flex flex-col md:flex-row gap-3">
        <div className="flex-1 flex flex-wrap sm:flex-nowrap gap-2 min-w-0">
          <input
            type="text"
            placeholder="بحث بالاسم العربي أو الإنجليزي، كود المريض، الموبايل، الرقم القومي، أو التأمين..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 min-w-[180px] min-h-[44px] px-4 py-2 text-base sm:text-sm bg-white text-[#0F0F0F] placeholder-[#AAAAAA] border border-[#EAEAEA] rounded-full focus:outline-none focus:ring-2 focus:ring-[#2953E8]/20 focus:border-[#2953E8] transition-[background-color,border-color,color,box-shadow,transform]"
          />
          <button
            type="button"
            onClick={() => loadPatients(search, selectedDeptFilter)}
            className="min-h-[44px] px-5 py-2 bg-[#09268A] hover:bg-[#2953E8] text-white rounded-full text-sm font-semibold transition active:scale-95 cursor-pointer whitespace-nowrap"
          >
            بحث
          </button>
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                loadPatients('', selectedDeptFilter);
              }}
              className="min-h-[44px] px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full text-sm transition active:scale-95 cursor-pointer whitespace-nowrap"
            >
              مسح
            </button>
          )}
        </div>

        {/* Department Filter */}
        <div className="w-full md:w-64 shrink-0">
          <select
            dir="rtl"
            value={selectedDeptFilter}
            onChange={(e) => {
              setSelectedDeptFilter(e.target.value);
              loadPatients(search, e.target.value);
            }}
            className="w-full min-h-[44px] px-3.5 py-2 text-base sm:text-sm bg-white text-slate-800 border border-slate-200/90 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500/30 shadow-xs"
          >
            <option value="">جميع الأقسام والعيادات</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.nameAr || dept.name}>
                {dept.nameAr ? `${dept.nameAr} — ${dept.name}` : dept.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ── Patients List Table (Desktop xl+) & Cards (< xl) ── */}
      <div className="bg-white rounded-[20px] border border-[#F0F0F0] shadow-vora-card overflow-hidden">
        {loading ? (
          <RowsListSkeleton rows={6} />
        ) : patients.length === 0 ? (
          <div className="text-center py-16 text-slate-500 space-y-2">
            <p className="text-base font-semibold text-slate-800">لا يوجد مرضى مطابقين للبحث</p>
            <p className="text-xs text-slate-500">
              استخدم زر &quot;تسجيل مريض جديد&quot; بالأعلى لإضافة مريض
            </p>
          </div>
        ) : (
          <>
            {/* Dedicated Mobile & Tablet Patient Cards (< xl) */}
            <div className="xl:hidden p-3 sm:p-4 grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-50/40">
              {patients.map((p) => (
                <div
                  key={p.id}
                  className="rounded-2xl p-4 bg-white border border-slate-200/90 flex flex-col justify-between gap-3 shadow-2xs"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full text-xs border border-blue-200/70 whitespace-nowrap shrink-0">
                        {p.patientCode}
                      </span>
                      <div className="flex items-center gap-1.5 text-xs shrink-0">
                        {p.bloodGroup && (
                          <span className="font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200/70 whitespace-nowrap">
                            {p.bloodGroup}
                          </span>
                        )}
                        <span className="bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200 text-slate-700 font-semibold whitespace-nowrap">
                          {p._count?.orders || 0} طلب
                        </span>
                      </div>
                    </div>

                    <div className="min-w-0">
                      <Link
                        href={`/patients/${p.id}`}
                        className="font-extrabold text-slate-900 hover:text-blue-600 text-base min-h-[36px] inline-flex items-center leading-tight max-w-full truncate"
                      >
                        {p.nameAr || p.name}
                      </Link>
                      {p.nameAr && p.name && (
                        <div className="text-xs text-slate-500 font-mono mt-0.5 truncate">{p.name}</div>
                      )}
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 mt-1.5">
                        <span className="whitespace-nowrap">{getPatientAgeDisplayAr(p)}</span>
                        <span className="whitespace-nowrap">• {p.gender === 'male' ? 'ذكر' : 'أنثى'}</span>
                        {p.phone && (
                          <a
                            href={`tel:${p.phone}`}
                            className="text-blue-700 font-mono underline whitespace-nowrap inline-flex items-center gap-1"
                          >
                            <Phone className="w-3 h-3 shrink-0" strokeWidth={2} />
                            <span>{p.phone}</span>
                          </a>
                        )}
                      </div>
                    </div>

                    {(p.department || p.insuranceNumber || p.nationalId) && (
                      <div className="flex flex-wrap gap-1.5 text-[11px]">
                        {p.department && (
                          <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200/60 font-medium whitespace-nowrap max-w-full truncate">
                            {p.department}
                          </span>
                        )}
                        {p.insuranceNumber && (
                          <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-mono whitespace-nowrap max-w-full truncate">
                            تأمين: {p.insuranceNumber}
                          </span>
                        )}
                        {p.nationalId && (
                          <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-mono whitespace-nowrap">
                            قومي: {p.nationalId}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    <Link
                      href={`/orders/new?patientId=${p.id}`}
                      className="min-h-[44px] brand-blue-pill text-white keep-white font-bold text-[11px] rounded-full flex items-center justify-center gap-1 shadow-xs whitespace-nowrap px-2"
                    >
                      <span>+ طلب تحليل</span>
                    </Link>
                    <Link
                      href={`/patients/${p.id}`}
                      className="min-h-[44px] bg-white text-slate-700 border border-slate-200 font-bold text-[11px] rounded-full flex items-center justify-center gap-1 whitespace-nowrap px-2"
                    >
                      <TrendingUp className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                      <span>السجل</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => setFollowUpPatient(p)}
                      className="min-h-[44px] bg-rose-50 text-rose-700 border border-rose-200 font-bold text-[11px] rounded-full flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap px-2"
                    >
                      <QrCode className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                      <span>Lab ID</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPatientToEdit(p);
                        setEditCustomDeptMode(false);
                        setEditCustomDeptName('');
                      }}
                      className="ds-btn-secondary min-h-[44px] font-bold text-[11px] rounded-full flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap px-2"
                    >
                      <Pencil className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                      <span>تعديل</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table (xl+) */}
            <div className="hidden xl:block overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#F0F0F0] bg-[#FEFEFE] text-[#858585] text-[11px] font-semibold uppercase tracking-wider">
                  <th className="py-3 px-2.5 2xl:px-4 whitespace-nowrap">كود المريض</th>
                  <th className="py-3 px-2.5 2xl:px-4">اسم المريض (العربي / الإنجليزي)</th>
                  <th className="py-3 px-2.5 2xl:px-4">القسم / التأمين الصحي</th>
                  <th className="py-3 px-2.5 2xl:px-4 whitespace-nowrap">السن / النوع</th>
                  <th className="py-3 px-2.5 2xl:px-4 whitespace-nowrap">الموبايل / الرقم القومي</th>
                  <th className="py-3 px-2.5 2xl:px-4 whitespace-nowrap">الفصيلة</th>
                  <th className="py-3 px-2.5 2xl:px-4 whitespace-nowrap">الزيارات</th>
                  <th className="py-3 px-2.5 2xl:px-4 text-right whitespace-nowrap">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {patients.map((p) => (
                  <tr key={p.id} className="hover:bg-white/80 transition-colors group">
                    <td className="py-3.5 px-2.5 2xl:px-4 font-mono font-bold text-blue-700 whitespace-nowrap text-xs">
                      {p.patientCode}
                    </td>
                    <td className="py-3.5 px-2.5 2xl:px-4">
                      <Link
                        href={`/patients/${p.id}`}
                        className="font-bold text-slate-900 group-hover:text-blue-600 hover:underline transition block text-sm"
                      >
                        {p.nameAr || p.name}
                      </Link>
                      {p.nameAr && p.name && (
                        <div className="text-xs text-slate-500 font-mono mt-0.5">{p.name}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-2.5 2xl:px-4 text-xs">
                      {p.department ? (
                        <span className="inline-block px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200/60 font-medium whitespace-nowrap">
                          {p.department}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                      {p.insuranceNumber && (
                        <div className="text-[11px] text-blue-700 font-mono mt-0.5 whitespace-nowrap">
                          تأمين: {p.insuranceNumber}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-2.5 2xl:px-4 text-xs text-slate-600 whitespace-nowrap">
                      {getPatientAgeDisplayAr(p)} •{' '}
                      <span className="font-semibold text-slate-800">{p.gender === 'male' ? 'ذكر' : 'أنثى'}</span>
                    </td>
                    <td className="py-3.5 px-2.5 2xl:px-4 text-xs text-slate-600 whitespace-nowrap">
                      <div>{p.phone || '—'}</div>
                      {p.nationalId && <div className="text-[11px] text-slate-400 font-mono">{p.nationalId}</div>}
                    </td>
                    <td className="py-3.5 px-2.5 2xl:px-4 text-xs font-bold text-rose-600 whitespace-nowrap">
                      {p.bloodGroup || '—'}
                    </td>
                    <td className="py-3.5 px-2.5 2xl:px-4 text-xs text-slate-600 font-medium whitespace-nowrap">
                      <span className="bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200 text-slate-700">
                        {p._count?.orders || 0} طلب
                      </span>
                    </td>
                    <td className="py-3.5 px-2.5 2xl:px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1 2xl:gap-1.5">
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.98 }}
                          transition={{ duration: 0.14 }}
                          onClick={() => {
                            setPatientToEdit(p);
                            setEditCustomDeptMode(false);
                            setEditCustomDeptName('');
                          }}
                          className="ds-btn-secondary inline-flex items-center gap-1 px-2 2xl:px-3 py-1 font-semibold text-xs rounded-full cursor-pointer"
                          title="تعديل بيانات المريض / نقل لقسم آخر"
                        >
                          <Pencil className="w-3 h-3 shrink-0" strokeWidth={2} />
                          <span>تعديل</span>
                        </motion.button>
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.98 }}
                          transition={{ duration: 0.14 }}
                          onClick={() => setFollowUpPatient(p)}
                          className="ds-btn-blue-soft inline-flex items-center gap-1 px-2 2xl:px-2.5 py-1 font-bold text-xs rounded-full cursor-pointer"
                          title="طباعة باركود كارت المتابعة (Lab ID Barcode)"
                        >
                          <QrCode className="w-3 h-3 shrink-0" strokeWidth={2} />
                          <span>Lab ID</span>
                        </motion.button>
                        <motion.div whileTap={{ scale: 0.98 }} transition={{ duration: 0.14 }}>
                          <Link
                            href={`/patients/${p.id}`}
                            className="inline-flex items-center gap-1 px-2 2xl:px-3 py-1 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-full border border-slate-200 transition-colors shadow-xs"
                          >
                            <TrendingUp className="w-3 h-3 shrink-0" strokeWidth={2} />
                            <span>السجل</span>
                          </Link>
                        </motion.div>
                        <motion.div whileTap={{ scale: 0.98 }} transition={{ duration: 0.14 }}>
                          <Link
                            href={`/orders/new?patientId=${p.id}`}
                            className="inline-block px-2.5 2xl:px-3 py-1 brand-blue-pill hover:brightness-105 text-white font-bold text-xs rounded-full shadow-xs"
                          >
                            + طلب تحليل
                          </Link>
                        </motion.div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      {/* ── New Patient Registration Modal ── */}
      {mounted && createPortal(
        <AnimatePresence>
          {showModal && (
            <motion.div
              role="dialog"
              aria-modal="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-slate-900/45 backdrop-blur-[2px] z-[100000] flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.94, y: 14 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 14 }}
                transition={springSmooth}
                className="glass-popover-solid rounded-2xl sm:rounded-[28px] max-w-xl w-full p-4 sm:p-7 my-auto max-h-[90dvh] overflow-y-auto text-slate-800 space-y-4"
              >
            <div className="flex justify-between items-start gap-2 border-b border-slate-200/80 pb-3">
              <div className="min-w-0">
                <h3 className="font-extrabold text-base sm:text-lg text-slate-900">تسجيل مريض جديد (Patient Registration)</h3>
                <p className="text-xs text-slate-500">معمل مستشفي العبور للتحاليل الطبية — النظام الذكي</p>
              </div>
                  <button
                type="button"
                aria-label="Close"
                onClick={resetRegistrationModal}
                className="text-slate-400 hover:text-slate-800 text-2xl font-bold p-1 leading-none cursor-pointer w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center transition shrink-0"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleCreatePatient} className="space-y-4">
              {/* 1. Primary Field: Arabic Name */}
              <div className="bg-blue-50/80 p-4 rounded-2xl border border-blue-200/80 space-y-1.5">
                <label className="block text-xs font-bold text-blue-900">
                  اسم المريض باللغة العربية * (الخانة الأساسية)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    dir="rtl"
                    placeholder="مثال: أحمد محمد حسن علي"
                    value={formData.nameAr}
                    onKeyDown={(e) => handleForceArabicKeyDown(e, (next) => { void handleArabicNameChange(next); })}
                    onChange={(e) => handleArabicNameChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-base font-semibold border border-blue-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 bg-white text-slate-900 shadow-xs"
                  />
                  {isTransliterating && (
                    <span className="absolute left-3 top-3 text-xs text-blue-600 animate-pulse font-medium inline-flex items-center gap-1">
                      <Sparkles className="w-3 h-3 shrink-0" strokeWidth={2} />
                      <span>جاري الترجمة...</span>
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-600">
                  <span>اكتب الاسم بالعربي وسيتم تحويله فوراً بالذكاء الاصطناعي للإنجليزي</span>
                  {transliterationSource && (
                    <span className="font-mono bg-blue-100 text-blue-800 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-blue-200 inline-flex items-center gap-1">
                      {transliterationSource === 'gemini-ai' ? (
                        <>
                          <Sparkles className="w-3 h-3 shrink-0" strokeWidth={2} />
                          <span>Gemini AI</span>
                        </>
                      ) : (
                        <>
                          <Zap className="w-3 h-3 shrink-0" strokeWidth={2} />
                          <span>Phonetic Engine</span>
                        </>
                      )}
                    </span>
                  )}
                </div>

                {/* Live Matching Existing Patients Suggestions (Calm Vora Card) */}
                {(checkingDuplicates || duplicateMatches.length > 0) && (
                  <div
                    dir="rtl"
                    className="mt-2.5 rounded-[20px] border border-[#E2E8F0] bg-white shadow-vora-card overflow-hidden"
                  >
                    <div className="px-4 py-2.5 bg-[#F5F8FA] border-b border-[#EAEEF2] flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-xs font-bold text-[#1E293B]">
                        <span className="w-6 h-6 rounded-full bg-[#EAF7F5] text-[#0F766E] inline-flex items-center justify-center shrink-0">
                          <UserCheck className="w-3.5 h-3.5" strokeWidth={2.2} />
                        </span>
                        <span>
                          {checkingDuplicates
                            ? 'جاري التحقق من المرضى المسجلين...'
                            : 'مرضى مسجلون بنفس البيانات'}
                        </span>
                      </span>
                      {!checkingDuplicates && duplicateMatches.length > 0 && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#EAF7F5] text-[#0F766E] border border-[#CBE8E3] text-[11px] font-bold">
                          {duplicateMatches.length} {duplicateMatches.length === 1 ? 'مطابق' : 'مطابقين'}
                        </span>
                      )}
                    </div>
                    {duplicateMatches.length > 0 && (
                      <div className="max-h-56 overflow-y-auto divide-y divide-[#F1F5F9]">
                        {duplicateMatches.map((m) => {
                          const avatarChar = (m.nameAr || m.name || 'م').trim().charAt(0).toUpperCase();
                          const hasStrongIdMatch = (m.matchReasons || []).some(
                            (r) => r === 'insurance' || r === 'nationalId'
                          );
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() =>
                                setExistingPatientDialog({
                                  patient: m,
                                  matchReasons: m.matchReasons || ['name'],
                                  fromSubmit: false,
                                })
                              }
                              className="w-full text-right px-4 py-3 hover:bg-[#F5F8FB] transition-colors cursor-pointer flex items-center justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F766E]/40"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span
                                  className="w-9 h-9 rounded-full bg-[#EAF7F5] text-[#0F766E] border border-[#D4ECE8] inline-flex items-center justify-center text-xs font-bold shrink-0"
                                  aria-hidden="true"
                                >
                                  {avatarChar}
                                </span>
                                <div className="min-w-0 space-y-1">
                                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                    <span className="text-[13px] font-bold text-[#0F172A] truncate">
                                      {m.nameAr || m.name}
                                    </span>
                                    {m.nameAr && m.name && (
                                      <span className="text-[11px] font-medium text-[#64748B] truncate" dir="ltr">
                                        {m.name}
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-medium text-[#475569]">
                                    <span
                                      className="px-1.5 py-0.5 rounded-md bg-[#F1F5F9] text-[#334155] font-mono text-[10px] font-semibold"
                                      dir="ltr"
                                    >
                                      {m.patientCode}
                                    </span>
                                    <span>{getPatientAgeDisplayAr(m, true)}</span>
                                    {m.insuranceNumber && (
                                      <span dir="ltr">تأمين: {m.insuranceNumber}</span>
                                    )}
                                    {typeof m._count?.orders === 'number' && (
                                      <span className="text-[#64748B]">{m._count.orders} زيارات</span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="flex flex-col items-end gap-1.5 shrink-0">
                                <div className="flex flex-wrap justify-end gap-1">
                                  {(m.matchReasons || []).map((reason) => (
                                    <span
                                      key={reason}
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                                        reason === 'insurance' || reason === 'nationalId'
                                          ? 'bg-[#EAF7F5] text-[#0F766E] border-[#CBE8E3]'
                                          : 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0]'
                                      }`}
                                    >
                                      {MATCH_REASON_LABELS[reason] || reason}
                                    </span>
                                  ))}
                                </div>
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold transition-colors ${
                                    hasStrongIdMatch
                                      ? 'bg-[#0F766E] text-white'
                                      : 'bg-[#EEF2F6] text-[#334155]'
                                  }`}
                                >
                                  فتح الملف
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 2. Secondary Field: English Name (Optional / AI Auto-filled) */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-bold text-slate-700">
                    Patient Name in English (اختياري — يتولد تلقائياً)
                  </label>
                  <button
                    type="button"
                    onClick={() => handleArabicNameChange(formData.nameAr)}
                    disabled={!formData.nameAr}
                    className="text-[11px] text-blue-600 hover:underline font-semibold disabled:opacity-40 cursor-pointer inline-flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3 shrink-0" strokeWidth={2} />
                    <span>إعادة الترجمة</span>
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="e.g. Ahmed Mohamed Hassan Ali"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/30 bg-white text-slate-800 shadow-xs"
                />
              </div>

              {/* 3. Hospital Department & Insurance Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/80">
                {/* Department */}
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-xs font-bold text-slate-800">
                      القسم / العيادة المحول منها
                    </label>
                    <button
                      type="button"
                      onClick={() => setCustomDeptMode(!customDeptMode)}
                      className="text-[11px] text-blue-600 hover:underline font-bold cursor-pointer"
                    >
                      {customDeptMode ? 'اختر من القائمة' : '+ قسم جديد'}
                    </button>
                  </div>

                  {customDeptMode ? (
                    <input
                      type="text"
                      placeholder="اكتب اسم القسم (سيحفظ تلقائياً)..."
                      value={customDeptName}
                      onChange={(e) => setCustomDeptName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-blue-300 rounded-xl focus:ring-2 focus:ring-blue-500/30 bg-white text-slate-800"
                    />
                  ) : (
                    <select
                      value={formData.department}
                      onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/30 bg-white text-slate-800"
                    >
                      <option value="">-- اختر القسم الطبي --</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.nameAr || d.name}>
                          {d.nameAr ? `${d.nameAr} - ${d.name}` : d.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <p className="text-[10px] text-slate-400 mt-1">
                    أي قسم يُسجل سيظل محفوظاً للاستخدام لاحقاً
                  </p>
                </div>

              {/* Insurance Number */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    الرقم التأميني (Insurance No) <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: INS-98421 / تأمين صحي"
                    value={formData.insuranceNumber}
                    onChange={(e) => {
                      setFormError(null);
                      setFormData({ ...formData, insuranceNumber: e.target.value });
                    }}
                    className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/30 bg-white text-slate-800"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    إلزامي — رقم التأمين الصحي أو تعاقدات الشركات
                  </p>
                  {exactInsuranceMatch && (
                    <button
                      type="button"
                      onClick={() =>
                        setExistingPatientDialog({
                          patient: exactInsuranceMatch,
                          matchReasons: exactInsuranceMatch.matchReasons || ['insurance'],
                          fromSubmit: false,
                        })
                      }
                      className="mt-1.5 w-full text-right px-3 py-2 rounded-xl bg-[#EAF7F5] hover:bg-[#DCF1ED] border border-[#CBE8E3] text-[#115E59] text-[11px] font-bold transition-colors cursor-pointer flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]/40"
                    >
                      <span className="truncate">
                        مريض مسجل بنفس الرقم: {exactInsuranceMatch.nameAr || exactInsuranceMatch.name}
                      </span>
                      <span className="shrink-0 px-2 py-0.5 rounded-full bg-white text-[#0F766E] border border-[#CBE8E3] text-[10px] font-bold">
                        فتح
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* 4. Egyptian National ID (with live decoder) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  الرقم القومي المصري (14 رقم) — يستخرج السن والنوع تلقائياً
                </label>
                <input
                  type="text"
                  maxLength={14}
                  placeholder="مثال: 29805141401234"
                  value={formData.nationalId}
                  onChange={(e) => handleNationalIdChange(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-[40px] px-3.5 py-2 text-base sm:text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/30 font-mono bg-white text-slate-800 shadow-xs"
                />
              </div>

              {/* 5. Age & Gender */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    العمر / Age <span className="text-rose-600">*</span>
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      required
                      min="0"
                      max={formData.ageUnit === 'days' ? 3650 : formData.ageUnit === 'months' ? 240 : 125}
                      placeholder={formData.ageUnit === 'days' ? 'مثال: 15' : formData.ageUnit === 'months' ? 'مثال: 6' : 'مثال: 35'}
                      value={formData.ageValue}
                      onChange={(e) => {
                        setFormError(null);
                        setFormData({ ...formData, ageValue: e.target.value });
                      }}
                      className="w-full min-h-[44px] sm:min-h-[40px] px-3.5 py-2 text-base sm:text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/30 bg-white text-slate-800 shadow-xs"
                    />
                    <select
                      value={formData.ageUnit}
                      onChange={(e) => {
                        setFormError(null);
                        setFormData({ ...formData, ageUnit: e.target.value as 'years' | 'months' | 'days' });
                      }}
                      className="min-h-[44px] sm:min-h-[40px] px-2.5 py-2 text-xs font-bold border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/30 bg-white text-slate-800 shadow-xs shrink-0"
                    >
                      <option value="years">سنة</option>
                      <option value="months">شهر</option>
                      <option value="days">يوم</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    النوع / Gender <span className="text-rose-600">*</span>
                  </label>
                  <select
                    required
                    value={formData.gender}
                    onChange={(e) => {
                      setFormError(null);
                      setFormData({ ...formData, gender: e.target.value });
                    }}
                    className="w-full min-h-[44px] sm:min-h-[40px] px-3.5 py-2 text-base sm:text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/30 bg-white text-slate-800 shadow-xs"
                  >
                    <option value="">-- اختر النوع (Select Gender) --</option>
                    <option value="male">ذكر (Male)</option>
                    <option value="female">أنثى (Female)</option>
                  </select>
                </div>
              </div>

              {/* 6. Phone & Blood Group */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    رقم الموبايل / الهاتف
                  </label>
                  <input
                    type="text"
                    placeholder="01012345678"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full min-h-[44px] sm:min-h-[40px] px-3.5 py-2 text-base sm:text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/30 bg-white text-slate-800 shadow-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    فصيلة الدم / Blood Group
                  </label>
                  <select
                    value={formData.bloodGroup}
                    onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                    className="w-full min-h-[44px] sm:min-h-[40px] px-3.5 py-2 text-base sm:text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/30 bg-white text-slate-800 shadow-xs"
                  >
                    <option value="">غير محدد</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                  </select>
                </div>
              </div>

              {/* 7. Clinical Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  ملاحظات سريرية أو تشخيص أولي (Clinical Notes)
                </label>
                <input
                  type="text"
                  placeholder="أي ملاحظات تخص حالة المريض أو التحاليل السابقة..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full min-h-[44px] sm:min-h-[40px] px-3.5 py-2 text-base sm:text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/30 bg-white text-slate-800 shadow-xs"
                />
              </div>

              {formError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-1.5"
                >
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" strokeWidth={2.2} />
                  <span>{formError}</span>
                </div>
              )}

              {/* Buttons */}
              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-4 border-t border-slate-200/80">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  onClick={resetRegistrationModal}
                  className="min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-full text-xs font-bold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors cursor-pointer"
                >
                  إلغاء
                </motion.button>
                <motion.button
                  type="submit"
                  disabled={savingPatient}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  className="min-h-[44px] sm:min-h-[38px] px-6 py-2.5 brand-blue-pill hover:brightness-105 disabled:opacity-60 text-white rounded-full text-xs font-bold shadow-brand-blue flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Check className="w-4 h-4 shrink-0" strokeWidth={2.5} />
                  <span>{savingPatient ? 'جاري الحفظ...' : 'حفظ وتسجيل المريض'}</span>
                </motion.button>
              </div>
            </form>
          </motion.div>
        </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* ── Edit Patient Modal ── */}
      {mounted && createPortal(
        <AnimatePresence>
          {patientToEdit && (
            <motion.div
              role="dialog"
              aria-modal="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-slate-900/45 backdrop-blur-[2px] z-[100000] flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.94, y: 14 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 14 }}
                transition={springSmooth}
                className="glass-popover-solid rounded-2xl sm:rounded-[28px] max-w-lg w-full p-4 sm:p-7 my-auto max-h-[90dvh] overflow-y-auto text-slate-800 space-y-4"
              >
            <div className="flex justify-between items-start gap-2 border-b border-slate-200/80 pb-3">
              <div className="min-w-0">
                <h3 className="font-extrabold text-base sm:text-lg text-slate-900">
                  تعديل بيانات المريض / نقل لقسم آخر
                </h3>
                <p className="text-xs text-slate-500 truncate">
                  {patientToEdit.nameAr || patientToEdit.name} ({patientToEdit.patientCode})
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setPatientToEdit(null)}
                className="text-slate-400 hover:text-slate-800 text-2xl font-bold leading-none cursor-pointer w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center transition shrink-0"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSavePatientEdit} className="space-y-4">
              {/* Department Transfer */}
              <div className="bg-blue-50/80 p-3.5 rounded-2xl border border-blue-200/80 space-y-2">
                <div className="flex justify-between items-center">
                  <label className="block text-xs font-bold text-blue-900">
                    القسم الطبي المحول منه (Department):
                  </label>
                  <button
                    type="button"
                    onClick={() => setEditCustomDeptMode(!editCustomDeptMode)}
                    className="text-[11px] text-blue-600 hover:underline font-bold cursor-pointer"
                  >
                    {editCustomDeptMode ? 'اختر من القائمة' : '+ كتابة قسم جديد'}
                  </button>
                </div>

                {editCustomDeptMode ? (
                  <input
                    type="text"
                    placeholder="اكتب اسم القسم الجديد..."
                    value={editCustomDeptName}
                    onChange={(e) => setEditCustomDeptName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-blue-300 rounded-xl focus:ring-2 focus:ring-blue-500/30 bg-white text-slate-800 shadow-xs"
                  />
                ) : (
                  <select
                    value={patientToEdit.department || ''}
                    onChange={(e) => setPatientToEdit({ ...patientToEdit, department: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/30 bg-white text-slate-800 shadow-xs"
                  >
                    <option value="">-- اختر القسم الطبي --</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.nameAr || d.name}>
                        {d.nameAr ? `${d.nameAr} (${d.name})` : d.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Age & Gender inside Edit Modal */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    العمر / Age
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      min="0"
                      max={normalizeAgeUnit(patientToEdit.ageUnit) === 'days' ? 3650 : normalizeAgeUnit(patientToEdit.ageUnit) === 'months' ? 240 : 125}
                      value={patientToEdit.ageValue ?? patientToEdit.ageYears ?? ''}
                      onChange={(e) => {
                        const raw = e.target.value;
                        const num = raw === '' ? null : Math.trunc(Number(raw));
                        setPatientToEdit({
                          ...patientToEdit,
                          ageValue: num,
                          ageYears:
                            num === null
                              ? null
                              : normalizeAgeUnit(patientToEdit.ageUnit) === 'days'
                              ? 0
                              : normalizeAgeUnit(patientToEdit.ageUnit) === 'months'
                              ? Math.floor(num / 12)
                              : num,
                        });
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/30 bg-white text-slate-800 shadow-xs"
                    />
                    <select
                      value={normalizeAgeUnit(patientToEdit.ageUnit)}
                      onChange={(e) => {
                        const unit = e.target.value as 'years' | 'months' | 'days';
                        const val = patientToEdit.ageValue ?? patientToEdit.ageYears ?? null;
                        setPatientToEdit({
                          ...patientToEdit,
                          ageUnit: unit,
                          ageValue: val,
                          ageYears:
                            val === null
                              ? null
                              : unit === 'days'
                              ? 0
                              : unit === 'months'
                              ? Math.floor(val / 12)
                              : val,
                        });
                      }}
                      className="px-2.5 py-2 text-xs font-bold border border-slate-200 rounded-xl bg-white text-slate-800 shadow-xs shrink-0"
                    >
                      <option value="years">سنة</option>
                      <option value="months">شهر</option>
                      <option value="days">يوم</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    النوع / Gender
                  </label>
                  <select
                    value={patientToEdit.gender || 'male'}
                    onChange={(e) => setPatientToEdit({ ...patientToEdit, gender: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white text-slate-800 shadow-xs"
                  >
                    <option value="male">ذكر (Male)</option>
                    <option value="female">أنثى (Female)</option>
                  </select>
                </div>
              </div>

              {/* Insurance Number */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  الرقم التأميني (Insurance Number)
                </label>
                <input
                  type="text"
                  placeholder="INS-..."
                  value={patientToEdit.insuranceNumber || ''}
                  onChange={(e) => setPatientToEdit({ ...patientToEdit, insuranceNumber: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/30 font-mono bg-white text-slate-800 shadow-xs"
                />
              </div>

              {/* Phone */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  رقم الهاتف / الموبايل
                </label>
                <input
                  type="text"
                  value={patientToEdit.phone || ''}
                  onChange={(e) => setPatientToEdit({ ...patientToEdit, phone: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/30 bg-white text-slate-800 shadow-xs"
                />
              </div>

              {/* Clinical Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  ملاحظات سريرية أو تشخيص
                </label>
                <input
                  type="text"
                  value={patientToEdit.notes || ''}
                  onChange={(e) => setPatientToEdit({ ...patientToEdit, notes: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/30 bg-white text-slate-800 shadow-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200/80">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  onClick={() => setPatientToEdit(null)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors cursor-pointer"
                >
                  إلغاء
                </motion.button>
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  disabled={savingEdit}
                  className="px-5 py-2 brand-blue-pill hover:brightness-105 text-white rounded-full text-xs font-bold shadow-brand-blue cursor-pointer"
                >
                  {savingEdit ? 'جاري الحفظ...' : 'حفظ التعديلات'}
                </motion.button>
              </div>
            </form>
          </motion.div>
        </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
      {/* Lab ID Follow-Up Barcode Card Modal */}
      <FollowUpCardModal
        patient={followUpPatient}
        onClose={() => setFollowUpPatient(null)}
      />

      {/* Existing Patient Detected Popup (Calm Vora Modal — Two Actions) */}
      <MotionModal
        isOpen={Boolean(existingPatientDialog)}
        onClose={() => setExistingPatientDialog(null)}
        className="max-w-md w-full bg-white rounded-[24px] border border-[#EAECEF] shadow-2xl"
        zIndexClass="z-[100020]"
        ariaLabel="المريض مسجل بالفعل"
      >
        {existingPatientDialog && (
          <div dir="rtl" className="p-5 sm:p-6 space-y-4 text-[#0F172A]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-[#EAF7F5] text-[#0F766E] border border-[#CBE8E3] flex items-center justify-center shrink-0">
                  <UserCheck className="w-5 h-5" strokeWidth={2.1} />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <h3 className="text-base font-extrabold text-[#0F172A]">
                    المريض مسجل بالفعل
                  </h3>
                  <p className="text-xs text-[#64748B] leading-relaxed">
                    بيانات المريض موجودة عندي في النظام. اختر الخطوة التالية:
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="إغلاق"
                onClick={() => setExistingPatientDialog(null)}
                className="w-8 h-8 rounded-full hover:bg-[#F1F5F9] text-[#64748B] hover:text-[#0F172A] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-[18px] bg-[#F6F8FA] border border-[#EAEEF2] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold text-sm text-[#0F172A] truncate">
                    {existingPatientDialog.patient.nameAr || existingPatientDialog.patient.name}
                  </div>
                  {existingPatientDialog.patient.nameAr && existingPatientDialog.patient.name && (
                    <div className="text-xs text-[#64748B] truncate" dir="ltr">
                      {existingPatientDialog.patient.name}
                    </div>
                  )}
                </div>
                <span
                  className="px-2.5 py-0.5 rounded-full bg-white border border-[#E2E8F0] font-mono text-xs font-semibold text-[#334155]"
                  dir="ltr"
                >
                  {existingPatientDialog.patient.patientCode}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {existingPatientDialog.matchReasons.map((reason) => (
                  <span
                    key={reason}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                      reason === 'insurance' || reason === 'nationalId'
                        ? 'bg-[#EAF7F5] text-[#0F766E] border-[#CBE8E3]'
                        : 'bg-white text-[#475569] border-[#E2E8F0]'
                    }`}
                  >
                    {MATCH_REASON_LABELS[reason] || reason}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-[#E6EBF0] text-xs">
                <div>
                  <span className="text-[11px] text-[#64748B] block">السن والنوع</span>
                  <strong className="font-semibold text-[#1E293B]">
                    {existingPatientDialog.patient.gender === 'female' ? 'أنثى' : 'ذكر'} •{' '}
                    {getPatientAgeDisplayAr(existingPatientDialog.patient, true)}
                  </strong>
                </div>
                <div>
                  <span className="text-[11px] text-[#64748B] block">الرقم التأميني</span>
                  <strong className="font-mono font-semibold text-[#1E293B]" dir="ltr">
                    {existingPatientDialog.patient.insuranceNumber || '—'}
                  </strong>
                </div>
                {existingPatientDialog.patient.department && (
                  <div>
                    <span className="text-[11px] text-[#64748B] block">القسم</span>
                    <strong className="font-semibold text-[#1E293B]">
                      {existingPatientDialog.patient.department}
                    </strong>
                  </div>
                )}
                <div>
                  <span className="text-[11px] text-[#64748B] block">الزيارات السابقة</span>
                  <strong className="font-semibold text-[#1E293B]">
                    {existingPatientDialog.patient._count?.orders ?? 0} طلبات
                  </strong>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  const id = existingPatientDialog.patient.id;
                  resetRegistrationModal();
                  router.push(`/orders/new?patientId=${encodeURIComponent(id)}`);
                }}
                className="min-h-[44px] px-4 py-2.5 rounded-full brand-blue-pill text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <FlaskConical className="w-4 h-4 shrink-0" />
                <span>طلب فحص جديد</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const id = existingPatientDialog.patient.id;
                  resetRegistrationModal();
                  router.push(`/patients/${encodeURIComponent(id)}`);
                }}
                className="min-h-[44px] px-4 py-2.5 rounded-full bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#0F172A] border border-[#E2E8F0] text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <FileText className="w-4 h-4 shrink-0 text-[#334155]" />
                <span>صفحة المريض والسجل</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#F1F5F9] text-[11px]">
              <button
                type="button"
                onClick={() => setExistingPatientDialog(null)}
                className="text-[#64748B] hover:text-[#0F172A] font-semibold transition-colors cursor-pointer"
              >
                رجوع لتعديل البيانات
              </button>
              {existingPatientDialog.fromSubmit && (
                <button
                  type="button"
                  disabled={savingPatient}
                  onClick={() => {
                    setExistingPatientDialog(null);
                    void submitNewPatient(true);
                  }}
                  className="text-[#0F766E] hover:text-[#115E59] font-semibold underline cursor-pointer disabled:opacity-50"
                >
                  تسجيل كحالة منفصلة على أي حال
                </button>
              )}
            </div>
          </div>
        )}
      </MotionModal>
    </div>
  );
}
