import 'dotenv/config';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { env } from '../src/config/env.js';

describe('Tahap 3 - Live E2E Evaluasi, Dispensasi Tugas, LiveSession Fallback & Yudisium Terpadu', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let baseUrl = '';
  let adminToken = '';
  let dosenToken = '';
  let mhsToken = '';

  let prodiMnjId = '';
  let previousActiveTaId: string | null = null;

  const createdUserIds: string[] = [];
  const createdTaIds: string[] = [];
  const createdMkIds: string[] = [];
  const createdKelasIds: string[] = [];
  const createdSkemaIds: string[] = [];

  let dosenProfileId = '';
  let mhsUserId = '';
  let mhsProfileId = '';
  let taId = '';
  let mkId = '';
  let mkExtraId = '';
  let kelasId = '';
  let kelasExtraId = '';
  let enrollmentId = '';
  let enrollmentExtraId = '';

  const mhsNim = `T3M-${runId}`;

  before(async () => {
    try {
      await prisma.$connect();
      server = http.createServer(createApp());
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
      const addr = server.address();
      assert.ok(addr && typeof addr !== 'string');
      baseUrl = `http://127.0.0.1:${addr.port}`;

      const [mnj, prevTa] = await Promise.all([
        prisma.programStudi.findUnique({ where: { kodeProdi: 'MNJ' } }),
        prisma.tahunAkademik.findFirst({ where: { isActive: true }, select: { id: true } }),
      ]);
      assert.ok(mnj, 'Seed Prodi MNJ harus ada di DB');
      prodiMnjId = mnj.id;
      previousActiveTaId = prevTa?.id ?? null;

      const admLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          identifier: 'biro.akademik@stiepi.ac.id',
          password: 'AdminStiepi2026!',
        }),
      });
      assert.equal(admLogin.status, 200);
      adminToken = ((await admLogin.json()) as { data: { access_token: string } }).data
        .access_token;

      const dosenRes = await fetch(`${baseUrl}/api/v1/users/dosen`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          nama_lengkap: `Dosen T3 ${runId}`,
          email: `dosen.t3.${runId}@qa.mystiepi.test`,
          password: 'Password123!',
          nidn: `NIDNT3-${runId}`,
          prodi_id: prodiMnjId,
          is_asesor: false,
          primary_role: 'dosen',
        }),
      });
      assert.equal(dosenRes.status, 201);
      const dosenBody = (await dosenRes.json()) as {
        data: { user: { id: string }; profile: { id: string } };
      };
      createdUserIds.push(dosenBody.data.user.id);
      dosenProfileId = dosenBody.data.profile.id;

      const mhsRes = await fetch(`${baseUrl}/api/v1/users/mahasiswa`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          nama_lengkap: `Mahasiswa T3 ${runId}`,
          email: `mhs.t3.${runId}@qa.mystiepi.test`,
          password: 'Password123!',
          nim: mhsNim,
          prodi_id: prodiMnjId,
          angkatan: 2026,
          dosen_pa_id: dosenProfileId,
        }),
      });
      assert.equal(mhsRes.status, 201);
      const mhsBody = (await mhsRes.json()) as {
        data: { user: { id: string }; profile: { id: string } };
      };
      mhsUserId = mhsBody.data.user.id;
      mhsProfileId = mhsBody.data.profile.id;
      createdUserIds.push(mhsUserId);

      const [dosenLogin, mhsLogin] = await Promise.all([
        fetch(`${baseUrl}/api/v1/auth/login`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            identifier: `dosen.t3.${runId}@qa.mystiepi.test`,
            password: 'Password123!',
          }),
        }),
        fetch(`${baseUrl}/api/v1/auth/login`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            identifier: mhsNim,
            password: 'Password123!',
          }),
        }),
      ]);
      assert.equal(dosenLogin.status, 200);
      assert.equal(mhsLogin.status, 200);
      dosenToken = ((await dosenLogin.json()) as { data: { access_token: string } }).data
        .access_token;
      mhsToken = ((await mhsLogin.json()) as { data: { access_token: string } }).data.access_token;

      const randKode = String(Math.floor(70000 + Math.random() * 9000));
      const taRes = await fetch(`${baseUrl}/api/v1/academic/tahun-akademik`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          kode: randKode,
          nama: `Masa T3 ${runId}`,
          is_active: true,
          krs_start_at: new Date(Date.now() - 86400_000).toISOString(),
          krs_end_at: new Date(Date.now() + 86400_000 * 7).toISOString(),
        }),
      });
      assert.equal(taRes.status, 201);
      taId = ((await taRes.json()) as { data: { id: string } }).data.id;
      createdTaIds.push(taId);

      const [mkRes, mkExtraRes] = await Promise.all([
        fetch(`${baseUrl}/api/v1/academic/mata-kuliah`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({
            prodi_id: prodiMnjId,
            kode_mk: `T3-${runId}`,
            nama_mk: 'Analisis Risiko T3',
            sks: 6,
            semester_paket: 1,
          }),
        }),
        fetch(`${baseUrl}/api/v1/academic/mata-kuliah`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({
            prodi_id: prodiMnjId,
            kode_mk: `T3X-${runId}`,
            nama_mk: 'Audit Bisnis Lanjut T3',
            sks: 3,
            semester_paket: 1,
          }),
        }),
      ]);
      assert.equal(mkRes.status, 201);
      assert.equal(mkExtraRes.status, 201);
      mkId = ((await mkRes.json()) as { data: { id: string } }).data.id;
      mkExtraId = ((await mkExtraRes.json()) as { data: { id: string } }).data.id;
      createdMkIds.push(mkId, mkExtraId);

      const [kelasRes, kelasExtraRes] = await Promise.all([
        fetch(`${baseUrl}/api/v1/academic/kelas`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({
            mata_kuliah_id: mkId,
            tahun_akademik_id: taId,
            dosen_id: dosenProfileId,
            nama_kelas: 'A',
            kuota: 30,
            bobot_presensi: 20,
            bobot_tugas: 30,
            bobot_uts: 25,
            bobot_uas: 25,
          }),
        }),
        fetch(`${baseUrl}/api/v1/academic/kelas`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({
            mata_kuliah_id: mkExtraId,
            tahun_akademik_id: taId,
            dosen_id: dosenProfileId,
            nama_kelas: 'B',
            kuota: 30,
            bobot_presensi: 20,
            bobot_tugas: 30,
            bobot_uts: 25,
            bobot_uas: 25,
          }),
        }),
      ]);
      assert.equal(kelasRes.status, 201);
      assert.equal(kelasExtraRes.status, 201);
      kelasId = ((await kelasRes.json()) as { data: { id: string } }).data.id;
      kelasExtraId = ((await kelasExtraRes.json()) as { data: { id: string } }).data.id;
      createdKelasIds.push(kelasId, kelasExtraId);

      const [enrollRes, enrollExtraRes] = await Promise.all([
        fetch(`${baseUrl}/api/v1/academic/krs/enroll`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ kelas_id: kelasId, mahasiswa_id: mhsProfileId }),
        }),
        fetch(`${baseUrl}/api/v1/academic/krs/enroll`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ kelas_id: kelasExtraId, mahasiswa_id: mhsProfileId }),
        }),
      ]);
      assert.equal(enrollRes.status, 201);
      assert.equal(enrollExtraRes.status, 201);
      enrollmentId = ((await enrollRes.json()) as { data: { id: string } }).data.id;
      enrollmentExtraId = ((await enrollExtraRes.json()) as { data: { id: string } }).data.id;

      const actRes = await fetch(`${baseUrl}/api/v1/academic/krs/${enrollmentId}/activate-tuton`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${mhsToken}` },
      });
      assert.equal(actRes.status, 200);
    } catch (err) {
      console.error('[tahap3-eval-yudisium.e2e before error]', err);
      throw err;
    }
  });

  after(async () => {
    try {
      if (previousActiveTaId) {
        await prisma.tahunAkademik.update({
          where: { id: previousActiveTaId },
          data: { isActive: true },
        });
      }
      if (createdUserIds.length > 0) {
        await prisma.certificate.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.sertifikasiEnrollment.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.transaction.deleteMany({ where: { userId: { in: createdUserIds } } });
      }
      if (createdSkemaIds.length > 0) {
        await prisma.skemaSertifikasi.deleteMany({ where: { id: { in: createdSkemaIds } } });
      }
      if (createdKelasIds.length > 0) {
        await prisma.examAttempt.deleteMany({
          where: { exam: { kelasId: { in: createdKelasIds } } },
        });
        await prisma.exam.deleteMany({ where: { kelasId: { in: createdKelasIds } } });
        await prisma.liveSession.deleteMany({ where: { kelasId: { in: createdKelasIds } } });
        await prisma.izinDispensasi.deleteMany({ where: { kelasId: { in: createdKelasIds } } });
        await prisma.presensi.deleteMany({
          where: { sesi: { kelasId: { in: createdKelasIds } } },
        });
        await prisma.tugasSubmission.deleteMany({
          where: { tugas: { kelasId: { in: createdKelasIds } } },
        });
        await prisma.tugas.deleteMany({ where: { kelasId: { in: createdKelasIds } } });
        await prisma.chatMessage.deleteMany({
          where: { discussion: { kelasId: { in: createdKelasIds } } },
        });
        await prisma.discussion.deleteMany({ where: { kelasId: { in: createdKelasIds } } });
        await prisma.sesiKuliah.deleteMany({ where: { kelasId: { in: createdKelasIds } } });
        await prisma.nilaiAkhir.deleteMany({
          where: { enrollment: { kelasId: { in: createdKelasIds } } },
        });
        await prisma.enrollment.deleteMany({ where: { kelasId: { in: createdKelasIds } } });
        await prisma.kelasKuliah.deleteMany({ where: { id: { in: createdKelasIds } } });
      }
      if (createdMkIds.length > 0) {
        await prisma.bankSoal.deleteMany({ where: { mataKuliahId: { in: createdMkIds } } });
        await prisma.mataKuliah.deleteMany({ where: { id: { in: createdMkIds } } });
      }
      if (createdTaIds.length > 0) {
        await prisma.tahunAkademik.deleteMany({ where: { id: { in: createdTaIds } } });
      }
      if (createdUserIds.length > 0) {
        await prisma.activityLog.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.refreshToken.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.mahasiswaProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.dosenProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
      }
    } finally {
      if (server) {
        server.closeAllConnections?.();
        await new Promise<void>((resolve, reject) =>
          server.close((err) => (err ? reject(err) : resolve()))
        );
      }
      await prisma.$disconnect();
    }
  });

  it('T3-01 (BL-06): Enforces extended_deadline_at on approved tugas dispensations and unlocks late submit', async () => {
    const pastDeadline = new Date(Date.now() - 3600_000 * 24);
    const tugasRes = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/tugas`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${dosenToken}`,
      },
      body: JSON.stringify({
        judul: `Tugas Disp ${runId}`,
        instruksi: 'Kumpulkan laporan analisis risiko.',
        deadline_at: pastDeadline.toISOString(),
        allow_late: false,
      }),
    });
    assert.equal(tugasRes.status, 201);
    const tugasId = ((await tugasRes.json()) as { data: { id: string } }).data.id;

    // Student blocked without dispensation
    const blockedSubmit = await fetch(`${baseUrl}/api/v1/learning/tugas/${tugasId}/submit`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${mhsToken}`,
      },
      body: JSON.stringify({
        file_url: 'https://example.com/tugas-late.pdf',
        file_hash: 'a'.repeat(64),
      }),
    });
    assert.equal(blockedSubmit.status, 409);

    // Student submits dispensation for tugas
    const dispRes = await fetch(`${baseUrl}/api/v1/dispensations`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${mhsToken}`,
      },
      body: JSON.stringify({
        kelas_id: kelasId,
        target_type: 'tugas',
        target_id: tugasId,
        jenis: 'sakit',
        alasan: 'Rawat inap rumah sakit selama 2 hari',
        bukti_url: 'https://example.com/surat-dokter.pdf',
      }),
    });
    assert.equal(dispRes.status, 201);
    const dispId = ((await dispRes.json()) as { data: { id: string } }).data.id;

    // Lecturer list includes target_judul & target_deadline_at
    const listDisp = await fetch(`${baseUrl}/api/v1/dispensations/kelas/${kelasId}`, {
      headers: { authorization: `Bearer ${dosenToken}` },
    });
    assert.equal(listDisp.status, 200);
    const listData = (
      (await listDisp.json()) as {
        data: Array<{ id: string; target_judul: string | null; target_deadline_at: string | null }>;
      }
    ).data;
    const foundDisp = listData.find((d) => d.id === dispId);
    assert.ok(foundDisp);
    assert.equal(foundDisp.target_judul, `Tugas Disp ${runId}`);
    assert.ok(foundDisp.target_deadline_at);

    // Approve without extended_deadline_at -> 400 VALIDATION_ERROR
    const badMissing = await fetch(`${baseUrl}/api/v1/dispensations/${dispId}/review`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${dosenToken}`,
      },
      body: JSON.stringify({ status: 'approved' }),
    });
    assert.equal(badMissing.status, 400);

    // Approve with extended_deadline_at <= tugas.deadlineAt -> 400
    const badEarlier = await fetch(`${baseUrl}/api/v1/dispensations/${dispId}/review`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${dosenToken}`,
      },
      body: JSON.stringify({
        status: 'approved',
        target_type: 'tugas',
        extended_deadline_at: new Date(pastDeadline.getTime() - 1000).toISOString(),
      }),
    });
    assert.equal(badEarlier.status, 400);

    // Approve with valid future extended_deadline_at -> 200 & unlocks late submit
    const validFuture = new Date(Date.now() + 86400_000 * 2).toISOString();
    const okReview = await fetch(`${baseUrl}/api/v1/dispensations/${dispId}/review`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${dosenToken}`,
      },
      body: JSON.stringify({
        status: 'approved',
        target_type: 'tugas',
        extended_deadline_at: validFuture,
      }),
    });
    assert.equal(okReview.status, 200);

    const allowedSubmit = await fetch(`${baseUrl}/api/v1/learning/tugas/${tugasId}/submit`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${mhsToken}`,
      },
      body: JSON.stringify({
        file_url: 'https://example.com/tugas-dispensasi.pdf',
        file_hash: 'b'.repeat(64),
      }),
    });
    assert.equal(allowedSubmit.status, 201);
  });

  it('T3-02 (BL-07): Soft-archives referenced BankSoal, physically deletes unused BankSoal, and evaluates block_uas strictly on open sessions', async () => {
    // 1. Create 2 sessions: Sesi 1 (already unlocked, attended) & Sesi 2 (future unlock, unattended)
    const sesi1Res = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/sesi`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${dosenToken}`,
      },
      body: JSON.stringify({
        pertemuan_ke: 1,
        judul: 'Sesi 1 Terbuka',
        delivery_mode: 'ONLINE_ASYNC',
        unlock_at: new Date(Date.now() - 3600_000 * 2).toISOString(),
        lock_at: new Date(Date.now() + 3600_000 * 24).toISOString(),
      }),
    });
    const sesi2Res = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/sesi`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${dosenToken}`,
      },
      body: JSON.stringify({
        pertemuan_ke: 2,
        judul: 'Sesi 2 Masa Depan',
        delivery_mode: 'ONLINE_ASYNC',
        unlock_at: new Date(Date.now() + 86400_000 * 7).toISOString(),
        lock_at: new Date(Date.now() + 86400_000 * 14).toISOString(),
      }),
    });
    assert.equal(sesi1Res.status, 201);
    assert.equal(sesi2Res.status, 201);
    const sesi1Id = ((await sesi1Res.json()) as { data: { id: string } }).data.id;

    // Student attends ONLY Sesi 1 (so 1/1 running session = 100%, even though total sesi = 2 = 50%!)
    const hadirRes = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/presensi`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${mhsToken}`,
      },
      body: JSON.stringify({ sesi_id: sesi1Id }),
    });
    assert.equal(hadirRes.status, 200);

    // Create 2 BankSoal: soalUsed and soalUnused
    const [s1Res, s2Res] = await Promise.all([
      fetch(`${baseUrl}/api/v1/exams/bank-soal`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${dosenToken}`,
        },
        body: JSON.stringify({
          mata_kuliah_id: mkId,
          tipe: 'pg',
          pertanyaan: `Soal dipakai ujian ${runId}?`,
          opsi_json: { A: 'Benar', B: 'Salah' },
          kunci_jawaban: 'A',
          bobot_poin: 10,
        }),
      }),
      fetch(`${baseUrl}/api/v1/exams/bank-soal`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${dosenToken}`,
        },
        body: JSON.stringify({
          mata_kuliah_id: mkId,
          tipe: 'pg',
          pertanyaan: `Soal belum pernah dipakai ${runId}?`,
          opsi_json: { A: 'Ya', B: 'Tidak' },
          kunci_jawaban: 'A',
          bobot_poin: 10,
        }),
      }),
    ]);
    assert.equal(s1Res.status, 201);
    assert.equal(s2Res.status, 201);
    const soalUsedId = ((await s1Res.json()) as { data: { id: string } }).data.id;
    const soalUnusedId = ((await s2Res.json()) as { data: { id: string } }).data.id;

    // Delete unused question -> physically deleted
    const delUnused = await fetch(`${baseUrl}/api/v1/exams/bank-soal/${soalUnusedId}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${dosenToken}` },
    });
    assert.equal(delUnused.status, 200);
    const delUnusedBody = (await delUnused.json()) as {
      data: { deleted: boolean; archived: boolean };
    };
    assert.equal(delUnusedBody.data.deleted, true);
    assert.equal(delUnusedBody.data.archived, false);

    // Create UAS (jumlah_soal: 1, only soalUsedId remains active)
    const uasRes = await fetch(`${baseUrl}/api/v1/exams`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${dosenToken}`,
      },
      body: JSON.stringify({
        kelas_id: kelasId,
        jenis: 'uas',
        judul: `UAS T3 ${runId}`,
        window_start: new Date(Date.now() - 3600_000).toISOString(),
        window_end: new Date(Date.now() + 3600_000 * 3).toISOString(),
        durasi_menit: 60,
        jumlah_soal: 1,
      }),
    });
    assert.equal(uasRes.status, 201);
    const uasId = ((await uasRes.json()) as { data: { id: string } }).data.id;

    // Student overview must report 100% attendance (1 running session, 2 total sessions) & eligible
    const ovRes = await fetch(`${baseUrl}/api/v1/academic/student/overview`, {
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(ovRes.status, 200);
    const ovBody = (
      (await ovRes.json()) as {
        data: {
          exams: Array<{
            id: string;
            attendance_percent: number;
            running_sessions_count: number;
            total_sessions_count: number;
            eligible_by_attendance: boolean;
          }>;
        };
      }
    ).data;
    const uasOv = ovBody.exams.find((e) => e.id === uasId);
    assert.ok(uasOv);
    assert.equal(uasOv.running_sessions_count, 1);
    assert.equal(uasOv.total_sessions_count, 2);
    assert.equal(uasOv.attendance_percent, 100);
    assert.equal(uasOv.eligible_by_attendance, true);

    // Presensi summary & lecturer matrix also expose running vs total semester transparently
    const [myPresensiRes, matrixRes] = await Promise.all([
      fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/presensi/me`, {
        headers: { authorization: `Bearer ${mhsToken}` },
      }),
      fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/presensi-matrix`, {
        headers: { authorization: `Bearer ${dosenToken}` },
      }),
    ]);
    assert.equal(myPresensiRes.status, 200);
    assert.equal(matrixRes.status, 200);
    const myPresensi = (
      (await myPresensiRes.json()) as {
        data: {
          total_sesi: number;
          running_sesi_count: number;
          attendance_percent: number;
          running_attendance_percent: number;
        };
      }
    ).data;
    assert.equal(myPresensi.total_sesi, 2);
    assert.equal(myPresensi.running_sesi_count, 1);
    assert.equal(myPresensi.attendance_percent, 50);
    assert.equal(myPresensi.running_attendance_percent, 100);

    const matrix = (
      (await matrixRes.json()) as {
        data: {
          class_summary: { total_sesi: number; running_sesi: number; below_threshold_count: number };
          students: Array<{
            attendance_percent: number;
            running_attendance_percent: number;
            eligible_uas: boolean;
          }>;
        };
      }
    ).data;
    assert.equal(matrix.class_summary.total_sesi, 2);
    assert.equal(matrix.class_summary.running_sesi, 1);
    assert.equal(matrix.class_summary.below_threshold_count, 0);
    assert.equal(matrix.students[0]?.running_attendance_percent, 100);
    assert.equal(matrix.students[0]?.eligible_uas, true);

    // Student starts UAS -> must SUCCEED (not blocked by future session 2!)
    const startUas = await fetch(`${baseUrl}/api/v1/exams/${uasId}/start`, {
      method: 'POST',
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(startUas.status, 201);

    // Now delete soalUsedId -> must SOFT-ARCHIVE (archived: true, deleted: false)
    const delUsed = await fetch(`${baseUrl}/api/v1/exams/bank-soal/${soalUsedId}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${dosenToken}` },
    });
    assert.equal(delUsed.status, 200);
    const delUsedBody = (await delUsed.json()) as {
      data: { deleted: boolean; archived: boolean };
    };
    assert.equal(delUsedBody.data.deleted, false);
    assert.equal(delUsedBody.data.archived, true);

    // Active listBankSoals hides archived questions
    const activeBank = await fetch(`${baseUrl}/api/v1/exams/bank-soal?mata_kuliah_id=${mkId}`, {
      headers: { authorization: `Bearer ${dosenToken}` },
    });
    assert.equal(activeBank.status, 200);
    const activeBankData = ((await activeBank.json()) as { data: Array<{ id: string }> }).data;
    assert.equal(activeBankData.some((s) => s.id === soalUsedId), false);
  });

  it('T3-03 (BL-08): LiveSession falls back cleanly to external_join_url when LiveKit env is unconfigured and returns 503 when neither is available', async () => {
    const prevKey = env.LIVEKIT_API_KEY;
    const prevSecret = env.LIVEKIT_API_SECRET;
    const prevUrl = env.LIVEKIT_URL;
    (env as { LIVEKIT_API_KEY?: string }).LIVEKIT_API_KEY = undefined;
    (env as { LIVEKIT_API_SECRET?: string }).LIVEKIT_API_SECRET = undefined;
    (env as { LIVEKIT_URL?: string }).LIVEKIT_URL = undefined;

    try {
      const sesiRes = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/sesi`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${dosenToken}`,
        },
        body: JSON.stringify({
          pertemuan_ke: 3,
          judul: 'Sesi 3 Webinar',
          delivery_mode: 'ONLINE_SYNC',
        }),
      });
      assert.equal(sesiRes.status, 201);
      const sesi3Id = ((await sesiRes.json()) as { data: { id: string } }).data.id;

      // 1. LiveSession WITHOUT external_join_url -> join returns 503
      const noExtRes = await fetch(`${baseUrl}/api/v1/live-sessions/kelas/${kelasId}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${dosenToken}`,
        },
        body: JSON.stringify({
          sesi_id: sesi3Id,
          judul: 'Live Tanpa Fallback',
          scheduled_at: new Date().toISOString(),
        }),
      });
      assert.equal(noExtRes.status, 201);
      const noExtId = ((await noExtRes.json()) as { data: { id: string } }).data.id;

      const joinFail = await fetch(`${baseUrl}/api/v1/live-sessions/${noExtId}/join`, {
        method: 'POST',
        headers: { authorization: `Bearer ${mhsToken}` },
      });
      assert.equal(joinFail.status, 503);

      // 2. LiveSession WITH external_join_url -> join succeeds with mode: 'external' & auto-records attendance
      const extUrl = 'https://meet.google.com/stiepi-t3-fallback';
      const withExtRes = await fetch(`${baseUrl}/api/v1/live-sessions/kelas/${kelasId}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${dosenToken}`,
        },
        body: JSON.stringify({
          sesi_id: sesi3Id,
          judul: 'Live Dengan Google Meet',
          scheduled_at: new Date().toISOString(),
          external_join_url: extUrl,
        }),
      });
      assert.equal(withExtRes.status, 201);
      const withExtId = ((await withExtRes.json()) as { data: { id: string } }).data.id;

      const joinOk = await fetch(`${baseUrl}/api/v1/live-sessions/${withExtId}/join`, {
        method: 'POST',
        headers: { authorization: `Bearer ${mhsToken}` },
      });
      assert.equal(joinOk.status, 200);
      const joinData = (
        (await joinOk.json()) as {
          data: { mode: string; external_join_url: string | null; token: string | null };
        }
      ).data;
      assert.equal(joinData.mode, 'external');
      assert.equal(joinData.external_join_url, extUrl);
      assert.equal(joinData.token, null);

      const presensiRow = await prisma.presensi.findUnique({
        where: { sesiId_mahasiswaId: { sesiId: sesi3Id, mahasiswaId: mhsProfileId } },
      });
      assert.ok(presensiRow);
      assert.equal(presensiRow.status, 'hadir');
    } finally {
      (env as { LIVEKIT_API_KEY?: string }).LIVEKIT_API_KEY = prevKey;
      (env as { LIVEKIT_API_SECRET?: string }).LIVEKIT_API_SECRET = prevSecret;
      (env as { LIVEKIT_URL?: string }).LIVEKIT_URL = prevUrl;
    }
  });

  it('T3-04 (BL-09): Evaluates Yudisium graduation readiness cleanly including SKS, IPK, unresolved MK, Four Assets certs & TUITION bills', async () => {
    // Prepare pending TUITION bill + finalized failing grade on extra class -> check blocking_reasons
    await prisma.transaction.create({
      data: {
        orderId: `SPP-T3-${runId}`,
        userId: mhsUserId,
        itemType: 'TUITION',
        itemId: kelasId,
        billingTitle: 'SPP Semester 1 T3',
        amount: 2500000,
        status: 'pending',
      },
    });

    const upsertFail = await fetch(
      `${baseUrl}/api/v1/grading/enrollments/${enrollmentExtraId}/nilai`,
      {
        method: 'PUT',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${dosenToken}`,
        },
        body: JSON.stringify({
          skor_presensi: 20,
          skor_tugas: 20,
          skor_uts: 20,
          skor_uas: 20,
        }),
      }
    );
    assert.equal(upsertFail.status, 200);
    const failNilaiId = ((await upsertFail.json()) as { data: { id: string } }).data.id;
    const finFail = await fetch(`${baseUrl}/api/v1/grading/nilai/${failNilaiId}/finalize`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${dosenToken}` },
    });
    assert.equal(finFail.status, 200);

    const blockedRes = await fetch(`${baseUrl}/api/v1/grading/graduation-readiness/me`, {
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(blockedRes.status, 200);
    const blocked = (
      (await blockedRes.json()) as {
        data: {
          eligible_for_graduation: boolean;
          criteria: {
            sks: { met: boolean };
            ipk: { met: boolean };
            no_failing_grades: { met: boolean; unresolved_courses: Array<{ kode_mk: string }> };
            four_assets_certificates: { met: boolean };
            tuition_clear: { met: boolean; pending_count: number };
          };
          blocking_reasons: string[];
        };
      }
    ).data;

    assert.equal(blocked.eligible_for_graduation, false);
    assert.equal(blocked.criteria.sks.met, false);
    assert.equal(blocked.criteria.no_failing_grades.met, false);
    assert.equal(blocked.criteria.four_assets_certificates.met, false);
    assert.equal(blocked.criteria.tuition_clear.met, false);
    assert.equal(blocked.criteria.tuition_clear.pending_count, 1);

    // Now resolve all criteria:
    // 1. Set main MK SKS so combined passed SKS reaches 144 (141 + 3 = 144) & pass both MK -> ipk >= 2.00, sks >= 144, no unresolved failing MK
    await prisma.mataKuliah.update({ where: { id: mkId }, data: { sks: 141 } });
    const upsertPass = await fetch(`${baseUrl}/api/v1/grading/enrollments/${enrollmentId}/nilai`, {
      method: 'PUT',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${dosenToken}`,
      },
      body: JSON.stringify({
        skor_presensi: 95,
        skor_tugas: 95,
        skor_uts: 92,
        skor_uas: 94,
      }),
    });
    assert.equal(upsertPass.status, 200);
    const passNilaiId = ((await upsertPass.json()) as { data: { id: string } }).data.id;
    const finPass = await fetch(`${baseUrl}/api/v1/grading/nilai/${passNilaiId}/finalize`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${dosenToken}` },
    });
    assert.equal(finPass.status, 200);

    // Retake pass extra MK via reopen + update
    await prisma.nilaiAkhir.update({
      where: { id: failNilaiId },
      data: {
        skorPresensi: 90,
        skorTugas: 90,
        skorUts: 90,
        skorUas: 90,
        skorTotal: 90,
        nilaiHuruf: 'A',
        bobotMutu: 4.0,
        isLulus: true,
      },
    });

    // 2. Pay tuition
    await prisma.transaction.updateMany({
      where: { userId: mhsUserId, itemType: 'TUITION' },
      data: { status: 'settlement', paidAt: new Date() },
    });

    // 3. Issue 2 counted Four Assets certificates
    const [sk1, sk2] = await Promise.all([
      prisma.skemaSertifikasi.create({
        data: {
          kodeSkema: `T3S1-${runId}`,
          namaSkema: 'LSP Teller T3',
          academyCategory: 'FINANCE_ACCOUNTING',
          certificateType: 'BNSP_COMPETENCY',
          issuerName: 'LSP',
          durasiMenit: 60,
          passingGrade: 70,
          isPublished: true,
          isCountedForGraduation: true,
        },
      }),
      prisma.skemaSertifikasi.create({
        data: {
          kodeSkema: `T3S2-${runId}`,
          namaSkema: 'English T3',
          academyCategory: 'LANGUAGE_COMM',
          certificateType: 'COURSE_COMPLETION',
          issuerName: 'STIEPI',
          durasiMenit: 60,
          passingGrade: 70,
          isPublished: true,
          isCountedForGraduation: true,
        },
      }),
    ]);
    createdSkemaIds.push(sk1.id, sk2.id);

    await prisma.certificate.createMany({
      data: [
        {
          nomorSertifikat: `CERT-T3A-${runId}`,
          userId: mhsUserId,
          skemaId: sk1.id,
          certificateType: 'BNSP_COMPETENCY',
          issuerName: 'LSP',
          verificationToken: crypto.randomUUID(),
          pdfUrl: 'https://example.com/c1.pdf',
        },
        {
          nomorSertifikat: `CERT-T3B-${runId}`,
          userId: mhsUserId,
          skemaId: sk2.id,
          certificateType: 'COURSE_COMPLETION',
          issuerName: 'STIEPI',
          verificationToken: crypto.randomUUID(),
          pdfUrl: 'https://example.com/c2.pdf',
        },
      ],
    });

    const readyRes = await fetch(`${baseUrl}/api/v1/grading/graduation-readiness/me`, {
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(readyRes.status, 200);
    const ready = (
      (await readyRes.json()) as {
        data: {
          eligible_for_graduation: boolean;
          criteria: {
            sks: { met: boolean; current: number; required: number };
            ipk: { met: boolean; current: number };
            no_failing_grades: { met: boolean };
            four_assets_certificates: { met: boolean; current: number; required: number };
            tuition_clear: { met: boolean; pending_count: number };
          };
          blocking_reasons: string[];
        };
      }
    ).data;

    assert.equal(ready.eligible_for_graduation, true);
    assert.equal(ready.criteria.sks.met, true);
    assert.equal(ready.criteria.ipk.met, true);
    assert.equal(ready.criteria.no_failing_grades.met, true);
    assert.equal(ready.criteria.four_assets_certificates.met, true);
    assert.equal(ready.criteria.four_assets_certificates.current, 2);
    assert.equal(ready.criteria.tuition_clear.met, true);
    assert.equal(ready.blocking_reasons.length, 0);
  });
});
