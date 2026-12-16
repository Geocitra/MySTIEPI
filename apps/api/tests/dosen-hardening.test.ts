import 'dotenv/config';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

async function loginAs(baseUrl: string, email: string, password: string): Promise<string> {
  const res = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ identifier: email, password }),
  });
  assert.equal(res.status, 200, `Login gagal untuk ${email}`);
  const body = (await res.json()) as { data: { access_token: string } };
  return body.data.access_token;
}

describe('DOSEN-PHASE-4 - Dosen IDOR, PA Ownership & Finalized Grade Hardening', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let baseUrl = '';
  let dosenAToken = '';
  let dosenBToken = '';
  let prodiId = '';
  let taId = '';
  let mkAId = '';
  let mkBId = '';
  let kelasAId = '';
  let kelasBId = '';
  let sesiBapId = '';
  let enrollmentAId = '';
  let tugasAId = '';
  let submissionAId = '';
  let discussionAId = '';
  let skemaId = '';
  const createdUserIds: string[] = [];
  const createdBankSoalIds: string[] = [];

  before(async () => {
    await prisma.$connect();
    server = http.createServer(createApp());
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    assert.ok(addr && typeof addr === 'object');
    baseUrl = `http://127.0.0.1:${addr.port}/api/v1`;

    const [prodi, ta, skema] = await Promise.all([
      prisma.programStudi.findFirst({ where: { isActive: true } }),
      prisma.tahunAkademik.findFirst(),
      prisma.skemaSertifikasi.findFirst(),
    ]);
    assert.ok(prodi && ta && skema);
    prodiId = prodi.id;
    taId = ta.id;
    skemaId = skema.id;

    const pwHash = await bcrypt.hash('TestPass123!', 10);
    const [uDosenA, uDosenB, uMhs] = await Promise.all([
      prisma.user.create({
        data: {
          email: `dsn.a.${runId}@stiepi.test`,
          passwordHash: pwHash,
          namaLengkap: `Dosen A ${runId}`,
          primaryRole: 'dosen',
          isActive: true,
        },
      }),
      prisma.user.create({
        data: {
          email: `dsn.b.${runId}@stiepi.test`,
          passwordHash: pwHash,
          namaLengkap: `Dosen B ${runId}`,
          primaryRole: 'dosen',
          isActive: true,
        },
      }),
      prisma.user.create({
        data: {
          email: `mhs.dsn.${runId}@stiepi.test`,
          passwordHash: pwHash,
          namaLengkap: `Mhs Dosen ${runId}`,
          primaryRole: 'mahasiswa',
          isActive: true,
        },
      }),
    ]);
    createdUserIds.push(uDosenA.id, uDosenB.id, uMhs.id);

    const [dA, dB] = await Promise.all([
      prisma.dosenProfile.create({
        data: { userId: uDosenA.id, nidn: `DA-${runId}`, prodiId },
      }),
      prisma.dosenProfile.create({
        data: { userId: uDosenB.id, nidn: `DB-${runId}`, prodiId },
      }),
    ]);

    // Student's PA is Dosen B (NOT Dosen A)
    const mhs = await prisma.mahasiswaProfile.create({
      data: {
        userId: uMhs.id,
        nim: `MD-${runId}`,
        prodiId,
        angkatan: 2026,
        dosenPaId: dB.id,
      },
    });

    const [mkA, mkB] = await Promise.all([
      prisma.mataKuliah.create({
        data: {
          prodiId,
          kodeMk: `D4A-${runId}`.toUpperCase(),
          namaMk: `MK Dosen A ${runId}`,
          sks: 3,
          semesterPaket: 1,
        },
      }),
      prisma.mataKuliah.create({
        data: {
          prodiId,
          kodeMk: `D4B-${runId}`.toUpperCase(),
          namaMk: `MK Dosen B ${runId}`,
          sks: 3,
          semesterPaket: 1,
        },
      }),
    ]);
    mkAId = mkA.id;
    mkBId = mkB.id;

    const [kA, kB] = await Promise.all([
      prisma.kelasKuliah.create({
        data: { mataKuliahId: mkAId, tahunAkademikId: taId, dosenId: dA.id, namaKelas: 'A', kuota: 40 },
      }),
      prisma.kelasKuliah.create({
        data: { mataKuliahId: mkBId, tahunAkademikId: taId, dosenId: dB.id, namaKelas: 'B', kuota: 40 },
      }),
    ]);
    kelasAId = kA.id;
    kelasBId = kB.id;

    const sesiBap = await prisma.sesiKuliah.create({
      data: {
        kelasId: kelasAId,
        pertemuanKe: 1,
        judul: 'Sesi dengan BAP',
        bapSummary: 'Sudah diisi BAP pertemuan 1',
        bapRecordedAt: new Date(),
      },
    });
    sesiBapId = sesiBap.id;

    // Draft enrollment on Dosen A's class (but PA is Dosen B!)
    const enr = await prisma.enrollment.create({
      data: { mahasiswaId: mhs.id, kelasId: kelasAId, status: 'draft' },
    });
    enrollmentAId = enr.id;

    const tugas = await prisma.tugas.create({
      data: {
        kelasId: kelasAId,
        judul: 'Tugas Final Lock Test',
        instruksi: 'Upload',
        deadlineAt: new Date(Date.now() + 86_400_000),
      },
    });
    tugasAId = tugas.id;

    const sub = await prisma.tugasSubmission.create({
      data: {
        tugasId: tugasAId,
        mahasiswaId: mhs.id,
        fileUrl: '/api/v1/storage/files/tugas/test.pdf',
        fileHash: 'a'.repeat(64),
        status: 'submitted',
      },
    });
    submissionAId = sub.id;

    const disc = await prisma.discussion.create({
      data: { kelasId: kelasAId, nama: 'Forum Sesi 1', tipe: 'forum_sesi' },
    });
    discussionAId = disc.id;

    // Finalize NilaiAkhir on enrollmentAId
    await prisma.nilaiAkhir.create({
      data: {
        enrollmentId: enrollmentAId,
        skorPresensi: 90,
        skorDiskusi: 90,
        skorTugas: 90,
        skorUts: 85,
        skorUas: 85,
        skorTotal: 88,
        nilaiHuruf: 'A',
        bobotMutu: 4.0,
        isLulus: true,
        isFinalized: true,
        finalizedAt: new Date(),
      },
    });

    [dosenAToken, dosenBToken] = await Promise.all([
      loginAs(baseUrl, uDosenA.email, 'TestPass123!'),
      loginAs(baseUrl, uDosenB.email, 'TestPass123!'),
    ]);
  });

  after(async () => {
    try {
      if (createdBankSoalIds.length > 0) {
        await prisma.bankSoal.deleteMany({ where: { id: { in: createdBankSoalIds } } });
      }
      if (enrollmentAId) {
        await prisma.forumScore.deleteMany({ where: { enrollmentId: enrollmentAId } });
        await prisma.nilaiAkhir.deleteMany({ where: { enrollmentId: enrollmentAId } });
        await prisma.enrollment.deleteMany({ where: { id: enrollmentAId } });
      }
      if (discussionAId) await prisma.discussion.deleteMany({ where: { id: discussionAId } });
      if (submissionAId) await prisma.tugasSubmission.deleteMany({ where: { id: submissionAId } });
      if (tugasAId) await prisma.tugas.deleteMany({ where: { id: tugasAId } });
      if (sesiBapId) await prisma.sesiKuliah.deleteMany({ where: { id: sesiBapId } });
      if (kelasAId || kelasBId) {
        await prisma.kelasKuliah.deleteMany({ where: { id: { in: [kelasAId, kelasBId].filter(Boolean) } } });
      }
      if (mkAId || mkBId) {
        await prisma.mataKuliah.deleteMany({ where: { id: { in: [mkAId, mkBId].filter(Boolean) } } });
      }
      if (createdUserIds.length > 0) {
        await prisma.activityLog.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.mahasiswaProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.dosenProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
      }
    } finally {
      server.closeAllConnections?.();
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await prisma.$disconnect();
    }
  });

  it('DSN-CRIT-01/02: blocks dosen from reading/creating BankSoal for LSP skema or unowned MK, allows own MK', async () => {
    const readLsp = await fetch(`${baseUrl}/exams/bank-soal?skema_id=${skemaId}`, {
      headers: { Authorization: `Bearer ${dosenAToken}` },
    });
    assert.equal(readLsp.status, 403);

    const readOtherMk = await fetch(`${baseUrl}/exams/bank-soal?mata_kuliah_id=${mkBId}`, {
      headers: { Authorization: `Bearer ${dosenAToken}` },
    });
    assert.equal(readOtherMk.status, 403);

    const createOtherMk = await fetch(`${baseUrl}/exams/bank-soal`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${dosenAToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mata_kuliah_id: mkBId,
        tipe: 'pg',
        pertanyaan: 'Soal ilegal lintas dosen',
        opsi_json: { A: '1', B: '2' },
        kunci_jawaban: 'A',
        bobot_poin: 10,
      }),
    });
    assert.equal(createOtherMk.status, 403);

    const createOwnMk = await fetch(`${baseUrl}/exams/bank-soal`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${dosenAToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mata_kuliah_id: mkAId,
        tipe: 'pg',
        pertanyaan: 'Soal sah MK sendiri',
        opsi_json: { A: '1', B: '2' },
        kunci_jawaban: 'A',
        bobot_poin: 10,
      }),
    });
    assert.equal(createOwnMk.status, 201);
    const createdSoal = (await createOwnMk.json()) as { data: { id: string } };
    createdBankSoalIds.push(createdSoal.data.id);

    const readOwnMk = await fetch(`${baseUrl}/exams/bank-soal?mata_kuliah_id=${mkAId}`, {
      headers: { Authorization: `Bearer ${dosenAToken}` },
    });
    assert.equal(readOwnMk.status, 200);
  });

  it('DSN-HIGH-01 & DSN-MED-03: restricts KRS approval to PA only and scopes GET /academic/kelas for dosen', async () => {
    // Dosen A teaches kelasA, but is NOT student's PA (Dosen B is PA) -> 403
    const nonPaApprove = await fetch(`${baseUrl}/academic/krs/${enrollmentAId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${dosenAToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'approved' }),
    });
    assert.equal(nonPaApprove.status, 403);

    // Dosen B IS student's PA -> 200
    const paApprove = await fetch(`${baseUrl}/academic/krs/${enrollmentAId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${dosenBToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'approved' }),
    });
    assert.equal(paApprove.status, 200);

    // GET /academic/kelas for Dosen A returns only kelasA (not kelasB)
    const kelasRes = await fetch(`${baseUrl}/academic/kelas`, {
      headers: { Authorization: `Bearer ${dosenAToken}` },
    });
    assert.equal(kelasRes.status, 200);
    const kelasJson = (await kelasRes.json()) as { data: Array<{ id: string }> };
    assert.equal(kelasJson.data.some((k) => k.id === kelasAId), true);
    assert.equal(kelasJson.data.some((k) => k.id === kelasBId), false);
  });

  it('DSN-MED-02 & Finalized Grade Guard: blocks deleting BAP session and mutating finalized tugas/forum scores', async () => {
    const delBap = await fetch(`${baseUrl}/learning/sesi/${sesiBapId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${dosenAToken}` },
    });
    assert.equal(delBap.status, 409);

    const gradeTugas = await fetch(`${baseUrl}/learning/submissions/${submissionAId}/grade`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${dosenAToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'graded', nilai: 75 }),
    });
    assert.equal(gradeTugas.status, 409);

    const scoreForum = await fetch(
      `${baseUrl}/grading/kelas/${kelasAId}/discussions/${discussionAId}/scores`,
      {
        method: 'PUT',
        headers: { Authorization: `Bearer ${dosenAToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ scores: [{ enrollment_id: enrollmentAId, nilai: 80 }] }),
      }
    );
    assert.equal(scoreForum.status, 409);
  });
});
