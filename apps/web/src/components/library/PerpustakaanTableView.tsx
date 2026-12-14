import { BookOpen, Eye, Lock, Unlock } from 'lucide-react';
import type { UnifiedLibraryBook } from './libraryTypes';

interface PerpustakaanTableViewProps {
  items: UnifiedLibraryBook[];
  onSelectBook: (book: UnifiedLibraryBook) => void;
  onOpenFlipbook: (book: UnifiedLibraryBook) => void;
}

export function PerpustakaanTableView({
  items,
  onSelectBook,
  onOpenFlipbook,
}: PerpustakaanTableViewProps) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white">
      <table className="w-full text-left border-collapse text-xs">
        <thead className="bg-[#18181B] text-white font-mono text-[10px] uppercase tracking-wider">
          <tr>
            <th className="p-3.5">Kode MK / Tipe</th>
            <th className="p-3.5">Judul Pustaka &amp; Edisi</th>
            <th className="p-3.5">Prodi / Semester</th>
            <th className="p-3.5">Akses</th>
            <th className="p-3.5 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-200">
          {items.map((item) => (
            <tr key={item.id} className="hover:bg-[#F7F5F0]/70 transition-colors">
              <td className="p-3.5 font-mono font-bold text-[#DC171F] whitespace-nowrap">
                {item.kodeBahanAjar ?? item.kodeMk ?? item.category}
              </td>
              <td className="p-3.5">
                <div className="font-bold text-[#18181B]">{item.title}</div>
                <div className="text-[11px] text-zinc-500 mt-0.5">
                  {item.authorName}
                  {item.edisi ? ` • ${item.edisi}` : ''}
                  {item.jumlahModul ? ` • ${item.jumlahModul} Modul` : ''}
                  {item.isbn ? ` • ISBN ${item.isbn}` : ''}
                </div>
              </td>
              <td className="p-3.5 text-[11px] text-zinc-600">
                {item.prodiLabel ?? 'Umum'}
                {item.semesterList && item.semesterList.length > 0
                  ? ` (Sem. ${item.semesterList.join(', ')})`
                  : ''}
              </td>
              <td className="p-3.5 whitespace-nowrap">
                {item.accessLevel === 'PUBLIC' ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-emerald-800">
                    <Unlock className="h-3 w-3" /> Umum
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-red-800">
                    <Lock className="h-3 w-3" /> RBV
                  </span>
                )}
              </td>
              <td className="p-3.5 text-right whitespace-nowrap space-x-1.5">
                <button
                  type="button"
                  onClick={() => onSelectBook(item)}
                  className="inline-flex items-center gap-1 rounded-full border border-zinc-300 bg-white px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-zinc-700 hover:border-[#18181B] cursor-pointer"
                >
                  <Eye className="h-3 w-3" /> Detail
                </button>
                <button
                  type="button"
                  onClick={() => onOpenFlipbook(item)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#18181B] px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-white hover:bg-[#DC171F] cursor-pointer"
                >
                  <BookOpen className="h-3 w-3" /> Baca
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
