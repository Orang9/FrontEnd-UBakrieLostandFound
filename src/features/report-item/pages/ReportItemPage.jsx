import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';
import { useToast } from '../../../app/providers/ToastProvider.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { paths } from '../../../app/router/paths.js';
import { ReportCategoryField } from '../components/ReportCategoryField.jsx';
import { ReportPhotoField } from '../components/ReportPhotoField.jsx';
import { createItemReport } from '../api/reportItemApi.js';

const reportTypes = [
  { value: 'found', label: 'Barang Temuan' },
  { value: 'lost', label: 'Barang Hilang' },
];

function describeSubmitError(error) {
  const retry = 'Isian Anda tetap tersimpan, silakan tekan "Kirim Laporan" lagi.';
  if (!error?.response) {
    return `Laporan tidak dapat dikirim karena koneksi ke server terputus. Periksa koneksi internet Anda. ${retry}`;
  }
  const status = error.response.status;
  const serverMessage = error.response.data?.message;
  if (status === 400 || status === 422) {
    return `Laporan ditolak: ${serverMessage ?? 'data belum lengkap atau tidak valid'}. Perbaiki isian lalu kirim ulang.`;
  }
  if (status === 401) {
    return 'Sesi login Anda berakhir. Silakan masuk kembali, lalu kirim ulang laporan.';
  }
  if (status === 413) {
    return `Ukuran foto terlalu besar (maksimal 5 MB). Ganti foto lalu kirim ulang.`;
  }
  return `Server sedang mengalami gangguan (kode ${status}). Tunggu sebentar. ${retry}`;
}

export function ReportItemPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { notify } = useToast();
  const initialType = searchParams.get('type') === 'lost' ? 'lost' : 'found';
  const [reportType, setReportType] = useState(initialType);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedReport, setSubmittedReport] = useState(null);
  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    // Bawaan Umum: barang umum tidak boleh ikut diburamkan bila pelapor
    // tidak mengubah kategori (BUG-05).
    defaultValues: { category: 'general' },
  });
  const category = watch('category');
  const isSensitive = category === 'sensitive';

  async function onSubmit(values) {
    setSubmitting(true);
    setSubmitError('');
    try {
      const formData = new FormData();
      Object.entries(values).forEach(([key, value]) => {
        if (key === 'photo') {
          if (value?.[0]) formData.append('photo', value[0]);
        } else if (value !== undefined) formData.append(key, value);
      });
      formData.append('type', reportType);
      const created = await createItemReport(formData);
      setSubmittedReport({
        id: created?.item_id ?? created?.id ?? null,
        name: values.name,
      });
      notify('Laporan terkirim dan menunggu tinjauan Admin BEM.', 'success');
      window.scrollTo?.({ top: 0, behavior: 'smooth' });
    } catch (error) {
      const message = describeSubmitError(error);
      setSubmitError(message);
      notify('Laporan belum terkirim. Lihat keterangan di atas form.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="report-page">
      <header className="report-hero">
        <div className="report-hero-content">
          <button
            className="report-back-button"
            type="button"
            aria-label="Kembali"
            onClick={() =>
              navigate(location.key === 'default' ? paths.home : -1)
            }
          >
            <ArrowLeft size={22} aria-hidden="true" />
          </button>
          <h1>Lapor Barang</h1>
        </div>
      </header>

      <div className="report-content">
        <div
          className="report-segmented"
          role="group"
          aria-label="Jenis laporan"
        >
          {reportTypes.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              className={`report-segment${reportType === value ? ' is-active' : ''}`}
              aria-pressed={reportType === value}
              onClick={() => setReportType(value)}
            >
              {label}
            </button>
          ))}
        </div>
        {submittedReport && (
          <section className="report-success" role="status" aria-live="polite">
            <CheckCircle2 size={28} aria-hidden="true" />
            <div>
              <h2>Laporan berhasil dikirim</h2>
              <p>
                {submittedReport.name}
                {submittedReport.id ? ` (Laporan #${submittedReport.id})` : ''}{' '}
                sedang menunggu tinjauan Admin BEM. Barang akan tampil di
                katalog setelah diterima, dan Anda dapat memantau statusnya di
                Riwayat Lapor.
              </p>
              <div className="report-success-actions">
                <Link className="button button-primary" to={`${paths.profile}?tab=reports`}>
                  Lihat Riwayat Lapor
                </Link>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => {
                    reset({ category: 'general' });
                    setSubmittedReport(null);
                  }}
                >
                  Buat laporan lain
                </button>
              </div>
            </div>
          </section>
        )}
        {!submittedReport && (
        <form
          className="report-form"
          noValidate
          onSubmit={handleSubmit(onSubmit)}
        >
          {submitError && <p className="report-error" role="alert">{submitError}</p>}
          <label className="report-field" htmlFor="item-name">
            <span>Nama barang</span>
            <input
              id="item-name"
              type="text"
              placeholder="Contoh: Dompet kulit hitam"
              aria-invalid={Boolean(errors.name)}
              {...register('name', { required: 'Nama barang wajib diisi.' })}
            />
            {errors.name && (
              <span className="report-error">{errors.name.message}</span>
            )}
          </label>

          <ReportCategoryField
            category={category}
            error={errors.category}
            isSensitive={isSensitive}
            register={register}
          />

          <label className="report-field" htmlFor="item-location">
            <span>{reportType === 'lost' ? 'Lokasi hilang' : 'Lokasi ditemukan'}</span>
            <input
              id="item-location"
              type="text"
              placeholder={
                reportType === 'lost'
                  ? 'Contoh: Kantin gedung A'
                  : 'Contoh: Kantin gedung A'
              }
              aria-invalid={Boolean(errors.location)}
              {...register('location', { required: 'Lokasi wajib diisi.' })}
            />
            {errors.location && (
              <span className="report-error">{errors.location.message}</span>
            )}
          </label>

          <div className="report-datetime-grid">
            <label className="report-field" htmlFor="item-date">
              <span>Tanggal</span>
              <input
                id="item-date"
                type="date"
                aria-invalid={Boolean(errors.date)}
                {...register('date', { required: 'Tanggal wajib diisi.' })}
              />
              {errors.date && (
                <span className="report-error">{errors.date.message}</span>
              )}
            </label>
            <label className="report-field" htmlFor="item-time">
              <span>Waktu</span>
              <input
                id="item-time"
                type="time"
                aria-invalid={Boolean(errors.time)}
                {...register('time', { required: 'Waktu wajib diisi.' })}
              />
              {errors.time && (
                <span className="report-error">{errors.time.message}</span>
              )}
            </label>
          </div>

          <ReportPhotoField
            errors={errors}
            isSensitive={isSensitive}
            register={register}
          />

          <label className="report-field" htmlFor="item-description">
            <span>Deskripsi</span>
            <textarea
              id="item-description"
              rows={4}
              placeholder="Tambahkan ciri-ciri barang"
              {...register('description')}
            />
          </label>

          <div className="report-submit-area">
            <Button className="report-submit-button" type="submit" disabled={submitting}>
              {submitting ? 'Mengirim...' : 'Kirim Laporan'}
            </Button>
            <p>Laporan akan ditampilkan setelah ditinjau Admin BEM.</p>
          </div>
        </form>
        )}
      </div>
    </div>
  );
}
