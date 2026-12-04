import 'dotenv/config';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { io as ioClient, type Socket as ClientSocket } from 'socket.io-client';
import { ERROR_CODES } from '@mystiepi/shared';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { initSocketServer } from '../src/sockets/socket.server.js';

function connectSocket(baseUrl: string, token?: string): Promise<ClientSocket> {
  return new Promise((resolve, reject) => {
    const client = ioClient(baseUrl, {
      transports: ['websocket'],
      autoConnect: true,
      reconnection: false,
      ...(token ? { auth: { token } } : {}),
    });
    client.once('connect', () => resolve(client));
    client.once('connect_error', (err) => {
      client.close();
      reject(err);
    });
  });
}

describe('QA-Fase 3 - Live E2E Socket.IO, Anti-Spoofing, Private Chat & AI Guard', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let ioServer: ReturnType<typeof initSocketServer>;
  let baseUrl = '';
  let adminToken = '';

  const createdUserIds: string[] = [];
  const createdTaIds: string[] = [];
  const createdMkIds: string[] = [];
  const createdKelasIds: string[] = [];

  let dosenUserId = '';
  let dosenToken = '';
  let mhsAUserId = '';
  let mhsAToken = '';
  let mhsBToken = '';
  let kelasAId = '';
  let discussionAId = '';

  before(async () => {
    await prisma.$connect();
    server = http.createServer(createApp());
    ioServer = initSocketServer(server);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    assert.ok(addr && typeof addr !== 'string');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const mnj = await prisma.programStudi.findUnique({ where: { kodeProdi: 'MNJ' } });
    assert.ok(mnj);

    const loginAdmin = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        identifier: 'biro.akademik@stiepi.ac.id',
        password: 'AdminStiepi2026!',
      }),
    });
    adminToken = ((await loginAdmin.json()) as { data: { access_token: string } }).data.access_token;

    // Create Dosen
    const dRes = await fetch(`${baseUrl}/api/v1/users/dosen`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        nama_lengkap: `Dosen QA3 ${runId}`,
        email: `dosen.qa3.${runId}@qa.mystiepi.test`,
        password: 'Password123!',
        nidn: `NIDN3-${runId}`,
        prodi_id: mnj.id,
      }),
    });
    const dJson = (await dRes.json()) as { data: { user: { id: string }; profile: { id: string } } };
    dosenUserId = dJson.data.user.id;
    createdUserIds.push(dosenUserId);

    // Create Mahasiswa A (enrolled) & Mahasiswa B (not enrolled)
    const mARes = await fetch(`${baseUrl}/api/v1/users/mahasiswa`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        nama_lengkap: `Mhs A QA3 ${runId}`,
        email: `mhsa.qa3.${runId}@qa.mystiepi.test`,
        password: 'Password123!',
        nim: `QA3A-${runId}`,
        prodi_id: mnj.id,
        angkatan: 2026,
      }),
    });
    const mAJson = (await mARes.json()) as { data: { user: { id: string }; profile: { id: string } } };
    mhsAUserId = mAJson.data.user.id;
    createdUserIds.push(mhsAUserId);

    const mBRes = await fetch(`${baseUrl}/api/v1/users/mahasiswa`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        nama_lengkap: `Mhs B QA3 ${runId}`,
        email: `mhsb.qa3.${runId}@qa.mystiepi.test`,
        password: 'Password123!',
        nim: `QA3B-${runId}`,
        prodi_id: mnj.id,
        angkatan: 2026,
      }),
    });
    const mBJson = (await mBRes.json()) as { data: { user: { id: string } } };
    createdUserIds.push(mBJson.data.user.id);

    // Login all 3
    const lD = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: `NIDN3-${runId}`, password: 'Password123!' }),
    });
    dosenToken = ((await lD.json()) as { data: { access_token: string } }).data.access_token;

    const lA = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: `QA3A-${runId}`, password: 'Password123!' }),
    });
    mhsAToken = ((await lA.json()) as { data: { access_token: string } }).data.access_token;

    const lB = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: `QA3B-${runId}`, password: 'Password123!' }),
    });
    mhsBToken = ((await lB.json()) as { data: { access_token: string } }).data.access_token;

    // Create TA, MK, Kelas A, Enroll Mhs A
    const now = Date.now();
    const taRes = await fetch(`${baseUrl}/api/v1/academic/tahun-akademik`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        kode: `7${Math.floor(1000 + Math.random() * 8999)}`,
        nama: `QA3 TA ${runId}`,
        is_active: false,
        krs_start_at: new Date(now - 3600_000).toISOString(),
        krs_end_at: new Date(now + 3600_000).toISOString(),
      }),
    });
    const taId = ((await taRes.json()) as { data: { id: string } }).data.id;
    createdTaIds.push(taId);

    const mkRes = await fetch(`${baseUrl}/api/v1/academic/mata-kuliah`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        prodi_id: mnj.id,
        kode_mk: `Q3-${runId.toUpperCase()}`,
        nama_mk: 'Komunikasi Bisnis Bank QA3',
        sks: 2,
        semester_paket: 2,
      }),
    });
    const mkId = ((await mkRes.json()) as { data: { id: string } }).data.id;
    createdMkIds.push(mkId);

    const kRes = await fetch(`${baseUrl}/api/v1/academic/kelas`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        mata_kuliah_id: mkId,
        tahun_akademik_id: taId,
        dosen_id: dJson.data.profile.id,
        nama_kelas: 'A',
        kuota: 20,
      }),
    });
    kelasAId = ((await kRes.json()) as { data: { id: string } }).data.id;
    createdKelasIds.push(kelasAId);

    await fetch(`${baseUrl}/api/v1/academic/krs/enroll`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ kelas_id: kelasAId, mahasiswa_id: mAJson.data.profile.id }),
    });

    const disc = await prisma.discussion.findFirst({ where: { kelasId: kelasAId } });
    assert.ok(disc);
    discussionAId = disc.id;
  });

  after(async () => {
    if (createdKelasIds.length > 0) {
      await prisma.chatMessage.deleteMany({
        where: { discussion: { kelasId: { in: createdKelasIds } } },
      });
      await prisma.discussion.deleteMany({ where: { kelasId: { in: createdKelasIds } } });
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
      await prisma.privateChatMessage.deleteMany({
        where: {
          OR: [
            { senderId: { in: createdUserIds } },
            { recipientId: { in: createdUserIds } },
          ],
        },
      });
      await prisma.activityLog.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.refreshToken.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.mahasiswaProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.dosenProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    ioServer?.close();
    if (server) {
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      );
    }
  });

  it('QA3-01: Rejects Socket.IO handshake without JWT and accepts valid JWT', async () => {
    await assert.rejects(
      () => connectSocket(baseUrl),
      (err: Error) => err.message === 'UNAUTHORIZED'
    );

    const client = await connectSocket(baseUrl, mhsAToken);
    assert.equal(client.connected, true);
    client.close();
  });

  it('QA3-02: Blocks non-enrolled Mahasiswa B from joining Kelas A discussion room', async () => {
    const clientB = await connectSocket(baseUrl, mhsBToken);
    try {
      const ack = await new Promise<{ success: boolean; error_code?: string }>((resolve) => {
        clientB.emit('join_discussion', discussionAId, resolve);
      });
      assert.equal(ack.success, false);
      assert.equal(ack.error_code, ERROR_CODES.FORBIDDEN);
    } finally {
      clientB.close();
    }
  });

  it('QA3-03: Enforces anti-spoofing senderId and broadcasts real-time discussion messages', async () => {
    const dosenSock = await connectSocket(baseUrl, dosenToken);
    const mhsASock = await connectSocket(baseUrl, mhsAToken);

    try {
      const joinD = await new Promise<{ success: boolean }>((resolve) =>
        dosenSock.emit('join_discussion', discussionAId, resolve)
      );
      const joinA = await new Promise<{ success: boolean }>((resolve) =>
        mhsASock.emit('join_discussion', discussionAId, resolve)
      );
      assert.equal(joinD.success, true);
      assert.equal(joinA.success, true);

      const receivedPromise = new Promise<{ senderId: string; message: string }>((resolve) => {
        dosenSock.once('receive_discussion_message', resolve);
      });

      // Mahasiswa A attempts to spoof senderId = dosenUserId in payload
      const sendAck = await new Promise<{ success: boolean; data?: { senderId: string } }>((resolve) => {
        mhsASock.emit(
          'send_discussion_message',
          {
            discussionId: discussionAId,
            senderId: dosenUserId,
            message: 'Selamat siang Pak Dosen!',
          },
          resolve
        );
      });

      assert.equal(sendAck.success, true);
      assert.equal(sendAck.data?.senderId, mhsAUserId);

      const received = await receivedPromise;
      assert.equal(received.senderId, mhsAUserId);
      assert.equal(received.message, 'Selamat siang Pak Dosen!');
    } finally {
      dosenSock.close();
      mhsASock.close();
    }
  });

  it('QA3-04: Delivers private chat real-time and blocks non-enrolled Mahasiswa B from AI Assistant', async () => {
    const dosenSock = await connectSocket(baseUrl, dosenToken);
    const mhsASock = await connectSocket(baseUrl, mhsAToken);

    try {
      const pPromise = new Promise<{ senderId: string; message: string }>((resolve) => {
        dosenSock.once('receive_private_message', resolve);
      });

      const ack = await new Promise<{ success: boolean }>((resolve) => {
        mhsASock.emit(
          'send_private_message',
          { recipient_id: dosenUserId, message: 'Pak, izin konsultasi tugas.' },
          resolve
        );
      });
      assert.equal(ack.success, true);

      const received = await pPromise;
      assert.equal(received.senderId, mhsAUserId);
      assert.equal(received.message, 'Pak, izin konsultasi tugas.');

      const aiBlocked = await fetch(`${baseUrl}/api/v1/ai/study-assistant`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${mhsBToken}`,
        },
        body: JSON.stringify({
          kelas_id: kelasAId,
          prompt: 'Jelaskan materi kelas A',
        }),
      });
      assert.equal(aiBlocked.status, 403);
      const aiJson = (await aiBlocked.json()) as { error_code: string };
      assert.equal(aiJson.error_code, ERROR_CODES.ENROLLMENT_REQUIRED);
    } finally {
      dosenSock.close();
      mhsASock.close();
    }
  });
});
