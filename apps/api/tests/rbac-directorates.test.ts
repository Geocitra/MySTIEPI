import 'dotenv/config';
import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import { hasAnyRole, ROLE_GROUPS } from '@mystiepi/shared';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

async function loginAs(baseUrl: string, email: string): Promise<string> {
  const res = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ identifier: email, password: 'password123' }),
  });
  assert.equal(res.status, 200, `Login gagal untuk ${email}`);
  const body = (await res.json()) as { data: { access_token: string } };
  return body.data.access_token;
}

describe('RBAC-PHASE-4 - Directorate Role Separation Matrix', () => {
  let server: http.Server;
  let baseUrl = '';
  let akademikToken = '';
  let keuanganToken = '';
  let kemahasiswaanToken = '';
  let superAdminToken = '';

  before(async () => {
    await prisma.$connect();
    server = http.createServer(createApp());
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    assert.ok(addr && typeof addr === 'object');
    baseUrl = `http://127.0.0.1:${addr.port}/api/v1`;

    [akademikToken, keuanganToken, kemahasiswaanToken, superAdminToken] = await Promise.all([
      loginAs(baseUrl, 'admin.akademik@stiepi.ac.id'),
      loginAs(baseUrl, 'admin.keuangan@stiepi.ac.id'),
      loginAs(baseUrl, 'admin.kemahasiswaan@stiepi.ac.id'),
      loginAs(baseUrl, 'super.admin@stiepi.ac.id'),
    ]);
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await prisma.$disconnect();
  });

  it('evaluates ROLE_GROUPS and hasAnyRole helpers accurately', () => {
    assert.equal(hasAnyRole('admin_keuangan', ROLE_GROUPS.FINANCE_ADMIN), true);
    assert.equal(hasAnyRole('admin_akademik', ROLE_GROUPS.FINANCE_ADMIN), false);
    assert.equal(hasAnyRole('admin_kemahasiswaan', ROLE_GROUPS.STUDENT_AFFAIRS_ADMIN), true);
    assert.equal(hasAnyRole('super_admin', ROLE_GROUPS.ACADEMIC_ADMIN), true);
  });

  it('enforces separation of duties across billing, pmb, academic, and super_admin', async () => {
    // 1) Keuangan can access /billing/admin/tuition (200), but NOT /pmb/applicants (403)
    const finTuition = await fetch(`${baseUrl}/billing/admin/tuition`, {
      headers: { Authorization: `Bearer ${keuanganToken}` },
    });
    assert.equal(finTuition.status, 200);

    const finPmb = await fetch(`${baseUrl}/pmb/applicants`, {
      headers: { Authorization: `Bearer ${keuanganToken}` },
    });
    assert.equal(finPmb.status, 403);

    // 2) Kemahasiswaan can access /pmb/applicants & /tickets (200), but NOT /billing/admin/tuition (403)
    const kmhPmb = await fetch(`${baseUrl}/pmb/applicants`, {
      headers: { Authorization: `Bearer ${kemahasiswaanToken}` },
    });
    assert.equal(kmhPmb.status, 200);

    const kmhTickets = await fetch(`${baseUrl}/tickets`, {
      headers: { Authorization: `Bearer ${kemahasiswaanToken}` },
    });
    assert.equal(kmhTickets.status, 200);

    const kmhTuition = await fetch(`${baseUrl}/billing/admin/tuition`, {
      headers: { Authorization: `Bearer ${kemahasiswaanToken}` },
    });
    assert.equal(kmhTuition.status, 403);

    // 3) Akademik can access /academic/admin/overview & /learning/admin/bap-recap (200), but NOT /billing/admin/tuition or /pmb/applicants (403)
    const akadOverview = await fetch(`${baseUrl}/academic/admin/overview`, {
      headers: { Authorization: `Bearer ${akademikToken}` },
    });
    assert.equal(akadOverview.status, 200);

    const akadBap = await fetch(`${baseUrl}/learning/admin/bap-recap`, {
      headers: { Authorization: `Bearer ${akademikToken}` },
    });
    assert.equal(akadBap.status, 200);

    const akadTuition = await fetch(`${baseUrl}/billing/admin/tuition`, {
      headers: { Authorization: `Bearer ${akademikToken}` },
    });
    assert.equal(akadTuition.status, 403);

    const akadPmb = await fetch(`${baseUrl}/pmb/applicants`, {
      headers: { Authorization: `Bearer ${akademikToken}` },
    });
    assert.equal(akadPmb.status, 403);

    // 4) Super Admin has cross-directorate access (200 on all three)
    const [supTuition, supPmb, supBap] = await Promise.all([
      fetch(`${baseUrl}/billing/admin/tuition`, {
        headers: { Authorization: `Bearer ${superAdminToken}` },
      }),
      fetch(`${baseUrl}/pmb/applicants`, {
        headers: { Authorization: `Bearer ${superAdminToken}` },
      }),
      fetch(`${baseUrl}/learning/admin/bap-recap`, {
        headers: { Authorization: `Bearer ${superAdminToken}` },
      }),
    ]);
    assert.equal(supTuition.status, 200);
    assert.equal(supPmb.status, 200);
    assert.equal(supBap.status, 200);
  });
});
