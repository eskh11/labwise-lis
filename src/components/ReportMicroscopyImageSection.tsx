import React from 'react';

export interface ImageAnnotation {
  id: string;
  type: 'circle' | 'rect' | 'number' | 'text';
  x: number; // % (0-100)
  y: number; // % (0-100)
  w?: number; // % width for circle/rect
  h?: number; // % height for circle/rect
  text?: string;
  color?: string;
  fontSize?: number;
  fontFamily?: string;
}

export interface MicroscopyPhotoSlot {
  slot: number;
  dataUrl: string;
  caption?: string;
  annotations: ImageAnnotation[];
}

const SAFE_IMAGE_DATA_URL_RE = /^data:image\/(?:png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

export function renderImageSlotWithAnnotations(
  photo: MicroscopyPhotoSlot,
  key: string | number
) {
  const isSafeDataUrl =
    typeof photo?.dataUrl === 'string' && SAFE_IMAGE_DATA_URL_RE.test(photo.dataUrl);
  if (!isSafeDataUrl) return null;

  return (
    <div key={key} className="space-y-1 break-inside-avoid">
      <div className="relative border border-slate-400 bg-slate-50 rounded-[2px] overflow-hidden aspect-[4/3]">
        <img
          src={photo.dataUrl}
          alt={photo.caption || `Microscopy ${photo.slot}`}
          className="w-full h-full object-contain bg-white block"
        />

        {/* SVG/HTML Overlay Annotations */}
        {(photo.annotations || []).map((ann) => {
          const color = ann.color || '#dc2626';
          if (ann.type === 'circle') {
            return (
              <div
                key={ann.id}
                style={{
                  left: `${ann.x}%`,
                  top: `${ann.y}%`,
                  width: `${ann.w ?? 16}%`,
                  height: `${ann.h ?? 20}%`,
                  borderColor: color,
                  transform: 'translate(-50%, -50%)',
                }}
                className="absolute rounded-full border-2 pointer-events-none"
              />
            );
          }
          if (ann.type === 'rect') {
            return (
              <div
                key={ann.id}
                style={{
                  left: `${ann.x}%`,
                  top: `${ann.y}%`,
                  width: `${ann.w ?? 18}%`,
                  height: `${ann.h ?? 22}%`,
                  borderColor: color,
                  transform: 'translate(-50%, -50%)',
                }}
                className="absolute border-2 pointer-events-none"
              />
            );
          }
          return (
            <div
              key={ann.id}
              style={{
                left: `${ann.x}%`,
                top: `${ann.y}%`,
                color,
                fontSize: `${ann.fontSize ?? 15}px`,
                fontFamily: ann.fontFamily || 'Arial, sans-serif',
                transform: 'translate(-50%, -50%)',
              }}
              className="absolute font-extrabold leading-none drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)] whitespace-nowrap pointer-events-none"
            >
              {ann.text || '1'}
            </div>
          );
        })}
      </div>

      {photo.caption?.trim() && (
        <div className="text-[11px] font-semibold text-slate-800 text-center whitespace-pre-line">
          {photo.caption}
        </div>
      )}
    </div>
  );
}

export default function ReportMicroscopyImageSection({
  reports,
}: {
  reports: any[];
}) {
  if (!reports || reports.length === 0) return null;

  return (
    <div className="space-y-4 pt-2" dir="ltr">
      {reports.map((rep) => {
        let images: MicroscopyPhotoSlot[] = [];
        try {
          images = JSON.parse(rep.imagesJson || '[]');
        } catch {
          images = [];
        }
        const activePhotos = images.filter(
          (img) => typeof img?.dataUrl === 'string' && SAFE_IMAGE_DATA_URL_RE.test(img.dataUrl)
        );
        if (activePhotos.length === 0) return null;

        const gridCols =
          activePhotos.length === 1
            ? 'grid-cols-1 max-w-md mx-auto'
            : 'grid-cols-2';

        return (
          <div key={rep.id} className="space-y-2.5 report-row-keep" data-pdf-atom="true">
            <div className="text-center">
              <h3 className="font-black underline text-sm sm:text-base tracking-wider uppercase text-slate-900 font-serif">
                {rep.title || `MICROSCOPY IMAGE REPORT (${rep.categoryCode})`}
              </h3>
            </div>

            <div className={`grid ${gridCols} gap-4`}>
              {activePhotos.map((photo, idx) => renderImageSlotWithAnnotations(photo, idx))}
            </div>

            {rep.caption?.trim() && (
              <div className="text-[11px] text-slate-800 text-center font-medium pt-1 whitespace-pre-line">
                {rep.caption}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
