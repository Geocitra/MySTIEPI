import { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { renderElearningRoutes } from './routes/elearningRoutes';
import { renderPortalRoutes } from './routes/portalRoutes';
import { renderPublicRoutes } from './routes/publicRoutes';
import type { ModalContextData } from './types/campus';

const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function PageLoader() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center px-6">
      <div className="font-mono text-xs uppercase tracking-widest text-zinc-500 animate-pulse">
        Memuat halaman STIEPI...
      </div>
    </div>
  );
}

export function App() {
  const [modalData, setModalData] = useState<ModalContextData | null>(null);

  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {renderPublicRoutes(modalData, setModalData)}
            {renderElearningRoutes()}
            {renderPortalRoutes()}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
