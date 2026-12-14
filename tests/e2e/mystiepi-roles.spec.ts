import { expect, test, type Page } from '@playwright/test';

async function loginAs(page: Page, email: string, expectedRoleBadge: string) {
  await page.goto('/login');
  await page.locator('input[autocomplete="username"]').fill(email);
  await page.locator('input[autocomplete="current-password"]').fill('password123');
  await page.getByRole('button', { name: /Masuk ke Portal/i }).click();

  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByText(expectedRoleBadge).first()).toBeVisible({ timeout: 15_000 });
}

test.describe('MySTIEPI Cross-Role E2E Regression', () => {
  test('Public library page defaults to Open Public Library for guests and allows switching to locked RBV catalog', async ({ page }) => {
    await page.goto('/perpustakaan');
    await expect(
      page.getByRole('heading', { name: 'Bacaan untuk membuka sudut pandang.' })
    ).toBeVisible();

    // Default guest view should immediately show open public books without login
    await expect(page.getByText('Menampilkan Perpustakaan Umum · Terbuka Tanpa Login')).toBeVisible();
    const searchInput = page.getByRole('searchbox', { name: /Cari bacaan/i });
    await searchInput.fill('geopolitik');
    await expect(page.getByText('Geopolitik Global')).toBeVisible();
    await page.getByRole('button', { name: /Baca Flipbook/i }).first().click();

    // Verify dedicated Flipbook Reader route opens cleanly (NOT a modal)
    await expect(page).toHaveURL(/\/perpustakaan\/baca\//);
    await expect(page.getByRole('button', { name: 'Halaman berikutnya' })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByRole('button', { name: 'Halaman berikutnya' })).toBeEnabled({
      timeout: 15_000,
    });
    const readerHeader = page.locator('header.flipbook-reader-bar');
    await expect(readerHeader).toBeVisible();
    const headerBg = await readerHeader.evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(headerBg).toBe('rgb(24, 24, 27)');
    await expect(page.getByRole('button', { name: 'Perkecil zoom' })).toBeInViewport();
    await expect(page.getByRole('button', { name: 'Perbesar zoom' })).toBeInViewport();
    await expect(page.getByRole('button', { name: 'Mode baca malam' })).toBeInViewport();
    await page.getByRole('button', { name: /Daftar Hal/i }).click();
    const pageDrawer = page.getByLabel('Daftar halaman flipbook');
    await expect(pageDrawer).toBeVisible();
    await expect(page.locator('.stf__parent').first()).toBeInViewport();
    await expect(page.getByRole('button', { name: 'Halaman berikutnya' })).toBeInViewport();
    await pageDrawer.getByRole('button', { name: /Hal\. 2$/i }).click();
    await expect(page.locator('.stf__parent').first()).toBeInViewport();
    await expect(page.getByRole('button', { name: 'Halaman berikutnya' })).toBeInViewport();
    await pageDrawer.getByRole('button', { name: /Hal\. 10$/i }).click();
    await expect(page.locator('.stf__parent').first()).toBeInViewport();
    await expect(page.getByRole('button', { name: 'Halaman berikutnya' })).toBeInViewport();
    await page.getByLabel('Pilih level zoom').selectOption('150');
    await expect(page.getByRole('button', { name: 'Reset zoom 100%' })).toBeVisible();
    await page.getByRole('button', { name: 'Reset zoom 100%' }).click();
    await page.getByRole('button', { name: 'Halaman berikutnya' }).click();
    await page.getByRole('link', { name: /Kembali ke Perpustakaan/i }).click();
    await expect(page).toHaveURL(/\/perpustakaan$/);

    // Switching to student-only collection shows locked state modal for guest
    await searchInput.fill('');
    await page.getByRole('button', { name: /Materi Kuliah · Khusus Mahasiswa/i }).click();
    await page.getByRole('button', { name: /Detail & Akses/i }).first().click();
    await expect(
      page.getByRole('button', { name: /Akses Terkunci \(Khusus Mahasiswa\)/i })
    ).toBeVisible();
    await page.getByRole('button', { name: 'Tutup detail e-book' }).click();
  });

  test('Logged-in mahasiswa unlocks RBV books and opens Flipbook page with read-only badge', async ({ page }) => {
    await loginAs(page, 'mhs1@stiepi.ac.id', 'MAHASISWA TERDAFTAR');
    await page.goto('/perpustakaan');
    await page.getByRole('button', { name: /Materi Kuliah · Khusus Mahasiswa/i }).click();
    await page.getByRole('button', { name: /Baca Flipbook/i }).first().click();
    await expect(page).toHaveURL(/\/perpustakaan\/baca\//);
    await expect(page.getByText('Mode Proteksi RBV Mahasiswa')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('button', { name: 'Halaman berikutnya' })).toBeVisible({
      timeout: 15_000,
    });
  });

  test('Role login smoke tests across all 6 portal roles', async ({ browser }) => {
    const roles: Array<{ email: string; badge: string; expectedText: string }> = [
      {
        email: 'admin.akademik@stiepi.ac.id',
        badge: 'ADMIN AKADEMIK',
        expectedText: 'Panel Admin Akademik & PMB',
      },
      {
        email: 'admin.academy@stiepi.ac.id',
        badge: 'ADMIN ACADEMY & LSP',
        expectedText: 'Manajemen Pelatihan & LSP',
      },
      {
        email: 'dosen1@stiepi.ac.id',
        badge: 'DOSEN PENGAJAR',
        expectedText: 'Kelola Kelas & Nilai Mahasiswa',
      },
      {
        email: 'asesor@stiepi.ac.id',
        badge: 'INSTRUKTUR & ASESOR LSP',
        expectedText: 'Kehadiran Pelatihan & Review Asesor',
      },
      {
        email: 'umum@example.com',
        badge: 'PESERTA UMUM',
        expectedText: 'Sertifikat Saya',
      },
      {
        email: 'mhs1@stiepi.ac.id',
        badge: 'MAHASISWA TERDAFTAR',
        expectedText: 'KRS & Kelas Perkuliahan LMS',
      },
    ];

    for (const r of roles) {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      await loginAs(page, r.email, r.badge);
      await expect(page.getByText(r.expectedText).first()).toBeVisible();
      await ctx.close();
    }
  });

  test('Mahasiswa can open KTPU & LKAM and fetch official %PDF downloads', async ({ page }) => {
    await loginAs(page, 'mhs1@stiepi.ac.id', 'MAHASISWA TERDAFTAR');

    await page.goto('/dashboard/ktpu');
    await expect(page.getByRole('button', { name: /Unduh PDF Resmi/i })).toBeVisible();

    const accessToken = await page.evaluate(() => localStorage.getItem('mystiepi_access_token'));
    expect(accessToken).toBeTruthy();

    const ktpuPdfRes = await page.request.get('http://localhost:5000/api/v1/academic/student/ktpu/pdf', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(ktpuPdfRes.status()).toBe(200);
    expect(ktpuPdfRes.headers()['content-type']).toContain('application/pdf');
    const ktpuBody = await ktpuPdfRes.body();
    expect(ktpuBody.subarray(0, 4).toString('utf8')).toBe('%PDF');

    await page.goto('/dashboard/lkam');
    await expect(page.getByRole('button', { name: /Unduh LKAM PDF/i })).toBeVisible();
    await expect(page.getByText(/Rekapitulasi Kemajuan Studi \(7 Rumus LKAM\)/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Kurikulum Semester 1–8/i })).toBeVisible();

    const lkamPdfRes = await page.request.get('http://localhost:5000/api/v1/grading/lkam/me/pdf', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(lkamPdfRes.status()).toBe(200);
    expect(lkamPdfRes.headers()['content-type']).toContain('application/pdf');
    const lkamBody = await lkamPdfRes.body();
    expect(lkamBody.subarray(0, 4).toString('utf8')).toBe('%PDF');
  });

  test('Phase 1 Multi-Shell isolates /elearning workspace, keeps legacy redirects, and syncs logout across tabs', async ({
    browser,
  }) => {
    const context = await browser.newContext();
    const portalTab = await context.newPage();
    await loginAs(portalTab, 'mhs1@stiepi.ac.id', 'MAHASISWA TERDAFTAR');

    await portalTab.getByRole('link', { name: /Buka E-Learning/i }).click();
    await expect(portalTab).toHaveURL(/\/elearning$/);
    await expect(portalTab.getByText(/Ikhtisar Kelas \(/i)).toBeVisible({ timeout: 15_000 });
    await expect(portalTab.getByText('Registrasi & Billing')).not.toBeVisible();

    const headerBg = await portalTab
      .locator('.app-workspace-shell header')
      .first()
      .evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(headerBg).toBe('rgb(24, 24, 27)');

    await portalTab.getByRole('link', { name: /Masuk Ruang Tuton/i }).first().click();
    await expect(portalTab).toHaveURL(/\/elearning\/kelas\/.+\/sesi$/);
    const classPath = new URL(portalTab.url()).pathname;
    const legacyPath = classPath.replace('/elearning/kelas/', '/dashboard/kelas/');

    // Second tab validates multi-tab session continuity and legacy route redirect
    const secondTab = await context.newPage();
    await secondTab.goto(legacyPath);
    await expect(secondTab).toHaveURL(new RegExp(`${classPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`), {
      timeout: 15_000,
    });
    await expect(secondTab.getByText(/Mode E-Learning/i)).toBeVisible();

    // Logout on tab 2 syncs to tab 1 via BroadcastChannel / storage
    await secondTab.getByRole('button', { name: 'Keluar' }).click();
    await expect(secondTab).toHaveURL(/\/login(\?|$)/);
    await expect(portalTab).toHaveURL(/\/login(\?|$)/, { timeout: 10_000 });

    await context.close();
  });

  test('Phase 2 KRS workspace saves Wilayah/Skema Ujian and Update Tuton page syncs consent', async ({
    page,
  }) => {
    await loginAs(page, 'mhs1@stiepi.ac.id', 'MAHASISWA TERDAFTAR');

    await page.goto('/dashboard/krs');
    await expect(page.getByText('Informasi SKS & Layanan')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('Lokasi & Skema Ujian')).toBeVisible();
    await expect(page.getByText('Billing Registrasi KRS')).toBeVisible();

    await page.getByLabel('Wilayah Ujian').selectOption('13 - UPBJJ Padang (Sumatera Barat)');
    await expect(page.getByLabel('Skema Ujian')).toBeEnabled();
    await page.getByRole('button', { name: /Simpan Preferensi KRS/i }).click();
    await expect(
      page.getByText('Preferensi Wilayah Ujian & Skema Ujian berhasil disimpan.')
    ).toBeVisible({ timeout: 10_000 });

    await page.getByRole('link', { name: /Update Tuton/i }).first().click();
    await expect(page).toHaveURL(/\/dashboard\/tuton$/);
    await expect(page.getByRole('heading', { name: /Update Kesediaan Mengikuti Tuton/i })).toBeVisible();
    await page.getByRole('button', { name: /Simpan Kesediaan Tuton/i }).click();
    await expect(
      page.getByText(/Kesediaan mengikuti Tutorial Online untuk \d+ mata kuliah berhasil disimpan\./i)
    ).toBeVisible({ timeout: 10_000 });
  });

  test('Phase 5 Cross-Shell Journey: Billing -> UT_TUTON E-Learning -> 8-Semester LKAM -> Rak Saya (KRS) BMP Flipbook', async ({
    page,
  }) => {
    await loginAs(page, 'mhs1@stiepi.ac.id', 'MAHASISWA TERDAFTAR');

    // 1. Billing MySTIEPI
    await page.goto('/dashboard/billing');
    await expect(page.getByText(/SPP Non-Pendas/i).first()).toBeVisible({ timeout: 15_000 });

    // 2. Shell 2 E-Learning (UT_TUTON class MNJ102)
    await page.getByRole('link', { name: /Buka E-Learning/i }).click();
    await expect(page).toHaveURL(/\/elearning$/);
    await expect(page.getByText(/MNJ102/i).first()).toBeVisible({ timeout: 15_000 });
    await page
      .locator('a[href^="/elearning/kelas/"]')
      .filter({ hasText: /Masuk Ruang Tuton/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/elearning\/kelas\/.+\/sesi$/);

    // 3. Kembali ke MySTIEPI LKAM 8-Semester
    await page.goto('/dashboard/lkam');
    await expect(page.getByText('Rekapitulasi Kemajuan Studi (7 Rumus LKAM)')).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByRole('button', { name: /Sem 8 \(/i })).toBeVisible();
    await expect(page.getByText('**').first()).toBeVisible();

    // 4. Perpustakaan Digital: Rak Saya (KRS) -> Modal Detail BMP -> Flipbook
    await page.goto('/perpustakaan');
    await page.getByRole('button', { name: /Rak Saya \(KRS\)/i }).click();
    await expect(page.getByText('Buku Saya (Sesuai KRS Aktif)')).toBeVisible({ timeout: 15_000 });

    const bmpCard = page.getByRole('heading', {
      name: /BMP Manajemen Keuangan & Perbankan \(EKMA4116\)/i,
    });
    await expect(bmpCard).toBeVisible({ timeout: 10_000 });
    await bmpCard.click();

    await expect(page.getByText('Pratinjauan Terbuka Pustaka (RBV / BMP)')).toBeVisible();
    await expect(page.getByText(/EKMA4116 · Edisi 3/)).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: /Baca Flipbook/i }).click();
    await expect(page).toHaveURL(/\/perpustakaan\/baca\//);
    await expect(page.getByRole('button', { name: 'Halaman berikutnya' })).toBeVisible({
      timeout: 15_000,
    });
  });
});
