import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Users,
  X,
} from 'lucide-react';
import { EventsAnnouncementsBannerArt } from './ParentIllustrations.tsx';

interface EventsPanelProps {
  token: string;
  schoolId: string;
  role: string;
  notify?: (msg: string, type?: 'success' | 'error') => void;
}

const DAY_SHORT_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const MONTH_SHORT_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const fieldCls =
  'mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';
const primaryBtn =
  'inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B52EA] to-[#746CF5] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:from-[#4B42D8] hover:to-[#635AE8] disabled:opacity-50 cursor-pointer';
const secondaryBtn =
  'inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function localDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function formatDateId(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return `${d.getDate()} ${MONTH_SHORT_ID[d.getMonth()]} ${d.getFullYear()}`;
}

function formatTimeWib(d: Date): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Jakarta',
    })
      .format(d)
      .replace('.', ':');
  } catch {
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }
}

function formatTimeRangeWib(startIso?: string, endIso?: string): string {
  if (!startIso) return '08:00 – 11:00 WIB';
  const s = new Date(startIso);
  const e = endIso ? new Date(endIso) : null;
  if (Number.isNaN(s.getTime())) return '08:00 – 11:00 WIB';
  const sh = formatTimeWib(s);
  if (e && !Number.isNaN(e.getTime())) {
    const eh = formatTimeWib(e);
    return `${sh} – ${eh} WIB`;
  }
  return `${sh} WIB`;
}

function formatMonthLabel(ym: string): { mon: string; year: string } {
  const [y, m] = ym.split('-').map(Number);
  const mon = MONTH_SHORT_ID[(m || 1) - 1] || 'Des';
  return { mon, year: String(y || new Date().getFullYear()) };
}

function inferEventCategory(event: any): { key: string; label: string } {
  const hay = `${event.title || ''} ${event.description || ''}`.toLowerCase();
  if (hay.includes('orang tua') || hay.includes('parenting') || hay.includes('wali')) {
    return { key: 'PARENTING', label: 'Parenting' };
  }
  if (event.kind === 'EXTRACURRICULAR' || hay.includes('ekstrakurikuler') || hay.includes('pramuka') || hay.includes('klub')) {
    return { key: 'EXTRACURRICULAR', label: 'Ekstrakurikuler' };
  }
  return { key: 'EVENT', label: 'Acara Sekolah' };
}

function inferEventLocation(event: any): string {
  const hay = `${event.title || ''} ${event.description || ''}`.toLowerCase();
  if (hay.includes('cibubur') || hay.includes('kemah')) return 'Bumi Perkemahan Cibubur';
  if (hay.includes('koding') || hay.includes('robotika') || hay.includes('lab')) return 'Lab Komputer & STEM';
  if (hay.includes('market') || hay.includes('pentas') || hay.includes('literasi')) return 'Lapangan & Aula Sekolah';
  if (hay.includes('orang tua') || hay.includes('parenting')) return 'Aula Sekolah';
  return 'Lingkungan Sekolah';
}

