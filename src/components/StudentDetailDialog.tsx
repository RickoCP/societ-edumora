import { useEffect, useRef, useState } from 'react';
import { StudentDossier } from './WorkspacePanels.tsx';
import { StudentAvatarArt, statusMeta } from './StudentsView.tsx';
import { ArrowLeftRight, Pencil, Printer, Sparkles, X } from 'lucide-react';

type StudentLike = {
  id: string;
  fullName: string;
  nis: string;
  nisn?: string;
  gender?: string;
  classroomId?: string;
  classroomName?: string;
  status: string;
  createdAt?: string;
};

type Props = {
  student: StudentLike;
  token: string;
  schoolId: string;
  classrooms?: Array<{ id: string; name: string }>;
  canManage?: boolean;
  canOpenAi?: boolean;
  onEdit?: (student: StudentLike) => void;
  onOpenAi?: (context: string) => void;
  onMutated?: () => void | Promise<void>;
  notify?: (message: string, type?: 'success' | 'error') => void;
  onClose: () => void;
  links: { id: string; label: string; onClick: () => void }[];
};

export default function StudentDetailDialog({
  student,
  token,
  schoolId,
  classrooms = [],
  canManage = false,
  canOpenAi = false,
  onEdit,
  onOpenAi,
  onMutated,
  notify,
  onClose,
  links,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const [showMutation, setShowMutation] = useState(false);
  const [statusVal, setStatusVal] = useState(student.status || 'ACTIVE');
  const [classVal, setClassVal] = useState(student.classroomId || classrooms[0]?.id || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const d = dialog.current;
    const previous = document.activeElement as HTMLElement | null;
    d?.showModal();
    close.current?.focus();
    return () => {
      d?.close();
      previous?.focus();
    };
  }, []);

  const st = statusMeta(student.status);

  const handleQuickMutation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || !schoolId || !token) return;
    setSaving(true);
    try {
      const res = await fetch(
        `/api/v1/schools/${encodeURIComponent(schoolId)}/students/${encodeURIComponent(student.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            status: statusVal,
            classroomId: classVal || undefined,
          }),
        },
      );
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify?.(j.error?.message || 'Gagal memperbarui status siswa.', 'error');
        return;
      }
      notify?.(`Status siswa "${student.fullName}" berhasil diperbarui.`);
      setShowMutation(false);
      await onMutated?.();
      onClose();
    } catch {
      notify?.('Koneksi ke server gagal.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={dialog}
      aria-label="Detail siswa"
      onCancel={e => {
        e.preventDefault();
        onClose();
      }}
      onClick={e => {
        if (e.target === dialog.current) onClose();
      }}
      className="fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none sm:inset-auto sm:m-auto sm:w-[calc(100%-2rem)] sm:max-w-lg max-h-[88dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border-t sm:border border-violet-100 dark:border-slate-800 bg-white dark:bg-[#141c28] text-slate-900 dark:text-slate-100 p-0 shadow-2xl backdrop:bg-black/55 backdrop:backdrop-blur-[2px]"
    >
      <div className="p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-4">
        {/* Bottom-sheet grab handle on mobile */}
        <div className="w-10 h-1 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto sm:hidden" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <StudentAvatarArt gender={student.gender} size="lg" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2
                  id="student-detail-title"
                  className="text-lg font-extrabold text-slate-900 dark:text-slate-100 break-words leading-tight"
                >
                  {student.fullName}
                </h2>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border ${st.badgeClass}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${st.dotClass}`} />
                  {st.label}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                NIS {student.nis}
                {student.nisn ? ` · NISN ${student.nisn}` : ''}
              </p>
            </div>
          </div>

          <button
            ref={close}
            type="button"
            aria-label="Tutup detail siswa"
            onClick={onClose}
            className="touch-target w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-violet-100 hover:text-violet-700 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Strip inside Bottom Sheet */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {canManage && onEdit && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(student);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-xs font-bold cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5 shrink-0" />
              <span>Edit Biodata</span>
            </button>
          )}

          {canManage && (
            <button
              type="button"
              onClick={() => setShowMutation(v => !v)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-violet-200 dark:border-slate-700 bg-violet-50/60 dark:bg-slate-800 text-violet-800 dark:text-violet-200 text-xs font-bold cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
              <span>Mutasi</span>
            </button>
          )}

          {canOpenAi && onOpenAi && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAi(
                  `Analisis profil siswa ${student.fullName} (NIS ${student.nis}, NISN ${student.nisn || 'belum diisi'}, kelas ${student.classroomName || '-'}, status ${st.label}) dan berikan saran pendampingan akademik.`,
                );
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-violet-200 dark:border-violet-800 bg-white dark:bg-slate-800 text-violet-700 dark:text-violet-300 text-xs font-bold cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Edumora AI</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 shrink-0" />
            <span>Cetak</span>
          </button>
        </div>

        {/* Inline Quick Mutation Form (Admin Only) */}
        {showMutation && canManage && (
          <form
            onSubmit={handleQuickMutation}
            className="rounded-2xl bg-violet-50/70 dark:bg-slate-900 border border-violet-200 dark:border-slate-700 p-3 space-y-2.5"
          >
            <p className="text-xs font-bold text-violet-900 dark:text-violet-200">
              Ubah Status atau Rombel Siswa
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                aria-label="Status baru siswa"
                value={statusVal}
                onChange={e => setStatusVal(e.target.value)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs font-semibold"
              >
                <option value="ACTIVE">Aktif</option>
                <option value="TRANSFERRED">Pindah</option>
                <option value="GRADUATED">Lulus</option>
                <option value="INACTIVE">Tidak Aktif</option>
              </select>
              {classrooms.length > 0 && (
                <select
                  aria-label="Rombel tujuan siswa"
                  value={classVal}
                  onChange={e => setClassVal(e.target.value)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs font-semibold"
                >
                  {classrooms.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowMutation(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-3.5 py-1.5 rounded-lg bg-violet-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Menyimpan…' : 'Simpan Mutasi'}
              </button>
            </div>
          </form>
        )}

        {/* Biodata Grid */}
        <dl className="grid grid-cols-2 gap-2.5 text-xs">
          {[
            ['NIS', student.nis],
            ['NISN', student.nisn || '—'],
            ['Rombel', student.classroomName || 'Belum ada kelas'],
            ['Jenis Kelamin', student.gender === 'L' ? 'Laki-laki' : student.gender === 'P' ? 'Perempuan' : '—'],
            ['Status', st.label],
            [
              'Terdaftar',
              student.createdAt ? new Date(student.createdAt).toLocaleDateString('id-ID') : '—',
            ],
          ].map(([label, value]) => (
            <div
              key={label}
              className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-100 dark:border-slate-800 px-3 py-2"
            >
              <dt className="text-[11px] text-slate-500 dark:text-slate-400">{label}</dt>
              <dd className="font-bold text-slate-900 dark:text-slate-100 mt-0.5 break-words">{value}</dd>
            </div>
          ))}
        </dl>

        {/* Live Student Dossier (Presensi, Nilai, Rapor, Tagihan, Peminjaman Buku) */}
        {schoolId && (
          <div className="space-y-1.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Riwayat Akademik & Layanan
            </h3>
            <StudentDossier token={token} schoolId={schoolId} studentId={student.id} />
          </div>
        )}

        {/* Quick Navigation Links */}
        {links.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            {links.map(l => (
              <button
                type="button"
                className="px-3 py-2 rounded-xl border border-violet-200 dark:border-slate-700 bg-violet-50/40 dark:bg-slate-800 text-xs font-bold text-violet-800 dark:text-violet-200 hover:bg-violet-100/70 cursor-pointer"
                key={l.id}
                onClick={l.onClick}
              >
                {l.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </dialog>
  );
}
