import { resolvePublicFileUrl } from '../../lib/api';

interface UserAvatarProps {
  name: string;
  avatarUrl?: string | null;
  className?: string;
  textClassName?: string;
}

export function UserAvatar({
  name,
  avatarUrl,
  className = 'w-12 h-12 rounded-2xl',
  textClassName = 'text-base',
}: UserAvatarProps) {
  const resolved = resolvePublicFileUrl(avatarUrl);
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  if (resolved) {
    return (
      <img
        src={resolved}
        alt={name}
        className={`${className} object-cover border border-zinc-200 bg-[#18181B] shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${className} bg-[#18181B] border border-zinc-800 flex items-center justify-center font-display font-extrabold text-white tracking-tight shrink-0 ${textClassName}`}
    >
      {initials || 'MS'}
    </div>
  );
}
