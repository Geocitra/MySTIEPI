export const JENJANG_CODE_MAP = {
  D3: '10',
  S1: '11',
  S2: '12',
} as const;

export const CORE_PRODI_NUM_MAP: Record<string, string> = {
  MNJ: '01',
  AKT: '02',
  PKD: '03',
};

export type AcademicCodePreviewType = 'nim' | 'mk' | 'kelas' | 'ta' | 'prodi' | 'bahan_ajar';

export function buildTaCodeAndName(
  year: number,
  semesterType: '1' | '2' | '3'
): { kode: string; nama: string; breakdown: string } {
  const safeYear = Math.min(2099, Math.max(2000, Math.floor(year)));
  const semLabel =
    semesterType === '1' ? 'Ganjil' : semesterType === '2' ? 'Genap' : 'Pendek';
  const kode = `${safeYear}${semesterType}`;
  const nama = `${semLabel} ${safeYear}/${safeYear + 1}`;
  return {
    kode,
    nama,
    breakdown: `${safeYear} (Tahun Mulai) • ${semesterType} (${semLabel})`,
  };
}

export function suggestProdiAbbr(namaProdi: string): string {
  const cleaned = namaProdi
    .toUpperCase()
    .replace(/\b(D3|S1|S2|DIPLOMA|SARJANA|MAGISTER|DAN|&)\b/g, ' ')
    .replace(/[^A-Z\s]/g, ' ')
    .trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'PRD';
  if (words.length === 1) {
    const w = words[0];
    const consonants = w.replace(/[AIUEO]/g, '');
    return (consonants.length >= 3 ? consonants.slice(0, 3) : w.slice(0, 3)).padEnd(3, 'X');
  }
  if (words.length === 2) {
    return `${words[0].slice(0, 2)}${words[1][0]}`.slice(0, 4);
  }
  return words
    .slice(0, 4)
    .map((w) => w[0])
    .join('');
}

export function formatNimPrefix(
  angkatan: number,
  jenjang: 'D3' | 'S1' | 'S2',
  prodiNumCode: string
): string {
  const yy = String(angkatan).slice(-2).padStart(2, '0');
  const jj = JENJANG_CODE_MAP[jenjang] ?? '11';
  const pp = prodiNumCode.padStart(2, '0').slice(-2);
  return `${yy}${jj}${pp}`;
}

export function explainNimBreakdown(nim: string, prodiKode?: string): string {
  if (!/^\d{9}$/.test(nim)) {
    return 'Format manual (Standar otomatis: [YY][JJ][PP][NNN])';
  }
  const yy = nim.slice(0, 2);
  const jj = nim.slice(2, 4);
  const pp = nim.slice(4, 6);
  const nnn = nim.slice(6, 9);
  const jenjangLabel = jj === '10' ? 'D3' : jj === '12' ? 'S2' : 'S1';
  const prodiLabel = prodiKode ? `${pp} (${prodiKode})` : pp;
  return `${yy} (Angkatan 20${yy}) • ${jj} (${jenjangLabel}) • ${prodiLabel} • ${nnn} (Urut)`;
}
