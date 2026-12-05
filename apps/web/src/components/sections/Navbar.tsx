import { ArrowUpRight, BookOpen, ChevronDown, LogOut, Menu, User, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { CAMPUS_INFO, NAV_GROUPS } from '../../data/campusData';
import type { ModalContextData } from '../../types/campus';

interface NavbarProps {
  onOpenModal: (ctx: ModalContextData) => void;
}

export function Navbar({ onOpenModal }: NavbarProps) {
  const { isAuthenticated, user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileGroup, setMobileGroup] = useState<string | null>('STIEPI 2.0');
  const navRef = useRef<HTMLElement | null>(null);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setOpenMenu(null);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-zinc-200"
    >
      {/* Slim Top Utility Bar (Benchmark Tel-U & UNIKOM) */}
      <div className="hidden md:block bg-[#DC171F] text-zinc-300 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 h-8 flex items-center justify-between font-mono text-[11px]">
          <div className="flex items-center gap-4">
            <Link to="/unduh" className="hover:text-white transition-colors">
              Akreditasi &amp; Unduh
            </Link>
            <Link to="/berita" className="hover:text-white transition-colors">
              Berita &amp; Agenda
            </Link>
            <Link to="/verify" className="hover:text-white transition-colors">
              Cek Sertifikat QR
            </Link>
            <Link to="/ppid" className="hover:text-white transition-colors">
              PPID &amp; Pengaduan
            </Link>
          </div>
          <div className="flex items-center gap-3 text-zinc-400">
            <span>STIEPI Padang • {CAMPUS_INFO.phone}</span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-4">
        <Link
          to="/"
          className="flex items-center gap-3 group shrink-0"
          aria-label={CAMPUS_INFO.officialName}
        >
          <img
            src="/images/real/stiepi-logo.jpg"
            alt="Logo STIE Perbankan Indonesia"
            className="w-11 h-11 sm:w-12 sm:h-12 object-contain bg-white border border-zinc-200 rounded-lg shrink-0 group-hover:scale-105 transition-transform"
          />
          <span className="inline-block font-mono text-xs sm:text-sm font-bold uppercase tracking-wider leading-tight">
            <span className="font-display font-extrabold text-base sm:text-lg tracking-tight block text-[#18181B]">
              {CAMPUS_INFO.shortName}
            </span>
            <span className="text-zinc-500 text-[10px] sm:text-xs">
              PERBANKAN INDONESIA • PADANG
            </span>
          </span>
        </Link>

        {/* Desktop Grouped Nav (5 clean items) */}
        <nav className="hidden lg:flex items-center gap-1">
          {NAV_GROUPS.map((group) => {
            if (!group.children && group.to) {
              return (
                <NavLink
                  key={group.label}
                  to={group.to}
                  end
                  className={({ isActive }) =>
                    `px-3.5 py-2 rounded-full font-mono text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-[#F4F1EA] text-[#18181B]'
                        : 'text-zinc-700 hover:bg-[#F7F5F0] hover:text-[#18181B]'
                    }`
                  }
                >
                  {group.label}
                </NavLink>
              );
            }

            const isOpen = openMenu === group.label;
            const isChildActive = group.children?.some((c) => c.to && pathname.startsWith(c.to));

            return (
              <div
                key={group.label}
                className="relative"
                onMouseEnter={() => setOpenMenu(group.label)}
                onMouseLeave={() => setOpenMenu(null)}
              >
                <button
                  type="button"
                  onClick={() => setOpenMenu(isOpen ? null : group.label)}
                  aria-expanded={isOpen}
                  className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-full font-mono text-xs font-bold uppercase tracking-wider whitespace-nowrap cursor-pointer transition-colors ${
                    isOpen || isChildActive
                      ? 'bg-[#F4F1EA] text-[#18181B]'
                      : 'text-zinc-700 hover:bg-[#F7F5F0] hover:text-[#18181B]'
                  }`}
                >
                  <span>{group.label}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {isOpen && group.children && (
                  <div className="absolute left-0 top-full pt-2 w-80 z-50">
                    <div className="bg-white border border-zinc-200 rounded-2xl shadow-xl p-2 space-y-1">
                      {group.children.map((child) =>
                        child.to ? (
                          <Link
                            key={child.label}
                            to={child.to}
                            onClick={() => setOpenMenu(null)}
                            className="block p-3 rounded-xl hover:bg-[#F7F5F0] transition-colors group"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-sans font-bold text-xs text-[#18181B] group-hover:underline">
                                {child.label}
                              </span>
                              {child.tag && (
                                <span className="px-1.5 py-0.5 rounded bg-[#18181B] text-white font-mono text-[10px] font-bold">
                                  {child.tag}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-zinc-500 mt-0.5 leading-snug">
                              {child.description}
                            </p>
                          </Link>
                        ) : (
                          <button
                            key={child.label}
                            type="button"
                            onClick={() => {
                              setOpenMenu(null);
                              if (child.modalIntent) {
                                onOpenModal({
                                  intent: child.modalIntent,
                                  subjectTitle: child.modalSubject ?? child.label,
                                });
                              }
                            }}
                            className="w-full text-left block p-3 rounded-xl hover:bg-[#F7F5F0] transition-colors group cursor-pointer"
                          >
                            <div className="font-sans font-bold text-xs text-[#18181B] group-hover:underline">
                              {child.label}
                            </div>
                            <p className="text-[11px] text-zinc-500 mt-0.5 leading-snug">
                              {child.description}
                            </p>
                          </button>
                        )
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Portal Auth + Primary CTA + Mobile Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/litera"
            className="hidden sm:inline-flex items-center px-3.5 py-2.5 rounded-full bg-[#CCFF00] text-[#0A0A0A] font-mono text-xs font-bold uppercase tracking-wider whitespace-nowrap hover:bg-[#b9eb00] transition-colors"
          >
            LITERA
          </Link>

          <Link
            to="/perpustakaan"
            aria-label="Perpustakaan Digital"
            title="Perpustakaan Digital"
            className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full border border-zinc-300 bg-[#F7F5F0] text-[#18181B] font-mono text-xs font-bold uppercase tracking-wider whitespace-nowrap hover:bg-zinc-200 transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">PERPUSTAKAAN</span>
          </Link>

          {isAuthenticated && user ? (
            <div className="hidden sm:inline-flex items-center gap-1.5">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-zinc-300 bg-[#F7F5F0] text-[#18181B] font-mono text-xs font-bold uppercase tracking-wider whitespace-nowrap hover:bg-zinc-200 transition-colors"
              >
                <User className="w-3.5 h-3.5" />
                <span>DASHBOARD</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  void logout();
                  navigate('/', { replace: true });
                }}
                title="Keluar dari akun"
                aria-label="Keluar dari akun"
                className="inline-flex items-center gap-1 px-3 py-2.5 rounded-full border border-zinc-300 bg-white text-zinc-700 font-mono text-xs font-bold uppercase tracking-wider whitespace-nowrap hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-zinc-300 bg-white text-[#18181B] font-mono text-xs font-bold uppercase tracking-wider whitespace-nowrap hover:bg-[#F7F5F0] transition-colors"
            >
              <User className="w-3.5 h-3.5" />
              <span>MASUK</span>
            </Link>
          )}

          <Link
            to="/pmb"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase tracking-wider whitespace-nowrap hover:bg-zinc-800 transition-colors"
          >
            <span>DAFTAR PMB</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-full border border-zinc-300 bg-white hover:bg-[#F7F5F0] cursor-pointer"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer with Grouped Accordion */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-zinc-200 bg-white px-4 py-4 space-y-2 max-h-[80vh] overflow-y-auto">
          <Link
            to={isAuthenticated && user ? '/dashboard' : '/login'}
            onClick={() => setMobileOpen(false)}
            className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#18181B] text-white font-mono text-xs font-bold uppercase"
          >
            <span>{isAuthenticated && user ? 'DASHBOARD PORTAL' : 'MASUK PORTAL (NIM/NIDN)'}</span>
            <User className="w-4 h-4" />
          </Link>
          <Link
            to="/perpustakaan"
            onClick={() => setMobileOpen(false)}
            className="flex items-center justify-between px-4 py-2.5 rounded-xl border border-zinc-200 bg-white text-[#18181B] font-mono text-xs font-bold uppercase"
          >
            <span>PERPUSTAKAAN DIGITAL</span>
            <BookOpen className="w-4 h-4" />
          </Link>
          <Link
            to="/litera"
            onClick={() => setMobileOpen(false)}
            className="flex items-center justify-between px-4 py-2.5 rounded-xl border border-[#0A0A0A] bg-[#CCFF00] text-[#0A0A0A] font-mono text-xs font-bold uppercase"
          >
            <span>LITERA // PELATIHAN &amp; SERTIFIKASI UMUM</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
          {isAuthenticated && user && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                void logout();
                navigate('/', { replace: true });
              }}
              className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl border border-red-200 bg-red-50 text-red-700 font-mono text-xs font-bold uppercase cursor-pointer"
            >
              <span>KELUAR / GANTI AKUN</span>
              <LogOut className="w-4 h-4" />
            </button>
          )}
          {NAV_GROUPS.map((group) => {
            if (!group.children && group.to) {
              return (
                <NavLink
                  key={group.label}
                  to={group.to}
                  end
                  onClick={() => setMobileOpen(false)}
                  className="block px-4 py-2.5 rounded-xl bg-[#F7F5F0] font-mono text-xs font-bold uppercase text-[#18181B]"
                >
                  {group.label}
                </NavLink>
              );
            }

            const expanded = mobileGroup === group.label;
            return (
              <div key={group.label} className="rounded-xl border border-zinc-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setMobileGroup(expanded ? null : group.label)}
                  className="w-full flex items-center justify-between px-4 py-3 bg-[#F7F5F0] font-mono text-xs font-bold uppercase text-[#18181B] cursor-pointer"
                >
                  <span>{group.label}</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`}
                  />
                </button>
                {expanded && group.children && (
                  <div className="p-2 space-y-1 bg-white">
                    {group.children.map((child) =>
                      child.to ? (
                        <Link
                          key={child.label}
                          to={child.to}
                          onClick={() => setMobileOpen(false)}
                          className="block px-3 py-2 rounded-lg hover:bg-[#F7F5F0]"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#18181B]">{child.label}</span>
                            {child.tag && (
                              <span className="px-1.5 py-0.5 rounded bg-[#18181B] text-white font-mono text-[10px]">
                                {child.tag}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-zinc-500 mt-0.5">{child.description}</p>
                        </Link>
                      ) : (
                        <button
                          key={child.label}
                          type="button"
                          onClick={() => {
                            setMobileOpen(false);
                            if (child.modalIntent) {
                              onOpenModal({
                                intent: child.modalIntent,
                                subjectTitle: child.modalSubject ?? child.label,
                              });
                            }
                          }}
                          className="w-full text-left block px-3 py-2 rounded-lg hover:bg-[#F7F5F0] cursor-pointer"
                        >
                          <div className="text-xs font-bold text-[#18181B]">{child.label}</div>
                          <p className="text-[11px] text-zinc-500 mt-0.5">{child.description}</p>
                        </button>
                      )
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </header>
  );
}
