import 'dotenv/config';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import bcrypt from 'bcryptjs';

const { createApp } = await import('../src/app.js');
const { prisma } = await import('../src/config/prisma.js');

describe('Instruktur Asesor - Scoped Skema, Pra-Asesmen APL-01/02, Review Detail & IDOR E2E', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let baseUrl = '';
  let academyToken = '';
  let asesor1Token = '';
  let asesor2Token = '';
  let pesertaToken = '';

  let academyUserId = '';
  let asesor1UserId = '';
  let asesor2UserId = '';
  let pesertaUserId = '';
  let skemaId = '';
  let enrollmentId = '';
  let soalId = '';
  let examId = '';
  let attemptId = '';
  let certId = '';

  before(async () => {
    await prisma.$connect();
    server = http.createServer(createApp());
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    assert.ok(addr && typeof addr !== 'string');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const passwordHash = await bcrypt.hash('TestPass123!', 10);
    const [adm, a1, a2, pes] = await Promise.all([
      prisma.user.create({
        data: {
          email: `adm.ia.${runId}@stiepi.ac.id`,
          passwordHash,
          namaLengkap: `Admin IA ${runId}`,
          primaryRole: 'admin_academy',
          isActive: true,
        },
      }),
      prisma.user.create({
        data: {
          email: `asesor1.ia.${runId}@stiepi.ac.id`,
          passwordHash,
          namaLengkap: `Asesor 1 IA ${runId}`,
          primaryRole: 'instruktur_asesor',
          isActive: true,
        },
      }),
      prisma.user.create({
        data: {
          email: `asesor2.ia.${runId}@stiepi.ac.id`,
          passwordHash,
          namaLengkap: `Asesor 2 IA ${runId}`,
          primaryRole: 'instruktur_asesor',
          isActive: true,
        },
      }),
      prisma.user.create({
        data: {
          email: `peserta.ia.${runId}@example.com`,
          passwordHash,
          namaLengkap: `Peserta IA ${runId}`,
          primaryRole: 'peserta_umum',
          isActive: true,
        },
      }),
    ]);

    academyUserId = adm.id;
    asesor1UserId = a1.id;
    asesor2UserId = a2.id;
    pesertaUserId = pes.id;

    const login = async (email: string) => {
      const r = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: email, password: 'TestPass123!' }),
      });
      assert.equal(r.status, 200);
      return ((await r.json()) as { data: { access_token: string } }).data.access_token;
    };

    [academyToken, asesor1Token, asesor2Token, pesertaToken] = await Promise.all([
      login(adm.email),
      login(a1.email),
      login(a2.email),
      login(pes.email),
    ]);

    // Buat skema LSP gratis & tugaskan hanya ke asesor1
    const skRes = await fetch(`${baseUrl}/api/v1/certifications/skemas`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${academyToken}` },
      body: JSON.stringify({
        kode_skema: `IA-${runId.toUpperCase()}`,
        nama_skema: `Sertifikasi Akuntansi LSP ${runId}`,
        academy_category: 'FINANCE_ACCOUNTING',
        certificate_type: 'BNSP_COMPETENCY',
        program_kind: 'SERTIFIKASI_LSP',
        delivery_mode: 'ONLINE',
        target_audience: 'ALL',
        issuer_name: 'LSP STIEPI',
        biaya: 0,
        durasi_menit: 60,
        is_published: true,
      }),
    });
    assert.equal(skRes.status, 201);
    skemaId = ((await skRes.json()) as { data: { id: string } }).data.id;

    const assignRes = await fetch(`${baseUrl}/api/v1/certifications/skemas/${skemaId}/assessors`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${academyToken}` },
      body: JSON.stringify({ user_id: asesor1UserId, assignment_role: 'ASESOR' }),
    });
    assert.equal(assignRes.status, 201);
  });

  after(async () => {
    if (certId) await prisma.certificate.deleteMany({ where: { id: certId } });
    if (attemptId) await prisma.examAttempt.deleteMany({ where: { id: attemptId } });
    if (examId) await prisma.exam.deleteMany({ where: { id: examId } });
    if (soalId) await prisma.bankSoal.deleteMany({ where: { id: soalId } });
    if (enrollmentId) await prisma.sertifikasiEnrollment.deleteMany({ where: { id: enrollmentId } });
    if (skemaId) {
      await prisma.skemaAssessor.deleteMany({ where: { skemaId } });
      await prisma.skemaSertifikasi.deleteMany({ where: { id: skemaId } });
    }
    const uids = [academyUserId, asesor1UserId, asesor2UserId, pesertaUserId].filter(Boolean);
    if (uids.length > 0) {
      await prisma.activityLog.deleteMany({ where: { userId: { in: uids } } });
      await prisma.refreshToken.deleteMany({ where: { userId: { in: uids } } });
      await prisma.user.deleteMany({ where: { id: { in: uids } } });
    }
    await prisma.$disconnect();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('scopes assessor/skemas/me and blocks unassigned assessor across GET & PATCH endpoints', async () => {
    const [r1, r2] = await Promise.all([
      fetch(`${baseUrl}/api/v1/certifications/assessor/skemas/me`, {
        headers: { authorization: `Bearer ${asesor1Token}` },
      }),
      fetch(`${baseUrl}/api/v1/certifications/assessor/skemas/me`, {
        headers: { authorization: `Bearer ${asesor2Token}` },
      }),
    ]);
    assert.equal(r1.status, 200);
    assert.equal(r2.status, 200);
    const list1 = ((await r1.json()) as { data: Array<{ id: string }> }).data;
    const list2 = ((await r2.json()) as { data: Array<{ id: string }> }).data;
    assert.ok(list1.some((s) => s.id === skemaId));
    assert.ok(!list2.some((s) => s.id === skemaId));

    const denyEnr = await fetch(`${baseUrl}/api/v1/certifications/skemas/${skemaId}/enrollments`, {
      headers: { authorization: `Bearer ${asesor2Token}` },
    });
    assert.equal(denyEnr.status, 403);
  });

  it('completes APL-01/02 pra-asesmen, essay UJK review-detail, K decision, and certificate issuance', async () => {
    const enrRes = await fetch(`${baseUrl}/api/v1/certifications/enroll`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${pesertaToken}` },
      body: JSON.stringify({ skema_id: skemaId }),
    });
    assert.equal(enrRes.status, 201);
    enrollmentId = ((await enrRes.json()) as { data: { id: string } }).data.id;

    // Submit pra-asesmen
    const subPra = await fetch(
      `${baseUrl}/api/v1/certifications/enrollments/${enrollmentId}/pra-asesmen`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${pesertaToken}` },
        body: JSON.stringify({
          portfolio_url: 'https://example.com/portofolio-apl02.pdf',
          self_assessment_notes: 'Saya telah menguasai penyusunan laporan keuangan SAK EMKM.',
        }),
      }
    );
    assert.equal(subPra.status, 200);

    // Unassigned asesor2 blocked
    const denyPra = await fetch(
      `${baseUrl}/api/v1/certifications/enrollments/${enrollmentId}/pra-asesmen/review`,
      {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${asesor2Token}` },
        body: JSON.stringify({ status: 'APPROVED', note: 'Coba bypass' }),
      }
    );
    assert.equal(denyPra.status, 403);

    // Assigned asesor1 approves
    const okPra = await fetch(
      `${baseUrl}/api/v1/certifications/enrollments/${enrollmentId}/pra-asesmen/review`,
      {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${asesor1Token}` },
        body: JSON.stringify({ status: 'APPROVED', note: 'Portofolio lengkap dan valid.' }),
      }
    );
    assert.equal(okPra.status, 200);

    // Buat soal esai & ujian
    const cSoal = await fetch(`${baseUrl}/api/v1/exams/bank-soal`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${academyToken}` },
      body: JSON.stringify({
        skema_id: skemaId,
        tipe: 'esai',
        pertanyaan: 'Jelaskan tahapan siklus akuntansi perusahaan dagang.',
        kunci_jawaban: 'Jurnal -> Buku Besar -> Neraca Saldo -> Penyesuaian -> Laporan Keuangan',
        bobot_poin: 100,
      }),
    });
    assert.equal(cSoal.status, 201);
    soalId = ((await cSoal.json()) as { data: { id: string } }).data.id;

    const cEx = await fetch(`${baseUrl}/api/v1/exams`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${academyToken}` },
      body: JSON.stringify({
        skema_id: skemaId,
        jenis: 'sertifikasi',
        judul: `UJK Esai ${runId}`,
        window_start: new Date(Date.now() - 60000).toISOString(),
        window_end: new Date(Date.now() + 3600000).toISOString(),
        durasi_menit: 60,
        jumlah_soal: 1,
        passing_grade: 75,
      }),
    });
    assert.equal(cEx.status, 201);
    examId = ((await cEx.json()) as { data: { id: string } }).data.id;

    // Peserta start, answer, submit
    const st = await fetch(`${baseUrl}/api/v1/exams/${examId}/start`, {
      method: 'POST',
      headers: { authorization: `Bearer ${pesertaToken}` },
    });
    assert.equal(st.status, 201);
    attemptId = ((await st.json()) as { data: { attempt: { id: string } } }).data.attempt.id;

    const ans = await fetch(`${baseUrl}/api/v1/exams/attempts/${attemptId}/answer`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${pesertaToken}` },
      body: JSON.stringify({
        soal_id: soalId,
        jawaban: 'Identifikasi transaksi, jurnal, posting buku besar, laporan keuangan.',
      }),
    });
    assert.equal(ans.status, 200);

    const sub = await fetch(`${baseUrl}/api/v1/exams/attempts/${attemptId}/submit`, {
      method: 'POST',
      headers: { authorization: `Bearer ${pesertaToken}` },
    });
    assert.equal(sub.status, 200);

    // Unassigned asesor2 blocked from review-detail
    const denyDetail = await fetch(`${baseUrl}/api/v1/exams/attempts/${attemptId}/review-detail`, {
      headers: { authorization: `Bearer ${asesor2Token}` },
    });
    assert.equal(denyDetail.status, 403);

    // Assigned asesor1 reads review-detail
    const detRes = await fetch(`${baseUrl}/api/v1/exams/attempts/${attemptId}/review-detail`, {
      headers: { authorization: `Bearer ${asesor1Token}` },
    });
    assert.equal(detRes.status, 200);
    const detBody = (await detRes.json()) as {
      data: {
        scoring_summary: { manual_points_pool: number };
        items: Array<{ jawaban_peserta: string; kunci_jawaban: string }>;
      };
    };
    assert.equal(detBody.data.scoring_summary.manual_points_pool, 100);
    assert.match(detBody.data.items[0].jawaban_peserta, /Identifikasi transaksi/);

    // Grade K & issue cert
    const grRes = await fetch(`${baseUrl}/api/v1/exams/attempts/${attemptId}/review`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${asesor1Token}` },
      body: JSON.stringify({
        manual_score_points: 90,
        is_competent: true,
        catatan_asesor: 'Kompeten dalam siklus akuntansi.',
      }),
    });
    assert.equal(grRes.status, 200);

    const issRes = await fetch(`${baseUrl}/api/v1/certifications/attempts/${attemptId}/issue`, {
      method: 'POST',
      headers: { authorization: `Bearer ${asesor1Token}` },
    });
    assert.equal(issRes.status, 201);
    certId = ((await issRes.json()) as { data: { id: string } }).data.id;

    const ovRes = await fetch(`${baseUrl}/api/v1/certifications/assessor/overview`, {
      headers: { authorization: `Bearer ${asesor1Token}` },
    });
    assert.equal(ovRes.status, 200);
  });
});
