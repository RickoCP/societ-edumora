import React, { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  LayoutGrid,
  Save,
  Search,
  Table2,
  Upload,
  X,
} from 'lucide-react';
import { StudentCharacterAvatar } from './ParentIllustrations.tsx';

export interface GradeMatrixStudent {
  id: string;
  fullName: string;
  nis?: string;
  classroomId: string;
  classroomName?: string;
  status: string;
}

export interface GradeMatrixAssessment {
  id: string;
  title: string;
  classroomId: string;
  classroomName?: string;
  subjectName?: string;
  maxScore: number;
  dueDate?: string;
  type?: string;
}

export interface GradeMatrixEntry {
  id?: string;
  assessmentId: string;
  studentId: string;
  score: number;
  feedback?: string;
}

interface TeacherGradeMatrixSectionProps {
  students: GradeMatrixStudent[];
  assessments: GradeMatrixAssessment[];
  grades: GradeMatrixEntry[];
  token: string;
  schoolId: string;
  onSaved: () => void;
  notify: (msg: string, type?: 'success' | 'error') => void;
}

interface ParsedExcelRow {
  studentId: string;
  studentName: string;
  assessmentId: string;
  assessmentTitle: string;
  score: number;
  maxScore: number;
}

function normalizeHeader(raw: string): string {
  return raw
    .replace(/\(maks\.?\s*\d+\)/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export default function TeacherGradeMatrixSection({
  students,
  assessments,
  grades,
  token,
  schoolId,
  onSaved,
  notify,
}: TeacherGradeMatrixSectionProps) {
  const classes = useMemo(() => {
    const map = new Map<string, string>();
    assessments.forEach(a => {
      if (a.classroomId) map.set(a.classroomId, a.classroomName || a.classroomId);
    });
    students.forEach(s => {
      if (s.classroomId && !map.has(s.classroomId)) {
        map.set(s.classroomId, s.classroomName || s.classroomId);
      }
    });
    return [...map.entries()];
  }, [assessments, students]);

  const [room, setRoom] = useState<string>('');
  const selectedClassId = room || classes[0]?.[0] || '';
  const selectedClassName = classes.find(([id]) => id === selectedClassId)?.[1] || 'Kelas';

  const columns = useMemo(
    () => assessments.filter(a => a.classroomId === selectedClassId),
    [assessments, selectedClassId],
  );
  const allRows = useMemo(
    () => students.filter(s => s.classroomId === selectedClassId && s.status === 'ACTIVE'),
    [students, selectedClassId],
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMode, setMobileMode] = useState<'cards' | 'table'>(() =>
    typeof window !== 'undefined' && window.innerWidth >= 768 ? 'table' : 'cards',
  );
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [statusMsg, setStatusMsg] = useState('');
  const [saving, setSaving] = useState(false);

  // Excel Import Modal State
  const [importOpen, setImportOpen] = useState(false);
  const [importFileName, setImportFileName] = useState('');
  const [importRows, setImportRows] = useState<ParsedExcelRow[]>([]);
  const [importWarnings, setImportWarnings] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allRows;
    return allRows.filter(
      s => s.fullName.toLowerCase().includes(q) || (s.nis || '').toLowerCase().includes(q),
    );
  }, [allRows, searchQuery]);

  const keyFor = (sid: string, aid: string) => `${sid}|${aid}`;

  const getScoreValue = (sid: string, aid: string): string => {
    const k = keyFor(sid, aid);
    if (draft[k] !== undefined) return draft[k];
    const found = grades.find(g => g.studentId === sid && g.assessmentId === aid);
    return found !== undefined ? String(found.score) : '';
  };

  const getStudentAverage = (sid: string): number | null => {
    const vals = columns
      .map(c => {
        const raw = getScoreValue(sid, c.id);
        if (raw === '') return null;
        const n = Number(raw);
        return Number.isFinite(n) ? n : null;
      })
      .filter((n): n is number => n !== null);
    if (!vals.length) return null;
    return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
  };

  const changes = useMemo(() => {
    return Object.entries(draft)
      .filter(([k, v]) => {
        if (v === '') return false;
        const [sid, aid] = k.split('|');
        const col = columns.find(a => a.id === aid);
        const num = Number(v);
        return (
          Boolean(col) &&
          allRows.some(s => s.id === sid) &&
          Number.isFinite(num) &&
          num >= 0 &&
          num <= (col?.maxScore || 100)
        );
      })
      .map(([k, v]) => {
        const [studentId, assessmentId] = k.split('|');
        return { studentId, assessmentId, score: Number(v) };
      });
  }, [draft, allRows, columns]);

  const submitBulkGrades = async (rowsToSave: Array<{ studentId: string; assessmentId: string; score: number }>) => {
    if (!rowsToSave.length || !selectedClassId) return false;
    setSaving(true);
    setStatusMsg('');
    try {
      const r = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/grades/bulk`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ classroomId: selectedClassId, rows: rowsToSave }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error?.message || 'Gagal menyimpan perubahan nilai.');
      setDraft({});
      const msg = `${rowsToSave.length} nilai berhasil disimpan.`;
      setStatusMsg(msg);
      notify(msg, 'success');
      onSaved();
      return true;
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Gagal menyimpan nilai.';
      setStatusMsg(msg);
      notify(msg, 'error');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleExportExcel = () => {
    if (!allRows.length) {
      notify('Belum ada data siswa pada kelas ini untuk diekspor.', 'error');
      return;
    }
    const sheetRows = allRows.map(s => {
      const row: Record<string, string | number> = {
        NIS: s.nis || '',
        'Nama Siswa': s.fullName,
      };
      columns.forEach(a => {
        const found = grades.find(g => g.studentId === s.id && g.assessmentId === a.id);
        row[`${a.title} (Maks. ${a.maxScore})`] = found !== undefined ? found.score : '';
      });
      return row;
    });
    const ws = XLSX.utils.json_to_sheet(sheetRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Nilai Kelas');
    const safeClass = selectedClassName.replace(/[^a-zA-Z0-9_-]+/g, '-');
    XLSX.writeFile(wb, `Nilai-${safeClass}.xlsx`);
    notify(`Nilai ${selectedClassName} berhasil diekspor ke Excel (.xlsx).`, 'success');
  };

  const handleDownloadTemplate = () => {
    const templateRows = allRows.map(s => {
      const row: Record<string, string | number> = {
        NIS: s.nis || '',
        'Nama Siswa': s.fullName,
      };
      columns.forEach(a => {
        const found = grades.find(g => g.studentId === s.id && g.assessmentId === a.id);
        row[a.title] = found !== undefined ? found.score : '';
      });
      return row;
    });
    const ws = XLSX.utils.json_to_sheet(templateRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template Nilai');
    const safeClass = selectedClassName.replace(/[^a-zA-Z0-9_-]+/g, '-');
    XLSX.writeFile(wb, `Template-Impor-Nilai-${safeClass}.xlsx`);
    notify('Template Excel berhasil diunduh.', 'success');
  };

  const handleExcelFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFileName(file.name);
    setImportWarnings([]);
    setImportRows([]);
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheet = workbook.SheetNames[0];
      if (!firstSheet) {
        setImportWarnings(['File Excel tidak memiliki worksheet yang dapat dibaca.']);
        return;
      }
      const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[firstSheet], {
        defval: '',
      });
      if (!jsonRows.length) {
        setImportWarnings(['Worksheet kosong. Isi minimal 1 baris data siswa.']);
        return;
      }

      const matched: ParsedExcelRow[] = [];
      const warnings: string[] = [];
      const seenKeys = new Set<string>();

      // Map normalized column header -> assessment
      const sampleKeys = Object.keys(jsonRows[0] || {});
      const headerToAssessment = new Map<string, GradeMatrixAssessment>();
      sampleKeys.forEach(header => {
        const norm = normalizeHeader(header);
        if (['nis', 'nama', 'nama siswa', 'siswa', 'no'].includes(norm)) return;
        const ass = columns.find(a => {
          const aNorm = normalizeHeader(a.title);
          return aNorm === norm || aNorm.includes(norm) || norm.includes(aNorm);
        });
        if (ass) headerToAssessment.set(header, ass);
      });

      if (headerToAssessment.size === 0) {
        warnings.push(
          'Tidak ada judul kolom yang cocok dengan asesmen kelas ini. Unduh Template Excel agar nama kolom sesuai.',
        );
      }

      jsonRows.forEach((rawRow, idx) => {
        const rowMap = new Map<string, unknown>();
        Object.entries(rawRow).forEach(([k, v]) => rowMap.set(normalizeHeader(k), v));

        const nisVal = String(rowMap.get('nis') || '').trim().toLowerCase();
        const nameVal = String(rowMap.get('nama siswa') || rowMap.get('siswa') || rowMap.get('nama') || '')
          .trim()
          .toLowerCase();

        const student = allRows.find(
          s =>
            (nisVal && (s.nis || '').trim().toLowerCase() === nisVal) ||
            (nameVal && s.fullName.trim().toLowerCase() === nameVal),
        );

        if (!student) {
          if (nisVal || nameVal) {
            warnings.push(`Baris ${idx + 2}: Siswa "${nameVal || nisVal}" tidak ditemukan di ${selectedClassName}.`);
          }
          return;
        }

        headerToAssessment.forEach((ass, origHeader) => {
          const cellVal = rawRow[origHeader];
          if (cellVal === '' || cellVal === null || cellVal === undefined) return;
          const numeric = Number(String(cellVal).replace(',', '.'));
          if (!Number.isFinite(numeric) || numeric < 0 || numeric > ass.maxScore) {
            warnings.push(
              `Baris ${idx + 2} (${student.fullName} · ${ass.title}): Nilai "${cellVal}" di luar rentang 0–${ass.maxScore}.`,
            );
            return;
          }
          const dedupKey = keyFor(student.id, ass.id);
          if (seenKeys.has(dedupKey)) return;
          seenKeys.add(dedupKey);
          matched.push({
            studentId: student.id,
            studentName: student.fullName,
            assessmentId: ass.id,
            assessmentTitle: ass.title,
            score: Math.round(numeric * 10) / 10,
            maxScore: ass.maxScore,
          });
        });
      });

      setImportRows(matched);
      setImportWarnings(warnings.slice(0, 6));
    } catch {
      setImportWarnings(['Gagal membaca file. Pastikan format file adalah .xlsx, .xls, atau .csv yang valid.']);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const applyImportedToDraft = () => {
    if (!importRows.length) return;
    setDraft(prev => {
      const next = { ...prev };
      importRows.forEach(r => {
        next[keyFor(r.studentId, r.assessmentId)] = String(r.score);
      });
      return next;
    });
    setImportOpen(false);
    setStatusMsg(`${importRows.length} nilai dari Excel dimuat ke draft. Klik "Simpan Perubahan" untuk menyimpan.`);
    notify(`${importRows.length} nilai berhasil dimuat ke draft.`, 'success');
  };

  const saveImportedDirectly = async () => {
    if (!importRows.length) return;
    setImporting(true);
    const ok = await submitBulkGrades(
      importRows.map(r => ({ studentId: r.studentId, assessmentId: r.assessmentId, score: r.score })),
    );
    setImporting(false);
    if (ok) {
      setImportOpen(false);
      setImportRows([]);
      setImportFileName('');
    }
  };

  return (
    <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-3.5 sm:p-5 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.16)] space-y-3.5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#F0EFFE] dark:bg-indigo-950/70 text-[#5B52EA] dark:text-indigo-300 flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-sans text-[15px] sm:text-base font-extrabold text-slate-900 dark:text-white leading-tight">
              Matriks nilai kelas
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {allRows.length} siswa &bull; {columns.length} asesmen &bull; Simpan massal &amp; impor Excel
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Kelas matriks nilai"
            value={selectedClassId}
            onChange={e => {
              setRoom(e.target.value);
              setDraft({});
              setStatusMsg('');
            }}
            className="min-h-[38px] rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#5B52EA]/40"
          >
            {classes.map(([id, name]) => (
              <option key={id} value={id} className="text-slate-900">
                {name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Filter & View Switcher Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="relative flex-1 min-w-0">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Cari siswa di matriks nilai..."
            aria-label="Cari siswa di matriks nilai"
            className="w-full min-h-[40px] rounded-xl border border-indigo-100/90 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 pl-8.5 pr-3 py-1.5 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B52EA]/35"
          />
        </div>

        {/* Mode Toggle: Per Siswa (No horizontal scroll on mobile!) vs Tabel Matriks */}
        <div
          role="group"
          aria-label="Mode tampilan matriks nilai"
          className="grid grid-cols-2 sm:inline-flex rounded-xl bg-[#F4F3FF] dark:bg-slate-900 border border-indigo-100/80 dark:border-slate-800 p-0.5 shrink-0"
        >
          <button
            type="button"
            onClick={() => setMobileMode('cards')}
            aria-pressed={mobileMode === 'cards'}
            className={`min-h-[36px] px-3 py-1.5 rounded-[10px] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              mobileMode === 'cards'
                ? 'bg-white dark:bg-[#1e293b] text-[#4F46E5] dark:text-indigo-300 shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Per Siswa</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileMode('table')}
            aria-pressed={mobileMode === 'table'}
            className={`min-h-[36px] px-3 py-1.5 rounded-[10px] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              mobileMode === 'table'
                ? 'bg-white dark:bg-[#1e293b] text-[#4F46E5] dark:text-indigo-300 shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" />
            <span>Tabel Matriks</span>
          </button>
        </div>
      </div>

      {/* Main Content + Right/Bottom Action Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
        <div className="lg:col-span-9 min-w-0">
          {!filteredRows.length || !columns.length ? (
            <div className="rounded-2xl border border-dashed border-indigo-200/80 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900/40 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
              {!columns.length
                ? 'Belum ada asesmen pada kelas ini.'
                : 'Tidak ada siswa yang cocok dengan kata kunci pencarian.'}
            </div>
          ) : (
            <>
              {/* CARD INPUT PER SISWA (Default on mobile, also toggleable on desktop!) */}
              <div className={mobileMode === 'cards' ? 'space-y-2.5' : 'hidden'}>
                {filteredRows.map(student => {
                  const avg = getStudentAverage(student.id);
                  return (
                    <article
                      key={student.id}
                      className="rounded-2xl border border-indigo-100/80 dark:border-slate-800 bg-[#FCFCFF] dark:bg-slate-900/50 p-3 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-indigo-50 dark:border-slate-800">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <StudentCharacterAvatar name={student.fullName} className="w-9 h-9 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[13px] font-bold text-slate-900 dark:text-white truncate">
                              {student.fullName}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              NIS {student.nis || '—'}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0 rounded-xl bg-[#F0EFFE] dark:bg-indigo-950/60 px-2.5 py-1">
                          <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 leading-none">
                            Rata-rata
                          </div>
                          <div className="text-sm font-extrabold text-[#4F46E5] dark:text-indigo-300 tabular-nums leading-tight mt-0.5">
                            {avg !== null ? new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(avg) : '—'}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {columns.map(ass => {
                          const k = keyFor(student.id, ass.id);
                          const isDirty = draft[k] !== undefined;
                          return (
                            <div
                              key={ass.id}
                              className="flex items-center justify-between gap-3 rounded-xl bg-white dark:bg-[#141c28] border border-slate-100 dark:border-slate-800 px-3 py-2"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 leading-snug">
                                  {ass.title}
                                </div>
                                <div className="text-[10.5px] text-slate-500 dark:text-slate-400 tabular-nums">
                                  {ass.subjectName ? `${ass.subjectName} · ` : ''}Maks. {ass.maxScore}
                                </div>
                              </div>
                              <input
                                aria-label={`${student.fullName} · ${ass.title}`}
                                type="number"
                                inputMode="decimal"
                                min={0}
                                max={ass.maxScore}
                                step="any"
                                placeholder="—"
                                value={getScoreValue(student.id, ass.id)}
                                onChange={e => setDraft(d => ({ ...d, [k]: e.target.value }))}
                                className={`w-[74px] min-h-[40px] rounded-xl border px-2.5 py-1.5 text-center text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#5B52EA]/40 ${
                                  isDirty
                                    ? 'border-[#5B52EA] bg-[#F2F0FF] dark:bg-indigo-950/60 text-[#4F46E5] dark:text-indigo-200'
                                    : 'border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 text-slate-900 dark:text-white'
                                }`}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* DESKTOP / OPTIONAL MATRIX TABLE */}
              <div
                className={
                  mobileMode === 'table'
                    ? 'overflow-x-auto rounded-2xl border border-indigo-100/80 dark:border-slate-800'
                    : 'hidden'
                }
              >
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F6F5FC] dark:bg-slate-900 border-b border-indigo-100/80 dark:border-slate-800">
                      <th className="py-2.5 px-3 font-bold text-slate-700 dark:text-slate-200 min-w-[140px]">
                        Siswa
                      </th>
                      {columns.map(a => (
                        <th key={a.id} className="py-2.5 px-2.5 text-center font-bold text-slate-700 dark:text-slate-200 min-w-[116px]">
                          <div className="leading-snug">{a.title}</div>
                          <div className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                            (Maks. {a.maxScore})
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-[#141c28]">
                    {filteredRows.map(s => (
                      <tr key={s.id} className="hover:bg-[#FAF9FF] dark:hover:bg-slate-800/40 transition-colors">
                        <th className="py-2.5 px-3 text-left font-semibold text-slate-900 dark:text-white">
                          <div>{s.fullName}</div>
                          <div className="text-[10.5px] font-normal text-slate-400 tabular-nums">{s.nis || ''}</div>
                        </th>
                        {columns.map(a => {
                          const k = keyFor(s.id, a.id);
                          const isDirty = draft[k] !== undefined;
                          return (
                            <td className="py-2 px-2 text-center" key={a.id}>
                              <input
                                aria-label={`${s.fullName} · ${a.title} (tabel)`}
                                type="number"
                                inputMode="decimal"
                                min={0}
                                max={a.maxScore}
                                step="any"
                                placeholder="—"
                                value={getScoreValue(s.id, a.id)}
                                onChange={e => setDraft(d => ({ ...d, [k]: e.target.value }))}
                                className={`w-20 min-h-[38px] rounded-xl border px-2 py-1.5 text-center text-xs font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#5B52EA]/40 ${
                                  isDirty
                                    ? 'border-[#5B52EA] bg-[#F2F0FF] dark:bg-indigo-950/60 text-[#4F46E5] dark:text-indigo-200'
                                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white'
                                }`}
                              />
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Action Stack Matching Mockup (Export, Save Changes, Import Excel) */}
        <div className="lg:col-span-3 flex flex-col gap-2">
          <button
            type="button"
            disabled={saving || !changes.length}
            onClick={() => void submitBulkGrades(changes)}
            className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#5B52EA] to-[#7467F2] hover:from-[#4B42D8] hover:to-[#6356E0] disabled:opacity-45 text-white px-3.5 py-2.5 text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all"
          >
            <Save className="w-4 h-4 shrink-0" />
            <span>
              {saving
                ? 'Menyimpan...'
                : changes.length > 0
                  ? `Simpan ${changes.length} Perubahan`
                  : 'Simpan Perubahan'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            className="w-full min-h-[44px] rounded-xl border border-indigo-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-[#FAF9FF] dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 px-3.5 py-2.5 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Download className="w-4 h-4 shrink-0 text-[#5B52EA] dark:text-indigo-300" />
            <span>Ekspor Nilai Tersimpan</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setImportRows([]);
              setImportWarnings([]);
              setImportFileName('');
              setImportOpen(true);
            }}
            className="w-full min-h-[44px] rounded-xl border border-indigo-200/80 dark:border-slate-700 bg-[#F8F7FF] dark:bg-indigo-950/40 hover:bg-[#EFEFFD] dark:hover:bg-indigo-950/70 text-[#4338CA] dark:text-indigo-200 px-3.5 py-2.5 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span>Import Nilai (Excel)</span>
          </button>

          {changes.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setDraft({});
                setStatusMsg('');
              }}
              className="w-full py-1.5 text-[11px] font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
            >
              Batalkan {changes.length} draft belum disimpan
            </button>
          )}
        </div>
      </div>

      {statusMsg && (
        <p role="status" className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </p>
      )}

      {/* EXCEL IMPORT MODAL */}
      {importOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Impor Nilai melalui Excel"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-white dark:bg-[#141c28] w-full sm:max-w-xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-indigo-100 dark:border-slate-800 shadow-2xl p-4 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#F0EFFE] dark:bg-indigo-950/70 text-[#5B52EA] dark:text-indigo-300 flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-sans text-base font-extrabold text-slate-900 dark:text-white">
                    Import Nilai dari Excel
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedClassName} &bull; Format .xlsx, .xls, atau .csv
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup modal impor Excel"
                onClick={() => setImportOpen(false)}
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Step 1: Download Template */}
            <div className="rounded-2xl bg-[#FAF9FF] dark:bg-slate-900/60 border border-indigo-100/80 dark:border-slate-800 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="text-xs space-y-0.5">
                <div className="font-bold text-slate-900 dark:text-white">1. Gunakan Template Kelas</div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Unduh template berisi daftar NIS, nama siswa, dan kolom asesmen {selectedClassName}.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="min-h-[38px] px-3 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 text-[#4F46E5] dark:text-indigo-300 text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer hover:bg-indigo-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Template</span>
              </button>
            </div>

            {/* Step 2: Upload Excel */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-900 dark:text-white">2. Unggah File Excel / CSV</div>
              <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-indigo-200 dark:border-slate-700 bg-[#FCFCFF] dark:bg-slate-900/40 hover:border-[#5B52EA] px-4 py-6 text-center cursor-pointer transition-colors">
                <Upload className="w-6 h-6 text-[#5B52EA] dark:text-indigo-400" />
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {importFileName || 'Pilih file Excel (.xlsx / .xls / .csv)'}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Sistem mencocokkan NIS / Nama Siswa dan judul asesmen secara otomatis.
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={e => void handleExcelFileChange(e)}
                  className="sr-only"
                />
              </label>
            </div>

            {/* Warnings */}
            {importWarnings.length > 0 && (
              <div
                role="alert"
                className="rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 p-3 space-y-1 text-xs text-amber-900 dark:text-amber-200"
              >
                <div className="font-bold flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Catatan Validasi</span>
                </div>
                <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                  {importWarnings.map((w, idx) => (
                    <li key={idx}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Preview Matched Rows */}
            {importRows.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">
                    {importRows.length} nilai siap diimpor
                  </span>
                  <span className="text-[11px] text-slate-500">Menampilkan hingga 8 baris pertama</span>
                </div>
                <div className="rounded-xl border border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 text-xs max-h-48 overflow-y-auto">
                  {importRows.slice(0, 8).map((r, i) => (
                    <div key={`${r.studentId}-${r.assessmentId}-${i}`} className="px-3 py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 dark:text-white truncate">{r.studentName}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{r.assessmentTitle}</div>
                      </div>
                      <span className="font-extrabold text-[#4F46E5] dark:text-indigo-300 tabular-nums shrink-0">
                        {r.score} / {r.maxScore}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={!importRows.length}
                onClick={applyImportedToDraft}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-[#F4F3FF] dark:bg-indigo-950/60 disabled:opacity-45 text-xs font-bold text-[#4F46E5] dark:text-indigo-200 cursor-pointer"
              >
                Muat ke Draft
              </button>
              <button
                type="button"
                disabled={!importRows.length || importing}
                onClick={() => void saveImportedDirectly()}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#5B52EA] to-[#7467F2] disabled:opacity-45 text-white text-xs font-extrabold cursor-pointer"
              >
                {importing ? 'Menyimpan...' : 'Simpan Langsung'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
