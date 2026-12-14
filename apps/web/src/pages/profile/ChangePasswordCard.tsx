import { ChangePasswordSchema } from '@mystiepi/shared';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { portalUserApi } from '../../lib/api';
import { validateWithSchema } from '../../lib/validation';

export function ChangePasswordCard() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (newPassword !== confirmPassword) {
      setError('Konfirmasi password baru tidak sama.');
      return;
    }

    const parsed = validateWithSchema(ChangePasswordSchema, {
      current_password: currentPassword,
      new_password: newPassword,
    });
    if (!parsed.ok) {
      setError(parsed.message);
      return;
    }

    setSaving(true);
    try {
      await portalUserApi.changePassword(parsed.data);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess(
        'Password berhasil diperbarui. Seluruh sesi perangkat lain yang aktif telah dicabut.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui password');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex items-center gap-2.5 border-b border-zinc-100 pb-3">
        <div className="w-8 h-8 rounded-xl bg-red-50 text-[#DC171F] flex items-center justify-center shrink-0">
          <KeyRound className="w-4 h-4" />
        </div>
        <div>
          <h3 className="font-display font-extrabold text-sm uppercase text-[#18181B]">
            Keamanan Akun &amp; Ganti Password
          </h3>
          <p className="text-[11px] text-zinc-500">
            Perbarui password secara berkala; sesi perangkat lain otomatis dicabut saat disimpan.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <div>
          <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
            Password Saat Ini
          </label>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Min. 6 karakter"
            className="w-full rounded-xl border border-zinc-300 bg-[#F7F5F0] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
            Password Baru
          </label>
          <input
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Min. 8 karakter"
            className="w-full rounded-xl border border-zinc-300 bg-[#F7F5F0] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1">
            Konfirmasi Password Baru
          </label>
          <input
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Ulangi password baru"
            className="w-full rounded-xl border border-zinc-300 bg-[#F7F5F0] px-3 py-2 text-xs"
          />
        </div>
        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-full bg-[#18181B] hover:bg-zinc-800 text-white font-mono text-xs font-bold uppercase disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Menyimpan...' : 'Simpan Password Baru'}
          </button>
        </div>
      </form>
    </div>
  );
}
