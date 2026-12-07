import React, { useEffect, useState } from 'react';
import { Archive, Download, FileCheck2, RefreshCw, RotateCcw, Upload } from 'lucide-react';

export default function MediaPanel({
  token,
  schoolId,
}: {
  token: string;
  schoolId: string;
}) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmArchiveId, setConfirmArchiveId] = useState<string | null>(null);

  const base = '/api/v1/schools/' + encodeURIComponent(schoolId) + '/media';
  const headers = { Authorization: 'Bearer ' + token };

  const load = async () => {
    const r = await fetch(base, { headers });
    const j = await r.json();
    if (!r.ok) throw Error(j.error?.message || 'Media tidak tersedia');
    setData(j.data);
  };

  useEffect(() => {
    setData(null);
    setMessage('');
    setLoading(true);
    load()
      .catch(e => setMessage(e instanceof Error ? e.message : String(e)))
      .finally(() => setLoading(false));
  }, [token, schoolId]);

  const usedMb = data ? Math.round((data.usedBytes / 1048576) * 10) / 10 : 0;
  const quotaMb = data ? Math.max(1, Math.round(data.quotaBytes / 1048576)) : 1;
  const pct = data ? Math.min(100, Math.round((data.usedBytes / Math.max(1, data.quotaBytes)) * 100)) : 0;

  return (
    <section className="space-y-4 rounded-2xl border border-[#e8e3d8] bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileCheck2 className="h-4 w-4 text-indigo-700 dark:text-amber-300" />
          <h2 className="font-serif text-base font-bold text-stone-900 dark:text-white">
            Penyimpanan dokumen aman
          </h2>
        </div>
        {data && (
          <div className="flex flex-wrap items-center gap-2">
            {data.storageAdapter === 'DEMO_STORAGE' && (
              <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
                Demo Storage Sementara
              </span>
            )}
            <span className="font-mono text-xs tabular-nums text-stone-600 dark:text-slate-300">
              {usedMb} / {quotaMb} MB ({pct}%)
            </span>
          </div>
        )}
      </div>

      {data && (
        <div className="h-2 overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-indigo-700 transition-all dark:bg-amber-400"
            style={{ width: `${pct}%` }}
          />
        </div>
      )}

      <form
        className="flex flex-wrap items-end gap-3 rounded-xl border border-stone-200 bg-[#fbf8f1]/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/60"
        onSubmit={async e => {
          e.preventDefault();
          const formEl = e.currentTarget;
          const file = new FormData(formEl).get('file');
          if (!(file instanceof File) || file.size > 5 * 1048576) {
            setMessage('Maksimum 5 MB.');
            return;
          }
          setBusy(true);
          setMessage('');
          try {
            const b = await new Promise<string>((resolve, reject) => {
              const r = new FileReader();
              r.onload = () => resolve(String(r.result).split(',')[1]);
              r.onerror = reject;
              r.readAsDataURL(file);
            });
            const r = await fetch(base, {
              method: 'POST',
              headers: { ...headers, 'Content-Type': 'application/json' },
              body: JSON.stringify({ name: file.name, contentType: file.type, base64: b }),
            });
            const j = await r.json();
            if (!r.ok) throw Error(j.error?.message || 'Upload gagal');
            formEl.reset();
            setMessage('File tersimpan setelah pemeriksaan keamanan (magic-byte & antivirus).');
            await load();
          } catch (err) {
            setMessage(err instanceof Error ? err.message : String(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="min-w-[220px] flex-1 text-xs font-medium text-stone-700 dark:text-slate-300">
          PDF, PNG, JPEG (maks. 5 MB)
          <input
            type="file"
            name="file"
            accept="application/pdf,image/png,image/jpeg"
            required
            className="mt-1.5 block w-full text-xs text-stone-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-950 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white dark:text-slate-300 dark:file:bg-indigo-600"
          />
        </label>
        <button
          disabled={busy}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-950 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-900 disabled:opacity-50 dark:bg-indigo-600"
        >
          <Upload className="h-3.5 w-3.5" />
          Unggah
        </button>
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
          Memuat arsip dokumen…
        </div>
      ) : !data?.files?.length ? (
        <p className="rounded-xl border border-dashed border-stone-300 p-5 text-center text-xs text-stone-500 dark:border-slate-700">
          Belum ada dokumen sekolah tersimpan.
        </p>
      ) : (
        <div className="divide-y divide-stone-200 dark:divide-slate-800">
          {data.files.map((f: any) => (
            <div key={f.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
              <span className="break-all text-xs font-medium text-stone-800 dark:text-slate-200">
                {f.name}
                {f.deletedAt ? ' · Arsip' : ''}
              </span>
              <div className="flex items-center gap-2">
                {!f.deletedAt && (
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 underline dark:text-amber-300"
                    onClick={async () => {
                      try {
                        const r = await fetch(base + '/' + encodeURIComponent(f.id), { headers });
                        if (!r.ok) throw Error('Unduhan gagal');
                        const url = URL.createObjectURL(await r.blob());
                        const link = document.createElement('a');
                        link.href = url;
                        link.download = f.name;
                        link.click();
                        setTimeout(() => URL.revokeObjectURL(url), 1000);
                      } catch (err) {
                        setMessage(err instanceof Error ? err.message : String(err));
                      }
                    }}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Unduh
                  </button>
                )}
                {confirmArchiveId === f.id && !f.deletedAt ? (
                  <span className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busy}
                      className="rounded-lg bg-amber-700 px-2.5 py-1 text-xs font-semibold text-white"
                      onClick={async () => {
                        setConfirmArchiveId(null);
                        setBusy(true);
                        try {
                          const r = await fetch(base + '/' + encodeURIComponent(f.id) + '/archive', {
                            method: 'POST',
                            headers,
                          });
                          if (!r.ok) throw Error((await r.json()).error?.message || 'Gagal');
                          await load();
                        } catch (err) {
                          setMessage(err instanceof Error ? err.message : String(err));
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      Konfirmasi arsip
                    </button>
                    <button
                      type="button"
                      className="rounded-lg border border-stone-300 px-2 py-1 text-xs dark:border-slate-700"
                      onClick={() => setConfirmArchiveId(null)}
                    >
                      Batal
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-medium hover:bg-stone-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
                    disabled={busy}
                    onClick={async () => {
                      if (!f.deletedAt) {
                        setConfirmArchiveId(f.id);
                        return;
                      }
                      setBusy(true);
                      try {
                        const r = await fetch(base + '/' + encodeURIComponent(f.id) + '/restore', {
                          method: 'POST',
                          headers,
                        });
                        if (!r.ok) throw Error((await r.json()).error?.message || 'Gagal');
                        await load();
                      } catch (err) {
                        setMessage(err instanceof Error ? err.message : String(err));
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    {f.deletedAt ? (
                      <>
                        <RotateCcw className="h-3 w-3" /> Pulihkan
                      </>
                    ) : (
                      <>
                        <Archive className="h-3 w-3" /> Arsipkan
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
