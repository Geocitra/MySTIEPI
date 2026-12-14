import { DIGITAL_LIBRARY_ITEMS } from '../../data/digitalLibrary';
import {
  API_ORIGIN,
  getAccessToken,
  publicApi,
  refreshAccessToken,
  resolvePublicFileUrl,
  type PublicDocumentItem,
} from '../../lib/api';
import type { UnifiedLibraryBook } from './libraryTypes';

export const STATIC_PUBLIC_BOOKS: UnifiedLibraryBook[] = DIGITAL_LIBRARY_ITEMS.map((item) => ({
  id: item.fileName,
  title: item.title,
  category: item.category,
  source: 'katalog',
  accessLevel: 'PUBLIC',
  canRead: true,
  inMyKrs: false,
  authorName: 'Tim Redaksi & Kajian Nasional',
  publisher: 'Perpustakaan Digital Umum STIEPI',
  description: `E-book umum kategori ${item.category} yang terbuka untuk masyarakat umum, pelajar, peserta pelatihan, maupun mahasiswa tanpa wajib login.`,
  viewCount: 0,
  href: `/library/${item.fileName}`,
  downloadName: item.fileName,
}));

export function mapPublicDocToBook(doc: PublicDocumentItem): UnifiedLibraryBook {
  return {
    id: `pubdoc-${doc.id}`,
    title: doc.judul,
    subtitle: 'E-Book & Publikasi Resmi STIEPI',
    category: 'Ekonomi & Energi',
    source: 'katalog',
    accessLevel: 'PUBLIC',
    canRead: true,
    inMyKrs: false,
    authorName: 'STIE Perbankan Indonesia',
    publisher: 'Perpustakaan Digital Umum STIEPI',
    description:
      doc.deskripsi ||
      'Dokumen atau e-book publik STIEPI Padang yang terbuka untuk masyarakat umum.',
    viewCount: 0,
    href: resolvePublicFileUrl(doc.fileUrl),
    downloadName: `${doc.judul.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`,
    kodeBahanAjar: doc.kodeBahanAjar ?? null,
    edisi: doc.edisi ?? null,
    jumlahModul: doc.jumlahModul ?? null,
    isbn: doc.isbn ?? null,
    tinjauanUrl: doc.tinjauanUrl ? resolvePublicFileUrl(doc.tinjauanUrl) : null,
    daftarIsiUrl: doc.daftarIsiUrl ? resolvePublicFileUrl(doc.daftarIsiUrl) : null,
    updatedAt: doc.createdAt,
  };
}

export type LibraryMaterialApiDto = NonNullable<
  Awaited<ReturnType<typeof publicApi.listLibraryMaterials>>
>['data'][number];

export function mapStudentMaterialToBook(m: LibraryMaterialApiDto): UnifiedLibraryBook {
  const courses = m.linkedCourses ?? (m.mataKuliah ? [m.mataKuliah] : []);
  const prodiLabels = Array.from(
    new Set(
      courses
        .map((c) => (c.prodi ? `${c.prodi.jenjang} ${c.prodi.namaProdi}` : null))
        .filter((v): v is string => Boolean(v))
    )
  );
  const semesterList = Array.from(
    new Set(courses.map((c) => c.semesterPaket).filter((n) => Number.isFinite(n)))
  ).sort((a, b) => a - b);

  return {
    id: m.id,
    title: m.judul,
    subtitle: m.mataKuliah
      ? `${m.mataKuliah.kodeMk} · ${m.mataKuliah.namaMk}`
      : undefined,
    kodeMk: m.mataKuliah?.kodeMk,
    prodiLabel:
      prodiLabels.length > 0
        ? prodiLabels.join(' / ')
        : m.mataKuliah?.prodi
          ? `${m.mataKuliah.prodi.jenjang} ${m.mataKuliah.prodi.namaProdi}`
          : 'RBV STIEPI Padang',
    sks: m.mataKuliah?.sks,
    kodeBahanAjar: m.kodeBahanAjar ?? null,
    edisi: m.edisi ?? null,
    jumlahModul: m.jumlahModul ?? null,
    isbn: m.isbn ?? null,
    tinjauanUrl: m.tinjauanUrl ? resolvePublicFileUrl(m.tinjauanUrl) : null,
    daftarIsiUrl: m.daftarIsiUrl ? resolvePublicFileUrl(m.daftarIsiUrl) : null,
    linkedCourses: courses,
    prodiIds: Array.from(
      new Set(
        courses
          .map((c) => c.prodi?.id)
          .filter((v): v is string => Boolean(v))
      )
    ),
    semesterList,
    category: 'Modul Kuliah (RBV)',
    source: m.sourceKind === 'BMP_DOCUMENT' ? 'katalog' : 'database',
    accessLevel: m.accessLevel ?? 'MAHASISWA',
    canRead: Boolean(m.canRead),
    inMyKrs: Boolean(m.inMyKrs),
    inMyProdi: Boolean(m.inMyProdi),
    authorName: m.authorName || 'Tim Dosen STIEPI',
    publisher: 'Ruang Baca Virtual STIEPI Padang',
    description: m.mataKuliah
      ? `Buku Materi Pokok (${m.kodeBahanAjar ?? m.mataKuliah.kodeMk}) untuk mata kuliah ${m.mataKuliah.kodeMk} — ${m.mataKuliah.namaMk} (${m.mataKuliah.sks} SKS).`
      : 'Modul perkuliahan resmi Ruang Baca Virtual STIEPI Padang.',
    viewCount: m.viewCount ?? 0,
    href: m.fileUrl ? resolvePublicFileUrl(m.fileUrl) : null,
    downloadName: `${m.judul.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`,
    updatedAt: m.updatedAt,
  };
}