export default function EventsPanel({ token, schoolId, role, notify }: EventsPanelProps) {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [selectedDateKey, setSelectedDateKey] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [showAllEvents, setShowAllEvents] = useState<boolean>(false);

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [confirmReconfirmId, setConfirmReconfirmId] = useState<string | null>(null);
  const [activeEventId, setActiveEventId] = useState<string | null>(null);

  const admin = ['YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN'].includes(role);
  const isParentOrStudent = role === 'PARENT_GUARDIAN' || role === 'STUDENT';
  const base = '/api/v1/schools/' + encodeURIComponent(schoolId) + '/events';

  useEffect(() => {
    if (!activeEventId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveEventId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeEventId]);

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

  const run = async (fn: () => Promise<unknown>, successMsg = 'Perubahan berhasil disimpan.') => {
    setBusy(true);
    setMessage('');
    try {
      await fn();
      setMessage(successMsg);
      notify?.(successMsg, 'success');
      await refresh();
    } catch (e) {
      const errText = e instanceof Error ? e.message : String(e);
      setMessage(errText);
      notify?.(errText, 'error');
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
      notify?.('Kalender kegiatan (.ics) berhasil diunduh.', 'success');
    } catch (e) {
      const errText = e instanceof Error ? e.message : String(e);
      setMessage(errText);
      notify?.(errText, 'error');
    }
  };

  // All events in selected month — prioritize upcoming OPEN events first
  const monthEvents = useMemo(() => {
    const { from, to } = monthRange();
    return (data?.events || [])
      .filter((event: any) => Date.parse(event.startAt) < Date.parse(to) && Date.parse(event.endAt) > Date.parse(from))
      .sort((a: any, b: any) => {
        const aOpen = a.status === 'OPEN' ? 0 : 1;
        const bOpen = b.status === 'OPEN' ? 0 : 1;
        if (aOpen !== bOpen) return aOpen - bOpen;
        return Date.parse(a.startAt) - Date.parse(b.startAt);
      });
  }, [data, month]);

  const weekDays = useMemo(() => {
    const now = new Date();
    const todayYm = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;
    let anchor = new Date(`${month}-01T12:00:00`);
    if (month === todayYm) {
      anchor = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0);
    } else if (monthEvents.length > 0) {
      const firstEv = new Date(monthEvents[0].startAt);
      if (!Number.isNaN(firstEv.getTime())) anchor = firstEv;
    }
    const dow = anchor.getDay();
    const mondayOffset = dow === 0 ? -6 : 1 - dow;
    const monday = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() + mondayOffset, 12, 0, 0);

    const eventDateMap = new Map<string, string>();
    for (const ev of data?.events || []) {
      const d = new Date(ev.startAt);
      if (!Number.isNaN(d.getTime())) {
        const k = localDateKey(d);
        eventDateMap.set(k, ev.kind === 'EXTRACURRICULAR' ? 'amber' : 'emerald');
      }
    }

    const todayKey = localDateKey(now);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i, 12, 0, 0);
      const key = localDateKey(d);
      return {
        key,
        dayName: DAY_SHORT_ID[d.getDay()],
        dayNum: d.getDate(),
        isSunday: d.getDay() === 0,
        isToday: key === todayKey,
        dotTone: eventDateMap.get(key) || null,
      };
    });
  }, [month, monthEvents, data]);

  const visibleEvents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return monthEvents.filter((event: any) => {
      if (selectedDateKey) {
        const d = new Date(event.startAt);
        if (!Number.isNaN(d.getTime()) && localDateKey(d) !== selectedDateKey) return false;
      }
      if (categoryFilter !== 'ALL') {
        const cat = inferEventCategory(event);
        if (cat.key !== categoryFilter) return false;
      }
      if (statusFilter === 'OPEN' && event.status !== 'OPEN') return false;
      if (statusFilter === 'CLOSED' && event.status === 'OPEN') return false;
      if (q) {
        const hay = `${event.title} ${event.description} ${inferEventLocation(event)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [monthEvents, selectedDateKey, categoryFilter, statusFilter, searchTerm]);

  const displayedEvents = useMemo(() => {
    if (showAllEvents || admin || searchTerm.trim() || categoryFilter !== 'ALL' || statusFilter !== 'ALL' || selectedDateKey) {
      return visibleEvents;
    }
    return visibleEvents.slice(0, 4);
  }, [visibleEvents, showAllEvents, admin, searchTerm, categoryFilter, statusFilter, selectedDateKey]);

  const activeEvent = useMemo(() => {
    if (!activeEventId || !data?.events) return null;
    return data.events.find((ev: any) => ev.id === activeEventId) || null;
  }, [activeEventId, data]);

  const monthLabel = formatMonthLabel(month);

  return (
    <div className="max-w-5xl mx-auto space-y-3.5 pb-24 lg:pb-6 font-sans">
      {/* 1. COMPACT GRADIENT HERO BANNER */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#5B60EC] via-[#7A79F6] to-[#AEA7FB] text-white shadow-[0_12px_28px_-12px_rgba(91,96,236,0.45)]">
        <div className="pointer-events-none absolute -top-10 -left-10 h-36 w-36 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-12 right-12 h-40 w-40 rounded-full bg-indigo-200/20 blur-2xl" />

        <div className="relative z-10 px-4 py-4 sm:px-6 sm:py-5">
          <h1 className="font-sans text-[19px] sm:text-2xl font-extrabold tracking-tight leading-snug text-white">
            {admin ? 'Kegiatan & Ekstrakurikuler' : 'Kegiatan Sekolah'}
          </h1>

          <div className="mt-1 flex items-center justify-between gap-2">
            <p className="text-[11.5px] sm:text-[13px] text-white/90 leading-relaxed max-w-[56%] sm:max-w-[64%]">
              {isParentOrStudent
                ? 'Pantau agenda sekolah, ekstrakurikuler, pendaftaran, dan izin wali secara praktis.'
                : 'Kelola jadwal kegiatan sekolah, ekstrakurikuler, kuota peserta, dan ekspor kalender.'}
            </p>
            <div className="shrink-0 w-[134px] sm:w-[178px] -mt-2 sm:-mt-6 -mr-2 sm:mr-0 -mb-3">
              <EventsAnnouncementsBannerArt className="w-full h-auto drop-shadow-md" />
            </div>
          </div>
        </div>
      </section>

      {message && (
        <p
          role="status"
          className="rounded-2xl border border-indigo-200 bg-indigo-50/80 px-3.5 py-2.5 text-xs font-semibold text-indigo-900 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-200"
        >
          {message}
        </p>
      )}

      {/* 2. COMPACT SINGLE-ROW FILTER & SEARCH BAR */}
      <div className="grid grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)_minmax(0,1.15fr)] gap-1.5 sm:flex sm:items-center sm:gap-2">
        <div className="relative min-w-0 sm:shrink-0">
          <select
            aria-label="Filter kategori kegiatan"
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
            className="w-full sm:w-auto appearance-none rounded-xl border border-indigo-100/90 dark:border-slate-700 bg-white dark:bg-[#141c28] pl-2 sm:pl-2.5 pr-5 sm:pr-6 py-2 text-[10px] sm:text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-400 cursor-pointer shadow-2xs truncate"
          >
            <option value="ALL">Semua Kategori</option>
            <option value="EVENT">Acara Sekolah</option>
            <option value="EXTRACURRICULAR">Ekstrakurikuler</option>
            <option value="PARENTING">Parenting</option>
          </select>
          <ChevronDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-500 absolute right-1.5 sm:right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        <div className="relative min-w-0 sm:shrink-0">
          <select
            aria-label="Filter status kegiatan"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="w-full sm:w-auto appearance-none rounded-xl border border-indigo-100/90 dark:border-slate-700 bg-white dark:bg-[#141c28] pl-2 sm:pl-2.5 pr-5 sm:pr-6 py-2 text-[10px] sm:text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-400 cursor-pointer shadow-2xs truncate"
          >
            <option value="ALL">Semua Status</option>
            <option value="OPEN">Terjadwal</option>
            <option value="CLOSED">Ditutup</option>
          </select>
          <ChevronDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-500 absolute right-1.5 sm:right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        <label className="relative min-w-0 sm:flex-1">
          <Search className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400 absolute left-2 sm:left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Cari kegiatan..."
            aria-label="Cari kegiatan"
            className="w-full rounded-xl border border-indigo-100/90 dark:border-slate-700 bg-white dark:bg-[#141c28] pl-6.5 sm:pl-8 pr-1.5 sm:pr-2.5 py-2 text-[10px] sm:text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-indigo-400 shadow-2xs"
          />
        </label>
      </div>

      {/* 3. INTERACTIVE MONTH PICKER + 7-DAY CALENDAR STRIP */}
      <div className="flex items-stretch gap-1.5 sm:gap-2">
        <label className="relative shrink-0 w-[68px] sm:w-[92px] rounded-2xl bg-[#F0EEFE] dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-900/60 px-2 py-2 flex items-center justify-between gap-1 cursor-pointer hover:border-indigo-300 transition-colors">
          <div className="min-w-0 leading-tight">
            <Calendar className="w-3.5 h-3.5 text-[#5B52EA] dark:text-indigo-300 mb-0.5" />
            <div className="text-[11px] font-bold text-slate-800 dark:text-white">{monthLabel.mon}</div>
            <div className="text-[10.5px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">{monthLabel.year}</div>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
          <input
            type="month"
            aria-label="Pilih bulan kegiatan"
            value={month}
            onChange={e => {
              if (e.target.value) {
                setMonth(e.target.value);
                setSelectedDateKey('');
              }
            }}
            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
          />
        </label>

        <div className="grid grid-cols-7 gap-1 sm:gap-1.5 flex-1 min-w-0">
          {weekDays.map(day => {
            const isSelected = selectedDateKey ? selectedDateKey === day.key : day.isToday;
            return (
              <button
                key={day.key}
                type="button"
                onClick={() => setSelectedDateKey(prev => (prev === day.key ? '' : day.key))}
                aria-pressed={selectedDateKey === day.key}
                className={`rounded-2xl py-2 px-0.5 flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer min-w-0 ${
                  isSelected
                    ? 'bg-gradient-to-b from-[#665CF0] to-[#5246DF] text-white shadow-[0_6px_14px_-6px_rgba(91,82,234,0.65)]'
                    : day.isSunday
                      ? 'bg-[#FFF5F5] dark:bg-rose-950/30 border border-rose-100/80 dark:border-rose-900/40 text-rose-600 dark:text-rose-300 hover:border-rose-200'
                      : 'bg-white dark:bg-[#141c28] border border-indigo-50 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-indigo-200'
                }`}
              >
                <span
                  className={`text-[9.5px] sm:text-[11px] font-semibold leading-none ${
                    isSelected
                      ? 'text-white/90'
                      : day.isSunday
                        ? 'text-rose-500 dark:text-rose-300'
                        : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {day.dayName}
                </span>
                <span className="text-[13px] sm:text-sm font-extrabold tabular-nums leading-tight mt-0.5">
                  {day.dayNum}
                </span>
                <span
                  className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                    day.dotTone
                      ? isSelected
                        ? 'bg-amber-300'
                        : day.dotTone === 'amber'
                          ? 'bg-amber-400'
                          : 'bg-emerald-500'
                      : isSelected
                        ? 'bg-white/60'
                        : 'bg-transparent'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {selectedDateKey && (
        <div className="flex items-center justify-between rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 px-3 py-1.5 text-[11px] text-indigo-800 dark:text-indigo-200">
          <span>Menampilkan agenda pada tanggal {formatDateId(selectedDateKey)}.</span>
          <button
            type="button"
            onClick={() => setSelectedDateKey('')}
            className="font-bold underline cursor-pointer ml-2"
          >
            Tampilkan semua
          </button>
        </div>
      )}

      {/* 4. ADMIN ACTIVITY CREATION FORM */}
      {admin && (
        <form
          className="grid gap-2.5 rounded-3xl border border-indigo-100/80 bg-white p-4 shadow-[0_4px_16px_-8px_rgba(79,70,229,0.12)] sm:grid-cols-2 dark:border-slate-800 dark:bg-[#141c28]"
          onSubmit={e => {
            e.preventDefault();
            const formEl = e.currentTarget;
            const f = Object.fromEntries(new FormData(formEl));
            setMonth(String(f.startAt).slice(0, 7));
            setSelectedDateKey('');
            run(
              () =>
                api('', 'POST', {
                  ...f,
                  startAt: new Date(String(f.startAt)).toISOString(),
                  endAt: new Date(String(f.endAt)).toISOString(),
                  capacity: Number(f.capacity),
                  ticketPrice: Number(f.ticketPrice || 0),
                  requiresGuardianConsent: f.requiresGuardianConsent === 'on',
                }).then(() => formEl.reset()),
              'Kegiatan baru berhasil diterbitkan.'
            );
          }}
        >
          <div className="sm:col-span-2 flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
            <Plus className="h-4 w-4 text-[#5B52EA] dark:text-indigo-400" />
            <span>Buat kegiatan baru</span>
          </div>
          <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            Nama kegiatan
            <input className={fieldCls} name="title" required placeholder="Contoh: Pertemuan Orang Tua & Guru" />
          </label>
          <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            Jenis
            <select className={fieldCls} name="kind">
              <option value="EVENT">Acara sekolah</option>
              <option value="EXTRACURRICULAR">Ekstrakurikuler</option>
            </select>
          </label>
          <label className="sm:col-span-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            Deskripsi
            <textarea className={fieldCls} name="description" rows={2} placeholder="Ringkasan agenda, lokasi, dan catatan peserta" />
          </label>
          <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            Kapasitas peserta
            <input className={fieldCls} name="capacity" type="number" min={1} required placeholder="60" />
          </label>
          <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            Harga tiket demo (Rp, 0 = gratis)
            <input className={fieldCls} name="ticketPrice" type="number" min={0} max={10000000} defaultValue={0} />
          </label>
          <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            Mulai
            <input className={fieldCls} type="datetime-local" required name="startAt" />
          </label>
          <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            Selesai
            <input className={fieldCls} type="datetime-local" required name="endAt" />
          </label>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
            <input type="checkbox" name="requiresGuardianConsent" defaultChecked className="h-4 w-4 rounded accent-[#5B52EA]" />
            Wajib izin wali
          </label>
          <div className="flex justify-end">
            <button disabled={busy} className={primaryBtn}>
              Buat kegiatan
            </button>
          </div>
        </form>
      )}

      {/* 5. AGENDA MENDATANG LIST */}
      <section className="rounded-3xl bg-white dark:bg-[#141c28] border border-indigo-100/70 dark:border-slate-800 p-3.5 sm:p-4 shadow-[0_6px_22px_-10px_rgba(79,70,229,0.14)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Calendar className="w-4 h-4 text-[#5B52EA] dark:text-indigo-400 shrink-0" />
            <h2 className="font-sans text-[15px] sm:text-base font-extrabold text-slate-900 dark:text-white tracking-tight truncate">
              Agenda Mendatang
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={exportCalendar}
              title="Unduh kalender (.ics)"
              aria-label="Unduh kalender (.ics)"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-indigo-100 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-indigo-50/60 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3 h-3 text-[#5B52EA] dark:text-indigo-400" />
              <span className="hidden sm:inline">Unduh kalender (.ics)</span>
              <span className="sm:hidden">.ics</span>
            </button>
            {visibleEvents.length > 4 && !admin && (
              <button
                type="button"
                onClick={() => setShowAllEvents(v => !v)}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#5B52EA] dark:text-indigo-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{showAllEvents ? 'Ringkas' : 'Lihat Semua'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 rounded-2xl border border-slate-100 dark:border-slate-800 p-4 text-xs text-slate-500">
            <RefreshCw className="h-4 w-4 animate-spin text-[#5B52EA]" />
            Memuat daftar kegiatan…
          </div>
        ) : displayedEvents.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-5 text-center text-xs text-slate-500">
            Belum ada kegiatan terjadwal untuk filter ini.
          </div>
        ) : (
          <div className="space-y-2.5">
            {displayedEvents.map((event: any) => {
              const startDate = new Date(event.startAt);
              const dayLabel = Number.isNaN(startDate.getTime()) ? 'Sab' : DAY_SHORT_ID[startDate.getDay()];
              const dayNum = Number.isNaN(startDate.getTime()) ? '—' : startDate.getDate();
              const monLabel = Number.isNaN(startDate.getTime()) ? monthLabel.mon : MONTH_SHORT_ID[startDate.getMonth()];
              const cat = inferEventCategory(event);
              const location = inferEventLocation(event);
              const eventRegs = (data?.registrations || []).filter((r: any) => r.eventId === event.id);
              const activeCount = eventRegs.filter((r: any) => r.status !== 'CANCELLED').length;
              const isOpen = event.status === 'OPEN';

              return (
                <article
                  key={event.id}
                  data-record-id={event.id}
                  onClick={() => setActiveEventId(event.id)}
                  className="rounded-2xl border border-indigo-100/80 dark:border-slate-800 bg-[#FDFDFF] dark:bg-slate-900/50 hover:border-indigo-300 dark:hover:border-indigo-700 p-2.5 sm:p-3.5 transition-all cursor-pointer flex items-center gap-2.5 sm:gap-3.5"
                >
                  <div className="w-[56px] sm:w-[64px] shrink-0 rounded-2xl bg-[#ECEAFD] dark:bg-indigo-950/70 py-2 px-1 text-center flex flex-col items-center justify-center">
                    <span className="text-[10px] font-bold text-[#5B52EA] dark:text-indigo-300 leading-none">
                      {dayLabel}
                    </span>
                    <span className="text-[20px] sm:text-[22px] font-extrabold text-[#3B32B3] dark:text-white tabular-nums leading-tight my-0.5">
                      {dayNum}
                    </span>
                    <span className="text-[10px] font-bold text-[#5B52EA] dark:text-indigo-300 leading-none">
                      {monLabel}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="font-sans text-[13px] sm:text-sm font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                      {event.title}
                    </h3>
                    <div className="space-y-0.5 text-[10.5px] sm:text-xs text-slate-500 dark:text-slate-400">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="tabular-nums truncate">{formatTimeRangeWib(event.startAt, event.endAt)}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate">
                          {location} &bull; {activeCount}/{event.capacity} peserta
                        </span>
                      </div>
                    </div>
                    <div className="pt-0.5 flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#F1EFFE] dark:bg-indigo-950/70 text-[#5B52EA] dark:text-indigo-300 text-[10px] font-bold">
                        {cat.label}
                      </span>
                      {event.ticketPrice > 0 && (
                        <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                          Tiket Rp {Number(event.ticketPrice).toLocaleString('id-ID')}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-1 sm:gap-2">
                    {isOpen ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-100 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold whitespace-nowrap">
                        <CheckCircle2 className="w-3 h-3" />
                        Terjadwal
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-bold whitespace-nowrap">
                        Ditutup
                      </span>
                    )}
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 6. DETAIL & PENDAFTARAN KEGIATAN MODAL */}
      {activeEvent && (() => {
        const eventRegs = (data?.registrations || []).filter((r: any) => r.eventId === activeEvent.id);
        const activeCount = eventRegs.filter((r: any) => r.status !== 'CANCELLED').length;
        const cat = inferEventCategory(activeEvent);
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Detail kegiatan sekolah"
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div className="bg-white dark:bg-[#141c28] w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-indigo-100 dark:border-slate-800 shadow-2xl p-4 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-[#F1EFFE] dark:bg-indigo-950/70 text-[#5B52EA] dark:text-indigo-300 text-[10px] font-bold">
                      {cat.label}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {activeEvent.status === 'OPEN' ? 'Terjadwal' : 'Ditutup'}
                    </span>
                  </div>
                  <h2 className="font-sans text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                    {activeEvent.title}
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label="Tutup detail kegiatan"
                  onClick={() => setActiveEventId(null)}
                  className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {activeEvent.description || 'Agenda resmi kegiatan sekolah.'}
              </p>

              <div className="rounded-2xl bg-[#FAF9FF] dark:bg-slate-900/60 border border-indigo-50 dark:border-slate-800 p-3 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Tanggal</span>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">{formatDateId(activeEvent.startAt)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Waktu</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                    {formatTimeRangeWib(activeEvent.startAt, activeEvent.endAt)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Lokasi</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{inferEventLocation(activeEvent)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Kuota Peserta</span>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-[#5B52EA]" />
                    {activeCount} / {activeEvent.capacity}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Biaya &amp; Izin</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {activeEvent.ticketPrice > 0
                      ? `Rp ${Number(activeEvent.ticketPrice).toLocaleString('id-ID')}`
                      : 'Gratis'}{' '}
                    &bull; {activeEvent.requiresGuardianConsent ? 'Perlu izin wali' : 'Tanpa izin wali'}
                  </span>
                </div>
              </div>

              {admin ? (
                <div className="space-y-2.5 border-t border-slate-100 dark:border-slate-800 pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {activeEvent.status === 'OPEN' && Date.now() < Date.parse(activeEvent.startAt) && (
                      <details className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 p-3 text-xs">
                        <summary className="cursor-pointer font-bold text-slate-800 dark:text-white">Ubah jadwal</summary>
                        <form
                          className="mt-2.5 grid gap-2"
                          onSubmit={e => {
                            e.preventDefault();
                            const f = Object.fromEntries(new FormData(e.currentTarget));
                            run(() =>
                              api('/' + activeEvent.id + '/schedule', 'PATCH', {
                                startAt: new Date(String(f.startAt)).toISOString(),
                                endAt: new Date(String(f.endAt)).toISOString(),
                                requireReconfirmation: f.reconfirm === 'on',
                              })
                            );
                          }}
                        >
                          <input className={fieldCls} type="datetime-local" name="startAt" required />
                          <input className={fieldCls} type="datetime-local" name="endAt" required />
                          <label className="flex items-center gap-2">
                            <input name="reconfirm" type="checkbox" /> Minta konfirmasi ulang seluruh peserta jika sudah terdaftar
                          </label>
                          <button className={secondaryBtn}>Simpan jadwal</button>
                        </form>
                      </details>
                    )}
                    {activeEvent.status === 'OPEN' && (
                      <button
                        type="button"
                        className={secondaryBtn}
                        disabled={busy}
                        onClick={() => run(() => api('/' + activeEvent.id + '/status', 'PATCH', { status: 'CLOSED' }))}
                      >
                        Tutup pendaftaran
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                activeEvent.status === 'OPEN' && (
                  <form
                    className="space-y-2.5 border-t border-slate-100 dark:border-slate-800 pt-3"
                    onSubmit={e => {
                      e.preventDefault();
                      const f = Object.fromEntries(new FormData(e.currentTarget));
                      run(
                        () =>
                          api('/' + activeEvent.id + '/register', 'POST', {
                            studentId: f.studentId,
                            consent: f.consent === 'on',
                          }),
                        'Pendaftaran kegiatan berhasil dicatat.'
                      );
                    }}
                  >
                    <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                      Daftarkan Siswa
                      <select className={fieldCls} name="studentId" required defaultValue={data?.eligibleStudents?.[0]?.id || ''}>
                        <option value="">Pilih siswa</option>
                        {(data?.eligibleStudents || []).map((s: any) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    {role === 'PARENT_GUARDIAN' && (
                      <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                        <input type="checkbox" name="consent" defaultChecked={activeEvent.requiresGuardianConsent} className="h-4 w-4 rounded accent-[#5B52EA]" />
                        Saya menyetujui keikutsertaan anak
                      </label>
                    )}
                    <div className="flex justify-end">
                      <button disabled={busy} className={primaryBtn}>
                        Daftar Kegiatan
                      </button>
                    </div>
                  </form>
                )
              )}

              {eventRegs.length > 0 && (
                <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-3">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">Status Pendaftaran</div>
                  {eventRegs.map((r: any) => (
                    <div
                      key={r.id}
                      className="rounded-xl bg-slate-50 dark:bg-slate-900/70 p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {data?.eligibleStudents?.find((s: any) => s.id === r.studentId)?.name || 'Siswa'} &bull;{' '}
                        <span className="font-mono text-[11px] text-indigo-700 dark:text-indigo-300">{r.status}</span>
                      </span>
                      {['REGISTERED', 'RECONFIRM_REQUIRED', 'PAYMENT_PENDING'].includes(r.status) && (
                        <span className="inline-flex flex-wrap gap-1.5">
                          {r.status === 'PAYMENT_PENDING' && !admin && (
                            <button
                              type="button"
                              className={secondaryBtn}
                              onClick={() =>
                                run(() =>
                                  api('/' + activeEvent.id + '/registrations/' + r.id, 'PATCH', {
                                    status: 'PAYMENT_CONFIRMED_DEMO',
                                  })
                                )
                              }
                            >
                              Simulasi bayar tiket (15 menit)
                            </button>
                          )}
                          {admin && r.status === 'REGISTERED' && Date.now() >= Date.parse(activeEvent.startAt) && (
                            <button
                              type="button"
                              className={secondaryBtn}
                              onClick={() =>
                                run(() =>
                                  api('/' + activeEvent.id + '/registrations/' + r.id, 'PATCH', {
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
                            Date.now() < Date.parse(activeEvent.startAt) &&
                            (confirmReconfirmId === r.id ? (
                              <button
                                type="button"
                                className="rounded-xl bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white cursor-pointer"
                                onClick={() => {
                                  setConfirmReconfirmId(null);
                                  run(() =>
                                    api('/' + activeEvent.id + '/registrations/' + r.id, 'PATCH', {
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
                          {Date.now() < Date.parse(activeEvent.startAt) && (
                            <button
                              type="button"
                              className={secondaryBtn}
                              onClick={() =>
                                run(() =>
                                  api('/' + activeEvent.id + '/registrations/' + r.id, 'PATCH', {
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
            </div>
          </div>
        );
      })()}
    </div>
  );
}
