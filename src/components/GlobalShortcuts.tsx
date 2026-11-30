'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';

export default function GlobalShortcuts() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // 1. If an input, textarea, or select is currently focused, simply unfocus it first
        const activeEl = document.activeElement as HTMLElement | null;
        if (
          activeEl &&
          (activeEl.tagName === 'INPUT' ||
            activeEl.tagName === 'TEXTAREA' ||
            activeEl.tagName === 'SELECT')
        ) {
          activeEl.blur();
          return;
        }

        // 2. If any modal, dialog, or floating overlay is open on the page, try to close it
        // Look for common modal dismiss buttons or dispatch custom escape event
        const openModalCloseBtn = document.querySelector<HTMLButtonElement>(
          '[role="dialog"] button[aria-label="Close"], [role="dialog"] .modal-close-btn, .app-modal-close'
        );
        if (openModalCloseBtn) {
          openModalCloseBtn.click();
          return;
        }

        // Dispatch a custom window event that local modals can listen for
        const customDismissEvent = new CustomEvent('app:escape-pressed');
        window.dispatchEvent(customDismissEvent);

        // 3. If there is a floating action bar or popup, or if not on root dashboard, navigate back
        // But only if no modal dialog or drawer is visible in DOM
        const visibleModal = document.querySelector('[role="dialog"], .fixed.inset-0');
        if (!visibleModal && pathname && pathname !== '/' && pathname !== '/login') {
          // Navigate to previous page
          window.history.back();
        }
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [pathname, router]);

  return null;
}