async function fetchPdfBuffer(url: string, withAuth: boolean): Promise<ArrayBuffer> {
  const full = url.startsWith('http') || url.startsWith('/library/') ? url : `${API_ORIGIN}${url}`;
  let token = withAuth ? getAccessToken() : null;
  let res = await fetch(full, {
    credentials: 'include',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (res.status === 401 && withAuth) {
    const nextToken = await refreshAccessToken();
    if (nextToken) {
      token = nextToken;
      res = await fetch(full, {
        credentials: 'include',
        headers: { Authorization: `Bearer ${token}` },
      });
    }
  }
  if (!res.ok) {
    throw new Error(`Gagal memuat dokumen PDF (${res.status})`);
  }
  return res.arrayBuffer();
}

export interface ResolvedFlipbookPayload {
  book: UnifiedLibraryBook;
  locked: boolean;
  pdfData?: ArrayBuffer;
}

export async function resolveBookForFlipbook(rawBookId: string): Promise<ResolvedFlipbookPayload> {
  const bookId = decodeURIComponent(rawBookId);

  const staticBook = STATIC_PUBLIC_BOOKS.find((b) => b.id === bookId);
  if (staticBook && staticBook.href) {
    const pdfData = await fetchPdfBuffer(staticBook.href, false);
    return { book: staticBook, locked: false, pdfData };
  }

  const matRes = await publicApi.listLibraryMaterials();
  const mat = matRes?.data?.find((m) => m.id === bookId);
  if (mat) {
    const book = mapStudentMaterialToBook(mat);
    if (!book.canRead) {
      return { book, locked: true };
    }
    const openRes = await publicApi.openLibraryMaterial(book.id);
    const pdfData = await fetchPdfBuffer(openRes.data.fileUrl, true);
    return {
      book: { ...book, viewCount: openRes.data.accessCount },
      locked: false,
      pdfData,
    };
  }

  if (bookId.startsWith('pubdoc-')) {
    const docId = bookId.slice('pubdoc-'.length);
    const docsRes = await publicApi.listPublicDocuments('ALL');
    const found = docsRes?.data?.find((d) => d.id === docId);
    if (!found) {
      throw new Error('Dokumen atau e-book tidak ditemukan di server.');
    }
    const book = mapPublicDocToBook(found);
    if (book.kodeBahanAjar) {
      return { book: { ...book, accessLevel: 'MAHASISWA', canRead: false }, locked: true };
    }
    if (!book.href) {
      throw new Error('URL berkas dokumen tidak tersedia.');
    }
    const pdfData = await fetchPdfBuffer(book.href, Boolean(getAccessToken()));
    return { book, locked: false, pdfData };
  }

  throw new Error('E-book materi kuliah tidak ditemukan.');
}
