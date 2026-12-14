import type { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  type MahasiswaDocStatus,
  type ReviewMahasiswaDocumentInput,
  type UpdateMahasiswaSelfServiceInput,
  type UpsertMahasiswaDocumentInput,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';

export async function getMyStudentProfileDetail(actorUserId: string) {
  const mhs = await prisma.mahasiswaProfile.findUnique({
    where: { userId: actorUserId },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          namaLengkap: true,
          noHp: true,
          avatarUrl: true,
          primaryRole: true,
          isActive: true,
        },
      },
      prodi: {
        select: {
          id: true,
          kodeProdi: true,
          namaProdi: true,
          jenjang: true,
          fakultas: true,
        },
      },
      dosenPa: {
        select: {
          id: true,
          nidn: true,
          user: { select: { namaLengkap: true } },
        },
      },
      biodata: true,
      documents: {
        orderBy: { jenisDokumen: 'asc' },
      },
    },
  });

  if (!mhs) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
  }

  return mhs;
}

export async function updateMyContactAndSurvey(
  actorUserId: string,
  input: UpdateMahasiswaSelfServiceInput,
  ip?: string
) {
  const mhs = await prisma.mahasiswaProfile.findUnique({
    where: { userId: actorUserId },
    select: { id: true },
  });
  if (!mhs) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
  }

  const biodataData: Prisma.MahasiswaBiodataUncheckedUpdateInput = {
    ...(input.alamat_lengkap !== undefined ? { alamatLengkap: input.alamat_lengkap } : {}),
    ...(input.no_telp_rumah !== undefined ? { noTelpRumah: input.no_telp_rumah } : {}),
    ...(input.no_telp_kantor !== undefined ? { noTelpKantor: input.no_telp_kantor } : {}),
    ...(input.no_hp_2 !== undefined ? { noHp2: input.no_hp_2 } : {}),
    ...(input.no_kontak_kerabat !== undefined ? { noKontakKerabat: input.no_kontak_kerabat } : {}),
    ...(input.email_alternatif !== undefined ? { emailAlternatif: input.email_alternatif } : {}),
    ...(input.akun_fb !== undefined ? { akunFb: input.akun_fb } : {}),
    ...(input.akun_ig !== undefined ? { akunIg: input.akun_ig } : {}),
    ...(input.akun_tw !== undefined ? { akunTw: input.akun_tw } : {}),
    ...(input.status_pekerjaan !== undefined ? { statusPekerjaan: input.status_pekerjaan } : {}),
    ...(input.sumber_informasi !== undefined ? { sumberInformasi: input.sumber_informasi } : {}),
    ...(input.tujuan_masuk !== undefined ? { tujuanMasuk: input.tujuan_masuk } : {}),
    ...(input.rencana_lama_studi !== undefined ? { rencanaLamaStudi: input.rencana_lama_studi } : {}),
    ...(input.nama_bank !== undefined ? { namaBank: input.nama_bank } : {}),
    ...(input.nomor_rekening !== undefined ? { nomorRekening: input.nomor_rekening } : {}),
    ...(input.nama_pemilik_rekening !== undefined ? { namaPemilikRekening: input.nama_pemilik_rekening } : {}),
    ...(input.alamat_bahan_ajar !== undefined ? { alamatBahanAjar: input.alamat_bahan_ajar } : {}),
    ...(input.is_difabel !== undefined ? { isDifabel: input.is_difabel } : {}),
    ...(input.kategori_difabel !== undefined ? { kategoriDifabel: input.kategori_difabel } : {}),
    ...(input.pakai_alat_bantu !== undefined ? { pakaiAlatBantu: input.pakai_alat_bantu } : {}),
    ...(input.is_guru !== undefined ? { isGuru: input.is_guru } : {}),
    ...(input.no_nuptk !== undefined ? { noNuptk: input.no_nuptk } : {}),
    ...(input.tingkat_mengajar !== undefined ? { tingkatMengajar: input.tingkat_mengajar } : {}),
    ...(input.bidang_studi_guru !== undefined ? { bidangStudiGuru: input.bidang_studi_guru } : {}),
    ...(input.tempat_mengajar !== undefined ? { tempatMengajar: input.tempat_mengajar } : {}),
    ...(input.lama_mengajar_tahun !== undefined ? { lamaMengajarTahun: input.lama_mengajar_tahun } : {}),
    ...(input.status_guru !== undefined ? { statusGuru: input.status_guru } : {}),
  };

  await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    if (input.pokjar !== undefined) {
      await tx.mahasiswaProfile.update({
        where: { id: mhs.id },
        data: { pokjar: input.pokjar },
      });
    }

    await tx.mahasiswaBiodata.upsert({
      where: { mahasiswaId: mhs.id },
      update: biodataData,
      create: {
        mahasiswaId: mhs.id,
        ...(biodataData as Omit<Prisma.MahasiswaBiodataUncheckedCreateInput, 'mahasiswaId'>),
      },
    });
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'STUDENT_PROFILE_SELF_UPDATED',
    entityType: 'mahasiswa_biodatas',
    entityId: mhs.id,
    ipAddress: ip,
  });

  return getMyStudentProfileDetail(actorUserId);
}

