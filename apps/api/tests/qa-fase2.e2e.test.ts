import 'dotenv/config';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { ERROR_CODES } from '@mystiepi/shared';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

describe('QA-Fase 2 - Live E2E Storage, IDOR, Learning, Tugas Telat & Dispensasi', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let baseUrl = '';
  let adminToken = '';

  const createdUserIds: string[] = [];
  const createdTaIds: string[] = [];
  const createdMkIds: string[] = [];
  const createdKelasIds: string[] = [];
  const uploadedFilePaths: string[] = [];

  let prodiMnjId = '';
  let dosenAToken = '';
  let dosenBProfileId = '';
  let mhsToken = '';
  let mhsProfileId = '';
  let publicToken = '';

  let kelasAId = '';
  let kelasBId = '';
  let sesiAId = '';
  let sesiBId = '';
  let mkAId = '';
  let tugasLateId = '';
  let uploadedPdfUrl = '';
  let uploadedPdfHash = '';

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

    // Login Admin
    const loginAdmin = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        identifier: 'biro.akademik@stiepi.ac.id',
        password: 'AdminStiepi2026!',
      }),
    });
    assert.equal(loginAdmin.status, 200);
    adminToken = ((await loginAdmin.json()) as { data: { access_token: string } }).data.access_token;

    // Create Dosen A & Dosen B
    const dA = await fetch(`${baseUrl}/api/v1/users/dosen`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        nama_lengkap: `Dosen A ${runId}`,
        email: `dosena.${runId}@qa.mystiepi.test`,
        password: 'Password123!',
        nidn: `NIDNA-${runId}`,
        prodi_id: prodiMnjId,
      }),
    });
    const dAJson = (await dA.json()) as { data: { user: { id: string }; profile: { id: string } } };
    createdUserIds.push(dAJson.data.user.id);

    const dB = await fetch(`${baseUrl}/api/v1/users/dosen`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        nama_lengkap: `Dosen B ${runId}`,
        email: `dosenb.${runId}@qa.mystiepi.test`,
        password: 'Password123!',
        nidn: `NIDNB-${runId}`,
        prodi_id: prodiMnjId,
      }),
    });
    const dBJson = (await dB.json()) as { data: { user: { id: string }; profile: { id: string } } };
    createdUserIds.push(dBJson.data.user.id);
    dosenBProfileId = dBJson.data.profile.id;

    // Create Mahasiswa
    const mRes = await fetch(`${baseUrl}/api/v1/users/mahasiswa`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        nama_lengkap: `Mhs QA2 ${runId}`,
        email: `mhs.qa2.${runId}@qa.mystiepi.test`,
        password: 'Password123!',
        nim: `QA2M-${runId}`,
        prodi_id: prodiMnjId,
        angkatan: 2026,
      }),
    });
    const mJson = (await mRes.json()) as { data: { user: { id: string }; profile: { id: string } } };
    createdUserIds.push(mJson.data.user.id);
    mhsProfileId = mJson.data.profile.id;

    // Register Public Participant
    const pubRes = await fetch(`${baseUrl}/api/v1/auth/register-public`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        nama_lengkap: `Pub QA2 ${runId}`,
        email: `pub.qa2.${runId}@qa.mystiepi.test`,
        password: 'Password123!',
      }),
    });
    const pubJson = (await pubRes.json()) as {
      data: { user: { id: string }; access_token: string };
    };
    createdUserIds.push(pubJson.data.user.id);
    publicToken = pubJson.data.access_token;

    // Login Dosen A & Mhs
    const lA = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: `NIDNA-${runId}`, password: 'Password123!' }),
    });
    dosenAToken = ((await lA.json()) as { data: { access_token: string } }).data.access_token;

    const lM = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: `QA2M-${runId}`, password: 'Password123!' }),
    });
    mhsToken = ((await lM.json()) as { data: { access_token: string } }).data.access_token;

    // Create TahunAkademik, 2 MK, 2 Kelas (A taught by Dosen A, B taught by Dosen B)
    const now = Date.now();
    const taRes = await fetch(`${baseUrl}/api/v1/academic/tahun-akademik`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        kode: `8${Math.floor(1000 + Math.random() * 8999)}`,
        nama: `QA2 TA ${runId}`,
        is_active: false,
        krs_start_at: new Date(now - 3600_000).toISOString(),
        krs_end_at: new Date(now + 3600_000).toISOString(),
      }),
    });
    const taId = ((await taRes.json()) as { data: { id: string } }).data.id;
    createdTaIds.push(taId);

    const mkA = await fetch(`${baseUrl}/api/v1/academic/mata-kuliah`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        prodi_id: prodiMnjId,
        kode_mk: `Q2A-${runId.toUpperCase()}`,
        nama_mk: 'Perbankan Digital QA2',
        sks: 3,
        semester_paket: 4,
      }),
    });
    mkAId = ((await mkA.json()) as { data: { id: string } }).data.id;
    createdMkIds.push(mkAId);

    const mkB = await fetch(`${baseUrl}/api/v1/academic/mata-kuliah`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        prodi_id: prodiMnjId,
        kode_mk: `Q2B-${runId.toUpperCase()}`,
        nama_mk: 'Audit Bank QA2',
        sks: 3,
        semester_paket: 4,
      }),
    });
    const mkBId = ((await mkB.json()) as { data: { id: string } }).data.id;
    createdMkIds.push(mkBId);

    const kA = await fetch(`${baseUrl}/api/v1/academic/kelas`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        mata_kuliah_id: mkAId,
        tahun_akademik_id: taId,
        dosen_id: dAJson.data.profile.id,
        nama_kelas: 'A',
        kuota: 30,
      }),
    });
    kelasAId = ((await kA.json()) as { data: { id: string } }).data.id;
    createdKelasIds.push(kelasAId);

    const kB = await fetch(`${baseUrl}/api/v1/academic/kelas`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        mata_kuliah_id: mkBId,
        tahun_akademik_id: taId,
        dosen_id: dosenBProfileId,
        nama_kelas: 'B',
        kuota: 30,
      }),
    });
    kelasBId = ((await kB.json()) as { data: { id: string } }).data.id;
    createdKelasIds.push(kelasBId);

    // Enroll Mahasiswa into Kelas A via Admin (auto-approved)
    const enrollRes = await fetch(`${baseUrl}/api/v1/academic/krs/enroll`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ kelas_id: kelasAId, mahasiswa_id: mhsProfileId }),
    });
    assert.equal(enrollRes.status, 201);

    // Create Sesi in Kelas A & Kelas B
    const sA = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasAId}/sesi`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenAToken}` },
      body: JSON.stringify({ pertemuan_ke: 1, judul: 'Pengantar Perbankan', delivery_mode: 'ONLINE_ASYNC' }),
    });
    assert.equal(sA.status, 201);
    sesiAId = ((await sA.json()) as { data: { id: string } }).data.id;

    const sB = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasBId}/sesi`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ pertemuan_ke: 1, judul: 'Audit Internal', delivery_mode: 'OFFLINE_CAMPUS' }),
    });
    assert.equal(sB.status, 201);
    sesiBId = ((await sB.json()) as { data: { id: string } }).data.id;
  });

  after(async () => {
    for (const filePath of uploadedFilePaths) {
      await fs.rm(filePath, { force: true });
    }
    if (createdKelasIds.length > 0) {
      await prisma.izinDispensasi.deleteMany({ where: { kelasId: { in: createdKelasIds } } });
      await prisma.tugasSubmission.deleteMany({
        where: { tugas: { kelasId: { in: createdKelasIds } } },
      });
      await prisma.tugas.deleteMany({ where: { kelasId: { in: createdKelasIds } } });
      await prisma.presensi.deleteMany({
        where: { sesi: { kelasId: { in: createdKelasIds } } },
      });
      await prisma.sesiKuliah.deleteMany({ where: { kelasId: { in: createdKelasIds } } });
      await prisma.enrollment.deleteMany({ where: { kelasId: { in: createdKelasIds } } });
      await prisma.discussion.deleteMany({ where: { kelasId: { in: createdKelasIds } } });
      await prisma.kelasKuliah.deleteMany({ where: { id: { in: createdKelasIds } } });
    }
    if (createdMkIds.length > 0) {
      await prisma.bahanAjar.deleteMany({ where: { mataKuliahId: { in: createdMkIds } } });
      await prisma.mataKuliah.deleteMany({ where: { id: { in: createdMkIds } } });
    }
    if (createdTaIds.length > 0) {
      await prisma.tahunAkademik.deleteMany({ where: { id: { in: createdTaIds } } });
    }
    if (createdUserIds.length > 0) {
      await prisma.activityLog.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.refreshToken.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.publicParticipantProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.mahasiswaProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.dosenProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    if (server) {
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      );
    }
  });

  it('QA2-01: Rejects spoofed .exe uploaded as application/pdf', async () => {
    const res = await fetch(`${baseUrl}/api/v1/storage/upload/tugas`, {
      method: 'POST',
      headers: {
        'content-type': 'application/pdf',
        authorization: `Bearer ${mhsToken}`,
      },
      body: Buffer.from('MZ-spoofed-executable-payload'),
    });
    assert.equal(res.status, 400);
    const json = (await res.json()) as { error_code: string };
    assert.equal(json.error_code, ERROR_CODES.VALIDATION_ERROR);
  });

  it('QA2-02: Uploads valid PDF, blocks unauthenticated/traversal download, and serves exact PDF with token', async () => {
    const pdfBuffer = Buffer.from('%PDF-1.7\n%STIEPI QA2 Valid PDF\n%%EOF');
    const upRes = await fetch(`${baseUrl}/api/v1/storage/upload/tugas`, {
      method: 'POST',
      headers: {
        'content-type': 'application/pdf',
        authorization: `Bearer ${mhsToken}`,
      },
      body: pdfBuffer,
    });
    assert.equal(upRes.status, 201);
    const upJson = (await upRes.json()) as {
      data: { file_url: string; file_hash: string };
    };
    uploadedPdfUrl = upJson.data.file_url;
    uploadedPdfHash = upJson.data.file_hash;

    const filename = path.basename(uploadedPdfUrl);
    uploadedFilePaths.push(path.resolve(process.cwd(), 'storage', 'tugas', filename));

    // Download without token -> 401
    const unauthDl = await fetch(`${baseUrl}${uploadedPdfUrl}`);
    assert.equal(unauthDl.status, 401);

    // Path traversal attempt -> 400/404
    const travRes = await fetch(`${baseUrl}/api/v1/storage/files/tugas/..%2F.env`, {
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(travRes.status, 400);

    // Valid download -> 200 & identical bytes
    const okDl = await fetch(`${baseUrl}${uploadedPdfUrl}`, {
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(okDl.status, 200);
    const downloadedBuf = Buffer.from(await okDl.arrayBuffer());
    assert.equal(downloadedBuf.toString(), pdfBuffer.toString());
  });

  it('QA2-03: IDOR protection blocks Dosen A from Kelas B materials and blocks peserta_umum from RBV', async () => {
    const idorBahan = await fetch(`${baseUrl}/api/v1/learning/bahan-ajar`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${dosenAToken}`,
      },
      body: JSON.stringify({
        mata_kuliah_id: mkAId,
        sesi_id: sesiBId, // belongs to Dosen B!
        judul: 'Materi IDOR',
        tipe: 'pdf',
        file_url: uploadedPdfUrl,
      }),
    });
    assert.equal(idorBahan.status, 403);

    const rbvPublic = await fetch(`${baseUrl}/api/v1/learning/rbv`, {
      headers: { authorization: `Bearer ${publicToken}` },
    });
    assert.equal(rbvPublic.status, 403);
  });

  it('QA2-04: Late Tugas blocked -> Dispensation approved -> Mahasiswa submits & Dosen grades', async () => {
    // Create Tugas with deadline 1 hour ago
    const pastDeadline = new Date(Date.now() - 3600_000).toISOString();
    const tugasRes = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasAId}/tugas`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenAToken}` },
      body: JSON.stringify({
        sesi_id: sesiAId,
        judul: 'Studi Kasus Kredit QA2',
        instruksi: 'Upload analisis kredit perbankan',
        deadline_at: pastDeadline,
        allow_late: false,
      }),
    });
    assert.equal(tugasRes.status, 201);
    tugasLateId = ((await tugasRes.json()) as { data: { id: string } }).data.id;

    // Mahasiswa tries late submit -> 409 DEADLINE_PASSED
    const lateTry = await fetch(`${baseUrl}/api/v1/learning/tugas/${tugasLateId}/submit`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${mhsToken}` },
      body: JSON.stringify({ file_url: uploadedPdfUrl, file_hash: uploadedPdfHash }),
    });
    assert.equal(lateTry.status, 409);
    const lateJson = (await lateTry.json()) as { error_code: string };
    assert.equal(lateJson.error_code, ERROR_CODES.DEADLINE_PASSED);

    // Mahasiswa requests dispensation
    const dispRes = await fetch(`${baseUrl}/api/v1/dispensations`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${mhsToken}` },
      body: JSON.stringify({
        kelas_id: kelasAId,
        target_type: 'tugas',
        target_id: tugasLateId,
        jenis: 'dinas_kerja',
        alasan: 'Penugasan dinas operasional teller cabang luar kota',
        bukti_url: uploadedPdfUrl,
      }),
    });
    assert.equal(dispRes.status, 201);
    const dispId = ((await dispRes.json()) as { data: { id: string } }).data.id;

    // Dosen A approves with extended_deadline_at tomorrow
    const tomorrow = new Date(Date.now() + 24 * 3600_000).toISOString();
    const revRes = await fetch(`${baseUrl}/api/v1/dispensations/${dispId}/review`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenAToken}` },
      body: JSON.stringify({
        status: 'approved',
        extended_deadline_at: tomorrow,
        catatan_reviewer: 'Disetujui sesuai surat tugas bank',
      }),
    });
    assert.equal(revRes.status, 200);

    // Mahasiswa retries submit -> succeeds 201 with 0 penalty!
    const okSub = await fetch(`${baseUrl}/api/v1/learning/tugas/${tugasLateId}/submit`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${mhsToken}` },
      body: JSON.stringify({ file_url: uploadedPdfUrl, file_hash: uploadedPdfHash }),
    });
    assert.equal(okSub.status, 201);
    const subJson = (await okSub.json()) as {
      data: { id: string; isLate: boolean; penaltyPercent: number };
    };
    assert.equal(subJson.data.isLate, false);
    assert.equal(subJson.data.penaltyPercent, 0);

    // Dosen A grades -> 90
    const gradeRes = await fetch(`${baseUrl}/api/v1/learning/submissions/${subJson.data.id}/grade`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenAToken}` },
      body: JSON.stringify({ status: 'graded', nilai: 90, feedback_dosen: 'Analisis sangat baik' }),
    });
    assert.equal(gradeRes.status, 200);
    const gradeJson = (await gradeRes.json()) as { data: { status: string; nilai: string } };
    assert.equal(gradeJson.data.status, 'graded');
    assert.equal(Number(gradeJson.data.nilai), 90);
  });

  it('QA2-05: Approving Sesi Dispensation (sakit) automatically updates Presensi in DB', async () => {
    const dispRes = await fetch(`${baseUrl}/api/v1/dispensations`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${mhsToken}` },
      body: JSON.stringify({
        kelas_id: kelasAId,
        target_type: 'sesi',
        target_id: sesiAId,
        jenis: 'sakit',
        alasan: 'Rawat jalan dengan surat keterangan dokter',
        bukti_url: uploadedPdfUrl,
      }),
    });
    assert.equal(dispRes.status, 201);
    const dispId = ((await dispRes.json()) as { data: { id: string } }).data.id;

    const revRes = await fetch(`${baseUrl}/api/v1/dispensations/${dispId}/review`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenAToken}` },
      body: JSON.stringify({ status: 'approved' }),
    });
    assert.equal(revRes.status, 200);

    const presensi = await prisma.presensi.findUnique({
      where: { sesiId_mahasiswaId: { sesiId: sesiAId, mahasiswaId: mhsProfileId } },
    });
    assert.ok(presensi);
    assert.equal(presensi.status, 'sakit');
    assert.equal(presensi.sumber, 'dispensasi');
  });
});
