import type { AccentColor } from '../types/campus';

interface AccentStyle {
  bg: string;
  textOnBg: string;
  badge: string;
  hoverBg: string;
}

export const ACCENT_STYLES: Record<AccentColor, AccentStyle> = {
  lime: {
    bg: 'bg-[#CCFF00]',
    textOnBg: 'text-[#0A0A0A]',
    badge: 'bg-[#CCFF00] text-[#0A0A0A]',
    hoverBg: 'hover:bg-[#CCFF00]',
  },
  orange: {
    bg: 'bg-[#FF4D00]',
    textOnBg: 'text-[#FFFFFF]',
    badge: 'bg-[#FF4D00] text-[#FFFFFF]',
    hoverBg: 'hover:bg-[#FF4D00] hover:text-white',
  },
  cobalt: {
    bg: 'bg-[#DC171F]',
    textOnBg: 'text-[#FFFFFF]',
    badge: 'bg-[#DC171F] text-[#FFFFFF]',
    hoverBg: 'hover:bg-[#DC171F] hover:text-white',
  },
  pink: {
    bg: 'bg-[#FF2E93]',
    textOnBg: 'text-[#FFFFFF]',
    badge: 'bg-[#FF2E93] text-[#FFFFFF]',
    hoverBg: 'hover:bg-[#FF2E93] hover:text-white',
  },
};
