import 'dotenv/config';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { ERROR_CODES } from '@mystiepi/shared';

const TEST_MIDTRANS_KEY = 'SB-Mid-server-QA6-TEST-KEY';
process.env.MIDTRANS_SERVER_KEY = TEST_MIDTRANS_KEY;

const { createApp } = await import('../src/app.js');
const { prisma } = await import('../src/config/prisma.js');

function signMidtrans(orderId: string, statusCode: string, grossAmount: string): string {
  return crypto
    .createHash('sha512')
    .update(`${orderId}${statusCode}${grossAmount}${TEST_MIDTRANS_KEY}`)
    .digest('hex');
}

describe('QA-Fase 6 - Live E2E PMB, PPID Ticketing, Data Change Request & Public Docs', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let baseUrl = '';
  let adminToken = '';

  const createdUserIds: string[] = [];
  const createdTaIds: string[] = [];
  const createdPeriodIds: string[] = [];
  const createdApplicantIds: string[] = [];
  const createdOrderIds: string[] = [];
  const createdTicketIds: string[] = [];
  const createdDocIds: string[] = [];
  const createdPostIds: string[] = [];

  let prodiMnjId = '';
  let referrerNim = `REF6-${runId}`;
  let referrerToken = '';
  let periodId = '';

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

    const lAdm = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        identifier: 'biro.akademik@stiepi.ac.id',
        password: 'AdminStiepi2026!',
      }),
    });
    adminToken = ((await lAdm.json()) as { data: { access_token: string } }).data.access_token;

    // Create Referrer Mahasiswa
    const mRes = await fetch(`${baseUrl}/api/v1/users/mahasiswa`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        nama_lengkap: `Referrer QA6 ${runId}`,
        email: `ref.qa6.${runId}@qa.mystiepi.test`,
        password: 'Password123!',
        nim: referrerNim,
        prodi_id: prodiMnjId,
        angkatan: 2026,
      }),
    });
    const mJson = (await mRes.json()) as { data: { user: { id: string } } };
    createdUserIds.push(mJson.data.user.id);

    const lRef = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: referrerNim, password: 'Password123!' }),
    });
    referrerToken = ((await lRef.json()) as { data: { access_token: string } }).data.access_token;

    // Create TA + PMB Period
    const now = Date.now();
    const taRes = await fetch(`${baseUrl}/api/v1/academic/tahun-akademik`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        kode: `5${Math.floor(1000 + Math.random() * 8999)}`,
        nama: `QA6 TA ${runId}`,
        is_active: false,
        krs_start_at: new Date(now - 3600_000).toISOString(),
        krs_end_at: new Date(now + 3600_000).toISOString(),
      }),
    });
    const taId = ((await taRes.json()) as { data: { id: string } }).data.id;
    createdTaIds.push(taId);

    const pRes = await fetch(`${baseUrl}/api/v1/pmb/periods`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        tahun_akademik_id: taId,
        nama_gelombang: `Gelombang 1 QA6 ${runId}`,
        jalur: 'reguler',
        biaya_pendaftaran: 250000,
        open_at: new Date(now - 3600_000).toISOString(),
        close_at: new Date(now + 86400_000).toISOString(),
        is_active: true,
      }),
    });
    assert.equal(pRes.status, 201);
    periodId = ((await pRes.json()) as { data: { id: string } }).data.id;
    createdPeriodIds.push(periodId);
  });

  after(async () => {
    if (createdDocIds.length > 0) {
      await prisma.publicDocument.deleteMany({ where: { id: { in: createdDocIds } } });
    }
    if (createdPostIds.length > 0) {
      await prisma.cmsPost.deleteMany({ where: { id: { in: createdPostIds } } });
    }
    if (createdTicketIds.length > 0) {
      await prisma.publicTicket.deleteMany({ where: { id: { in: createdTicketIds } } });
    }
    if (createdApplicantIds.length > 0) {
      await prisma.pmbApplicant.deleteMany({ where: { id: { in: createdApplicantIds } } });
    }
    if (createdPeriodIds.length > 0) {
      await prisma.pmbPeriod.deleteMany({ where: { id: { in: createdPeriodIds } } });
    }
    if (createdOrderIds.length > 0) {
      await prisma.transaction.deleteMany({ where: { orderId: { in: createdOrderIds } } });
    }
    if (createdTaIds.length > 0) {
      await prisma.tahunAkademik.deleteMany({ where: { id: { in: createdTaIds } } });
    }
    if (createdUserIds.length > 0) {
      await prisma.dataChangeRequest.deleteMany({
        where: { mahasiswa: { userId: { in: createdUserIds } } },
      });
      await prisma.activityLog.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.refreshToken.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.mahasiswaProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    if (server) {
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      );
    }
  });

  it('QA6-01: PMB register with referral -> Midtrans settlement -> Growth Partner 5% -> Passed -> Convert to Mahasiswa & NIM login', async () => {
    const regRes = await fetch(`${baseUrl}/api/v1/pmb/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        period_id: periodId,
        prodi_pilihan_1_id: prodiMnjId,
        nama_lengkap: `Camaba QA6 ${runId}`,
        email: `camaba.qa6.${runId}@qa.mystiepi.test`,
        no_hp: '081234567890',
        nik: `13710101010${Math.floor(10000 + Math.random() * 89999)}`,
        asal_sekolah: 'SMAN 1 Padang',
        referral_code: referrerNim,
      }),
    });
    assert.equal(regRes.status, 201);
    const regJson = (await regRes.json()) as {
      data: {
        applicant: { id: string; noPendaftaran: string; status: string };
        transaction: { orderId: string; commissionAmount: string };
      };
    };
    const applicantId = regJson.data.applicant.id;
    const orderId = regJson.data.transaction.orderId;
    createdApplicantIds.push(applicantId);
    createdOrderIds.push(orderId);

    assert.equal(regJson.data.applicant.status, 'pending_payment');
    assert.equal(Number(regJson.data.transaction.commissionAmount), 12500); // 5% of 250,000

    // Midtrans settlement -> auto-verifies applicant & unlocks 5% commission!
    const sig = signMidtrans(orderId, '200', '250000.00');
    const hookRes = await fetch(`${baseUrl}/api/v1/billing/webhooks/midtrans`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        order_id: orderId,
        status_code: '200',
        gross_amount: '250000.00',
        signature_key: sig,
        transaction_status: 'settlement',
      }),
    });
    assert.equal(hookRes.status, 200);

    // Public tracking shows verified
    const trk1 = await fetch(`${baseUrl}/api/v1/pmb/track/${regJson.data.applicant.noPendaftaran}`);
    assert.equal(trk1.status, 200);
    assert.equal(((await trk1.json()) as { data: { status: string } }).data.status, 'verified');

    // Referrer sees 12,500 ELIGIBLE commission
    const commRes = await fetch(`${baseUrl}/api/v1/billing/growth-partner/commissions/me`, {
      headers: { authorization: `Bearer ${referrerToken}` },
    });
    const commJson = (await commRes.json()) as {
      data: Array<{ commissionAmount: string; commissionStatus: string }>;
    };
    assert.equal(Number(commJson.data[0].commissionAmount), 12500);
    assert.equal(commJson.data[0].commissionStatus, 'ELIGIBLE');

    // Admin marks passed -> converts to Mahasiswa with new NIM
    const passRes = await fetch(`${baseUrl}/api/v1/pmb/applicants/${applicantId}/review`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'passed', catatan_seleksi: 'Lulus seleksi jalur reguler' }),
    });
    assert.equal(passRes.status, 200);

    const newNim = `NEW-${runId}`;
    const convRes = await fetch(`${baseUrl}/api/v1/pmb/applicants/${applicantId}/convert`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        nim: newNim,
        angkatan: 2026,
        password: 'CamabaPassword123!',
      }),
    });
    assert.equal(convRes.status, 201);
    const convJson = (await convRes.json()) as { data: { user: { id: string } } };
    createdUserIds.push(convJson.data.user.id);

    // New Mahasiswa logs in immediately with generated NIM!
    const newLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: newNim, password: 'CamabaPassword123!' }),
    });
    assert.equal(newLogin.status, 200);
  });

  it('QA6-02: PPID anonymous ticket creation, public tracking & Admin response', async () => {
    const tRes = await fetch(`${baseUrl}/api/v1/tickets`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        kategori: 'PPID_INFORMASI',
        is_anonymous: true,
        subjek: 'Permintaan Daftar Informasi Publik 2026',
        deskripsi: 'Mohon salinan dokumen akreditasi program studi terbaru.',
      }),
    });
    assert.equal(tRes.status, 201);
    const tJson = (await tRes.json()) as {
      data: { id: string; ticketNumber: string; isAnonymous: boolean };
    };
    createdTicketIds.push(tJson.data.id);
    assert.equal(tJson.data.isAnonymous, true);

    // Admin responds
    const respRes = await fetch(`${baseUrl}/api/v1/tickets/${tJson.data.id}/respond`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        status: 'responded',
        response_text: 'Dokumen akreditasi tersedia di menu Download Center.',
      }),
    });
    assert.equal(respRes.status, 200);

    // Public tracks without login
    const trkRes = await fetch(`${baseUrl}/api/v1/tickets/track/${tJson.data.ticketNumber}`);
    assert.equal(trkRes.status, 200);
    const trkJson = (await trkRes.json()) as {
      data: { status: string; responseText: string };
    };
    assert.equal(trkJson.data.status, 'responded');
    assert.ok(trkJson.data.responseText.includes('Download Center'));
  });

  it('QA6-03: Student Data Change Request blocks nim tampering and updates no_hp on Admin approval', async () => {
    // Attempt to tamper NIM via strict schema -> 400 VALIDATION_ERROR
    const badReq = await fetch(`${baseUrl}/api/v1/student-requests`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${referrerToken}` },
      body: JSON.stringify({
        field_changes: { nim: 'HACKED-NIM' },
        reason: 'Coba ubah NIM',
        bukti_url: '/api/v1/storage/files/dispensasi/ktp.pdf',
      }),
    });
    assert.equal(badReq.status, 400);
    assert.equal(((await badReq.json()) as { error_code: string }).error_code, ERROR_CODES.VALIDATION_ERROR);

    // Valid request to change no_hp
    const okReq = await fetch(`${baseUrl}/api/v1/student-requests`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${referrerToken}` },
      body: JSON.stringify({
        field_changes: { no_hp: '081399998888' },
        reason: 'Ganti nomor WhatsApp aktif',
        bukti_url: '/api/v1/storage/files/dispensasi/ktp.pdf',
      }),
    });
    assert.equal(okReq.status, 201);
    const reqId = ((await okReq.json()) as { data: { id: string } }).data.id;

    // Admin approves -> users.noHp updated
    const appRes = await fetch(`${baseUrl}/api/v1/student-requests/${reqId}/review`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'approved' }),
    });
    assert.equal(appRes.status, 200);

    const meRes = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { authorization: `Bearer ${referrerToken}` },
    });
    const meJson = (await meRes.json()) as { data: { no_hp: string } };
    assert.equal(meJson.data.no_hp, '081399998888');
  });

  it('QA6-04: Public Download Center & CMS Posts publish and retrieve cleanly', async () => {
    const dRes = await fetch(`${baseUrl}/api/v1/public-docs/documents`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        kategori: 'AKREDITASI',
        judul: `SK Akreditasi S1 Manajemen ${runId}`,
        file_url: '/api/v1/storage/files/bahan-ajar/sk.pdf',
        is_published: true,
      }),
    });
    assert.equal(dRes.status, 201);
    createdDocIds.push(((await dRes.json()) as { data: { id: string } }).data.id);

    const pRes = await fetch(`${baseUrl}/api/v1/public-docs/posts`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        tipe: 'BERITA',
        slug: `launching-stiepi-2-${runId}`,
        judul: 'Launching Ekosistem STIEPI 2.0 Padang',
        konten: 'STIEPI Padang resmi meluncurkan LMS dan Professional Academy.',
        is_published: true,
      }),
    });
    assert.equal(pRes.status, 201);
    createdPostIds.push(((await pRes.json()) as { data: { id: string } }).data.id);

    const listDocs = await fetch(`${baseUrl}/api/v1/public-docs/documents?kategori=AKREDITASI`);
    assert.equal(listDocs.status, 200);
    const docsJson = (await listDocs.json()) as { data: Array<{ judul: string }> };
    assert.ok(docsJson.data.some((d) => d.judul.includes(runId)));

    const listPosts = await fetch(`${baseUrl}/api/v1/public-docs/posts?tipe=BERITA`);
    assert.equal(listPosts.status, 200);
    const postsJson = (await listPosts.json()) as { data: Array<{ slug: string }> };
    assert.ok(postsJson.data.some((p) => p.slug === `launching-stiepi-2-${runId}`));
  });
});
