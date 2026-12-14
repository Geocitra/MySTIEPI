import { useCallback, useEffect, useState } from 'react';

export type DrmViolationReason =
  | 'DEVTOOLS'
  | 'PRINT_SAVE'
  | 'CONTEXT_MENU'
  | 'SCREEN_CAPTURE';

export interface DrmViolationState {
  reason: DrmViolationReason;
  title: string;
  message: string;
}

const VIOLATION_COPY: Record<DrmViolationReason, Omit<DrmViolationState, 'reason'>> = {
  DEVTOOLS: {
    title: 'Aktivitas Pengembang Terdeteksi',
    message:
      'Inspeksi elemen atau Developer Tools (Ctrl+Shift+I / F12) dinonaktifkan pada mode baca Flipbook untuk melindungi hak cipta pustaka digital STIEPI.',
  },
  PRINT_SAVE: {
    title: 'Aksi Cetak & Simpan Dilarang',
    message:
      'Mencetak (Ctrl+P) atau menyimpan halaman (Ctrl+S) tidak diizinkan pada mode baca Flipbook terproteksi.',
  },
  CONTEXT_MENU: {
    title: 'Menu Konteks Dinonaktifkan',
    message:
      'Klik kanan dan inspeksi halaman dinonaktifkan selama membaca dokumen di Flipbook Reader STIEPI.',
  },
  SCREEN_CAPTURE: {
    title: 'Peringatan Tangkapan Layar',
    message:
      'Pengambilan tangkapan layar atau perekaman konten bahan ajar digital dilarang oleh kebijakan hak cipta STIEPI.',
  },
};

function isDevToolsDocked(): boolean {
  if (typeof window === 'undefined') return false;
  // Normal browser chrome + bookmarks bar is ~80-130px tall and ~0-20px wide.
  // Docked DevTools adds >= 200px horizontally or >= 220px vertically.
  const widthDiff = window.outerWidth - window.innerWidth;
  const heightDiff = window.outerHeight - window.innerHeight;
  return widthDiff > 200 || heightDiff > 220;
}

/**
 * Guards the Flipbook reader against DevTools inspection, right-click,
 * print/save shortcuts, and docked DevTools resizing — mirroring UT RBV DRM behavior.
 */
export function useReaderDrmGuard(enabled: boolean) {
  const [violation, setViolation] = useState<DrmViolationState | null>(null);

  const triggerViolation = useCallback((reason: DrmViolationReason) => {
    const copy = VIOLATION_COPY[reason];
    setViolation({ reason, ...copy });
  }, []);

  const dismissViolation = useCallback(() => {
    if (isDevToolsDocked()) {
      triggerViolation('DEVTOOLS');
      return;
    }
    setViolation(null);
  }, [triggerViolation]);

  useEffect(() => {
    if (!enabled) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const hasCtrlOrMeta = e.ctrlKey || e.metaKey;

      const isDevToolsShortcut =
        e.key === 'F12' ||
        (hasCtrlOrMeta && e.shiftKey && ['i', 'j', 'c'].includes(key)) ||
        (hasCtrlOrMeta && key === 'u');

      if (isDevToolsShortcut) {
        e.preventDefault();
        e.stopPropagation();
        triggerViolation('DEVTOOLS');
        return;
      }

      if (hasCtrlOrMeta && ['p', 's'].includes(key)) {
        e.preventDefault();
        e.stopPropagation();
        triggerViolation('PRINT_SAVE');
        return;
      }

      if (e.key === 'PrintScreen') {
        e.preventDefault();
        triggerViolation('SCREEN_CAPTURE');
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      triggerViolation('CONTEXT_MENU');
    };

    const checkDockedDevTools = () => {
      if (isDevToolsDocked()) {
        triggerViolation('DEVTOOLS');
      }
    };

    checkDockedDevTools();
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('contextmenu', onContextMenu, true);
    window.addEventListener('resize', checkDockedDevTools);
    const intervalId = window.setInterval(checkDockedDevTools, 1500);

    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('contextmenu', onContextMenu, true);
      window.removeEventListener('resize', checkDockedDevTools);
      window.clearInterval(intervalId);
    };
  }, [enabled, triggerViolation]);

  return { violation, dismissViolation };
}
