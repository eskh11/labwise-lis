'use client';

import { useEffect, useState } from 'react';

/**
 * Returns true only on phones and tablets (touch/mobile/tablet environments),
 * remaining false on initial SSR render and standard desktop screens so desktop
 * views do not render mobile-only camera controls.
 */
export function useIsMobileOrTablet(): boolean {
  const [isMobileOrTablet, setIsMobileOrTablet] = useState(false);

  useEffect(() => {
    const evaluateDevice = () => {
      if (typeof window === 'undefined' || typeof navigator === 'undefined') {
        setIsMobileOrTablet(false);
        return;
      }

      const ua = navigator.userAgent || '';
      const isMobileOrTabletUa =
        /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Tablet|PlayBook|Silk/i.test(
          ua
        ) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

      const hasCoarsePointer =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(pointer: coarse)').matches;

      const isNarrowViewport = window.innerWidth < 1024;
      const isTouchTabletWidth = hasCoarsePointer && window.innerWidth <= 1280;

      setIsMobileOrTablet(isMobileOrTabletUa || isNarrowViewport || isTouchTabletWidth);
    };

    evaluateDevice();
    window.addEventListener('resize', evaluateDevice);
    window.addEventListener('orientationchange', evaluateDevice);
    return () => {
      window.removeEventListener('resize', evaluateDevice);
      window.removeEventListener('orientationchange', evaluateDevice);
    };
  }, []);

  return isMobileOrTablet;
}
