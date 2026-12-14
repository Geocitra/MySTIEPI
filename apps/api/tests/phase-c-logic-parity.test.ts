import 'dotenv/config';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import { UpsertNilaiAkhirSchema } from '@mystiepi/shared';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { expireOverdueTransactions } from '../src/modules/billing/billing.ops.service.js';
import { calculateUtTutonBreakdown } from '../src/modules/grading/grading.shared.js';

describe('PHASE-C - Business Logic Parity, Grading, Worker, Four Assets & Admin CRUD', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let baseUrl = '';

  let adminToken = '';
  let academyToken = '';
  let mhsToken = '';
  let mhsUserId = '';
  let mhsProfileId = '';
  let prodiId = '';
  let taId = '';
  let createdTaForSuite = false;

  const createdProdiIds: string[] = [];
  const createdMkIds: string[] = [];
  const createdTaIds: string[] = [];
  const createdDocIds: string[] = [];
  const createdPostIds: string[] = [];
  const createdPeriodIds: string[] = [];
  const createdApplicantIds: string[] = [];
  const createdTxIds: string[] = [];

  before(async () => {
    await prisma.$connect();
    server = http.createServer(createApp());
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    assert.ok(addr && typeof addr !== 'string');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const login = async (identifier: string, password: string) => {
      const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      assert.equal(res.status, 200, `Login ${identifier} gagal`);
      return ((await res.json()) as { data: { access_token: string } }).data.access_token;
    };

    const [admTok, acadTok, mhsTok, mhsUser, foundTa] = await Promise.all([
      login('admin.akademik@stiepi.ac.id', 'password123'),
      login('academy@stiepi.ac.id', 'AdminStiepi2026!'),
      login('mhs1@stiepi.ac.id', 'password123'),
      prisma.user.findUnique({
        where: { email: 'mhs1@stiepi.ac.id' },
        select: { id: true, mahasiswaProfile: { select: { id: true, prodiId: true } } },
      }),
      prisma.tahunAkademik.findFirst({ where: { isActive: true }, select: { id: true } }),
    ]);

    adminToken = admTok;
    academyToken = acadTok;
    mhsToken = mhsTok;
    assert.ok(mhsUser?.mahasiswaProfile);
    mhsUserId = mhsUser.id;
    mhsProfileId = mhsUser.mahasiswaProfile.id;
    prodiId = mhsUser.mahasiswaProfile.prodiId;
    if (foundTa) {
      taId = foundTa.id;
    } else {
      const createdTa = await prisma.tahunAkademik.create({
        data: {
          kode: `PC${runId.slice(0, 6).toUpperCase()}`,
          nama: `TA Phase C ${runId}`,
          isActive: true,
          krsStartAt: new Date(Date.now() - 86400000),
          krsEndAt: new Date(Date.now() + 86400000 * 30),
        },
        select: { id: true },
      });
      taId = createdTa.id;
      createdTaForSuite = true;
    }
  });

  after(async () => {
    for (const id of createdApplicantIds) {
      await prisma.pmbApplicant.deleteMany({ where: { id } }).catch(() => null);
    }
    for (const id of createdTxIds) {
      await prisma.transaction.deleteMany({ where: { id } }).catch(() => null);
    }
    for (const id of createdPeriodIds) {
      await prisma.pmbPeriod.deleteMany({ where: { id } }).catch(() => null);
    }
    for (const id of createdDocIds) {
      await prisma.publicDocument.deleteMany({ where: { id } }).catch(() => null);
    }
    for (const id of createdPostIds) {
      await prisma.cmsPost.deleteMany({ where: { id } }).catch(() => null);
    }
    for (const id of createdMkIds) {
      await prisma.mataKuliah.deleteMany({ where: { id } }).catch(() => null);
    }
    for (const id of createdTaIds) {
      await prisma.tahunAkademik.deleteMany({ where: { id } }).catch(() => null);
    }
    if (createdTaForSuite && taId) {
      await prisma.tahunAkademik.deleteMany({ where: { id: taId } }).catch(() => null);
    }
    for (const id of createdProdiIds) {
      await prisma.programStudi.deleteMany({ where: { id } }).catch(() => null);
    }
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('BL-01 & BL-06: expireOverdueTransactions memulihkan re_registration_pending -> passed dan public PMB sandbox-settle berfungsi', async () => {
    const period = await prisma.pmbPeriod.create({
      data: {
        namaGelombang: `Gelombang PC ${runId}`,
        tahunAkademikId: taId,
        jalur: 'reguler',
        biayaPendaftaran: 150000,
        biayaDaftarUlang: 500000,
        openAt: new Date(Date.now() - 86400000),
        closeAt: new Date(Date.now() + 86400000 * 10),
        isActive: true,
      },
    });
    createdPeriodIds.push(period.id);

    const overdueTx = await prisma.transaction.create({
      data: {
        orderId: `PMB-REG-EXP-${runId}`,
        userId: null,
        itemType: 'TUITION',
        itemId: period.id,
        amount: 500000,
        status: 'pending',
        dueDate: new Date(Date.now() - 60000),
      },
    });
    createdTxIds.push(overdueTx.id);

    const applicant = await prisma.pmbApplicant.create({
      data: {
        period: { connect: { id: period.id } },
        prodiPilihan1: { connect: { id: prodiId } },
        noPendaftaran: `PMB-PC-${runId}`,
        namaLengkap: `Calon PC ${runId}`,
        nik: `1371${Date.now().toString().slice(-12)}`,
        email: `pmb.pc.${runId}@qa.test`,
        noHp: '081234560111',
        asalSekolah: 'SMAN 1 Padang',
        status: 're_registration_pending',
        reRegistrationTx: { connect: { id: overdueTx.id } },
      },
    });
    createdApplicantIds.push(applicant.id);

    const expiredCount = await expireOverdueTransactions();
    assert.ok(expiredCount >= 1);

    const refreshed = await prisma.pmbApplicant.findUnique({ where: { id: applicant.id } });
    assert.equal(refreshed?.status, 'passed');
    assert.equal(refreshed?.reRegistrationTxId, null);

    // Public anonymous PMB registration sandbox settle
    const regTx = await prisma.transaction.create({
      data: {
        orderId: `PMB-ANON-${runId}`,
        userId: null,
        itemType: 'TUITION',
        itemId: period.id,
        amount: 150000,
        status: 'pending',
      },
    });
    createdTxIds.push(regTx.id);

    const anonApplicant = await prisma.pmbApplicant.create({
      data: {
        period: { connect: { id: period.id } },
        prodiPilihan1: { connect: { id: prodiId } },
        noPendaftaran: `PMB-ANON-${runId}`,
        namaLengkap: `Anon PC ${runId}`,
        nik: `1372${Date.now().toString().slice(-12)}`,
        email: `anon.pc.${runId}@qa.test`,
        noHp: '081234560222',
        asalSekolah: 'SMAN 2 Padang',
        status: 'pending_payment',
        transaction: { connect: { id: regTx.id } },
      },
    });
    createdApplicantIds.push(anonApplicant.id);

    const settleRes = await fetch(
      `${baseUrl}/api/v1/billing/public/pmb/${regTx.orderId}/sandbox-settle`,
      { method: 'POST' }
    );
    assert.equal(settleRes.status, 200);

    const updatedAnon = await prisma.pmbApplicant.findUnique({ where: { id: anonApplicant.id } });
    assert.equal(updatedAnon?.status, 'verified');
  });

  it('BL-07: calculateUtTutonBreakdown membaca bobotDiskusi kustom & UpsertNilaiAkhirSchema membolehkan tanpa skor_uts', () => {
    const parsed = UpsertNilaiAkhirSchema.safeParse({
      skor_presensi: 90,
      skor_diskusi: 85,
      skor_tugas: 80,
      skor_uas: 70,
    });
    assert.equal(parsed.success, true);

    const custom = calculateUtTutonBreakdown({
      presensi: 100,
      diskusi: 80,
      tugas: 60,
      uas: 80,
      bobotPresensi: 10,
      bobotDiskusi: 40,
      bobotTugas: 50,
      tutonContributionPercent: 30,
      minUasForTuton: 30,
    });
    // 100*0.1 + 80*0.4 + 60*0.5 = 10 + 32 + 30 = 72
    assert.equal(custom.skorTuton, 72);
    assert.equal(custom.uasThresholdMet, true);
  });

  it('Four Future Assets API mengembalikan seluruh 4 aset untuk mahasiswa', async () => {
    const res = await fetch(`${baseUrl}/api/v1/certifications/four-assets/me`, {
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      data: {
        asset_1_academic_degree: { ipk: number; total_sks_lulus: number };
        asset_2_professional_credentials: { earned_count: number };
        asset_3_digital_business_portfolio: { completed_trainings_count: number; is_portfolio_active: boolean };
        asset_4_career_networking_readiness: { lsp_competence_count: number; is_career_ready: boolean };
      };
    };
    assert.equal(typeof body.data.asset_1_academic_degree.ipk, 'number');
    assert.equal(typeof body.data.asset_2_professional_credentials.earned_count, 'number');
    assert.equal(typeof body.data.asset_3_digital_business_portfolio.completed_trainings_count, 'number');
    assert.equal(typeof body.data.asset_4_career_networking_readiness.lsp_competence_count, 'number');
  });

  it('Admin CRUD: AcademicPolicy, ActivityLog, Mahasiswa Academic, MataKuliah, TahunAkademik, PublicDocument & CmsPost', async () => {
    // 1. AcademicPolicy GET & PATCH
    const polGet = await fetch(`${baseUrl}/api/v1/academic/policy`, {
      headers: { authorization: `Bearer ${adminToken}` },
    });
    assert.equal(polGet.status, 200);
    const origPol = ((await polGet.json()) as { data: { examGracePeriodSec: number } }).data;

    const polPatch = await fetch(`${baseUrl}/api/v1/academic/policy`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ exam_grace_period_sec: 75 }),
    });
    assert.equal(polPatch.status, 200);
    assert.equal(((await polPatch.json()) as { data: { examGracePeriodSec: number } }).data.examGracePeriodSec, 75);

    // Restore policy
    await fetch(`${baseUrl}/api/v1/academic/policy`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ exam_grace_period_sec: origPol.examGracePeriodSec }),
    });

    // 2. ActivityLog GET
    const logsRes = await fetch(`${baseUrl}/api/v1/users/activity-logs?limit=5`, {
      headers: { authorization: `Bearer ${academyToken}` },
    });
    assert.equal(logsRes.status, 200);
    const logsJson = (await logsRes.json()) as { data: unknown[]; meta: { total: number } };
    assert.ok(Array.isArray(logsJson.data));
    assert.ok(logsJson.meta.total >= 1);

    // 3. Mahasiswa Academic PATCH (save & restore)
    const mhsPatch = await fetch(`${baseUrl}/api/v1/users/mahasiswa/${mhsProfileId}/academic`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ sks_maksimal: 22 }),
    });
    assert.equal(mhsPatch.status, 200);
    assert.equal(((await mhsPatch.json()) as { data: { sksMaksimal: number } }).data.sksMaksimal, 22);
    await fetch(`${baseUrl}/api/v1/users/mahasiswa/${mhsProfileId}/academic`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ sks_maksimal: 24 }),
    });

    // 4. MataKuliah PATCH & DELETE
    const mkCreate = await fetch(`${baseUrl}/api/v1/academic/mata-kuliah`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        prodi_id: prodiId,
        kode_mk: `MKPC${runId.slice(0, 4).toUpperCase()}`,
        nama_mk: `MK Phase C ${runId}`,
        sks: 2,
        semester_paket: 4,
      }),
    });
    assert.equal(mkCreate.status, 201);
    const mkId = ((await mkCreate.json()) as { data: { id: string } }).data.id;
    createdMkIds.push(mkId);

    const mkPatch = await fetch(`${baseUrl}/api/v1/academic/mata-kuliah/${mkId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ sks: 3 }),
    });
    assert.equal(mkPatch.status, 200);

    const mkDel = await fetch(`${baseUrl}/api/v1/academic/mata-kuliah/${mkId}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${adminToken}` },
    });
    assert.equal(mkDel.status, 200);

    // 5. PublicDocument & CmsPost PATCH & DELETE
    const docCreate = await fetch(`${baseUrl}/api/v1/public-docs/documents`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        kategori: 'PANDUAN',
        judul: `Panduan PC ${runId}`,
        file_url: 'https://example.com/panduan.pdf',
      }),
    });
    assert.equal(docCreate.status, 201);
    const docId = ((await docCreate.json()) as { data: { id: string } }).data.id;
    createdDocIds.push(docId);

    const docPatch = await fetch(`${baseUrl}/api/v1/public-docs/documents/${docId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ judul: `Panduan PC Updated ${runId}` }),
    });
    assert.equal(docPatch.status, 200);

    const docDel = await fetch(`${baseUrl}/api/v1/public-docs/documents/${docId}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${adminToken}` },
    });
    assert.equal(docDel.status, 200);

    const postCreate = await fetch(`${baseUrl}/api/v1/public-docs/posts`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        tipe: 'BERITA',
        slug: `berita-pc-${runId}`,
        judul: `Berita PC ${runId}`,
        konten: 'Konten berita pengujian PHASE-C minimal sepuluh karakter.',
      }),
    });
    assert.equal(postCreate.status, 201);
    const postId = ((await postCreate.json()) as { data: { id: string } }).data.id;
    createdPostIds.push(postId);

    const postPatch = await fetch(`${baseUrl}/api/v1/public-docs/posts/${postId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ judul: `Berita PC Updated ${runId}` }),
    });
    assert.equal(postPatch.status, 200);

    const postDel = await fetch(`${baseUrl}/api/v1/public-docs/posts/${postId}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${adminToken}` },
    });
    assert.equal(postDel.status, 200);

    // 6. TahunAkademik PATCH & DELETE
    const taCreate = await fetch(`${baseUrl}/api/v1/academic/tahun-akademik`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        kode: `209${Math.floor(10 + Math.random() * 89)}`,
        nama: `Semester Test PC ${runId}`,
        is_active: false,
        krs_start_at: new Date().toISOString(),
        krs_end_at: new Date(Date.now() + 86400000 * 10).toISOString(),
      }),
    });
    assert.equal(taCreate.status, 201);
    const taId = ((await taCreate.json()) as { data: { id: string } }).data.id;
    createdTaIds.push(taId);

    const taPatch = await fetch(`${baseUrl}/api/v1/academic/tahun-akademik/${taId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ nama: `Semester Test PC Updated ${runId}` }),
    });
    assert.equal(taPatch.status, 200);

    const taDel = await fetch(`${baseUrl}/api/v1/academic/tahun-akademik/${taId}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${adminToken}` },
    });
    assert.equal(taDel.status, 200);
  });
});
