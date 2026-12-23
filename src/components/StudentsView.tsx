import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Clock,
  CloudCog,
  Download,
  Eye,
  FileDown,
  FileSpreadsheet,
  Filter,
  GraduationCap,
  IdCard,
  MoreVertical,
  PauseCircle,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { downloadCsv, downloadExcelXml } from './AcademicWorkspace.tsx';
import { AlumniDirectorySection } from './DomainModulesPanel.tsx';

export interface StudentRecord {
  id: string;
  nis: string;
  nisn?: string;
  fullName: string;
  gender: 'L' | 'P' | string;
  classroomId: string;
  classroomName?: string;
  status: 'ACTIVE' | 'GRADUATED' | 'TRANSFERRED' | 'INACTIVE' | string;
  createdAt?: string;
}

export interface ClassroomOption {
  id: string;
  name: string;
  gradeLevel?: string | number;
}

interface IntegrationConnector {
  id: string;
  provider: string;
  status: string;
  lastSyncAt?: string;
}

interface StudentsViewProps {
  token: string;
  schoolId: string;
  schoolName?: string;
  role: string;
  roleLabel?: string;
  students: StudentRecord[];
  classrooms: ClassroomOption[];
  canManage: boolean;
  canOpenAi: boolean;
  canAccessIntegrations?: boolean;
  onAddStudent: () => void;
  onEditStudent: (student: StudentRecord) => void;
  onSelectStudent: (student: StudentRecord) => void;
  onOpenAi: (context: string) => void;
  onRefresh: () => void | Promise<void>;
  notify: (message: string, type?: 'success' | 'error') => void;
}

type SubTab = 'list' | 'profile' | 'mutation' | 'reports';
type StatusFilter = 'ALL' | 'ACTIVE' | 'TRANSFERRED' | 'GRADUATED' | 'INACTIVE';

const STATUS_META: Record<
  string,
  {
    label: string;
    badgeClass: string;
    dotClass: string;
  }
> = {
  ACTIVE: {
    label: 'Aktif',
    badgeClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70',
    dotClass: 'bg-emerald-500',
  },
  TRANSFERRED: {
    label: 'Pindah',
    badgeClass:
      'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800/70',
    dotClass: 'bg-violet-500',
  },
  GRADUATED: {
    label: 'Lulus',
    badgeClass:
      'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/70',
    dotClass: 'bg-sky-500',
  },
  INACTIVE: {
    label: 'Tidak Aktif',
    badgeClass:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/70',
    dotClass: 'bg-rose-500',
  },
};

export function statusMeta(status: string) {
  return (
    STATUS_META[status] || {
      label: status || 'Aktif',
      badgeClass:
        'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
      dotClass: 'bg-slate-400',
    }
  );
}

/** Custom SVG artwork matching Edumora's 3D-styled open student registry book */
function BukuIndukHeroArt() {
  return (
    <svg
      viewBox="0 0 180 118"
      fill="none"
      aria-hidden="true"
      className="w-32 h-24 sm:w-44 sm:h-28 shrink-0 drop-shadow-[0_12px_20px_rgba(30,10,80,0.3)] select-none"
    >
      <defs>
        <linearGradient id="biBookCover" x1="18" y1="26" x2="156" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#818CF8" />
          <stop offset="55%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#4338CA" />
        </linearGradient>
        <linearGradient id="biPageLeft" x1="36" y1="16" x2="96" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#EEF2FF" />
        </linearGradient>
        <linearGradient id="biPageRight" x1="94" y1="14" x2="150" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8FAFF" />
          <stop offset="100%" stopColor="#E0E7FF" />
        </linearGradient>
        <linearGradient id="biLeaf" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#86EFAC" />
          <stop offset="100%" stopColor="#16A34A" />
        </linearGradient>
        <linearGradient id="biAmber" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      {/* Soft botanical leaves */}
      <path d="M38 82 C20 72 18 52 34 40 C42 54 46 68 38 82 Z" fill="url(#biLeaf)" opacity="0.95" />
      <path d="M46 84 C34 72 34 58 46 50 C52 60 54 74 46 84 Z" fill="#4ADE80" opacity="0.9" />
      <path d="M142 84 C160 72 164 46 150 30 C140 46 136 66 142 84 Z" fill="url(#biLeaf)" opacity="0.95" />
      <path d="M135 86 C150 78 156 62 148 52 C138 62 134 74 135 86 Z" fill="#4ADE80" opacity="0.88" />

      {/* Stacked notebook accents on left */}
      <rect x="14" y="80" width="46" height="10" rx="5" fill="url(#biAmber)" />
      <rect x="10" y="92" width="54" height="10" rx="5" fill="#C4B5FD" />

      {/* Open book hard cover */}
      <path
        d="M34 32 C34 26 39 22 45 23 L90 29 L135 23 C141 22 146 26 146 32 L140 94 C140 99 135 103 130 103 L90 99 L50 103 C45 103 40 99 40 94 L34 32 Z"
        fill="url(#biBookCover)"
      />

      {/* Left open page */}
      <path
        d="M42 22 C42 18 46 15 51 16 L88 22 L88 92 L50 95 C45 95 41 91 41 86 L42 22 Z"
        fill="url(#biPageLeft)"
      />
      {/* Right open page */}
      <path
        d="M92 22 L129 16 C134 15 138 18 138 22 L139 86 C139 91 135 95 130 95 L92 92 L92 22 Z"
        fill="url(#biPageRight)"
      />
      {/* Spine groove */}
      <rect x="88" y="22" width="4" height="71" rx="2" fill="#A5B4FC" opacity="0.8" />

      {/* Student profile avatar on left page */}
      <circle cx="65" cy="46" r="16" fill="#DDD6FE" />
      <circle cx="65" cy="42" r="5.5" fill="#FFFFFF" />
      <path d="M54 57 C55.5 50 74.5 50 76 57" fill="#FFFFFF" />
      <rect x="52" y="69" width="26" height="4.5" rx="2.25" fill="#C7D2FE" />
      <rect x="56" y="77" width="18" height="4" rx="2" fill="#E0E7FF" />

      {/* Biodata lines on right page */}
      <rect x="100" y="30" width="28" height="4.5" rx="2.25" fill="#A5B4FC" />
      <rect x="100" y="40" width="24" height="4" rx="2" fill="#C7D2FE" />
      <rect x="100" y="49" width="29" height="4" rx="2" fill="#C7D2FE" />
      <rect x="100" y="58" width="21" height="4" rx="2" fill="#C7D2FE" />
      <rect x="100" y="67" width="27" height="4" rx="2" fill="#C7D2FE" />
      <rect x="100" y="76" width="18" height="4" rx="2" fill="#DDD6FE" />
    </svg>
  );
}

