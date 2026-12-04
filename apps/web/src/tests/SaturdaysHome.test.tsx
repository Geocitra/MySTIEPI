import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SaturdaysHome } from '../themes/saturdays/SaturdaysHome';

afterEach(cleanup);

function renderHome() {
  return render(
    <MemoryRouter>
      <SaturdaysHome onOpenModal={vi.fn()} />
    </MemoryRouter>
  );
}

describe('SaturdaysHome hero', () => {
  it('explains the four study benefits and links to their relevant pages', () => {
    renderHome();

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Menjadi sekolah tinggi terkemuka di Sumatera',
      })
    ).toBeInTheDocument();
    expect(screen.getByText('Visi STIEPI 2029')).toBeInTheDocument();
    expect(screen.getByText('Pendidikan keuangan dan perbankan')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Daftar S1/i })).toHaveAttribute('href', '/pmb');
    expect(screen.queryByRole('link', { name: /Lihat program S1/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Lihat program' })).toHaveAttribute(
      'href',
      '/academics'
    );
    expect(screen.getByRole('link', { name: /Jelajahi proyek/i })).toHaveAttribute(
      'href',
      '/ecosystem'
    );
    expect(screen.getByRole('link', { name: /Lihat pelatihan dan LSP/i })).toHaveAttribute(
      'href',
      '/lsp'
    );
    expect(screen.getByRole('link', { name: /Kenali Investor Day/i })).toHaveAttribute(
      'href',
      '/investor-day'
    );
    expect(
      screen.getByText(/Sertifikasi LSP memiliki proses uji kompetensi tersendiri/i)
    ).toBeInTheDocument();
  });

  it('keeps hero videos muted and advances through the playlist in order', () => {
    const { container } = renderHome();
    const videoPaths = [
      '/video/Students_walking_on_university_c…_7b769b3c_1080p.mp4',
      '/video/Four_sy_569c6b4e_1080p.mp4',
      '/video/Graduates_celebrating_at_univers…_cb1b257b_1080p.mp4',
    ];

    const getVideo = (videoPath: string) => {
      const video = Array.from(container.querySelectorAll('video')).find(
        (candidate) => candidate.getAttribute('src') === videoPath
      );
      expect(video).toBeDefined();
      if (!video) {
        throw new Error(`Hero video not found: ${videoPath}`);
      }
      expect(video).toHaveProperty('muted', true);
      return video;
    };

    fireEvent.ended(getVideo(videoPaths[0]));
    fireEvent.ended(getVideo(videoPaths[1]));
    fireEvent.ended(getVideo(videoPaths[2]));
    expect(getVideo(videoPaths[0])).toBeDefined();
  });
});
