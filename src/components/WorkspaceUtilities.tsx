import { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Calendar,
  CheckSquare,
  Download,
  Search,
} from 'lucide-react';
import { canAccess, shouldRead, type TabId } from '../app/navigation.ts';

type Mode = 'search' | 'notifications' | 'actions' | 'calendar' | 'export' | 'help';
type Row = { id: string; title: string; detail: string; tab: TabId; date?: string; status?: string };
type Source = { tab: TabId; segment: string; path: string; map: (x: any) => Row; select?: (x: any) => any[] };

const sources: Source[] = [
  { tab: 'students', segment: 'students', path: 'students', map: x => ({ id: x.id, title: x.fullName, detail: x.nis + ' · ' + (x.classroomName || ''), tab: 'students' }) },
  { tab: 'finance', segment: 'invoices', path: 'invoices', map: x => ({ id: x.id, title: x.title, detail: (x.studentName || '') + ' · ' + x.invoiceNumber, tab: 'finance', date: x.dueDate, status: x.status }) },
  { tab: 'facilities', segment: 'documents', path: 'documents', map: x => ({ id: x.id, title: x.title || x.documentNumber || 'Dokumen', detail: x.status || '', tab: 'facilities', status: x.status }) },
  { tab: 'timetables', segment: 'timetables', path: 'timetables', map: x => ({ id: x.id, title: x.subjectName || x.subjectId, detail: [x.dayOfWeek, x.startTime, x.endTime, x.classroomName, x.roomName].filter(Boolean).join(' · '), tab: 'timetables' }) },
  { tab: 'lms', segment: 'lms', path: 'lms/assignments', map: x => ({ id: x.id, title: x.title, detail: x.subjectName || '', tab: 'lms', date: x.dueDate }) },
  { tab: 'cbt', segment: 'cbt', path: 'cbt/exams', map: x => ({ id: x.id, title: x.title, detail: x.subjectName || '', tab: 'cbt', status: x.isActive ? 'AKTIF' : 'NONAKTIF' }) },
  { tab: 'ppdb', segment: 'admissions', path: 'admissions/applications', map: x => ({ id: x.id, title: x.candidateName, detail: x.registrationNumber, tab: 'ppdb', status: x.status }) },
  { tab: 'grading', segment: 'report-cards', path: 'report-cards', map: x => ({ id: x.id, title: 'Rapor ' + (x.studentName || ''), detail: x.predicate || '', tab: 'grading', status: x.status }) },
  { tab: 'announcements', segment: 'announcements', path: 'announcements', map: x => ({ id: x.id, title: x.title, detail: x.content, tab: 'announcements', date: x.publishedAt }) },
  { tab: 'library', segment: 'library', path: 'library/books', map: x => ({ id: x.id, title: x.title, detail: x.author + ' · ' + x.category, tab: 'library' }) },
  { tab: 'canteen_wallet', segment: 'canteen', path: 'canteen/items', map: x => ({ id: x.id, title: x.name, detail: 'Rp ' + x.price + ' · stok ' + x.stock, tab: 'canteen_wallet' }) },
  { tab: 'events', segment: 'events', path: 'events', select: x => x.events || [], map: x => ({ id: x.id, title: x.title, detail: x.location || '', tab: 'events', date: x.startAt, status: x.status }) },
];

const modeDefs: Array<{ id: Mode; label: string; icon: typeof Search }> = [
  { id: 'search', label: 'Cari Data', icon: Search },
  { id: 'notifications', label: 'Pusat Informasi', icon: BarChart3 },
  { id: 'actions', label: 'Pekerjaan Tertunda', icon: CheckSquare },
  { id: 'calendar', label: 'Agenda Sekolah', icon: Calendar },
  { id: 'export', label: 'Ekspor Ringkasan', icon: Download },
  { id: 'help', label: 'Panduan', icon: BookOpen },
];

const csvCell = (v: string) => '"' + (/^[=+\-@\t\r]/.test(v) ? "'" : '') + v.replaceAll('"', '""') + '"';

