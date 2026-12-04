import 'dotenv/config';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import bcrypt from 'bcryptjs';

const { createApp } = await import('../src/app.js');
const { prisma } = await import('../src/config/prisma.js');

describe('Peserta Umum - Profile Update, Enrollments/Me, Billing Amount, & PMB/Me E2E', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let baseUrl = '';
  let pesertaToken = '';
  let academyToken = '';

  let pesertaUserId = '';
  let academyUserId = '';
  let skemaId = '';
  let enrollmentId = '';
  let txId = '';
  let pmbPeriodId = '';
  let pmbApplicantId = '';
  let pmbTxId = '';
  let prodiId = '';
  let pesertaEmail = '';

  before(async () => {
    await prisma.$connect();
    server = http.createServer(createApp());
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    assert.ok(addr && typeof addr !== 'string');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const prodi = await prisma.programStudi.findFirst({ where: { isActive: true } });
    assert.ok(prodi);
    prodiId = prodi.id;

    const passwordHash = await bcrypt.hash('TestPass123!', 10);
    pesertaEmail = `pu.e2e.${runId}@example.com`;
    const [adm, pu] = await Promise.all([
      prisma.user.create({
        data: {
          email: `adm.pu.${runId}@stiepi.ac.id`,
          passwordHash,
          namaLengkap: `Admin PU ${runId}`,
          primaryRole: 'admin_academy',
          isActive: true,
        },
      }),
      prisma.user.create({
        data: {
          email: pesertaEmail,
          passwordHash,
          namaLengkap: `Peserta Umum ${runId}`,
          primaryRole: 'peserta_umum',
          isActive: true,
        },
      }),
    ]);

    academyUserId = adm.id;
    pesertaUserId = pu.id;

    const login = async (email: string) => {
      const r = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: email, password: 'TestPass123!' }),
      });
      assert.equal(r.status, 200);
      return ((await r.json()) as { data: { access_token: string } }).data.access_token;
    };

    [academyToken, pesertaToken] = await Promise.all([login(adm.email), login(pu.email)]);

    const skRes = await fetch(`${baseUrl}/api/v1/certifications/skemas`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${academyToken}` },
      body: JSON.stringify({
        kode_skema: `PU-${runId.toUpperCase()}`,
        nama_skema: `Workshop UMKM ${runId}`,
        academy_category: 'BUSINESS_MGMT',
        certificate_type: 'COURSE_COMPLETION',
        program_kind: 'PELATIHAN',
        delivery_mode: 'ONLINE',
        target_audience: 'ALL',
        issuer_name: 'STIEPI Academy',
        biaya: 50000,
        durasi_menit: 60,
        is_published: true,
      }),
    });
    assert.equal(skRes.status, 201);
    skemaId = ((await skRes.json()) as { data: { id: string } }).data.id;

    const ta = await prisma.tahunAkademik.findFirst();
    assert.ok(ta);

    const period = await prisma.pmbPeriod.create({
      data: {
        namaGelombang: `Gelombang PU ${runId}`,
        jalur: 'reguler',
        tahunAkademikId: ta.id,
        biayaPendaftaran: 200000,
        openAt: new Date(Date.now() - 86400000),
        closeAt: new Date(Date.now() + 86400000),
        isActive: true,
      },
    });
    pmbPeriodId = period.id;
  });

  after(async () => {
    if (pmbApplicantId) await prisma.pmbApplicant.deleteMany({ where: { id: pmbApplicantId } });
    if (pmbTxId) await prisma.transaction.deleteMany({ where: { id: pmbTxId } });
    if (pmbPeriodId) await prisma.pmbPeriod.deleteMany({ where: { id: pmbPeriodId } });
    if (enrollmentId) await prisma.sertifikasiEnrollment.deleteMany({ where: { id: enrollmentId } });
    if (txId) await prisma.transaction.deleteMany({ where: { id: txId } });
    if (skemaId) await prisma.skemaSertifikasi.deleteMany({ where: { id: skemaId } });
    const uids = [academyUserId, pesertaUserId].filter(Boolean);
    if (uids.length > 0) {
      await prisma.publicParticipantProfile.deleteMany({ where: { userId: { in: uids } } });
      await prisma.activityLog.deleteMany({ where: { userId: { in: uids } } });
      await prisma.refreshToken.deleteMany({ where: { userId: { in: uids } } });
      await prisma.user.deleteMany({ where: { id: { in: uids } } });
    }
    await prisma.$disconnect();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('updates peserta_umum profile via PATCH /auth/me', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/me`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${pesertaToken}` },
      body: JSON.stringify({
        nama_lengkap: `Peserta Updated ${runId}`,
        no_hp: '081234567890',
        instansi: 'UMKM Maju Bersama',
        jabatan: 'Pemilik Usaha',
      }),
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      data: {
        nama_lengkap: string;
        public_profile: { instansi: string; jabatan: string } | null;
      };
    };
    assert.equal(body.data.nama_lengkap, `Peserta Updated ${runId}`);
    assert.equal(body.data.public_profile?.instansi, 'UMKM Maju Bersama');
    assert.equal(body.data.public_profile?.jabatan, 'Pemilik Usaha');
  });

  it('returns enrollments/me, transactions/me with amount, and pmb/applicants/me', async () => {
    const ck = await fetch(`${baseUrl}/api/v1/billing/checkout/certification`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${pesertaToken}` },
      body: JSON.stringify({ skema_id: skemaId }),
    });
    assert.equal(ck.status, 201);
    const ckBody = (await ck.json()) as {
      data: { transaction: { id: string; amount: string }; enrollment: { id: string } };
    };
    txId = ckBody.data.transaction.id;
    enrollmentId = ckBody.data.enrollment.id;
    assert.equal(Number(ckBody.data.transaction.amount), 50000);

    const enrRes = await fetch(`${baseUrl}/api/v1/certifications/enrollments/me`, {
      headers: { authorization: `Bearer ${pesertaToken}` },
    });
    assert.equal(enrRes.status, 200);
    const enrBody = (await enrRes.json()) as { data: Array<{ id: string }> };
    assert.ok(enrBody.data.some((e) => e.id === enrollmentId));

    const txRes = await fetch(`${baseUrl}/api/v1/billing/transactions/me`, {
      headers: { authorization: `Bearer ${pesertaToken}` },
    });
    assert.equal(txRes.status, 200);
    const txBody = (await txRes.json()) as { data: Array<{ id: string; amount: string }> };
    const foundTx = txBody.data.find((t) => t.id === txId);
    assert.ok(foundTx);
    assert.equal(Number(foundTx.amount), 50000);

    const pmbReg = await fetch(`${baseUrl}/api/v1/pmb/register`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${pesertaToken}`,
      },
      body: JSON.stringify({
        period_id: pmbPeriodId,
        prodi_pilihan_1_id: prodiId,
        nama_lengkap: `Calon Mhs ${runId}`,
        email: pesertaEmail,
        no_hp: '081234567890',
        nik: `32010101${Math.floor(10000000 + Math.random() * 89999999)}`.slice(0, 16),
        asal_sekolah: 'SMAN 1 Padang',
      }),
    });
    assert.equal(pmbReg.status, 201);
    const pmbRegBody = (await pmbReg.json()) as {
      data: { applicant: { id: string; noPendaftaran: string }; transaction: { id: string } };
    };
    pmbApplicantId = pmbRegBody.data.applicant.id;
    pmbTxId = pmbRegBody.data.transaction.id;

    const pmbMeRes = await fetch(`${baseUrl}/api/v1/pmb/applicants/me`, {
      headers: { authorization: `Bearer ${pesertaToken}` },
    });
    assert.equal(pmbMeRes.status, 200);
    const pmbMeBody = (await pmbMeRes.json()) as { data: Array<{ id: string }> };
    assert.ok(pmbMeBody.data.some((a) => a.id === pmbApplicantId));
  });
});
