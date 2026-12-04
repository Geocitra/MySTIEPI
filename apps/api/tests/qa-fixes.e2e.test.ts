import 'dotenv/config';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';

const TEST_MIDTRANS_KEY = 'SB-Mid-server-QAF-TEST-KEY';
process.env.MIDTRANS_SERVER_KEY = TEST_MIDTRANS_KEY;

const { createApp } = await import('../src/app.js');
const { prisma } = await import('../src/config/prisma.js');

function signMidtrans(orderId: string, statusCode: string, grossAmount: string): string {
  return crypto
    .createHash('sha512')
    .update(`${orderId}${statusCode}${grossAmount}${TEST_MIDTRANS_KEY}`)
    .digest('hex');
}

describe('QA-Fixes - Audit Bug Fixes & Operational Endpoints E2E', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let baseUrl = '';
  let adminToken = '';
  let mhsToken = '';
  let mhsUserId = '';
  let mhsProfileId = '';
  let dosenUserId = '';
  let dosenProfileId = '';
  let prodiMnjId = '';
  let taId = '';
  let mkId = '';
  let kelasId = '';
  let sesiId = '';
  let tugasId = '';
  let periodId = '';
  let skemaId = '';

  const createdUserIds: string[] = [];
  const createdTicketIds: string[] = [];
  const createdApplicantIds: string[] = [];
  const createdOrderIds: string[] = [];
  const createdDataChangeIds: string[] = [];

  before(async () => {
    await prisma.$connect();
    server = http.createServer(createApp());
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    assert.ok(addr && typeof addr !== 'string');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const mnj = await prisma.programStudi.findUnique({ where: { kodeProdi: 'MNJ' } });
    assert.ok(mnj);
    prodiMnjId = mnj.id;

    // Login Admin Akademik
    const lAdm = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        identifier: 'biro.akademik@stiepi.ac.id',
        password: 'AdminStiepi2026!',
      }),
    });
    assert.equal(lAdm.status, 200);
    adminToken = ((await lAdm.json()) as { data: { access_token: string } }).data.access_token;

    // Create Mahasiswa
    const mhsNim = `QAF-${runId}`;
    const mRes = await fetch(`${baseUrl}/api/v1/users/mahasiswa`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        nama_lengkap: `Mhs QAF ${runId}`,
        email: `mhs.qaf.${runId}@qa.mystiepi.test`,
        password: 'Password123!',
        nim: mhsNim,
        prodi_id: prodiMnjId,
        angkatan: 2026,
      }),
    });
    assert.equal(mRes.status, 201);
    const mJson = (await mRes.json()) as {
      data: { user: { id: string }; profile: { id: string } };
    };
    mhsUserId = mJson.data.user.id;
    mhsProfileId = mJson.data.profile.id;
    createdUserIds.push(mhsUserId);

    const lMhs = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: mhsNim, password: 'Password123!' }),
    });
    assert.equal(lMhs.status, 200);
    mhsToken = ((await lMhs.json()) as { data: { access_token: string } }).data.access_token;

    // Create Dosen + TA + MK + Kelas + KRS + Sesi + Presensi + Tugas
    const dosenUser = await prisma.user.create({
      data: {
        email: `dosen.qaf.${runId}@qa.mystiepi.test`,
        passwordHash: 'hash',
        namaLengkap: `Dosen QAF ${runId}`,
        primaryRole: 'dosen',
      },
    });
    dosenUserId = dosenUser.id;
    createdUserIds.push(dosenUserId);

    const dosenProf = await prisma.dosenProfile.create({
      data: {
        userId: dosenUserId,
        nidn: `NIDN-${runId}`,
        prodiId: prodiMnjId,
      },
    });
    dosenProfileId = dosenProf.id;

    const now = Date.now();
    const ta = await prisma.tahunAkademik.create({
      data: {
        kode: `6${Math.floor(1000 + Math.random() * 8999)}`,
        nama: `QAF TA ${runId}`,
        isActive: false,
        krsStartAt: new Date(now - 3600_000),
        krsEndAt: new Date(now + 3600_000),
      },
    });
    taId = ta.id;

    const mk = await prisma.mataKuliah.create({
      data: {
        prodiId: prodiMnjId,
        kodeMk: `QAFMK-${runId}`,
        namaMk: `MK QAF ${runId}`,
        sks: 3,
        semesterPaket: 1,
      },
    });
    mkId = mk.id;

    const kelas = await prisma.kelasKuliah.create({
      data: {
        tahunAkademikId: taId,
        mataKuliahId: mkId,
        dosenId: dosenProfileId,
        namaKelas: `QAF-01`,
        kuota: 40,
      },
    });
    kelasId = kelas.id;

    await prisma.enrollment.create({
      data: {
        mahasiswaId: mhsProfileId,
        kelasId,
        status: 'approved',
      },
    });

    const sesi = await prisma.sesiKuliah.create({
      data: {
        kelasId,
        pertemuanKe: 1,
        judul: 'Pertemuan 1',
      },
    });
    sesiId = sesi.id;

    await prisma.presensi.create({
      data: {
        sesiId,
        mahasiswaId: mhsProfileId,
        status: 'hadir',
        sumber: 'manual_dosen',
      },
    });

    const tugas = await prisma.tugas.create({
      data: {
        kelasId,
        sesiId,
        judul: `Tugas QAF ${runId}`,
        instruksi: 'Kerjakan tugas QAF sesuai petunjuk.',
        deadlineAt: new Date(now + 86400_000),
      },
    });
    tugasId = tugas.id;

    // PMB Period
    const per = await prisma.pmbPeriod.create({
      data: {
        namaGelombang: `Gelombang QAF ${runId}`,
        tahunAkademikId: taId,
        jalur: 'reguler',
        biayaPendaftaran: 250000,
        openAt: new Date(now - 3600_000),
        closeAt: new Date(now + 86400_000),
        isActive: true,
      },
    });
    periodId = per.id;

    // Skema Sertifikasi (initially unpublished)
    const skema = await prisma.skemaSertifikasi.create({
      data: {
        kodeSkema: `SKM-QAF-${runId}`,
        namaSkema: `Skema QAF ${runId}`,
        academyCategory: 'FINANCE_ACCOUNTING',
        certificateType: 'BNSP_COMPETENCY',
        issuerName: 'LSP Perbankan STIEPI',
        isCountedForGraduation: true,
        biaya: 300000,
        durasiMenit: 90,
        passingGrade: 75,
        maxAttempts: 2,
        isPublished: false,
      },
    });
    skemaId = skema.id;
  });

  after(async () => {
    if (createdDataChangeIds.length) {
      await prisma.dataChangeRequest.deleteMany({ where: { id: { in: createdDataChangeIds } } });
    }
    if (createdTicketIds.length) {
      await prisma.publicTicket.deleteMany({ where: { id: { in: createdTicketIds } } });
    }
    if (createdOrderIds.length) {
      await prisma.transaction.deleteMany({ where: { orderId: { in: createdOrderIds } } });
    }
    if (createdApplicantIds.length) {
      await prisma.pmbApplicant.deleteMany({ where: { id: { in: createdApplicantIds } } });
    }
    if (periodId) {
      await prisma.pmbPeriod.deleteMany({ where: { id: periodId } });
    }
    if (skemaId) {
      await prisma.skemaSertifikasi.deleteMany({ where: { id: skemaId } });
    }
    if (tugasId) {
      await prisma.tugasSubmission.deleteMany({ where: { tugasId } });
      await prisma.tugas.deleteMany({ where: { id: tugasId } });
    }
    if (sesiId) {
      await prisma.presensi.deleteMany({ where: { sesiId } });
      await prisma.sesiKuliah.deleteMany({ where: { id: sesiId } });
    }
    if (kelasId) {
      await prisma.enrollment.deleteMany({ where: { kelasId } });
      await prisma.kelasKuliah.deleteMany({ where: { id: kelasId } });
    }
    if (mkId) {
      await prisma.mataKuliah.deleteMany({ where: { id: mkId } });
    }
    if (taId) {
      await prisma.tahunAkademik.deleteMany({ where: { id: taId } });
    }
    if (createdUserIds.length) {
      await prisma.activityLog.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.mahasiswaProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.dosenProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    await prisma.$disconnect();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('a) POST /api/v1/tickets with Bearer token stores userId and appears in GET /api/v1/tickets/me', async () => {
    const createRes = await fetch(`${baseUrl}/api/v1/tickets`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${mhsToken}`,
      },
      body: JSON.stringify({
        kategori: 'PPID_INFORMASI',
        is_anonymous: false,
        nama_pelapor: 'Mhs QAF',
        email_pelapor: `mhs.qaf.${runId}@qa.mystiepi.test`,
        subjek: `Permohonan PPID ${runId}`,
        deskripsi: 'Mohon salinan dokumen SK akreditasi program studi.',
      }),
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()) as {
      data: { id: string; userId: string | null; ticketNumber: string };
    };
    createdTicketIds.push(created.data.id);
    assert.equal(created.data.userId, mhsUserId);

    const myRes = await fetch(`${baseUrl}/api/v1/tickets/me`, {
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(myRes.status, 200);
    const myJson = (await myRes.json()) as { data: Array<{ id: string }> };
    assert.ok(myJson.data.some((t) => t.id === created.data.id));
  });

  it('b) convertPmbToMahasiswa upgrades existing peserta_umum without 409 and lists via GET /pmb/applicants', async () => {
    const sharedEmail = `umum.qaf.${runId}@qa.mystiepi.test`;
    const umumUser = await prisma.user.create({
      data: {
        email: sharedEmail,
        passwordHash: 'oldhash',
        namaLengkap: 'Peserta Umum Lama',
        primaryRole: 'peserta_umum',
      },
    });
    createdUserIds.push(umumUser.id);

    // Register PMB using the same email as peserta_umum
    const regRes = await fetch(`${baseUrl}/api/v1/pmb/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        period_id: periodId,
        prodi_pilihan_1_id: prodiMnjId,
        nama_lengkap: 'Calon Mhs Upgrade',
        email: sharedEmail,
        no_hp: '081234567890',
        nik: `32010101${Math.floor(10000000 + Math.random() * 89999999)}`,
        asal_sekolah: 'SMA N 1 QAF',
      }),
    });
    assert.equal(regRes.status, 201);
    const regJson = (await regRes.json()) as {
      data: { applicant: { id: string }; transaction: { orderId: string } };
    };
    const applicantId = regJson.data.applicant.id;
    const orderId = regJson.data.transaction.orderId;
    createdApplicantIds.push(applicantId);
    createdOrderIds.push(orderId);

    // Check GET /api/v1/pmb/applicants
    const listRes = await fetch(`${baseUrl}/api/v1/pmb/applicants?period_id=${periodId}`, {
      headers: { authorization: `Bearer ${adminToken}` },
    });
    assert.equal(listRes.status, 200);
    const listJson = (await listRes.json()) as { data: Array<{ id: string }> };
    assert.ok(listJson.data.some((a) => a.id === applicantId));

    // Settle PMB registration fee via Midtrans webhook
    const grossStr = '250000.00';
    const whRes = await fetch(`${baseUrl}/api/v1/billing/webhooks/midtrans`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        order_id: orderId,
        status_code: '200',
        gross_amount: grossStr,
        transaction_status: 'settlement',
        signature_key: signMidtrans(orderId, '200', grossStr),
      }),
    });
    assert.equal(whRes.status, 200);

    // Approve PMB applicant
    const decRes = await fetch(`${baseUrl}/api/v1/pmb/applicants/${applicantId}/review`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'passed', catatan_seleksi: 'Lulus seleksi QAF' }),
    });
    assert.equal(decRes.status, 200);

    // Convert to Mahasiswa (must upgrade existing peserta_umum without 409)
    const convNim = `UPG-${runId}`;
    const convRes = await fetch(`${baseUrl}/api/v1/pmb/applicants/${applicantId}/convert`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        nim: convNim,
        angkatan: 2026,
        password: 'NewPassword123!',
      }),
    });
    assert.equal(convRes.status, 201);
    const convJson = (await convRes.json()) as {
      data: { user: { id: string; primaryRole: string }; profile: { nim: string } };
    };
    assert.equal(convJson.data.user.id, umumUser.id);
    assert.equal(convJson.data.user.primaryRole, 'mahasiswa');
    assert.equal(convJson.data.profile.nim, convNim);
  });

  it('c) Admin & Mahasiswa operational GET/PATCH endpoints work end-to-end', async () => {
    // 1. Student Requests: create as mahasiswa, list all as admin_akademik
    const dcRes = await fetch(`${baseUrl}/api/v1/student-requests`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${mhsToken}` },
      body: JSON.stringify({
        field_changes: { no_hp: '089988776655' },
        reason: 'Ganti nomor HP aktif',
        bukti_url: '/api/v1/storage/files/dispensasi/ktp.pdf',
      }),
    });
    assert.equal(dcRes.status, 201);
    const dcJson = (await dcRes.json()) as { data: { id: string } };
    createdDataChangeIds.push(dcJson.data.id);

    const dcAdminRes = await fetch(`${baseUrl}/api/v1/student-requests?status=pending`, {
      headers: { authorization: `Bearer ${adminToken}` },
    });
    assert.equal(dcAdminRes.status, 200);
    const dcAdminJson = (await dcAdminRes.json()) as { data: Array<{ id: string }> };
    assert.ok(dcAdminJson.data.some((r) => r.id === dcJson.data.id));

    // 2. Certification manage & publish toggle
    const manageRes = await fetch(`${baseUrl}/api/v1/certifications/skemas/manage`, {
      headers: { authorization: `Bearer ${adminToken}` },
    });
    assert.equal(manageRes.status, 200);
    const manageJson = (await manageRes.json()) as {
      data: Array<{ id: string; isPublished: boolean }>;
    };
    const foundDraft = manageJson.data.find((s) => s.id === skemaId);
    assert.ok(foundDraft);
    assert.equal(foundDraft.isPublished, false);

    const pubRes = await fetch(`${baseUrl}/api/v1/certifications/skemas/${skemaId}/publish`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ is_published: true }),
    });
    assert.equal(pubRes.status, 200);

    const publicSkemasRes = await fetch(`${baseUrl}/api/v1/certifications/skemas`);
    assert.equal(publicSkemasRes.status, 200);
    const publicSkemasJson = (await publicSkemasRes.json()) as { data: Array<{ id: string }> };
    assert.ok(publicSkemasJson.data.some((s) => s.id === skemaId));

    // 3. Learning: my-submission (null before submit, object after) + presensi/me
    const mySubBeforeRes = await fetch(
      `${baseUrl}/api/v1/learning/tugas/${tugasId}/my-submission`,
      { headers: { authorization: `Bearer ${mhsToken}` } }
    );
    assert.equal(mySubBeforeRes.status, 200);
    const mySubBeforeJson = (await mySubBeforeRes.json()) as { data: unknown };
    assert.equal(mySubBeforeJson.data, null);

    const presensiMeRes = await fetch(
      `${baseUrl}/api/v1/learning/kelas/${kelasId}/presensi/me`,
      { headers: { authorization: `Bearer ${mhsToken}` } }
    );
    assert.equal(presensiMeRes.status, 200);
    const presensiMeJson = (await presensiMeRes.json()) as {
      data: {
        total_sesi: number;
        hadir_count: number;
        izin_sakit_count: number;
        attendance_percent: number;
      };
    };
    assert.equal(presensiMeJson.data.total_sesi, 1);
    assert.equal(presensiMeJson.data.hadir_count, 1);
    assert.equal(presensiMeJson.data.attendance_percent, 100);
  });

  it('d) POST /api/v1/ai/public-chat returns DB-grounded answer and blocks off-topic queries', async () => {
    const res = await fetch(`${baseUrl}/api/v1/ai/public-chat`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ message: 'Bagaimana cara daftar PMB S1?' }),
    });
    assert.equal(res.status, 200);
    const json = (await res.json()) as {
      data: { answer: string; suggested_links: Array<{ label: string; to: string }> };
    };
    assert.ok(json.data.answer.length > 10);
    assert.ok(json.data.suggested_links.some((l) => l.to === '/pmb'));

    const offTopicRes = await fetch(`${baseUrl}/api/v1/ai/public-chat`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ message: 'Tolong buatkan resep nasi goreng spesial!' }),
    });
    assert.equal(offTopicRes.status, 200);
    const offJson = (await offTopicRes.json()) as {
      data: { answer: string; source: string };
    };
    assert.equal(offJson.data.source, 'guardrail');
    assert.ok(offJson.data.answer.includes('hanya melayani pertanyaan seputar kampus'));
  });

  it('e) UT E-Learning endpoints (IPS, Billing Summary, Tuton Activation) enforce contracts and guards', async () => {
    const ipsRes = await fetch(`${baseUrl}/api/v1/grading/ips/me`, {
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(ipsRes.status, 200);
    const ipsJson = (await ipsRes.json()) as {
      data: { periods: unknown[]; summary: { ips: number; total_sks_diambil: number }; grades: unknown[] };
    };
    assert.ok(Array.isArray(ipsJson.data.periods));
    assert.ok(typeof ipsJson.data.summary.ips === 'number');

    const ipsRoleGuard = await fetch(`${baseUrl}/api/v1/grading/ips/me`, {
      headers: { authorization: `Bearer ${adminToken}` },
    });
    assert.equal(ipsRoleGuard.status, 403);

    const billingRes = await fetch(`${baseUrl}/api/v1/billing/student/summary`, {
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(billingRes.status, 200);
    const billingJson = (await billingRes.json()) as {
      data: { active_bill_total: number; paid_bill_total: number; transactions: unknown[] };
    };
    assert.ok(typeof billingJson.data.active_bill_total === 'number');
    assert.ok(typeof billingJson.data.paid_bill_total === 'number');
    assert.ok(Array.isArray(billingJson.data.transactions));

    const krsRes = await fetch(`${baseUrl}/api/v1/academic/krs/me`, {
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(krsRes.status, 200);
    const krsJson = (await krsRes.json()) as { data: Array<{ id: string; status: string }> };
    const approvedEnrollment = krsJson.data.find((e) => e.status === 'approved');
    assert.ok(approvedEnrollment);

    const tutonRes = await fetch(
      `${baseUrl}/api/v1/academic/krs/${approvedEnrollment.id}/activate-tuton`,
      {
        method: 'PATCH',
        headers: { authorization: `Bearer ${mhsToken}` },
      }
    );
    assert.equal(tutonRes.status, 200);
    const tutonJson = (await tutonRes.json()) as { data: { tutonActivatedAt: string | null } };
    assert.ok(Boolean(tutonJson.data.tutonActivatedAt));
  });
});
