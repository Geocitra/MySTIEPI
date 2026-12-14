import 'dotenv/config';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

describe('Tahap 2 - Live E2E E-Learning Cycle (Tuton 0..8, Sesi 0 Exclusions, MaterialAccess & Grading)', () => {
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

  let dosenProfileId = '';
  let mhsUserId = '';
  let mhsProfileId = '';
  let taId = '';
  let mkId = '';
  let kelasId = '';
  let enrollmentId = '';
  let bahanSesi1Id = '';
  let forumSesi1Id = '';
  let sesi1Id = '';
  let sesi0Id = '';

  const mhsNim = `T2M-${runId}`;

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
          nama_lengkap: `Dosen T2 ${runId}`,
          email: `dosen.t2.${runId}@qa.mystiepi.test`,
          password: 'Password123!',
          nidn: `NIDNT2-${runId}`,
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
          nama_lengkap: `Mahasiswa T2 ${runId}`,
          email: `mhs.t2.${runId}@qa.mystiepi.test`,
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
            identifier: `dosen.t2.${runId}@qa.mystiepi.test`,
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

      const randKode = String(Math.floor(80000 + Math.random() * 19000));
      const taRes = await fetch(`${baseUrl}/api/v1/academic/tahun-akademik`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          kode: randKode,
          nama: `Masa T2 ${runId}`,
          is_active: true,
          krs_start_at: new Date(Date.now() - 86400_000).toISOString(),
          krs_end_at: new Date(Date.now() + 86400_000 * 7).toISOString(),
        }),
      });
      assert.equal(taRes.status, 201);
      taId = ((await taRes.json()) as { data: { id: string } }).data.id;
      createdTaIds.push(taId);

      const mkRes = await fetch(`${baseUrl}/api/v1/academic/mata-kuliah`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          prodi_id: prodiMnjId,
          kode_mk: `T2-${runId}`,
          nama_mk: 'Perilaku Organisasi T2',
          sks: 3,
          semester_paket: 1,
        }),
      });
      assert.equal(mkRes.status, 201);
      mkId = ((await mkRes.json()) as { data: { id: string } }).data.id;
      createdMkIds.push(mkId);

      const kelasRes = await fetch(`${baseUrl}/api/v1/academic/kelas`, {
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
      });
      assert.equal(kelasRes.status, 201);
      kelasId = ((await kelasRes.json()) as { data: { id: string } }).data.id;
      createdKelasIds.push(kelasId);

      // Enroll student & approve KRS + activate Tuton
      const enrollRes = await fetch(`${baseUrl}/api/v1/academic/krs/enroll`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ kelas_id: kelasId, mahasiswa_id: mhsProfileId }),
      });
      assert.equal(enrollRes.status, 201);
      enrollmentId = ((await enrollRes.json()) as { data: { id: string } }).data.id;

      const actRes = await fetch(`${baseUrl}/api/v1/academic/krs/${enrollmentId}/activate-tuton`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${mhsToken}` },
      });
      assert.equal(actRes.status, 200);
    } catch (err) {
      console.error('[tahap2-elearning.e2e before error]', err);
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
      if (createdKelasIds.length > 0) {
        await prisma.materialAccess.deleteMany({
          where: {
            OR: [
              ...(createdUserIds.length > 0 ? [{ userId: { in: createdUserIds } }] : []),
              { bahanAjar: { mataKuliahId: { in: createdMkIds } } },
            ],
          },
        });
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
        await prisma.bahanAjar.deleteMany({ where: { mataKuliahId: { in: createdMkIds } } });
        await prisma.sesiKuliah.deleteMany({ where: { kelasId: { in: createdKelasIds } } });
        await prisma.enrollment.deleteMany({ where: { kelasId: { in: createdKelasIds } } });
        await prisma.kelasKuliah.deleteMany({ where: { id: { in: createdKelasIds } } });
      }
      if (createdMkIds.length > 0) {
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

  it('T2-01: Initializes Tuton Template (Sesi 0..8 + 5 forum_sesi) idempotently', async () => {
    const first = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/init-tuton-template`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${dosenToken}`,
      },
      body: JSON.stringify({ include_pendahuluan: true, delivery_mode: 'ONLINE_ASYNC' }),
    });
    assert.equal(first.status, 201);
    const firstBody = (await first.json()) as {
      data: {
        created_sessions_count: number;
        existing_sessions_count: number;
        created_discussions_count: number;
      };
    };
    assert.equal(firstBody.data.created_sessions_count, 9);
    assert.equal(firstBody.data.created_discussions_count, 5);

    // Repeat call -> idempotent (0 created)
    const second = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/init-tuton-template`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${dosenToken}`,
      },
      body: JSON.stringify({}),
    });
    assert.equal(second.status, 201);
    const secondBody = (await second.json()) as {
      data: {
        created_sessions_count: number;
        existing_sessions_count: number;
        created_discussions_count: number;
      };
    };
    assert.equal(secondBody.data.created_sessions_count, 0);
    assert.equal(secondBody.data.existing_sessions_count, 9);
    assert.equal(secondBody.data.created_discussions_count, 0);
  });

  it('T2-02: Excludes Sesi 0 (Pendahuluan) from mandatory attendance percentage', async () => {
    const sesiListRes = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/sesi`, {
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(sesiListRes.status, 200);
    const sesiListBody = (await sesiListRes.json()) as {
      data: Array<{ id: string; pertemuanKe: number; discussions: Array<{ id: string }> }>;
    };
    assert.equal(sesiListBody.data.length, 9);
    const s0 = sesiListBody.data.find((s) => s.pertemuanKe === 0);
    const s1 = sesiListBody.data.find((s) => s.pertemuanKe === 1);
    assert.ok(s0 && s1);
    sesi0Id = s0.id;
    sesi1Id = s1.id;
    forumSesi1Id = s1.discussions[0]?.id ?? '';
    assert.ok(forumSesi1Id, 'Sesi 1 harus memiliki forum_sesi');

    // Expire lockAt on Sesi 0 to verify autoMarkAlpha ignores Sesi 0
    await prisma.sesiKuliah.update({
      where: { id: sesi0Id },
      data: { lockAt: new Date(Date.now() - 86400_000) },
    });

    // Record attendance on Sesi 1 only
    const presRes = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/presensi`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${mhsToken}`,
      },
      body: JSON.stringify({ sesi_id: sesi1Id, status: 'hadir' }),
    });
    assert.equal(presRes.status, 200);

    const summaryRes = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/presensi/me`, {
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(summaryRes.status, 200);
    const summaryBody = (await summaryRes.json()) as {
      data: { total_sesi: number; hadir_count: number; attendance_percent: number };
    };
    // 8 mandatory sessions (Sesi 1..8), NEVER 9!
    assert.equal(summaryBody.data.total_sesi, 8);
    assert.equal(summaryBody.data.hadir_count, 1);
    assert.equal(summaryBody.data.attendance_percent, 12.5);

    // Lecturer attendance matrix also excludes Sesi 0
    const matrixRes = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/presensi-matrix`, {
      headers: { authorization: `Bearer ${dosenToken}` },
    });
    assert.equal(matrixRes.status, 200);
    const matrixBody = (await matrixRes.json()) as {
      data: { class_summary: { total_sesi: number } };
    };
    assert.equal(matrixBody.data.class_summary.total_sesi, 8);
  });

  it('T2-03: Tracks BahanAjar access & exposes student_progress per session', async () => {
    const createBahanRes = await fetch(`${baseUrl}/api/v1/learning/bahan-ajar`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${dosenToken}`,
      },
      body: JSON.stringify({
        mata_kuliah_id: mkId,
        sesi_id: sesi1Id,
        judul: 'Slide Inisiasi 1 Test',
        tipe: 'pdf',
        file_url: '/api/v1/storage/files/public-docs/sample.pdf',
        is_library_master: false,
      }),
    });
    assert.equal(createBahanRes.status, 201);
    bahanSesi1Id = ((await createBahanRes.json()) as { data: { id: string } }).data.id;

    // Access twice -> upsert increments accessCount
    const acc1 = await fetch(`${baseUrl}/api/v1/learning/bahan-ajar/${bahanSesi1Id}/track-access`, {
      method: 'POST',
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(acc1.status, 200);
    const acc2 = await fetch(`${baseUrl}/api/v1/learning/bahan-ajar/${bahanSesi1Id}/track-access`, {
      method: 'POST',
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(acc2.status, 200);
    const acc2Body = (await acc2.json()) as { data: { accessCount: number } };
    assert.equal(acc2Body.data.accessCount, 2);

    // Post message in Sesi 1 forum discussion
    await prisma.chatMessage.create({
      data: {
        discussionId: forumSesi1Id,
        senderId: mhsUserId,
        message: 'Saya menyetujui kontrak perkuliahan Tuton Sesi 1.',
      },
    });

    const sesiRes = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/sesi`, {
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(sesiRes.status, 200);
    const sesiBody = (await sesiRes.json()) as {
      data: Array<{
        id: string;
        student_progress?: {
          presensi_done: boolean;
          accessed_material_ids: string[];
          replied_discussion_ids: string[];
        };
      }>;
    };
    const s1 = sesiBody.data.find((s) => s.id === sesi1Id);
    assert.equal(s1?.student_progress?.presensi_done, true);
    assert.ok(s1?.student_progress?.accessed_material_ids.includes(bahanSesi1Id));
    assert.ok(s1?.student_progress?.replied_discussion_ids.includes(forumSesi1Id));
  });

  it('T2-04: Returns GET /grading/kelas/:kelasId/me progress & aktivitas_summary in suggested grades', async () => {
    const [myGradeRes, suggestedRes] = await Promise.all([
      fetch(`${baseUrl}/api/v1/grading/kelas/${kelasId}/me`, {
        headers: { authorization: `Bearer ${mhsToken}` },
      }),
      fetch(`${baseUrl}/api/v1/grading/enrollments/${enrollmentId}/suggested`, {
        headers: { authorization: `Bearer ${dosenToken}` },
      }),
    ]);

    assert.equal(myGradeRes.status, 200);
    const gBody = (await myGradeRes.json()) as {
      data: {
        attendance: { hadir_count: number; total_sesi_wajib: number; percent: number };
        materials: { accessed_count: number; total_materials: number };
        discussions: { replied_count: number; total_forum_sesi: number };
        progress_percent: number;
      };
    };
    assert.equal(gBody.data.attendance.hadir_count, 1);
    assert.equal(gBody.data.attendance.total_sesi_wajib, 8);
    assert.equal(gBody.data.attendance.percent, 12.5);
    assert.equal(gBody.data.materials.accessed_count, 1);
    assert.equal(gBody.data.materials.total_materials, 1);
    assert.equal(gBody.data.discussions.replied_count, 1);
    assert.equal(gBody.data.discussions.total_forum_sesi, 5);
    // Checkpoints: (1 + 1 + 1) / (8 + 0 + 5 + 1) = 3/14 = 21%
    assert.equal(gBody.data.progress_percent, 21);

    assert.equal(suggestedRes.status, 200);
    const sugBody = (await suggestedRes.json()) as {
      data: {
        skor_presensi: number;
        aktivitas_summary?: {
          forum_sesi_replied: number;
          forum_sesi_total: number;
          materials_accessed: number;
          materials_total: number;
        };
      };
    };
    assert.equal(sugBody.data.skor_presensi, 12.5);
    assert.deepEqual(sugBody.data.aktivitas_summary, {
      forum_sesi_replied: 1,
      forum_sesi_total: 5,
      materials_accessed: 1,
      materials_total: 1,
    });
  });

  it('T2-05: Exposes GET /academic/dosen/overview with live queues and class BAP summary', async () => {
    const ovRes = await fetch(`${baseUrl}/api/v1/academic/dosen/overview`, {
      headers: { authorization: `Bearer ${dosenToken}` },
    });
    assert.equal(ovRes.status, 200);
    const ovBody = (await ovRes.json()) as {
      data: {
        sesi_without_bap_count: number;
        active_classes: Array<{ id: string; enrolled_count: number; mandatory_sesi_count: number }>;
      };
    };
    assert.equal(ovBody.data.sesi_without_bap_count, 8);
    const cls = ovBody.data.active_classes.find((c) => c.id === kelasId);
    assert.equal(cls?.enrolled_count, 1);
    assert.equal(cls?.mandatory_sesi_count, 8);
  });
});
