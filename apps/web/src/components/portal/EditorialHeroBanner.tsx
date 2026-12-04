import { Camera, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { UserAvatar } from '../common/UserAvatar';

interface EditorialHeroBannerProps {
  name: string;
  avatarUrl?: string | null;
  roleLabel: string;
  identityTag?: string | null;
  verified?: boolean;
  subtitle: string;
  coverSrc?: string;
  onAvatarUpload?: (file: File | undefined) => void;
  avatarUploading?: boolean;
  actions?: ReactNode;
}

export function EditorialHeroBanner({
  name,
  avatarUrl,
  roleLabel,
  identityTag,
  verified = true,
  subtitle,
  coverSrc = '/images/saturdays/hero.jpg',
  onAvatarUpload,
  avatarUploading = false,
  actions,
}: EditorialHeroBannerProps) {
  return (
    <header className="w-full">
      {/* Full-bleed crisp editorial cover */}
      <div className="relative h-44 sm:h-56 w-full overflow-hidden bg-[#18181B]">
        <img
          src={coverSrc}
          alt="Kampus STIE Perbankan Indonesia"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
      </div>

      {/* Balanced Rounded-Square Avatar + Open Editorial Identity Header */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 border-b border-zinc-300/80">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
            <div className="relative w-fit shrink-0">
              <UserAvatar
                name={name}
                avatarUrl={avatarUrl}
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl ring-2 ring-zinc-200 shadow-sm"
                textClassName="text-2xl sm:text-3xl"
              />
              {onAvatarUpload && (
                <label
                  title="Ubah Foto Profil (PNG/JPG)"
                  className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-xl bg-[#1D4ED8] text-white ring-2 ring-white shadow flex items-center justify-center cursor-pointer hover:bg-blue-700 transition-colors"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    disabled={avatarUploading}
                    onChange={(e) => onAvatarUpload(e.target.files?.[0])}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-block bg-[#1D4ED8] text-white font-mono text-[10px] font-bold uppercase tracking-[0.18em] px-2.5 py-0.5 -rotate-1">
                  {roleLabel}
                </span>
                {identityTag && (
                  <span className="inline-block font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#18181B] text-white">
                    {identityTag}
                  </span>
                )}
                {verified && (
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-emerald-700">
                    <ShieldCheck className="w-3.5 h-3.5" /> Terverifikasi
                  </span>
                )}
              </div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl leading-tight tracking-tight text-[#18181B]">
                {name}
              </h1>
              <p className="text-xs sm:text-sm text-zinc-600">{subtitle}</p>
            </div>
          </div>

          {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
        </div>
      </div>
    </header>
  );
}
