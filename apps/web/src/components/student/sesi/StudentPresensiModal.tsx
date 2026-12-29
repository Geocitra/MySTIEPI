import { Camera, CheckCircle2, Loader2, MapPin, RefreshCw, Upload } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { studentApi, type SesiKuliahItem } from '../../../lib/studentApi';
import { PortalModal } from '../../ui/PortalModal';

interface StudentPresensiModalProps {
  open: boolean;
  sesi: SesiKuliahItem | null;
  requireSelfie: boolean;
  requireLocation: boolean;
  initialPin: string;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    sesiId: string;
    pin?: string;
    latitude?: number;
    longitude?: number;
    location_accuracy_m?: number;
    selfie_url?: string;
  }) => Promise<void>;
}

async function compressImageFile(file: File): Promise<{ file: File; previewUrl: string }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
    reader.readAsDataURL(file);
  });

  if (typeof Image === 'undefined' || /jsdom/i.test(navigator.userAgent)) {
    return { file, previewUrl: dataUrl };
  }

  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve({ file, previewUrl: dataUrl }), 1500);
    const img = new Image();
    img.onload = () => {
      clearTimeout(timer);
      const maxWidth = 720;
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx || typeof canvas.toBlob !== 'function') {
        resolve({ file, previewUrl: dataUrl });
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve({ file, previewUrl: dataUrl });
            return;
          }
          const compressed = new File([blob], `selfie-${Date.now()}.jpg`, { type: 'image/jpeg' });
          resolve({ file: compressed, previewUrl: canvas.toDataURL('image/jpeg', 0.8) });
        },
        'image/jpeg',
        0.78
      );
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve({ file, previewUrl: dataUrl });
    };
    img.src = dataUrl;
  });
}

