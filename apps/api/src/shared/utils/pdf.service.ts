import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';

function renderPdfToBuffer(build: (doc: PDFKit.PDFDocument) => void): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 48 });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    build(doc);
    doc.end();
  });
}

function formatDateId(date: Date | string | null | undefined): string {
  if (!date) return '-';
  const d = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export interface CertificatePdfInput {
  nomorSertifikat: string;
  namaPeserta: string;
  namaSkema: string;
  kodeSkema: string;
  issuerName: string;
  certificateType: string;
  status: string;
  issuedAt: Date | string;
  expiredAt?: Date | string | null;
  verificationUrl: string;
}

export async function generateCertificatePdfBuffer(input: CertificatePdfInput): Promise<Buffer> {
  const qrBuffer = await QRCode.toBuffer(input.verificationUrl, {
    width: 140,
    margin: 1,
  });

  return renderPdfToBuffer((doc) => {
    const pageWidth = doc.page.width;

    // Header border
    doc.rect(24, 24, pageWidth - 48, doc.page.height - 48).lineWidth(2).stroke('#18181B');
    doc.rect(32, 32, pageWidth - 64, doc.page.height - 64).lineWidth(0.75).stroke('#DC171F');

    doc.moveDown(1.5);
    doc
      .fillColor('#DC171F')
      .font('Helvetica-Bold')
      .fontSize(11)
      .text('STIE PERBANKAN INDONESIA PADANG · PORTAL MYSTIEPI', { align: 'center' });

    doc.moveDown(0.6);
    doc
      .fillColor('#18181B')
      .font('Helvetica-Bold')
      .fontSize(26)
      .text('SERTIFIKAT RESMI', { align: 'center' });

    doc
      .font('Helvetica')
      .fontSize(11)
      .fillColor('#52525B')
      .text(`No. Sertifikat: ${input.nomorSertifikat} • Jenis: ${input.certificateType.toUpperCase()}`, {
        align: 'center',
      });

    doc.moveDown(2);
    doc
      .fillColor('#18181B')
      .font('Helvetica')
      .fontSize(12)
      .text('Diberikan kepada:', { align: 'center' });

    doc.moveDown(0.5);
    doc
      .font('Helvetica-Bold')
      .fontSize(22)
      .fillColor('#18181B')
      .text(input.namaPeserta.toUpperCase(), { align: 'center' });

    doc.moveDown(1.2);
    doc
      .font('Helvetica')
      .fontSize(12)
      .fillColor('#3F3F46')
      .text('Telah dinyatakan memenuhi kompetensi dan kelulusan pada program/skema:', {
        align: 'center',
      });

    doc.moveDown(0.5);
    doc
      .font('Helvetica-Bold')
      .fontSize(16)
      .fillColor('#DC171F')
      .text(`${input.kodeSkema} — ${input.namaSkema}`, { align: 'center' });

    doc.moveDown(2);
    doc
      .font('Helvetica')
      .fontSize(10.5)
      .fillColor('#18181B')
      .text(`Penerbit: ${input.issuerName}`, { align: 'center' })
      .text(
        `Tanggal Terbit: ${formatDateId(input.issuedAt)}   |   Berlaku Hingga: ${
          input.expiredAt ? formatDateId(input.expiredAt) : 'Seumur Hidup'
        }`,
        { align: 'center' }
      )
      .text(`Status Sertifikat: ${input.status.toUpperCase()}`, { align: 'center' });

    // QR Code Verification block
    const qrY = doc.page.height - 205;
    const qrX = (pageWidth - 110) / 2;
    doc.image(qrBuffer, qrX, qrY, { width: 110, height: 110 });
    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor('#52525B')
      .text(`Pindai QR atau kunjungi: ${input.verificationUrl}`, 48, qrY + 116, {
        align: 'center',
        width: pageWidth - 96,
      });
  });
}

export interface KtpuExamRow {
  kodeMk: string;
  namaMk: string;
  namaKelas: string;
  judul: string;
  tipe: string;
  windowStart: Date | string;
  windowEnd: Date | string;
  durasiMenit: number;
  eligibleByAttendance: boolean;
}

export interface KtpuPdfInput {
  nim: string;
  namaLengkap: string;
  prodi: string;
  angkatan: number;
  statusAkademik: string;
  minAttendancePercent: number;
  exams: KtpuExamRow[];
}

export function generateKtpuPdfBuffer(input: KtpuPdfInput): Promise<Buffer> {
  return renderPdfToBuffer((doc) => {
    doc
      .fillColor('#DC171F')
      .font('Helvetica-Bold')
      .fontSize(10)
      .text('STIE PERBANKAN INDONESIA PADANG · MYSTIEPI');
    doc
      .fillColor('#18181B')
      .font('Helvetica-Bold')
      .fontSize(18)
      .text('KARTU TANDA PESERTA UJIAN (KTPU)');
    doc.moveDown(0.5);

    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor('#18181B')
      .text(`NIM             : ${input.nim}`)
      .text(`Nama Lengkap    : ${input.namaLengkap}`)
      .text(`Program Studi   : ${input.prodi}`)
      .text(`Angkatan/Status : ${input.angkatan} / ${input.statusAkademik.toUpperCase()}`)
      .text(`Syarat Hadir    : Minimal ${input.minAttendancePercent}% sesi aktif`);

    doc.moveDown(1);
    doc
      .font('Helvetica-Bold')
      .fontSize(11)
      .text(`Daftar Jadwal Ujian Terdaftar (${input.exams.length})`);
    doc.moveDown(0.4);

    if (input.exams.length === 0) {
      doc.font('Helvetica').fontSize(10).fillColor('#52525B').text('Belum ada jadwal ujian aktif.');
    } else {
      for (const [idx, ex] of input.exams.entries()) {
        const statusText = ex.eligibleByAttendance ? 'MEMENUHI SYARAT' : 'PRESENSI KURANG';
        doc
          .font('Helvetica-Bold')
          .fontSize(10)
          .fillColor('#18181B')
          .text(
            `${idx + 1}. [${ex.kodeMk}] ${ex.namaMk} (Kelas ${ex.namaKelas}) — ${ex.tipe.toUpperCase()}`
          );
        doc
          .font('Helvetica')
          .fontSize(9.5)
          .fillColor('#3F3F46')
          .text(
            `   Judul: ${ex.judul} | Durasi: ${ex.durasiMenit} mnt | Status: ${statusText}`
          )
          .text(
            `   Jendela: ${formatDateId(ex.windowStart)} s/d ${formatDateId(ex.windowEnd)}`
          );
        doc.moveDown(0.4);
      }
    }

    doc.moveDown(1.5);
    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor('#71717A')
      .text(`Dicetak otomatis dari sistem MySTIEPI pada ${formatDateId(new Date())}`);
  });
}

export interface LkamPdfCourseRow {
  kode_mk: string;
  nama_mk: string;
  sks: number;
  tahun_akademik: string;
  skor_total: number;
  nilai_huruf: string;
  bobot_mutu: number;
  is_lulus: boolean;
}

export interface LkamPdfSemester {
  semester: number;
  total_sks: number;
  sks_lulus: number;
  total_mutu: number;
  courses: Array<{
    kode_mk: string;
    nama_mk: string;
    sks: number;
    status_mk: string;
    has_double_star: boolean;
    nilai_huruf: string | null;
    mutu: number;
    ket: 'LL' | 'BL';
  }>;
}

export interface LkamPdfInput {
  nim: string;
  namaLengkap: string;
  prodi: string;
  angkatan: number;
  statusAkademik: string;
  sksAlihKredit?: number;
  ipk: number;
  totalSksLulus: number;
  totalSksDiambil: number;
  totalMutu: number;
  graduationEligible: boolean;
  transkrip: LkamPdfCourseRow[];
  semesters?: LkamPdfSemester[];
  sevenRowSummary?: Array<{ no: number; label: string; value: number | string; note?: string }>;
}

export function generateLkamPdfBuffer(input: LkamPdfInput): Promise<Buffer> {
  return renderPdfToBuffer((doc) => {
    const ensurePageSpace = (minRemaining = 70) => {
      if (doc.y > 760 - minRemaining) {
        doc.addPage();
      }
    };

    doc
      .fillColor('#DC171F')
      .font('Helvetica-Bold')
      .fontSize(10)
      .text('STIE PERBANKAN INDONESIA PADANG · MYSTIEPI');
    doc
      .fillColor('#18181B')
      .font('Helvetica-Bold')
      .fontSize(18)
      .text('LEMBAR KEMAJUAN AKADEMIK MAHASISWA (LKAM)');
    doc.moveDown(0.5);

    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor('#18181B')
      .text(`NIM / Nama        : ${input.nim} — ${input.namaLengkap}`)
      .text(`Program Studi     : ${input.prodi} (Angkatan ${input.angkatan})`)
      .text(`Status Akademik   : ${input.statusAkademik.toUpperCase()}`)
      .text(
        `IPK Kumulatif     : ${input.ipk.toFixed(2)}  |  SKS Lulus: ${input.totalSksLulus} / ${input.totalSksDiambil}  |  Total Mutu: ${input.totalMutu.toFixed(2)}`
      )
      .text(
        `Kesiapan Yudisium : ${input.graduationEligible ? 'SIAP YUDISIUM / WISUDA' : 'DALAM PEMENUHAN SYARAT'}`
      );

    if (input.semesters && input.semesters.length > 0) {
      doc.moveDown(0.8);
      doc.font('Helvetica-Bold').fontSize(11).text('Struktur Kurikulum Semester 1–8');
      for (const sem of input.semesters) {
        ensurePageSpace(80);
        doc.moveDown(0.4);
        doc
          .font('Helvetica-Bold')
          .fontSize(10)
          .fillColor('#DC171F')
          .text(
            `Semester ${sem.semester} (${sem.courses.length} MK • ${sem.total_sks} SKS • Lulus ${sem.sks_lulus} SKS)`
          );
        for (const [idx, c] of sem.courses.entries()) {
          ensurePageSpace(45);
          const star = c.has_double_star ? '** ' : '';
          doc
            .font('Helvetica')
            .fontSize(8.5)
            .fillColor('#18181B')
            .text(
              `${idx + 1}. ${c.kode_mk} ${star}— ${c.nama_mk} (${c.sks} SKS) [${c.status_mk}] | Nilai: ${c.nilai_huruf ?? '-'} | Mutu: ${c.mutu.toFixed(2)} | ${c.ket}`
            );
        }
      }
    }

    doc.moveDown(0.8);
    ensurePageSpace(70);
    doc
      .font('Helvetica-Bold')
      .fontSize(11)
      .fillColor('#18181B')
      .text(`Riwayat Nilai Mata Kuliah Final (${input.transkrip.length} Mata Kuliah)`);
    doc.moveDown(0.4);

    if (input.transkrip.length === 0) {
      doc
        .font('Helvetica')
        .fontSize(10)
        .fillColor('#52525B')
        .text('Belum ada nilai mata kuliah yang difinalisasi.');
    } else {
      for (const [idx, row] of input.transkrip.entries()) {
        ensurePageSpace(55);
        const mutu = (row.sks * row.bobot_mutu).toFixed(2);
        doc
          .font('Helvetica-Bold')
          .fontSize(9.5)
          .fillColor('#18181B')
          .text(`${idx + 1}. ${row.kode_mk} — ${row.nama_mk} (${row.sks} SKS)`);
        doc
          .font('Helvetica')
          .fontSize(9)
          .fillColor('#3F3F46')
          .text(
            `   Masa: ${row.tahun_akademik} | Skor: ${row.skor_total} | Huruf: ${row.nilai_huruf} | Bobot: ${row.bobot_mutu.toFixed(2)} | Mutu: ${mutu} | ${row.is_lulus ? 'LULUS (LL)' : 'BELUM LULUS (BL)'}`
          );
        doc.moveDown(0.25);
      }
    }

    if (input.sevenRowSummary && input.sevenRowSummary.length > 0) {
      ensurePageSpace(110);
      doc.moveDown(0.6);
      doc.font('Helvetica-Bold').fontSize(10.5).fillColor('#18181B').text('Rekapitulasi 7 Rumus LKAM');
      for (const item of input.sevenRowSummary) {
        doc
          .font('Helvetica')
          .fontSize(8.5)
          .fillColor('#3F3F46')
          .text(`${item.no}. ${item.label}: ${item.value}${item.note ? ` (${item.note})` : ''}`);
      }
    }

    doc.moveDown(0.8);
    ensurePageSpace(50);
    doc
      .font('Helvetica')
      .fontSize(8)
      .fillColor('#71717A')
      .text(
        'Legenda: LL = Lulus | BL = Belum Lulus | I = MK Inti | N = Non Inti | PI = Pilihan | ** = MK Kesetaraan Lama'
      )
      .text(`Dokumen transkrip resmi dihasilkan oleh sistem MySTIEPI pada ${formatDateId(new Date())}`);
  });
}
