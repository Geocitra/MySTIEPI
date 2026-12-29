import { ExternalLink, MapPin } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getAccessToken } from '../../lib/api';
import { PortalModal } from '../ui/PortalModal';

export interface AttendanceProofData {
  namaLengkap: string;
  nim: string;
  latitude?: number | null;
  longitude?: number | null;
  locationAccuracyM?: number | null;
  distanceFromCampusM?: number | null;
  selfieUrl?: string | null;
}

interface AttendanceProofModalProps {
  proof: AttendanceProofData | null;
  onClose: () => void;
}

export function AttendanceProofModal({ proof, onClose }: AttendanceProofModalProps) {
  const [imageObjectUrl, setImageObjectUrl] = useState<string | null>(null);
  const [imgError, setImgError] = useState<string | null>(null);

  useEffect(() => {
    if (!proof?.selfieUrl) {
      setImageObjectUrl(null);
      setImgError(null);
      return;
    }
    let active = true;
    let createdUrl: string | null = null;
    setImgError(null);

    const token = getAccessToken();
    const apiBase = (import.meta.env.VITE_API_URL as string | undefined) || '/api/v1';
    const normalizedPath = proof.selfieUrl.startsWith('/api/v1')
      ? `${apiBase.replace(/\/api\/v1\/?$/, '')}${proof.selfieUrl}`
      : proof.selfieUrl;

    void fetch(normalizedPath, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      credentials: 'include',
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('Foto selfie tidak dapat dimuat');
        return res.blob();
      })
      .then((blob) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setImageObjectUrl(createdUrl);
      })
      .catch((err) => {
        if (active) setImgError(err instanceof Error ? err.message : 'Gagal memuat foto');
      });

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [proof?.selfieUrl]);

  if (!proof) return null;

  const hasCoords = proof.latitude !== null && proof.latitude !== undefined && proof.longitude !== null && proof.longitude !== undefined;

  return (
    <PortalModal
      open={Boolean(proof)}
      onClose={onClose}
      title={`Bukti Presensi — ${proof.namaLengkap}`}
      subtitle={`NIM ${proof.nim}`}
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4 text-xs">
        <div className="p-3.5 rounded-xl bg-[#F7F5F0] border border-zinc-200 space-y-1.5">
          <div className="font-mono text-[10px] font-bold uppercase text-zinc-500 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#DC171F]" /> Koordinat Lokasi
          </div>
          {hasCoords ? (
            <div className="space-y-1">
              <div className="font-mono font-bold text-[#18181B]">
                {proof.latitude}, {proof.longitude}
                {proof.locationAccuracyM !== null && proof.locationAccuracyM !== undefined
                  ? ` (± ${proof.locationAccuracyM} m)`
                  : ''}
              </div>
              {proof.distanceFromCampusM !== null && proof.distanceFromCampusM !== undefined && (
                <div className="text-[11px] text-zinc-600">
                  Jarak dari titik kampus: <strong>{proof.distanceFromCampusM} meter</strong>
                </div>
              )}
              <a
                href={`https://www.google.com/maps?q=${proof.latitude},${proof.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-[#1D4ED8] hover:underline"
              >
                Buka di Google Maps <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          ) : (
            <p className="text-zinc-500">Tidak ada koordinat GPS tercatat.</p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="font-mono text-[10px] font-bold uppercase text-zinc-500">
            Foto Selfie Kehadiran
          </div>
          {proof.selfieUrl ? (
            imgError ? (
              <div className="p-3 rounded-xl bg-red-50 text-red-700">{imgError}</div>
            ) : imageObjectUrl ? (
              <img
                src={imageObjectUrl}
                alt={`Selfie presensi ${proof.namaLengkap}`}
                className="w-full max-h-72 object-cover rounded-xl border border-zinc-200 bg-black"
              />
            ) : (
              <div className="p-6 text-center rounded-xl bg-[#F7F5F0] font-mono text-zinc-500">
                Memuat foto terproteksi...
              </div>
            )
          ) : (
            <p className="text-zinc-500">Tidak ada foto selfie terlampir.</p>
          )}
        </div>
      </div>
    </PortalModal>
  );
}