export function StudentPresensiModal({
  open,
  sesi,
  requireSelfie,
  requireLocation,
  initialPin,
  submitting,
  onClose,
  onSubmit,
}: StudentPresensiModalProps) {
  const [pin, setPin] = useState(initialPin);
  const [coords, setCoords] = useState<{ lat: number; lng: number; acc?: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [gpsError, setGpsError] = useState<string | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  const requestLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatus('error');
      setGpsError('Browser tidak mendukung GPS / Geolocation.');
      return;
    }
    setGpsStatus('loading');
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          acc: Math.round(pos.coords.accuracy),
        });
        setGpsStatus('ready');
      },
      (err) => {
        setGpsStatus('error');
        setGpsError(err.message || 'Izin lokasi GPS ditolak atau tidak tersedia.');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  }, []);

  useEffect(() => {
    if (!open) {
      stopCamera();
      return;
    }
    setPin(initialPin);
    setPhotoFile(null);
    setPhotoPreview(null);
    setLocalError(null);
    setCameraError(null);
    requestLocation();
    return () => stopCamera();
  }, [open, initialPin, requestLocation, stopCamera]);

  const startCamera = async () => {
    setCameraError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError('Kamera live tidak tersedia; gunakan tombol unggah foto di bawah.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 540 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      setCameraError('Izin kamera ditolak/tidak ditemukan. Silakan unggah foto dari galeri/kamera.');
    }
  };

  useEffect(() => {
    if (cameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraActive]);

  const captureFromVideo = async () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.8)
    );
    if (!blob) return;
    const file = new File([blob], `selfie-${Date.now()}.jpg`, { type: 'image/jpeg' });
    setPhotoFile(file);
    setPhotoPreview(canvas.toDataURL('image/jpeg', 0.8));
    stopCamera();
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLocalError(null);
    const compressed = await compressImageFile(file);
    setPhotoFile(compressed.file);
    setPhotoPreview(compressed.previewUrl);
    stopCamera();
  };

  const handleConfirmSubmit = async () => {
    if (!sesi) return;
    setLocalError(null);
    if (requireLocation && !coords) {
      setLocalError('Koordinat lokasi GPS wajib diambil sebelum mencatat presensi.');
      return;
    }
    if (requireSelfie && !photoFile) {
      setLocalError('Bukti foto selfie wajib diambil/diunggah sebelum mencatat presensi.');
      return;
    }

    let selfieUrl: string | undefined;
    if (photoFile) {
      setUploading(true);
      try {
        const upRes = await studentApi.uploadPresensiSelfie(photoFile);
        selfieUrl = upRes.data.file_url;
      } catch (err) {
        setLocalError(err instanceof Error ? err.message : 'Gagal mengunggah foto selfie');
        setUploading(false);
        return;
      } finally {
        setUploading(false);
      }
    }

    try {
      await onSubmit({
        sesiId: sesi.id,
        ...(pin.trim() ? { pin: pin.trim() } : {}),
        ...(coords
          ? {
              latitude: coords.lat,
              longitude: coords.lng,
              ...(coords.acc !== undefined ? { location_accuracy_m: coords.acc } : {}),
            }
          : {}),
        ...(selfieUrl ? { selfie_url: selfieUrl } : {}),
      });
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Gagal mencatat presensi');
    }
  };

  if (!sesi) return null;
  const busy = uploading || submitting;

  return (
    <PortalModal
      open={open}
      onClose={onClose}
      title={`Catat Presensi — Pertemuan ${sesi.pertemuanKe}`}
      subtitle={sesi.judul}
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4 text-xs">
        {localError && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700">
            {localError}
          </div>
        )}

        {sesi.requires_pin && (
          <div className="space-y-1">
            <label className="font-mono text-[10px] font-bold uppercase text-zinc-600">
              PIN Presensi dari Dosen
            </label>
            <input
              type="text"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Masukkan PIN sesi..."
              className="w-full px-3.5 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 font-mono text-xs"
            />
          </div>
        )}

        {/* Lokasi GPS */}
        <div className="p-3.5 rounded-xl bg-[#F7F5F0] border border-zinc-200 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-zinc-700">
              <MapPin className="w-3.5 h-3.5 text-[#DC171F]" />
              Koordinat Lokasi (GPS) {requireLocation ? '*Wajib' : '(Opsional)'}
            </span>
            <button
              type="button"
              onClick={requestLocation}
              disabled={gpsStatus === 'loading'}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-zinc-300 font-mono text-[10px] font-bold uppercase hover:bg-zinc-100 cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 ${gpsStatus === 'loading' ? 'animate-spin' : ''}`} />
              Perbarui GPS
            </button>
          </div>
          {coords ? (
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-emerald-700">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>
                {coords.lat}, {coords.lng}
                {coords.acc !== undefined ? ` (± ${coords.acc} m)` : ''}
              </span>
            </div>
          ) : (
            <p className="text-[11px] text-zinc-500">
              {gpsStatus === 'loading'
                ? 'Mengambil titik koordinat perangkat...'
                : gpsError ?? 'Belum ada koordinat GPS.'}
            </p>
          )}
        </div>

        {/* Bukti Foto Selfie */}
        <div className="p-3.5 rounded-xl bg-[#F7F5F0] border border-zinc-200 space-y-2.5">
          <div className="font-mono text-[10px] font-bold uppercase text-zinc-700 flex items-center gap-1.5">
            <Camera className="w-3.5 h-3.5 text-[#DC171F]" />
            Bukti Foto Selfie {requireSelfie ? '*Wajib' : '(Opsional)'}
          </div>

          {photoPreview ? (
            <div className="space-y-2">
              <img
                src={photoPreview}
                alt="Preview selfie presensi"
                className="w-full max-h-56 object-cover rounded-xl border border-zinc-300 bg-black"
              />
              <button
                type="button"
                onClick={() => {
                  setPhotoFile(null);
                  setPhotoPreview(null);
                }}
                className="px-3 py-1.5 rounded-full bg-white border border-zinc-300 font-mono text-[10px] font-bold uppercase hover:bg-zinc-100 cursor-pointer"
              >
                Ganti / Foto Ulang
              </button>
            </div>
          ) : cameraActive ? (
            <div className="space-y-2">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full max-h-56 object-cover rounded-xl bg-black"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void captureFromVideo()}
                  className="px-4 py-1.5 rounded-full bg-[#DC171F] text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                >
                  Jepret Foto
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="px-3 py-1.5 rounded-full bg-white border border-zinc-300 font-mono text-[10px] font-bold uppercase cursor-pointer"
                >
                  Tutup Kamera
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void startCamera()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#18181B] text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" /> Buka Kamera Selfie
              </button>
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-zinc-300 font-mono text-[10px] font-bold uppercase hover:bg-zinc-100 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Unggah / Kamera HP</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png"
                  capture="user"
                  className="hidden"
                  onChange={(e) => void handleFileChange(e)}
                />
              </label>
            </div>
          )}
          {cameraError && <p className="text-[11px] text-amber-700">{cameraError}</p>}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="px-4 py-2 rounded-full border border-zinc-300 font-mono text-[11px] font-bold uppercase cursor-pointer disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleConfirmSubmit()}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#DC171F] hover:bg-red-700 text-white font-mono text-[11px] font-bold uppercase cursor-pointer disabled:opacity-50"
          >
            {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{uploading ? 'Mengunggah Foto...' : submitting ? 'Menyimpan...' : 'Kirim Presensi'}</span>
          </button>
        </div>
      </div>
    </PortalModal>
  );
}
