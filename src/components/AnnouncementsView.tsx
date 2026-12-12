import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronRight,
  Megaphone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  AnnouncementThumbArt,
  EventsAnnouncementsBannerArt,
  type AnnouncementThumbKind,
} from './ParentIllustrations.tsx';

export interface SchoolAnnouncementItem {
  id: string;
  title: string;
  content: string;
  targetRole: string;
  authorName: string;
  publishedAt: string;
  isPinned?: boolean;
}

interface AnnouncementsViewProps {
  token: string;
  schoolId: string;
  role: string;
  announcements?: SchoolAnnouncementItem[];
  onRefreshAnnouncements?: () => void;
  notify?: (msg: string, type?: 'success' | 'error') => void;
}

const MONTH_SHORT_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const fieldCls =
  'mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';
const primaryBtn =
  'inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B52EA] to-[#746CF5] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:from-[#4B42D8] hover:to-[#635AE8] disabled:opacity-50 cursor-pointer';
const secondaryBtn =
  'inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer';

function formatDateId(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return `${d.getDate()} ${MONTH_SHORT_ID[d.getMonth()]} ${d.getFullYear()}`;
}

function inferAnnouncementCategory(anc: SchoolAnnouncementItem): {
  kind: AnnouncementThumbKind;
  label: string;
  badgeCls: string;
} {
  const hay = `${anc.title} ${anc.content}`.toLowerCase();
  if (hay.includes('spp') || hay.includes('bayar') || hay.includes('dompet') || hay.includes('kantin') || hay.includes('tagihan')) {
    return {
      kind: 'keuangan',
      label: 'Keuangan',
      badgeCls: 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900/50',
    };
  }
  if (hay.includes('cbt') || hay.includes('asesmen') || hay.includes('ujian') || hay.includes('rapor') || hay.includes('kurikulum') || hay.includes('literasi') || hay.includes('science')) {
    return {
      kind: 'akademik',
      label: 'Akademik',
      badgeCls: 'bg-sky-50 text-sky-700 border-sky-100 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-900/50',
    };
  }
  if (anc.isPinned || hay.includes('penting') || hay.includes('pertemuan') || hay.includes('parenting')) {
    return {
      kind: 'penting',
      label: 'Penting',
      badgeCls: 'bg-rose-50 text-rose-600 border-rose-100 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-900/50',
    };
  }
  return {
    kind: 'umum',
    label: 'Umum',
    badgeCls: 'bg-indigo-50 text-indigo-700 border-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-900/50',
  };
}

function targetRoleLabel(target: string): string {
  if (target === 'PARENTS') return 'Wali Murid';
  if (target === 'STUDENTS') return 'Siswa';
  if (target === 'TEACHERS') return 'Guru';
  return 'Semua Warga Sekolah';
}

