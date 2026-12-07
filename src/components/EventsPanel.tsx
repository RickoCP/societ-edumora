import React, { useEffect, useState } from 'react';
import { Calendar, Download, Plus, RefreshCw, Users } from 'lucide-react';

const field =
  'mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';
const primaryBtn =
  'inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-indigo-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-900 disabled:opacity-50 dark:bg-indigo-600 dark:hover:bg-indigo-500';
const secondaryBtn =
  'inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 transition hover:bg-stone-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200';

export default function EventsPanel({
  token,
  schoolId,
  role,
}: {
  token: string;
  schoolId: string;
  role: string;
}) {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [confirmReconfirmId, setConfirmReconfirmId] = useState<string | null>(null);

  const admin = ['YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN'].includes(role);
  const base = '/api/v1/schools/' + encodeURIComponent(schoolId) + '/events';

  const api = async (path = '', method = 'GET', body?: unknown) => {
    const r = await fetch(base + path, {
      method,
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

  const refresh = async () => {
    setData(await api());
  };

  useEffect(() => {
    setData(null);
    setLoading(true);
    setMessage('');
    refresh()
      .catch(e => setMessage(e instanceof Error ? e.message : String(e)))
      .finally(() => setLoading(false));
  }, [token, schoolId]);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setMessage('');
    try {
      await fn();
      setMessage('Perubahan berhasil disimpan.');
      await refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const monthRange = () => {
    const start = new Date(month + '-01T00:00:00Z');
    const next = new Date(start);
    next.setUTCMonth(next.getUTCMonth() + 1);
    return { from: start.toISOString().slice(0, 10), to: next.toISOString().slice(0, 10) };
  };

  const exportCalendar = async () => {
    try {
      const { from, to } = monthRange();
      const r = await fetch(base + '/calendar?from=' + from + '&to=' + to + '&format=ics', {
        headers: { Authorization: 'Bearer ' + token },
      });
      if (!r.ok) throw Error('Kalender tidak tersedia');
      const url = URL.createObjectURL(await r.blob());
      const link = document.createElement('a');
      link.href = url;
      link.download = 'edumora-calendar.ics';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : String(e));
    }
  };

  const visibleEvents = (data?.events || [])
    .filter((event: any) => {
      const { from, to } = monthRange();
      return Date.parse(event.startAt) < Date.parse(to) && Date.parse(event.endAt) > Date.parse(from);
    })
    .sort((a: any, b: any) => Date.parse(a.startAt) - Date.parse(b.startAt));

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e8e3d8] bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
        <div className="flex items-center gap-2.5">
          <Calendar className="h-5 w-5 text-indigo-700 dark:text-amber-300" />
          <div>
            <h1 className="font-serif text-xl font-bold text-stone-900 dark:text-white">
              Kegiatan & Ekstrakurikuler
            </h1>
            <p className="text-xs text-stone-500 dark:text-slate-400">
              Pendaftaran acara sekolah, persetujuan orang tua, dan ekspor kalender (.ics).
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-xs font-medium text-stone-600 dark:text-slate-300">
            Bulan
            <input
              type="month"
              className="rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              value={month}
              onChange={e => {
                if (e.target.value) setMonth(e.target.value);
              }}
            />
          </label>
          <button type="button" className={secondaryBtn} onClick={exportCalendar}>
            <Download className="h-3.5 w-3.5" />
            Unduh kalender (.ics)
          </button>
        </div>
      </div>

      {admin && (
        <form
          className="grid gap-3 rounded-2xl border border-[#e8e3d8] bg-white p-5 shadow-xs sm:grid-cols-2 dark:border-slate-800 dark:bg-[#141c28]"
          onSubmit={e => {
            e.preventDefault();
            const f = Object.fromEntries(new FormData(e.currentTarget));
            setMonth(String(f.startAt).slice(0, 7));
            run(() =>
              api('', 'POST', {
                ...f,
                startAt: new Date(String(f.startAt)).toISOString(),
                endAt: new Date(String(f.endAt)).toISOString(),
                capacity: Number(f.capacity),
                ticketPrice: Number(f.ticketPrice || 0),
                requiresGuardianConsent: f.requiresGuardianConsent === 'on',
              })
            );
          }}
        >
          <div className="sm:col-span-2 flex items-center gap-2 text-sm font-semibold text-stone-900 dark:text-white">
            <Plus className="h-4 w-4 text-indigo-700 dark:text-amber-300" />
            Buat kegiatan baru
          </div>
          <label className="text-xs font-medium text-stone-700 dark:text-slate-300">
            Nama kegiatan
            <input className={field} name="title" required placeholder="Nama kegiatan" />
          </label>
          <label className="text-xs font-medium text-stone-700 dark:text-slate-300">
            Jenis
            <select className={field} name="kind">
              <option value="EVENT">Acara sekolah</option>
              <option value="EXTRACURRICULAR">Ekstrakurikuler</option>
            </select>
          </label>
          <label className="sm:col-span-2 text-xs font-medium text-stone-700 dark:text-slate-300">
            Deskripsi
            <textarea className={field} name="description" rows={2} placeholder="Deskripsi" />
          </label>
          <label className="text-xs font-medium text-stone-700 dark:text-slate-300">
            Kapasitas peserta
            <input className={field} name="capacity" type="number" min={1} required placeholder="Kapasitas" />
          </label>
          <label className="text-xs font-medium text-stone-700 dark:text-slate-300">
            Harga tiket demo (Rp, 0 = gratis)
            <input
              className={field}
              name="ticketPrice"
              type="number"
              min={0}
              max={10000000}
              defaultValue={0}
            />
          </label>
          <label className="text-xs font-medium text-stone-700 dark:text-slate-300">
            Mulai
            <input className={field} type="datetime-local" required name="startAt" />
          </label>
          <label className="text-xs font-medium text-stone-700 dark:text-slate-300">
            Selesai
            <input className={field} type="datetime-local" required name="endAt" />
          </label>
          <label className="flex items-center gap-2 text-xs font-medium text-stone-700 dark:text-slate-300">
            <input type="checkbox" name="requiresGuardianConsent" defaultChecked className="h-4 w-4 rounded" />
            Wajib izin wali
          </label>
          <div className="flex justify-end">
            <button disabled={busy} className={primaryBtn}>
              Buat kegiatan
            </button>
          </div>
        </form>
      )}

      {message && (
        <p
          role="status"
          className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 text-xs font-medium text-indigo-900 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-200"
        >
          {message}
        </p>
      )}

      {loading ? (
        <div className="flex items-center gap-2 rounded-2xl border border-[#e8e3d8] bg-white p-6 text-xs text-stone-500 dark:border-slate-800 dark:bg-[#141c28]">
          <RefreshCw className="h-4 w-4 animate-spin text-indigo-700" />
          Memuat daftar kegiatan…
        </div>
      ) : visibleEvents.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white/70 p-8 text-center text-xs text-stone-500 dark:border-slate-700 dark:bg-[#141c28]/60">
          Belum ada kegiatan terjadwal pada bulan {month}.
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {visibleEvents.map((event: any) => {
            const eventRegs = data.registrations.filter((r: any) => r.eventId === event.id);
            const activeCount = eventRegs.filter((r: any) => r.status !== 'CANCELLED').length;
            return (
              <article
                key={event.id} data-record-id={event.id}
                className="flex flex-col justify-between space-y-3 rounded-2xl border border-[#e8e3d8] bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-semibold text-stone-900 dark:text-white">
                      {event.title} · <span className="font-mono text-xs">{event.status}</span>
                    </h2>
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-stone-500">
                      <Users className="h-3.5 w-3.5" />
                      {activeCount}/{event.capacity}
                    </span>
                  </div>
                  <p className="text-xs text-stone-600 dark:text-slate-300">{event.description}</p>
                  <p className="text-xs text-stone-500 dark:text-slate-400">
                    {new Date(event.startAt).toLocaleString('id-ID')} · kapasitas {event.capacity}{' '}
                    {event.ticketPrice > 0
                      ? '· DEMO Rp ' + event.ticketPrice.toLocaleString('id-ID')
                      : ''}{' '}
                    · {event.requiresGuardianConsent ? 'Perlu izin wali' : 'Tanpa izin wali'}
                  </p>
                </div>

                {admin ? (
                  <div className="space-y-2 border-t border-stone-200 pt-3 dark:border-slate-800">
                    <p className="text-xs font-medium text-stone-700 dark:text-slate-300">
                      Pendaftar: {activeCount}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      {event.status === 'OPEN' && Date.now() < Date.parse(event.startAt) && (
                        <details className="w-full rounded-xl border border-stone-200 p-2.5 text-xs dark:border-slate-800">
                          <summary className="cursor-pointer font-semibold">Ubah jadwal</summary>
                          <form
                            className="mt-2 grid gap-2"
                            onSubmit={e => {
                              e.preventDefault();
                              const f = Object.fromEntries(new FormData(e.currentTarget));
                              run(() =>
                                api('/' + event.id + '/schedule', 'PATCH', {
                                  startAt: new Date(String(f.startAt)).toISOString(),
                                  endAt: new Date(String(f.endAt)).toISOString(),
                                  requireReconfirmation: f.reconfirm === 'on',
                                })
                              );
                            }}
                          >
                            <input className={field} type="datetime-local" name="startAt" required />
                            <input className={field} type="datetime-local" name="endAt" required />
                            <label className="flex items-center gap-2">
                              <input name="reconfirm" type="checkbox" /> Minta konfirmasi ulang seluruh peserta jika sudah terdaftar
                            </label>
                            <button className={secondaryBtn}>Simpan jadwal</button>
                          </form>
                        </details>
                      )}
                      {event.status === 'OPEN' && (
                        <button
                          type="button"
                          className={secondaryBtn}
                          disabled={busy}
                          onClick={() =>
                            run(() => api('/' + event.id + '/status', 'PATCH', { status: 'CLOSED' }))
                          }
                        >
                          Tutup pendaftaran
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <form
                    className="space-y-2 border-t border-stone-200 pt-3 dark:border-slate-800"
                    onSubmit={e => {
                      e.preventDefault();
                      const f = Object.fromEntries(new FormData(e.currentTarget));
                      run(() =>
                        api('/' + event.id + '/register', 'POST', {
                          studentId: f.studentId,
                          consent: f.consent === 'on',
                        })
                      );
                    }}
                  >
                    <select className={field} name="studentId" required>
                      <option value="">Pilih siswa</option>
                      {data.eligibleStudents.map((s: any) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                    {role === 'PARENT_GUARDIAN' && (
                      <label className="flex items-center gap-2 text-xs">
                        <input type="checkbox" name="consent" /> Saya menyetujui keikutsertaan anak
                      </label>
                    )}
                    <button disabled={busy} className={primaryBtn}>
                      Daftar
                    </button>
                  </form>
                )}

                {eventRegs.length > 0 && (
                  <div className="space-y-1.5 border-t border-stone-200 pt-2.5 dark:border-slate-800">
                    {eventRegs.map((r: any) => (
                      <div
                        key={r.id}
                        className="flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <span>
                          {data.eligibleStudents.find((s: any) => s.id === r.studentId)?.name} ·{' '}
                          <span className="font-mono">{r.status}</span>
                        </span>
                        {['REGISTERED', 'RECONFIRM_REQUIRED', 'PAYMENT_PENDING'].includes(r.status) && (
                          <span className="inline-flex flex-wrap gap-1.5">
                            {r.status === 'PAYMENT_PENDING' && !admin && (
                              <button
                                type="button"
                                className={secondaryBtn}
                                onClick={() =>
                                  run(() =>
                                    api('/' + event.id + '/registrations/' + r.id, 'PATCH', {
                                      status: 'PAYMENT_CONFIRMED_DEMO',
                                    })
                                  )
                                }
                              >
                                Simulasi bayar tiket (15 menit)
                              </button>
                            )}
                            {admin &&
                              r.status === 'REGISTERED' &&
                              Date.now() >= Date.parse(event.startAt) && (
                                <button
                                  type="button"
                                  className={secondaryBtn}
                                  onClick={() =>
                                    run(() =>
                                      api('/' + event.id + '/registrations/' + r.id, 'PATCH', {
                                        status: 'ATTENDED',
                                      })
                                    )
                                  }
                                >
                                  Hadir
                                </button>
                              )}
                            {r.status === 'RECONFIRM_REQUIRED' &&
                              !admin &&
                              Date.now() < Date.parse(event.startAt) &&
                              (confirmReconfirmId === r.id ? (
                                <button
                                  type="button"
                                  className="rounded-xl bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white"
                                  onClick={() => {
                                    setConfirmReconfirmId(null);
                                    run(() =>
                                      api('/' + event.id + '/registrations/' + r.id, 'PATCH', {
                                        status: 'REGISTERED',
                                        consent: role === 'PARENT_GUARDIAN',
                                      })
                                    );
                                  }}
                                >
                                  Setujui jadwal baru
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className={secondaryBtn}
                                  onClick={() => setConfirmReconfirmId(r.id)}
                                >
                                  Konfirmasi jadwal baru
                                </button>
                              ))}
                            {Date.now() < Date.parse(event.startAt) && (
                              <button
                                type="button"
                                className={secondaryBtn}
                                onClick={() =>
                                  run(() =>
                                    api('/' + event.id + '/registrations/' + r.id, 'PATCH', {
                                      status: 'CANCELLED',
                                    })
                                  )
                                }
                              >
                                Batal daftar
                              </button>
                            )}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
