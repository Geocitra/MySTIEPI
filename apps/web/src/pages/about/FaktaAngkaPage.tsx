import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CAMPUS_FACTS, CAMPUS_TRUST_BADGES } from '../../data/campusData';

export function FaktaAngkaPage() {
  return (
    <div className="bg-white text-[#18181B]">
      <section className="bg-[#18181B] text-white py-14 sm:py-18">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-3">
            <span className="inline-block font-mono text-[11px] font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-white/10 text-blue-300">
              FAKTA, AKREDITASI &amp; KEUNGGULAN
            </span>
            <h1 className="font-display font-extrabold text-3xl sm:text-5xl uppercase tracking-tight">
              Kredibilitas Akademik &amp; Rekam Jejak STIEPI
            </h1>
          </div>
          <Link
            to="/unduh"
            className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#18181B] px-5 py-2.5 text-xs font-bold uppercase tracking-wider hover:bg-zinc-100 shrink-0"
          >
            Unduh SK Akreditasi &amp; AMI <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-16 space-y-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CAMPUS_FACTS.map((fact) => (
            <div
              key={fact.label}
              className="rounded-2xl bg-[#18181B] text-white p-6 flex flex-col justify-between gap-2"
            >
              <div className="font-display font-extrabold text-3xl sm:text-4xl text-[#60A5FA]">
                {fact.value}
              </div>
              <div>
                <div className="font-mono text-xs font-bold uppercase tracking-wider">
                  {fact.label}
                </div>
                <p className="text-xs text-zinc-400 mt-1">{fact.detail}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {CAMPUS_TRUST_BADGES.map((badge) => (
            <div
              key={badge.title}
              className="rounded-2xl bg-[#F7F5F0] border border-zinc-200 p-6 space-y-2.5"
            >
              <div className="flex items-center gap-2 font-mono text-[11px] font-bold text-[#1D4ED8] uppercase">
                <ShieldCheck className="w-4 h-4" /> {badge.code}
              </div>
              <h2 className="font-display font-bold text-lg">{badge.title}</h2>
              <p className="text-xs text-zinc-600 leading-relaxed">{badge.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
