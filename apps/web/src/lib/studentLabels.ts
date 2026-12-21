export function formatJenisPengambilan(jenis: string | null | undefined): string {
  switch (jenis) {
    case 'PAKET':
      return 'Paket Semester (SIPAS)';
    case 'REGULER':
      return 'Reguler Non-Paket';
    case 'ULANG':
      return 'Mengulang Mata Kuliah';
    default:
      return jenis || '-';
  }
}

export function formatSubmissionStatus(status: string | null | undefined): string {
  switch (status) {
    case 'submitted':
      return 'Menunggu Penilaian';
    case 'graded':
      return 'Sudah Dinilai';
    case 'revision_needed':
      return 'Perlu Revisi';
    case 'late':
      return 'Dikumpulkan Terlambat';
    default:
      return status || '-';
  }
}

export function formatBahanAjarType(tipe: string | null | undefined): string {
  switch (tipe) {
    case 'pdf':
      return 'Modul PDF';
    case 'slide':
      return 'Slide Presentasi';
    case 'video':
      return 'Video Pembelajaran';
    case 'link':
      return 'Tautan Referensi';
    default:
      return tipe || '-';
  }
}

export function formatExamType(jenis: string | null | undefined): string {
  switch (jenis) {
    case 'quiz':
      return 'Kuis';
    case 'uts':
      return 'UTS';
    case 'uas':
      return 'UAS';
    case 'pmb_cbt':
      return 'Ujian Seleksi PMB';
    case 'sertifikasi':
      return 'Ujian Sertifikasi';
    default:
      return jenis ? jenis.toUpperCase() : '-';
  }
}

export function formatDispensasiTarget(target: string | null | undefined): string {
  switch (target) {
    case 'sesi':
      return 'Presensi Sesi';
    case 'tugas':
      return 'Tugas Kuliah';
    default:
      return target || '-';
  }
}

export function formatDispensasiJenis(jenis: string | null | undefined): string {
  switch (jenis) {
    case 'sakit':
      return 'Sakit';
    case 'izin':
      return 'Izin Keperluan';
    case 'dinas_kerja':
      return 'Tugas / Dinas Kerja';
    case 'perpanjangan_tugas':
      return 'Perpanjangan Tenggat';
    default:
      return jenis ? jenis.replace(/_/g, ' ') : '-';
  }
}

export function formatAcademyCategory(cat: string | null | undefined): string {
  switch (cat) {
    case 'BUSINESS_MGMT':
      return 'Bisnis & Manajemen';
    case 'CREATIVE_MEDIA':
      return 'Media Kreatif';
    case 'DIGITAL_TECH':
      return 'Teknologi Digital';
    default:
      return cat ? cat.replace(/_/g, ' ') : '-';
  }
}

export function formatTargetAudience(audience: string | null | undefined): string {
  switch (audience) {
    case 'MAHASISWA_ONLY':
      return 'Khusus Mahasiswa';
    case 'UMUM':
      return 'Terbuka untuk Umum';
    case 'ALL':
      return 'Mahasiswa & Umum';
    default:
      return audience || '-';
  }
}
