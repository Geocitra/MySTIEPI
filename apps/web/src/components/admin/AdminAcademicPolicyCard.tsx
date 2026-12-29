import { UpdateAcademicPolicySchema } from '@mystiepi/shared';
import { Camera, MapPin, Save, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { adminApi, type AcademicPolicyItem } from '../../lib/adminApi';
import { validateWithSchema } from '../../lib/validation';

interface AdminAcademicPolicyCardProps {
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function AdminAcademicPolicyCard({ onError, onNotice }: AdminAcademicPolicyCardProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [policy, setPolicy] = useState<AcademicPolicyItem | null>(null);

  const [requireSelfie, setRequireSelfie] = useState(false);
  const [requireLocation, setRequireLocation] = useState(false);
  const [enforceGate, setEnforceGate] = useState(false);
  const [campusLat, setCampusLat] = useState('');
  const [campusLng, setCampusLng] = useState('');
  const [campusRadiusM, setCampusRadiusM] = useState('350');
  const [minAttendancePct, setMinAttendancePct] = useState('75');
  const [openBeforeMin, setOpenBeforeMin] = useState('15');
  const [toleranceMin, setToleranceMin] = useState('15');

  const loadPolicy = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getAcademicPolicy();
      const p = res.data;
      setPolicy(p);
      setRequireSelfie(Boolean(p.requireAttendanceSelfie));
      setRequireLocation(Boolean(p.requireAttendanceLocation));
      setEnforceGate(Boolean(p.enforceSessionAttendanceGate));
      setCampusLat(p.campusLatitude !== null && p.campusLatitude !== undefined ? String(p.campusLatitude) : '');
      setCampusLng(p.campusLongitude !== null && p.campusLongitude !== undefined ? String(p.campusLongitude) : '');
      setCampusRadiusM(String(p.campusRadiusM ?? 350));
      setMinAttendancePct(String(p.minAttendancePercent ?? 75));
      setOpenBeforeMin(String(p.attendanceOpenBeforeMin ?? 15));
      setToleranceMin(String(p.attendanceToleranceMin ?? 15));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat kebijakan akademik');
    } finally {
      setLoading(false);
    }
  }, [onError]);

  useEffect(() => {
    void loadPolicy();
  }, [loadPolicy]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const latTrim = campusLat.trim();
    const lngTrim = campusLng.trim();
    if ((latTrim && !lngTrim) || (!latTrim && lngTrim)) {
      onError('Koordinat kampus (Latitude & Longitude) harus diisi keduanya atau dikosongkan keduanya.');
      return;
    }

    const parsed = validateWithSchema(UpdateAcademicPolicySchema, {
      require_attendance_selfie: requireSelfie,
      require_attendance_location: requireLocation,
      enforce_session_attendance_gate: enforceGate,
      campus_latitude: latTrim ? Number(latTrim) : null,
      campus_longitude: lngTrim ? Number(lngTrim) : null,
      campus_radius_m: Number(campusRadiusM),
      min_attendance_percent: Number(minAttendancePct),
      attendance_open_before_min: Number(openBeforeMin),
      attendance_tolerance_min: Number(toleranceMin),
    });
    if ('message' in parsed) {
      onError(parsed.message);
      return;
    }

    setSaving(true);
    onError(null);
    onNotice(null);
    try {
      const res = await adminApi.updateAcademicPolicy(parsed.data);
      setPolicy(res.data);
      onNotice('Kebijakan presensi, GPS geofence & foto selfie berhasil diperbarui.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memperbarui kebijakan akademik');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#DC171F]" />
          <div>
            <h3 className="font-display font-bold text-base uppercase text-[#18181B]">
              Kebijakan Presensi, GPS Geofence & Bukti Selfie
            </h3>
            <p className="text-[11px] text-zinc-500">
              {policy ? policy.nama : 'Kebijakan Akademik Default'} — berlaku untuk presensi mahasiswa pada seluruh kelas aktif.
            </p>
          </div>
        </div>
        <button
          type="submit"
          disabled={loading || saving}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" /> {saving ? 'Menyimpan...' : 'Simpan Kebijakan'}
        </button>
      </div>

      {loading ? (
        <p className="text-xs text-zinc-500 py-2">Memuat kebijakan presensi...</p>
      ) : (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F7F5F0] border border-zinc-200 cursor-pointer">
              <input
                type="checkbox"
                checked={requireLocation}
                onChange={(e) => setRequireLocation(e.target.checked)}
                className="mt-0.5 accent-[#DC171F]"
              />
              <span>
                <span className="inline-flex items-center gap-1 font-bold text-[#18181B]">
                  <MapPin className="w-3.5 h-3.5 text-[#DC171F]" /> Wajib Koordinat GPS
                </span>
                <span className="block text-[11px] text-zinc-500 mt-0.5">
                  Mahasiswa wajib menyertakan koordinat GPS saat presensi (geofence berlaku untuk kelas OFFLINE).
                </span>
              </span>
            </label>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F7F5F0] border border-zinc-200 cursor-pointer">
              <input
                type="checkbox"
                checked={requireSelfie}
                onChange={(e) => setRequireSelfie(e.target.checked)}
                className="mt-0.5 accent-[#DC171F]"
              />
              <span>
                <span className="inline-flex items-center gap-1 font-bold text-[#18181B]">
                  <Camera className="w-3.5 h-3.5 text-[#DC171F]" /> Wajib Foto Selfie
                </span>
                <span className="block text-[11px] text-zinc-500 mt-0.5">
                  Mahasiswa wajib mengambil/mengunggah foto selfie sebagai bukti kehadiran sesi.
                </span>
              </span>
            </label>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F7F5F0] border border-zinc-200 cursor-pointer">
              <input
                type="checkbox"
                checked={enforceGate}
                onChange={(e) => setEnforceGate(e.target.checked)}
                className="mt-0.5 accent-[#DC171F]"
              />
              <span>
                <span className="font-bold text-[#18181B]">Kunci Konten Sebelum Presensi</span>
                <span className="block text-[11px] text-zinc-500 mt-0.5">
                  Buka materi, diskusi, & tugas sesi hanya setelah mahasiswa mencatat presensi sesi berjalan.
                </span>
              </span>
            </label>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
            <label className="space-y-1 text-[11px]">
              <span className="font-mono font-bold uppercase text-zinc-500">Latitude Kampus</span>
              <input
                type="text"
                value={campusLat}
                onChange={(e) => setCampusLat(e.target.value)}
                placeholder="-0.9471"
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </label>
            <label className="space-y-1 text-[11px]">
              <span className="font-mono font-bold uppercase text-zinc-500">Longitude Kampus</span>
              <input
                type="text"
                value={campusLng}
                onChange={(e) => setCampusLng(e.target.value)}
                placeholder="100.4172"
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </label>
            <label className="space-y-1 text-[11px]">
              <span className="font-mono font-bold uppercase text-zinc-500">Radius Geofence (m)</span>
              <input
                type="number"
                min={25}
                max={50000}
                value={campusRadiusM}
                onChange={(e) => setCampusRadiusM(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </label>
            <label className="space-y-1 text-[11px]">
              <span className="font-mono font-bold uppercase text-zinc-500">Min. Hadir (%)</span>
              <input
                type="number"
                min={0}
                max={100}
                value={minAttendancePct}
                onChange={(e) => setMinAttendancePct(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </label>
            <label className="space-y-1 text-[11px]">
              <span className="font-mono font-bold uppercase text-zinc-500">Buka Sebelum (mnt)</span>
              <input
                type="number"
                min={0}
                max={180}
                value={openBeforeMin}
                onChange={(e) => setOpenBeforeMin(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </label>
            <label className="space-y-1 text-[11px]">
              <span className="font-mono font-bold uppercase text-zinc-500">Toleransi (mnt)</span>
              <input
                type="number"
                min={0}
                max={180}
                value={toleranceMin}
                onChange={(e) => setToleranceMin(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7F5F0] border border-zinc-300 text-xs"
              />
            </label>
          </div>
        </div>
      )}
    </form>
  );
}
