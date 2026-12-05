import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { KpiCard } from '../../../components/domain/KpiCard.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import {
  downloadAnnualReport,
  downloadMonthlyReport,
  getDashboardSummary,
  getReportSummary,
} from '../api/dashboardApi.js';

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

function currentJakartaMonth() {
  // en-CA menghasilkan format YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .format(new Date())
    .slice(0, 7);
}

function formatHandover(days) {
  if (days === null || days === undefined || days === '') return '-';
  return `${days} hari`;
}

export function DashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(currentJakartaMonth);
  const [selectedYear, setSelectedYear] = useState(() =>
    Number(currentJakartaMonth().slice(0, 4)),
  );
  const [summary, setSummary] = useState(null);
  const [summaryError, setSummaryError] = useState('');
  const [downloading, setDownloading] = useState('');
  const [downloadError, setDownloadError] = useState('');

  useEffect(() => {
    let active = true;
    setSummaryError('');
    getReportSummary(selectedYear)
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch((requestError) => {
        if (!active) return;
        setSummary(null);
        setSummaryError(
          requestError.response?.data?.message ||
            'Ringkasan bulanan tidak dapat dimuat.',
        );
      });
    return () => {
      active = false;
    };
  }, [selectedYear]);

  async function handleDownload(kind) {
    setDownloading(kind);
    setDownloadError('');
    try {
      if (kind === 'monthly') await downloadMonthlyReport(selectedMonth);
      else await downloadAnnualReport(selectedYear);
    } catch {
      setDownloadError(
        'Laporan PDF tidak dapat diunduh. Periksa koneksi lalu coba lagi.',
      );
    } finally {
      setDownloading('');
    }
  }

  const months = summary?.months ?? [];
  const chartMax = Math.max(
    1,
    ...months.map((month) =>
      Math.max(month.total_reports || 0, month.claims_submitted || 0),
    ),
  );
  const currentYear = Number(currentJakartaMonth().slice(0, 4));
  const yearOptions = [currentYear, currentYear - 1, currentYear - 2];

  useEffect(() => {
    getDashboardSummary()
      .then((response) => setDashboard(response.data))
      .catch((requestError) =>
        setError(
          requestError.response?.data?.message ||
            'Dashboard tidak dapat dimuat.',
        ),
      );
  }, []);

  const itemSummary = dashboard?.items || {};
  const distribution = [
    {
      label: 'Laporan aktif',
      count: itemSummary.active_lost || 0,
      tone: 'info',
    },
    {
      label: 'Tersedia',
      count: itemSummary.available_found || 0,
      tone: 'success',
    },
    { label: 'Diklaim', count: itemSummary.claimed || 0, tone: 'info' },
    {
      label: 'Didonasikan / Diarsipkan',
      count: itemSummary.donated || 0,
      tone: 'muted',
    },
  ];

  return (
    <div className="admin-page dashboard-page">
      <header className="admin-page-header">
        <div>
          <p className="admin-eyebrow">Ringkasan operasional</p>
          <h1>Dashboard Monitoring</h1>
          <p className="admin-page-description">
            Pantau laporan barang, klaim, dan perpindahan barang di kampus.
          </p>
        </div>
        <span className="admin-preview-label">Data database</span>
      </header>
      {error && (
        <p className="admin-data-note" role="alert">
          {error}
        </p>
      )}

      <section className="dashboard-kpis" aria-label="Metrik utama">
        <KpiCard
          label="Total Laporan"
          value={itemSummary.total_items ?? '-'}
          detail="Total barang tercatat"
        />
        <KpiCard
          label="Rasio Klaim Berhasil"
          value={
            dashboard?.claims?.success_rate_percentage !== undefined
              ? `${dashboard.claims.success_rate_percentage}%`
              : '-'
          }
          detail="Rasio klaim berhasil"
        />
        <KpiCard
          label="Rata-rata Waktu Serah-Terima"
          value={formatHandover(dashboard?.claims?.avg_handover_turnaround_days)}
          detail="Rata-rata pemrosesan"
        />
        <KpiCard
          label="Barang tersedia"
          value={itemSummary.available_found ?? '-'}
          detail="Barang temuan siap diklaim"
        />
      </section>

      <section className="dashboard-analytics" aria-label="Analisis laporan">
        <article className="admin-panel dashboard-chart-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Laporan &amp; Klaim per Bulan</h2>
              <p>
                {summary
                  ? `${summary.totals?.total_reports ?? 0} laporan dan ${summary.totals?.claims_submitted ?? 0} klaim sepanjang ${summary.year}`
                  : summaryError || 'Memuat ringkasan bulanan...'}
              </p>
            </div>
            <label className="dashboard-year-select">
              <span>Tahun</span>
              <select
                value={selectedYear}
                onChange={(event) => setSelectedYear(Number(event.target.value))}
              >
                {yearOptions.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div
            className="dashboard-chart"
            role="img"
            aria-label="Grafik batang laporan dan klaim per bulan"
          >
            <div className="dashboard-chart-legend" aria-hidden="true">
              <span className="is-reports">Laporan</span>
              <span className="is-claims">Klaim</span>
            </div>
            <div className="dashboard-chart-grid is-yearly">
              {(months.length
                ? months
                : SHORT_MONTHS.map((_, index) => ({ month: index + 1 }))
              ).map((month) => {
                const reports = month.total_reports || 0;
                const claims = month.claims_submitted || 0;
                const label = SHORT_MONTHS[month.month - 1];
                return (
                  <div className="dashboard-chart-month" key={month.month}>
                    <div className="dashboard-chart-bars">
                      <span
                        className="dashboard-chart-bar is-reports"
                        style={{ height: `${(reports / chartMax) * 100}%` }}
                        title={`${label}: ${reports} laporan`}
                      />
                      <span
                        className="dashboard-chart-bar is-claims"
                        style={{ height: `${(claims / chartMax) * 100}%` }}
                        title={`${label}: ${claims} klaim`}
                      />
                    </div>
                    <span className="dashboard-chart-month-label">{label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </article>

        <article className="admin-panel dashboard-distribution-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Distribusi Status Barang</h2>
              <p>{itemSummary.total_items ?? 0} barang terdata</p>
            </div>
          </div>
          <div className="dashboard-distribution">
            {distribution.map((status) => (
              <div className="dashboard-distribution-row" key={status.label}>
                <div className="dashboard-distribution-label">
                  <span>{status.label}</span>
                  <strong>{status.count}</strong>
                </div>
                <div
                  className="dashboard-progress-track"
                  role="meter"
                  aria-label={status.label}
                  aria-valuemin="0"
                  aria-valuemax={itemSummary.total_items || 1}
                  aria-valuenow={status.count}
                >
                  <span
                    className={`dashboard-progress-fill tone-${status.tone}`}
                    style={{
                      width: `${(status.count / (itemSummary.total_items || 1)) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section
        className="admin-panel dashboard-report-panel"
        aria-label="Unduh laporan periodik"
      >
        <div className="admin-panel-heading">
          <div>
            <h2>Laporan Periodik (PDF)</h2>
            <p>
              Laporan bulanan berisi detail barang masuk, serah-terima, dan
              donasi. Laporan Tahunan menggabungkan 12 laporan bulanan.
            </p>
          </div>
        </div>
        <div className="dashboard-report-actions">
          <div className="dashboard-report-row">
            <label>
              <span>Bulan</span>
              <input
                type="month"
                value={selectedMonth}
                max={currentJakartaMonth()}
                onChange={(event) => setSelectedMonth(event.target.value)}
              />
            </label>
            <Button
              type="button"
              onClick={() => handleDownload('monthly')}
              disabled={!selectedMonth || Boolean(downloading)}
            >
              <Download size={16} aria-hidden="true" />
              {downloading === 'monthly'
                ? 'Menyiapkan...'
                : 'Unduh Laporan Bulanan'}
            </Button>
          </div>
          <div className="dashboard-report-row">
            <label>
              <span>Tahun</span>
              <select
                value={selectedYear}
                onChange={(event) => setSelectedYear(Number(event.target.value))}
              >
                {yearOptions.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </label>
            <Button
              type="button"
              variant="secondary"
              onClick={() => handleDownload('annual')}
              disabled={Boolean(downloading)}
            >
              <Download size={16} aria-hidden="true" />
              {downloading === 'annual'
                ? 'Menyiapkan...'
                : 'Unduh Laporan Tahunan'}
            </Button>
          </div>
        </div>
        {downloadError && (
          <p className="admin-data-note" role="alert">
            {downloadError}
          </p>
        )}
      </section>
    </div>
  );
}
