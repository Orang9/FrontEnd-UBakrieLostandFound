import { apiClient } from '../../../lib/apiClient.js';

export async function getDashboardSummary(params) {
  const { data } = await apiClient.get('/admin/dashboard', { params });
  return data;
}

export async function getReportSummary(year) {
  const { data } = await apiClient.get('/admin/reports/summary', {
    params: { year },
  });
  return data?.data ?? data;
}

async function downloadPdf(url, params, fallbackName) {
  const response = await apiClient.get(url, {
    params,
    responseType: 'blob',
    timeout: 60_000,
  });
  const disposition = response.headers?.['content-disposition'] ?? '';
  const match = /filename="?([^";]+)"?/i.exec(disposition);
  const filename = match?.[1] ?? fallbackName;
  const blobUrl = URL.createObjectURL(
    new Blob([response.data], { type: 'application/pdf' }),
  );
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}

export function downloadMonthlyReport(month) {
  return downloadPdf(
    '/admin/reports/monthly',
    { month },
    `Laporan_Bulanan_${month}.pdf`,
  );
}

export function downloadAnnualReport(year) {
  return downloadPdf(
    '/admin/reports/annual',
    { year },
    `Laporan_Tahunan_${year}.pdf`,
  );
}
