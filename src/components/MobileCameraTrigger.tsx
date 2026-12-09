'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Camera } from 'lucide-react';
import { useIsMobileOrTablet } from '@/hooks/useIsMobileOrTablet';
import { springBouncy } from '@/components/ui/Motion';
import MobileCameraScannerModal, {
  ScanLookupResponse,
} from '@/components/MobileCameraScannerModal';

interface MobileCameraTriggerProps {
  label?: string;
  title?: string;
  subtitle?: string;
  className?: string;
  onDetected?: (decodedText: string, resolved: ScanLookupResponse | null) => void;
}

/**
 * Renders a touch-friendly camera barcode/QR trigger ONLY on phones and tablets.
 * Completely hidden (returns null) on desktop browsers.
 */
export default function MobileCameraTrigger({
  label = 'مسح بالكاميرا',
  title,
  subtitle,
  className = '',
  onDetected,
}: MobileCameraTriggerProps) {
  const isMobileOrTablet = useIsMobileOrTablet();
  const [isOpen, setIsOpen] = useState(false);

  if (!isMobileOrTablet) {
    return null;
  }

  return (
    <>
      <motion.button
        type="button"
        whileTap={{ scale: 0.94 }}
        transition={springBouncy}
        onClick={() => setIsOpen(true)}
        data-testid="mobile-camera-scan-trigger"
        className={`min-h-[44px] px-4 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white keep-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm whitespace-nowrap cursor-pointer ${className}`}
        aria-label={label}
      >
        <Camera className="w-4 h-4 shrink-0" strokeWidth={2.1} aria-hidden="true" />
        <span>{label}</span>
      </motion.button>

      <MobileCameraScannerModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={title}
        subtitle={subtitle}
        onDetected={
          onDetected
            ? (decodedText, resolved) => {
                onDetected(decodedText, resolved);
                setIsOpen(false);
              }
            : undefined
        }
      />
    </>
  );
}
