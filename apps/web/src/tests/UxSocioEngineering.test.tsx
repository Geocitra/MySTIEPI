import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { PesertaUmumDashboardSection } from '../components/dashboard/PesertaUmumDashboardSection';
import { portalUserApi } from '../lib/api';
import {
  formatPmbStatus,
  formatRoleLabel,
  formatSkemaLayananLabel,
  formatTransactionItemType,
  formatTransactionStatus,
} from '../lib/uiLabels';

describe('UX-PHASE-4 - UI/UX, Double-Submit Guards & Socio-Engineering Labels', () => {
  it('maps technical role, transaction, PMB, and service enums to Indonesian user-friendly labels', () => {
    expect(formatRoleLabel('admin_keuangan')).toBe('Admin Keuangan (BAUK)');
    expect(formatTransactionItemType('TUITION')).toBe('Tagihan SPP / UKT');
    expect(formatTransactionStatus('settlement')).toBe('Lunas');
    expect(formatPmbStatus('passed')).toBe('Lulus Seleksi');
    expect(formatSkemaLayananLabel('SIPAS_NON_TTM')).toContain('SIPAS Non-TTM');
  });

  it('surfaces PMB re-registration checkout error instead of swallowing silently and disables while busy', async () => {
    let rejectPromise!: (err: Error) => void;
    const spy = vi.spyOn(portalUserApi, 'checkoutPmbReRegistration').mockImplementation(
      () =>
        new Promise((_, reject) => {
          rejectPromise = reject;
        })
    );

    render(
      <MemoryRouter>
        <PesertaUmumDashboardSection
          myPmbApps={[
            {
              id: 'pmb-1',
              noPendaftaran: 'PMB-2026-001',
              status: 'passed',
              cbtScore: 85,
              createdAt: new Date().toISOString(),
              prodiPilihan1: { kodeProdi: 'MNJ', namaProdi: 'Manajemen', jenjang: 'S1' },
              period: { id: 'per-1', namaGelombang: 'Gelombang 1', jalur: 'reguler', biayaDaftarUlang: 500000 },
            },
          ]}
          pmbNotice={null}
          myTickets={[]}
          myTransactions={[]}
          myCertificates={[]}
          onSetPmbNotice={() => {}}
          onSetMyPmbApps={() => {}}
          onOpenPayment={() => {}}
        />
      </MemoryRouter>
    );

    expect(screen.getByText(/Mahasiswa Aktif/i)).toBeInTheDocument();
    const btn = screen.getByRole('button', { name: /Bayar Daftar Ulang/i });
    fireEvent.click(btn);
    expect(btn).toBeDisabled();

    rejectPromise(new Error('Koneksi pembayaran terputus'));
    await waitFor(() => {
      expect(screen.getByText('Koneksi pembayaran terputus')).toBeInTheDocument();
    });
    expect(btn).not.toBeDisabled();
    spy.mockRestore();
  });
});
