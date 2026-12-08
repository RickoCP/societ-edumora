import { useEffect, useState } from 'react';
import { downloadCsv, downloadExcelXml } from './AcademicWorkspace.tsx';

type Entry = {
  key: string;
  module: string;
  fields: string[];
  actions: string[];
  importable?: boolean;
  count: number;
};

type BulkPreview = {
  count: number;
  action: string;
};

type ImportPreview = {
  validCount: number;
  errorCount: number;
  errors: { row: number; message: string }[];
  rows: Record<string, unknown>[];
};

function parseCsvRows(raw: string): Record<string, string>[] {
  const lines = raw
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const splitLine = (line: string) => {
    const out: string[] = [];
    let cur = '';
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (quoted && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          quoted = !quoted;
        }
      } else if (ch === ',' && !quoted) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };
  const headers = splitLine(lines[0]);
  return lines.slice(1).map(line => {
    const vals = splitLine(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      if (h) obj[h] = vals[i] ?? '';
    });
    return obj;
  });
}

export default function DataTools({ token, schoolId }: { token: string; schoolId: string }) {
  const [catalog, setCatalog] = useState<Entry[]>([]);
  const [key, setKey] = useState('');
  const [rows, setRows] = useState<string[][]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [action, setAction] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [bulkPreview, setBulkPreview] = useState<BulkPreview | null>(null);
  const [csvText, setCsvText] = useState('');
  const [importPreview, setImportPreview] = useState<ImportPreview | null>(null);

  const base = '/api/v1/schools/' + encodeURIComponent(schoolId) + '/data-tools/';
  const request = async (path: string, body?: unknown) => {
    const r = await fetch(base + path, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    const j = await r.json();
    if (!r.ok) throw Error(j.error?.message || 'Permintaan gagal');
    return j.data;
  };

  useEffect(() => {
    request('catalog')
      .then(data => {
        setCatalog(data);
        setError('');
      })
      .catch(e => setError(e.message));
  }, [token, schoolId]);

  const entry = catalog.find(e => e.key === key);

  const load = async (k: string) => {
    setKey(k);
    setRows([]);
    setSelected([]);
    setAction('');
    setBulkPreview(null);
    setImportPreview(null);
    setCsvText('');
    setError('');
    setMessage('');
    if (!k) return;
    setBusy(true);
    try {
      setRows((await request('export/' + k)).rows);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat pratinjau');
    } finally {
      setBusy(false);
    }
  };

  const fetchAllRows = async () => {
    let offset: number | null = 0;
    const all: string[][] = [];
    while (offset !== null) {
      const r = await request('export/' + key + '?offset=' + offset);
      all.push(...r.rows);
      offset = r.next;
    }
    return all;
  };

  const exportAll = async (format: 'csv' | 'xls') => {
    if (!entry) return;
    setBusy(true);
    setError('');
    try {
      const all = await fetchAllRows();
      if (format === 'csv') downloadCsv(key, [entry.fields, ...all]);
      else downloadExcelXml(key, [entry.fields, ...all]);
      setMessage(`Ekspor ${format.toUpperCase()} selesai (${all.length} baris).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal mengekspor');
    } finally {
      setBusy(false);
    }
  };

  const requestBulkPreview = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const p = await request('bulk/' + key, { ids: selected, action, confirm: false });
      setBulkPreview({ count: p.count, action: p.action });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Validasi tindakan gagal');
    } finally {
      setBusy(false);
    }
  };

  const confirmBulk = async () => {
    if (!bulkPreview) return;
    setBusy(true);
    setError('');
    try {
      const res = await request('bulk/' + key, { ids: selected, action: bulkPreview.action, confirm: true });
      setBulkPreview(null);
      await load(key);
      setMessage(`Tindakan ${res.action} berhasil diterapkan pada ${res.count} data.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menerapkan tindakan massal');
    } finally {
      setBusy(false);
    }
  };

  const previewImport = async () => {
    const parsed = parseCsvRows(csvText);
    if (!parsed.length) {
      setError('Masukkan header CSV dan minimal 1 baris data.');
      return;
    }
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await request('import/' + key, { rows: parsed, confirm: false });
      setImportPreview({
        validCount: res.validCount,
        errorCount: res.errorCount,
        errors: res.errors || [],
        rows: parsed,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memvalidasi impor');
    } finally {
      setBusy(false);
    }
  };

  const commitImport = async () => {
    if (!importPreview || importPreview.errorCount > 0 || importPreview.validCount === 0) return;
    setBusy(true);
    setError('');
    try {
      const res = await request('import/' + key, { rows: importPreview.rows, confirm: true });
      setImportPreview(null);
      setCsvText('');
      await load(key);
      setMessage(`Berhasil mengimpor ${res.importedCount} baris baru.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menyimpan impor');
    } finally {
      setBusy(false);
    }
  };

  const selectAllVisible = () => {
    const ids = rows.slice(0, 200).map(r => r[0]);
    setSelected(ids);
    setBulkPreview(null);
  };

  const templateCsv =
    key === 'books'
      ? 'title,author,isbn,category,totalCopies\nMatematika Ceria,Tim Kurikulum,978-602-0001,Pelajaran,5'
      : 'name,category,price,stock\nNasi Uduk Komplit,Makanan,12000,20';

  return (
    <details className="rounded-2xl border border-[#e8e3d8] bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
      <summary className="cursor-pointer font-serif text-sm font-bold text-stone-900 dark:text-white">
        Pusat ekspor &amp; tindakan massal
      </summary>
      <div className="mt-3 space-y-3">
        <label className="block text-xs font-medium text-stone-700 dark:text-slate-300">
          Data modul
          <select
            disabled={busy}
            className="mt-1 block w-full rounded-xl border border-stone-300 bg-white p-2 text-sm text-stone-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            value={key}
            onChange={e => void load(e.target.value)}
          >
            <option value="">Pilih data</option>
            {catalog.map(e => (
              <option key={e.key} value={e.key}>
                {e.module} · {e.key} ({e.count})
              </option>
            ))}
          </select>
        </label>

        {entry && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy}
                className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                onClick={() => void exportAll('csv')}
              >
                Ekspor CSV seluruh data
              </button>
              <button
                type="button"
                disabled={busy}
                className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                onClick={() => void exportAll('xls')}
              >
                Ekspor Excel (.xls)
              </button>
              <button
                type="button"
                disabled={busy}
                className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                onClick={() => window.print()}
              >
                Cetak / PDF
              </button>
            </div>

            {entry.actions.length > 0 && (
              <div className="space-y-2 rounded-xl border border-stone-200 bg-stone-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50">
                <div className="flex flex-wrap items-end gap-2">
                  <label className="text-xs font-medium">
                    Tindakan
                    <select
                      className="mt-1 block rounded-xl border border-stone-300 bg-white p-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                      value={action}
                      onChange={e => {
                        setAction(e.target.value);
                        setBulkPreview(null);
                      }}
                    >
                      <option value="">Pilih tindakan</option>
                      {entry.actions.map(a => (
                        <option key={a}>{a}</option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    disabled={busy || !rows.length}
                    onClick={selectAllVisible}
                    className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-medium dark:border-slate-700"
                  >
                    Pilih semua ({Math.min(rows.length, 200)})
                  </button>
                  {selected.length > 0 && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setSelected([]);
                        setBulkPreview(null);
                      }}
                      className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-medium dark:border-slate-700"
                    >
                      Bersihkan ({selected.length})
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy || !action || !selected.length}
                    className="rounded-xl bg-indigo-950 px-3.5 py-2 text-xs font-semibold text-white dark:bg-indigo-600"
                    onClick={() => void requestBulkPreview()}
                  >
                    Pratinjau &amp; Terapkan ({selected.length})
                  </button>
                </div>

                {bulkPreview && (
                  <div
                    role="region"
                    aria-label="Konfirmasi tindakan massal"
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100"
                  >
                    <span>
                      Konfirmasi tindakan <strong>{bulkPreview.action}</strong> pada{' '}
                      <strong className="tabular-nums">{bulkPreview.count}</strong> data terpilih. Semua perubahan dicatat di audit log.
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void confirmBulk()}
                        className="rounded-lg bg-indigo-950 px-3 py-1.5 font-semibold text-white dark:bg-indigo-600"
                      >
                        Ya, terapkan sekarang
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setBulkPreview(null)}
                        className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 font-medium text-stone-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {entry.importable && (
              <details className="rounded-xl border border-stone-200 p-3 dark:border-slate-800">
                <summary className="cursor-pointer text-xs font-semibold text-stone-900 dark:text-white">
                  Impor CSV tervalidasi ({entry.key})
                </summary>
                <div className="mt-2 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-stone-500 dark:text-slate-400">
                      Tempel baris CSV sesuai template; validasi duplikasi dan format berjalan di server sebelum disimpan.
                    </span>
                    <button
                      type="button"
                      onClick={() => setCsvText(templateCsv)}
                      className="font-semibold text-indigo-700 underline dark:text-indigo-300"
                    >
                      Isi contoh template
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    aria-label="Data CSV impor"
                    value={csvText}
                    onChange={e => {
                      setCsvText(e.target.value);
                      setImportPreview(null);
                    }}
                    placeholder={templateCsv}
                    className="w-full rounded-xl border border-stone-300 bg-white p-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy || !csvText.trim()}
                      onClick={() => void previewImport()}
                      className="rounded-xl border border-stone-300 px-3 py-1.5 font-semibold dark:border-slate-700"
                    >
                      Validasi pratinjau
                    </button>
                    {importPreview && importPreview.errorCount === 0 && importPreview.validCount > 0 && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void commitImport()}
                        className="rounded-xl bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
                      >
                        Konfirmasi impor {importPreview.validCount} baris
                      </button>
                    )}
                  </div>
                  {importPreview && (
                    <div className="rounded-lg border border-stone-200 bg-stone-50 p-2 dark:border-slate-800 dark:bg-slate-900">
                      <p className="font-medium tabular-nums">
                        Valid: {importPreview.validCount} · Bermasalah: {importPreview.errorCount}
                      </p>
                      {importPreview.errors.map((err, i) => (
                        <p key={i} className="text-rose-700 dark:text-rose-400">
                          Baris {err.row}: {err.message}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              </details>
            )}

            <p className="text-xs text-stone-500 dark:text-slate-400">
              Pratinjau maksimal 500 data; pilih maksimal 200 untuk tindakan massal. Data sensitif diekspor sebagai metadata saja.
            </p>

            <div className="max-h-64 overflow-x-auto rounded-xl border border-stone-200 dark:border-slate-800">
              <table className="w-full text-xs">
                <thead className="bg-stone-50 dark:bg-slate-900">
                  <tr>
                    {entry.actions.length > 0 && <th className="p-2 text-left">Pilih</th>}
                    {entry.fields.map(f => (
                      <th className="p-2 text-left font-semibold" key={f}>
                        {f}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i} className="border-t border-stone-100 dark:border-slate-800">
                      {entry.actions.length > 0 && (
                        <td className="p-2">
                          <input
                            type="checkbox"
                            aria-label={'Pilih ' + r[0]}
                            checked={selected.includes(r[0])}
                            disabled={selected.length >= 200 && !selected.includes(r[0])}
                            onChange={e => {
                              setBulkPreview(null);
                              setSelected(s => (e.target.checked ? [...s, r[0]] : s.filter(x => x !== r[0])));
                            }}
                          />
                        </td>
                      )}
                      {r.map((v, j) => (
                        <td key={j} className="p-2 tabular-nums">
                          {v}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {!rows.length && !busy && (
                    <tr>
                      <td colSpan={entry.fields.length + (entry.actions.length > 0 ? 1 : 0)} className="p-4 text-center text-stone-500">
                        Belum ada data pada modul ini.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {error && (
          <p role="alert" className="text-xs font-medium text-rose-700 dark:text-rose-400">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            {message}
          </p>
        )}
      </div>
    </details>
  );
}
