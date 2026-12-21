import { downloadAuthenticatedFile } from './api';
import { studentApi } from './studentApi';

export function isVideoMaterialUrl(fileUrl: string): boolean {
  return (
    /\.(mp4|webm)(\?.*)?$/i.test(fileUrl) ||
    /(youtube\.com|youtu\.be|vimeo\.com|drive\.google\.com)/i.test(fileUrl)
  );
}

export async function openStudentMaterialItem(params: {
  bahanId: string;
  fileUrl: string;
  judul: string;
  onOpenVideo: (video: { title: string; fileUrl: string }) => void;
  onRefresh?: () => Promise<void>;
}): Promise<void> {
  const { bahanId, fileUrl, judul, onOpenVideo, onRefresh } = params;
  await studentApi.trackBahanAjarAccess(bahanId);
  if (isVideoMaterialUrl(fileUrl)) {
    onOpenVideo({ title: judul, fileUrl });
  } else {
    await downloadAuthenticatedFile(fileUrl, judul);
  }
  if (onRefresh) {
    await onRefresh();
  }
}
