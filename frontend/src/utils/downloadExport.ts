import api from './api';
import toast from 'react-hot-toast';

/**
 * GET /exports/... — expects .xlsx. Shows server JSON errors as toast.
 */
export async function downloadExportBlob(
  relativePath: string,
  filename: string,
  params?: Record<string, string | number | boolean>
): Promise<void> {
  const path = relativePath.startsWith('/') ? relativePath : `/${relativePath}`;
  try {
    const res = await api.get(path, {
      params,
      responseType: 'blob',
    });
    const blob = res.data as Blob;
    const ct = (res.headers['content-type'] || '').toLowerCase();
    if (ct.includes('application/json') || (blob.type && blob.type.includes('json'))) {
      const text = await blob.text();
      try {
        const j = JSON.parse(text) as { message?: string };
        toast.error(j.message || 'Export failed');
      } catch {
        toast.error('Export failed');
      }
      return;
    }
    if (!blob || blob.size === 0) {
      toast.error('Empty file');
      return;
    }
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
    toast.success('Download started');
  } catch (e: unknown) {
    const ax = e as { response?: { data?: Blob; status?: number } };
    const data = ax.response?.data;
    if (data instanceof Blob) {
      try {
        const text = await data.text();
        const j = JSON.parse(text) as { message?: string };
        toast.error(j.message || 'Export failed');
        return;
      } catch {
        /* fall through */
      }
    }
    if (ax.response?.status === 403) {
      toast.error('Admin or manager access required');
      return;
    }
    toast.error('Export failed');
  }
}
