import { useEffect, useState } from 'react';
import { BookMarked, RefreshCw, Sparkles } from 'lucide-react';

const field =
  'mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';

export default function KnowledgePanel({
  token,
  schoolId,
}: {
  token: string;
  schoolId: string;
}) {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [confirmIndexId, setConfirmIndexId] = useState<string | null>(null);

  const base = '/api/v1/schools/' + encodeURIComponent(schoolId) + '/knowledge/documents';
  const api = async (path = '', body?: unknown) => {
    const r = await fetch(base + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        Authorization: 'Bearer ' + token,
        'Content-Type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const j = await r.json();
    if (!r.ok) throw Error(j.error?.message || 'Permintaan gagal');
    return j.data;
  };

  const refresh = () => api().then(setRows);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api()
      .then(r => {
        if (active) setRows(r);
      })
      .catch(e => {
        if (active) setMessage(e instanceof Error ? e.message : String(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, schoolId]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMessage('');
    try {
      await fn();
      await refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Permintaan gagal');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-4 rounded-2xl border border-[#e8e3d8] bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <BookMarked className="h-4 w-4 text-indigo-700 dark:text-amber-300" />
          <h2 className="font-serif text-base font-bold text-stone-900 dark:text-white">
            Pusat pengetahuan sekolah
          </h2>
        </div>
        <p className="text-xs leading-relaxed text-stone-500 dark:text-slate-400">
          Sumber referensi untuk AI sekolah (pgvector & RAG). Jangan masukkan data pribadi siswa;
          proses indexing dapat mengirim isi dokumen ke provider embedding yang dikonfigurasi.
        </p>
      </div>

      <form
        className="grid gap-3 sm:grid-cols-2"
        onSubmit={e => {
          e.preventDefault();
          const form = e.currentTarget;
          const f = Object.fromEntries(new FormData(form));
          run(async () => {
            await api('', f);
            form.reset();
            setMessage('Dokumen pengetahuan berhasil disimpan.');
          });
        }}
      >
        <label className="text-xs font-medium text-stone-700 dark:text-slate-300">
          Judul
          <input name="title" className={field} required minLength={3} maxLength={150} />
        </label>
        <label className="text-xs font-medium text-stone-700 dark:text-slate-300">
          Kategori
          <select name="category" className={field}>
            {['SOP', 'POLICY', 'REGULATION', 'CURRICULUM_GUIDE'].map(x => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label className="sm:col-span-2 text-xs font-medium text-stone-700 dark:text-slate-300">
          Isi dokumen
          <textarea
            name="content"
            className={field}
            required
            minLength={20}
            maxLength={30000}
            rows={4}
          />
        </label>
        <label className="text-xs font-medium text-stone-700 dark:text-slate-300">
          Akses
          <select name="accessRole" className={field} defaultValue="MANAGEMENT_ONLY">
            {['MANAGEMENT_ONLY', 'STAFF_ONLY', 'ALL'].map(x => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <div className="flex items-end">
          <button
            disabled={busy}
            className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-indigo-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-900 disabled:opacity-50 dark:bg-indigo-600"
          >
            Simpan dokumen
          </button>
        </div>
      </form>

      {message && (
        <p
          role="status"
          className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs font-medium text-indigo-900 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200"
        >
          {message}
        </p>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-3 text-xs text-stone-500">
          <RefreshCw className="h-3.5 w-3.5 animate-spin text-indigo-700" />
          Memuat dokumen pengetahuan…
        </div>
      ) : rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-stone-300 p-5 text-center text-xs text-stone-500 dark:border-slate-700">
          Belum ada dokumen SOP atau panduan sekolah yang diunggah.
        </p>
      ) : (
        <div className="space-y-2">
          {rows.map(d => (
            <article
              key={d.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-[#fbf8f1]/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/60"
            >
              <div>
                <strong className="text-sm text-stone-900 dark:text-white">{d.title}</strong>
                <p className="font-mono text-[11px] text-stone-500 dark:text-slate-400">
                  {d.category} · {d.accessRole}
                </p>
              </div>
              {confirmIndexId === d.id ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busy}
                    className="rounded-xl bg-indigo-950 px-3 py-1.5 text-xs font-semibold text-white dark:bg-indigo-600"
                    onClick={() => {
                      setConfirmIndexId(null);
                      run(async () => {
                        const result = await api('/' + encodeURIComponent(d.id) + '/index', {});
                        setMessage(result.chunks + ' chunk terindeks.');
                      });
                    }}
                  >
                    Konfirmasi indeks
                  </button>
                  <button
                    type="button"
                    className="rounded-xl border border-stone-300 px-2.5 py-1.5 text-xs dark:border-slate-700"
                    onClick={() => setConfirmIndexId(null)}
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  disabled={busy}
                  onClick={() => setConfirmIndexId(d.id)}
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                  Buat indeks semantik
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
