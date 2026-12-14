import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { DrmViolationState } from './useReaderDrmGuard';

interface DrmViolationModalProps {
  violation: DrmViolationState | null;
  onDismiss: () => void;
}

export function DrmViolationModal({ violation, onDismiss }: DrmViolationModalProps) {
  if (!violation) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="drm-violation-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
    >
      <div className="w-full max-w-md rounded-2xl border-2 border-[#DC171F] bg-[#18181B] p-6 text-white shadow-2xl">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#DC171F]/20 text-[#DC171F]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#DC171F]">
              Proteksi Konten DRM STIEPI
            </p>
            <h2
              id="drm-violation-title"
              className="font-display text-lg font-extrabold uppercase text-white"
            >
              {violation.title}
            </h2>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-zinc-300">{violation.message}</p>

        <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-900/90 px-3.5 py-2.5 font-mono text-[11px] text-zinc-400">
          Tutup Developer Tools atau hindari tombol terlarang untuk melanjutkan membaca dokumen.
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
          <Link
            to="/perpustakaan"
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-800 px-4 py-2 font-mono text-[11px] font-bold uppercase text-white hover:bg-zinc-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Perpustakaan
          </Link>
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-full bg-[#CCFF00] px-4 py-2 font-mono text-[11px] font-bold uppercase text-[#18181B] hover:bg-[#b8e600] cursor-pointer"
          >
            Lanjutkan Baca
          </button>
        </div>
      </div>
    </div>
  );
}
