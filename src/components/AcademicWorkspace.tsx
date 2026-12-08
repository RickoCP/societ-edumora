import { useEffect, useMemo, useState } from 'react';

const csvSafe = (v: string | number) => {
  const s = String(v);
  return (/^[\s]*[=+\-@]|^[\t\r]/.test(s) ? "'" : '') + s;
};

export function downloadCsv(name: string, rows: (string | number)[][]) {
  const cell = (v: string | number) => '"' + csvSafe(v).replaceAll('"', '""') + '"';
  const url = URL.createObjectURL(
    new Blob(['\ufeff', rows.map(r => r.map(cell).join(',')).join('\r\n')], {
      type: 'text/csv;charset=utf-8',
    }),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = name + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadExcelXml(name: string, rows: (string | number)[][]) {
  const esc = (v: string | number) =>
    csvSafe(v)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  const body = rows
    .map(
      r =>
        '<Row>' +
        r.map(v => `<Cell><Data ss:Type="String">${esc(v)}</Data></Cell>`).join('') +
        '</Row>',
    )
    .join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<?mso-application progid="Excel.Sheet"?>\n<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Edumora"><Table>${body}</Table></Worksheet></Workbook>`;
  const url = URL.createObjectURL(new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name + '.xls';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const days = ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];
const weekdayFromIso = (isoDate: string) => {
  const d = new Date(isoDate + 'T12:00:00Z');
  const idx = (d.getUTCDay() + 6) % 7;
  return idx < 6 ? days[idx] : 'MINGGU';
};

type ViewMode = 'daily' | 'weekly' | 'monthly';

export function WeeklySchedule({
  slots,
  token,
  schoolId,
  canEdit,
}: {
  token: string;
  schoolId: string;
  canEdit: boolean;
  slots: {
    id: string;
    dayOfWeek: string;
    startTime: string;
    endTime: string;
    classroomId: string;
    classroomName?: string;
    subjectName?: string;
    teacherName?: string;
    roomName: string;
  }[];
}) {
  const [view, setView] = useState<ViewMode>('weekly');
  const [room, setRoom] = useState('');
  const [day, setDay] = useState('');
  const [offset, setOffset] = useState(0);
  const [exceptions, setExceptions] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [kind, setKind] = useState('HOLIDAY');
  const [holidayType, setHolidayType] = useState<'SCHOOL' | 'NATIONAL'>('SCHOOL');
  const [when, setWhen] = useState('');
  const [title, setTitle] = useState('');
  const [slot, setSlot] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [place, setPlace] = useState('');

  const { rangeFrom, rangeTo, weekDates, monthDates, anchorLabel } = useMemo(() => {
    const baseDate = new Date();
    baseDate.setHours(12, 0, 0, 0);
    const fmtIso = (d: Date) =>
      [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');

    if (view === 'daily') {
      const target = new Date(baseDate);
      target.setDate(target.getDate() + offset);
      const isoStr = fmtIso(target);
      return {
        rangeFrom: isoStr,
        rangeTo: isoStr,
        weekDates: [isoStr],
        monthDates: [] as string[],
        anchorLabel: target.toLocaleDateString('id-ID', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }),
      };
    }

    if (view === 'monthly') {
      const first = new Date(baseDate.getFullYear(), baseDate.getMonth() + offset, 1, 12, 0, 0);
      const last = new Date(baseDate.getFullYear(), baseDate.getMonth() + offset + 1, 0, 12, 0, 0);
      const dates: string[] = [];
      for (let d = new Date(first); d <= last; d.setDate(d.getDate() + 1)) {
        dates.push(fmtIso(d));
      }
      return {
        rangeFrom: fmtIso(first),
        rangeTo: fmtIso(last),
        weekDates: [] as string[],
        monthDates: dates,
        anchorLabel: first.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }),
      };
    }

    const monday = new Date(baseDate);
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7) + offset * 7);
    const dates = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(d.getDate() + i);
      return fmtIso(d);
    });
    const fmtShort = (s: string) =>
      new Date(s + 'T12:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
    return {
      rangeFrom: dates[0],
      rangeTo: dates[5],
      weekDates: dates,
      monthDates: [] as string[],
      anchorLabel: `${fmtShort(dates[0])} – ${fmtShort(dates[5])}`,
    };
  }, [view, offset]);

  const base = '/api/v1/schools/' + encodeURIComponent(schoolId) + '/timetables/exceptions';
  const headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };

  const load = async (signal?: AbortSignal) => {
    try {
      const r = await fetch(`${base}?from=${rangeFrom}&to=${rangeTo}`, { headers, signal });
      const j = await r.json();
      if (!r.ok) throw Error(j.error?.message || 'Kalender tidak tersedia');
      if (!signal?.aborted) {
        setExceptions(j.data || []);
        setError('');
      }
      // Best-effort overlay of school events/exams when entitled
      const evRes = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/events`, { headers, signal });
      if (evRes.ok && !signal?.aborted) {
        const evJson = await evRes.json();
        const evList = Array.isArray(evJson.data?.events) ? evJson.data.events : Array.isArray(evJson.data) ? evJson.data : [];
        setEvents(evList);
      }
    } catch (e) {
      if (!signal?.aborted) setError(e instanceof Error ? e.message : 'Gagal memuat kalender');
    }
  };

  useEffect(() => {
    if (!token || !schoolId) return;
    const ac = new AbortController();
    setExceptions([]);
    void load(ac.signal);
    return () => ac.abort();
  }, [rangeFrom, rangeTo, schoolId, token]);

  const change = async (method: string, id?: string) => {
    setBusy(true);
    try {
      const formattedTitle =
        kind === 'HOLIDAY' && holidayType === 'NATIONAL' && !title.toLowerCase().includes('nasional')
          ? `[Nasional] ${title.trim()}`
          : title.trim();
      const r = await fetch(base + (id ? '/' + encodeURIComponent(id) : ''), {
        method,
        headers,
        body:
          method === 'POST'
            ? JSON.stringify({
                kind,
                date: when,
                title: formattedTitle,
                ...(kind !== 'HOLIDAY' ? { slotId: slot } : {}),
                ...(kind === 'REPLACE' ? { startTime: start, endTime: end, roomName: place } : {}),
              })
            : undefined,
      });
      const j = await r.json();
      if (!r.ok) throw Error(j.error?.message || 'Gagal menyimpan');
      setTitle('');
      setConfirmDeleteId(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menyimpan');
    } finally {
      setBusy(false);
    }
  };

  const downloadIcs = async () => {
    setBusy(true);
    try {
      const q = new URLSearchParams({ from: rangeFrom, to: rangeTo, ...(room ? { classroomId: room } : {}) });
      const r = await fetch(
        `/api/v1/schools/${encodeURIComponent(schoolId)}/timetables/export.ics?${q.toString()}`,
        { headers: { Authorization: 'Bearer ' + token } },
      );
      if (!r.ok) throw Error('Gagal mengekspor ICS');
      const text = await r.text();
      const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `kalender-${rangeFrom}.ics`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal mengekspor ICS');
    } finally {
      setBusy(false);
    }
  };

  const classes = [...new Map(slots.map(s => [s.classroomId, s.classroomName || s.classroomId])).entries()];
  const regular = slots.filter(s => !room || s.classroomId === room);

  const slotsForDate = (isoDate: string) => {
    const wd = weekdayFromIso(isoDate);
    if (exceptions.some(e => e.date === isoDate && e.kind === 'HOLIDAY')) return [];
    return regular
      .filter(s => s.dayOfWeek === wd)
      .flatMap(s => {
        const ex = exceptions.find(e => e.date === isoDate && e.slotId === s.id);
        if (ex?.kind === 'CANCEL') return [];
        return [
          {
            ...s,
            ...(ex?.kind === 'REPLACE'
              ? { startTime: ex.startTime, endTime: ex.endTime, roomName: ex.roomName, changed: true }
              : { changed: false }),
          },
        ];
      })
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  };

  const eventsForDate = (isoDate: string) =>
    events.filter(
      ev =>
        ev.status !== 'CANCELLED' &&
        typeof ev.startAt === 'string' &&
        ev.startAt.slice(0, 10) <= isoDate &&
        (ev.endAt || ev.startAt).slice(0, 10) >= isoDate,
    );

  const exportRows = () => {
    const dates = view === 'monthly' ? monthDates : weekDates;
    return dates.flatMap(d =>
      slotsForDate(d).map(s => [
        d,
        s.dayOfWeek,
        s.startTime,
        s.endTime,
        s.classroomName || '',
        s.subjectName || '',
        s.teacherName || '',
        s.roomName,
        s.changed ? 'Diubah' : 'Reguler',
      ]),
    );
  };

  const formatShort = (isoDate: string) =>
    new Date(isoDate + 'T12:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

  return (
    <section className="space-y-4 rounded-2xl border border-[#e8e3d8] bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-base font-bold text-stone-900 dark:text-white">
            Kalender jadwal mingguan
          </h2>
          <p className="text-xs text-stone-500 dark:text-slate-400">
            Jadwal efektif harian, mingguan, dan bulanan termasuk hari libur, perubahan khusus, serta kegiatan sekolah.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            onClick={() =>
              downloadCsv('jadwal-' + rangeFrom, [
                ['Tanggal', 'Hari', 'Mulai', 'Selesai', 'Kelas', 'Pelajaran', 'Guru', 'Ruang', 'Status'],
                ...exportRows(),
              ])
            }
          >
            Ekspor CSV
          </button>
          <button
            type="button"
            disabled={busy}
            className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            onClick={() => void downloadIcs()}
          >
            Ekspor ICS
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-stone-200 bg-stone-50 p-1 dark:border-slate-700 dark:bg-slate-900">
          {([
            ['daily', 'Harian'],
            ['weekly', 'Mingguan'],
            ['monthly', 'Bulanan'],
          ] as const).map(([mode, label]) => (
            <button
              type="button"
              key={mode}
              onClick={() => {
                setView(mode);
                setOffset(0);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                view === mode
                  ? 'bg-indigo-950 text-white dark:bg-indigo-600'
                  : 'text-stone-600 hover:text-stone-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold dark:border-slate-700"
            aria-label="Periode sebelumnya"
            onClick={() => setOffset(o => o - 1)}
          >
            ←
          </button>
          <span className="text-sm font-medium text-stone-800 dark:text-slate-200 tabular-nums">
            {anchorLabel}
          </span>
          <button
            type="button"
            className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold dark:border-slate-700"
            aria-label="Periode berikutnya"
            onClick={() => setOffset(o => o + 1)}
          >
            →
          </button>
          <button
            type="button"
            className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-medium dark:border-slate-700"
            onClick={() => setOffset(0)}
          >
            {view === 'weekly' ? 'Minggu ini' : view === 'monthly' ? 'Bulan ini' : 'Hari ini'}
          </button>
          <select
            aria-label="Filter kelas jadwal"
            className="max-w-full rounded-xl border border-stone-300 bg-white p-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            value={room}
            onChange={e => setRoom(e.target.value)}
          >
            <option value="">Semua kelas</option>
            {classes.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
          {view === 'weekly' && (
            <select
              aria-label="Filter hari kalender"
              className="rounded-xl border border-stone-300 bg-white p-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              value={day}
              onChange={e => setDay(e.target.value)}
            >
              <option value="">Semua hari</option>
              {days.map(d => (
                <option key={d}>{d}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {view === 'monthly' ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {monthDates.map(d => {
            const holidays = exceptions.filter(e => e.date === d && e.kind === 'HOLIDAY');
            const daySlots = slotsForDate(d);
            const dayEvents = eventsForDate(d);
            const wd = weekdayFromIso(d);
            return (
              <div
                key={d}
                className="min-h-24 rounded-xl border border-stone-200 bg-stone-50/70 p-2 text-xs dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div className="flex items-center justify-between font-semibold text-stone-700 dark:text-slate-300 tabular-nums">
                  <span>{formatShort(d)}</span>
                  <span className="text-[10px] text-stone-400">{wd.slice(0, 3)}</span>
                </div>
                {holidays.map(h => (
                  <p key={h.id} className="mt-1 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-900 dark:bg-amber-950/70 dark:text-amber-200">
                    {h.title}
                  </p>
                ))}
                {dayEvents.map(ev => (
                  <p key={ev.id} className="mt-1 truncate rounded bg-sky-100 px-1.5 py-0.5 text-[11px] font-medium text-sky-900 dark:bg-sky-950/70 dark:text-sky-200">
                    {ev.title}
                  </p>
                ))}
                {daySlots.length > 0 && (
                  <p className="mt-1 text-[11px] text-stone-500 dark:text-slate-400 tabular-nums">
                    {daySlots.length} sesi pelajaran
                  </p>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div
          className={`grid gap-2 ${
            view === 'daily' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-6'
          }`}
        >
          {weekDates.map(isoDate => {
            const d = weekdayFromIso(isoDate);
            if (view === 'weekly' && day && day !== d) return null;
            const daySlots = slotsForDate(isoDate);
            const dayHolidays = exceptions.filter(e => e.date === isoDate && e.kind === 'HOLIDAY');
            const dayEvents = eventsForDate(isoDate);
            return (
              <div
                className="min-w-0 rounded-xl border border-stone-200/80 bg-stone-50/80 p-2.5 dark:border-slate-800 dark:bg-slate-900/60"
                key={isoDate}
              >
                <h3 className="text-xs font-semibold text-stone-800 dark:text-slate-200 tabular-nums">
                  {d} · {formatShort(isoDate)}
                </h3>
                {dayHolidays.map(e => (
                  <p
                    key={e.id}
                    className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs font-semibold text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
                  >
                    {e.title} · Libur
                  </p>
                ))}
                {dayEvents.map(ev => (
                  <p
                    key={ev.id}
                    className="mt-2 rounded-lg border border-sky-200 bg-sky-50 p-2 text-xs font-medium text-sky-900 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200"
                  >
                    Kegiatan: {ev.title}
                  </p>
                ))}
                {daySlots.map(s => (
                  <article
                    key={s.id}
                    data-record-id={s.id}
                    className="mt-2 rounded-lg border border-stone-200 bg-white p-2 text-xs shadow-2xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    <strong className="text-stone-900 dark:text-slate-100">
                      {s.subjectName || 'Pelajaran'} {s.changed && '· Diubah'}
                    </strong>
                    <p className="mt-0.5 font-mono text-[11px] text-indigo-700 dark:text-indigo-300 tabular-nums">
                      {s.startTime}–{s.endTime}
                    </p>
                    <p className="text-stone-600 dark:text-slate-300">
                      {s.classroomName} · {s.roomName}
                    </p>
                    <p className="text-stone-500 dark:text-slate-400">{s.teacherName}</p>
                  </article>
                ))}
                {!daySlots.length && !dayHolidays.length && !dayEvents.length && (
                  <p className="mt-2 text-xs text-stone-500 dark:text-slate-400">Tidak ada jadwal</p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs font-medium text-rose-700 dark:text-rose-400">
          {error}
        </p>
      )}

      {canEdit && (
        <details className="rounded-xl border border-stone-200 p-3 dark:border-slate-800">
          <summary className="cursor-pointer text-sm font-semibold text-stone-900 dark:text-white">
            Kelola hari libur dan perubahan
          </summary>
          <p className="mt-1.5 text-xs text-stone-500 dark:text-slate-400">
            Hari libur nasional maupun libur sekolah ditetapkan secara eksplisit oleh admin sekolah sesuai kalender akademik resmi (tidak mengambil feed eksternal tanpa verifikasi).
          </p>
          <form
            className="mt-3 grid gap-2 sm:grid-cols-2"
            onSubmit={e => {
              e.preventDefault();
              void change('POST');
            }}
          >
            <label className="text-xs font-medium">
              Jenis
              <select
                className="mt-1 block w-full rounded-xl border border-stone-300 bg-white p-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                value={kind}
                onChange={e => setKind(e.target.value)}
              >
                <option value="HOLIDAY">Hari libur</option>
                <option value="CANCEL">Batalkan jadwal</option>
                <option value="REPLACE">Ubah jam atau ruang</option>
              </select>
            </label>
            {kind === 'HOLIDAY' && (
              <label className="text-xs font-medium">
                Kategori libur
                <select
                  className="mt-1 block w-full rounded-xl border border-stone-300 bg-white p-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  value={holidayType}
                  onChange={e => setHolidayType(e.target.value as 'SCHOOL' | 'NATIONAL')}
                >
                  <option value="SCHOOL">Libur sekolah / kegiatan khusus</option>
                  <option value="NATIONAL">Hari libur nasional (input admin)</option>
                </select>
              </label>
            )}
            <label className="text-xs font-medium">
              Tanggal
              <input
                required
                type="date"
                className="mt-1 block w-full rounded-xl border border-stone-300 bg-white p-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                value={when}
                onChange={e => {
                  setWhen(e.target.value);
                  setSlot('');
                }}
              />
            </label>
            <label className="text-xs font-medium sm:col-span-2">
              Keterangan
              <input
                required
                maxLength={120}
                placeholder="Contoh: Libur Semester Ganjil atau Penggantian Ruang Lab"
                className="mt-1 block w-full rounded-xl border border-stone-300 bg-white p-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                value={title}
                onChange={e => setTitle(e.target.value)}
              />
            </label>
            {kind !== 'HOLIDAY' && (
              <label className="text-xs font-medium sm:col-span-2">
                Jadwal
                <select
                  required
                  className="mt-1 block w-full rounded-xl border border-stone-300 bg-white p-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  value={slot}
                  onChange={e => setSlot(e.target.value)}
                >
                  <option value="">Pilih jadwal</option>
                  {slots
                    .filter(s => when && s.dayOfWeek === weekdayFromIso(when))
                    .map(s => (
                      <option key={s.id} value={s.id}>
                        {s.subjectName} · {s.classroomName} {s.startTime}
                      </option>
                    ))}
                </select>
              </label>
            )}
            {kind === 'REPLACE' && (
              <>
                <label className="text-xs font-medium">
                  Mulai
                  <input
                    required
                    type="time"
                    className="mt-1 block w-full rounded-xl border border-stone-300 bg-white p-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    value={start}
                    onChange={e => setStart(e.target.value)}
                  />
                </label>
                <label className="text-xs font-medium">
                  Selesai
                  <input
                    required
                    type="time"
                    className="mt-1 block w-full rounded-xl border border-stone-300 bg-white p-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    value={end}
                    onChange={e => setEnd(e.target.value)}
                  />
                </label>
                <label className="text-xs font-medium sm:col-span-2">
                  Ruang pengganti
                  <input
                    required
                    value={place}
                    onChange={e => setPlace(e.target.value)}
                    className="mt-1 block w-full rounded-xl border border-stone-300 bg-white p-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </label>
              </>
            )}
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-indigo-950 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-900 dark:bg-indigo-600"
              >
                Simpan perubahan
              </button>
            </div>
          </form>

          {exceptions.length > 0 && (
            <div className="mt-3 divide-y divide-stone-200 border-t border-stone-200 pt-2 dark:divide-slate-800 dark:border-slate-800">
              {exceptions.map(e => (
                <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs">
                  <span className="tabular-nums">
                    <strong>{e.date}</strong> · {e.kind} · {e.title}
                  </span>
                  {confirmDeleteId === e.id ? (
                    <div className="flex items-center gap-2">
                      <span className="text-rose-700 dark:text-rose-400">Hapus?</span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void change('DELETE', e.id)}
                        className="rounded-lg bg-rose-600 px-2.5 py-1 font-semibold text-white"
                      >
                        Ya, hapus
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-stone-300 px-2.5 py-1 dark:border-slate-700"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      className="font-semibold text-rose-700 underline dark:text-rose-400"
                      onClick={() => setConfirmDeleteId(e.id)}
                    >
                      Hapus
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </details>
      )}
    </section>
  );
}

export function GradeMatrix({
  students,
  assessments,
  grades,
  token,
  schoolId,
  onSaved,
}: {
  students: { id: string; fullName: string; classroomId: string; status: string }[];
  assessments: { id: string; title: string; classroomId: string; classroomName?: string; maxScore: number }[];
  grades: { assessmentId: string; studentId: string; score: number }[];
  token: string;
  schoolId: string;
  onSaved: () => void;
}) {
  const classes = [...new Map(assessments.map(a => [a.classroomId, a.classroomName || a.classroomId])).entries()];
  const [room, setRoom] = useState('');
  const selected = room || classes[0]?.[0] || '';
  const columns = assessments.filter(a => a.classroomId === selected);
  const rows = students.filter(s => s.classroomId === selected && s.status === 'ACTIVE');
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);

  const key = (s: string, a: string) => s + '|' + a;
  const value = (sid: string, aid: string) =>
    draft[key(sid, aid)] ?? grades.find(g => g.studentId === sid && g.assessmentId === aid)?.score?.toString() ?? '';
  const changes = Object.entries(draft)
    .filter(
      ([k, v]) =>
        v !== '' &&
        rows.some(s => s.id === k.split('|')[0]) &&
        columns.some(a => a.id === k.split('|')[1]),
    )
    .map(([k, v]) => ({
      studentId: k.split('|')[0],
      assessmentId: k.split('|')[1],
      score: Number(v),
    }));

  return (
    <section className="space-y-3 rounded-2xl border border-[#e8e3d8] bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-base font-bold text-stone-900 dark:text-white">
          Matriks nilai kelas
        </h2>
        <select
          aria-label="Kelas matriks nilai"
          value={selected}
          onChange={e => {
            setRoom(e.target.value);
            setDraft({});
            setStatus('');
          }}
          className="rounded-xl border border-stone-300 bg-white p-2 text-xs dark:border-slate-700 dark:bg-slate-900"
        >
          {classes.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-stone-200 dark:border-slate-800">
              <th className="p-2 text-left">Siswa</th>
              {columns.map(a => (
                <th key={a.id} className="min-w-24 p-2">
                  {a.title}
                  <div className="font-normal text-stone-500 tabular-nums">Maks. {a.maxScore}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(s => (
              <tr key={s.id} className="border-t border-stone-100 dark:border-slate-800">
                <th className="p-2 text-left font-medium">{s.fullName}</th>
                {columns.map(a => (
                  <td className="p-1" key={a.id}>
                    <input
                      aria-label={s.fullName + ' · ' + a.title}
                      type="number"
                      min={0}
                      max={a.maxScore}
                      step="any"
                      className="w-20 rounded-lg border border-stone-300 bg-white p-2 tabular-nums dark:border-slate-700 dark:bg-slate-900"
                      value={value(s.id, a.id)}
                      onChange={e => setDraft(d => ({ ...d, [key(s.id, a.id)]: e.target.value }))}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && <p className="text-xs text-stone-500">Belum ada siswa atau asesmen.</p>}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold dark:border-slate-700"
          onClick={() =>
            downloadCsv('nilai', [
              ['Siswa', ...columns.map(a => a.title)],
              ...rows.map(s => [
                s.fullName,
                ...columns.map(a => grades.find(g => g.studentId === s.id && g.assessmentId === a.id)?.score ?? ''),
              ]),
            ])
          }
        >
          Ekspor nilai tersimpan
        </button>
        <button
          type="button"
          className="rounded-xl bg-indigo-950 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 dark:bg-indigo-600"
          disabled={saving || !changes.length}
          onClick={async () => {
            setSaving(true);
            try {
              const r = await fetch('/api/v1/schools/' + encodeURIComponent(schoolId) + '/grades/bulk', {
                method: 'POST',
                headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
                body: JSON.stringify({ classroomId: selected, rows: changes }),
              });
              const j = await r.json();
              if (!r.ok) throw Error(j.error?.message || 'Gagal menyimpan nilai');
              setDraft({});
              setStatus('Nilai berhasil disimpan');
              onSaved();
            } catch (e) {
              setStatus('ERROR:' + (e instanceof Error ? e.message : 'Gagal menyimpan'));
            } finally {
              setSaving(false);
            }
          }}
        >
          {saving ? 'Menyimpan…' : `Simpan ${changes.length} perubahan`}
        </button>
      </div>
      {status && (
        <p
          role={status.startsWith('ERROR:') ? 'alert' : 'status'}
          className={`text-xs font-medium ${status.startsWith('ERROR:') ? 'text-rose-700 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'}`}
        >
          {status.replace(/^ERROR:/, '')}
        </p>
      )}
    </section>
  );
}
