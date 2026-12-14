import { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { DigitalLibraryCategory } from '../../data/digitalLibrary';
import type { LibraryAccessFilter, LibraryTabKey } from './libraryTypes';

export type CategoryFilterKey = DigitalLibraryCategory | 'Modul Kuliah (RBV)';

export function LibraryRouterNavBinder({
  onBind,
  onSyncFromUrl,
  urlState,
}: {
  onBind: (fn: (to: string) => void) => void;
  onSyncFromUrl: (params: URLSearchParams) => void;
  urlState: {
    tab: LibraryTabKey;
    access: LibraryAccessFilter;
    userPickedAccess: boolean;
    cat: CategoryFilterKey;
    prodi: string;
    sem: string;
    q: string;
    page: number;
  };
}) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const didHydrate = useRef(false);

  useEffect(() => {
    onBind((to) => navigate(to));
  }, [navigate, onBind]);

  useEffect(() => {
    if (didHydrate.current) return;
    didHydrate.current = true;
    if (Array.from(searchParams.keys()).length > 0) {
      onSyncFromUrl(searchParams);
    }
  }, [searchParams, onSyncFromUrl]);

  useEffect(() => {
    if (!didHydrate.current) return;
    const next = new URLSearchParams();
    if (urlState.tab !== 'all') next.set('tab', urlState.tab);
    if (urlState.userPickedAccess) next.set('access', urlState.access);
    if (urlState.cat !== 'Semua koleksi') next.set('cat', urlState.cat);
    if (urlState.prodi !== 'ALL') next.set('prodi', urlState.prodi);
    if (urlState.sem !== 'ALL') next.set('sem', urlState.sem);
    if (urlState.q.trim()) next.set('q', urlState.q.trim());
    if (urlState.page > 1) next.set('page', String(urlState.page));
    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true });
    }
  }, [urlState, searchParams, setSearchParams]);

  return null;
}
