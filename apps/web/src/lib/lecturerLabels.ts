export function formatDeliveryMode(mode: string | null | undefined): string {
  switch (mode) {
    case 'ONLINE_ASYNC':
      return 'Belajar Mandiri (Tuton)';
    case 'ONLINE_SYNC':
      return 'Tatap Muka Maya (Live)';
    case 'OFFLINE_CAMPUS':
      return 'Tatap Muka Kampus';
    default:
      return mode || 'Belajar Mandiri';
  }
}

export function formatGradingMode(mode: string | null | undefined): string {
  switch (mode) {
    case 'UT_TUTON':
      return 'Bobot Tuton (Presensi + Diskusi + Tugas)';
    case 'STANDARD':
      return 'Bobot Reguler Kampus';
    default:
      return mode || 'Bobot Reguler';
  }
}

export function formatSoalType(tipe: string | null | undefined): string {
  switch (tipe) {
    case 'pg':
      return 'Pilihan Ganda';
    case 'esai':
      return 'Esai';
    case 'studi_kasus':
      return 'Studi Kasus';
    default:
      return tipe || '-';
  }
}

export function formatDispensasiStatus(status: string | null | undefined): string {
  switch (status) {
    case 'pending':
      return 'Menunggu Keputusan';
    case 'approved':
      return 'Disetujui';
    case 'rejected':
      return 'Ditolak';
    default:
      return status || '-';
  }
}

export function formatKrsStatus(status: string | null | undefined): string {
  switch (status) {
    case 'draft':
      return 'Menunggu Persetujuan PA';
    case 'approved':
    case 'aktif':
      return 'Disetujui / Aktif';
    case 'dropped':
      return 'Dibatalkan';
    default:
      return status || '-';
  }
}

export function formatLiveStatus(status: string | null | undefined): string {
  switch (status) {
    case 'scheduled':
      return 'Terjadwal';
    case 'live':
      return 'Sedang Berlangsung';
    case 'ended':
      return 'Selesai';
    default:
      return status || '-';
  }
}

export function formatPresensiStatus(status: string | null | undefined): string {
  switch (status) {
    case 'hadir':
      return 'Hadir';
    case 'terlambat':
      return 'Terlambat';
    case 'izin':
      return 'Izin';
    case 'sakit':
      return 'Sakit';
    case 'alpha':
      return 'Alpa';
    default:
      return status || '-';
  }
}

export function formatPresensiSource(source: string | null | undefined): string {
  switch (source) {
    case 'manual':
      return 'Dicatat Dosen';
    case 'pin':
      return 'PIN Presensi';
    case 'qr':
      return 'QR Presensi';
    case 'akses_materi':
      return 'Otomatis Belajar Mandiri';
    case 'live':
      return 'Kelas Tatap Maya';
    default:
      return source || '-';
  }
}

export function formatExamAttemptStatus(status: string | null | undefined): string {
  switch (status) {
    case 'in_progress':
      return 'Sedang Mengerjakan';
    case 'submitted':
      return 'Menunggu Koreksi';
    case 'graded':
      return 'Sudah Dinilai';
    default:
      return status || '-';
  }
}
