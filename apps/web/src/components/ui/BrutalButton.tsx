import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { AccentColor } from '../../types/campus';
import { ACCENT_STYLES } from '../../utils/accentStyles';

interface BrutalButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: AccentColor | 'dark' | 'paper';
  size?: 'sm' | 'md' | 'lg';
}

export function BrutalButton({
  children,
  variant = 'lime',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}: BrutalButtonProps) {
  const sizeClasses = {
    sm: 'px-3.5 py-2 text-xs',
    md: 'px-5 py-3 text-sm',
    lg: 'px-7 py-4 text-base',
  }[size];

  const variantClasses =
    variant === 'dark'
      ? 'bg-[#0A0A0A] text-[#F3F1EC] hover:bg-[#DC171F]'
      : variant === 'paper'
        ? 'bg-[#F3F1EC] text-[#0A0A0A] hover:bg-[#CCFF00]'
        : `${ACCENT_STYLES[variant].bg} ${ACCENT_STYLES[variant].textOnBg}`;

  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 border-2 border-[#0A0A0A] font-mono font-bold uppercase tracking-wider brutal-shadow-sm transition-all duration-150 hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none active:translate-x-[4px] active:translate-y-[4px] cursor-pointer ${sizeClasses} ${variantClasses} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
