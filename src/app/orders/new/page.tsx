'use client';

import React, { useState, useEffect, useMemo, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import {
  Building2,
  Check,
  CheckCircle2,
  Circle,
  CircleDot,
  ClipboardList,
  Layers,
  Lightbulb,
  Pencil,
  Search,
  ShoppingCart,
  Siren,
  Sparkles,
  Star,
  Trash2,
  User,
  X,
  XCircle,
} from 'lucide-react';
import { MotionModal, springSmooth, easeApple } from '@/components/ui/Motion';
import { useFeedback } from '@/components/ui/Feedback';
import { OrderBuilderSkeleton } from '@/components/ui/Skeleton';
import { transliterateArabicName } from '@/lib/transliterate';
import {
  handleForceArabicKeyDown,
  handleForceEnglishKeyDown,
  mapArKeysToEn,
  mapEnKeysToAr,
} from '@/lib/keyboardLayout';
import { expandPatientFollowUpBarcode } from '@/lib/barcode128';
import {
  buildClinicalCatalog,
  getDepartmentTheme,
  resolveCustomPanelTests,
  type CategoryCatalogItem,
  type ClinicalTest,
  type CustomPanelItem,
} from '@/lib/clinicalCatalog';
import {
  computeNormalizedAgeFields,
  getPatientAgeDisplayAr,
  getPatientAgeInputParts,
  type AgeUnit,
} from '@/lib/ageHelper';

type Category = CategoryCatalogItem;
type CustomPanel = CustomPanelItem;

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
  notes?: string | null;
  createdAt?: string | Date;
}

export type { ClinicalTest };