const guide: Partial<Record<TabId, string>> = {
  attendance: 'Pilih sesi, tandai status setiap siswa, lalu periksa antrean sinkronisasi jika sedang offline.',
  finance: 'Saring tagihan berdasarkan status. Penerbitan tagihan hanya tersedia kepada petugas yang berwenang.',
  cbt: 'Siswa memasukkan token dari guru. Pilih nomor soal, periksa jawaban, lalu kirim. Jawaban disimpan per soal di server; batas waktu mengikuti sesi server.',
  grading: 'Pilih asesmen dan siswa untuk input nilai. Persetujuan serta publikasi rapor hanya oleh pengguna berwenang.',
  portals: 'Gunakan ringkasan yang sesuai dengan peran Anda. Orang tua dapat memilih anak terkait.',
  timetables: 'Pilih hari untuk mempersempit jadwal.',
  events: 'Pilih bulan dan buka kegiatan untuk melihat detail atau pendaftaran.',
  announcements: 'Saring pengumuman berdasarkan kategori atau cari judul pengumuman terbaru sekolah.',
};

export default function WorkspaceUtilities({
  token,
  schoolId,
  role,
  modules,
  demo,
  currentTab,
  onNavigate,
}: {
  token: string;
  schoolId: string;
  role: string;
  modules: string[];
  demo: boolean;
  currentTab: TabId;
  onNavigate: (tab: TabId, record?: string) => void;
}) {
  const [mode, setMode] = useState<Mode>('search');
  const [query, setQuery] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(false);
  const [online, setOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));

  useEffect(() => {
    const change = () => setOnline(navigator.onLine);
    window.addEventListener('online', change);
    window.addEventListener('offline', change);
    return () => {
      window.removeEventListener('online', change);
      window.removeEventListener('offline', change);
    };
  }, []);

  useEffect(() => {
    setRows([]);
    setSearched(false);
    setError('');
    if (mode === 'help' || (mode === 'search' && !query.trim())) return;
    const controller = new AbortController();
    const allowed = sources.filter(
      s =>
        canAccess(s.tab, role, modules, demo, true) &&
        (s.tab === 'events' ||
          (s.tab === 'library' && modules.includes('M17')) ||
          (s.tab === 'canteen_wallet' && modules.includes('M13')) ||
          shouldRead(s.tab, s.segment, role, modules, demo))
    );
    const selected = allowed.filter(s =>
      mode === 'notifications'
        ? s.tab === 'announcements' || s.tab === 'events'
        : mode === 'actions'
          ? ['finance', 'ppdb', 'grading', 'lms'].includes(s.tab)
          : mode === 'calendar'
            ? ['timetables', 'lms', 'events'].includes(s.tab)
            : mode === 'export'
              ? s.tab === currentTab
              : true
    );
    const timer = window.setTimeout(async () => {
      setBusy(true);
      const failures: string[] = [];
      try {
        const result = await Promise.all(
          selected.map(async s => {
            try {
              const res = await fetch('/api/v1/schools/' + encodeURIComponent(schoolId) + '/' + s.path, {
                headers: { Authorization: 'Bearer ' + token },
                signal: controller.signal,
              });
              if (!res.ok) throw Error(String(res.status));
              const j = await res.json();
              return (s.select ? s.select(j.data) : Array.isArray(j.data) ? j.data : []).map(s.map);
            } catch {
              if (!controller.signal.aborted) failures.push(s.tab);
              return [];
            }
          })
        );
        if (!controller.signal.aborted) {
          setRows(
            result
              .flat()
              .filter(r => mode !== 'search' || [r.title, r.detail, r.status].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
              .filter(
                r =>
                  mode !== 'actions' ||
                  (r.tab === 'finance' && r.status !== 'PAID') ||
                  (r.tab === 'ppdb' && !['ENROLLED', 'REJECTED'].includes(r.status || '')) ||
                  (r.tab === 'grading' && ['DRAFT', 'APPROVED'].includes(r.status || '')) ||
                  (r.tab === 'lms' && r.date && Date.parse(r.date) >= Date.now())
              )
              .slice(0, 200)
          );
          setError(failures.length ? 'Sebagian sumber tidak tersedia.' : '');
          setSearched(true);
        }
      } finally {
        if (!controller.signal.aborted) setBusy(false);
      }
    }, mode === 'search' ? 350 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
      setBusy(false);
    };
  }, [mode, query, token, schoolId, role, currentTab, modules.join(','), demo]);

  const visible = rows.filter(
    r => !query.trim() || mode !== 'search' || [r.title, r.detail, r.status].join(' ').toLowerCase().includes(query.trim().toLowerCase())
  );

  const download = () => {
    const csv = [
      ['Judul', 'Keterangan', 'Status', 'Tanggal'],
      ...visible.map(r => [r.title, r.detail, r.status || '', r.date || '']),
    ]
      .map(r => r.map(csvCell).join(','))
      .join('\r\n');
    const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'edumora-ringkasan.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section className="space-y-3 rounded-3xl bg-gradient-to-br from-[#6360EE] via-[#7E7AF8] to-[#B0A8FC] p-4 text-white shadow-[0_10px_28px_-12px_rgba(91,96,236,0.42)]">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-sans text-[15px] font-extrabold tracking-tight text-white">
            Produktivitas Workspace
          </h2>
          <p className="text-[11px] text-white/85">
            Akses cepat pencarian data, ekspor ringkasan, dan informasi penting sekolah.
          </p>
        </div>
        <span
          role="status"
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
            online ? 'bg-emerald-400/25 text-white border border-white/30' : 'bg-amber-400/35 text-amber-50 border border-amber-200/40'
          }`}
        >
          {online ? 'Online' : 'Offline'}
        </span>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
        {modeDefs.map(m => {
          const Icon = m.icon;
          const active = mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                setMode(m.id);
                setQuery('');
              }}
              className={`min-h-[58px] rounded-2xl px-1.5 py-2 flex flex-col items-center justify-center gap-1 text-center transition-all cursor-pointer ${
                active
                  ? 'bg-white text-[#4F46E5] shadow-sm'
                  : 'bg-white/18 hover:bg-white/25 text-white border border-white/15'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="text-[10px] font-bold leading-tight">{m.label}</span>
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl bg-white/95 dark:bg-[#141c28] text-slate-900 dark:text-slate-100 p-3 space-y-2.5">
        {mode === 'search' && (
          <label className="relative block">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              aria-label="Cari data sekolah"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Cari nama siswa, tagihan, dokumen, materi…"
              className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 pl-8 pr-3 py-2 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-indigo-400"
            />
          </label>
        )}

        {mode === 'help' ? (
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {guide[currentTab] || 'Pilih kategori pada halaman menu untuk membuka fitur yang sesuai dengan peran dan paket sekolah Anda.'}
          </p>
        ) : (
          <>
            {busy && (
              <p role="status" className="text-xs text-slate-500">
                Memuat data…
              </p>
            )}
            {error && (
              <p role="alert" className="text-xs font-medium text-amber-700 dark:text-amber-300">
                {error}
              </p>
            )}
            {!busy && searched && visible.length === 0 && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tidak ada data yang cocok atau tersedia untuk halaman atau peran ini.
              </p>
            )}
            {mode === 'export' && visible.length > 0 && (
              <button
                type="button"
                onClick={download}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#5B52EA] hover:bg-[#4B42D8] text-white px-3.5 py-2 text-xs font-bold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh CSV ringkasan ({visible.length})</span>
              </button>
            )}
            {visible.length > 0 && (
              <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {visible.slice(0, 30).map(r => (
                  <button
                    key={r.tab + ':' + r.id}
                    type="button"
                    className="block w-full text-left py-2 hover:bg-indigo-50/50 dark:hover:bg-slate-800/50 px-1.5 rounded-lg transition-colors cursor-pointer"
                    onClick={() => onNavigate(r.tab, r.id)}
                  >
                    <span className="text-xs font-bold text-slate-900 dark:text-white block truncate">{r.title}</span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                      {[r.detail, r.date, r.status].filter(Boolean).join(' · ')}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