export async function upsertMyStudentDocument(
  actorUserId: string,
  input: UpsertMahasiswaDocumentInput,
  ip?: string
) {
  const mhs = await prisma.mahasiswaProfile.findUnique({
    where: { userId: actorUserId },
    select: { id: true },
  });
  if (!mhs) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
  }

  const doc = await prisma.mahasiswaDocument.upsert({
    where: {
      mahasiswaId_jenisDokumen: {
        mahasiswaId: mhs.id,
        jenisDokumen: input.jenis_dokumen,
      },
    },
    update: {
      fileUrl: input.file_url,
      status: 'pending',
      catatan: null,
      verifiedById: null,
      verifiedAt: null,
    },
    create: {
      mahasiswaId: mhs.id,
      jenisDokumen: input.jenis_dokumen,
      fileUrl: input.file_url,
      status: 'pending',
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'STUDENT_DOCUMENT_UPLOADED',
    entityType: 'mahasiswa_documents',
    entityId: doc.id,
    metadata: { jenisDokumen: input.jenis_dokumen },
    ipAddress: ip,
  });

  return doc;
}

export async function listMahasiswaDocumentsForAdmin(statusFilter?: MahasiswaDocStatus) {
  return prisma.mahasiswaDocument.findMany({
    where: statusFilter ? { status: statusFilter } : undefined,
    include: {
      mahasiswa: {
        select: {
          id: true,
          nim: true,
          user: { select: { namaLengkap: true, email: true } },
          prodi: { select: { kodeProdi: true, namaProdi: true, jenjang: true } },
        },
      },
      verifiedBy: { select: { id: true, namaLengkap: true } },
    },
    orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
    take: 200,
  });
}

export async function reviewMahasiswaDocument(
  docId: string,
  input: ReviewMahasiswaDocumentInput,
  actorUserId: string,
  ip?: string
) {
  const existing = await prisma.mahasiswaDocument.findUnique({ where: { id: docId } });
  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Berkas mahasiswa tidak ditemukan');
  }

  const updated = await prisma.mahasiswaDocument.update({
    where: { id: docId },
    data: {
      status: input.status,
      catatan: input.catatan ?? null,
      verifiedById: actorUserId,
      verifiedAt: new Date(),
    },
    include: {
      mahasiswa: {
        select: {
          id: true,
          nim: true,
          user: { select: { namaLengkap: true, email: true } },
          prodi: { select: { kodeProdi: true, namaProdi: true, jenjang: true } },
        },
      },
      verifiedBy: { select: { id: true, namaLengkap: true } },
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: `STUDENT_DOCUMENT_${input.status.toUpperCase()}`,
    entityType: 'mahasiswa_documents',
    entityId: updated.id,
    metadata: {
      mahasiswaId: updated.mahasiswaId,
      jenisDokumen: updated.jenisDokumen,
      status: updated.status,
    },
    ipAddress: ip,
  });

  return updated;
}
