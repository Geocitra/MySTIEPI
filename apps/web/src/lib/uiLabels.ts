export * from './lecturerLabels';
export * from './studentLabels';

export function formatRoleLabel(role: string | null | undefined): string {
  switch (role) {
    case 'super_admin':
      return 'Super Admin Rektorat';
    case 'admin_akademik':
      return 'Admin Akademik (BAA)';
    case 'admin_keuangan':
      return 'Admin Keuangan (BAUK)';
    case 'admin_kemahasiswaan':
      return 'Admin Kemahasiswaan & PMB';
    case 'admin_academy':
      return 'Admin Academy & LSP';
    case 'dosen':
      return 'Dosen Pengampu / PA';
    case 'instruktur_asesor':
      return 'Instruktur & Asesor LSP';
    case 'mahasiswa':
      return 'Mahasiswa Aktif';
    case 'peserta_umum':
      return 'Peserta Umum / Calon Mahasiswa';
    default:
      return role || 'Pengguna';
  }
}

export function formatTransactionItemType(itemType: string | null | undefined): string {
  switch (itemType) {
    case 'TUITION':
      return 'Tagihan SPP / UKT';
    case 'KRS_REGISTRATION':
      return 'Registrasi Semester / Tuton';
    case 'CERTIFICATION':
      return 'Pelatihan & Sertifikasi LSP';
    case 'PMB_REGISTRATION':
      return 'Pendaftaran PMB';
    case 'PMB_RE_REGISTRATION':
      return 'Daftar Ulang Mahasiswa Baru';
    default:
      return itemType || 'Tagihan';
  }
}

export function formatTransactionStatus(status: string | null | undefined): string {
  switch (status) {
    case 'pending':
      return 'Menunggu Pembayaran';
    case 'settlement':
      return 'Lunas';
    case 'expire':
      return 'Kedaluwarsa';
    case 'cancel':
      return 'Dibatalkan';
    case 'deny':
      return 'Ditolak';
    default:
      return status || '-';
  }
}

export function formatPmbStatus(status: string | null | undefined): string {
  switch (status) {
    case 'draft':
      return 'Belum Dibayar';
    case 'submitted':
      return 'Menunggu Verifikasi Admin';
    case 'revision_needed':
      return 'Perlu Perbaikan Berkas';
    case 'verified':
      return 'Berkas Terverifikasi';
    case 'passed':
      return 'Lulus Seleksi';
    case 're_registration_pending':
      return 'Menunggu Pembayaran Daftar Ulang';
    case 'converted':
      return 'Sudah Jadi Mahasiswa (NIM Terbit)';
    case 'rejected':
      return 'Tidak Lolos Seleksi';
    default:
      return status || '-';
  }
}

export function formatSkemaLayananLabel(skema: string | null | undefined): string {
  switch (skema) {
    case 'SIPAS_NON_TTM':
      return 'SIPAS Non-TTM (Paket Tutorial Online)';
    case 'SIPAS_TTM':
      return 'SIPAS TTM (Paket Tatap Muka / Tuweb)';
    case 'REGULER_NON_PAKET':
      return 'Reguler Non-Paket (Pilih Mata Kuliah Mandiri)';
    default:
      return skema || '-';
  }
}

export function formatCommissionStatus(status: string | null | undefined): string {
  switch (status) {
    case 'ELIGIBLE':
      return 'Siap Dicairkan';
    case 'PAID':
      return 'Sudah Dicairkan';
    case 'NONE':
      return 'Tidak Ada Komisi';
    default:
      return status || '-';
  }
}

export function formatAssessorStatus(status: string | null | undefined): string {
  switch (status) {
    case 'NOT_SUBMITTED':
      return 'Belum Unggah APL';
    case 'SUBMITTED':
      return 'Menunggu Verifikasi Asesor';
    case 'APPROVED':
      return 'Layak Uji Kompetensi';
    case 'REVISION_NEEDED':
      return 'Perlu Revisi Berkas';
    case 'active':
      return 'Terdaftar Aktif';
    case 'attending':
      return 'Hadir Pelatihan';
    case 'completed':
      return 'Lulus Pelatihan';
    case 'failed':
      return 'Tidak Hadir / Belum Lulus';
    case 'in_progress':
      return 'Sedang Mengerjakan';
    case 'submitted':
      return 'Menunggu Koreksi Asesor';
    case 'graded':
      return 'Sudah Dinilai';
    default:
      return status || '-';
  }
}
