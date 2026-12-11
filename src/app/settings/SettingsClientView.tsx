'use client';

import React, { useState, useRef } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Database,
  Download,
  FileText,
  FlaskConical,
  Globe,
  HardDrive,
  Lock,
  Pencil,
  QrCode,
  RefreshCw,
  Save,
  Search,
  Settings,
  Siren,
  Upload,
  User,
  XCircle,
} from 'lucide-react';
import { MotionModal, springBouncy, springSmooth } from '@/components/ui/Motion';

import BackupSettingsPanel, { type OAuthNotice } from './BackupSettingsPanel';
import SecuritySettingsPanel from './SecuritySettingsPanel';

type SettingsTabId = 'info' | 'catalog' | 'reports' | 'backup' | 'security' | 'system';

export default function SettingsClientView({
  initialSettings,
  categories,
  initialTab = 'info',
  oauthNotice = null,
}: {
  initialSettings: any[];
  categories: any[];
  initialTab?: SettingsTabId;
  oauthNotice?: OAuthNotice | null;
}) {
  const [activeTab, setActiveTab] = useState<SettingsTabId>(initialTab);
  const [searchTest, setSearchTest] = useState('');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState('all');
  const [categoriesList, setCategoriesList] = useState<any[]>(categories);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);

  // Settings form
  const settingsMap: Record<string, string> = {};
  initialSettings.forEach((s) => (settingsMap[s.key] = s.value));

  const [form, setForm] = useState({
    lab_name_en: settingsMap['lab_name_en'] || 'El-Obour Hospital Laboratory',
    lab_name_ar: settingsMap['lab_name_ar'] || 'معمل مستشفي العبور للتحاليل الطبية',
    lab_director: settingsMap['lab_director'] || 'Dr. Consultant Pathologist',
    lab_address: settingsMap['lab_address'] || 'El-Obour City, Cairo, Egypt',
    lab_phone: settingsMap['lab_phone'] || '+20 100 000 0000 / +20 120 000 0000',
    lab_email: settingsMap['lab_email'] || 'info@elobourlab.com',
    currency: settingsMap['currency'] || 'EGP',
    report_footer_notes: settingsMap['report_footer_notes'] || 'Tests performed with calibrated automated analyzers.',
    enable_pricing: settingsMap['enable_pricing'] !== undefined ? settingsMap['enable_pricing'] : 'false',
    show_arabic_test_names: settingsMap['show_arabic_test_names'] !== undefined ? settingsMap['show_arabic_test_names'] : 'true',
    show_critical_in_report: settingsMap['show_critical_in_report'] !== undefined ? settingsMap['show_critical_in_report'] : 'false',
    show_qr_code_in_report: settingsMap['show_qr_code_in_report'] !== undefined ? settingsMap['show_qr_code_in_report'] : 'false',
    show_arabic_in_report: settingsMap['show_arabic_in_report'] !== undefined ? settingsMap['show_arabic_in_report'] : 'true',
    pt_control_default: settingsMap['pt_control_default'] || '13',
    pt_isi_default: settingsMap['pt_isi_default'] || '1.0',
  });

  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Test Edit Modal State
  const [showEditTestModal, setShowEditTestModal] = useState(false);
  const [editingTest, setEditingTest] = useState<any | null>(null);
  const [editTestName, setEditTestName] = useState('');
  const [editTestNameAr, setEditTestNameAr] = useState('');
  const [editTestUnit, setEditTestUnit] = useState('');
  const [editTestPrice, setEditTestPrice] = useState('');
  const [editTestSampleType, setEditTestSampleType] = useState('blood');
  const [editTestMaleLow, setEditTestMaleLow] = useState('');
  const [editTestMaleHigh, setEditTestMaleHigh] = useState('');
  const [editTestFemaleLow, setEditTestFemaleLow] = useState('');
  const [editTestFemaleHigh, setEditTestFemaleHigh] = useState('');
  const [editTestNormalText, setEditTestNormalText] = useState('');
  const [editTestDefaultValues, setEditTestDefaultValues] = useState('');
  const [savingTest, setSavingTest] = useState(false);

  // Close modal on Escape
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowEditTestModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setStatusMsg({ type: 'success', text: 'تم حفظ إعدادات المعمل وهوية التقارير بنجاح!' });
        setTimeout(() => setStatusMsg(null), 3500);
      } else {
        setStatusMsg({ type: 'error', text: 'حدث خطأ أثناء حفظ الإعدادات' });
      }
    } catch (err) {
      console.error(err);
      setStatusMsg({ type: 'error', text: 'خطأ في الاتصال بالخادم' });
    }
  };

  // Open Edit Test Modal
  const openEditTestModal = (test: any) => {
    setEditingTest(test);
    setEditTestName(test.name || '');
    setEditTestNameAr(test.nameAr || '');
    setEditTestUnit(test.unit || '');
    setEditTestPrice(String(test.price || 0));
    setEditTestSampleType(test.sampleType || 'blood');
    setEditTestDefaultValues(test.defaultValues || '');

    const maleRange = test.referenceRanges?.find((r: any) => r.gender === 'male');
    const femaleRange = test.referenceRanges?.find((r: any) => r.gender === 'female');
    const bothRange = test.referenceRanges?.find((r: any) => r.gender === 'both');

    setEditTestMaleLow(maleRange?.lowValue !== undefined && maleRange?.lowValue !== null ? String(maleRange.lowValue) : '');
    setEditTestMaleHigh(maleRange?.highValue !== undefined && maleRange?.highValue !== null ? String(maleRange.highValue) : '');
    setEditTestFemaleLow(femaleRange?.lowValue !== undefined && femaleRange?.lowValue !== null ? String(femaleRange.lowValue) : '');
    setEditTestFemaleHigh(femaleRange?.highValue !== undefined && femaleRange?.highValue !== null ? String(femaleRange.highValue) : '');
    setEditTestNormalText(bothRange?.normalText || bothRange?.displayText || '');

    setShowEditTestModal(true);
  };

  // Save Test Updates (Name, Unit, Price, Reference Ranges)
  const handleSaveTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTest) return;

    setSavingTest(true);
    try {
      const res = await fetch(`/api/tests/${editingTest.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editTestName.trim(),
          nameAr: editTestNameAr.trim() || null,
          unit: editTestUnit.trim(),
          price: parseFloat(editTestPrice) || 0,
          sampleType: editTestSampleType,
          defaultValues: editTestDefaultValues.trim() || null,
          refMaleLow: editTestMaleLow,
          refMaleHigh: editTestMaleHigh,
          refFemaleLow: editTestFemaleLow,
          refFemaleHigh: editTestFemaleHigh,
          normalText: editTestNormalText.trim(),
        }),
      });

      if (res.ok) {
        const updated = await res.json();
        setCategoriesList((prev) =>
          prev.map((cat) => ({
            ...cat,
            tests: cat.tests.map((t: any) => (t.id === updated.id ? updated : t)),
          }))
        );
        setShowEditTestModal(false);
        setStatusMsg({
          type: 'success',
          text: `تم تحديث بيانات والمدى الطبيعي لتحليل ${updated.nameAr || updated.name} بنجاح!`,
        });
        setTimeout(() => setStatusMsg(null), 4000);
      } else {
        alert('فشل حفظ بيانات التحليل');
      }
    } catch (err) {
      console.error(err);
      alert('خطأ أثناء حفظ التحليل');
    } finally {
      setSavingTest(false);
    }
  };

  // Import JSON Catalog
  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);

      const res = await fetch('/api/tests/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });

      const result = await res.json();
      if (res.ok) {
        setStatusMsg({ type: 'success', text: String(result.message || 'تم الاستيراد بنجاح') });
        const catRes = await fetch('/api/categories');
        if (catRes.ok) {
          const freshCats = await catRes.json();
          setCategoriesList(freshCats);
        }
      } else {
        alert(result.error || 'فشل استيراد الملف');
      }
    } catch (err: any) {
      alert(`خطأ في قراءة ملف JSON: ${err.message}`);
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Filter categories and tests
  const filteredCategories = categoriesList
    .filter((cat) => (selectedDeptFilter === 'all' ? true : cat.department === selectedDeptFilter))
    .map((cat) => ({
      ...cat,
      tests: cat.tests.filter(
        (t: any) =>
          t.name.toLowerCase().includes(searchTest.toLowerCase()) ||
          (t.nameAr && t.nameAr.includes(searchTest)) ||
          t.code.toLowerCase().includes(searchTest.toLowerCase())
      ),
    }))
    .filter((cat) => cat.tests.length > 0 || cat.name.toLowerCase().includes(searchTest.toLowerCase()));

  const totalTestsCount = categoriesList.reduce((sum, c) => sum + (c.tests?.length || 0), 0);

  return (
    <div className="space-y-5 sm:space-y-6 pb-16">
      {/* Hidden File Input for Catalog Import */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        className="hidden"
        onChange={handleImportFile}
      />

      {/* Tab Navigation (Responsive Apple Light Glass Segmented Pill Bar — zero clipping) */}
      <LayoutGroup id="settings-tabs">
        <div
          dir="rtl"
          className="glass-panel p-1.5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-wrap items-center gap-1.5"
        >
          {[
            { id: 'info' as const, Icon: Building2, label: 'بيانات المعمل', badge: null },
            { id: 'catalog' as const, Icon: FlaskConical, label: 'دليل التحاليل', badge: totalTestsCount },
            { id: 'reports' as const, Icon: FileText, label: 'إعدادات التقارير', badge: null },
            { id: 'backup' as const, Icon: HardDrive, label: 'النسخ الاحتياطي', badge: null },
            { id: 'security' as const, Icon: Lock, label: 'الأمان والمستخدمون', badge: null },
            { id: 'system' as const, Icon: Settings, label: 'النظام والاستيراد', badge: null },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            const TabIcon = tab.Icon;
            return (
              <motion.button
                key={tab.id}
                type="button"
                whileTap={{ scale: 0.97 }}
                transition={springBouncy}
                onClick={() => setActiveTab(tab.id)}
                className={`relative min-h-[40px] sm:min-h-[36px] px-3.5 py-1.5 rounded-pill font-bold text-xs transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer flex-1 sm:flex-initial ${
                  isActive ? 'text-white keep-white' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="settings-tab-indicator"
                    transition={springSmooth}
                    className="absolute inset-0 brand-blue-pill rounded-pill shadow-brand-blue pointer-events-none"
                  />
                )}
                <TabIcon className="w-3.5 h-3.5 relative z-10 shrink-0" strokeWidth={2} />
                <span className="relative z-10">{tab.label}</span>
                {tab.badge !== null && (
                  <span
                    className={`relative z-10 text-[11px] font-mono px-2 py-0.5 rounded-full border shrink-0 ${
                      isActive
                        ? 'bg-white/20 text-white border-white/30'
                        : 'bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>
      </LayoutGroup>

      <AnimatePresence>
        {statusMsg && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={springSmooth}
            className={`p-4 rounded-2xl text-sm font-semibold shadow-xs flex items-center gap-2 border ${
              statusMsg.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                : 'bg-rose-50 text-rose-800 border-rose-300'
            }`}
          >
            {statusMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={2} />
            ) : (
              <XCircle className="w-4 h-4 shrink-0" strokeWidth={2} />
            )}
            <span>{statusMsg.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tab 1: Lab Identity Form */}
      {activeTab === 'info' && (
        <form onSubmit={handleSaveSettings} className="glass-panel p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-light-glass space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Laboratory Name (English)
              </label>
              <input
                type="text"
                value={form.lab_name_en}
                onChange={(e) => setForm({ ...form, lab_name_en: e.target.value })}
                className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm border rounded-lg focus:ring-2 focus:ring-teal-500 font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                اسم المعمل (بالعربي)
              </label>
              <input
                type="text"
                dir="rtl"
                value={form.lab_name_ar}
                onChange={(e) => setForm({ ...form, lab_name_ar: e.target.value })}
                className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm border rounded-lg focus:ring-2 focus:ring-teal-500 font-arabic font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Laboratory Director</label>
              <input
                type="text"
                value={form.lab_director}
                onChange={(e) => setForm({ ...form, lab_director: e.target.value })}
                className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Currency Code</label>
              <input
                type="text"
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
                className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm border rounded-lg font-mono font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Lab Address</label>
              <input
                type="text"
                value={form.lab_address}
                onChange={(e) => setForm({ ...form, lab_address: e.target.value })}
                className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Lab Phone / Hotline</label>
              <input
                type="text"
                value={form.lab_phone}
                onChange={(e) => setForm({ ...form, lab_phone: e.target.value })}
                className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm border rounded-lg"
              />
            </div>
          </div>

          {/* Pricing & Arabic Name Toggles */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="font-bold text-xs text-slate-800 block">
                  نظام التسعير والحسابات (Enable Billing & Prices)
                </span>
                <p className="text-xs text-slate-500 mt-0.5">
                  تفعيل حساب أسعار الفحوصات وإيصالات الدفع، أو إيقافها لوضع المستشفى المجاني
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  aria-label="Enable Billing and Prices"
                  onClick={() => setForm({ ...form, enable_pricing: form.enable_pricing === 'true' ? 'false' : 'true' })}
                  className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    form.enable_pricing === 'true' ? 'bg-[#0071E3]' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      form.enable_pricing === 'true' ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
                <span className="text-xs font-bold text-slate-700 whitespace-nowrap">
                  {form.enable_pricing === 'true' ? 'مفعل (أسعار)' : 'معطل (مجاني)'}
                </span>
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="font-bold text-xs text-slate-800 block">
                  إظهار أسماء التحاليل بالعربي (Show Arabic Names)
                </span>
                <p className="text-xs text-slate-500 mt-0.5">
                  إظهار الاسم العربي للتحليل بجانب الاسم الإنجليزي في شاشات الفحص والتقارير الطبية
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  aria-label="Show Arabic Test Names"
                  onClick={() => setForm({ ...form, show_arabic_test_names: form.show_arabic_test_names === 'true' ? 'false' : 'true' })}
                  className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    form.show_arabic_test_names === 'true' ? 'bg-[#0071E3]' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      form.show_arabic_test_names === 'true' ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
                <span className="text-xs font-bold text-slate-700 whitespace-nowrap">
                  {form.show_arabic_test_names === 'true' ? 'مفعل (عربي + إنجليزي)' : 'إنجليزي فقط'}
                </span>
              </div>
            </div>

            <div className="bg-rose-50/70 p-4 rounded-xl border border-rose-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-rose-900 mb-1">
                  PT Control الافتراضي (ثانية)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="8"
                  max="25"
                  value={form.pt_control_default}
                  onChange={(e) => setForm({ ...form, pt_control_default: e.target.value })}
                  className="w-full px-3 py-1.5 text-sm font-mono font-bold border border-rose-200 rounded-lg bg-white"
                />
                <span className="text-[11px] text-rose-700">القيمة القياسية المعتمدة لحساب نسبة السيولة و INR (الافتراضي: 13)</span>
              </div>
              <div>
                <label className="block text-xs font-bold text-rose-900 mb-1">
                  معامل ISI الافتراضي (لـ PT / INR)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.5"
                  max="3"
                  value={form.pt_isi_default}
                  onChange={(e) => setForm({ ...form, pt_isi_default: e.target.value })}
                  className="w-full px-3 py-1.5 text-sm font-mono font-bold border border-rose-200 rounded-lg bg-white"
                />
                <span className="text-[11px] text-rose-700">معامل الكيت لحساب INR تلقائياً (الافتراضي: 1.0)</span>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Report Footer Notice / ملاحظات تذييل التقرير
            </label>
            <textarea
              rows={2}
              value={form.report_footer_notes}
              onChange={(e) => setForm({ ...form, report_footer_notes: e.target.value })}
              className="w-full px-3 py-2 text-base sm:text-xs border rounded-lg focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="pt-2 flex justify-end">
            <motion.button
              type="submit"
              whileHover={{ scale: 1.02, y: -1 }}
              whileTap={{ scale: 0.96 }}
              transition={springBouncy}
              className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 brand-blue-pill hover:brightness-105 text-white keep-white font-bold rounded-pill text-sm shadow-brand-blue transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Save className="w-4 h-4 shrink-0" strokeWidth={2} />
              <span>حفظ التعديلات</span>
            </motion.button>
          </div>
        </form>
      )}

      {/* Tab 2: Test Catalog & Normal Ranges Editor */}
      {activeTab === 'catalog' && (
        <div className="space-y-4">
          {/* Header Controls: Search, Filter, Export, Import */}
          <div className="glass-panel p-3.5 sm:p-4 rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-light-glass flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            <div className="flex-1 relative min-w-0">
              <input
                type="text"
                placeholder="ابحث بالاسم العربي، الإنجليزي، أو كود التحليل (ALT, Creatinine, CBC...)..."
                value={searchTest}
                onChange={(e) => setSearchTest(e.target.value)}
                className="w-full min-h-[44px] sm:min-h-[38px] pl-4 pr-10 py-2 text-base sm:text-xs bg-white border border-slate-200 rounded-pill focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 shadow-2xs"
              />
              <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" strokeWidth={2} />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedDeptFilter}
                onChange={(e) => setSelectedDeptFilter(e.target.value)}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px] px-4 py-2 text-base sm:text-xs border border-slate-200 rounded-pill bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 shadow-2xs font-medium text-slate-700"
              >
                <option value="all">جميع الأقسام المخبرية</option>
                <option value="hematology">أمراض الدم (Hematology)</option>
                <option value="biochemistry">الكيمياء الحيوية (Biochemistry)</option>
                <option value="endocrinology">الهرمونات (Endocrinology)</option>
                <option value="immunology">المناعة والأورام (Immunology)</option>
                <option value="microbiology">الميكروبيولوجي والمزارع (Microbiology)</option>
              </select>

              <motion.a
                href="/api/tests/export"
                download
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.95 }}
                transition={springBouncy}
                className="flex-1 sm:flex-initial min-h-[42px] sm:min-h-[38px] px-4 py-1.5 bg-white hover:bg-slate-50 text-slate-700 rounded-pill text-xs font-bold border border-slate-200/90 transition-colors inline-flex items-center justify-center gap-1.5 shadow-2xs whitespace-nowrap shrink-0"
                title="تصدير نسخة كاملة من دليل التحاليل بصيغة JSON"
              >
                <Download className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                <span>تصدير الدليل</span>
              </motion.a>

              <motion.button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={importing}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.95 }}
                transition={springBouncy}
                className="flex-1 sm:flex-initial min-h-[42px] sm:min-h-[38px] px-4 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-pill text-xs font-bold border border-blue-200/90 transition-colors inline-flex items-center justify-center gap-1.5 shadow-2xs whitespace-nowrap shrink-0 cursor-pointer"
                title="استيراد دليل تحاليل من ملف JSON"
              >
                <Upload className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                <span>{importing ? 'جاري الاستيراد...' : 'استيراد من ملف'}</span>
              </motion.button>
            </div>
          </div>

          {/* Test Categories & Tests Table */}
          <div className="space-y-4">
            {filteredCategories.map((cat) => (
              <div key={cat.id} className="glass-panel rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-light-glass overflow-hidden">
                <div className="bg-slate-50/90 px-4 sm:px-5 py-3 border-b border-slate-200/80 flex flex-wrap justify-between items-center gap-2">
                  <div className="font-bold text-sm text-slate-800 flex flex-wrap items-center gap-2 min-w-0">
                    <span>{cat.name}</span>
                    {cat.nameAr && <span className="text-blue-700 font-arabic font-bold">({cat.nameAr})</span>}
                    <span className="text-xs bg-white text-slate-700 px-2.5 py-0.5 rounded-full border border-slate-200 font-mono whitespace-nowrap shrink-0">
                      {cat.tests.length} فحص
                    </span>
                  </div>
                  <span className="text-xs bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-0.5 rounded-full font-mono uppercase font-bold whitespace-nowrap shrink-0">
                    {cat.department}
                  </span>
                </div>

                {/* Mobile & Tablet Cards (< xl) */}
                <div className="xl:hidden p-3 sm:p-4 grid grid-cols-1 md:grid-cols-2 gap-3" dir="rtl">
                  {cat.tests.map((t: any) => (
                    <div
                      key={t.id}
                      className="p-3.5 rounded-2xl border border-slate-200/90 bg-white space-y-2.5 flex flex-col justify-between shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-mono font-bold text-xs text-blue-700" dir="ltr">
                            {t.code}
                          </div>
                          <div className="font-bold text-sm text-slate-900 mt-0.5 break-words">{t.name}</div>
                          {t.nameAr && <div className="text-xs text-blue-700 font-arabic mt-0.5">{t.nameAr}</div>}
                        </div>
                        <span className="px-2.5 py-0.5 bg-slate-50 border border-slate-200 text-slate-700 rounded-full text-[11px] font-mono font-bold whitespace-nowrap shrink-0" dir="ltr">
                          {t.price} EGP
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600">
                        <span className="px-2.5 py-0.5 bg-slate-50 border border-slate-200 rounded-full font-mono whitespace-nowrap">
                          {t.sampleType || 'blood'}
                        </span>
                        {t.unit && (
                          <span className="px-2.5 py-0.5 bg-slate-50 border border-slate-200 rounded-full font-mono font-bold whitespace-nowrap" dir="ltr">
                            {t.unit}
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] font-mono text-slate-700 bg-slate-50/80 px-3 py-1.5 rounded-xl border border-slate-200 break-words" dir="ltr">
                        {t.referenceRanges && t.referenceRanges.length > 0
                          ? t.referenceRanges.map((r: any) => r.displayText).join(' | ')
                          : t.defaultValues || '—'}
                      </div>

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        transition={springBouncy}
                        onClick={() => openEditTestModal(t)}
                        className="w-full min-h-[42px] px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200/90 rounded-pill text-xs font-bold transition-colors flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer whitespace-nowrap"
                      >
                        <Pencil className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                        <span>تعديل النورمال</span>
                      </motion.button>
                    </div>
                  ))}
                </div>

                {/* Desktop Table (xl+) */}
                <div className="hidden xl:block overflow-x-auto">
                  <table className="w-full min-w-[840px] text-right text-xs" dir="rtl">
                    <thead className="bg-slate-100/60 text-slate-600 uppercase tracking-wider border-b text-[11px]">
                      <tr>
                        <th className="py-2.5 px-4 text-right whitespace-nowrap">كود الفحص</th>
                        <th className="py-2.5 px-4 text-right">اسم التحليل (إنجليزي / عربي)</th>
                        <th className="py-2.5 px-4 text-center whitespace-nowrap">نوع العينة</th>
                        <th className="py-2.5 px-4 text-center whitespace-nowrap">الوحدة</th>
                        <th className="py-2.5 px-4 text-center">المدى الطبيعي (Reference Range)</th>
                        <th className="py-2.5 px-4 text-center whitespace-nowrap">السعر</th>
                        <th className="py-2.5 px-4 text-center whitespace-nowrap">إجراءات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {cat.tests.map((t: any) => (
                        <tr key={t.id} className="hover:bg-slate-50/80 transition">
                          <td className="py-2.5 px-4 font-mono font-bold text-blue-700 whitespace-nowrap" dir="ltr">
                            {t.code}
                          </td>
                          <td className="py-2.5 px-4">
                            <div className="font-bold text-slate-800">{t.name}</div>
                            {t.nameAr && <div className="text-[11px] text-blue-700 font-arabic">{t.nameAr}</div>}
                          </td>
                          <td className="py-2 px-4 text-center whitespace-nowrap">
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-mono">
                              {t.sampleType || 'blood'}
                            </span>
                          </td>
                          <td className="py-2 px-4 text-center font-mono text-slate-700 font-bold whitespace-nowrap" dir="ltr">
                            {t.unit || '—'}
                          </td>
                          <td className="py-2 px-4 text-center font-mono text-slate-700 text-[11px]" dir="ltr">
                            {t.referenceRanges && t.referenceRanges.length > 0
                              ? t.referenceRanges.map((r: any) => r.displayText).join(' | ')
                              : t.defaultValues || '—'}
                          </td>
                          <td className="py-2 px-4 text-center font-mono font-bold text-slate-800 whitespace-nowrap">
                            {t.price} EGP
                          </td>
                          <td className="py-2.5 px-4 text-center whitespace-nowrap">
                            <motion.button
                              type="button"
                              whileHover={{ scale: 1.03 }}
                              whileTap={{ scale: 0.95 }}
                              transition={springBouncy}
                              onClick={() => openEditTestModal(t)}
                              className="h-8 px-3.5 bg-blue-50/90 hover:bg-[#0071E3] hover:text-white text-blue-700 border border-blue-200/90 hover:border-[#0071E3] rounded-pill text-xs font-bold transition-all shadow-2xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                              <span>تعديل النورمال</span>
                            </motion.button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab: Report Settings (إعدادات التقارير والطباعة) */}
      {activeTab === 'reports' && (
        <form onSubmit={handleSaveSettings} className="glass-panel p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-light-glass space-y-6">
          <div>
            <h3 className="font-bold text-base text-slate-800">إعدادات التقارير والطباعة الطبية (Report & Print Settings)</h3>
            <p className="text-xs text-slate-500 mt-1">
              تحكم في شكل التقارير المطبوعة للمرضى، إظهار أو إخفاء التنبيهات، والرموز والتذييلات الرسمية.
            </p>
          </div>

          <div className="space-y-4">
            {/* 1. Critical Alert in Printed Reports */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
              <div className="space-y-1 min-w-0">
                <span className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Siren className="w-4 h-4 text-rose-600 shrink-0" strokeWidth={2} />
                  <span>إظهار شارة النتائج الحرجة (CRITICAL Alert) في التقرير المطبوع</span>
                </span>
                <p className="text-xs text-slate-500 leading-relaxed max-w-xl">
                  عند إلغاء التفعيل (الافتراضي والموصى به طبياً): تظهر القيم الحرجة باللون الأحمر مع الأسهم (↑ أو ↓) طبيعياً في التقرير المطبوع بدون الشارة الحمراء للـ CRITICAL، مع استمرار ظهور التنبيه الحرج داخل النظام لأخصائي المعمل.
                  عند التفعيل: تُطبع شارة <strong className="text-red-700 font-mono">CRITICAL</strong> في التقرير الورقي بجانب النتيجة.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0 min-h-[36px]">
                <input
                  type="checkbox"
                  checked={form.show_critical_in_report === 'true'}
                  onChange={(e) =>
                    setForm({ ...form, show_critical_in_report: e.target.checked ? 'true' : 'false' })
                  }
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-1/2 after:-translate-y-1/2 after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#0071E3] relative"></div>
              </label>
            </div>

            {/* 2. QR Code on Report */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
              <div className="space-y-1 min-w-0">
                <span className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-blue-600 shrink-0" strokeWidth={2} />
                  <span>إظهار رمز الاستجابة السريعة (QR Code) على التقرير</span>
                </span>
                <p className="text-xs text-slate-500 leading-relaxed max-w-xl">
                  يسمح للمريض أو الطبيب بمسح الكود عبر الهاتف لفتح النتيجة الإلكترونية المعتمدة مباشرة.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0 min-h-[36px]">
                <input
                  type="checkbox"
                  checked={form.show_qr_code_in_report !== 'false'}
                  onChange={(e) =>
                    setForm({ ...form, show_qr_code_in_report: e.target.checked ? 'true' : 'false' })
                  }
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-1/2 after:-translate-y-1/2 after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#0071E3] relative"></div>
              </label>
            </div>

            {/* 3. Arabic Test Names on Report */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
              <div className="space-y-1 min-w-0">
                <span className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Globe className="w-4 h-4 text-blue-600 shrink-0" strokeWidth={2} />
                  <span>إظهار الاسم العربي للتحاليل في التقرير بجانب الإنجليزي</span>
                </span>
                <p className="text-xs text-slate-500 leading-relaxed max-w-xl">
                  عند إيقافها، تظهر أسماء التحاليل بالإنجليزية الطبية فقط في التقرير المطبوع.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0 min-h-[36px]">
                <input
                  type="checkbox"
                  checked={form.show_arabic_in_report !== 'false'}
                  onChange={(e) =>
                    setForm({ ...form, show_arabic_in_report: e.target.checked ? 'true' : 'false' })
                  }
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-1/2 after:-translate-y-1/2 after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#0071E3] relative"></div>
              </label>
            </div>

            {/* 4. Lab Director & Signoff */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  اسم الاستشاري / مدير المعمل (Lab Director):
                </label>
                <input
                  type="text"
                  value={form.lab_director}
                  onChange={(e) => setForm({ ...form, lab_director: e.target.value })}
                  className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 border rounded-lg text-base sm:text-xs focus:ring-2 focus:ring-teal-500 bg-white"
                  placeholder="مثال: Dr. Consultant Pathologist"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  ملاحظات وتذييل التقرير (Report Footer Notes):
                </label>
                <input
                  type="text"
                  value={form.report_footer_notes}
                  onChange={(e) => setForm({ ...form, report_footer_notes: e.target.value })}
                  className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 border rounded-lg text-base sm:text-xs focus:ring-2 focus:ring-teal-500 bg-white"
                  placeholder="ملاحظات أسفل التقرير..."
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200/80 flex justify-end">
            <motion.button
              type="submit"
              whileHover={{ scale: 1.02, y: -1 }}
              whileTap={{ scale: 0.96 }}
              transition={springBouncy}
              className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 brand-blue-pill hover:brightness-105 text-white keep-white font-bold rounded-pill text-sm shadow-brand-blue transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Save className="w-4 h-4 shrink-0" strokeWidth={2} />
              <span>حفظ إعدادات التقارير والطباعة</span>
            </motion.button>
          </div>
        </form>
      )}

      {/* Tab: Backup & Google Drive */}
      {activeTab === 'backup' && <BackupSettingsPanel oauthNotice={oauthNotice} />}

      {/* Tab: Security & User Passwords */}
      {activeTab === 'security' && <SecuritySettingsPanel />}

      {/* Tab 3: System & Backup */}
      {activeTab === 'system' && (
        <div className="glass-panel p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-light-glass space-y-4">
          <h3 className="font-bold text-base text-slate-800">صيانة النظام واستيراد التحاليل (System & Backup)</h3>
          <p className="text-xs text-slate-500">
            يعمل نظام LabWise بشكل محلي ذاتي بالكامل (100% Self-Hosted) دون أي اشتراكات أو سيرفرات سحابية خارجية.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2.5">
              <h4 className="font-bold text-sm text-slate-800 flex items-center gap-1.5">
                <RefreshCw className="w-4 h-4 text-blue-600 shrink-0" strokeWidth={2} />
                <span>استيراد وتصدير دليل التحاليل</span>
              </h4>
              <p className="text-xs text-slate-500">
                يمكنك تصدير كافة التحاليل والمدى الطبيعي والأسعار إلى ملف JSON كنسخة احتياطية، أو استيرادها على أي جهاز آخر.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <motion.a
                  href="/api/tests/export"
                  download
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.95 }}
                  transition={springBouncy}
                  className="min-h-[40px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-4 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 text-xs font-bold rounded-pill shadow-2xs transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                  <span>تصدير الدليل (JSON)</span>
                </motion.a>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.95 }}
                  transition={springBouncy}
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[40px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-4 py-1.5 brand-blue-pill hover:brightness-105 text-white keep-white text-xs font-bold rounded-pill shadow-brand-blue transition-all whitespace-nowrap cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                  <span>استيراد ملف (JSON)</span>
                </motion.button>
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2.5">
              <h4 className="font-bold text-sm text-slate-800 flex items-center gap-1.5">
                <Database className="w-4 h-4 text-blue-600 shrink-0" strokeWidth={2} />
                <span>قاعدة بيانات المعمل</span>
              </h4>
              <p className="text-xs text-slate-500">
                قاعدة البيانات المحلية: <code className="bg-slate-200 px-1 py-0.5 rounded font-mono text-[11px]">labwise/prisma/dev.db</code>
              </p>
              <div className="text-xs text-emerald-700 font-semibold">
                ● حالة النظام: متصل وجاهز للتشغيل على الشبكة المحلية
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('backup')}
                className="mt-1 min-h-[40px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-pill brand-blue-pill hover:brightness-105 text-white keep-white text-xs font-bold shadow-brand-blue transition-all whitespace-nowrap cursor-pointer"
              >
                <span>إدارة النسخ الاحتياطي وGoogle Drive</span>
                <span>→</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: EDIT TEST DEFINITION & REFERENCE RANGES            */}
      {/* ========================================================= */}
      <MotionModal
        isOpen={Boolean(showEditTestModal && editingTest)}
        onClose={() => setShowEditTestModal(false)}
        className="glass-popover-solid rounded-2xl max-w-lg w-full p-4 sm:p-5 shadow-2xl border border-slate-200 space-y-3.5"
      >
        {editingTest && (
          <>
            <div className="flex justify-between items-center gap-3 border-b pb-2.5">
              <div className="min-w-0">
                <h3 className="font-bold text-base text-slate-800 flex items-center gap-1.5">
                  <Pencil className="w-4 h-4 text-blue-600 shrink-0" strokeWidth={2} />
                  <span>تعديل بيانات والمدى الطبيعي للتحليل</span>
                </h3>
                <p className="text-xs text-slate-500">
                  كود الفحص: <span className="font-mono font-bold text-teal-800">{editingTest.code}</span>
                </p>
              </div>
              <motion.button
                type="button"
                aria-label="Close"
                whileHover={{ scale: 1.15 }}
                whileTap={{ scale: 0.9 }}
                transition={springBouncy}
                onClick={() => setShowEditTestModal(false)}
                className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 text-2xl font-bold leading-none transition-colors"
              >
                ×
              </motion.button>
            </div>

            <form onSubmit={handleSaveTest} className="space-y-3 text-xs">
              {/* Row 1: English & Arabic Names */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    اسم التحليل (بالإنجليزي) *
                  </label>
                  <input
                    type="text"
                    required
                    value={editTestName}
                    onChange={(e) => setEditTestName(e.target.value)}
                    className="w-full min-h-[42px] sm:min-h-[34px] px-3 py-1.5 text-base sm:text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    اسم التحليل (بالعربي)
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={editTestNameAr}
                    onChange={(e) => setEditTestNameAr(e.target.value)}
                    className="w-full min-h-[42px] sm:min-h-[34px] px-3 py-1.5 text-base sm:text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 font-arabic font-bold"
                  />
                </div>
              </div>

              {/* Row 2: Unit, Sample Type, Price */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    الوحدة (Unit)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. mg/dL, U/L"
                    value={editTestUnit}
                    onChange={(e) => setEditTestUnit(e.target.value)}
                    className="w-full min-h-[42px] sm:min-h-[34px] px-3 py-1.5 text-base sm:text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    نوع العينة
                  </label>
                  <select
                    value={editTestSampleType}
                    onChange={(e) => setEditTestSampleType(e.target.value)}
                    className="w-full min-h-[42px] sm:min-h-[34px] px-3 py-1.5 text-base sm:text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 bg-white"
                  >
                    <option value="blood">دم كامل (Whole Blood)</option>
                    <option value="serum">سيرم (Serum)</option>
                    <option value="plasma">بلازما (Plasma)</option>
                    <option value="urine">بول (Urine)</option>
                    <option value="stool">براز (Stool)</option>
                    <option value="semen">سائل منوي (Semen)</option>
                    <option value="csf">سائل شوكي (CSF)</option>
                    <option value="swab">مسحة (Swab)</option>
                    <option value="other">أخرى (Other)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    السعر (EGP)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={editTestPrice}
                    onChange={(e) => setEditTestPrice(e.target.value)}
                    className="w-full min-h-[42px] sm:min-h-[34px] px-3 py-1.5 text-base sm:text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 font-mono font-bold"
                  />
                </div>
              </div>

              {/* Row 3: Reference Ranges (Male & Female) */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2.5">
                <span className="font-bold text-xs text-slate-800 block">
                  المدى الطبيعي للذكور والإناث (Reference Ranges):
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-700 mb-1">
                      <User className="w-3 h-3 text-blue-600 shrink-0" strokeWidth={2} />
                      <span>الذكور (Male):</span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        step="any"
                        placeholder="من (Min)"
                        value={editTestMaleLow}
                        onChange={(e) => setEditTestMaleLow(e.target.value)}
                        className="w-full min-h-[40px] sm:min-h-[32px] px-2 py-1 text-base sm:text-xs border border-slate-300 rounded font-mono text-center"
                      />
                      <span className="text-slate-400 font-bold">-</span>
                      <input
                        type="number"
                        step="any"
                        placeholder="إلى (Max)"
                        value={editTestMaleHigh}
                        onChange={(e) => setEditTestMaleHigh(e.target.value)}
                        className="w-full min-h-[40px] sm:min-h-[32px] px-2 py-1 text-base sm:text-xs border border-slate-300 rounded font-mono text-center"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-700 mb-1">
                      <User className="w-3 h-3 text-pink-600 shrink-0" strokeWidth={2} />
                      <span>الإناث (Female):</span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        step="any"
                        placeholder="من (Min)"
                        value={editTestFemaleLow}
                        onChange={(e) => setEditTestFemaleLow(e.target.value)}
                        className="w-full min-h-[40px] sm:min-h-[32px] px-2 py-1 text-base sm:text-xs border border-slate-300 rounded font-mono text-center"
                      />
                      <span className="text-slate-400 font-bold">-</span>
                      <input
                        type="number"
                        step="any"
                        placeholder="إلى (Max)"
                        value={editTestFemaleHigh}
                        onChange={(e) => setEditTestFemaleHigh(e.target.value)}
                        className="w-full min-h-[40px] sm:min-h-[32px] px-2 py-1 text-base sm:text-xs border border-slate-300 rounded font-mono text-center"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    أو نص المدى الطبيعي العام (للتحاليل الوصفية مثل Negative / Non-reactive):
                  </label>
                  <input
                    type="text"
                    placeholder="مثال: Negative (Index < 1.0) / Absent"
                    value={editTestNormalText}
                    onChange={(e) => setEditTestNormalText(e.target.value)}
                    className="w-full min-h-[40px] sm:min-h-[32px] px-2.5 py-1 text-base sm:text-xs border border-slate-300 rounded font-medium"
                  />
                </div>
              </div>

              {/* Row 4: Default Values / Interpretive Comments */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  القيمة الافتراضية أو التعليق التفسيري الافتراضي (Default Interpretation)
                </label>
                <input
                  type="text"
                  placeholder="أي تعليق أو تفسير طبي افتراضي..."
                  value={editTestDefaultValues}
                  onChange={(e) => setEditTestDefaultValues(e.target.value)}
                  className="w-full min-h-[42px] sm:min-h-[34px] px-3 py-1.5 text-base sm:text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2.5 border-t border-slate-200">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  transition={springBouncy}
                  onClick={() => setShowEditTestModal(false)}
                  className="min-h-[44px] sm:min-h-[36px] px-4 py-1.5 bg-white border border-slate-200 rounded-pill text-xs text-slate-600 hover:bg-slate-50 font-bold transition-colors whitespace-nowrap cursor-pointer"
                >
                  إلغاء
                </motion.button>
                <motion.button
                  type="submit"
                  disabled={savingTest}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  transition={springBouncy}
                  className="min-h-[44px] sm:min-h-[36px] px-5 py-1.5 brand-blue-pill hover:brightness-105 text-white keep-white rounded-pill text-xs font-bold shadow-brand-blue transition-all whitespace-nowrap cursor-pointer"
                >
                  {savingTest ? 'جاري الحفظ...' : 'حفظ التعديلات'}
                </motion.button>
              </div>
            </form>
          </>
        )}
      </MotionModal>
    </div>
  );
}
