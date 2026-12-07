import { useEffect, useState } from 'react';
import { BarChart3, Download, RefreshCw } from 'lucide-react';

const day = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

export default function AnalyticsPanel({
  token,
  schoolId,
}: {
  token: string;
  schoolId: string;
}) {
  const [from, setFrom] = useState(day(-29));
  const [to, setTo] = useState(day(0));
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const c = new AbortController();
    setData(null);
    setError('');
    setLoading(true);
    fetch(
      '/api/v1/schools/' +
        encodeURIComponent(schoolId) +
        '/analytics/snapshot?' +
        new URLSearchParams({ from, to }),
      { headers: { Authorization: 'Bearer ' + token }, signal: c.signal }
    )
      .then(async r => {
        const j = await r.json();
        if (!r.ok) throw Error(j.error?.message || 'Laporan gagal');
        return j.data;
      })
      .then(d => {
        if (!c.signal.aborted) {
          setData(d);
          setLoading(false);
        }
      })
      .catch(e => {
        if (!c.signal.aborted) {
          setError(e.message);
          setLoading(false);
        }
      });
    return () => c.abort();
  }, [token, schoolId, from, to]);

  const fmt = (n: number | null, suffix = '') =>
    n === null || n === undefined ? '—' : n.toLocaleString('id-ID') + suffix;

  const save = () => {
    if (!data) return;
    const rows = [
      ['Tanggal', 'Presensi tercatat', 'Hadir/terlambat', 'Persentase'],
      ...data.dailyAttendance.map((d: any) => [d.date, d.recorded, d.present, d.rate]),
    ];
    const url = URL.createObjectURL(
      new Blob([rows.map(r => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8' })
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = 'edumora-presensi-agregat.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="space-y-4 rounded-2xl border border-[#e8e3d8] bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-indigo-700 dark:text-amber-300" />
          <h2 className="font-serif text-base font-bold text-stone-900 dark:text-white">
            Analitik sekolah · catatan aktual
          </h2>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-[11px] font-medium text-stone-600 dark:text-slate-400">
            Mulai
            <input
              className="mt-0.5 block rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              type="date"
              value={from}
              onChange={e => {
                if (e.target.value) setFrom(e.target.value);
              }}
            />
          </label>
          <label className="text-[11px] font-medium text-stone-600 dark:text-slate-400">
            Selesai
            <input
              className="mt-0.5 block rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              type="date"
              value={to}
              onChange={e => {
                if (e.target.value) setTo(e.target.value);
              }}
            />
          </label>
          {data && (
            <button
              type="button"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-stone-300 bg-[#fbf8f1] px-3 py-1.5 text-xs font-semibold text-stone-800 transition hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              onClick={save}
            >
              <Download className="h-3.5 w-3.5" />
              Unduh CSV presensi agregat
            </button>
          )}
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200"
        >
          {error}
        </p>
      )}

      {loading && !error && (
        <div className="flex items-center gap-2 py-4 text-xs text-stone-500">
          <RefreshCw className="h-3.5 w-3.5 animate-spin text-indigo-700" />
          Menghitung metrik aktual…
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
            {[
              ['Siswa aktif', fmt(data.studentCount)],
              ['Guru aktif', fmt(data.teacherCount)],
              ['Kehadiran tercatat', fmt(data.attendanceRate, '%')],
              ['Pembayaran tagihan jatuh tempo', fmt(data.feeCollectionRate, '%')],
              ['Rata-rata nilai (normalisasi)', fmt(data.averageGpa, '%')],
              ['Catatan presensi', fmt(data.attendanceRecorded)],
              ['Entri nilai', fmt(data.gradedEntries)],
            ].map(([k, v]) => (
              <div
                key={k}
                className="rounded-xl border border-stone-200 bg-[#fbf8f1]/80 p-3 dark:border-slate-800 dark:bg-slate-900/70"
              >
                <p className="text-[11px] leading-snug text-stone-500 dark:text-slate-400">{k}</p>
                <p className="mt-1 font-mono text-lg font-bold tabular-nums text-stone-900 dark:text-white">
                  {v}
                </p>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-stone-500 dark:text-slate-400">
            Persentase kehadiran dihitung dari presensi yang tercatat, bukan estimasi semua siswa. —
            berarti tidak tersedia atau modul tidak aktif.
          </p>

          {data.dailyAttendance.length === 0 ? (
            <p className="rounded-xl border border-dashed border-stone-300 px-3 py-4 text-center text-xs text-stone-500 dark:border-slate-700">
              Belum ada catatan presensi pada rentang tanggal yang dipilih.
            </p>
          ) : (
            <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1 text-xs">
              {data.dailyAttendance.map((d: any) => (
                <div
                  className="grid grid-cols-[96px_1fr_56px] items-center gap-3 py-0.5"
                  key={d.date}
                >
                  <span className="font-mono text-stone-600 dark:text-slate-300">{d.date}</span>
                  <div className="h-2 overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-indigo-700 dark:bg-amber-400"
                      style={{ width: `${Math.min(100, Math.max(0, Number(d.rate || 0)))}%` }}
                    />
                  </div>
                  <span className="text-right font-mono font-semibold tabular-nums text-stone-800 dark:text-slate-200">
                    {fmt(d.rate, '%')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
