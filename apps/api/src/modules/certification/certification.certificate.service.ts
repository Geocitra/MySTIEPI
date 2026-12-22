import type { Prisma } from '@prisma/client';
import crypto from 'node:crypto';
import {
  ERROR_CODES,
  hasAnyRole,
  ROLE_GROUPS,
  type ExternalSyncCertificateInput,
  type ListCertificatesManageQuery,
  type RevokeCertificateInput,
} from '@mystiepi/shared';
import { env } from '../../config/env.js';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import { generateCertificatePdfBuffer } from '../../shared/utils/pdf.service.js';
import { getMyLkam } from '../grading/grading.service.js';
import { readStoredObjectBuffer, saveUploadedBuffer } from '../storage/storage.service.js';
import { assertSkemaAssessorAuthorized } from './certification.skema.service.js';

export async function issueCertificateForAttempt(
  attemptId: string,
  actorUserId: string,
  actorRole: string,
  ip?: string
) {
  const attempt = await prisma.examAttempt.findUnique({
    where: { id: attemptId },
    include: {
      user: { select: { namaLengkap: true } },
      exam: {
        include: { skema: true },
      },
      certificate: true,
    },
  });

  if (!attempt || !attempt.exam.skema) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Attempt ujian sertifikasi tidak ditemukan');
  }

  if (
    (actorRole === 'mahasiswa' || actorRole === 'peserta_umum') &&
    attempt.userId !== actorUserId
  ) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda tidak berhak menerbitkan sertifikat milik orang lain');
  }
  if (actorRole === 'instruktur_asesor') {
    await assertSkemaAssessorAuthorized(attempt.exam.skema.id, actorUserId, actorRole);
  }

  if (attempt.certificate) {
    return attempt.certificate;
  }

  if (!attempt.isPassed) {
    throw new AppError(
      409,
      ERROR_CODES.CONFLICT,
      'Peserta belum lulus ujian sertifikasi ini'
    );
  }

  const skema = attempt.exam.skema;
  const now = new Date();
  const expiredAt = skema.masaBerlakuBulan
    ? new Date(new Date(now).setMonth(now.getMonth() + skema.masaBerlakuBulan))
    : null;

  const nomorSertifikat = `STIEPI-${skema.kodeSkema}-${now.getFullYear()}-${crypto
    .randomUUID()
    .slice(0, 8)
    .toUpperCase()}`;
  const verificationToken = crypto.randomUUID();

  const createdOrExisting = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    await tx.$executeRaw`SELECT id FROM exam_attempts WHERE id = ${attempt.id}::uuid FOR UPDATE`;
    const existingCert = await tx.certificate.findUnique({
      where: { examAttemptId: attempt.id },
    });
    if (existingCert) {
      return { cert: existingCert, alreadyExisted: true };
    }

    const created = await tx.certificate.create({
      data: {
        userId: attempt.userId,
        skemaId: skema.id,
        examAttemptId: attempt.id,
        nomorSertifikat,
        verificationToken,
        certificateType: skema.certificateType,
        issuerName: skema.issuerName,
        status: 'active',
        issuedAt: now,
        expiredAt,
        pdfUrl: null,
      },
    });
    return { cert: created, alreadyExisted: false };
  });

  if (createdOrExisting.alreadyExisted) {
    return createdOrExisting.cert;
  }

  const pdfBuffer = await generateCertificatePdfBuffer({
    nomorSertifikat: createdOrExisting.cert.nomorSertifikat,
    namaPeserta: attempt.user.namaLengkap,
    namaSkema: skema.namaSkema,
    kodeSkema: skema.kodeSkema,
    issuerName: skema.issuerName,
    certificateType: skema.certificateType,
    status: 'active',
    issuedAt: now,
    expiredAt,
    verificationUrl: `${env.PUBLIC_WEB_URL.replace(/\/$/, '')}/verify/${createdOrExisting.cert.verificationToken}`,
  });

  const uploaded = await saveUploadedBuffer({
    buffer: pdfBuffer,
    mimeType: 'application/pdf',
    category: 'certificates',
  });

  const cert = await prisma.certificate.update({
    where: { id: createdOrExisting.cert.id },
    data: { pdfUrl: uploaded.file_url },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'CERTIFICATE_ISSUED',
    entityType: 'certificates',
    entityId: cert.id,
    metadata: { nomorSertifikat, pdfUrl: cert.pdfUrl },
    ipAddress: ip,
  });

  return cert;
}

