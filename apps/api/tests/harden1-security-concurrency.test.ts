import 'dotenv/config';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { ERROR_CODES } from '@mystiepi/shared';

const TEST_MIDTRANS_KEY = 'SB-Mid-server-HARDEN1-KEY';
process.env.MIDTRANS_SERVER_KEY = TEST_MIDTRANS_KEY;

const { createApp } = await import('../src/app.js');
const { prisma } = await import('../src/config/prisma.js');

function signMidtrans(orderId: string, statusCode: string, grossAmount: string): string {
  return crypto
    .createHash('sha512')
    .update(`${orderId}${statusCode}${grossAmount}${TEST_MIDTRANS_KEY}`)
    .digest('hex');
}

function minimalPdfBuffer(label: string): Buffer {
  return Buffer.from(
    `%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n% ${label}\n%%EOF\n`,
    'utf8'
  );
}

async function uploadPdf(
  baseUrl: string,
  token: string,
  category: 'chat' | 'tugas' | 'certificates',
  filename: string
): Promise<string> {
  const form = new FormData();
  form.append(
    'file',
    new Blob([new Uint8Array(minimalPdfBuffer(filename))], { type: 'application/pdf' }),
    filename
  );
  const res = await fetch(`${baseUrl}/api/v1/storage/upload/${category}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}` },
    body: form,
  });
  assert.equal(res.status, 201, `Upload to ${category} failed`);
  const body = (await res.json()) as { data: { file_url: string } };
  assert.ok(body.data.file_url);
  return body.data.file_url;
}

