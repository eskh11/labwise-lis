'use client';

import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Camera,
  Check,
  Circle,
  Hash,
  ImagePlus,
  Square,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import type { ImageAnnotation, MicroscopyPhotoSlot } from '@/components/ReportMicroscopyImageSection';
import { useFeedback } from '@/components/ui/Feedback';

interface MicroscopyImageStudioModalProps {
  orderId: string;
  isOpen: boolean;
  onClose: () => void;
  initialReports: any[];
  onSaved: (updatedReports: any[]) => void;
}

const IMAGE_CATEGORIES = [
  { code: 'URINE', label: 'Urine Microscopy (بول)' },
  { code: 'STOOL', label: 'Stool Microscopy (براز)' },
  { code: 'SEMEN', label: 'Semen Morphology (سائل منوي)' },
  { code: 'CBC', label: 'CBC Peripheral Smear (فيلم دم)' },
  { code: 'CULTURE', label: 'Culture Gram Stain (مزرعة)' },
  { code: 'GENERAL', label: 'General Microscopy (صورة عامة)' },
];

const COLORS = ['#dc2626', '#2563eb', '#16a34a', '#7c3aed', '#0f172a', '#d97706'];

async function resizeImageToDataUrl(file: File, maxDim = 960): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function MicroscopyImageStudioModal({
  orderId,
  isOpen,
  onClose,
  initialReports,
  onSaved,
}: MicroscopyImageStudioModalProps) {
  const { notify } = useFeedback();
  const [categoryCode, setCategoryCode] = useState('CBC');
  const existingForCat = (cat: string) =>
    (initialReports || []).find((r) => r.categoryCode === cat) || null;

  const parseImages = (rep: any): MicroscopyPhotoSlot[] => {
    if (!rep?.imagesJson) return [];
    try {
      const parsed = JSON.parse(rep.imagesJson);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const firstCat = existingForCat('CBC')
    ? 'CBC'
    : initialReports?.[0]?.categoryCode || 'CBC';

  const [activeCategory, setActiveCategory] = useState(firstCat);
  const [title, setTitle] = useState(
    existingForCat(firstCat)?.title || `MICROSCOPY IMAGE REPORT (${firstCat})`
  );
  const [reportCaption, setReportCaption] = useState(
    existingForCat(firstCat)?.caption || ''
  );
  const [photos, setPhotos] = useState<MicroscopyPhotoSlot[]>(() =>
    parseImages(existingForCat(firstCat))
  );
  const [selectedSlotIdx, setSelectedSlotIdx] = useState(0);
  const [selectedAnnId, setSelectedAnnId] = useState<string | null>(null);
  const [toolColor, setToolColor] = useState('#dc2626');
  const [toolFontSize, setToolFontSize] = useState(16);
  const [toolText, setToolText] = useState('Text1');
  const [toolNumber, setToolNumber] = useState('1');
  const [saving, setSaving] = useState(false);

  const canvasBoxRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef<{ annId: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen || typeof document === 'undefined') return null;

  const switchCategory = (cat: string) => {
    setActiveCategory(cat);
    const rep = existingForCat(cat);
    setTitle(rep?.title || `MICROSCOPY IMAGE REPORT (${cat})`);
    setReportCaption(rep?.caption || '');
    setPhotos(parseImages(rep));
    setSelectedSlotIdx(0);
    setSelectedAnnId(null);
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 4 - photos.length);
    if (files.length === 0) return;
    const converted: MicroscopyPhotoSlot[] = [];
    for (let i = 0; i < files.length; i++) {
      const dataUrl = await resizeImageToDataUrl(files[i]);
      converted.push({
        slot: photos.length + i + 1,
        dataUrl,
        caption: '',
        annotations: [],
      });
    }
    setPhotos((prev) => {
      const next = [...prev, ...converted].slice(0, 4);
      setSelectedSlotIdx(Math.max(0, next.length - 1));
      return next;
    });
    e.target.value = '';
  };

  const activePhoto = photos[selectedSlotIdx] || null;

  const updateActivePhoto = (updater: (p: MicroscopyPhotoSlot) => MicroscopyPhotoSlot) => {
    setPhotos((prev) => prev.map((p, idx) => (idx === selectedSlotIdx ? updater(p) : p)));
  };

  const addAnnotation = (type: ImageAnnotation['type']) => {
    if (!activePhoto) return;
    const nextNum =
      type === 'number'
        ? String(
            (activePhoto.annotations || []).filter((a) => a.type === 'number').length + 1
          )
        : undefined;
    const ann: ImageAnnotation = {
      id: `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type,
      x: 50,
      y: 50,
      w: type === 'circle' || type === 'rect' ? 18 : undefined,
      h: type === 'circle' || type === 'rect' ? 22 : undefined,
      text: type === 'number' ? toolNumber || nextNum : type === 'text' ? toolText || 'Note' : undefined,
      color: toolColor,
      fontSize: toolFontSize,
    };
    updateActivePhoto((p) => ({
      ...p,
      annotations: [...(p.annotations || []), ann],
    }));
    setSelectedAnnId(ann.id);
    if (type === 'number') {
      const cur = Number.parseInt(toolNumber, 10);
      if (!Number.isNaN(cur)) setToolNumber(String(cur + 1));
    }
  };

  const selectedAnn =
    activePhoto?.annotations?.find((a) => a.id === selectedAnnId) || null;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || !canvasBoxRef.current) return;
    const rect = canvasBoxRef.current.getBoundingClientRect();
    const xPct = Math.max(2, Math.min(98, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(2, Math.min(98, ((e.clientY - rect.top) / rect.height) * 100));
    const targetId = draggingRef.current.annId;
    updateActivePhoto((p) => ({
      ...p,
      annotations: (p.annotations || []).map((a) =>
        a.id === targetId ? { ...a, x: Math.round(xPct * 10) / 10, y: Math.round(yPct * 10) / 10 } : a
      ),
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/reports/${encodeURIComponent(orderId)}/images`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          categoryCode: activeCategory,
          title,
          caption: reportCaption,
          images: photos,
        }),
      });
      if (!res.ok) throw new Error('فشل حفظ الصور');
      const listRes = await fetch(`/api/reports/${encodeURIComponent(orderId)}/images`);
      if (listRes.ok) {
        const updated = await listRes.json();
        onSaved(updated);
      }
      onClose();
    } catch (err) {
      console.error(err);
      notify('تعذر حفظ تقرير الصور المجهرية', 'error');
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white w-full max-w-5xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Camera className="w-5 h-5 text-blue-400" />
            <div>
              <h3 className="text-sm sm:text-base font-extrabold">
                استوديو الصور المجهرية والتعليقات التوضيحية (1 – 4 صور)
              </h3>
              <p className="text-[11px] text-slate-300">
                اسحب الأشكال الدائرية والمربعات والأرقام والنصوص وضعها مباشرة فوق أو أسفل الصورة
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Category & Title Bar */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-4">
              <label className="block text-xs font-bold text-slate-600 mb-1">
                نوع التحليل / التقرير:
              </label>
              <select
                value={activeCategory}
                onChange={(e) => {
                  setCategoryCode(e.target.value);
                  switchCategory(e.target.value);
                }}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold bg-white"
              >
                {IMAGE_CATEGORIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-5">
              <label className="block text-xs font-bold text-slate-600 mb-1">عنوان التقرير:</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                dir="ltr"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold"
              />
            </div>
            <div className="md:col-span-3 flex items-end">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleUploadFiles}
                className="hidden"
              />
              <button
                type="button"
                disabled={photos.length >= 4}
                onClick={() => fileInputRef.current?.click()}
                className="w-full px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <ImagePlus className="w-4 h-4" />
                <span>إضافة صور ({photos.length}/4)</span>
              </button>
            </div>
          </div>

          {/* Photo Slots Switcher + Interactive Annotator */}
          {photos.length === 0 ? (
            <div className="border-2 border-dashed border-slate-300 rounded-2xl p-12 text-center space-y-2 bg-slate-50/70">
              <Camera className="w-10 h-10 text-slate-400 mx-auto" />
              <div className="text-sm font-bold text-slate-700">
                اختر من 1 إلى 4 صور مجهرية لدمجها في التقرير (Urine, Stool, Semen, CBC, Culture)
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-5 py-2 rounded-pill bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                اختيار صور من الجهاز
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Thumbnails + Tools */}
              <div className="lg:col-span-4 space-y-3">
                <div className="grid grid-cols-4 lg:grid-cols-2 gap-2">
                  {photos.map((p, idx) => (
                    <div
                      key={idx}
                      onClick={() => {
                        setSelectedSlotIdx(idx);
                        setSelectedAnnId(null);
                      }}
                      className={`relative rounded-xl border-2 overflow-hidden aspect-[4/3] cursor-pointer ${
                        selectedSlotIdx === idx ? 'border-blue-600 ring-2 ring-blue-200' : 'border-slate-200'
                      }`}
                    >
                      <img src={p.dataUrl} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          setPhotos((prev) => prev.filter((_, i) => i !== idx));
                          setSelectedSlotIdx(0);
                        }}
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/60 text-white text-[10px] font-bold">
                        #{idx + 1}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Drawing Toolbar matching Image 12 */}
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="text-xs font-extrabold text-slate-800">أدوات التعليم فوق الصورة:</div>

                  <div className="flex flex-wrap gap-1.5">
                    {COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => {
                          setToolColor(c);
                          if (selectedAnn) {
                            updateActivePhoto((p) => ({
                              ...p,
                              annotations: p.annotations.map((a) =>
                                a.id === selectedAnn.id ? { ...a, color: c } : a
                              ),
                            }));
                          }
                        }}
                        style={{ backgroundColor: c }}
                        className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                          toolColor === c ? 'border-slate-900 scale-110' : 'border-white shadow'
                        }`}
                      />
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => addAnnotation('circle')}
                      className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-blue-50 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Circle className="w-4 h-4 text-rose-600" />
                      <span>إضافة دائرة</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => addAnnotation('rect')}
                      className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-blue-50 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Square className="w-4 h-4 text-blue-600" />
                      <span>إضافة مربع</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={toolNumber}
                      onChange={(e) => setToolNumber(e.target.value)}
                      className="w-14 px-2 py-1.5 border border-slate-200 rounded-lg text-xs text-center font-bold bg-white"
                      placeholder="1"
                    />
                    <button
                      type="button"
                      onClick={() => addAnnotation('number')}
                      className="flex-1 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-blue-50 text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Hash className="w-3.5 h-3.5 text-emerald-600" />
                      <span>إضافة رقم</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={toolText}
                      onChange={(e) => setToolText(e.target.value)}
                      className="flex-1 min-w-0 px-2 py-1.5 border border-slate-200 rounded-lg text-xs font-bold bg-white"
                      placeholder="Text1"
                    />
                    <button
                      type="button"
                      onClick={() => addAnnotation('text')}
                      className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-blue-50 text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Type className="w-3.5 h-3.5 text-violet-600" />
                      <span>نص</span>
                    </button>
                  </div>

                  {selectedAnn && (
                    <div className="pt-2 border-t border-slate-200 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                        <span>تعديل العنصر المحدد:</span>
                        <button
                          type="button"
                          onClick={() => {
                            updateActivePhoto((p) => ({
                              ...p,
                              annotations: p.annotations.filter((a) => a.id !== selectedAnn.id),
                            }));
                            setSelectedAnnId(null);
                          }}
                          className="text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>حذف العنصر</span>
                        </button>
                      </div>
                      {(selectedAnn.type === 'circle' || selectedAnn.type === 'rect') ? (
                        <div className="space-y-1">
                          <label className="block text-[10px] text-slate-500">
                            حجم الشكل ({selectedAnn.w ?? 18}%):
                          </label>
                          <input
                            type="range"
                            min={6}
                            max={60}
                            value={selectedAnn.w ?? 18}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              updateActivePhoto((p) => ({
                                ...p,
                                annotations: p.annotations.map((a) =>
                                  a.id === selectedAnn.id ? { ...a, w: v, h: v + 4 } : a
                                ),
                              }));
                            }}
                            className="w-full"
                          />
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          <input
                            type="text"
                            value={selectedAnn.text || ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              updateActivePhoto((p) => ({
                                ...p,
                                annotations: p.annotations.map((a) =>
                                  a.id === selectedAnn.id ? { ...a, text: val } : a
                                ),
                              }));
                            }}
                            className="w-full px-2 py-1 border rounded text-xs bg-white"
                          />
                          <label className="block text-[10px] text-slate-500">
                            حجم الخط ({selectedAnn.fontSize ?? 16}px):
                          </label>
                          <input
                            type="range"
                            min={10}
                            max={36}
                            value={selectedAnn.fontSize ?? 16}
                            onChange={(e) => {
                              const fs = Number(e.target.value);
                              setToolFontSize(fs);
                              updateActivePhoto((p) => ({
                                ...p,
                                annotations: p.annotations.map((a) =>
                                  a.id === selectedAnn.id ? { ...a, fontSize: fs } : a
                                ),
                              }));
                            }}
                            className="w-full"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Interactive Canvas Area */}
              <div className="lg:col-span-8 space-y-3">
                {activePhoto && (
                  <>
                    <div
                      ref={canvasBoxRef}
                      onPointerMove={handlePointerMove}
                      onPointerUp={() => {
                        draggingRef.current = null;
                      }}
                      onPointerLeave={() => {
                        draggingRef.current = null;
                      }}
                      className="relative w-full aspect-[4/3] bg-slate-100 border-2 border-slate-300 rounded-2xl overflow-hidden select-none touch-none"
                    >
                      <img
                        src={activePhoto.dataUrl}
                        alt=""
                        draggable={false}
                        className="w-full h-full object-contain bg-white"
                      />

                      {(activePhoto.annotations || []).map((ann) => {
                        const isSel = ann.id === selectedAnnId;
                        const color = ann.color || '#dc2626';
                        return (
                          <div
                            key={ann.id}
                            onPointerDown={(ev) => {
                              ev.stopPropagation();
                              setSelectedAnnId(ann.id);
                              draggingRef.current = { annId: ann.id };
                            }}
                            style={{
                              left: `${ann.x}%`,
                              top: `${ann.y}%`,
                              width: ann.w ? `${ann.w}%` : undefined,
                              height: ann.h ? `${ann.h}%` : undefined,
                              borderColor:
                                ann.type === 'circle' || ann.type === 'rect' ? color : undefined,
                              color,
                              fontSize: ann.fontSize ? `${ann.fontSize}px` : undefined,
                              transform: 'translate(-50%, -50%)',
                            }}
                            className={`absolute cursor-move ${
                              ann.type === 'circle'
                                ? 'rounded-full border-[3px]'
                                : ann.type === 'rect'
                                ? 'border-[3px]'
                                : 'font-extrabold leading-none drop-shadow-[0_1px_1px_rgba(255,255,255,0.95)] whitespace-nowrap'
                            } ${isSel ? 'ring-2 ring-blue-500 ring-offset-1' : ''}`}
                          >
                            {(ann.type === 'number' || ann.type === 'text') ? ann.text : null}
                          </div>
                        );
                      })}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        وصف أسفل هذه الصورة (Photo Caption):
                      </label>
                      <input
                        type="text"
                        value={activePhoto.caption || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          updateActivePhoto((p) => ({ ...p, caption: val }));
                        }}
                        placeholder="مثال: RBCs showing microcytic hypochromic anisocytosis..."
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              ملاحظة ختامية لتقرير الصور (Report Caption):
            </label>
            <textarea
              rows={2}
              value={reportCaption}
              onChange={(e) => setReportCaption(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
              placeholder="ملاحظة أسفل جميع الصور..."
            />
          </div>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-bold cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="px-5 py-2 rounded-xl brand-blue-pill text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Check className="w-4 h-4" />
            <span>{saving ? 'جاري الحفظ...' : 'حفظ وإدراج في التقرير'}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
