import { ArrowUpRight, AtSign, Globe, Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CAMPUS_INFO, NAV_ITEMS } from '../../data/campusData';
import type { ModalContextData } from '../../types/campus';
import { BrutalButton } from '../ui/BrutalButton';

const CURRENT_YEAR = new Date().getFullYear();

interface FooterSectionProps {
  onOpenModal: (ctx: ModalContextData) => void;
}

export function FooterSection({ onOpenModal }: FooterSectionProps) {
  return (
    <footer className="bg-[#0A0A0A] text-[#F3F1EC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-12 border-b-2 border-[#F3F1EC]/25">
          <div className="lg:col-span-5 space-y-5">
            <div className="flex items-center gap-3.5">
              <img
                src="/images/real/stiepi-logo.jpg"
                alt="Logo Resmi STIE-PI"
                className="w-16 h-16 object-contain bg-white border-2 border-[#F3F1EC] shrink-0"
              />
              <div>
                <div className="inline-block bg-[#CCFF00] text-[#0A0A0A] font-display font-extrabold text-xl sm:text-2xl px-3 py-1 border-2 border-[#F3F1EC]">
                  {CAMPUS_INFO.shortName} // PADANG
                </div>
                <div className="font-mono text-xs text-[#F3F1EC]/75 mt-1">
                  EST. {CAMPUS_INFO.foundedYear} • {CAMPUS_INFO.officialName}
                </div>
              </div>
            </div>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl uppercase leading-tight">
              SIAP MEMBANGUN KARYA DI KAMPUS?
            </h2>
            <p className="text-sm sm:text-base text-[#F3F1EC]/80 max-w-lg">
              {CAMPUS_INFO.officialName} — {CAMPUS_INFO.foundation}. Berdiri resmi sejak{' '}
              {CAMPUS_INFO.foundedDate} ({CAMPUS_INFO.skNumber}).
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <BrutalButton
                variant="lime"
                size="md"
                onClick={() => onOpenModal({ intent: 'pmb', subjectTitle: 'PMB STIEPI' })}
              >
                DAFTAR PMB
              </BrutalButton>
              <BrutalButton
                variant="orange"
                size="md"
                onClick={() => onOpenModal({ intent: 'lsp', subjectTitle: 'Pelatihan & Sertifikasi LSP' })}
              >
                PELATIHAN &amp; LSP
              </BrutalButton>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-2.5 font-mono text-xs">
            <div className="text-[#CCFF00] font-bold uppercase tracking-widest mb-2">
              HALAMAN
            </div>
            <ul className="space-y-2">
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="hover:text-[#CCFF00] transition-colors">
                    → {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-3 font-mono text-xs">
            <div className="text-[#CCFF00] font-bold uppercase tracking-widest mb-2">
              KAMPUS &amp; KONTAK
            </div>
            <p className="flex items-start gap-2 text-[#F3F1EC]/85 leading-relaxed">
              <MapPin className="w-4 h-4 shrink-0 text-[#FF4D00]" />
              <span>
                {CAMPUS_INFO.address}, {CAMPUS_INFO.city}
              </span>
            </p>
            <p className="flex items-center gap-2 text-[#F3F1EC]/85">
              <Phone className="w-4 h-4 shrink-0 text-[#CCFF00]" />
              <span>{CAMPUS_INFO.phone}</span>
            </p>
            <p className="flex items-center gap-2 text-[#F3F1EC]/85">
              <Mail className="w-4 h-4 shrink-0 text-[#CCFF00]" />
              <a href={`mailto:${CAMPUS_INFO.email}`} className="hover:underline">
                {CAMPUS_INFO.email}
              </a>
            </p>
            <p className="flex items-center gap-2 text-[#F3F1EC]/85">
              <AtSign className="w-4 h-4 shrink-0 text-[#FF2E93]" />
              <a
                href={CAMPUS_INFO.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="hover:underline"
              >
                {CAMPUS_INFO.instagram}
              </a>
            </p>
            <p className="flex items-center gap-2 text-[#F3F1EC]/85">
              <Globe className="w-4 h-4 shrink-0 text-[#DC171F]" />
              <span>FB: {CAMPUS_INFO.facebook}</span>
            </p>
          </div>

          <div className="lg:col-span-3 space-y-2.5 font-mono text-xs">
            <div className="text-[#CCFF00] font-bold uppercase tracking-widest mb-2">
              PORTAL TERPADU &amp; ASLI
            </div>
            <Link
              to="/login"
              className="flex items-center justify-between px-3 py-2 border border-[#CCFF00]/50 hover:bg-[#CCFF00] hover:text-[#0A0A0A] transition-colors"
            >
              <span>Portal LMS &amp; Academy (Login)</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
            <Link
              to="/verify"
              className="flex items-center justify-between px-3 py-2 border border-[#F3F1EC]/30 hover:bg-[#CCFF00] hover:text-[#0A0A0A] transition-colors"
            >
              <span>Verifikasi Sertifikat QR</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
            {[
              { label: 'SIADAK (Mahasiswa & Dosen)', href: CAMPUS_INFO.siadakUrl },
              { label: 'OJS (Jurnal Ilmiah)', href: CAMPUS_INFO.ojsUrl },
              { label: 'Website Resmi stiepi.ac.id', href: CAMPUS_INFO.websiteUrl },
            ].map((link) => (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between p-2.5 border border-[#F3F1EC]/30 hover:border-[#CCFF00] hover:text-[#CCFF00] transition-colors"
              >
                <span>{link.label}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            ))}
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 font-mono text-[11px] text-[#F3F1EC]/60 uppercase">
          <span>
            © {CURRENT_YEAR} {CAMPUS_INFO.officialName} — Padang.
          </span>
          <span>PROJECT-BASED EDITION // STIEPI.AC.ID</span>
        </div>
      </div>
    </footer>
  );
}
