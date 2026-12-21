import { ArrowRight, CreditCard } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { MyTransactionItem } from '../../lib/api';
import type { KrsEnrollmentItem } from '../../lib/studentApi';
import { formatTransactionItemType, formatTransactionStatus } from '../../lib/uiLabels';
import type { PaymentModalData } from '../billing/PaymentModal';

interface StudentBerandaCoursesBillingSectionProps {
  activeCourses: KrsEnrollmentItem[];
  myTransactions: MyTransactionItem[];
  onOpenPayment: (data: PaymentModalData) => void;
}

export function StudentBerandaCoursesBillingSection({
  activeCourses,
  myTransactions,
  onOpenPayment,
}: StudentBerandaCoursesBillingSectionProps) {
  const [activeTab, setActiveTab] = useState<'courses' | 'billing'>('courses');
  const [courseFilter, setCourseFilter] = useState<string>('ALL');

  const visibleCourses = useMemo(() => {
    if (courseFilter === 'ALL') return activeCourses;
    return activeCourses.filter((item) => item.kelas.id === courseFilter);
  }, [activeCourses, courseFilter]);

  return (
    <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('courses')}
            className={`px-4 py-1.5 rounded-full font-mono text-xs font-bold uppercase cursor-pointer transition-colors ${
              activeTab === 'courses'
                ? 'bg-[#18181B] text-white'
                : 'bg-[#F7F5F0] text-zinc-700 hover:bg-zinc-200'
            }`}
          >
            Mata Kuliah ({activeCourses.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('billing')}
            className={`px-4 py-1.5 rounded-full font-mono text-xs font-bold uppercase cursor-pointer transition-colors ${
              activeTab === 'billing'
                ? 'bg-[#18181B] text-white'
                : 'bg-[#F7F5F0] text-zinc-700 hover:bg-zinc-200'
            }`}
          >
            Status Pembayaran ({myTransactions.length})
          </button>
        </div>

        {activeTab === 'billing' && (
          <Link
            to="/dashboard/billing"
            className="font-mono text-[11px] font-bold uppercase text-[#DC171F] hover:underline"
          >
            Buka Info Billing Lengkap →
          </Link>
        )}
        {activeTab === 'courses' && activeCourses.length > 0 && (
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            aria-label="Pilih Daftar Mata Kuliah"
            className="px-3 py-1.5 rounded-full border border-zinc-300 bg-[#F7F5F0] text-xs font-medium outline-none focus:border-[#DC171F]"
          >
            <option value="ALL">Semua Mata Kuliah Aktif</option>
            {activeCourses.map((c) => (
              <option key={c.kelas.id} value={c.kelas.id}>
                {c.kelas.mataKuliah.kodeMk} — {c.kelas.mataKuliah.namaMk}
              </option>
            ))}
          </select>
        )}
      </div>

      {activeTab === 'courses' ? (
        visibleCourses.length === 0 ? (
          <div className="p-6 text-center text-xs text-zinc-500">
            Belum ada mata kuliah aktif pada KRS semester ini.{' '}
            <Link to="/dashboard/krs" className="text-[#DC171F] font-bold underline">
              Buka Registrasi KRS
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleCourses.map((item) => (
              <Link
                key={item.id}
                to={`/elearning/kelas/${item.kelas.id}`}
                className="group bg-[#F7F5F0] border border-zinc-200/80 rounded-2xl p-4 hover:border-[#DC171F] transition-colors flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-white text-[#DC171F] border border-zinc-200">
                      {item.kelas.mataKuliah.kodeMk}
                    </span>
                    <span className="font-mono text-[11px] text-zinc-500">
                      {item.kelas.mataKuliah.sks} SKS • {item.kelas.namaKelas}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-sm text-[#18181B] group-hover:text-[#DC171F]">
                    {item.kelas.mataKuliah.namaMk}
                  </h3>
                  <p className="text-xs text-zinc-500">
                    Pengampu: {item.kelas.dosen?.user?.namaLengkap ?? 'Dosen STIEPI'}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-2.5 border-t border-zinc-200/80 font-mono text-[11px] font-bold uppercase text-[#18181B] group-hover:text-[#DC171F]">
                  <span>Masuk Sesi &amp; Materi</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </Link>
            ))}
          </div>
        )
      ) : myTransactions.length === 0 ? (
        <div className="p-6 text-center text-xs text-zinc-500">
          Belum ada riwayat tagihan atau pembayaran tercatat.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#F7F5F0] font-mono uppercase text-[10px] text-zinc-600">
              <tr>
                <th className="p-3">Nomor Billing</th>
                <th className="p-3">Jenis</th>
                <th className="p-3">Nominal</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {myTransactions.map((tx) => (
                <tr key={tx.id}>
                  <td className="p-3 font-mono font-bold">{tx.orderId}</td>
                  <td className="p-3 font-mono uppercase text-zinc-600">
                    {formatTransactionItemType(tx.itemType)}
                  </td>
                  <td className="p-3 font-mono">
                    Rp {Number(tx.amount).toLocaleString('id-ID')}
                  </td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold uppercase ${
                        tx.status === 'settlement'
                          ? 'bg-emerald-100 text-emerald-800'
                          : tx.status === 'pending'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-zinc-100 text-zinc-600'
                      }`}
                    >
                      {formatTransactionStatus(tx.status)}
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    {tx.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenPayment({
                            transactionId: tx.id,
                            orderId: tx.orderId,
                            amount: Number(tx.amount),
                            itemName: `${formatTransactionItemType(tx.itemType)} — ${tx.orderId}`,
                          })
                        }
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#DC171F] text-white font-mono text-[10px] font-bold uppercase cursor-pointer hover:bg-red-700"
                      >
                        <CreditCard className="w-3 h-3" /> Bayar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
