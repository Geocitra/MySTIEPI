import 'dotenv/config';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { collectReferencedStorageKeys } from '../src/modules/storage/storage.service.js';

function minimalPdf(label: string): Buffer {
  return Buffer.from(`%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n% ${label}\n%%EOF\n`, 'utf8');
}

async function uploadPdf(
  baseUrl: string,
  token: string | null,
  category: 'bahan-ajar' | 'public-docs',
  filename: string
): Promise<string> {
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(minimalPdf(filename))], { type: 'application/pdf' }), filename);
  const res = await fetch(`${baseUrl}/api/v1/storage/upload/${category}`, {
    method: 'POST',
    headers: token ? { authorization: `Bearer ${token}` } : {},
    body: form,
  });
  assert.equal(res.status, 201, `Upload ke ${category} gagal (${res.status})`);
  const body = (await res.json()) as { data: { file_url: string } };
  return body.data.file_url;
}

describe('PHASE-A - Storage RBAC, Orphan Key Protection, PMB Takeover & Assessor/Academic Guards', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let baseUrl = '';

  let adminToken = '';
  let academyToken = '';
  let dosenToken = '';
  let mhsToken = '';
  let umumToken = '';
  let asesorToken = '';

  let prodiId = '';
  let kelasId = '';
  let periodId = '';
  let unassignedSkemaId = '';

  const createdUserIds: string[] = [];
  const createdDocIds: string[] = [];
  const createdFiles: string[] = [];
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

    const [admTok, acadTok, mhsTok, dsnTok, umumRes, mnj, kelas] = await Promise.all([
      login('biro.akademik@stiepi.ac.id', 'AdminStiepi2026!'),
      login('academy@stiepi.ac.id', 'AdminStiepi2026!'),
      login('mhs1@stiepi.ac.id', 'password123'),
      login('dosen1@stiepi.ac.id', 'password123'),
      fetch(`${baseUrl}/api/v1/auth/register-public`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          nama_lengkap: `Umum PA ${runId}`,
          email: `umum.pa.${runId}@qa.mystiepi.test`,
          no_hp: '081234560001',
          password: 'Password123!',
        }),
      }),
      prisma.programStudi.findUnique({ where: { kodeProdi: 'MNJ' }, select: { id: true } }),
      prisma.kelasKuliah.findFirst({ where: { isActive: true }, select: { id: true } }),
    ]);

    assert.equal(umumRes.status, 201);
    const umumJson = (await umumRes.json()) as {
      data: { access_token: string; user: { id: string } };
    };
    createdUserIds.push(umumJson.data.user.id);

    adminToken = admTok;
    academyToken = acadTok;
    mhsToken = mhsTok;
    dosenToken = dsnTok;
    umumToken = umumJson.data.access_token;
    assert.ok(mnj && kelas);
    prodiId = mnj.id;
    kelasId = kelas.id;

    // Create fresh instruktur_asesor user (not assigned to unassignedSkemaId)
    const asrEmail = `asesor.pa.${runId}@qa.mystiepi.test`;
    const asrRes = await fetch(`${baseUrl}/api/v1/users/instruktur-asesor`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${academyToken}` },
      body: JSON.stringify({
        nama_lengkap: `Asesor PA ${runId}`,
        email: asrEmail,
        password: 'Password123!',
      }),
    });
    assert.equal(asrRes.status, 201);
    const asrId = ((await asrRes.json()) as { data: { id: string } }).data.id;
    createdUserIds.push(asrId);
    asesorToken = await login(asrEmail, 'Password123!');

    // Create published skema with 0 assigned assessors
    const skRes = await fetch(`${baseUrl}/api/v1/certifications/skemas`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${academyToken}` },
      body: JSON.stringify({
        kode_skema: `PA-${runId.toUpperCase()}`,
        nama_skema: `Skema Phase A ${runId}`,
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
    unassignedSkemaId = ((await skRes.json()) as { data: { id: string } }).data.id;

    const actPeriod = await prisma.pmbPeriod.findFirst({ where: { isActive: true }, select: { id: true } });
    assert.ok(actPeriod);
    periodId = actPeriod.id;
  });

  after(async () => {
    for (const fileUrl of createdFiles) {
      const marker = '/api/v1/storage/files/';
      const idx = fileUrl.indexOf(marker);
      if (idx >= 0) {
        const rel = fileUrl.slice(idx + marker.length);
        await fs.rm(path.resolve(process.cwd(), 'storage', rel), { force: true }).catch(() => {});
      }
    }
    if (createdDocIds.length > 0) {
      await prisma.publicDocument.deleteMany({ where: { id: { in: createdDocIds } } });
    }
    if (createdApplicantIds.length > 0) {
      await prisma.pmbApplicant.deleteMany({ where: { id: { in: createdApplicantIds } } });
    }
    if (createdTxIds.length > 0) {
      await prisma.transaction.deleteMany({ where: { id: { in: createdTxIds } } });
    }
    if (unassignedSkemaId) {
      await prisma.skemaSertifikasi.deleteMany({ where: { id: unassignedSkemaId } });
    }
    if (createdUserIds.length > 0) {
      await prisma.activityLog.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.refreshToken.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.publicParticipantProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    server.closeAllConnections?.();
    await new Promise<void>((resolve, reject) => server.close((e) => (e ? reject(e) : resolve())));
    await prisma.$disconnect();
  });

  it('SEC-01 & LIB-03/05: blocks peserta_umum and non-uploaders from orphan bahan-ajar, gates BMP in public-docs, and retains tinjauanUrl/daftarIsiUrl', async () => {
    const bahanUrl = await uploadPdf(baseUrl, dosenToken, 'bahan-ajar', `orphan-${runId}.pdf`);
    createdFiles.push(bahanUrl);

    const [umumDownload, otherMhsDownload, ownerDownload, adminDownload] = await Promise.all([
      fetch(`${baseUrl}${bahanUrl}`, { headers: { authorization: `Bearer ${umumToken}` } }),
      fetch(`${baseUrl}${bahanUrl}`, { headers: { authorization: `Bearer ${mhsToken}` } }),
      fetch(`${baseUrl}${bahanUrl}`, { headers: { authorization: `Bearer ${dosenToken}` } }),
      fetch(`${baseUrl}${bahanUrl}`, { headers: { authorization: `Bearer ${adminToken}` } }),
    ]);
    assert.equal(umumDownload.status, 403);
    assert.equal(otherMhsDownload.status, 403);
    assert.equal(ownerDownload.status, 200);
    assert.equal(adminDownload.status, 200);

    // Upload BMP + tinjauan + daftar isi into public-docs
    const [bmpUrl, tinjauanUrl, daftarIsiUrl, freeUrl] = await Promise.all([
      uploadPdf(baseUrl, adminToken, 'public-docs', `bmp-${runId}.pdf`),
      uploadPdf(baseUrl, adminToken, 'public-docs', `tinjauan-${runId}.pdf`),
      uploadPdf(baseUrl, adminToken, 'public-docs', `daftar-isi-${runId}.pdf`),
      uploadPdf(baseUrl, adminToken, 'public-docs', `umum-${runId}.pdf`),
    ]);
    createdFiles.push(bmpUrl, tinjauanUrl, daftarIsiUrl, freeUrl);

    const bmpDocRes = await fetch(`${baseUrl}/api/v1/public-docs/documents`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        kategori: 'PANDUAN',
        judul: `BMP Secure ${runId}`,
        file_url: bmpUrl,
        kode_bahan_ajar: `PA${runId.slice(0, 6).toUpperCase()}`,
        tinjauan_url: tinjauanUrl,
        daftar_isi_url: daftarIsiUrl,
        is_published: true,
      }),
    });
    assert.equal(bmpDocRes.status, 201);
    createdDocIds.push(((await bmpDocRes.json()) as { data: { id: string } }).data.id);

    const freeDocRes = await fetch(`${baseUrl}/api/v1/public-docs/documents`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        kategori: 'EBOOK_UMUM',
        judul: `Ebook Umum ${runId}`,
        file_url: freeUrl,
        is_published: true,
      }),
    });
    assert.equal(freeDocRes.status, 201);
    createdDocIds.push(((await freeDocRes.json()) as { data: { id: string } }).data.id);

    // Protected BMP in public-docs denies unauthenticated (401) & peserta_umum (403), allows mahasiswa (200)
    // Previews (tinjauanUrl, daftarIsiUrl) & EBOOK_UMUM remain public (200)
    const [anonBmp, umumBmp, mhsBmp, anonTinjauan, anonFree] = await Promise.all([
      fetch(`${baseUrl}${bmpUrl}`),
      fetch(`${baseUrl}${bmpUrl}`, { headers: { authorization: `Bearer ${umumToken}` } }),
      fetch(`${baseUrl}${bmpUrl}`, { headers: { authorization: `Bearer ${mhsToken}` } }),
      fetch(`${baseUrl}${tinjauanUrl}`),
      fetch(`${baseUrl}${freeUrl}`),
    ]);
    assert.equal(anonBmp.status, 401);
    assert.equal(umumBmp.status, 403);
    assert.equal(mhsBmp.status, 200);
    assert.equal(anonTinjauan.status, 200);
    assert.equal(anonFree.status, 200);

    // collectReferencedStorageKeys must retain tinjauanUrl & daftarIsiUrl
    const refs = await collectReferencedStorageKeys();
    assert.ok(refs.has(`public-docs/${path.basename(bmpUrl)}`));
    assert.ok(refs.has(`public-docs/${path.basename(tinjauanUrl)}`));
    assert.ok(refs.has(`public-docs/${path.basename(daftarIsiUrl)}`));
  });

  it('SEC-02: prevents PMB application takeover via register-public email match and verifies claim by noPendaftaran + NIK', async () => {
    const victimEmail = `victim.pmb.${runId}@qa.mystiepi.test`;
    const victimNik = `137102${String(Math.floor(1000000000 + Math.random() * 8999999999))}`.slice(0, 16);

    // Victim submits anonymous PMB application
    const anonReg = await fetch(`${baseUrl}/api/v1/pmb/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        period_id: periodId,
        prodi_pilihan_1_id: prodiId,
        nama_lengkap: `Korban PMB ${runId}`,
        email: victimEmail,
        no_hp: '081234567890',
        nik: victimNik,
        asal_sekolah: 'SMAN 2 Padang',
      }),
    });
    assert.equal(anonReg.status, 201);
    const regBody = (await anonReg.json()) as {
      data: {
        applicant: { id: string; noPendaftaran: string };
        transaction: { id: string };
      };
    };
    const victimAppId = regBody.data.applicant.id;
    const victimNoPend = regBody.data.applicant.noPendaftaran;
    createdApplicantIds.push(victimAppId);
    createdTxIds.push(regBody.data.transaction.id);

    // Attacker creates peserta_umum account with victim's email
    const attackerReg = await fetch(`${baseUrl}/api/v1/auth/register-public`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        nama_lengkap: 'Attacker PMB',
        email: victimEmail,
        no_hp: '081299999999',
        password: 'Password123!',
      }),
    });
    assert.equal(attackerReg.status, 201);
    const attackerData = (await attackerReg.json()) as {
      data: { access_token: string; user: { id: string } };
    };
    const attackerToken = attackerData.data.access_token;
    createdUserIds.push(attackerData.data.user.id);

    // Must NOT see victim's application via email fallback
    const meRes = await fetch(`${baseUrl}/api/v1/pmb/applicants/me`, {
      headers: { authorization: `Bearer ${attackerToken}` },
    });
    assert.equal(meRes.status, 200);
    const meApps = ((await meRes.json()) as { data: Array<{ id: string }> }).data;
    assert.equal(meApps.some((a) => a.id === victimAppId), false);

    // Must be blocked from mutating documents, checking out re-reg, or claiming with wrong NIK
    const [docRes, reregRes, wrongClaimRes] = await Promise.all([
      fetch(`${baseUrl}/api/v1/pmb/applicants/${victimAppId}/documents`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${attackerToken}` },
        body: JSON.stringify({ ktp_url: '/api/v1/storage/files/pmb/spoof.pdf' }),
      }),
      fetch(`${baseUrl}/api/v1/pmb/applicants/${victimAppId}/re-register/checkout`, {
        method: 'POST',
        headers: { authorization: `Bearer ${attackerToken}` },
      }),
      fetch(`${baseUrl}/api/v1/pmb/applicants/claim`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${attackerToken}` },
        body: JSON.stringify({ no_pendaftaran: victimNoPend, nik: '9999999999999999' }),
      }),
    ]);
    assert.equal(docRes.status, 403);
    assert.equal(reregRes.status, 403);
    assert.equal(wrongClaimRes.status, 403);

    // Legitimate claim with exact noPendaftaran + NIK + email succeeds & links application
    const okClaimRes = await fetch(`${baseUrl}/api/v1/pmb/applicants/claim`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${attackerToken}` },
      body: JSON.stringify({ no_pendaftaran: victimNoPend, nik: victimNik }),
    });
    assert.equal(okClaimRes.status, 200);

    const claimedMeRes = await fetch(`${baseUrl}/api/v1/pmb/applicants/me`, {
      headers: { authorization: `Bearer ${attackerToken}` },
    });
    assert.equal(claimedMeRes.status, 200);
    const claimedApps = ((await claimedMeRes.json()) as { data: Array<{ id: string }> }).data;
    assert.equal(claimedApps.some((a) => a.id === victimAppId), true);
  });

  it('SEC-03 & SEC-04: blocks unassigned asesor wildcard and enforces role/enrollment guards on academic & exam endpoints', async () => {
    const skemaListRes = await fetch(`${baseUrl}/api/v1/certifications/assessor/skemas/me`, {
      headers: { authorization: `Bearer ${asesorToken}` },
    });
    assert.equal(skemaListRes.status, 200);
    const skemas = ((await skemaListRes.json()) as { data: Array<{ id: string }> }).data;
    assert.equal(skemas.some((s) => s.id === unassignedSkemaId), false);

    const [umumMk, umumKls, umumAnn, mhsAnnOther, umumSkemaEx, mhsPmbEx] = await Promise.all([
      fetch(`${baseUrl}/api/v1/academic/mata-kuliah`, {
        headers: { authorization: `Bearer ${umumToken}` },
      }),
      fetch(`${baseUrl}/api/v1/academic/kelas`, {
        headers: { authorization: `Bearer ${umumToken}` },
      }),
      fetch(`${baseUrl}/api/v1/academic/announcements?kelas_id=${kelasId}`, {
        headers: { authorization: `Bearer ${umumToken}` },
      }),
      fetch(`${baseUrl}/api/v1/academic/announcements?kelas_id=${kelasId}`, {
        headers: { authorization: `Bearer ${asesorToken}` },
      }),
      fetch(`${baseUrl}/api/v1/exams/skema/${unassignedSkemaId}`, {
        headers: { authorization: `Bearer ${asesorToken}` },
      }),
      fetch(`${baseUrl}/api/v1/exams/pmb-period/${periodId}`, {
        headers: { authorization: `Bearer ${dosenToken}` },
      }),
    ]);

    assert.equal(umumMk.status, 403);
    assert.equal(umumKls.status, 403);
    assert.equal(umumAnn.status, 403);
    assert.equal(mhsAnnOther.status, 403);
    assert.equal(umumSkemaEx.status, 403);
    assert.equal(mhsPmbEx.status, 403);
  });
});
