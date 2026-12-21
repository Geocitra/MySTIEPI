import { CheckCircle2, Info, Save, ShieldAlert } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  formatJenisPengambilan,
  formatKrsStatus,
  formatSkemaLayananLabel,
  formatTransactionStatus,
} from '../../lib/uiLabels';
import { studentApi, type TutonConsentResponse } from '../../lib/studentApi';

export function StudentTutonConsentPage() {
  const { user } = useAuth();
  const [data, setData] = useState<TutonConsentResponse | null>(null);
  const [draftChoices, setDraftChoices] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadConsent = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await studentApi.getTutonConsent();
      setData(res.data);
      const initial: Record<string, boolean> = {};
      for (const item of res.data.items) {
        initial[item.enrollment_id] = item.ikut_tuton;
      }
      setDraftChoices(initial);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data Update Tuton');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadConsent();
  }, [loadConsent]);

  const handleBulkSelect = (value: boolean) => {
    if (!data) return;
    const next: Record<string, boolean> = {};
    for (const item of data.items) {
      next[item.enrollment_id] = value;
    }
    setDraftChoices(next);
  };

  const handleSave = async () => {
    if (!data || data.items.length === 0) return;
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const items = data.items.map((item) => ({
        enrollment_id: item.enrollment_id,
        ikut_tuton: draftChoices[item.enrollment_id] ?? item.ikut_tuton,
      }));
      const res = await studentApi.updateTutonConsent({ items });
      setFeedback(
        `Kesediaan mengikuti Tutorial Online untuk ${res.data.updated_count} mata kuliah berhasil disimpan.`
      );
      await loadConsent();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan kesediaan Tuton');
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="font-mono text-[11px] font-bold uppercase text-[#DC171F]">
            REGISTRASI // UPDATE KESEDIAAN TUTORIAL ONLINE (TUTON)
          </div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl uppercase">
            Update Kesediaan Mengikuti Tuton
          </h1>
          <p className="text-xs sm:text-sm text-zinc-600 mt-1">
            Nyatakan kesediaan mengikuti Tutorial Online (Tuton) untuk mata kuliah yang teregistrasi.
            Kelas dengan status <strong>Tidak Bersedia</strong> tidak akan muncul di Portal
            E-Learning.
          </p>
        </div>

        <Link
          to="/elearning"
          className="px-4 py-2 rounded-full bg-[#18181B] text-white font-mono text-xs font-bold uppercase hover:bg-zinc-800"
        >
          Buka Portal E-Learning →
        </Link>
      </div>

      {/* Ringkasan Identitas & Informasi SKS ala UT */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#F7F5F0] border border-zinc-200 rounded-2xl p-5 grid grid-cols-2 gap-3 text-xs">
          <div>
            <span className="font-mono text-[10px] uppercase text-zinc-500">NIM / Identitas</span>
            <div className="font-mono font-bold text-[#18181B] mt-0.5">
              {user.mahasiswaProfile?.nim ?? user.email}
            </div>
          </div>
          <div>
            <span className="font-mono text-[10px] uppercase text-zinc-500">Nama Mahasiswa</span>
            <div className="font-bold text-[#18181B] mt-0.5">{user.nama_lengkap}</div>
          </div>
          <div>
            <span className="font-mono text-[10px] uppercase text-zinc-500">Skema Layanan</span>
            <div className="font-mono font-bold text-[#18181B] mt-0.5">
              {formatSkemaLayananLabel(data?.skema_layanan)}
            </div>
          </div>
          <div>
            <span className="font-mono text-[10px] uppercase text-zinc-500">Status Registrasi</span>
            <div className="font-mono font-bold text-emerald-700 mt-0.5">Terdaftar Aktif</div>
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-5 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-[#F7F5F0] p-3">
            <div className="font-mono text-[10px] uppercase text-zinc-500">SKS Maksimal</div>
            <div className="font-display font-extrabold text-xl text-[#18181B] mt-1">
              {data?.sks_maksimal ?? 24}
            </div>
          </div>
          <div className="rounded-xl bg-[#F7F5F0] p-3">
            <div className="font-mono text-[10px] uppercase text-zinc-500">Total SKS Diambil</div>
            <div className="font-display font-extrabold text-xl text-[#DC171F] mt-1">
              {data?.total_sks_diambil ?? 0}
            </div>
          </div>
          <div className="rounded-xl bg-[#F7F5F0] p-3">
            <div className="font-mono text-[10px] uppercase text-zinc-500">Sisa SKS</div>
            <div className="font-display font-extrabold text-xl text-emerald-700 mt-1">
              {data?.sisa_sks ?? 24}
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 flex items-start gap-3 text-xs text-blue-900">
        <Info className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
        <p>
          Untuk mata kuliah berstatus KRS <strong>Disetujui</strong> yang Anda tandai{' '}
          <strong>Bersedia</strong>, aktivasi Tuton langsung terbuka di Portal E-Learning. Untuk
          KRS yang masih berstatus <strong>Menunggu Pembayaran / Persetujuan</strong>, selesaikan
          terlebih dahulu pembayaran Billing Registrasi agar status berubah menjadi Disetujui.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}
      {feedback && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
          {feedback}
        </div>
      )}

      {/* Tabel Update Kesediaan Tuton */}
      <div className="bg-white border border-zinc-200 rounded-3xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-3 bg-[#F7F5F0]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleBulkSelect(true)}
              className="px-3.5 py-1.5 rounded-full bg-white border border-zinc-300 font-mono text-[10px] font-bold uppercase text-zinc-800 hover:bg-zinc-100 cursor-pointer"
            >
              Pilih Semua Bersedia
            </button>
            <button
              type="button"
              onClick={() => handleBulkSelect(false)}
              className="px-3.5 py-1.5 rounded-full bg-white border border-zinc-300 font-mono text-[10px] font-bold uppercase text-zinc-600 hover:bg-zinc-100 cursor-pointer"
            >
              Pilih Semua Tidak Bersedia
            </button>
          </div>

          <button
            type="button"
            disabled={saving || loading || !data || data.items.length === 0}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#DC171F] text-white font-mono text-xs font-bold uppercase hover:bg-red-700 disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Menyimpan...' : 'Simpan Kesediaan Tuton'}
          </button>
        </div>

        {loading ? (
          <div className="p-8 text-center font-mono text-xs text-zinc-500">
            Memuat daftar mata kuliah registrasi...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-zinc-50 font-mono uppercase text-[11px] text-zinc-600 border-b border-zinc-200">
                <tr>
                  <th className="p-4">#</th>
                  <th className="p-4">Nomor Billing</th>
                  <th className="p-4">Tanggal Registrasi</th>
                  <th className="p-4">Mata Kuliah</th>
                  <th className="p-4">Status MK</th>
                  <th className="p-4">Status Tuton</th>
                  <th className="p-4 text-right">Kesediaan Mengikuti Tuton</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {!data || data.items.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-zinc-500">
                      Belum ada mata kuliah pada KRS Anda.{' '}
                      <Link to="/dashboard/krs" className="text-[#DC171F] font-bold underline">
                        Ambil Mata Kuliah di KRS
                      </Link>
                    </td>
                  </tr>
                ) : (
                  data.items.map((item, idx) => {
                    const checked = draftChoices[item.enrollment_id] ?? item.ikut_tuton;
                    return (
                      <tr key={item.enrollment_id}>
                        <td className="p-4 font-mono text-zinc-500">{idx + 1}</td>
                        <td className="p-4">
                          {item.nomor_billing ? (
                            <div className="space-y-0.5">
                              <div className="font-mono font-bold text-[#18181B]">
                                {item.nomor_billing}
                              </div>
                              <div className="font-mono text-[10px] uppercase text-zinc-500">
                                {formatTransactionStatus(item.billing_status)}
                              </div>
                            </div>
                          ) : (
                            <span className="font-mono text-[11px] text-zinc-400">
                              Belum Diterbitkan
                            </span>
                          )}
                        </td>
                        <td className="p-4 font-mono text-zinc-600">
                          {new Date(item.tanggal_registrasi).toLocaleDateString('id-ID')}
                        </td>
                        <td className="p-4">
                          <div className="font-mono text-[11px] font-bold text-[#DC171F]">
                            {item.kode_mk} • {item.sks} SKS ({formatJenisPengambilan(item.jenis_pengambilan)})
                          </div>
                          <div className="font-bold text-[#18181B]">{item.nama_mk}</div>
                          <div className="font-mono text-[10px] text-zinc-500">
                            {item.tahun_akademik}
                          </div>
                        </td>
                        <td className="p-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold uppercase ${
                              item.status_mata_kuliah === 'approved'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {formatKrsStatus(item.status_mata_kuliah)}
                          </span>
                        </td>
                        <td className="p-4">
                          {item.ikut_tuton && item.tuton_activated_at ? (
                            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Aktif
                            </span>
                          ) : !item.ikut_tuton ? (
                            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-red-700">
                              <ShieldAlert className="w-3.5 h-3.5" /> Tidak Ikut
                            </span>
                          ) : (
                            <span className="font-mono text-[10px] uppercase text-amber-700">
                              Menunggu Pembayaran / Persetujuan PA
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-right">
                          <div
                            className="inline-flex rounded-full border border-zinc-300 bg-[#F7F5F0] p-0.5"
                            role="group"
                            aria-label={`Kesediaan Tuton ${item.kode_mk}`}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setDraftChoices((prev) => ({
                                  ...prev,
                                  [item.enrollment_id]: true,
                                }))
                              }
                              className={`px-3 py-1 rounded-full font-mono text-[10px] font-bold uppercase cursor-pointer transition-colors ${
                                checked
                                  ? 'bg-emerald-600 text-white'
                                  : 'text-zinc-600 hover:text-zinc-900'
                              }`}
                            >
                              Bersedia
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDraftChoices((prev) => ({
                                  ...prev,
                                  [item.enrollment_id]: false,
                                }))
                              }
                              className={`px-3 py-1 rounded-full font-mono text-[10px] font-bold uppercase cursor-pointer transition-colors ${
                                !checked
                                  ? 'bg-[#DC171F] text-white'
                                  : 'text-zinc-600 hover:text-zinc-900'
                              }`}
                            >
                              Tidak
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