function NewOrderForm() {
  const router = useRouter();
  const { notify, confirm } = useFeedback();
  const searchParams = useSearchParams();
  const defaultPatientId = searchParams.get('patientId') || '';

  // Data states
  const [patients, setPatients] = useState<Patient[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [customPanels, setCustomPanels] = useState<CustomPanel[]>([]);
  const [departmentsList, setDepartmentsList] = useState<any[]>([]);
  const [enablePricing, setEnablePricing] = useState(false);
  const [showArabicNames, setShowArabicNames] = useState(true);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Selected Order State
  const [selectedPatientId, setSelectedPatientId] = useState(defaultPatientId);
  const [basket, setBasket] = useState<ClinicalTest[]>([]);
  const [priority, setPriority] = useState('routine');
  const [paidAmount, setPaidAmount] = useState('0');
  const [notes, setNotes] = useState('');
  const [showClinicalNotesModal, setShowClinicalNotesModal] = useState(false);
  const [fastingHours, setFastingHours] = useState('');
  const [clinicalFlags, setClinicalFlags] = useState<string[]>([]);
  const [outsideSamples, setOutsideSamples] = useState<string[]>([]);

  // Patient List Filter ('today' vs 'all')
  const [patientFilter, setPatientFilter] = useState<'today' | 'all'>('today');

  // Barcode Scan & Quick Patient Search
  const [barcodeScanQuery, setBarcodeScanQuery] = useState('');
  const [scanMessage, setScanMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const barcodeInputRef = useRef<HTMLInputElement>(null);

  // Comprehensive Edit Patient Modal State
  const [showEditPatientModal, setShowEditPatientModal] = useState(false);
  const [editPatientNameAr, setEditPatientNameAr] = useState('');
  const [editPatientName, setEditPatientName] = useState('');
  const [editPatientAge, setEditPatientAge] = useState('');
  const [editPatientAgeUnit, setEditPatientAgeUnit] = useState<AgeUnit>('years');
  const [editPatientGender, setEditPatientGender] = useState('male');
  const [editPatientBloodGroup, setEditPatientBloodGroup] = useState('');
  const [editPatientDept, setEditPatientDept] = useState('');
  const [editPatientCustomDept, setEditPatientCustomDept] = useState('');
  const [isCustomDeptMode, setIsCustomDeptMode] = useState(false);
  const [editPatientInsurance, setEditPatientInsurance] = useState('');
  const [editPatientPhone, setEditPatientPhone] = useState('');
  const [editPatientNationalId, setEditPatientNationalId] = useState('');
  const [editPatientNotes, setEditPatientNotes] = useState('');
  const [savingPatient, setSavingPatient] = useState(false);

  // Test Selection Tabs & Search State
  const [activeTab, setActiveTab] = useState<'all' | 'grouped' | 'custom'>('all');
  const [testSearchQuery, setTestSearchQuery] = useState('');
  const [searchMode, setSearchMode] = useState<'contains' | 'starts_with'>('contains');
  const testSearchInputRef = useRef<HTMLInputElement>(null);
  const [todayOrders, setTodayOrders] = useState<any[]>([]);
  const [selectedPatientTodayOrder, setSelectedPatientTodayOrder] = useState<any | null>(null);
  const [addingToExisting, setAddingToExisting] = useState(false);

  // Custom Panel Creator & Editor State
  const [showNewPanelModal, setShowNewPanelModal] = useState(false);
  const [newPanelName, setNewPanelName] = useState('');
  const [newPanelNameAr, setNewPanelNameAr] = useState('');
  const [newPanelDept, setNewPanelDept] = useState('');
  const [newPanelSelectedTests, setNewPanelSelectedTests] = useState<string[]>([]);

  // Edit Custom Panel Modal State
  const [showEditPanelModal, setShowEditPanelModal] = useState(false);
  const [editingPanelId, setEditingPanelId] = useState('');
  const [editPanelName, setEditPanelName] = useState('');
  const [editPanelNameAr, setEditPanelNameAr] = useState('');
  const [editPanelDept, setEditPanelDept] = useState('');
  const [editPanelSelectedTests, setEditPanelSelectedTests] = useState<string[]>([]);
  const [savingPanel, setSavingPanel] = useState(false);

  // Open Edit Panel Modal with pre-filled values
  const openEditCustomPanelModal = (panel: CustomPanel, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingPanelId(panel.id);
    setEditPanelName(panel.name);
    setEditPanelNameAr(panel.nameAr || panel.name);
    setEditPanelDept(panel.department || '');
    let codes: string[] = [];
    try {
      codes = JSON.parse(panel.testCodes || '[]');
    } catch {}
    setEditPanelSelectedTests(codes);
    setShowEditPanelModal(true);
  };

  // Delete Custom Panel
  const handleDeleteCustomPanel = async (panel: CustomPanel, e: React.MouseEvent) => {
    e.stopPropagation();
    const confirmed = await confirm({
      title: 'حذف الباقة المخصصة',
      message: `هل أنت متأكد من حذف باقة "${panel.nameAr || panel.name}" نهائياً؟`,
      confirmLabel: 'حذف',
      danger: true,
    });
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/custom-panels/${panel.id}`, { method: 'DELETE' });
      if (res.ok) {
        setCustomPanels((prev) => prev.filter((p) => p.id !== panel.id));
      } else {
        notify('فشل حذف الباقة المخصصة', 'error');
      }
    } catch (err) {
      console.error(err);
      notify('حدث خطأ في الاتصال أثناء حذف الباقة', 'error');
    }
  };

  // Save Edit Custom Panel
  const handleSaveEditPanel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editPanelName.trim() && !editPanelNameAr.trim()) {
      notify('يرجى كتابة اسم الباقة', 'warning');
      return;
    }
    if (editPanelSelectedTests.length === 0) {
      notify('يرجى اختيار تحليل واحد على الأقل للباقة', 'warning');
      return;
    }

    setSavingPanel(true);
    try {
      const res = await fetch(`/api/custom-panels/${editingPanelId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editPanelName.trim() || editPanelNameAr.trim(),
          nameAr: editPanelNameAr.trim() || editPanelName.trim(),
          department: editPanelDept.trim() || null,
          testCodes: editPanelSelectedTests,
        }),
      });

      if (res.ok) {
        const updated = await res.json();
        setCustomPanels((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        setShowEditPanelModal(false);
      } else {
        notify('فشل حفظ تعديلات الباقة', 'error');
      }
    } catch (err) {
      console.error(err);
      notify('خطأ أثناء حفظ الباقة', 'error');
    } finally {
      setSavingPanel(false);
    }
  };

  // Check if patient was registered today
  const isCreatedToday = (dateVal?: string | Date) => {
    if (!dateVal) return false;
    const d = new Date(dateVal);
    const today = new Date();
    return (
      d.getFullYear() === today.getFullYear() &&
      d.getMonth() === today.getMonth() &&
      d.getDate() === today.getDate()
    );
  };

  // Load initial data and lab settings
  useEffect(() => {
    async function loadData() {
      try {
        const now = new Date();
        const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

        const [patRes, catRes, panelRes, deptRes, settingsRes, ordersRes] = await Promise.all([
          fetch('/api/patients'),
          fetch('/api/categories'),
          fetch('/api/custom-panels'),
          fetch('/api/departments'),
          fetch('/api/settings'),
          fetch(`/api/orders?date=${todayStr}`),
        ]);

        const pats = await patRes.json();
        const cats = await catRes.json();
        const panels = await panelRes.json();
        const depts = await deptRes.json();
        const settings = await settingsRes.json();
        const ordersData = await ordersRes.json();

        setPatients(Array.isArray(pats) ? pats : []);
        setCategories(Array.isArray(cats) ? cats : []);
        setCustomPanels(Array.isArray(panels) ? panels : []);
        setDepartmentsList(Array.isArray(depts) ? depts : []);
        setTodayOrders(Array.isArray(ordersData) ? ordersData : []);

        if (Array.isArray(settings)) {
          const sMap: Record<string, string> = {};
          settings.forEach((s: any) => (sMap[s.key] = s.value));
          setEnablePricing(sMap['enable_pricing'] === 'true');
          setShowArabicNames(sMap['show_arabic_test_names'] !== 'false');
        }

        if (defaultPatientId) {
          setSelectedPatientId(defaultPatientId);
        } else if (pats.length > 0 && !selectedPatientId) {
          const todayPatient = pats.find((p: any) => isCreatedToday(p.createdAt));
          setSelectedPatientId(todayPatient ? todayPatient.id : pats[0].id);
        }
      } catch (err) {
        console.error('Failed to load initial data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [defaultPatientId]);

  const selectedPatient = patients.find((p) => p.id === selectedPatientId);

  useEffect(() => {
    let active = true;
    if (!selectedPatientId) {
      setSelectedPatientTodayOrder(null);
      return;
    }
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    fetch(`/api/orders?patientId=${encodeURIComponent(selectedPatientId)}&date=${todayStr}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((list) => {
        if (!active || !Array.isArray(list)) return;
        const found = list.find((o: any) => o.status !== 'cancelled') || null;
        setSelectedPatientTodayOrder(found);
      })
      .catch(() => {
        // Fallback to cached todayOrders below
      });
    return () => {
      active = false;
    };
  }, [selectedPatientId]);

  const patientTodayOrder = useMemo(() => {
    if (!selectedPatientId) return null;
    if (
      selectedPatientTodayOrder &&
      selectedPatientTodayOrder.patient?.id === selectedPatientId &&
      selectedPatientTodayOrder.status !== 'cancelled'
    ) {
      return selectedPatientTodayOrder;
    }
    return todayOrders.find((o: any) => o.patient?.id === selectedPatientId && o.status !== 'cancelled') || null;
  }, [todayOrders, selectedPatientTodayOrder, selectedPatientId]);

  // Compute Today's Patients vs All Patients
  const todaysPatients = useMemo(() => {
    return patients.filter((p) => isCreatedToday(p.createdAt));
  }, [patients]);

  const displayedPatients = useMemo(() => {
    if (patientFilter === 'today') {
      return todaysPatients;
    }
    return patients;
  }, [patientFilter, todaysPatients, patients]);

  // Open Edit Patient Modal with pre-filled state
  const openEditModal = () => {
    if (!selectedPatient) return;
    setEditPatientNameAr(selectedPatient.nameAr || '');
    setEditPatientName(selectedPatient.name || '');
    const { ageValueStr, ageUnit } = getPatientAgeInputParts(selectedPatient);
    setEditPatientAge(ageValueStr);
    setEditPatientAgeUnit(ageUnit);
    setEditPatientGender(selectedPatient.gender || 'male');
    setEditPatientBloodGroup(selectedPatient.bloodGroup || '');
    setEditPatientDept(selectedPatient.department || '');
    setIsCustomDeptMode(false);
    setEditPatientCustomDept('');
    setEditPatientInsurance(selectedPatient.insuranceNumber || '');
    setEditPatientPhone(selectedPatient.phone || '');
    setEditPatientNationalId(selectedPatient.nationalId || '');
    setEditPatientNotes(selectedPatient.notes || '');
    setShowEditPatientModal(true);
  };

  // Handle Barcode Scan or Text Search for Patient (searches across all patient records + Lab ID follow-up barcode)
  const handleBarcodeScan = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = barcodeScanQuery.trim();
    if (!query) return;

    const lower = query.toLowerCase();
    const followUpCodes = expandPatientFollowUpBarcode(query).map((c) => c.toLowerCase());

    let found: Patient | undefined = patients.find(
      (p) =>
        p.patientCode.toLowerCase() === lower ||
        p.patientCode.toLowerCase() === `p-${lower}` ||
        followUpCodes.includes(p.patientCode.toLowerCase()) ||
        (p.nationalId && p.nationalId.includes(query)) ||
        (p.insuranceNumber && p.insuranceNumber.toLowerCase().includes(lower)) ||
        (p.phone && p.phone.includes(query)) ||
        (p.nameAr && p.nameAr.includes(query)) ||
        (p.name && p.name.toLowerCase().includes(lower))
    );

    if (!found) {
      try {
        const res = await fetch(`/api/patients/lookup?query=${encodeURIComponent(query)}`);
        if (res.ok) {
          const data = await res.json();
          if (data?.found && data.patient) {
            const matched: Patient = data.patient;
            found = matched;
            setPatients((prev) =>
              prev.some((item) => item.id === matched.id) ? prev : [matched, ...prev]
            );
          }
        }
      } catch {
        // fallback to not-found message cleanly
      }
    }

    if (found) {
      setSelectedPatientId(found.id);
      setScanMessage({
        type: 'success',
        text: `تم العثور على المريض: ${found.nameAr || found.name} (${found.patientCode}) - ${found.department ? `القسم: ${found.department}` : 'بدون قسم'}`,
      });
      setBarcodeScanQuery('');
    } else {
      setScanMessage({
        type: 'error',
        text: `لم يتم العثور على مريض بالبحث "${query}" في قاعدة بيانات المستشفى`,
      });
    }

    setTimeout(() => {
      setScanMessage(null);
    }, 4500);
  };

  // Save All Patient Updates (Name Ar, Name En, Age, Gender, Blood, Dept, Insurance, Phone, National ID)
  const handleSavePatientUpdates = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;

    if (!editPatientNameAr.trim() && !editPatientName.trim()) {
      notify('يرجى إدخال اسم المريض على الأقل', 'warning');
      return;
    }

    const hasAgeInput = editPatientAge.trim().length > 0;
    const ageComputed = hasAgeInput ? computeNormalizedAgeFields(editPatientAge, editPatientAgeUnit) : null;
    if (hasAgeInput && !ageComputed) {
      notify('قيمة السن غير صالحة لهذه الوحدة', 'warning');
      return;
    }

    setSavingPatient(true);
    try {
      const finalDept = isCustomDeptMode ? editPatientCustomDept.trim() : editPatientDept.trim();

      const res = await fetch(`/api/patients/${selectedPatient.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nameAr: editPatientNameAr.trim() || null,
          name: editPatientName.trim() || undefined,
          ageYears: ageComputed ? ageComputed.ageYears : null,
          ageValue: ageComputed ? ageComputed.ageValue : null,
          ageUnit: ageComputed ? ageComputed.ageUnit : editPatientAgeUnit,
          gender: editPatientGender,
          bloodGroup: editPatientBloodGroup || null,
          department: finalDept || null,
          insuranceNumber: editPatientInsurance.trim() || null,
          phone: editPatientPhone.trim() || null,
          nationalId: editPatientNationalId.trim() || null,
          notes: editPatientNotes.trim() || null,
        }),
      });

      if (res.ok) {
        const updated = await res.json();
        setPatients((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        setShowEditPatientModal(false);
        setIsCustomDeptMode(false);
        setEditPatientCustomDept('');
      } else {
        const err = await res.json();
        notify(`Error: ${err.error || 'فشل تحديث بيانات المريض'}`, 'error');
      }
    } catch (err) {
      console.error(err);
      notify('Network error while updating patient', 'error');
    } finally {
      setSavingPatient(false);
    }
  };

  // -------------------------------------------------------------
  // BUILD CLINICAL CATALOG OF TESTS
  // -------------------------------------------------------------
  const clinicalCatalog = useMemo(() => {
    return buildClinicalCatalog(categories);
  }, [categories]);

  // Filter clinical tests based on search query and search mode
  const filteredCatalog = useMemo(() => {
    if (!testSearchQuery.trim()) return clinicalCatalog;
    const q = testSearchQuery.trim().toLowerCase();

    return clinicalCatalog.filter((test) => {
      const nameEn = test.name.toLowerCase();
      const nameAr = (test.nameAr || '').toLowerCase();
      const code = test.code.toLowerCase();
      const summary = (test.parametersSummary || '').toLowerCase();

      if (searchMode === 'starts_with') {
        return nameEn.startsWith(q) || nameAr.startsWith(q) || code.startsWith(q);
      }
      return nameEn.includes(q) || nameAr.includes(q) || code.includes(q) || summary.includes(q);
    });
  }, [clinicalCatalog, testSearchQuery, searchMode]);

  const filteredCustomPanels = useMemo(() => {
    if (!testSearchQuery.trim()) return customPanels;
    const q = testSearchQuery.trim().toLowerCase();
    return customPanels.filter((p) => {
      const name = p.name.toLowerCase();
      const nameAr = (p.nameAr || '').toLowerCase();
      const dept = (p.department || '').toLowerCase();
      if (searchMode === 'starts_with') {
        return name.startsWith(q) || nameAr.startsWith(q);
      }
      return name.includes(q) || nameAr.includes(q) || dept.includes(q);
    });
  }, [customPanels, testSearchQuery, searchMode]);

  // Group filtered catalog by laboratory department
  const departmentCatalog = useMemo(() => {
    const map: Record<string, ClinicalTest[]> = {};
    filteredCatalog.forEach((test) => {
      const dept = test.department || 'other';
      if (!map[dept]) map[dept] = [];
      map[dept].push(test);
    });
    return map;
  }, [filteredCatalog]);

  const firstVisibleTest = useMemo(() => {
    if (activeTab === 'grouped') {
      const firstDept = Object.values(departmentCatalog)[0];
      return firstDept?.[0] || null;
    }
    if (activeTab === 'all') {
      return filteredCatalog[0] || null;
    }
    return null;
  }, [activeTab, departmentCatalog, filteredCatalog]);

  const firstVisibleCustomPanel = useMemo(() => {
    return activeTab === 'custom' ? filteredCustomPanels[0] || null : null;
  }, [activeTab, filteredCustomPanels]);

  // -------------------------------------------------------------
  // BASKET OPERATIONS (CLINICAL TESTS WITH INDIVIDUAL REMOVAL)
  // -------------------------------------------------------------

  // Toggle single test in basket
  const toggleTestInBasket = (test: ClinicalTest) => {
    setBasket((prev) => {
      const exists = prev.some((b) => b.id === test.id);
      if (exists) {
        return prev.filter((b) => b.id !== test.id);
      }
      return [...prev, test];
    });
  };

  // Remove single test from basket
  const removeTestFromBasket = (testId: string) => {
    setBasket((prev) => prev.filter((b) => b.id !== testId));
  };

  // Toggle Custom Panel (e.g. Oncology Profile -> ALT, AST, Creatinine, Urea)
  const toggleCustomPanelInBasket = (panel: CustomPanel) => {
    const panelTests = resolveCustomPanelTests(panel, clinicalCatalog);
    if (panelTests.length === 0) return;

    const allAlreadyInBasket = panelTests.every((pt) => basket.some((b) => b.id === pt.id));

    if (allAlreadyInBasket) {
      // Remove all tests of this panel
      const idsToRemove = new Set(panelTests.map((pt) => pt.id));
      setBasket((prev) => prev.filter((b) => !idsToRemove.has(b.id)));
    } else {
      // Add constituent tests unpacked one by one
      setBasket((prev) => {
        const existingIds = new Set(prev.map((b) => b.id));
        const newItems: ClinicalTest[] = [];
        panelTests.forEach((pt) => {
          if (!existingIds.has(pt.id)) {
            newItems.push(pt);
            existingIds.add(pt.id);
          }
        });
        return [...prev, ...newItems];
      });
    }
  };

  const getCustomPanelStatus = (panel: CustomPanel) => {
    const panelTests = resolveCustomPanelTests(panel, clinicalCatalog);
    if (panelTests.length === 0) return { active: false, count: 0, total: 0 };
    const selCount = panelTests.filter((pt) => basket.some((b) => b.id === pt.id)).length;
    return {
      active: selCount === panelTests.length,
      count: selCount,
      total: panelTests.length,
    };
  };

  // Total price calculation if pricing is enabled
  const totalPrice = useMemo(() => {
    return basket.reduce((sum, item) => sum + (item.price || 50), 0);
  }, [basket]);

  const handleAddBasketToExistingOrder = async () => {
    if (!patientTodayOrder) return;
    if (basket.length === 0) {
      notify('يرجى اختيار تحليل واحد على الأقل في السلة / Please select at least one test', 'warning');
      return;
    }
    setAddingToExisting(true);
    try {
      const itemsPayload = basket.map((item) => ({
        categoryId: item.categoryId,
        testDefinitionId: item.testDefinitionId || null,
        testParameterIds: item.testParameterIds || null,
        price: item.price,
      }));
      const res = await fetch(`/api/orders/${patientTodayOrder.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ addItems: itemsPayload }),
      });
      if (res.ok) {
        router.push(`/workstation/${patientTodayOrder.id}`);
        router.refresh();
      } else {
        const err = await res.json().catch(() => ({}));
        notify('Error: ' + (err.error || 'تعذر إضافة التحاليل للطلب الحالي'), 'error');
      }
    } catch (err: any) {
      notify('Failed: ' + err.message, 'error');
    } finally {
      setAddingToExisting(false);
    }
  };

  const createSeparateNewOrder = async () => {
    if (!selectedPatientId) {
      notify('يرجى اختيار مريض أو تسجيله أولاً / Please select a patient', 'warning');
      return;
    }
    if (basket.length === 0) {
      notify('يرجى اختيار تحليل واحد على الأقل في السلة / Please select at least one test', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const itemsPayload = basket.map((item) => ({
        categoryId: item.categoryId,
        testDefinitionId: item.testDefinitionId || null,
        testParameterIds: item.testParameterIds || null,
        price: item.price,
      }));

      const clinicalSummaryParts: string[] = [];
      if (fastingHours.trim()) clinicalSummaryParts.push(`صائم ${fastingHours.trim()} ساعة`);
      if (clinicalFlags.length > 0) clinicalSummaryParts.push(clinicalFlags.join(' • '));
      if (outsideSamples.length > 0) {
        clinicalSummaryParts.push(`عينة مسحوبة خارج المعمل (${outsideSamples.join(', ')})`);
      }
      if (notes.trim()) clinicalSummaryParts.push(notes.trim());

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientId: selectedPatientId,
          items: itemsPayload,
          priority,
          isExternalSample: outsideSamples.length > 0,
          paidAmount: enablePricing ? parseFloat(paidAmount) || 0 : 0,
          notes: clinicalSummaryParts.join(' | ') || undefined,
        }),
      });

      if (res.ok) {
        const order = await res.json();
        router.push(`/workstation/${order.id}`);
        router.refresh();
      } else {
        const err = await res.json();
        notify('Error: ' + err.error, 'error');
      }
    } catch (err: any) {
      notify('Submission failed: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Submit Order: automatically add to patient's active today order when present
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId) {
      notify('يرجى اختيار مريض أو تسجيله أولاً / Please select a patient', 'warning');
      return;
    }
    if (basket.length === 0) {
      notify('يرجى اختيار تحليل واحد على الأقل في السلة / Please select at least one test', 'warning');
      return;
    }

    if (patientTodayOrder) {
      await handleAddBasketToExistingOrder();
      return;
    }

    await createSeparateNewOrder();
  };

  if (loading) {
    return <OrderBuilderSkeleton />;
  }

  const renderCatalogTestCard = (test: ClinicalTest) => {
    const isSelected = basket.some((b) => b.id === test.id);
    return (
      <motion.div
        key={test.id}
        whileTap={{ scale: 0.99 }}
        transition={{ duration: 0.14 }}
        onClick={() => toggleTestInBasket(test)}
        title={test.parametersSummary}
        className={`group relative p-3 min-h-[72px] rounded-xl border cursor-pointer transition-[background-color,border-color,color,box-shadow,transform] flex items-start justify-between gap-2.5 ${
          isSelected
            ? 'brand-blue-pill border-blue-600 text-white shadow-sm font-bold'
            : 'bg-white hover:bg-slate-50/90 border-slate-200/90 hover:border-blue-300 text-slate-900 shadow-2xs'
        }`}
      >
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-start gap-2">
            <span
              className={`mt-0.5 inline-flex items-center shrink-0 ${
                isSelected ? 'text-white' : 'text-slate-400 group-hover:text-blue-500'
              }`}
            >
              {isSelected ? (
                <Check className="w-4 h-4" strokeWidth={2.6} />
              ) : (
                <Circle className="w-4 h-4" strokeWidth={2} />
              )}
            </span>
            <span className="text-[13px] font-bold leading-snug line-clamp-2 break-words">
              {test.name}
            </span>
          </div>

          {showArabicNames && test.nameAr && (
            <div
              className={`text-[11px] font-arabic leading-snug line-clamp-1 pr-6 ${
                isSelected ? 'text-white/90' : 'text-slate-500 font-medium'
              }`}
            >
              {test.nameAr}
            </div>
          )}

          <div className="flex items-center gap-1.5 flex-wrap pr-6 pt-0.5">
            <span
              className={`text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded-md ${
                isSelected
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 text-slate-600 border border-slate-200/70'
              }`}
            >
              {test.categoryCode}
            </span>
          </div>
        </div>

        <div className="shrink-0 text-right">
          {test.parametersCount > 1 ? (
            <span
              className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-pill ${
                isSelected
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 text-slate-600 border border-slate-200/70'
              }`}
            >
              {test.parametersCount} عنصر
            </span>
          ) : (
            <span
              className={`text-[11px] font-mono font-semibold ${
                isSelected ? 'text-white/80' : 'text-slate-400'
              }`}
            >
              1
            </span>
          )}
        </div>
      </motion.div>
    );
  };

  return (
    <>
    <form
      onSubmit={handleSubmit}
      onKeyDown={(e) => {
        // Prevent accidental form submission when pressing Enter inside inputs/selects
        if (
          e.key === 'Enter' &&
          (e.target as HTMLElement)?.tagName !== 'TEXTAREA' &&
          (e.target as HTMLElement)?.getAttribute('type') !== 'submit'
        ) {
          e.preventDefault();
        }
      }}
      className="flex flex-col gap-3 lg:h-[calc(100dvh-125px)] lg:max-h-[calc(100dvh-125px)] lg:overflow-hidden text-slate-800"
    >
      {/* ========================================================= */}
      {/* 1. TOP PATIENT CONTROL BAR (Zero-Scroll 3-Zone Control)   */}
      {/* ========================================================= */}
      <div className="glass-light-surface rounded-3xl border border-white/85 shadow-light-glass p-3 shrink-0">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch">
          
          {/* ------------------------------------------------------- */}
          {/* ZONE 1 (lg:col-span-4): Search & Select Patient         */}
          {/* ------------------------------------------------------- */}
          <div className="lg:col-span-4 bg-white p-3.5 rounded-[20px] border border-[#F0F0F0] flex flex-col justify-between gap-2 shadow-vora-sm">
            {/* Search / Barcode Input */}
            <div className="flex items-center gap-1.5">
              <div className="relative flex-1">
                <input
                  ref={barcodeInputRef}
                  type="text"
                  placeholder="باركود التذكرة / كود P-1008 / الاسم / القومي..."
                  value={barcodeScanQuery}
                  onChange={(e) => setBarcodeScanQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleBarcodeScan();
                    }
                  }}
                  className="w-full pl-2 pr-7 py-1.5 text-xs bg-white text-slate-900 placeholder-slate-400 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 font-mono"
                />
                <span className="absolute right-2 top-2 text-slate-400 text-xs">║▌</span>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.14 }}
                onClick={() => handleBarcodeScan()}
                className="min-h-[38px] sm:min-h-[32px] px-4 py-1.5 brand-blue-pill hover:brightness-105 text-white font-bold text-xs rounded-pill shrink-0 shadow-brand-blue cursor-pointer"
              >
                بحث
              </motion.button>
            </div>

            {/* Patient Dropdown with Today vs All Filter */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-slate-600 flex items-center gap-1">
                  <User className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                  <span>اختيار المريض:</span>
                </span>
                <LayoutGroup id="order-patient-filter">
                  <div className="flex items-center bg-slate-100 p-0.5 rounded-pill border border-slate-200 text-[11px] font-bold">
                    {[
                      { key: 'today' as const, label: `اليوم (${todaysPatients.length})` },
                      { key: 'all' as const, label: `الكل (${patients.length})` },
                    ].map((tab) => {
                      const active = patientFilter === tab.key;
                      return (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => setPatientFilter(tab.key)}
                          className={`relative min-h-[36px] sm:min-h-[24px] px-3 sm:px-2.5 py-1 sm:py-0.5 rounded-pill transition-colors cursor-pointer ${
                            active ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="order-patient-filter-pill"
                              transition={springSmooth}
                              className="absolute inset-0 brand-blue-pill rounded-pill pointer-events-none"
                            />
                          )}
                          <span className="relative z-10">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </LayoutGroup>
              </div>

              <select
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                className="w-full py-1.5 px-2.5 text-xs border border-slate-200 rounded-xl focus:ring-1 focus:ring-blue-500 bg-white text-slate-900 font-medium truncate shadow-2xs"
                required
              >
                <option value="">-- اختر مريض من القائمة --</option>
                {displayedPatients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.patientCode} — {p.nameAr || p.name} {p.department ? `[${p.department}]` : ''}
                  </option>
                ))}
                {displayedPatients.length === 0 && (
                  <option value="" disabled>
                    (لا يوجد مرضى مسجلين اليوم — اضغط &quot;الكل&quot; أو ابحث)
                  </option>
                )}
                {selectedPatient && !displayedPatients.some((p) => p.id === selectedPatient.id) && (
                  <option value={selectedPatient.id}>
                    {selectedPatient.patientCode} — {selectedPatient.nameAr || selectedPatient.name} {selectedPatient.department ? `[${selectedPatient.department}]` : ''}
                  </option>
                )}
              </select>
            </div>
          </div>

          {/* ------------------------------------------------------- */}
          {/* ZONE 2 (lg:col-span-5): Selected Patient Details & Edit */}
          {/* ------------------------------------------------------- */}
          <div className="lg:col-span-5 bg-white border border-[#F0F0F0] rounded-[20px] p-3.5 flex flex-col justify-between shadow-vora-sm">
            {selectedPatient ? (
              <div className="space-y-1.5">
                {/* Patient Arabic Name, English Subtitle, Code, Blood Group, and Edit Button */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-base lg:text-lg font-black text-slate-900 leading-tight">
                        {selectedPatient.nameAr || selectedPatient.name}
                      </h2>
                      <span className="font-mono font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full text-xs shadow-2xs">
                        {selectedPatient.patientCode}
                      </span>
                      {selectedPatient.bloodGroup && (
                        <span className="font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full text-xs">
                          {selectedPatient.bloodGroup}
                        </span>
                      )}
                    </div>
                    {selectedPatient.nameAr && selectedPatient.name && (
                      <p className="text-[11px] text-slate-500 font-medium font-sans truncate">
                        {selectedPatient.name}
                      </p>
                    )}
                  </div>

                  {/* Comprehensive Edit Patient Button */}
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                    onClick={openEditModal}
                    className="self-start sm:self-auto flex items-center gap-1 text-xs min-h-[36px] sm:min-h-[30px] bg-white hover:bg-slate-50 text-blue-700 border border-slate-200 px-3 py-1 rounded-pill font-bold shadow-xs transition-colors shrink-0 cursor-pointer whitespace-nowrap"
                    title="تعديل بيانات المريض بالكامل (الاسم، السن، القسم، الرقم التأميني...)"
                  >
                    <Pencil className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                    <span>تعديل البيانات</span>
                  </motion.button>
                </div>

                {/* Patient Badges: Department, Demographics, Insurance */}
                <div className="flex items-center gap-2 flex-wrap text-xs">
                  {/* Department Badge (Large & Prominent) */}
                  <div className="bg-blue-50 text-blue-700 font-bold px-2.5 py-0.5 rounded-pill border border-blue-200 flex items-center gap-1 shadow-2xs">
                    <Building2 className="w-3 h-3 shrink-0" strokeWidth={2} />
                    <span>القسم: {selectedPatient.department || 'عام'}</span>
                  </div>

                  {/* Age & Gender */}
                  <span className="bg-slate-100 text-slate-700 font-bold px-2.5 py-0.5 rounded-pill border border-slate-200">
                    {getPatientAgeDisplayAr(selectedPatient) !== '—'
                      ? getPatientAgeDisplayAr(selectedPatient)
                      : 'السن غير محدد'}{' '}
                    • {selectedPatient.gender === 'male' ? 'ذكر' : 'أنثى'}
                  </span>

                  {/* Insurance Number */}
                  {selectedPatient.insuranceNumber ? (
                    <span className="font-mono text-blue-700 bg-blue-50 font-bold px-2.5 py-0.5 rounded-pill border border-blue-200">
                      تأمين: {selectedPatient.insuranceNumber}
                    </span>
                  ) : (
                    <span className="text-slate-400 text-[11px]">بدون تأمين</span>
                  )}

                  {patientTodayOrder && (
                    <Link
                      href={`/workstation/${patientTodayOrder.id}`}
                      className="inline-flex items-center gap-1.5 bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-300 px-2.5 py-0.5 rounded-pill font-bold transition-colors"
                      title="المريض لديه طلب مسجل اليوم — اضغط لفتحه مباشرة أو أضف تحاليل السلة إليه"
                    >
                      <span>طلب اليوم: {patientTodayOrder.orderNumber}</span>
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center py-2 text-slate-400">
                <User className="w-6 h-6 mb-1" strokeWidth={1.8} />
                <span className="text-xs font-bold text-slate-800">لم يتم اختيار مريض بعد</span>
                <span className="text-[11px] text-slate-500">اختر مريضاً من القائمة أو امسح الباركود للبدء</span>
              </div>
            )}
          </div>

          {/* ------------------------------------------------------- */}
          {/* ZONE 3 (lg:col-span-3): New Patient Button & Priority   */}
          {/* ------------------------------------------------------- */}
          <div className="lg:col-span-3 bg-white p-3.5 rounded-[20px] border border-[#F0F0F0] flex flex-col justify-between gap-2 shadow-vora-sm">
            {/* New Patient Button & Hospital Badge */}
            <div className="flex items-center justify-between gap-1.5">
              <motion.div whileTap={{ scale: 0.98 }} transition={{ duration: 0.14 }} className="flex-1">
                <Link
                  href="/patients"
                  className="w-full min-h-[40px] sm:min-h-[32px] text-xs text-white brand-blue-pill hover:brightness-105 px-3 py-1.5 rounded-pill font-bold shadow-brand-blue flex items-center justify-center gap-1"
                >
                  <span>+</span> تسجيل مريض جديد
                </Link>
              </motion.div>
              {!enablePricing && (
                <span
                  className="text-[11px] text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-pill font-bold border border-emerald-200 shrink-0 inline-flex items-center gap-1"
                  title="معمل مستشفى العبور (خدمة مجانية)"
                >
                  <Building2 className="w-3 h-3 shrink-0" strokeWidth={2} />
                  <span>مجاني</span>
                </span>
              )}
            </div>

            {/* Priority Selector (Routine, Urgent, STAT) */}
            <div className="space-y-1">
              <div className="text-[11px] font-bold text-slate-600 flex items-center justify-between">
                <span>نوع الطلب والأولوية:</span>
                <span className="text-[11px] text-slate-400 font-mono">Priority</span>
              </div>
              <LayoutGroup id="order-priority">
                <div className="grid grid-cols-3 gap-1 bg-slate-100 p-0.5 rounded-pill border border-slate-200 text-xs">
                  {[
                    { key: 'routine', label: 'عادي', urgentIcon: false },
                    { key: 'urgent', label: 'عاجل', urgentIcon: false },
                    { key: 'stat', label: 'STAT', urgentIcon: true },
                  ].map((item) => {
                    const active = priority === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setPriority(item.key)}
                        className={`relative min-h-[38px] sm:min-h-[28px] py-1.5 sm:py-1 font-bold rounded-pill transition-colors text-center cursor-pointer ${
                          active
                            ? 'text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="order-priority-pill"
                            transition={springSmooth}
                            className={`absolute inset-0 rounded-pill pointer-events-none ${
                              item.key === 'stat'
                                ? 'bg-rose-600 shadow-xs'
                                : 'brand-blue-pill'
                            }`}
                          />
                        )}
                        <span className="relative z-10 inline-flex items-center justify-center gap-1">
                          {item.urgentIcon && <Siren className="w-3 h-3 shrink-0" strokeWidth={2.2} />}
                          <span>{item.label}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </LayoutGroup>
            </div>
          </div>
        </div>

        {/* Scan Message banner if triggered */}
        <AnimatePresence>
          {scanMessage && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className={`mt-2 text-xs py-1.5 px-3 rounded-xl font-semibold overflow-hidden flex items-center gap-1.5 ${
                scanMessage.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}
            >
              {scanMessage.type === 'success' ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
              ) : (
                <XCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
              )}
              <span>{scanMessage.text}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ========================================================= */}
      {/* 2. BODY SECTION: BASKET ON LEFT + TEST SELECTOR ON RIGHT  */}
      {/* ========================================================= */}
      <div className="flex-1 lg:min-h-0 flex flex-col lg:flex-row gap-3 lg:overflow-hidden">
        {/* ------------------------------------------------------- */}
        {/* COLUMN A: SELECTED TESTS BASKET (Mobile bottom, Desktop side) */}
        {/* ------------------------------------------------------- */}
        <div className="order-2 lg:order-1 w-full lg:w-96 flex flex-col max-h-[460px] lg:max-h-none lg:h-full bg-white rounded-[20px] border border-[#F0F0F0] shadow-vora-card overflow-hidden shrink-0">
          {/* Basket Header */}
          <div className="shrink-0 p-3 bg-white/60 border-b border-slate-200/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-blue-600 shrink-0" strokeWidth={2} />
              <div>
                <h3 className="font-bold text-xs text-slate-900">سلة التحاليل المطلوبة</h3>
                <span className="text-[11px] text-slate-500 font-medium">فحوصات مفردة مع زر الحذف</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <motion.span
                key={basket.length}
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.14 }}
                className="text-xs font-bold font-mono brand-blue-pill text-white px-2.5 py-0.5 rounded-pill"
              >
                {basket.length}
              </motion.span>
              {basket.length > 0 && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  onClick={() => setBasket([])}
                  className="text-[11px] text-rose-700 hover:bg-rose-100 font-bold px-2.5 py-0.5 bg-rose-50 rounded-pill border border-rose-200 transition-colors cursor-pointer"
                  title="إفراغ كافة التحاليل من السلة"
                >
                  إفراغ
                </motion.button>
              )}
            </div>
          </div>

          {/* Basket Items List (Internally Scrollable) */}
          <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5 no-scrollbar">
            {basket.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400 space-y-2">
                <ShoppingCart className="w-8 h-8 text-slate-300" strokeWidth={1.6} />
                <p className="text-xs font-bold text-slate-800">السلة فارغة حالياً</p>
                <p className="text-[11px] text-slate-500 max-w-[240px]">
                  اختر فحصاً فردياً أو باقة مخصصة لتنزل تحاليلها في السلة، ويمكنك حذف أي فحص منفرد لاحقاً.
                </p>
              </div>
            ) : (
              <AnimatePresence initial={false}>
                {basket.map((item, idx) => (
                  <motion.div
                    layout
                    key={item.id}
                    initial={{ opacity: 0, x: -12, scale: 0.96 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 12, scale: 0.94 }}
                    transition={springSmooth}
                    className="relative overflow-hidden border border-slate-200/90 bg-white hover:border-slate-300 rounded-xl p-2.5 flex items-center justify-between gap-2 shadow-2xs"
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="w-5 h-5 rounded-full brand-blue-pill text-white text-[11px] font-mono font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-1.5 truncate">
                          <span className="font-bold text-xs text-slate-900 truncate">{item.name}</span>
                          {item.parametersCount > 1 && (
                            <span className="text-[11px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 border border-slate-200/80 font-mono font-bold shrink-0">
                              {item.parametersCount} عناصر
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 truncate">
                          {showArabicNames && item.nameAr && (
                            <span className="font-arabic font-medium truncate text-slate-600">{item.nameAr}</span>
                          )}
                          <span className="text-slate-400 shrink-0">• {item.categoryTitle}</span>
                        </div>
                      </div>
                    </div>

                    {/* Price (if enabled) & Individual Delete Button */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {enablePricing && (
                        <span className="font-mono text-[11px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                          {item.price} EGP
                        </span>
                      )}
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.95 }}
                        transition={{ duration: 0.14 }}
                        onClick={() => removeTestFromBasket(item.id)}
                        className="w-6 h-6 rounded-lg bg-white hover:bg-rose-500 hover:text-white text-slate-500 border border-slate-200 flex items-center justify-center font-bold text-xs transition-colors cursor-pointer"
                        title={`حذف فحص ${item.name} من السلة`}
                      >
                        <X className="w-3.5 h-3.5" strokeWidth={2.2} />
                      </motion.button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>

          {/* Basket Footer (Sticky at bottom of column) */}
          <div className="shrink-0 p-3 bg-white/60 border-t border-slate-200/80 space-y-2">
            {enablePricing ? (
              <div className="space-y-1.5 text-xs bg-white/90 p-2.5 rounded-xl border border-slate-200">
                <div className="flex justify-between items-center">
                  <span className="text-slate-600 font-medium">إجمالي السعر:</span>
                  <span className="font-bold font-mono text-emerald-700 text-base">{totalPrice} EGP</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] text-slate-600">المدفوع:</label>
                  <input
                    type="number"
                    min="0"
                    max={totalPrice}
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(e.target.value)}
                    className="w-24 px-2 py-1 text-xs font-mono font-bold border border-slate-200 rounded-lg bg-white text-slate-900 text-right focus:outline-none focus:border-blue-500"
                  />
                  <span className="text-[11px] text-slate-500">المتبقي:</span>
                  <span className="font-mono font-bold text-slate-900 text-xs">
                    {Math.max(0, totalPrice - (parseFloat(paidAmount) || 0))} EGP
                  </span>
                </div>
              </div>
            ) : (
              <div className="bg-emerald-50 px-2.5 py-1.5 rounded-pill border border-emerald-200 text-center">
                <span className="text-[11px] text-emerald-700 font-bold inline-flex items-center justify-center gap-1">
                  <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
                  <span>تحاليل مجانية لمرضى مستشفى العبور</span>
                </span>
              </div>
            )}

            {patientTodayOrder && (
              <div className="rounded-2xl bg-blue-50/75 border border-blue-200 p-2.5 space-y-1.5">
                <div className="text-[11px] font-bold text-slate-900 flex items-center justify-between gap-2">
                  <span>المريض لديه طلب مسجل اليوم:</span>
                  <span className="font-mono bg-white px-2 py-0.5 rounded-pill border border-blue-200 text-blue-700">
                    {patientTodayOrder.orderNumber}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleAddBasketToExistingOrder}
                    disabled={addingToExisting || basket.length === 0}
                    className="flex-1 py-1.5 px-2.5 rounded-pill bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-bold text-[11px] transition cursor-pointer"
                  >
                    {addingToExisting
                      ? 'جاري الإضافة...'
                      : `إضافة (${basket.length}) لنفس الطلب`}
                  </button>
                  <Link
                    href={`/workstation/${patientTodayOrder.id}`}
                    className="ds-btn-secondary py-1.5 px-2.5 rounded-pill font-bold text-[11px] shrink-0"
                  >
                    فتح الطلب
                  </Link>
                </div>
              </div>
            )}

            {/* RealLab Image 1: Clinical Questions & Taken Outside Lab Strip */}
            <button
              type="button"
              onClick={() => setShowClinicalNotesModal(true)}
              className="w-full py-1.5 px-3 rounded-pill bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[11px] font-bold flex items-center justify-between gap-2 cursor-pointer transition"
            >
              <span className="inline-flex items-center gap-1.5">
                <ClipboardList className="w-3.5 h-3.5 text-slate-500" />
                <span>الاستبيان الطبي وعينات الخارج</span>
              </span>
              {(clinicalFlags.length > 0 || outsideSamples.length > 0 || fastingHours || notes) ? (
                <span className="px-2 py-0.5 rounded-pill bg-blue-50 text-blue-700 font-mono text-[11px]">
                  {clinicalFlags.length + outsideSamples.length + (fastingHours ? 1 : 0)}
                </span>
              ) : (
                <span className="text-[11px] text-slate-400">اختياري</span>
              )}
            </button>

            <motion.button
              type="submit"
              whileTap={{ scale: 0.985 }}
              transition={{ duration: 0.14 }}
              disabled={submitting || addingToExisting || basket.length === 0 || !selectedPatientId}
              className="w-full py-2.5 brand-blue-pill hover:brightness-105 disabled:opacity-40 text-white font-black rounded-pill text-xs shadow-brand-blue flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {submitting || addingToExisting ? (
                addingToExisting ? 'جاري الإضافة للطلب الحالي...' : 'جاري تسجيل الطلب...'
              ) : (
                <>
                  <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
                  <span>
                    {patientTodayOrder
                      ? `إضافة (${basket.length}) لنفس الطلب (${patientTodayOrder.orderNumber}) →`
                      : 'تأكيد التحليل والانتقال للورك استيشن فوراً →'}
                  </span>
                </>
              )}
            </motion.button>

            {patientTodayOrder && (
              <button
                type="button"
                disabled={submitting || addingToExisting || basket.length === 0 || !selectedPatientId}
                onClick={async () => {
                  const ok = await confirm({
                    title: 'إنشاء طلب منفصل',
                    message: `المريض لديه بالفعل طلب مسجل اليوم (${patientTodayOrder.orderNumber}).\nهل تريد إنشاء طلب جديد منفصل برقم جديد بدلاً من الإضافة لنفس الطلب؟`,
                    confirmLabel: 'إنشاء طلب جديد',
                  });
                  if (ok) void createSeparateNewOrder();
                }}
                className="w-full py-1.5 px-3 rounded-pill bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 font-bold text-[11px] transition cursor-pointer"
              >
                أو إنشاء طلب جديد منفصل برقم جديد
              </button>
            )}
          </div>
        </div>

        {/* ------------------------------------------------------- */}
        {/* COLUMN B: TEST SELECTION AREA WITH THE 3 TABS           */}
        {/* ------------------------------------------------------- */}
        <div className="order-1 lg:order-2 flex-1 min-w-0 flex flex-col lg:h-full bg-white rounded-[20px] border border-[#F0F0F0] shadow-vora-card overflow-hidden text-[#0F0F0F]">
          {/* Header Controls: Search + Search Mode + Tabs */}
          <div className="shrink-0 p-3 bg-white/60 border-b border-slate-200/80 space-y-2">
            {/* Search Input Bar */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <input
                  ref={testSearchInputRef}
                  type="text"
                  dir="rtl"
                  placeholder="ابحث باسم أو كود التحليل (ALT, CBC...)"
                  value={testSearchQuery}
                  onChange={(e) => setTestSearchQuery(mapArKeysToEn(e.target.value))}
                  onKeyDown={(e) => {
                    handleForceEnglishKeyDown(e, setTestSearchQuery);
                    if (e.defaultPrevented) return;
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      e.stopPropagation();
                      if (activeTab === 'custom' && firstVisibleCustomPanel) {
                        toggleCustomPanelInBasket(firstVisibleCustomPanel);
                        return;
                      }
                      if (firstVisibleTest) {
                        toggleTestInBasket(firstVisibleTest);
                      }
                    }
                  }}
                  className="w-full min-h-[42px] sm:min-h-[36px] pl-3 pr-9 py-2 text-base sm:text-xs font-semibold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 bg-white text-slate-900 placeholder-slate-400 shadow-2xs"
                />
                <Search className="w-3.5 h-3.5 absolute right-2.5 top-2.5 text-slate-400 pointer-events-none" strokeWidth={2} />
              </div>

              {testSearchQuery && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  onClick={() => setTestSearchQuery('')}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-pill transition-colors cursor-pointer"
                >
                  مسح
                </motion.button>
              )}

              {/* Search Matching Mode Pills */}
              <LayoutGroup id="order-search-mode">
                <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-pill border border-slate-200 text-[11px] shrink-0">
                  {[
                    { key: 'contains' as const, label: 'يحتوي على (Contains)' },
                    { key: 'starts_with' as const, label: 'يبدأ بـ (Starts with)' },
                  ].map((mode) => {
                    const active = searchMode === mode.key;
                    return (
                      <button
                        key={mode.key}
                        type="button"
                        onClick={() => setSearchMode(mode.key)}
                        className={`relative px-3 py-1 rounded-pill font-bold transition-colors cursor-pointer ${
                          active ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="order-search-mode-pill"
                            transition={springSmooth}
                            className="absolute inset-0 brand-blue-pill rounded-pill pointer-events-none"
                          />
                        )}
                        <span className="relative z-10">{mode.label}</span>
                      </button>
                    );
                  })}
                </div>
              </LayoutGroup>
            </div>

            {/* The 3 Tabs Row */}
            <div className="flex flex-wrap items-center justify-between border-t border-slate-200/70 pt-2 gap-2">
              <LayoutGroup id="order-catalog-tabs">
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar max-w-full pb-0.5">
                  {[
                    { key: 'all' as const, Icon: ClipboardList, label: `جميع الفحوصات (All - ${filteredCatalog.length})` },
                    { key: 'grouped' as const, Icon: Layers, label: 'الأقسام المخبرية (Grouped)' },
                    { key: 'custom' as const, Icon: Star, label: `باقات مخصصة (Custom - ${customPanels.length})` },
                  ].map((tab) => {
                    const active = activeTab === tab.key;
                    const TabIcon = tab.Icon;
                    return (
                      <motion.button
                        key={tab.key}
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        transition={{ duration: 0.14 }}
                        onClick={() => setActiveTab(tab.key)}
                        className={`relative min-h-[38px] sm:min-h-[32px] py-1.5 px-3.5 rounded-pill text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                          active
                            ? 'text-white'
                            : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="order-catalog-tab-pill"
                            transition={springSmooth}
                            className="absolute inset-0 brand-blue-pill rounded-pill pointer-events-none"
                          />
                        )}
                        <TabIcon className="w-3.5 h-3.5 relative z-10 shrink-0" strokeWidth={2} />
                        <span className="relative z-10">{tab.label}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </LayoutGroup>

              {/* Create new custom panel button */}
              {activeTab === 'custom' && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  onClick={() => setShowNewPanelModal(true)}
                  className="px-3 py-1 brand-blue-pill hover:brightness-105 text-white rounded-pill text-xs font-bold shadow-brand-blue flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <span>+</span> إنشاء باقة مخصصة
                </motion.button>
              )}
            </div>
          </div>

          {/* Cards Body (Internally Scrollable Section) */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
            {/* TAB 1: ALL (CLEAN & ORGANIZED FLAT GRID) */}
            {activeTab === 'all' && (
              <motion.div
                key="tab-all"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: easeApple }}
              >
                {filteredCatalog.length === 0 ? (
                  <div className="text-center py-16 text-slate-400">
                    <p className="font-semibold text-sm">لا توجد نتائج مطابقة</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                    {filteredCatalog.map((test) => renderCatalogTestCard(test))}
                  </div>
                )}
              </motion.div>
            )}

            {/* TAB 2: GROUPED BY LABORATORY DEPARTMENT */}
            {activeTab === 'grouped' && (
              <motion.div
                key="tab-grouped"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: easeApple }}
                className="space-y-4"
              >
                {Object.keys(departmentCatalog).length === 0 ? (
                  <div className="text-center py-16 text-slate-400">
                    <p className="font-semibold text-sm">لا توجد تحاليل مطابقة للبحث</p>
                  </div>
                ) : (
                  Object.entries(departmentCatalog).map(([deptKey, deptTests]) => {
                    const theme = getDepartmentTheme(deptKey);
                    const selectedInGroup = deptTests.filter((t) =>
                      basket.some((b) => b.id === t.id)
                    ).length;

                    return (
                      <div
                        key={deptKey}
                        className="rounded-2xl border border-slate-200/90 bg-white shadow-2xs overflow-hidden"
                      >
                        {/* Clean Structured Group Header */}
                        <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-slate-50/95 border-b border-slate-200/80">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
                            <h4 className="text-xs font-extrabold uppercase tracking-wide text-slate-800 truncate">
                              {theme.titleEn}
                              {showArabicNames && (
                                <span className="text-slate-500 font-arabic font-semibold normal-case mr-1.5 ml-1.5">
                                  • {theme.titleAr}
                                </span>
                              )}
                            </h4>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {selectedInGroup > 0 && (
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded-pill bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap">
                                {selectedInGroup} محدد
                              </span>
                            )}
                            <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-pill bg-white text-slate-600 border border-slate-200 whitespace-nowrap">
                              {deptTests.length} فحص
                            </span>
                          </div>
                        </div>

                        {/* Organized Cards Grid inside Group Container */}
                        <div className="p-3 bg-slate-50/35 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
                          {deptTests.map((test) => renderCatalogTestCard(test))}
                        </div>
                      </div>
                    );
                  })
                )}
              </motion.div>
            )}

            {/* TAB 3: CUSTOM PANELS */}
            {activeTab === 'custom' && (
              <motion.div
                key="tab-custom"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: easeApple }}
                className="space-y-3"
              >
                <div className="bg-slate-50/90 p-3 rounded-2xl border border-slate-200/80 text-xs text-slate-600 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5" dir="rtl">
                  <div className="flex items-start gap-2 min-w-0">
                    <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" strokeWidth={2} />
                    <span className="leading-relaxed">
                      باقات مخصصة لأقسام المستشفى (الأورام، الطوارئ، السكر...) — عند الضغط على الباقة تنزل تحاليلها مفردة في السلة بالترتيب، ويمكنك حذف أي تحليل منفرد بعد ذلك أو تعديل الباقة.
                    </span>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                    <span className="font-bold bg-white text-slate-700 px-2.5 py-1 rounded-pill border border-slate-200 whitespace-nowrap">
                      {filteredCustomPanels.length} باقة
                    </span>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      transition={{ duration: 0.14 }}
                      onClick={() => setShowNewPanelModal(true)}
                      className="min-h-[38px] sm:min-h-[32px] px-3.5 py-1.5 brand-blue-pill hover:brightness-105 text-white font-bold rounded-pill shadow-brand-blue flex items-center gap-1 text-xs cursor-pointer whitespace-nowrap"
                    >
                      <span>+</span> إنشاء باقة جديدة
                    </motion.button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                  {filteredCustomPanels.map((panel) => {
                    const { active, count, total } = getCustomPanelStatus(panel);
                    const panelTests = resolveCustomPanelTests(panel, clinicalCatalog);
                    const tooltipContent = `يشمل: ${panelTests.map((t) => t.name).join(' + ')}`;

                    return (
                      <motion.div
                        key={panel.id}
                        whileTap={{ scale: 0.99 }}
                        transition={{ duration: 0.14 }}
                        onClick={() => toggleCustomPanelInBasket(panel)}
                        title={tooltipContent}
                        className={`group relative p-3.5 min-h-[82px] rounded-2xl border cursor-pointer transition-colors flex flex-col justify-between gap-2 ${
                          active
                            ? 'brand-blue-pill border-blue-600 text-white shadow-sm'
                            : count > 0
                            ? 'bg-blue-50/60 border-blue-300 text-slate-900'
                            : 'bg-white border-slate-200/90 hover:border-blue-300 hover:bg-slate-50/70 text-slate-900 shadow-2xs'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5 min-w-0 flex-1">
                              <span
                                className={`inline-flex items-center justify-center shrink-0 ${
                                  active ? 'text-white' : count > 0 ? 'text-blue-600' : 'text-slate-400'
                                }`}
                              >
                                {active ? (
                                  <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                                ) : count > 0 ? (
                                  <CircleDot className="w-3.5 h-3.5" strokeWidth={2.2} />
                                ) : (
                                  <Circle className="w-3.5 h-3.5" strokeWidth={2} />
                                )}
                              </span>
                              <h4 className={`font-bold text-[13px] leading-snug line-clamp-2 ${active ? 'text-white keep-white' : 'text-slate-900'}`}>
                                {panel.nameAr || panel.name}
                              </h4>
                            </div>

                            <span className={`text-[11px] font-mono font-bold shrink-0 ml-1 ${active ? 'text-white/90' : 'text-slate-500'}`}>
                              {count > 0 ? `${count}/${total}` : `${total} فحص`}
                            </span>
                          </div>

                          {panel.nameAr && panel.name && (
                            <div className={`text-[11px] font-mono pr-4 truncate mt-0.5 ${active ? 'text-white/80' : 'text-slate-500'}`}>
                              {panel.name}
                            </div>
                          )}
                        </div>

                        {/* Bottom Actions Row: Department + Edit + Delete */}
                        <div className={`flex items-center justify-between pt-1.5 border-t text-[11px] ${active ? 'border-white/20' : 'border-slate-100'}`}>
                          {panel.department ? (
                            <span className={`font-medium truncate max-w-[120px] ${active ? 'text-white/90' : 'text-blue-700'}`} title={panel.department}>
                              القسم: <span className="font-bold">{panel.department}</span>
                            </span>
                          ) : (
                            <span className={active ? 'text-white/75' : 'text-slate-400'}>عام</span>
                          )}

                          <div className="flex items-center gap-1 shrink-0">
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.96 }}
                              transition={{ duration: 0.14 }}
                              onClick={(e) => openEditCustomPanelModal(panel, e)}
                              className={`px-2 py-0.5 rounded-pill border font-bold transition-colors cursor-pointer inline-flex items-center gap-1 ${
                                active
                                  ? 'bg-white/20 hover:bg-white/30 text-white border-white/30'
                                  : 'bg-slate-100 hover:bg-slate-200 text-blue-700 border-slate-200'
                              }`}
                              title="تعديل اسم الباقة والتحاليل المندرجة تحتها"
                            >
                              <Pencil className="w-3 h-3 shrink-0" strokeWidth={2} />
                              <span>تعديل</span>
                            </motion.button>
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.96 }}
                              transition={{ duration: 0.14 }}
                              onClick={(e) => handleDeleteCustomPanel(panel, e)}
                              className={`px-2 py-0.5 rounded-pill border font-bold transition-colors cursor-pointer inline-flex items-center justify-center ${
                                active
                                  ? 'bg-white/20 hover:bg-rose-500 text-white border-white/30'
                                  : 'bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-600 border-rose-200'
                              }`}
                              title="حذف هذه الباقة من السيستم"
                            >
                              <Trash2 className="w-3 h-3 shrink-0" strokeWidth={2} />
                            </motion.button>
                          </div>
                        </div>

                        {/* Floating Tooltip */}
                        <div className="hidden group-hover:block absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 w-64 p-2.5 glass-popover-solid text-[11px] rounded-xl z-30 pointer-events-none">
                          <div className="font-bold text-blue-700 mb-0.5">
                            {panel.nameAr || panel.name}
                          </div>
                          <div className="text-slate-600 text-[11px] leading-tight">
                            {tooltipContent}
                          </div>
                          <div className="text-[11px] text-blue-600 font-bold mt-1">
                            اضغط لتنزيل كافة تحاليل هذه الباقة في السلة
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </form>

      {/* ========================================================= */}
      {/* MODAL 1: EDIT ALL PATIENT DEMOGRAPHICS & CLINICAL DATA    */}
      {/* ========================================================= */}
      <MotionModal
        isOpen={Boolean(showEditPatientModal && selectedPatient)}
        onClose={() => setShowEditPatientModal(false)}
        className="glass-popover-solid rounded-3xl max-w-xl w-full p-6 my-8 space-y-4 text-slate-900"
      >
        {selectedPatient && (
          <>
            <div className="flex justify-between items-center border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                  <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600 inline-flex items-center justify-center">
                    <Pencil className="w-3.5 h-3.5" strokeWidth={2} />
                  </span>
                  <span>تعديل بيانات المريض</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  كود المريض: <span className="font-mono font-bold text-blue-700">{selectedPatient.patientCode}</span>
                </p>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                transition={{ duration: 0.14 }}
                onClick={() => setShowEditPatientModal(false)}
                className="text-slate-400 hover:text-slate-700 text-2xl font-bold leading-none p-1 rounded-lg hover:bg-slate-100 transition cursor-pointer"
              >
                ×
              </motion.button>
            </div>

            <form onSubmit={handleSavePatientUpdates} className="space-y-3.5 text-xs">
              {/* Row 1: Arabic Name + English Name */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    الاسم باللغة العربية *
                  </label>
                  <input
                    type="text"
                    required
                    dir="rtl"
                    placeholder="مثال: رمضان السيد حسين"
                    value={editPatientNameAr}
                    onKeyDown={(e) => handleForceArabicKeyDown(e, setEditPatientNameAr)}
                    onChange={(e) => setEditPatientNameAr(mapEnKeysToAr(e.target.value))}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none font-bold"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      الاسم باللغة الإنجليزية
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        if (editPatientNameAr.trim()) {
                          setEditPatientName(transliterateArabicName(editPatientNameAr.trim()));
                        }
                      }}
                      className="text-[11px] text-blue-600 hover:underline font-bold cursor-pointer inline-flex items-center gap-1"
                      title="توليد الاسم بالإنجليزي تلقائياً من العربي"
                    >
                      <Sparkles className="w-3 h-3 shrink-0" strokeWidth={2} />
                      <span>توليد بالإنجليزي</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="e.g. Ramadan El Sayed Hussein"
                    value={editPatientName}
                    onChange={(e) => setEditPatientName(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none font-medium"
                  />
                </div>
              </div>

              {/* Row 2: Age + Gender + Blood Group */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    السن والوحدة
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min="0"
                      max={editPatientAgeUnit === 'days' ? 3650 : editPatientAgeUnit === 'months' ? 240 : 125}
                      placeholder={editPatientAgeUnit === 'days' ? '15' : editPatientAgeUnit === 'months' ? '6' : '35'}
                      value={editPatientAge}
                      onChange={(e) => setEditPatientAge(e.target.value)}
                      className="flex-1 min-w-0 px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none font-mono font-bold"
                    />
                    <select
                      value={editPatientAgeUnit}
                      onChange={(e) => setEditPatientAgeUnit(e.target.value as AgeUnit)}
                      aria-label="وحدة السن"
                      className="px-2 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none font-bold"
                    >
                      <option value="years">سنة</option>
                      <option value="months">شهر</option>
                      <option value="days">يوم</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    النوع / الجنس *
                  </label>
                  <select
                    value={editPatientGender}
                    onChange={(e) => setEditPatientGender(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none font-medium"
                  >
                    <option value="male">ذكر (Male)</option>
                    <option value="female">أنثى (Female)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    فصيلة الدم
                  </label>
                  <select
                    value={editPatientBloodGroup}
                    onChange={(e) => setEditPatientBloodGroup(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none font-mono font-bold"
                  >
                    <option value="">-- غير محدد --</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                  </select>
                </div>
              </div>

              {/* Row 3: Medical Department */}
              <div className="bg-blue-50/70 p-3 rounded-2xl border border-blue-200/80 space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                    <span>القسم الطبي المحول منه المريض:</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsCustomDeptMode(!isCustomDeptMode)}
                    className="text-[11px] text-blue-600 hover:underline font-bold cursor-pointer"
                  >
                    {isCustomDeptMode ? 'اختر من أقسام المستشفى' : '+ كتابة قسم جديد'}
                  </button>
                </div>

                {isCustomDeptMode ? (
                  <input
                    type="text"
                    placeholder="اكتب اسم القسم الجديد (سيحفظ تلقائياً في قائمة المستشفى)..."
                    value={editPatientCustomDept}
                    onChange={(e) => setEditPatientCustomDept(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border-2 border-blue-400 rounded-xl text-slate-900 placeholder:text-slate-400 focus:border-blue-600 outline-none font-bold"
                  />
                ) : (
                  <select
                    value={editPatientDept}
                    onChange={(e) => setEditPatientDept(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none font-bold"
                  >
                    <option value="">-- اختر القسم الطبي للمستشفى --</option>
                    {departmentsList.map((d) => (
                      <option key={d.id} value={d.nameAr || d.name}>
                        {d.nameAr ? `${d.nameAr} (${d.name})` : d.name}
                      </option>
                    ))}
                  </select>
                )}
                <p className="text-[11px] text-slate-500">
                  لو تم نقل المريض بين أقسام المستشفى (طوارئ، رعاية مركزة، جراحة، أورام...) عدّل القسم هنا وسينتقل فوراً.
                </p>
              </div>

              {/* Row 4: Insurance Number + Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    الرقم التأميني (Insurance Number)
                  </label>
                  <input
                    type="text"
                    placeholder="مثال: 616554 / تأمين صحي شامل"
                    value={editPatientInsurance}
                    onChange={(e) => setEditPatientInsurance(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    رقم الهاتف / الموبايل
                  </label>
                  <input
                    type="text"
                    placeholder="01012345678"
                    value={editPatientPhone}
                    onChange={(e) => setEditPatientPhone(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none font-mono"
                  />
                </div>
              </div>

              {/* Row 5: National ID */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  الرقم القومي (14 رقم)
                </label>
                <input
                  type="text"
                  maxLength={14}
                  placeholder="29801011234567"
                  value={editPatientNationalId}
                  onChange={(e) => setEditPatientNationalId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none font-mono"
                />
              </div>

              {/* Row 6: Notes */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ملاحظات حول المريض
                </label>
                <input
                  type="text"
                  placeholder="أي ملاحظات عامة..."
                  value={editPatientNotes}
                  onChange={(e) => setEditPatientNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  onClick={() => setShowEditPatientModal(false)}
                  className="px-4 py-2 rounded-pill text-xs text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 font-semibold cursor-pointer"
                >
                  إلغاء
                </motion.button>
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  disabled={savingPatient}
                  className="px-5 py-2 brand-blue-pill hover:brightness-105 text-white rounded-pill text-xs font-bold shadow-brand-blue disabled:opacity-50 cursor-pointer"
                >
                  {savingPatient ? 'جاري الحفظ...' : 'حفظ التعديلات'}
                </motion.button>
              </div>
            </form>
          </>
        )}
      </MotionModal>

      {/* ========================================================= */}
      {/* MODAL 2: CREATE NEW CUSTOM PANEL                          */}
      {/* ========================================================= */}
      <MotionModal
        isOpen={showNewPanelModal}
        onClose={() => setShowNewPanelModal(false)}
        className="glass-popover-solid rounded-3xl max-w-xl w-full p-6 my-8 space-y-4 text-slate-900"
      >
        <div className="flex justify-between items-center border-b border-slate-200 pb-3">
          <div>
            <h3 className="font-bold text-base text-slate-900">إنشاء باقة تحاليل مخصصة جديدة</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              حدد اسم الباقة والتحاليل المندرجة تحتها لتظهر في تبويب الباقات المخصصة
            </p>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            transition={{ duration: 0.14 }}
            onClick={() => setShowNewPanelModal(false)}
            className="text-slate-400 hover:text-slate-700 text-2xl font-bold leading-none p-1 rounded-lg hover:bg-slate-100 transition cursor-pointer"
          >
            ×
          </motion.button>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!newPanelName.trim() && !newPanelNameAr.trim()) {
              notify('يرجى كتابة اسم الباقة', 'warning');
              return;
            }
            if (newPanelSelectedTests.length === 0) {
              notify('يرجى اختيار تحليل واحد على الأقل للباقة', 'warning');
              return;
            }
            try {
              const res = await fetch('/api/custom-panels', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  name: newPanelName.trim() || newPanelNameAr.trim(),
                  nameAr: newPanelNameAr.trim() || newPanelName.trim(),
                  department: newPanelDept.trim() || null,
                  testCodes: newPanelSelectedTests,
                }),
              });
              if (res.ok) {
                const saved = await res.json();
                setCustomPanels((prev) => [...prev, saved]);
                setShowNewPanelModal(false);
                setNewPanelName('');
                setNewPanelNameAr('');
                setNewPanelDept('');
                setNewPanelSelectedTests([]);
                toggleCustomPanelInBasket(saved);
              }
            } catch (err) {
              console.error(err);
            }
          }}
          className="space-y-3.5 text-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                اسم الباقة بالعربي *
              </label>
              <input
                type="text"
                required
                dir="rtl"
                placeholder="مثال: باقة الأورام (ALT, AST, Urea, Creatinine)"
                value={newPanelNameAr}
                onChange={(e) => setNewPanelNameAr(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Panel Name in English
              </label>
              <input
                type="text"
                placeholder="e.g. Oncology Routine Profile"
                value={newPanelName}
                onChange={(e) => setNewPanelName(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              القسم أو العيادة المستهدفة (اختياري)
            </label>
            <input
              type="text"
              placeholder="مثال: قسم الأورام / عيادة الباطنة"
              value={newPanelDept}
              onChange={(e) => setNewPanelDept(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              اختر الفحوصات لهذه الباقة ({newPanelSelectedTests.length} محددة):
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto border border-slate-200 p-2.5 rounded-2xl bg-slate-50">
              {clinicalCatalog.map((c) => {
                const checked = newPanelSelectedTests.includes(c.code);
                return (
                  <label
                    key={c.id}
                    className={`flex items-start gap-2 p-2 rounded-xl border text-xs cursor-pointer transition ${
                      checked
                        ? 'brand-blue-pill border-blue-600 text-white font-semibold'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100/80'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        setNewPanelSelectedTests((prev) =>
                          prev.includes(c.code) ? prev.filter((id) => id !== c.code) : [...prev, c.code]
                        );
                      }}
                      className="mt-0.5 rounded text-blue-600 focus:ring-blue-500 h-3.5 w-3.5"
                    />
                    <div className="truncate">
                      <div className="truncate">{c.name}</div>
                      {c.nameAr && (
                        <div className={`text-[11px] truncate ${checked ? 'text-white/80' : 'text-slate-500'}`}>
                          {c.nameAr}
                        </div>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200">
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.14 }}
              onClick={() => setShowNewPanelModal(false)}
              className="px-4 py-2 rounded-pill text-xs text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 font-semibold cursor-pointer"
            >
              إلغاء
            </motion.button>
            <motion.button
              type="submit"
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.14 }}
              className="px-5 py-2 brand-blue-pill hover:brightness-105 text-white rounded-pill text-xs font-bold shadow-brand-blue cursor-pointer"
            >
              حفظ الباقة الجديدة
            </motion.button>
          </div>
        </form>
      </MotionModal>

      {/* ========================================================= */}
      {/* MODAL 3: EDIT EXISTING CUSTOM PANEL                       */}
      {/* ========================================================= */}
      <MotionModal
        isOpen={showEditPanelModal}
        onClose={() => setShowEditPanelModal(false)}
        className="glass-popover-solid rounded-3xl max-w-xl w-full p-6 my-8 space-y-4 text-slate-900"
      >
        <div className="flex justify-between items-center border-b border-slate-200 pb-3">
          <div>
            <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600 inline-flex items-center justify-center">
                <Pencil className="w-3.5 h-3.5" strokeWidth={2} />
              </span>
              <span>تعديل الباقة المخصصة</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              تعديل اسم الباقة، القسم المستهدف، والتحاليل المندرجة تحتها
            </p>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            transition={{ duration: 0.14 }}
            onClick={() => setShowEditPanelModal(false)}
            className="text-slate-400 hover:text-slate-700 text-2xl font-bold leading-none p-1 rounded-lg hover:bg-slate-100 transition cursor-pointer"
          >
            ×
          </motion.button>
        </div>

        <form onSubmit={handleSaveEditPanel} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                اسم الباقة بالعربي *
              </label>
              <input
                type="text"
                required
                dir="rtl"
                placeholder="مثال: باقة الأورام"
                value={editPanelNameAr}
                onChange={(e) => setEditPanelNameAr(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Panel Name in English
              </label>
              <input
                type="text"
                placeholder="e.g. Oncology Routine Profile"
                value={editPanelName}
                onChange={(e) => setEditPanelName(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              القسم أو العيادة المستهدفة
            </label>
            <input
              type="text"
              placeholder="مثال: قسم الأورام / عيادة الباطنة"
              value={editPanelDept}
              onChange={(e) => setEditPanelDept(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-700">
                اختر الفحوصات لهذه الباقة ({editPanelSelectedTests.length} محددة):
              </label>
              {editPanelSelectedTests.length > 0 && (
                <button
                  type="button"
                  onClick={() => setEditPanelSelectedTests([])}
                  className="text-[11px] text-rose-600 hover:underline font-bold cursor-pointer"
                >
                  إلغاء تحديد الكل
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto border border-slate-200 p-2.5 rounded-2xl bg-slate-50">
              {clinicalCatalog.map((c) => {
                const checked = editPanelSelectedTests.includes(c.code);
                return (
                  <label
                    key={`edit-${c.id}`}
                    className={`flex items-start gap-2 p-2 rounded-xl border text-xs cursor-pointer transition ${
                      checked
                        ? 'brand-blue-pill border-blue-600 text-white font-semibold'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100/80'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        setEditPanelSelectedTests((prev) =>
                          prev.includes(c.code) ? prev.filter((id) => id !== c.code) : [...prev, c.code]
                        );
                      }}
                      className="mt-0.5 rounded text-blue-600 focus:ring-blue-500 h-3.5 w-3.5"
                    />
                    <div className="truncate min-w-0">
                      <div className="truncate font-medium">{c.name}</div>
                      {c.nameAr && (
                        <div className={`text-[11px] truncate font-arabic ${checked ? 'text-white/80' : 'text-blue-600'}`}>
                          {c.nameAr}
                        </div>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200">
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.14 }}
              onClick={() => setShowEditPanelModal(false)}
              className="px-4 py-2 rounded-pill text-xs text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 font-semibold cursor-pointer"
            >
              إلغاء
            </motion.button>
            <motion.button
              type="submit"
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.14 }}
              disabled={savingPanel}
              className="px-5 py-2 brand-blue-pill hover:brightness-105 text-white rounded-pill text-xs font-bold shadow-brand-blue disabled:opacity-50 cursor-pointer"
            >
              {savingPanel ? 'جاري الحفظ...' : 'حفظ التعديلات'}
            </motion.button>
          </div>
        </form>
      </MotionModal>

      {/* MODAL 4: Clinical Questionnaire & External Sample (RealLab Image 1) */}
      <MotionModal
        isOpen={showClinicalNotesModal}
        onClose={() => setShowClinicalNotesModal(false)}
        className="glass-popover-solid rounded-3xl max-w-2xl w-full p-5 sm:p-6 my-8 space-y-4 text-slate-900"
      >
        <div className="flex justify-between items-center border-b border-slate-200 pb-3">
          <div>
            <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-blue-600 shrink-0" />
              <span>الاستبيان الطبي والعينات المسحوبة بالخارج</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              بيانات الصيام، الأدوية، الأمراض المزمنة، وتحديد العينات المحضرة من خارج المعمل
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowClinicalNotesModal(false)}
            className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
            <div>
              <label className="block font-bold text-slate-700 mb-1">ساعات الصيام (إن وجد):</label>
              <input
                type="number"
                min={0}
                max={48}
                placeholder="مثال: 12"
                value={fastingHours}
                onChange={(e) => setFastingHours(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-200 rounded-xl bg-white text-xs font-mono"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">عينة مسحوبة خارج المعمل (Taken outside):</label>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {['Urine', 'Stool', 'Blood', 'Semen', 'CSF'].map((smp) => {
                  const checked = outsideSamples.includes(smp);
                  return (
                    <label
                      key={smp}
                      className={`px-2.5 py-1 rounded-pill border text-[11px] font-bold cursor-pointer ${
                        checked
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setOutsideSamples((prev) =>
                            checked ? prev.filter((x) => x !== smp) : [...prev, smp]
                          )
                        }
                        className="sr-only"
                      />
                      <span>{smp}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block font-bold text-slate-700">التاريخ الدوائي والمرضي:</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                'علاج سيولة الدم',
                'مضاد حيوي',
                'علاج للسكر',
                'علاج للغدة',
                'علاج للكبد / الفيروسات',
                'حمل (للسيدات)',
                'أشعة بالصبغة خلال يومين',
                'مريض سكري',
                'مريض ضغط دم',
                'التهاب مفاصل',
                'غسيل كلوي',
                'ذئبة حمراء',
              ].map((flagLabel) => {
                const checked = clinicalFlags.includes(flagLabel);
                return (
                  <label
                    key={flagLabel}
                    className={`flex items-center gap-2 p-2 rounded-xl border cursor-pointer transition ${
                      checked
                        ? 'bg-blue-50 border-blue-400 text-blue-900 font-bold'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setClinicalFlags((prev) =>
                          checked ? prev.filter((x) => x !== flagLabel) : [...prev, flagLabel]
                        )
                      }
                      className="accent-blue-600 rounded"
                    />
                    <span className="truncate">{flagLabel}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">ملاحظات إضافية:</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="أي ملاحظات سريرية أو تحضيرية للمريض..."
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white text-xs"
            />
          </div>

          <div className="flex justify-end pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setShowClinicalNotesModal(false)}
              className="px-5 py-2 brand-blue-pill text-white rounded-pill text-xs font-bold cursor-pointer"
            >
              تأكيد وحفظ الملاحظات
            </button>
          </div>
        </div>
      </MotionModal>
    </>
  );
}

export default function NewOrderPage() {
  return (
    <Suspense fallback={<OrderBuilderSkeleton />}>
      <NewOrderForm />
    </Suspense>
  );
}
