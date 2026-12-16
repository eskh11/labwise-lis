'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';

export default function GlobalShortcuts() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (e.defaultPrevented) return;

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
        const openModalCloseBtn = document.querySelector<HTMLButtonElement>(
          '[role="dialog"] button[aria-label="Close"], [role="dialog"] .modal-close-btn, .app-modal-close'
        );
        if (openModalCloseBtn) {
          openModalCloseBtn.click();
          return;
        }

        // Dispatch a custom window event that local modals can listen for
        const customDismissEvent = new CustomEvent('app:escape-pressed', { cancelable: true });
        window.dispatchEvent(customDismissEvent);
        if (customDismissEvent.defaultPrevented) return;

        // 3. Never jump backwards via Escape inside Workstation (stays on current patient/queue)
        if (pathname === '/workstation' || pathname?.startsWith('/workstation')) {
          return;
        }

        // 4. Only navigate back via Escape outside Workstation / root / login when no modal is open
        const visibleModal = document.querySelector('[role="dialog"], .fixed.inset-0');
        if (!visibleModal && pathname && pathname !== '/' && pathname !== '/login') {
          window.history.back();
        }
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [pathname, router]);

  return null;
}