describe('HARDEN-01 - Exam Concurrency, Storage IDOR, Webhook Amount & KRS Billing Race', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let baseUrl = '';
  let adminToken = '';
  let academyToken = '';
  let dosenToken = '';
  let mhsToken = '';
  let publicToken = '';
  let otherDosenToken = '';

  let prevActiveTaId: string | null = null;
  let taId = '';
  let mkId = '';
  let kelasId = '';
  let examId = '';
  let soal1Id = '';
  let soal2Id = '';
  let discussionId = '';
  let mhsUserId = '';
  let skemaId = '';

  const createdUserIds: string[] = [];
  const createdOrderIds: string[] = [];

  before(async () => {
    await prisma.$connect();
    const prevActive = await prisma.tahunAkademik.findFirst({ where: { isActive: true } });
    prevActiveTaId = prevActive?.id ?? null;

    server = http.createServer(createApp());
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    assert.ok(addr && typeof addr !== 'string');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const mnj = await prisma.programStudi.findUnique({ where: { kodeProdi: 'MNJ' } });
    assert.ok(mnj);

    const [lAdm, lAcad] = await Promise.all([
      fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          identifier: 'biro.akademik@stiepi.ac.id',
          password: 'AdminStiepi2026!',
        }),
      }),
      fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          identifier: 'academy@stiepi.ac.id',
          password: 'AdminStiepi2026!',
        }),
      }),
    ]);
    adminToken = ((await lAdm.json()) as { data: { access_token: string } }).data.access_token;
    academyToken = ((await lAcad.json()) as { data: { access_token: string } }).data.access_token;

    const [d1Res, d2Res, mRes, pRes] = await Promise.all([
      fetch(`${baseUrl}/api/v1/users/dosen`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          nama_lengkap: `Dosen H1 ${runId}`,
          email: `dosen.h1.${runId}@qa.mystiepi.test`,
          password: 'Password123!',
          nidn: `H1D-${runId}`,
          prodi_id: mnj.id,
        }),
      }),
      fetch(`${baseUrl}/api/v1/users/dosen`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          nama_lengkap: `Other Dosen H1 ${runId}`,
          email: `odosen.h1.${runId}@qa.mystiepi.test`,
          password: 'Password123!',
          nidn: `H1OD-${runId}`,
          prodi_id: mnj.id,
        }),
      }),
      fetch(`${baseUrl}/api/v1/users/mahasiswa`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          nama_lengkap: `Mhs H1 ${runId}`,
          email: `mhs.h1.${runId}@qa.mystiepi.test`,
          password: 'Password123!',
          nim: `H1M-${runId}`,
          prodi_id: mnj.id,
          angkatan: 2026,
        }),
      }),
      fetch(`${baseUrl}/api/v1/auth/register-public`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          nama_lengkap: `Pub H1 ${runId}`,
          email: `pub.h1.${runId}@qa.mystiepi.test`,
          password: 'Password123!',
          instansi: 'UMKM Test',
        }),
      }),
    ]);

    const d1Json = (await d1Res.json()) as { data: { user: { id: string }; profile: { id: string } } };
    const d2Json = (await d2Res.json()) as { data: { user: { id: string } } };
    const mJson = (await mRes.json()) as { data: { user: { id: string }; profile: { id: string } } };
    const pJson = (await pRes.json()) as { data: { user: { id: string }; access_token: string } };
    mhsUserId = mJson.data.user.id;
    publicToken = pJson.data.access_token;
    createdUserIds.push(d1Json.data.user.id, d2Json.data.user.id, mhsUserId, pJson.data.user.id);

    const [lD1, lD2, lM] = await Promise.all([
      fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: `H1D-${runId}`, password: 'Password123!' }),
      }),
      fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: `H1OD-${runId}`, password: 'Password123!' }),
      }),
      fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: `H1M-${runId}`, password: 'Password123!' }),
      }),
    ]);
    dosenToken = ((await lD1.json()) as { data: { access_token: string } }).data.access_token;
    otherDosenToken = ((await lD2.json()) as { data: { access_token: string } }).data.access_token;
    mhsToken = ((await lM.json()) as { data: { access_token: string } }).data.access_token;

    const now = Date.now();
    const taRes = await fetch(`${baseUrl}/api/v1/academic/tahun-akademik`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        kode: `7${Math.floor(1000 + Math.random() * 8999)}`,
        nama: `H1 TA ${runId}`,
        is_active: true,
        krs_start_at: new Date(now - 3600_000).toISOString(),
        krs_end_at: new Date(now + 3600_000 * 24).toISOString(),
      }),
    });
    taId = ((await taRes.json()) as { data: { id: string } }).data.id;

    const mkRes = await fetch(`${baseUrl}/api/v1/academic/mata-kuliah`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        prodi_id: mnj.id,
        kode_mk: `H1-${runId.toUpperCase()}`,
        nama_mk: 'Keamanan & Konkurensi Sistem',
        sks: 3,
        semester_paket: 4,
      }),
    });
    mkId = ((await mkRes.json()) as { data: { id: string } }).data.id;

    const kRes = await fetch(`${baseUrl}/api/v1/academic/kelas`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        mata_kuliah_id: mkId,
        tahun_akademik_id: taId,
        dosen_id: d1Json.data.profile.id,
        nama_kelas: 'A',
        kuota: 30,
        bobot_presensi: 15,
        bobot_tugas: 25,
        bobot_uts: 30,
        bobot_uas: 30,
      }),
    });
    kelasId = ((await kRes.json()) as { data: { id: string } }).data.id;

    const enrRes = await fetch(`${baseUrl}/api/v1/academic/krs/enroll`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ kelas_id: kelasId, mahasiswa_id: mJson.data.profile.id }),
    });
    const enrId = ((await enrRes.json()) as { data: { id: string } }).data.id;
    await fetch(`${baseUrl}/api/v1/academic/krs/${enrId}/status`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'approved' }),
    });

    const discRes = await fetch(`${baseUrl}/api/v1/communication/kelas/${kelasId}/discussions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenToken}` },
      body: JSON.stringify({ nama: `Forum H1 ${runId}`, tipe: 'grup_kelas' }),
    });
    discussionId = ((await discRes.json()) as { data: { id: string } }).data.id;

    const [s1, s2] = await Promise.all([
      fetch(`${baseUrl}/api/v1/exams/bank-soal`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenToken}` },
        body: JSON.stringify({
          mata_kuliah_id: mkId,
          tipe: 'pg',
          pertanyaan: 'Soal 1',
          opsi_json: { A: 'Benar', B: 'Salah' },
          kunci_jawaban: 'A',
          bobot_poin: 50,
        }),
      }),
      fetch(`${baseUrl}/api/v1/exams/bank-soal`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenToken}` },
        body: JSON.stringify({
          mata_kuliah_id: mkId,
          tipe: 'pg',
          pertanyaan: 'Soal 2',
          opsi_json: { A: 'Salah', B: 'Benar' },
          kunci_jawaban: 'B',
          bobot_poin: 50,
        }),
      }),
    ]);
    soal1Id = ((await s1.json()) as { data: { id: string } }).data.id;
    soal2Id = ((await s2.json()) as { data: { id: string } }).data.id;

    const exRes = await fetch(`${baseUrl}/api/v1/exams`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenToken}` },
      body: JSON.stringify({
        kelas_id: kelasId,
        jenis: 'quiz',
        judul: `Kuis Concurrency ${runId}`,
        window_start: new Date(now - 600_000).toISOString(),
        window_end: new Date(now + 3600_000).toISOString(),
        durasi_menit: 30,
        jumlah_soal: 2,
        is_randomized: false,
        passing_grade: 70,
        max_attempts: 2,
      }),
    });
    examId = ((await exRes.json()) as { data: { id: string } }).data.id;

    const skRes = await fetch(`${baseUrl}/api/v1/certifications/skemas`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${academyToken}` },
      body: JSON.stringify({
        kode_skema: `H1SK-${runId}`,
        nama_skema: `Skema Harden ${runId}`,
        academy_category: 'FINANCE_ACCOUNTING',
        certificate_type: 'COURSE_COMPLETION',
        issuer_name: 'STIEPI Professional Academy',
        biaya: 150000,
        durasi_menit: 60,
        passing_grade: 75,
        is_published: true,
      }),
    });
    assert.equal(skRes.status, 201);
    skemaId = ((await skRes.json()) as { data: { id: string } }).data.id;
  });

  after(async () => {
    try {
      if (prevActiveTaId) {
        await prisma.tahunAkademik.update({ where: { id: prevActiveTaId }, data: { isActive: true } });
      }
      if (examId) {
        await prisma.examAttempt.deleteMany({ where: { examId } });
        await prisma.exam.deleteMany({ where: { id: examId } });
      }
      if (soal1Id && soal2Id) {
        await prisma.bankSoal.deleteMany({ where: { id: { in: [soal1Id, soal2Id] } } });
      }
      if (kelasId) {
        await prisma.chatMessage.deleteMany({ where: { discussion: { kelasId } } });
        await prisma.discussion.deleteMany({ where: { kelasId } });
        await prisma.enrollment.deleteMany({ where: { kelasId } });
        await prisma.kelasKuliah.deleteMany({ where: { id: kelasId } });
      }
      if (mkId) await prisma.mataKuliah.deleteMany({ where: { id: mkId } });
      if (skemaId) {
        await prisma.certificate.deleteMany({ where: { skemaId } });
        await prisma.sertifikasiEnrollment.deleteMany({ where: { skemaId } });
      }
      if (createdOrderIds.length > 0 || taId) {
        await prisma.transaction.deleteMany({
          where: {
            OR: [
              ...(createdOrderIds.length > 0 ? [{ orderId: { in: createdOrderIds } }] : []),
              ...(taId ? [{ tahunAkademikId: taId }] : []),
            ],
          },
        });
      }
      if (skemaId) await prisma.skemaSertifikasi.deleteMany({ where: { id: skemaId } });
      if (taId) await prisma.tahunAkademik.deleteMany({ where: { id: taId } });
      if (createdUserIds.length > 0) {
        await prisma.mahasiswaProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.dosenProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.publicParticipantProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.activityLog.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.refreshToken.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
      }
    } finally {
      server?.close();
      await prisma.$disconnect();
    }
  });

  it('F-01: serializes concurrent startExamAttempt, merges concurrent saveExamAnswer without lost updates, and guards double submit', async () => {
    const startResponses = await Promise.all(
      Array.from({ length: 3 }, () =>
        fetch(`${baseUrl}/api/v1/exams/${examId}/start`, {
          method: 'POST',
          headers: { authorization: `Bearer ${mhsToken}` },
        })
      )
    );

    const startBodies = await Promise.all(
      startResponses.map(async (res) => {
        assert.ok(res.status === 200 || res.status === 201, `Unexpected status ${res.status}`);
        return (await res.json()) as { data: { attempt: { id: string } } };
      })
    );
    const attemptIds = new Set(startBodies.map((b) => b.data.attempt.id));
    assert.equal(attemptIds.size, 1, 'Concurrent starts must yield a single in_progress attempt');
    const attemptId = startBodies[0]!.data.attempt.id;

    // Concurrent autosave for different questions must preserve BOTH answers
    const [save1, save2] = await Promise.all([
      fetch(`${baseUrl}/api/v1/exams/attempts/${attemptId}/answer`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${mhsToken}` },
        body: JSON.stringify({ soal_id: soal1Id, jawaban: 'A', tab_switch_increment: 0 }),
      }),
      fetch(`${baseUrl}/api/v1/exams/attempts/${attemptId}/answer`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${mhsToken}` },
        body: JSON.stringify({ soal_id: soal2Id, jawaban: 'B', tab_switch_increment: 0 }),
      }),
    ]);
    assert.equal(save1.status, 200);
    assert.equal(save2.status, 200);

    // Concurrent submit: exactly 1 succeeds and 1 receives 409 INVALID_STATE_TRANSITION
    const [sub1, sub2] = await Promise.all([
      fetch(`${baseUrl}/api/v1/exams/attempts/${attemptId}/submit`, {
        method: 'POST',
        headers: { authorization: `Bearer ${mhsToken}` },
      }),
      fetch(`${baseUrl}/api/v1/exams/attempts/${attemptId}/submit`, {
        method: 'POST',
        headers: { authorization: `Bearer ${mhsToken}` },
      }),
    ]);

    const statuses = [sub1.status, sub2.status].sort((a, b) => a - b);
    assert.deepEqual(statuses, [200, 409]);

    const attemptRecord = await prisma.examAttempt.findUniqueOrThrow({ where: { id: attemptId } });
    assert.equal(Number(attemptRecord.skorAkhir), 100, 'Both parallel saved answers must count toward score');
  });

  it('F-02: blocks unauthorized downloads on chat, unlinked tugas, and other-user certificates storage files', async () => {
    // 1. Chat attachment restricted to discussion participants only
    const chatUrl = await uploadPdf(baseUrl, mhsToken, 'chat', `chat-${runId}.pdf`);
    await fetch(`${baseUrl}/api/v1/communication/discussions/${discussionId}/messages`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${mhsToken}` },
      body: JSON.stringify({ message: 'Lampiran kasus', attachment_url: chatUrl }),
    });

    const [ownerChatRes, dosenChatRes, outsiderChatRes] = await Promise.all([
      fetch(`${baseUrl}${chatUrl}`, { headers: { authorization: `Bearer ${mhsToken}` } }),
      fetch(`${baseUrl}${chatUrl}`, { headers: { authorization: `Bearer ${dosenToken}` } }),
      fetch(`${baseUrl}${chatUrl}`, { headers: { authorization: `Bearer ${publicToken}` } }),
    ]);
    assert.equal(ownerChatRes.status, 200);
    assert.equal(dosenChatRes.status, 200);
    assert.equal(outsiderChatRes.status, 403);

    // 2. Unlinked tugas upload cannot be downloaded by an unrelated dosen
    const tugasUrl = await uploadPdf(baseUrl, mhsToken, 'tugas', `tugas-${runId}.pdf`);
    const otherDosenTugasRes = await fetch(`${baseUrl}${tugasUrl}`, {
      headers: { authorization: `Bearer ${otherDosenToken}` },
    });
    assert.equal(otherDosenTugasRes.status, 403);

    // 3. Certificate PDF cannot be downloaded by another user
    const certFileUrl = await uploadPdf(baseUrl, academyToken, 'certificates', `cert-${runId}.pdf`);
    await prisma.certificate.create({
      data: {
        userId: mhsUserId,
        skemaId,
        nomorSertifikat: `STIEPI-H1-${runId}`,
        certificateType: 'BNSP_COMPETENCY',
        issuerName: 'LSP STIEPI',
        pdfUrl: certFileUrl,
      },
    });

    const [certOwnerRes, certStrangerRes] = await Promise.all([
      fetch(`${baseUrl}${certFileUrl}`, { headers: { authorization: `Bearer ${mhsToken}` } }),
      fetch(`${baseUrl}${certFileUrl}`, { headers: { authorization: `Bearer ${publicToken}` } }),
    ]);
    assert.equal(certOwnerRes.status, 200);
    assert.equal(certStrangerRes.status, 403);
  });

  it('F-03: rejects tampered gross_amount webhooks (400) and prevents duplicate KRS billing under concurrent clicks', async () => {
    const ckRes = await fetch(`${baseUrl}/api/v1/billing/checkout/certification`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${publicToken}` },
      body: JSON.stringify({ skema_id: skemaId }),
    });
    assert.ok(ckRes.status === 200 || ckRes.status === 201);
    const ckBody = (await ckRes.json()) as { data: { transaction: { orderId: string; status: string } } };
    const orderId = ckBody.data.transaction.orderId;
    createdOrderIds.push(orderId);

    const tamperRes = await fetch(`${baseUrl}/api/v1/billing/webhooks/midtrans`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        order_id: orderId,
        status_code: '200',
        gross_amount: '1000.00',
        signature_key: signMidtrans(orderId, '200', '1000.00'),
        transaction_status: 'settlement',
      }),
    });
    assert.equal(tamperRes.status, 400);
    const tamperBody = (await tamperRes.json()) as { error_code?: string };
    assert.equal(tamperBody.error_code, ERROR_CODES.VALIDATION_ERROR);

    const okRes = await fetch(`${baseUrl}/api/v1/billing/webhooks/midtrans`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        order_id: orderId,
        status_code: '200',
        gross_amount: '150000.00',
        signature_key: signMidtrans(orderId, '200', '150000.00'),
        transaction_status: 'settlement',
      }),
    });
    assert.equal(okRes.status, 200);

    // KRS parallel billing clicks must create at most 1 pending TUITION transaction
    const prefRes = await fetch(`${baseUrl}/api/v1/academic/krs/preferences`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${mhsToken}` },
      body: JSON.stringify({
        wilayah_ujian: '13 - UPBJJ Padang (Sumatera Barat)',
        skema_ujian: 'Objektif',
      }),
    });
    assert.equal(prefRes.status, 200);

    const billResponses = await Promise.all(
      Array.from({ length: 3 }, () =>
        fetch(`${baseUrl}/api/v1/academic/krs/billing`, {
          method: 'POST',
          headers: { authorization: `Bearer ${mhsToken}` },
        })
      )
    );
    const billIds = new Set<string>();
    for (const res of billResponses) {
      assert.ok(res.status === 200 || res.status === 201, `Billing status: ${res.status}`);
      const json = (await res.json()) as { data: { transaction: { id: string; orderId: string } } };
      billIds.add(json.data.transaction.id);
      createdOrderIds.push(json.data.transaction.orderId);
    }
    assert.equal(billIds.size, 1, 'Parallel KRS billing clicks must return the exact same single invoice');
  });
});