/** Friendly gender-differentiated illustrated student avatar */
export function StudentAvatarArt({ gender, size = 'md' }: { gender?: string; size?: 'sm' | 'md' | 'lg' }) {
  const isGirl = String(gender || '').toUpperCase() === 'P';
  const dim = size === 'lg' ? 'w-14 h-14' : size === 'sm' ? 'w-9 h-9' : 'w-11 h-11';
  return (
    <div
      className={`${dim} rounded-full shrink-0 overflow-hidden border border-violet-200/80 dark:border-violet-800/70 bg-gradient-to-br ${
        isGirl
          ? 'from-fuchsia-50 via-violet-50 to-purple-100 dark:from-fuchsia-950/60 dark:to-violet-950/60'
          : 'from-indigo-50 via-violet-50 to-sky-100 dark:from-indigo-950/60 dark:to-slate-900'
      } flex items-center justify-center`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 48 48" className="w-full h-full">
        {/* Shoulders / school uniform */}
        <path
          d="M10 47 C11 37 17 34 24 34 C31 34 37 37 38 47 Z"
          fill={isGirl ? '#FFFFFF' : '#FFFFFF'}
        />
        <path d="M21 34 L24 41 L27 34 Z" fill={isGirl ? '#A855F7' : '#6366F1'} />
        {/* Hair back for girl */}
        {isGirl && <path d="M12 24 C11 14 16 9 24 9 C32 9 37 14 36 24 L35 33 L13 33 Z" fill="#581C87" />}
        {/* Head */}
        <circle cx="24" cy="22" r="9.5" fill="#FDE1C8" />
        {/* Hair front */}
        {isGirl ? (
          <>
            <path d="M14 21 C15 13 21 11 24 11 C27 11 33 13 34 21 C31 17 28 16 24 16 C20 16 17 17 14 21 Z" fill="#6B21A8" />
            <path d="M15 16 Q24 11 33 16" stroke="#C084FC" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          </>
        ) : (
          <path d="M14.5 20 C14.5 13 19 10 24.5 10.5 C30 11 33.5 14 33.5 20 C31 16.5 27.5 15.5 24 16 C20 16.5 17 17.5 14.5 20 Z" fill="#475569" />
        )}
        {/* Eyes & smile */}
        <circle cx="20.7" cy="22.5" r="1.2" fill="#1E293B" />
        <circle cx="27.3" cy="22.5" r="1.2" fill="#1E293B" />
        <path d="M21.2 26.2 Q24 28.4 26.8 26.2" stroke="#9A3412" strokeWidth="1.3" strokeLinecap="round" fill="none" />
      </svg>
    </div>
  );
}

/** Parse CSV or SpreadsheetML (.xls XML) rows cleanly on the client before server-side Zod validation */
function parseTabularText(raw: string): Record<string, string>[] {
  const text = raw.replace(/^\uFEFF/, '').trim();
  if (!text) return [];

  // SpreadsheetML XML support (.xls exported by Edumora / Excel XML)
  if (text.startsWith('<?xml') || text.includes('<Workbook')) {
    try {
      const doc = new DOMParser().parseFromString(text, 'text/xml');
      const rowNodes = Array.from(doc.getElementsByTagName('Row'));
      const matrix = rowNodes
        .map(row =>
          Array.from(row.getElementsByTagName('Data')).map(d => (d.textContent || '').trim()),
        )
        .filter(r => r.some(Boolean));
      return matrixToStudentObjects(matrix);
    } catch {
      return [];
    }
  }

  // RFC-4180-friendly CSV / TSV parser supporting quoted fields
  const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
  if (!lines.length) return [];
  const firstLine = lines[0];
  const sep = firstLine.includes('\t') ? '\t' : firstLine.includes(';') && !firstLine.includes(',') ? ';' : ',';

  const parseLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === sep && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  return matrixToStudentObjects(lines.map(parseLine));
}

function matrixToStudentObjects(matrix: string[][]): Record<string, string>[] {
  if (matrix.length < 2) return [];
  const normalizeHeader = (h: string) => h.toLowerCase().replace(/[^a-z0-9]/g, '');
  const headers = matrix[0].map(normalizeHeader);
  const pick = (row: string[], keys: string[]) => {
    const idx = headers.findIndex(h => keys.includes(h));
    return idx >= 0 ? (row[idx] || '').trim() : '';
  };

  return matrix
    .slice(1)
    .filter(r => r.some(c => c.trim().length > 0))
    .map(row => {
      const classroom = pick(row, ['classroom', 'classroomname', 'kelas', 'rombel', 'rombelkelas']);
      const classroomId = pick(row, ['classroomid']);
      return {
        nis: pick(row, ['nis', 'nomorinduk', 'nomorinduksiswa']),
        nisn: pick(row, ['nisn']),
        fullName: pick(row, ['fullname', 'nama', 'namalengkap', 'namasiswa', 'siswa']),
        gender: pick(row, ['gender', 'jeniskelamin', 'jk', 'lp', 'kelamin']) || 'L',
        ...(classroom ? { classroom } : {}),
        ...(classroomId ? { classroomId } : {}),
        status: (pick(row, ['status', 'statusakademik']) || 'ACTIVE').toUpperCase(),
      };
    });
}

export default function StudentsView({
  token,
  schoolId,
  schoolName,
  role,
  roleLabel,
  students,
  classrooms,
  canManage,
  canOpenAi,
  canAccessIntegrations = false,
  onAddStudent,
  onEditStudent,
  onSelectStudent,
  onOpenAi,
  onRefresh,
  notify,
}: StudentsViewProps) {
  const [subTab, setSubTab] = useState<SubTab>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [classFilter, setClassFilter] = useState('');
  const [genderFilter, setGenderFilter] = useState<'' | 'L' | 'P'>('');
  const [showAdvancedFilter, setShowAdvancedFilter] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Profile sub-tab selection
  const [profileStudentId, setProfileStudentId] = useState<string>('');

  // Mutation form state (admin only)
  const [mutationStudentId, setMutationStudentId] = useState<string>('');
  const [mutationClassroomId, setMutationClassroomId] = useState<string>('');
  const [mutationStatus, setMutationStatus] = useState<string>('ACTIVE');
  const [mutationBusy, setMutationBusy] = useState(false);

  // Import modal / panel state (admin only)
  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState('');
  const [importBusy, setImportBusy] = useState(false);
  const [importPreview, setImportPreview] = useState<{
    validCount: number;
    errorCount: number;
    errors: { row: number; message: string }[];
    sample: Array<{ nis: string; fullName: string; gender: string; classroomName?: string }>;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Dapodik integration state (admin-accessible real API)
  const [dapodikConnector, setDapodikConnector] = useState<IntegrationConnector | null>(null);
  const [dapodikLoading, setDapodikLoading] = useState(false);
  const [dapodikSyncing, setDapodikSyncing] = useState(false);
  const [dapodikMessage, setDapodikMessage] = useState('');

  const counts = useMemo(() => {
    const total = students.length;
    const active = students.filter(s => s.status === 'ACTIVE').length;
    const transferred = students.filter(s => s.status === 'TRANSFERRED').length;
    const graduated = students.filter(s => s.status === 'GRADUATED').length;
    const inactive = students.filter(s => s.status === 'INACTIVE').length;
    const boys = students.filter(s => s.gender === 'L').length;
    const girls = students.filter(s => s.gender === 'P').length;
    const withNisn = students.filter(s => Boolean(s.nisn && s.nisn.trim())).length;
    return {
      total,
      active,
      transferred,
      graduated,
      inactive,
      nonActive: inactive + graduated,
      boys,
      girls,
      withNisn,
    };
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter(s => {
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
      if (classFilter && s.classroomId !== classFilter) return false;
      if (genderFilter && s.gender !== genderFilter) return false;
      if (q) {
        const hay = `${s.fullName} ${s.nis} ${s.nisn || ''} ${s.classroomName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [students, statusFilter, classFilter, genderFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedStudents = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredStudents.slice(start, start + pageSize);
  }, [filteredStudents, safePage]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, statusFilter, classFilter, genderFilter]);

  useEffect(() => {
    if (!profileStudentId && students.length > 0) {
      setProfileStudentId(students[0].id);
    }
    if (!mutationStudentId && students.length > 0) {
      const first = students[0];
      setMutationStudentId(first.id);
      setMutationClassroomId(first.classroomId || classrooms[0]?.id || '');
      setMutationStatus(first.status || 'ACTIVE');
    }
  }, [students, classrooms, profileStudentId, mutationStudentId]);

  // Load real Dapodik connector when opening Reports & Export (admin only)
  useEffect(() => {
    if (subTab !== 'reports' || !canAccessIntegrations || !token || !schoolId) return;
    let active = true;
    setDapodikLoading(true);
    fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/integrations`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async r => (r.ok ? r.json() : null))
      .then(j => {
        if (!active || !j?.data) return;
        const list = Array.isArray(j.data) ? j.data : [];
        const dapodik =
          list.find((c: IntegrationConnector) => String(c.provider || '').toUpperCase().includes('DAPODIK')) || null;
        setDapodikConnector(dapodik);
      })
      .catch(() => {
        if (active) setDapodikConnector(null);
      })
      .finally(() => {
        if (active) setDapodikLoading(false);
      });
    return () => {
      active = false;
    };
  }, [subTab, canAccessIntegrations, token, schoolId]);

  const selectedProfileStudent = useMemo(
    () => students.find(s => s.id === profileStudentId) || students[0] || null,
    [students, profileStudentId],
  );

  const classBreakdown = useMemo(() => {
    const map = new Map<string, { id: string; name: string; total: number; active: number; boys: number; girls: number }>();
    for (const c of classrooms) {
      map.set(c.id, { id: c.id, name: c.name, total: 0, active: 0, boys: 0, girls: 0 });
    }
    for (const s of students) {
      const key = s.classroomId || 'unassigned';
      const entry = map.get(key) || {
        id: key,
        name: s.classroomName || 'Belum ada kelas',
        total: 0,
        active: 0,
        boys: 0,
        girls: 0,
      };
      entry.total += 1;
      if (s.status === 'ACTIVE') entry.active += 1;
      if (s.gender === 'L') entry.boys += 1;
      else if (s.gender === 'P') entry.girls += 1;
      map.set(key, entry);
    }
    return Array.from(map.values()).filter(c => c.total > 0 || classrooms.some(cls => cls.id === c.id));
  }, [students, classrooms]);

  const handleExport = (format: 'csv' | 'xls') => {
    if (!filteredStudents.length) {
      notify('Tidak ada data siswa yang sesuai filter untuk diekspor.', 'error');
      return;
    }
    const header = ['NIS', 'NISN', 'Nama Lengkap', 'Jenis Kelamin', 'Rombel Kelas', 'Status'];
    const rows = filteredStudents.map(s => [
      s.nis,
      s.nisn || '',
      s.fullName,
      s.gender === 'L' ? 'Laki-laki' : 'Perempuan',
      s.classroomName || '-',
      statusMeta(s.status).label,
    ]);
    const filename = `buku-induk-siswa-${new Date().toISOString().slice(0, 10)}`;
    if (format === 'xls') {
      downloadExcelXml(filename, [header, ...rows]);
      notify(`Berhasil mengekspor ${filteredStudents.length} data siswa ke format Excel (.xls).`);
    } else {
      downloadCsv(filename, [header, ...rows]);
      notify(`Berhasil mengekspor ${filteredStudents.length} data siswa ke format CSV.`);
    }
  };

  const handleServerAuditedExport = async () => {
    if (!token || !schoolId) return;
    try {
      const res = await fetch(
        `/api/v1/schools/${encodeURIComponent(schoolId)}/data-tools/export/students`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(j.error?.message || 'Ekspor server ditolak sesuai hak akses.', 'error');
        return;
      }
      const { fields, rows } = j.data as { fields: string[]; rows: string[][] };
      downloadCsv(`arsip-buku-induk-server-${new Date().toISOString().slice(0, 10)}`, [fields, ...rows]);
      notify(`Ekspor arsip resmi (${rows.length} siswa) dicatat dalam audit log.`);
    } catch {
      notify('Gagal menghubungi server untuk ekspor arsip.', 'error');
    }
  };

  const handleDownloadTemplate = (format: 'csv' | 'xls') => {
    const sampleClass = classrooms[0]?.name || 'Kelas 5-A';
    const rows = [
      ['nis', 'nisn', 'fullName', 'gender', 'classroom', 'status'],
      ['202605901', '0012349901', 'Alya Rahmawati', 'P', sampleClass, 'ACTIVE'],
      ['202605902', '0012349902', 'Raka Pratama Putra', 'L', sampleClass, 'ACTIVE'],
    ];
    if (format === 'xls') downloadExcelXml('template-impor-siswa-edumora', rows);
    else downloadCsv('template-impor-siswa-edumora', rows);
    notify(`Template impor siswa (.${format}) berhasil diunduh.`);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      notify('Ukuran file maksimal 2 MB.', 'error');
      return;
    }
    const content = await file.text();
    setImportText(content);
    setImportPreview(null);
    e.target.value = '';
  };

  const runImport = async (confirm: boolean) => {
    const parsedRows = parseTabularText(importText);
    if (!parsedRows.length) {
      notify('Tidak ditemukan baris valid. Pastikan baris pertama berisi header: nis, nisn, fullName, gender, classroom.', 'error');
      return;
    }
    setImportBusy(true);
    try {
      const res = await fetch(
        `/api/v1/schools/${encodeURIComponent(schoolId)}/data-tools/import/students`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ rows: parsedRows, confirm }),
        },
      );
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(j.error?.message || 'Validasi impor gagal.', 'error');
        return;
      }
      if (!confirm) {
        setImportPreview(j.data);
        if (j.data.errorCount === 0) {
          notify(`Pratinjau lolos: ${j.data.validCount} data siswa siap disimpan.`);
        } else {
          notify(`Ditemukan ${j.data.errorCount} baris perlu diperbaiki sebelum disimpan.`, 'error');
        }
      } else {
        notify(`Berhasil mengimpor ${j.data.importedCount} siswa baru ke Buku Induk.`);
        setImportText('');
        setImportPreview(null);
        setShowImportModal(false);
        await onRefresh();
      }
    } catch {
      notify('Koneksi ke server gagal saat memproses impor.', 'error');
    } finally {
      setImportBusy(false);
    }
  };

  const handleSaveMutation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mutationStudentId) return;
    setMutationBusy(true);
    try {
      const res = await fetch(
        `/api/v1/schools/${encodeURIComponent(schoolId)}/students/${encodeURIComponent(mutationStudentId)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            classroomId: mutationClassroomId || undefined,
            status: mutationStatus,
          }),
        },
      );
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(j.error?.message || 'Gagal memperbarui status mutasi siswa.', 'error');
        return;
      }
      notify('Perubahan mutasi / kelas siswa berhasil disimpan dan dicatat di audit log.');
      await onRefresh();
    } catch {
      notify('Gagal menghubungi server.', 'error');
    } finally {
      setMutationBusy(false);
    }
  };

  const handleSyncDapodik = async () => {
    if (!dapodikConnector || !token || !schoolId) return;
    setDapodikSyncing(true);
    setDapodikMessage('');
    try {
      const res = await fetch(
        `/api/v1/schools/${encodeURIComponent(schoolId)}/integrations/${encodeURIComponent(dapodikConnector.id)}/sync`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = j.error?.message || 'Sinkronisasi Dapodik gagal.';
        setDapodikMessage(msg);
        notify(msg, 'error');
        return;
      }
      if (j.data?.connector) setDapodikConnector(j.data.connector);
      const msg = j.data?.message || 'Sinkronisasi Dapodik selesai.';
      setDapodikMessage(msg);
      notify(msg);
    } catch {
      notify('Koneksi ke server Dapodik gagal.', 'error');
    } finally {
      setDapodikSyncing(false);
    }
  };

  const openContextualAi = (prompt?: string) => {
    const baseSummary = `Konteks Buku Induk Siswa (${schoolName || 'Sekolah Aktif'}, peran: ${roleLabel || role}): Total ${counts.total} siswa (Aktif: ${counts.active}, Pindah: ${counts.transferred}, Lulus: ${counts.graduated}, Tidak Aktif: ${counts.inactive}; Laki-laki: ${counts.boys}, Perempuan: ${counts.girls}; Kelengkapan NISN: ${counts.withNisn}/${counts.total}).`;
    onOpenAi(prompt ? `${baseSummary} Permintaan: ${prompt}` : `${baseSummary} Berikan analisis ringkas sebaran rombel, kelengkapan data NISN, dan rekomendasi tata kelola kesiswaan.`);
  };

  const startIdx = filteredStudents.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(safePage * pageSize, filteredStudents.length);

  const navTiles: Array<{ id: SubTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'list', label: 'Daftar Siswa', icon: Users },
    { id: 'profile', label: 'Profil & Biodata', icon: IdCard },
    { id: 'mutation', label: 'Mutasi Siswa', icon: ArrowLeftRight },
    { id: 'reports', label: 'Laporan & Ekspor', icon: FileDown },
  ];

  const statusChips: Array<{ id: StatusFilter; label: string; count: number; dot?: string }> = [
    { id: 'ALL', label: 'Semua', count: counts.total },
    { id: 'ACTIVE', label: 'Aktif', count: counts.active, dot: 'bg-emerald-500' },
    { id: 'TRANSFERRED', label: 'Pindah', count: counts.transferred, dot: 'bg-violet-500' },
    { id: 'GRADUATED', label: 'Lulus', count: counts.graduated, dot: 'bg-sky-500' },
    { id: 'INACTIVE', label: 'Tidak Aktif', count: counts.inactive, dot: 'bg-rose-500' },
  ];

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const maxButtons = 5;
    let start = Math.max(1, safePage - 2);
    const end = Math.min(totalPages, start + maxButtons - 1);
    start = Math.max(1, end - maxButtons + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  }, [safePage, totalPages]);

  return (
    <div className="space-y-3.5 sm:space-y-4 max-w-full overflow-x-hidden pb-6 print:pb-0">
      {/* 1. PURPLE HERO BANNER */}
      <section className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#4C1D95] via-[#6D28D9] to-[#7C3AED] px-4 py-4 sm:px-6 sm:py-5 text-white shadow-[0_14px_32px_-12px_rgba(91,33,182,0.5)] print:bg-white print:text-slate-900 print:border print:border-slate-300 print:shadow-none">
        <div className="pointer-events-none absolute -top-12 -right-8 w-44 h-44 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 w-48 h-48 rounded-full bg-fuchsia-400/20 blur-3xl" />

        <div className="relative flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white/15 border border-white/20 backdrop-blur-xs flex items-center justify-center shrink-0 print:hidden">
                <Users className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
              </div>
              <div className="min-w-0">
                <h1 className="font-sans text-xl sm:text-2xl font-extrabold tracking-tight leading-tight text-white print:text-slate-900">
                  Buku Induk Siswa
                </h1>
                <p className="mt-1 text-xs sm:text-sm text-violet-100/95 leading-snug max-w-md print:text-slate-600">
                  Data lengkap, riwayat pendidikan, dan status peserta didik dalam satu tempat.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-0.5 print:hidden">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 border border-white/20 text-[11px] font-semibold text-white/95">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span className="truncate max-w-[200px]">
                  {canManage ? 'Akses Pengelolaan Sekolah' : `Akses Terbatas (${roleLabel || role})`}
                </span>
              </span>
              {canOpenAi && (
                <button
                  type="button"
                  onClick={() => openContextualAi()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white text-violet-800 hover:bg-violet-50 text-[11px] font-bold shadow-xs transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                  <span>Edumora AI</span>
                </button>
              )}
            </div>
          </div>

          <div className="hidden xs:block sm:block print:hidden">
            <BukuIndukHeroArt />
          </div>
        </div>
      </section>

      {/* 2. 4-TILE SUB-NAVIGATION */}
      <nav
        aria-label="Navigasi Buku Induk Siswa"
        className="grid grid-cols-4 gap-2 print:hidden"
      >
        {navTiles.map(tile => {
          const Icon = tile.icon;
          const active = subTab === tile.id;
          return (
            <button
              key={tile.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => setSubTab(tile.id)}
              className={`min-w-0 flex flex-col items-center justify-center gap-1.5 rounded-2xl px-1.5 py-2.5 sm:py-3 text-center transition-all cursor-pointer border ${
                active
                  ? 'bg-gradient-to-br from-[#5B21B6] to-[#7C3AED] text-white border-violet-600 shadow-[0_8px_20px_-8px_rgba(109,40,217,0.65)]'
                  : 'bg-white dark:bg-[#141c28] text-slate-700 dark:text-slate-200 border-violet-100/80 dark:border-slate-800 hover:border-violet-300 dark:hover:border-violet-700'
              }`}
            >
              <Icon className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 ${active ? 'text-white' : 'text-violet-600 dark:text-violet-400'}`} />
              <span className="text-[11px] sm:text-xs font-bold leading-tight line-clamp-2 break-words">
                {tile.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* 3. REAL-DATA SUMMARY STRIP */}
      <section
        aria-label="Ringkasan data siswa"
        className="rounded-2xl bg-white dark:bg-[#141c28] border border-violet-100/90 dark:border-slate-800 px-3.5 py-3 shadow-xs"
      >
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-3 items-center">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-extrabold leading-none text-slate-900 dark:text-slate-100 tabular-nums">
                {counts.total}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">Total Siswa</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 min-w-0 sm:border-l sm:border-slate-100 dark:sm:border-slate-800 sm:pl-3">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-extrabold leading-none text-slate-900 dark:text-slate-100 tabular-nums">
                {counts.active}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">Aktif</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 min-w-0 sm:border-l sm:border-slate-100 dark:sm:border-slate-800 sm:pl-3">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-extrabold leading-none text-slate-900 dark:text-slate-100 tabular-nums">
                {counts.transferred}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">Pindah</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 min-w-0 sm:border-l sm:border-slate-100 dark:sm:border-slate-800 sm:pl-3">
            <div className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0">
              {counts.graduated > 0 && counts.inactive === 0 ? (
                <GraduationCap className="w-4 h-4" />
              ) : (
                <PauseCircle className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-lg font-extrabold leading-none text-slate-900 dark:text-slate-100 tabular-nums">
                {counts.nonActive}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {counts.graduated > 0 ? 'Lulus / Nonaktif' : 'Tidak Aktif'}
              </p>
            </div>
          </div>

          <div className="col-span-2 sm:col-span-1 flex sm:justify-end print:hidden">
            <button
              type="button"
              onClick={() => setSubTab(subTab === 'reports' ? 'profile' : 'reports')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-violet-50 hover:bg-violet-100 dark:bg-violet-950/60 dark:hover:bg-violet-900/60 text-violet-700 dark:text-violet-300 text-xs font-bold transition-colors cursor-pointer"
            >
              <span>Lihat Detail</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* ==================== SUB-VIEW 1: DAFTAR SISWA ==================== */}
      {subTab === 'list' && (
        <div className="space-y-3">
          {/* Search + Filter Bar */}
          <div className="space-y-2.5 print:hidden">
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  aria-label="Cari nama, NIS, atau NISN"
                  placeholder="Cari nama, NIS, atau NISN..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white dark:bg-[#141c28] border border-violet-100 dark:border-slate-800 rounded-2xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/30 shadow-2xs"
                />
              </div>
              <button
                type="button"
                aria-label="Filter lanjutan"
                aria-expanded={showAdvancedFilter}
                onClick={() => setShowAdvancedFilter(v => !v)}
                className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                  showAdvancedFilter || genderFilter || classFilter
                    ? 'bg-violet-600 text-white border-violet-600 shadow-xs'
                    : 'bg-white dark:bg-[#141c28] text-slate-600 dark:text-slate-300 border-violet-100 dark:border-slate-800 hover:border-violet-300'
                }`}
              >
                <Filter className="w-4 h-4" />
              </button>
            </div>

            {/* Status filter chips + Classroom dropdown */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                {statusChips.map(chip => {
                  const selected = statusFilter === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setStatusFilter(chip.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                        selected
                          ? 'bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white border-violet-600 shadow-xs'
                          : 'bg-white dark:bg-[#141c28] text-slate-700 dark:text-slate-200 border-violet-100 dark:border-slate-800 hover:border-violet-300'
                      }`}
                    >
                      {chip.dot && !selected && <span className={`w-2 h-2 rounded-full ${chip.dot}`} />}
                      <span>
                        {chip.label} ({chip.count})
                      </span>
                    </button>
                  );
                })}
              </div>

              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                <span className="sr-only">Filter Kelas</span>
                <select
                  aria-label="Filter kelas"
                  value={classFilter}
                  onChange={e => setClassFilter(e.target.value)}
                  className="bg-white dark:bg-[#141c28] border border-violet-100 dark:border-slate-800 rounded-full px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500/30 max-w-[170px]"
                >
                  <option value="">Kelas: Semua</option>
                  {classrooms.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {showAdvancedFilter && (
              <div className="rounded-2xl bg-violet-50/70 dark:bg-slate-900/70 border border-violet-100 dark:border-slate-800 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-700 dark:text-slate-200">Jenis Kelamin:</span>
                  {(
                    [
                      ['', 'Semua'],
                      ['L', `Laki-laki (${counts.boys})`],
                      ['P', `Perempuan (${counts.girls})`],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val || 'all'}
                      type="button"
                      onClick={() => setGenderFilter(val)}
                      className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer border ${
                        genderFilter === val
                          ? 'bg-violet-700 text-white border-violet-700'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                {(searchQuery || statusFilter !== 'ALL' || classFilter || genderFilter) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setStatusFilter('ALL');
                      setClassFilter('');
                      setGenderFilter('');
                    }}
                    className="text-violet-700 dark:text-violet-300 font-bold hover:underline cursor-pointer"
                  >
                    Reset Filter
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Student List Cards */}
          {paginatedStudents.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-violet-100 dark:border-slate-800 p-8 text-center space-y-2">
              <Users className="w-8 h-8 text-violet-400 mx-auto" />
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Belum ada data siswa sesuai filter
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ubah kata kunci pencarian, kelas, atau filter status untuk melihat daftar peserta didik.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {paginatedStudents.map(student => {
                const st = statusMeta(student.status);
                return (
                  <article
                    key={student.id}
                    data-record-id={student.id}
                    className="rounded-2xl bg-white dark:bg-[#141c28] border border-violet-100/90 dark:border-slate-800 px-3.5 py-3 shadow-2xs hover:border-violet-300 dark:hover:border-violet-700 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <StudentAvatarArt gender={student.gender} />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <button
                            type="button"
                            onClick={() => onSelectStudent(student)}
                            className="text-left font-bold text-sm sm:text-[15px] text-slate-900 dark:text-slate-100 hover:text-violet-700 dark:hover:text-violet-300 truncate block max-w-full cursor-pointer"
                          >
                            {student.fullName}
                          </button>
                        </div>

                        <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate mt-0.5">
                          NIS {student.nis}
                          {student.nisn ? ` · NISN ${student.nisn}` : ''}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 mt-1">
                          <span className="font-medium truncate max-w-[160px] sm:max-w-none">
                            {student.classroomName || 'Belum ada kelas'}
                          </span>
                          <span className="text-slate-400 dark:text-slate-500">·</span>
                          <span>{student.gender === 'L' ? '♂ Laki-laki' : '♀ Perempuan'}</span>
                        </div>
                      </div>

                      {/* Right actions: status + 3-dot menu on mobile (< sm); quick actions + 3-dot on sm+ */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${st.badgeClass}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dotClass}`} />
                          <span>{st.label}</span>
                        </span>

                        {/* Tablet & Desktop quick action icons */}
                        <div className="hidden sm:flex items-center gap-1 print:hidden">
                          <button
                            type="button"
                            aria-label={`Lihat detail ${student.fullName}`}
                            title="Lihat detail & riwayat"
                            onClick={() => onSelectStudent(student)}
                            className="w-8 h-8 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-violet-50 hover:text-violet-700 dark:hover:bg-violet-950/50 flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {canManage && (
                            <button
                              type="button"
                              aria-label={`Edit biodata ${student.fullName}`}
                              title="Edit biodata"
                              onClick={() => onEditStudent(student)}
                              className="w-8 h-8 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-violet-50 hover:text-violet-700 dark:hover:bg-violet-950/50 flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {/* Single 3-dot action trigger on mobile (and overflow menu on desktop) -> opens Detail & Actions Bottom Sheet */}
                        <button
                          type="button"
                          aria-label={`Tindakan untuk ${student.fullName}`}
                          title="Detail & tindakan siswa"
                          onClick={() => onSelectStudent(student)}
                          className="w-9 h-9 sm:w-8 sm:h-8 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-violet-50 hover:text-violet-700 dark:hover:bg-violet-950/50 flex items-center justify-center transition-colors cursor-pointer print:hidden"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-600 dark:text-slate-400 print:hidden">
            <span className="tabular-nums font-medium">
              {startIdx}–{endIdx} dari {filteredStudents.length} siswa
            </span>

            {totalPages > 1 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Halaman pertama"
                  disabled={safePage === 1}
                  onClick={() => setPage(1)}
                  className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#141c28] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                >
                  <ChevronsLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Halaman sebelumnya"
                  disabled={safePage === 1}
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#141c28] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                {pageNumbers.map(num => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setPage(num)}
                    className={`w-8 h-8 rounded-lg text-xs font-bold tabular-nums cursor-pointer border ${
                      num === safePage
                        ? 'bg-violet-700 text-white border-violet-700 shadow-xs'
                        : 'bg-white dark:bg-[#141c28] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {num}
                  </button>
                ))}
                <button
                  type="button"
                  aria-label="Halaman berikutnya"
                  disabled={safePage === totalPages}
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#141c28] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Halaman terakhir"
                  disabled={safePage === totalPages}
                  onClick={() => setPage(totalPages)}
                  className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#141c28] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                >
                  <ChevronsRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Role-Gated Bottom Action Strip */}
          <section
            aria-label="Tindakan Buku Induk"
            className={`grid gap-2 pt-1 print:hidden ${canManage ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-3'}`}
          >
            {canManage && (
              <button
                type="button"
                onClick={onAddStudent}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] hover:from-[#4C1D95] hover:to-[#6D28D9] text-white text-xs font-bold shadow-[0_8px_18px_-8px_rgba(109,40,217,0.7)] transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span className="truncate">Tambah Siswa</span>
              </button>
            )}

            {canManage && (
              <button
                type="button"
                onClick={() => {
                  setImportPreview(null);
                  setShowImportModal(true);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl bg-white dark:bg-[#141c28] border border-violet-200 dark:border-slate-700 hover:bg-violet-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-bold transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
                <span className="truncate">Impor Excel</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleExport('xls')}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl bg-white dark:bg-[#141c28] border border-violet-200 dark:border-slate-700 hover:bg-violet-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-bold transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
              <span className="truncate">Ekspor Data</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl bg-white dark:bg-[#141c28] border border-violet-200 dark:border-slate-700 hover:bg-violet-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-bold transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
              <span className="truncate">Cetak Buku Induk</span>
            </button>

            {!canManage && canOpenAi && (
              <button
                type="button"
                onClick={() => openContextualAi('Bantu rangkum komposisi peserta didik kelas yang saya ampu.')}
                className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl bg-violet-50 dark:bg-violet-950/50 border border-violet-200 dark:border-violet-800 text-violet-800 dark:text-violet-200 text-xs font-bold transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span className="truncate">Analisis Edumora AI</span>
              </button>
            )}
          </section>
        </div>
      )}

      {/* ==================== SUB-VIEW 2: PROFIL & BIODATA ==================== */}
      {subTab === 'profile' && (
        <div className="space-y-3.5">
          <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-violet-100 dark:border-slate-800 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Inspeksi Profil & Biodata Siswa
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Pilih peserta didik untuk memeriksa kelengkapan biodata, NISN, dan riwayat akademik.
                </p>
              </div>
              <select
                aria-label="Pilih siswa untuk profil"
                value={selectedProfileStudent?.id || ''}
                onChange={e => setProfileStudentId(e.target.value)}
                className="w-full sm:w-64 rounded-xl border border-violet-200 dark:border-slate-700 bg-violet-50/40 dark:bg-slate-800 px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100"
              >
                {students.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.nis})
                  </option>
                ))}
              </select>
            </div>

            {selectedProfileStudent ? (
              <div className="rounded-2xl bg-violet-50/50 dark:bg-slate-900/70 border border-violet-100 dark:border-slate-800 p-4 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <StudentAvatarArt gender={selectedProfileStudent.gender} size="lg" />
                    <div className="min-w-0">
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 truncate">
                        {selectedProfileStudent.fullName}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                        NIS {selectedProfileStudent.nis} · {selectedProfileStudent.classroomName || 'Belum ada kelas'}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold border shrink-0 ${
                      statusMeta(selectedProfileStudent.status).badgeClass
                    }`}
                  >
                    {statusMeta(selectedProfileStudent.status).label}
                  </span>
                </div>

                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="rounded-xl bg-white dark:bg-[#141c28] p-2.5 border border-violet-100/70 dark:border-slate-800">
                    <dt className="text-slate-500 dark:text-slate-400">NIS</dt>
                    <dd className="font-mono font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                      {selectedProfileStudent.nis}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-white dark:bg-[#141c28] p-2.5 border border-violet-100/70 dark:border-slate-800">
                    <dt className="text-slate-500 dark:text-slate-400">NISN</dt>
                    <dd className="font-mono font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                      {selectedProfileStudent.nisn || 'Belum diisi'}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-white dark:bg-[#141c28] p-2.5 border border-violet-100/70 dark:border-slate-800">
                    <dt className="text-slate-500 dark:text-slate-400">Jenis Kelamin</dt>
                    <dd className="font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                      {selectedProfileStudent.gender === 'L' ? 'Laki-laki' : 'Perempuan'}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-white dark:bg-[#141c28] p-2.5 border border-violet-100/70 dark:border-slate-800">
                    <dt className="text-slate-500 dark:text-slate-400">Rombel</dt>
                    <dd className="font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                      {selectedProfileStudent.classroomName || 'Belum ada kelas'}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectStudent(selectedProfileStudent)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-xs font-bold cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Buka Riwayat Lengkap</span>
                  </button>
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => onEditStudent(selectedProfileStudent)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-violet-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5 text-violet-600" />
                      <span>Edit Biodata</span>
                    </button>
                  )}
                  {canOpenAi && (
                    <button
                      type="button"
                      onClick={() =>
                        openContextualAi(
                          `Susun ringkasan profil dan rekomendasi pendampingan belajar untuk siswa ${selectedProfileStudent.fullName} (NIS ${selectedProfileStudent.nis}, ${selectedProfileStudent.classroomName || '-'}).`,
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-100 dark:bg-violet-950/60 text-violet-800 dark:text-violet-200 text-xs font-bold cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Tanya Edumora AI</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">Belum ada data siswa terdaftar.</p>
            )}
          </div>

          {/* Sebaran Rombel & Gender Aktual */}
          <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-violet-100 dark:border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Sebaran Rombongan Belajar</h2>
              <span className="text-xs font-semibold text-violet-700 dark:text-violet-300 tabular-nums">
                Kelengkapan NISN: {counts.withNisn}/{counts.total}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {classBreakdown.map(cls => (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => {
                    setClassFilter(cls.id === 'unassigned' ? '' : cls.id);
                    setSubTab('list');
                  }}
                  className="text-left rounded-xl border border-violet-100 dark:border-slate-800 bg-violet-50/30 dark:bg-slate-900/50 hover:border-violet-300 p-3 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">{cls.name}</span>
                    <span className="text-xs font-extrabold text-violet-700 dark:text-violet-300 tabular-nums">
                      {cls.total} siswa
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    Aktif {cls.active} · L {cls.boys} · P {cls.girls}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== SUB-VIEW 3: MUTASI SISWA ==================== */}
      {subTab === 'mutation' && (
        <div className="space-y-3.5">
          {canManage ? (
            <form
              onSubmit={handleSaveMutation}
              className="rounded-2xl bg-white dark:bg-[#141c28] border border-violet-100 dark:border-slate-800 p-4 space-y-3"
            >
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Proses Mutasi & Perpindahan Rombel
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Perbarui status peserta didik (Aktif, Pindah, Lulus, Tidak Aktif) atau pindahkan rombel secara resmi.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Pilih Siswa
                  <select
                    required
                    value={mutationStudentId}
                    onChange={e => {
                      const id = e.target.value;
                      setMutationStudentId(id);
                      const found = students.find(s => s.id === id);
                      if (found) {
                        setMutationClassroomId(found.classroomId || '');
                        setMutationStatus(found.status || 'ACTIVE');
                      }
                    }}
                    className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium"
                  >
                    {students.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.fullName} — {s.nis}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Rombel Tujuan
                  <select
                    value={mutationClassroomId}
                    onChange={e => setMutationClassroomId(e.target.value)}
                    className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium"
                  >
                    {classrooms.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Status Akademik
                  <select
                    value={mutationStatus}
                    onChange={e => setMutationStatus(e.target.value)}
                    className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium"
                  >
                    <option value="ACTIVE">Aktif</option>
                    <option value="TRANSFERRED">Pindah Sekolah</option>
                    <option value="GRADUATED">Lulus</option>
                    <option value="INACTIVE">Tidak Aktif</option>
                  </select>
                </label>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={mutationBusy || !mutationStudentId}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  <span>{mutationBusy ? 'Menyimpan…' : 'Simpan Perubahan Mutasi'}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="rounded-2xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-200/70 dark:border-violet-800/60 p-3.5 text-xs text-violet-900 dark:text-violet-200 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-violet-600 dark:text-violet-400" />
              <p>
                Mode baca: perubahan status mutasi dan perpindahan kelas hanya dapat dilakukan oleh Kepala Sekolah atau Admin Sekolah sesuai isolasi hak akses.
              </p>
            </div>
          )}

          <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-violet-100 dark:border-slate-800 p-4 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Catatan Siswa Pindah, Lulus, & Tidak Aktif
            </h2>
            {students.filter(s => s.status !== 'ACTIVE').length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Seluruh {counts.total} siswa pada cakupan akses Anda saat ini berstatus <strong>Aktif</strong>.
              </p>
            ) : (
              <div className="space-y-2">
                {students
                  .filter(s => s.status !== 'ACTIVE')
                  .map(s => {
                    const st = statusMeta(s.status);
                    return (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 dark:border-slate-800 p-2.5"
                      >
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onSelectStudent(s)}
                            className="text-xs font-bold text-slate-900 dark:text-slate-100 hover:text-violet-700 truncate block max-w-full cursor-pointer"
                          >
                            {s.fullName}
                          </button>
                          <p className="text-[11px] text-slate-500 font-mono">
                            NIS {s.nis} · {s.classroomName || '-'}
                          </p>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${st.badgeClass}`}>
                          {st.label}
                        </span>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== SUB-VIEW 4: LAPORAN, EKSPOR & DAPODIK ==================== */}
      {subTab === 'reports' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {/* Export & Print Card */}
          <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-violet-100 dark:border-slate-800 p-4 space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Ekspor & Cetak Buku Induk</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Unduh daftar siswa sesuai cakupan sekolah & hak akses Anda dalam format Excel, CSV, atau cetak langsung.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleExport('xls')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-xs font-bold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Ekspor Excel (.xls)</span>
              </button>
              <button
                type="button"
                onClick={() => handleExport('csv')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-violet-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-violet-50 dark:hover:bg-slate-800 text-xs font-bold cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5 text-violet-600" />
                <span>Ekspor CSV</span>
              </button>
              {canManage && (
                <button
                  type="button"
                  onClick={handleServerAuditedExport}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-violet-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-violet-50 dark:hover:bg-slate-800 text-xs font-bold cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Arsip Server (Audit)</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-violet-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-violet-50 dark:hover:bg-slate-800 text-xs font-bold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-violet-600" />
                <span>Cetak Buku Induk</span>
              </button>
            </div>
          </div>

          {/* Integrasi Dapodik Card */}
          <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-violet-100 dark:border-slate-800 p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
                  <CloudCog className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Integrasi Dapodik</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Sinkronisasi data peserta didik dan kelengkapan NISN dengan konektor Dapodik sekolah.
                  </p>
                </div>
              </div>
              {dapodikConnector && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800 shrink-0">
                  {dapodikConnector.status}
                </span>
              )}
            </div>

            {canAccessIntegrations ? (
              <div className="space-y-2.5">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 p-3 text-xs space-y-1">
                  <p className="font-semibold text-slate-800 dark:text-slate-200">
                    {dapodikLoading
                      ? 'Memeriksa status konektor Dapodik…'
                      : dapodikConnector
                        ? `${dapodikConnector.provider}`
                        : 'Konektor Dapodik belum terdaftar pada sekolah ini.'}
                  </p>
                  {dapodikConnector?.lastSyncAt && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Sinkronisasi terakhir: {new Date(dapodikConnector.lastSyncAt).toLocaleString('id-ID')}
                    </p>
                  )}
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Siap sinkron: <strong>{counts.active} siswa aktif</strong> ({counts.withNisn} memiliki NISN).
                  </p>
                </div>

                {dapodikMessage && (
                  <p className="text-xs text-violet-800 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800 rounded-xl p-2.5">
                    {dapodikMessage}
                  </p>
                )}

                <button
                  type="button"
                  disabled={!dapodikConnector || dapodikSyncing}
                  onClick={handleSyncDapodik}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-indigo-950 hover:bg-indigo-900 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${dapodikSyncing ? 'animate-spin' : ''}`} />
                  <span>{dapodikSyncing ? 'Menyinkronkan Dapodik…' : 'Sinkronkan dengan Dapodik'}</span>
                </button>
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400 rounded-xl bg-slate-50 dark:bg-slate-900/70 p-3">
                Sinkronisasi Dapodik dikelola oleh Admin Sekolah atau Kepala Sekolah. Data NISN pada tampilan ini mengikuti sinkronisasi resmi sekolah ({counts.withNisn}/{counts.total} siswa memiliki NISN).
              </p>
            )}
          </div>

          {/* Impor Massal Card (Admin only) */}
          {canManage && (
            <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-violet-100 dark:border-slate-800 p-4 space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Impor Excel / CSV Siswa</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Unggah file CSV atau Excel XML (.xls) dengan validasi NIS duplikat, rombel, dan kuota paket di server.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setImportPreview(null);
                    setShowImportModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-xs font-bold cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Buka Formulir Impor</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadTemplate('xls')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Template Excel (.xls)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadTemplate('csv')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Template CSV</span>
                </button>
              </div>
            </div>
          )}

          {/* Contextual Edumora AI Card */}
          {canOpenAi && (
            <div className="rounded-2xl bg-gradient-to-br from-violet-50 to-indigo-50/70 dark:from-violet-950/40 dark:to-slate-900 border border-violet-200/80 dark:border-violet-800/60 p-4 space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Edumora AI Kontekstual</h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Analisis data Buku Induk aktual untuk keseimbangan rombel, kelengkapan NISN, dan evaluasi mutasi.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openContextualAi('Evaluasi keseimbangan jumlah siswa antar rombel dan komposisi gender.')}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-violet-200 dark:border-violet-800 text-xs font-bold text-violet-800 dark:text-violet-200 hover:bg-violet-100/60 cursor-pointer"
                >
                  Analisis Sebaran Rombel
                </button>
                <button
                  type="button"
                  onClick={() => openContextualAi('Berikan daftar langkah audit kelengkapan NISN untuk persiapan sinkronisasi Dapodik.')}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-violet-200 dark:border-violet-800 text-xs font-bold text-violet-800 dark:text-violet-200 hover:bg-violet-100/60 cursor-pointer"
                >
                  Audit Kesiapan Dapodik
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* M39: JARINGAN ALUMNI & MENTOR */}
      <AlumniDirectorySection
        token={token}
        schoolId={schoolId}
        canManage={canManage}
        notify={notify}
      />

      {/* ==================== MODAL: IMPOR EXCEL / CSV SISWA (ADMIN ONLY) ==================== */}
      {showImportModal && canManage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Impor data siswa"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-lg max-h-[88dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#141c28] border border-violet-100 dark:border-slate-800 p-5 shadow-2xl space-y-4">
            <div className="w-10 h-1 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto sm:hidden" />
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                  Impor Data Siswa (Excel / CSV)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Kolom wajib: <code className="font-mono">nis, fullName, gender (L/P), classroom</code>. Opsional: <code className="font-mono">nisn</code>.
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup impor siswa"
                onClick={() => setShowImportModal(false)}
                className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.txt,.xls,.xml"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 text-xs font-bold border border-violet-200 dark:border-violet-800 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Pilih File (.csv / .xls)</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadTemplate('csv')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Template</span>
              </button>
            </div>

            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Atau tempel data tabel (CSV / tab dari Excel)
              <textarea
                rows={5}
                value={importText}
                onChange={e => {
                  setImportText(e.target.value);
                  setImportPreview(null);
                }}
                placeholder={`nis,nisn,fullName,gender,classroom\n202605901,0012349901,Alya Rahmawati,P,${classrooms[0]?.name || 'Kelas 5-A'}`}
                className="mt-1.5 w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-3 text-xs font-mono text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
              />
            </label>

            {importPreview && (
              <div className="rounded-2xl border border-violet-100 dark:border-slate-800 bg-violet-50/50 dark:bg-slate-900/70 p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between font-bold">
                  <span className="text-emerald-700 dark:text-emerald-300">Valid: {importPreview.validCount} baris</span>
                  <span className={importPreview.errorCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500'}>
                    Bermasalah: {importPreview.errorCount} baris
                  </span>
                </div>
                {importPreview.errors.length > 0 && (
                  <ul className="space-y-1 text-rose-700 dark:text-rose-300 max-h-28 overflow-y-auto">
                    {importPreview.errors.map((err, i) => (
                      <li key={i}>
                        {err.row > 0 ? `Baris ${err.row}: ` : ''}
                        {err.message}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={importBusy || !importText.trim()}
                onClick={() => runImport(false)}
                className="px-3.5 py-2 rounded-xl border border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                {importBusy ? 'Memvalidasi…' : 'Validasi Data'}
              </button>
              <button
                type="button"
                disabled={importBusy || !importPreview || importPreview.validCount === 0 || importPreview.errorCount > 0}
                onClick={() => runImport(true)}
                className="px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                Simpan Impor
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
