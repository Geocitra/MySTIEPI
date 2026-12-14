import { Bookmark, BookOpen, Download, Eye, Globe, Lock, ShieldCheck, X } from 'lucide-react';
import { COVER_STYLES, type UnifiedLibraryBook } from './libraryTypes';

interface LibraryBookDetailModalProps {
  book: UnifiedLibraryBook | null;
  isFavorite: boolean;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
  onOpenFlipbook: (book: UnifiedLibraryBook) => void;
}

export function LibraryBookDetailModal({
  book,
  isFavorite,
  onClose,
  onToggleFavorite,
  onOpenFlipbook,
}: LibraryBookDetailModalProps) {
  if (!book) return null;
  const isLocked = !book.canRead;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="library-detail-title"
    >
      <div
        className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup detail e-book"
          className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-zinc-100 text-zinc-700 hover:bg-zinc-200 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-[240px_1fr]">
          {/* Left Cover Visual */}
          <div
            className={`flex flex-col justify-between bg-gradient-to-br p-6 text-white min-h-[260px] ${COVER_STYLES[book.category]}`}
          >
            <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-white/80">
              {book.source === 'database' ? 'RBV // STIEPI' : 'KOLEKSI UMUM'}
            </div>
            <div className="py-6">
              <BookOpen className="mb-3 h-7 w-7 text-[#CCFF00]" />
              <div className="font-display text-lg font-extrabold uppercase leading-tight">
                {book.title}
              </div>
              {book.kodeMk && (
                <div className="mt-2 font-mono text-[10px] uppercase text-white/80">
                  Kode MK: {book.kodeMk}
                </div>
              )}
            </div>
            <div className="border-t border-white/25 pt-2 font-mono text-[10px] uppercase text-white/80">
              {book.category}
            </div>
          </div>

          {/* Right Metadata + Action (Kotobee Detail Modal Style) */}
          <div className="p-6 sm:p-7 space-y-5">
            <div className="space-y-2 pr-8">
              <div className="flex flex-wrap items-center gap-2">
                {book.accessLevel === 'PUBLIC' ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-emerald-800">
                    <Globe className="h-3 w-3" /> E-Book Umum (Akses Terbuka)
                  </span>
                ) : isLocked ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#DC171F]">
                    <Lock className="h-3 w-3" /> Khusus Mahasiswa Terdaftar
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-emerald-800">
                    <ShieldCheck className="h-3 w-3" /> Akses Mahasiswa Terbuka
                  </span>
                )}
                {book.inMyKrs && (
                  <span className="rounded-full bg-[#18181B] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#CCFF00]">
                    Mata Kuliah KRS Aktif
                  </span>
                )}
              </div>

              <h1
                id="library-detail-title"
                className="font-display text-xl sm:text-2xl font-extrabold uppercase text-[#18181B]"
              >
                {book.title}
              </h1>

              <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-600">
                <span>
                  Penulis / Pengampu: <strong className="text-[#18181B]">{book.authorName}</strong>
                </span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5" /> {book.viewCount} kali dibaca
                </span>
              </div>
            </div>

            <p className="text-xs sm:text-sm leading-relaxed text-zinc-600">{book.description}</p>

            {/* Primary Actions (Kotobee "Read" vs "Book Access Denied") */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {isLocked ? (
                <>
                  <button
                    type="button"
                    disabled
                    className="inline-flex items-center gap-2 rounded-full bg-zinc-200 px-5 py-2.5 font-mono text-xs font-bold uppercase text-zinc-500 cursor-not-allowed"
                  >
                    <Lock className="h-3.5 w-3.5" /> Akses Terkunci (Khusus Mahasiswa)
                  </button>
                  {book.prodiLabel && (
                    <span className="font-mono text-[11px] font-bold uppercase text-[#DC171F]">
                      Terbatas untuk {book.prodiLabel} / KRS Aktif
                    </span>
                  )}
                  <a
                    href="/login"
                    className="inline-flex items-center gap-2 rounded-full bg-[#DC171F] px-5 py-2.5 font-mono text-xs font-bold uppercase text-white hover:bg-red-700"
                  >
                    Masuk Akun Mahasiswa →
                  </a>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenFlipbook(book)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#009966] px-6 py-2.5 font-mono text-xs font-bold uppercase text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Baca Flipbook
                  </button>
                  {book.accessLevel === 'PUBLIC' && book.href && (
                    <a
                      href={book.href}
                      download={book.downloadName}
                      className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 px-4 py-2.5 font-mono text-xs font-bold uppercase text-zinc-700 hover:bg-zinc-100"
                    >
                      <Download className="h-3.5 w-3.5" /> Unduh PDF
                    </a>
                  )}
                </>
              )}

              <button
                type="button"
                onClick={() => onToggleFavorite(book.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2.5 font-mono text-xs font-bold uppercase cursor-pointer ${
                  isFavorite
                    ? 'border-[#18181B] bg-[#18181B] text-[#CCFF00]'
                    : 'border-zinc-300 text-zinc-700 hover:bg-zinc-100'
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" fill={isFavorite ? 'currentColor' : 'none'} />
                {isFavorite ? 'Tersimpan' : 'Favoritkan'}
              </button>
            </div>

            {(book.tinjauanUrl || book.daftarIsiUrl) && (
              <div className="rounded-2xl border border-[#2563EB]/20 bg-blue-50/60 p-4 space-y-2">
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#2563EB]">
                  Pratinjauan Terbuka Pustaka (RBV / BMP)
                </div>
                <div className="flex flex-wrap gap-2">
                  {book.tinjauanUrl && (
                    <a
                      href={book.tinjauanUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-white border border-blue-200 px-3 py-1.5 text-[11px] font-bold text-[#18181B] hover:border-[#2563EB] hover:text-[#2563EB] transition"
                    >
                      Pratinjauan Tinjauan Mata Kuliah
                    </a>
                  )}
                  {book.daftarIsiUrl && (
                    <a
                      href={book.daftarIsiUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-white border border-blue-200 px-3 py-1.5 text-[11px] font-bold text-[#18181B] hover:border-[#2563EB] hover:text-[#2563EB] transition"
                    >
                      Lihat Daftar Isi BMP
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Metadata Table ala Kotobee */}
            <div className="rounded-2xl border border-zinc-200 bg-[#F7F5F0] p-4 grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="font-mono text-[10px] uppercase text-zinc-500">Kategori / Prodi</div>
                <div className="font-bold text-[#18181B] mt-0.5">
                  {book.prodiLabel || book.category}
                </div>
              </div>
              {book.kodeBahanAjar && (
                <div>
                  <div className="font-mono text-[10px] uppercase text-zinc-500">Kode BMP</div>
                  <div className="font-mono font-bold text-[#18181B] mt-0.5">
                    {book.kodeBahanAjar}{book.edisi ? ` · Edisi ${book.edisi}` : ''}
                  </div>
                </div>
              )}
              {(book.jumlahModul || book.isbn) && (
                <div>
                  <div className="font-mono text-[10px] uppercase text-zinc-500">Modul & ISBN</div>
                  <div className="font-semibold text-[#18181B] mt-0.5">
                    {[
                      book.jumlahModul ? `${book.jumlahModul} Modul` : null,
                      book.isbn ? `ISBN ${book.isbn}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                </div>
              )}
              {book.linkedCourses && book.linkedCourses.length > 0 && (
                <div className="col-span-2">
                  <div className="font-mono text-[10px] uppercase text-zinc-500">Mata Kuliah Terhubung</div>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {book.linkedCourses.map((c) => (
                      <span
                        key={c.id}
                        className="rounded-full bg-white border border-zinc-200 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#18181B]"
                      >
                        {c.kodeMk} — {c.namaMk}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <div className="font-mono text-[10px] uppercase text-zinc-500">Penerbit</div>
                <div className="font-bold text-[#18181B] mt-0.5">{book.publisher}</div>
              </div>
              <div>
                <div className="font-mono text-[10px] uppercase text-zinc-500">Hak Akses</div>
                <div className="font-bold text-[#18181B] mt-0.5">
                  {book.accessLevel === 'PUBLIC'
                    ? 'Publik / Umum (Gratis)'
                    : 'Sivitas & Mahasiswa STIEPI'}
                </div>
              </div>
              <div>
                <div className="font-mono text-[10px] uppercase text-zinc-500">Diperbarui</div>
                <div className="font-bold text-[#18181B] mt-0.5">
                  {book.updatedAt
                    ? new Date(book.updatedAt).toLocaleDateString('id-ID')
                    : 'Kurikulum 2026'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