export default function AnnouncementsView({
  token,
  schoolId,
  role,
  announcements: externalAnnouncements,
  onRefreshAnnouncements,
  notify,
}: AnnouncementsViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [showCreateForm, setShowCreateForm] = useState<boolean>(false);
  const [newForm, setNewForm] = useState({ title: '', content: '', targetRole: 'ALL', isPinned: false });
  const [fetched, setFetched] = useState<SchoolAnnouncementItem[]>([]);
  const [loading, setLoading] = useState<boolean>(!externalAnnouncements?.length);
  const [busy, setBusy] = useState<boolean>(false);
  const [message, setMessage] = useState<string>('');
  const [activeAnnouncement, setActiveAnnouncement] = useState<SchoolAnnouncementItem | null>(null);

  const admin = ['YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN'].includes(role);
  const canPublish = ['YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'TEACHER', 'HOMEROOM_TEACHER'].includes(role);
  const ancBase = '/api/v1/schools/' + encodeURIComponent(schoolId) + '/announcements';

  const loadAnnouncements = async () => {
    try {
      const r = await fetch(ancBase, { headers: { Authorization: 'Bearer ' + token } });
      if (r.ok) {
        const j = await r.json();
        if (Array.isArray(j.data)) setFetched(j.data);
      }
    } catch {
      // Fallback to externalAnnouncements
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(!externalAnnouncements?.length);
    void loadAnnouncements();
  }, [token, schoolId]);

  useEffect(() => {
    if (!activeAnnouncement) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveAnnouncement(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeAnnouncement]);

  const list = useMemo(() => {
    const source = fetched.length > 0 ? fetched : externalAnnouncements || [];
    return [...source].sort((a, b) => {
      if (Boolean(a.isPinned) !== Boolean(b.isPinned)) return a.isPinned ? -1 : 1;
      return Date.parse(b.publishedAt || '') - Date.parse(a.publishedAt || '');
    });
  }, [fetched, externalAnnouncements]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return list.filter(anc => {
      const cat = inferAnnouncementCategory(anc);
      if (categoryFilter !== 'ALL' && cat.kind !== categoryFilter) return false;
      if (q) {
        const hay = `${anc.title} ${anc.content} ${anc.authorName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [list, categoryFilter, searchTerm]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForm.title.trim() || !newForm.content.trim()) return;
    setBusy(true);
    setMessage('');
    try {
      const r = await fetch(ancBase, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newForm),
      });
      const j = await r.json();
      if (!r.ok) throw Error(j.error?.message || 'Gagal menerbitkan pengumuman');
      setNewForm({ title: '', content: '', targetRole: 'ALL', isPinned: false });
      setShowCreateForm(false);
      const okMsg = 'Pengumuman baru berhasil diterbitkan.';
      setMessage(okMsg);
      notify?.(okMsg, 'success');
      await loadAnnouncements();
      onRefreshAnnouncements?.();
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      setMessage(errMsg);
      notify?.(errMsg, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    setBusy(true);
    setMessage('');
    try {
      const r = await fetch(`${ancBase}/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: 'Bearer ' + token },
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw Error(j.error?.message || 'Gagal menghapus pengumuman');
      }
      setActiveAnnouncement(null);
      const okMsg = 'Pengumuman berhasil dihapus.';
      setMessage(okMsg);
      notify?.(okMsg, 'success');
      await loadAnnouncements();
      onRefreshAnnouncements?.();
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      setMessage(errMsg);
      notify?.(errMsg, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-3.5 pb-24 lg:pb-6 font-sans">
      {/* 1. COMPACT GRADIENT HERO BANNER */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#5B60EC] via-[#7A79F6] to-[#AEA7FB] text-white shadow-[0_12px_28px_-12px_rgba(91,96,236,0.45)]">
        <div className="pointer-events-none absolute -top-10 -left-10 h-36 w-36 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-12 right-12 h-40 w-40 rounded-full bg-indigo-200/20 blur-2xl" />

        <div className="relative z-10 px-4 py-4 sm:px-6 sm:py-5">
          <div className="flex items-start justify-between gap-2">
            <h1 className="font-sans text-[19px] sm:text-2xl font-extrabold tracking-tight leading-snug text-white">
              Pengumuman Sekolah
            </h1>
            {canPublish && (
              <button
                type="button"
                onClick={() => setShowCreateForm(v => !v)}
                className="relative z-20 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/95 hover:bg-white text-[#4B42D8] text-[11px] font-bold shadow-sm cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Buat Pengumuman</span>
              </button>
            )}
          </div>
          <div className="mt-1 flex items-center justify-between gap-2">
            <p className="text-[11.5px] sm:text-[13px] text-white/90 leading-relaxed max-w-[56%] sm:max-w-[64%]">
              Informasi resmi, surat edaran, dan pemberitahuan penting dari sekolah untuk siswa dan orang tua.
            </p>
            <div className="shrink-0 w-[132px] sm:w-[174px] -mt-2 sm:-mt-5 -mr-2 sm:mr-0 -mb-3">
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

      {/* 2. FILTER & SEARCH BAR */}
      <div className="flex items-center gap-2">
        <div className="relative shrink-0">
          <select
            aria-label="Filter kategori pengumuman"
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
            className="appearance-none rounded-xl border border-indigo-100/90 dark:border-slate-700 bg-white dark:bg-[#141c28] pl-3 pr-7 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-400 cursor-pointer shadow-2xs"
          >
            <option value="ALL">Semua Kategori</option>
            <option value="penting">Penting</option>
            <option value="akademik">Akademik</option>
            <option value="keuangan">Keuangan</option>
            <option value="umum">Umum</option>
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        <label className="relative flex-1 min-w-0">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Cari pengumuman..."
            aria-label="Cari pengumuman"
            className="w-full rounded-xl border border-indigo-100/90 dark:border-slate-700 bg-white dark:bg-[#141c28] pl-8 pr-3 py-2 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-indigo-400 shadow-2xs"
          />
        </label>
      </div>

      {/* 3. CREATE FORM (STAFF / ADMIN) */}
      {canPublish && showCreateForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-3xl bg-white dark:bg-[#141c28] border border-indigo-100 dark:border-slate-800 p-4 space-y-3 shadow-xs"
        >
          <div className="text-sm font-bold text-slate-900 dark:text-white">Terbitkan Pengumuman Baru</div>
          <div className="grid sm:grid-cols-2 gap-2.5">
            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Judul Pengumuman
              <input
                className={fieldCls}
                required
                value={newForm.title}
                onChange={e => setNewForm(f => ({ ...f, title: e.target.value }))}
                placeholder="Contoh: Jadwal Pembagian Rapor Semester"
              />
            </label>
            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Target Penerima
              <select
                className={fieldCls}
                value={newForm.targetRole}
                onChange={e => setNewForm(f => ({ ...f, targetRole: e.target.value }))}
              >
                <option value="ALL">Semua Warga Sekolah</option>
                <option value="PARENTS">Orang Tua / Wali Murid</option>
                <option value="STUDENTS">Siswa</option>
                <option value="TEACHERS">Guru &amp; Staf</option>
              </select>
            </label>
          </div>
          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            Isi Pengumuman
            <textarea
              className={fieldCls}
              rows={3}
              required
              value={newForm.content}
              onChange={e => setNewForm(f => ({ ...f, content: e.target.value }))}
              placeholder="Tuliskan informasi lengkap yang akan diterima siswa dan wali murid..."
            />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={newForm.isPinned}
                onChange={e => setNewForm(f => ({ ...f, isPinned: e.target.checked }))}
                className="h-4 w-4 rounded accent-[#5B52EA]"
              />
              Tandai sebagai pengumuman penting
            </label>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setShowCreateForm(false)} className={secondaryBtn}>
                Batal
              </button>
              <button type="submit" disabled={busy} className={primaryBtn}>
                Terbitkan
              </button>
            </div>
          </div>
        </form>
      )}

      {/* 4. ANNOUNCEMENT LIST */}
      <section className="rounded-3xl bg-white dark:bg-[#141c28] border border-indigo-100/70 dark:border-slate-800 p-3.5 sm:p-4 shadow-[0_6px_22px_-10px_rgba(79,70,229,0.14)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[#5B52EA] dark:text-indigo-400 shrink-0" />
            <h2 className="font-sans text-[15px] sm:text-base font-extrabold text-slate-900 dark:text-white">
              Pengumuman Terbaru ({filtered.length})
            </h2>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 rounded-2xl border border-slate-100 dark:border-slate-800 p-4 text-xs text-slate-500">
            <RefreshCw className="w-4 h-4 animate-spin text-[#5B52EA]" />
            Memuat pengumuman sekolah…
          </div>
        ) : filtered.length > 0 ? (
          <div className="space-y-2.5">
            {filtered.map(anc => {
              const cat = inferAnnouncementCategory(anc);
              return (
                <article
                  key={anc.id}
                  data-record-id={anc.id}
                  onClick={() => setActiveAnnouncement(anc)}
                  className="rounded-2xl border border-indigo-100/70 dark:border-slate-800 bg-[#FDFDFF] dark:bg-slate-900/50 hover:border-indigo-300 dark:hover:border-indigo-700 p-2.5 sm:p-3 transition-all cursor-pointer flex items-center gap-2.5 sm:gap-3"
                >
                  <div className="w-[56px] h-[56px] sm:w-[64px] sm:h-[64px] shrink-0 rounded-2xl bg-[#F3F1FE] dark:bg-indigo-950/60 flex items-center justify-center p-1">
                    <AnnouncementThumbArt kind={cat.kind} className="w-full h-full" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-1.5">
                      <h3 className="font-sans text-[12.5px] sm:text-sm font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                        {anc.title}
                      </h3>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-full border text-[9.5px] sm:text-[10px] font-bold whitespace-nowrap ${cat.badgeCls}`}
                      >
                        {cat.label}
                      </span>
                    </div>
                    <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 leading-snug line-clamp-2">
                      {anc.content}
                    </p>
                    <div className="flex items-center gap-3 text-[10px] sm:text-[11px] text-slate-400 dark:text-slate-500 pt-0.5">
                      <span className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums">
                        <Calendar className="w-3 h-3 shrink-0" />
                        {formatDateId(anc.publishedAt)}
                      </span>
                      <span className="inline-flex items-center gap-1 truncate">
                        <User className="w-3 h-3 shrink-0" />
                        <span className="truncate">{anc.authorName || targetRoleLabel(anc.targetRole)}</span>
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-6 text-center text-xs text-slate-500">
            Tidak ada pengumuman yang cocok dengan pencarian saat ini.
          </div>
        )}
      </section>

      {/* 5. DETAIL MODAL */}
      {activeAnnouncement && (() => {
        const cat = inferAnnouncementCategory(activeAnnouncement);
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Detail pengumuman sekolah"
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div className="bg-white dark:bg-[#141c28] w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-indigo-100 dark:border-slate-800 shadow-2xl p-4 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-[#F3F1FE] dark:bg-indigo-950/60 flex items-center justify-center p-1 shrink-0">
                    <AnnouncementThumbArt kind={cat.kind} className="w-full h-full" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <span className={`inline-flex px-2 py-0.5 rounded-full border text-[10px] font-bold ${cat.badgeCls}`}>
                      {cat.label}
                    </span>
                    <h2 className="font-sans text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                      {activeAnnouncement.title}
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Tutup detail pengumuman"
                  onClick={() => setActiveAnnouncement(null)}
                  className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatDateId(activeAnnouncement.publishedAt)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <User className="w-3.5 h-3.5" />
                  {activeAnnouncement.authorName || 'Sekolah'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" />
                  {targetRoleLabel(activeAnnouncement.targetRole)}
                </span>
              </div>

              <div className="rounded-2xl bg-[#FAF9FF] dark:bg-slate-900/60 border border-indigo-50 dark:border-slate-800 p-4 text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                {activeAnnouncement.content}
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                {admin ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleDelete(activeAnnouncement.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-900/60 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Pengumuman</span>
                  </button>
                ) : (
                  <span />
                )}
                <button type="button" onClick={() => setActiveAnnouncement(null)} className={primaryBtn}>
                  Tutup
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
