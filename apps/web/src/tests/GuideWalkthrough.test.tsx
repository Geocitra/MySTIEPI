import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PortalTopbar } from '../components/layouts/PortalTopbar';
import { GuidedWalkthrough } from '../components/ui/GuidedWalkthrough';
import { InfoTooltip } from '../components/ui/InfoTooltip';
import { resolveWalkthroughForRoute } from '../config/walkthroughRegistry';

describe('InfoTooltip & GuidedWalkthrough', () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it('InfoTooltip: membuka penjelasan saat diklik, menutup via Escape & klik luar tanpa memicu parent', () => {
    const onParentClick = vi.fn();
    render(
      <div onClick={onParentClick}>
        <span>Label Utama</span>
        <InfoTooltip title="Skema SIPAS" description="Paket semester tetap dari kampus." />
        <button type="button">Area Luar</button>
      </div>
    );

    const trigger = screen.getByRole('button', { name: /Info Skema SIPAS/i });
    fireEvent.click(trigger);

    expect(onParentClick).not.toHaveBeenCalled();
    expect(screen.getByRole('tooltip')).toBeTruthy();
    expect(screen.getByText('Paket semester tetap dari kampus.')).toBeTruthy();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).toBeNull();

    fireEvent.click(trigger);
    expect(screen.getByRole('tooltip')).toBeTruthy();
    fireEvent.mouseDown(screen.getByRole('button', { name: 'Area Luar' }));
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('GuidedWalkthrough: melewati target yang belum muncul, menavigasi Lanjut/Kembali, dan menyimpan status selesai', () => {
    const onClose = vi.fn();
    render(
      <div>
        <div data-tour="step-1">Area Pertama</div>
        <div data-tour="step-3">Area Ketiga</div>
        <GuidedWalkthrough
          open={true}
          onClose={onClose}
          guide={{
            id: 'test-guide',
            pageTitle: 'Halaman Uji',
            steps: [
              { target: '[data-tour="step-1"]', title: 'Langkah Satu', description: 'Info satu.' },
              { target: '[data-tour="missing"]', title: 'Tersembunyi', description: 'Harus dilewati.' },
              { target: '[data-tour="step-3"]', title: 'Langkah Dua', description: 'Info tiga.' },
            ],
          }}
        />
      </div>
    );

    expect(screen.getByText(/Langkah 1 \/ 2/i)).toBeTruthy();
    expect(screen.getByText('Langkah Satu')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Lanjut/i }));
    expect(screen.getByText(/Langkah 2 \/ 2/i)).toBeTruthy();
    expect(screen.getByText('Langkah Dua')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Kembali/i }));
    expect(screen.getByText('Langkah Satu')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Lanjut/i }));
    fireEvent.click(screen.getByRole('button', { name: /Selesai/i }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('mystiepi_tour_seen_test-guide')).toBe('1');
  });

  it('resolveWalkthroughForRoute: mengembalikan panduan yang tepat untuk seluruh role, tab, dan ruang kelas', () => {
    expect(resolveWalkthroughForRoute('/dashboard/admin/akademik', '?tab=akademik', 'admin_akademik')?.id).toBe(
      'admin-akademik-akademik'
    );
    expect(resolveWalkthroughForRoute('/dashboard/admin/akademik', '', 'admin_keuangan')?.id).toBe(
      'admin-akademik-tuition'
    );
    expect(resolveWalkthroughForRoute('/dashboard/admin/akademik', '?tab=pmb', 'admin_kemahasiswaan')?.id).toBe(
      'admin-akademik-pmb'
    );
    expect(resolveWalkthroughForRoute('/dashboard/admin/academy', '?tab=skema', 'admin_academy')?.id).toBe(
      'admin-academy-skema'
    );
    expect(resolveWalkthroughForRoute('/dashboard/krs', '', 'mahasiswa')?.id).toBe('student-krs');
    expect(resolveWalkthroughForRoute('/elearning/kelas/abc/sesi', '', 'mahasiswa')?.id).toBe('student-sesi');
    expect(resolveWalkthroughForRoute('/elearning/kelas/abc/tanya-ai', '', 'mahasiswa')?.id).toBe(
      'student-tanya-ai'
    );
    expect(resolveWalkthroughForRoute('/elearning/dosen/kelas/abc/materi', '', 'dosen')?.id).toBe(
      'dosen-materi'
    );
    expect(resolveWalkthroughForRoute('/dashboard/dosen/perwalian', '', 'dosen')?.id).toBe('dosen-perwalian');
    expect(resolveWalkthroughForRoute('/dashboard/asesor', '', 'instruktur_asesor')?.id).toBe('asesor-academy');
  });

  it('PortalTopbar: menampilkan tombol Panduan saat hasGuide aktif dan memanggil onOpenGuide', () => {
    const onOpenGuide = vi.fn();
    render(
      <MemoryRouter>
        <PortalTopbar
          userRole="mahasiswa"
          pageTitle="KRS & Kelas"
          sidebarCollapsed={false}
          bellOpen={false}
          bellRef={createRef()}
          announcements={[]}
          hasGuide={true}
          onOpenGuide={onOpenGuide}
          onOpenMobileSidebar={vi.fn()}
          onToggleDesktopSidebar={vi.fn()}
          onToggleBell={vi.fn()}
          onLogout={vi.fn()}
        />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Buka panduan halaman/i }));
    expect(onOpenGuide).toHaveBeenCalledTimes(1);
  });
});