export async function getCertificatePdfForUser(
  certificateId: string,
  actorUserId: string,
  actorRole: string
): Promise<{ filename: string; buffer: Buffer }> {
  const cert = await prisma.certificate.findUnique({
    where: { id: certificateId },
    include: {
      user: { select: { namaLengkap: true } },
      skema: { select: { kodeSkema: true, namaSkema: true } },
    },
  });

  if (!cert) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Sertifikat tidak ditemukan');
  }

  const isAdminPrivileged = hasAnyRole(actorRole, ROLE_GROUPS.LSP_ADMIN);
  let isAssignedAssessor = false;
  if (actorRole === 'instruktur_asesor') {
    const assigned = await prisma.skemaAssessor.findFirst({
      where: { skemaId: cert.skemaId, userId: actorUserId },
      select: { id: true },
    });
    isAssignedAssessor = Boolean(assigned);
  }
  if (!isAdminPrivileged && !isAssignedAssessor && cert.userId !== actorUserId) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda tidak berhak mengunduh sertifikat ini');
  }

  if (cert.pdfUrl) {
    const match = cert.pdfUrl.match(/\/storage\/files\/certificates\/([a-zA-Z0-9._-]+)$/);
    if (match?.[1]) {
      try {
        const stored = await readStoredObjectBuffer('certificates', match[1]);
        return { filename: `${cert.nomorSertifikat}.pdf`, buffer: stored.buffer };
      } catch {
        // Fallback to regenerate if file is missing from storage
      }
    }
  }

  const buffer = await generateCertificatePdfBuffer({
    nomorSertifikat: cert.nomorSertifikat,
    namaPeserta: cert.user.namaLengkap,
    namaSkema: cert.skema.namaSkema,
    kodeSkema: cert.skema.kodeSkema,
    issuerName: cert.issuerName,
    certificateType: cert.certificateType,
    status: cert.status,
    issuedAt: cert.issuedAt,
    expiredAt: cert.expiredAt,
    verificationUrl: `${env.PUBLIC_WEB_URL.replace(/\/$/, '')}/verify/${cert.verificationToken}`,
  });

  return {
    filename: `${cert.nomorSertifikat}.pdf`,
    buffer,
  };
}

export async function verifyCertificatePublic(verificationToken: string) {
  const cert = await prisma.certificate.findUnique({
    where: { verificationToken },
    include: {
      user: { select: { namaLengkap: true } },
      skema: { select: { kodeSkema: true, namaSkema: true, academyCategory: true } },
    },
  });

  if (!cert) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Sertifikat tidak ditemukan');
  }

  const isExpired = cert.expiredAt ? new Date() > cert.expiredAt : false;

  return {
    nomor_sertifikat: cert.nomorSertifikat,
    pemegang: cert.user.namaLengkap,
    skema: cert.skema,
    certificate_type: cert.certificateType,
    issuer_name: cert.issuerName,
    status: cert.status === 'revoked' ? 'revoked' : isExpired ? 'expired' : 'active',
    revoke_reason: cert.status === 'revoked' ? cert.revokeReason : null,
    issued_at: cert.issuedAt,
    expired_at: cert.expiredAt,
  };
}

export async function revokeCertificate(
  certId: string,
  actorUserId: string,
  input: RevokeCertificateInput,
  ip?: string
) {
  const cert = await prisma.certificate.update({
    where: { id: certId },
    data: {
      status: 'revoked',
      revokeReason: input.reason,
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'CERTIFICATE_REVOKED',
    entityType: 'certificates',
    entityId: cert.id,
    metadata: { reason: input.reason },
    ipAddress: ip,
  });

  return cert;
}

export async function getStudentFourAssetsSummary(userId: string) {
  const [lkam, activeCertificates, completedTrainings, partnerTransactions] =
    await Promise.all([
      getMyLkam(userId),
      prisma.certificate.findMany({
        where: {
          userId,
          status: 'active',
        },
        include: {
          skema: {
            select: {
              kodeSkema: true,
              namaSkema: true,
              certificateType: true,
              academyCategory: true,
              isCountedForGraduation: true,
            },
          },
        },
      }),
      prisma.trainingAttendance.findMany({
        where: { userId, status: 'completed' },
        include: {
          skema: { select: { kodeSkema: true, namaSkema: true, academyCategory: true } },
        },
        orderBy: { verifiedAt: 'desc' },
      }),
      prisma.transaction.findMany({
        where: {
          growthPartnerUserId: userId,
          commissionStatus: { in: ['ELIGIBLE', 'PAID'] },
        },
        select: { commissionAmount: true, commissionStatus: true, referralCode: true },
      }),
    ]);

  const graduationCerts = activeCertificates.filter((c) => c.skema.isCountedForGraduation);
  const minRequiredCerts = 2;
  const portfolioCerts = activeCertificates.filter(
    (c) => c.certificateType === 'COURSE_COMPLETION' || c.certificateType === 'INDUSTRY_VENDOR'
  );
  const lspCerts = activeCertificates.filter((c) => c.certificateType === 'BNSP_COMPETENCY');
  const totalCommissionEarned = partnerTransactions.reduce(
    (sum, t) => sum + Number(t.commissionAmount),
    0
  );

  return {
    asset_1_academic_degree: {
      ipk: lkam.summary.ipk,
      total_sks_lulus: lkam.summary.total_sks_lulus,
    },
    asset_2_professional_credentials: {
      earned_count: graduationCerts.length,
      required_minimum: minRequiredCerts,
      is_graduation_requirement_met: graduationCerts.length >= minRequiredCerts,
      certificates: graduationCerts.map((c) => ({
        nomor_sertifikat: c.nomorSertifikat,
        nama_skema: c.skema.namaSkema,
        certificate_type: c.certificateType,
        issued_at: c.issuedAt,
      })),
    },
    asset_3_digital_business_portfolio: {
      completed_trainings_count: completedTrainings.length,
      portfolio_badges_count: portfolioCerts.length,
      is_portfolio_active: completedTrainings.length > 0 || portfolioCerts.length > 0,
      trainings: completedTrainings.map((t) => ({
        kode_skema: t.skema.kodeSkema,
        nama_skema: t.skema.namaSkema,
        academy_category: t.skema.academyCategory,
        verified_at: t.verifiedAt,
      })),
    },
    asset_4_career_networking_readiness: {
      lsp_competence_count: lspCerts.length,
      growth_partner_code: partnerTransactions.find((t) => Boolean(t.referralCode))?.referralCode ?? null,
      referral_conversions_count: partnerTransactions.length,
      total_commission_earned: totalCommissionEarned,
      is_career_ready: lspCerts.length > 0 || partnerTransactions.length > 0,
    },
  };
}

export async function listMyCertificates(userId: string) {
  return prisma.certificate.findMany({
    where: { userId },
    include: {
      skema: { select: { kodeSkema: true, namaSkema: true, academyCategory: true } },
    },
    orderBy: { issuedAt: 'desc' },
  });
}


export async function listCertificatesForAdmin(query: ListCertificatesManageQuery) {
  return prisma.certificate.findMany({
    where: {
      ...(query.skema_id ? { skemaId: query.skema_id } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { nomorSertifikat: { contains: query.search, mode: 'insensitive' } },
              { user: { namaLengkap: { contains: query.search, mode: 'insensitive' } } },
              { user: { email: { contains: query.search, mode: 'insensitive' } } },
              {
                user: {
                  mahasiswaProfile: { nim: { contains: query.search, mode: 'insensitive' } },
                },
              },
            ],
          }
        : {}),
    },
    include: {
      user: {
        select: {
          id: true,
          namaLengkap: true,
          email: true,
          mahasiswaProfile: { select: { nim: true } },
        },
      },
      skema: { select: { id: true, kodeSkema: true, namaSkema: true, programKind: true } },
    },
    orderBy: { issuedAt: 'desc' },
    take: 100,
  });
}


export async function syncExternalCertificate(
  input: ExternalSyncCertificateInput,
  signatureHeader: string | undefined,
  ip?: string
) {
  const secret = process.env.EXTERNAL_SYNC_SECRET || env.EXTERNAL_SYNC_SECRET;
  if (!secret) {
    throw new AppError(
      503,
      ERROR_CODES.INTERNAL_ERROR,
      'EXTERNAL_SYNC_SECRET belum dikonfigurasi pada server'
    );
  }
  if (!signatureHeader) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Header x-external-signature wajib disertakan');
  }

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(`${input.identifier}:${input.kode_skema}:${input.nomor_sertifikat}`)
    .digest('hex');

  const sigBuf = Buffer.from(signatureHeader);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Signature sinkronisasi eksternal tidak valid');
  }

  const mhs = await prisma.mahasiswaProfile.findUnique({
    where: { nim: input.identifier },
    select: { userId: true },
  });
  const user = mhs
    ? await prisma.user.findUnique({ where: { id: mhs.userId }, select: { id: true } })
    : await prisma.user.findUnique({
        where: { email: input.identifier.toLowerCase() },
        select: { id: true },
      });

  if (!user) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'User / Mahasiswa tidak ditemukan');
  }

  const skema = await prisma.skemaSertifikasi.findUnique({
    where: { kodeSkema: input.kode_skema },
    select: { id: true, certificateType: true },
  });
  if (!skema) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Kode skema tidak ditemukan di MySTIEPI');
  }

  const existing = await prisma.certificate.findUnique({
    where: { nomorSertifikat: input.nomor_sertifikat },
  });
  if (existing) {
    return { idempotent: true, certificate: existing };
  }

  const certificate = await prisma.certificate.create({
    data: {
      userId: user.id,
      skemaId: skema.id,
      examAttemptId: null,
      nomorSertifikat: input.nomor_sertifikat,
      certificateType: skema.certificateType,
      issuerName: input.issuer_name,
      issuedAt: input.issued_at ?? new Date(),
      pdfUrl: input.pdf_url ?? null,
      status: 'active',
    },
  });

  await recordActivityLog({
    userId: user.id,
    action: 'EXTERNAL_CERTIFICATE_SYNCED',
    entityType: 'certificates',
    entityId: certificate.id,
    metadata: { nomorSertifikat: certificate.nomorSertifikat, issuer: input.issuer_name },
    ipAddress: ip,
  });

  return { idempotent: false, certificate };
}

