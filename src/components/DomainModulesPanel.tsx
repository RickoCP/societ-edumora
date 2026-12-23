import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  CreditCard,
  Edit3,
  FolderKanban,
  GraduationCap,
  Layers,
  Plus,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  Workflow,
  X,
} from 'lucide-react';

type NotifyFn = (message: string, type?: 'success' | 'error') => void;

const formatRp = (val: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val || 0);

const isAdminRole = (role: string, demo?: boolean) =>
  ['YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN'].includes(role) ||
  Boolean(demo && role === 'PLATFORM_SUPER_ADMIN');

const isEducatorRole = (role: string, demo?: boolean) =>
  isAdminRole(role, demo) || ['TEACHER', 'HOMEROOM_TEACHER'].includes(role);

async function apiJson(url: string, token: string, init?: RequestInit) {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers || {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body?.error?.message || `Permintaan gagal (${res.status})`);
  return body;
}

// ── M04: Edit Kelas & Mata Pelajaran ────────────────────────────────────────
export function MasterDataEditSection({
  token,
  schoolId,
  classrooms,
  subjects,
  teacherOptions = [],
  canManage,
  notify,
  onRefresh,
}: {
  token: string;
  schoolId: string;
  classrooms: Array<{ id: string; name: string; gradeLevel?: number; homeroomTeacherId?: string | null }>;
  subjects: Array<{ id: string; name: string; code?: string; category?: string; kkm?: number }>;
  teacherOptions?: Array<{ id: string; name: string }>;
  canManage: boolean;
  notify: NotifyFn;
  onRefresh: () => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'classrooms' | 'subjects'>('classrooms');
  const [editingRoom, setEditingRoom] = useState<any | null>(null);
  const [roomForm, setRoomForm] = useState({ name: '', gradeLevel: 1, homeroomTeacherId: '' });
  const [editingSubject, setEditingSubject] = useState<any | null>(null);
  const [subjectForm, setSubjectForm] = useState({ code: '', name: '', category: 'UMUM', kkm: 75 });
  const [busy, setBusy] = useState(false);

  if (!canManage || !schoolId) return null;

  const startEditRoom = (c: any) => {
    setEditingRoom(c);
    setRoomForm({
      name: c.name || '',
      gradeLevel: Number(c.gradeLevel || 1),
      homeroomTeacherId: c.homeroomTeacherId || '',
    });
  };

  const saveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRoom) return;
    setBusy(true);
    try {
      await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/classrooms/${encodeURIComponent(editingRoom.id)}`, token, {
        method: 'PATCH',
        body: JSON.stringify({
          name: roomForm.name.trim(),
          gradeLevel: Number(roomForm.gradeLevel),
          homeroomTeacherId: roomForm.homeroomTeacherId ? roomForm.homeroomTeacherId : null,
        }),
      });
      notify(`Kelas "${roomForm.name.trim()}" berhasil diperbarui.`);
      setEditingRoom(null);
      await onRefresh();
    } catch (err: any) {
      notify(err.message || 'Gagal memperbarui kelas', 'error');
    } finally {
      setBusy(false);
    }
  };

  const startEditSubject = (s: any) => {
    setEditingSubject(s);
    setSubjectForm({
      code: s.code || '',
      name: s.name || '',
      category: s.category || 'UMUM',
      kkm: Number(s.kkm ?? 75),
    });
  };

  const saveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSubject) return;
    setBusy(true);
    try {
      await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/subjects/${encodeURIComponent(editingSubject.id)}`, token, {
        method: 'PATCH',
        body: JSON.stringify({
          code: subjectForm.code.trim(),
          name: subjectForm.name.trim(),
          category: subjectForm.category,
          kkm: Number(subjectForm.kkm),
        }),
      });
      notify(`Mata pelajaran "${subjectForm.name.trim()}" berhasil diperbarui.`);
      setEditingSubject(null);
      await onRefresh();
    } catch (err: any) {
      notify(err.message || 'Gagal memperbarui mata pelajaran', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
            <Layers className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Data Induk Kelas &amp; Mata Pelajaran (M04)
            </h2>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Edit nama/wali kelas ({classrooms.length}) serta kode, nama, dan KKM mata pelajaran ({subjects.length}).
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpen(v => !v)}
          className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-bold text-indigo-800 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-200 cursor-pointer"
        >
          {open ? 'Tutup Panel' : 'Kelola Data Induk'}
        </button>
      </div>

      {open && (
        <div className="space-y-3 pt-1">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab('classrooms')}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                tab === 'classrooms'
                  ? 'bg-[#5B2ED6] text-white'
                  : 'border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              Rombel / Kelas ({classrooms.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('subjects')}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                tab === 'subjects'
                  ? 'bg-[#5B2ED6] text-white'
                  : 'border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              Mata Pelajaran ({subjects.length})
            </button>
          </div>

          {tab === 'classrooms' && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {classrooms.map(c => {
                const teacher = teacherOptions.find(t => t.id === c.homeroomTeacherId);
                return (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-indigo-100/80 bg-[#FAF9FF] p-3 text-xs dark:border-slate-800 dark:bg-slate-900/60"
                  >
                    <div className="min-w-0">
                      <p className="font-extrabold text-slate-900 dark:text-white truncate">{c.name}</p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                        Tingkat {c.gradeLevel ?? '—'} · Wali: {teacher?.name || (c.homeroomTeacherId ? 'Terdaftar' : 'Belum diatur')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => startEditRoom(c)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300 cursor-pointer"
                    >
                      <Edit3 className="h-3 w-3" /> Edit
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'subjects' && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {subjects.map(s => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-indigo-100/80 bg-[#FAF9FF] p-3 text-xs dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded bg-indigo-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300">
                        {s.code || 'MAPEL'}
                      </span>
                      <span className="font-extrabold text-slate-900 dark:text-white truncate">{s.name}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                      {s.category || 'UMUM'} · KKM {s.kkm ?? 75}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => startEditSubject(s)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300 cursor-pointer"
                  >
                    <Edit3 className="h-3 w-3" /> Edit
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {editingRoom && (
        <div role="dialog" aria-modal="true" aria-label="Edit Data Kelas" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form onSubmit={saveRoom} className="w-full max-w-md rounded-2xl border border-indigo-100 bg-white p-5 space-y-3 shadow-2xl dark:border-slate-700 dark:bg-[#141c28]">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Edit Kelas / Rombel</h3>
              <button type="button" onClick={() => setEditingRoom(null)} className="rounded-lg p-1 text-slate-500 cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Nama Kelas *</label>
              <input required minLength={2} maxLength={80} value={roomForm.name} onChange={e => setRoomForm(f => ({ ...f, name: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900" />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Tingkat (1–12)</label>
                <input type="number" min={1} max={12} value={roomForm.gradeLevel} onChange={e => setRoomForm(f => ({ ...f, gradeLevel: Number(e.target.value) }))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Wali Kelas</label>
                <select value={roomForm.homeroomTeacherId} onChange={e => setRoomForm(f => ({ ...f, homeroomTeacherId: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900">
                  <option value="">Belum ditetapkan</option>
                  {teacherOptions.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingRoom(null)} className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold cursor-pointer">Batal</button>
              <button type="submit" disabled={busy} className="rounded-xl bg-[#5B2ED6] px-4 py-2 text-xs font-bold text-white disabled:opacity-50 cursor-pointer">{busy ? 'Menyimpan…' : 'Simpan Kelas'}</button>
            </div>
          </form>
        </div>
      )}

      {editingSubject && (
        <div role="dialog" aria-modal="true" aria-label="Edit Mata Pelajaran" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form onSubmit={saveSubject} className="w-full max-w-md rounded-2xl border border-indigo-100 bg-white p-5 space-y-3 shadow-2xl dark:border-slate-700 dark:bg-[#141c28]">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Edit Mata Pelajaran</h3>
              <button type="button" onClick={() => setEditingSubject(null)} className="rounded-lg p-1 text-slate-500 cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Kode Mapel *</label>
                <input required minLength={2} maxLength={24} value={subjectForm.code} onChange={e => setSubjectForm(f => ({ ...f, code: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono dark:border-slate-700 dark:bg-slate-900" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">KKM (0–100)</label>
                <input type="number" min={0} max={100} value={subjectForm.kkm} onChange={e => setSubjectForm(f => ({ ...f, kkm: Number(e.target.value) }))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Nama Mata Pelajaran *</label>
              <input required minLength={2} maxLength={120} value={subjectForm.name} onChange={e => setSubjectForm(f => ({ ...f, name: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Kategori</label>
              <select value={subjectForm.category} onChange={e => setSubjectForm(f => ({ ...f, category: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900">
                <option value="UMUM">Umum</option>
                <option value="KEJURUAN">Kejuruan</option>
                <option value="MUATAN_LOKAL">Muatan Lokal</option>
                <option value="PAI">PAI / Keagamaan</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingSubject(null)} className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold cursor-pointer">Batal</button>
              <button type="submit" disabled={busy} className="rounded-xl bg-[#5B2ED6] px-4 py-2 text-xs font-bold text-white disabled:opacity-50 cursor-pointer">{busy ? 'Menyimpan…' : 'Simpan Mapel'}</button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}

// ── M14: Smart Card Issue & Replace Controls ────────────────────────────────
export function SmartCardLifecycleControls({
  token,
  schoolId,
  studentId,
  activeCard,
  canManage,
  notify,
  onMutated,
}: {
  token: string;
  schoolId: string;
  studentId?: string;
  activeCard: any | null;
  canManage: boolean;
  notify: NotifyFn;
  onMutated: () => void | Promise<void>;
}) {
  const [mode, setMode] = useState<'idle' | 'issue' | 'replace'>('idle');
  const [cardUid, setCardUid] = useState('');
  const [reason, setReason] = useState('Kartu hilang/rusak');
  const [busy, setBusy] = useState(false);

  if (!canManage || !schoolId || !studentId) return null;

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/smart-cards`, token, {
        method: 'POST',
        body: JSON.stringify({ studentId, ...(cardUid.trim() ? { cardUid: cardUid.trim() } : {}) }),
      });
      notify('Kartu pelajar pintar berhasil diterbitkan.');
      setCardUid('');
      setMode('idle');
      await onMutated();
    } catch (err: any) {
      notify(err.message || 'Gagal menerbitkan kartu', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleReplace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCard?.id) return;
    setBusy(true);
    try {
      await apiJson(
        `/api/v1/schools/${encodeURIComponent(schoolId)}/smart-cards/${encodeURIComponent(activeCard.id)}/replace`,
        token,
        {
          method: 'POST',
          body: JSON.stringify({
            reason: reason.trim() || 'Kartu hilang/rusak',
            ...(cardUid.trim() ? { cardUid: cardUid.trim() } : {}),
          }),
        },
      );
      notify('Kartu lama dinonaktifkan dan kartu pengganti aktif diterbitkan.');
      setCardUid('');
      setMode('idle');
      await onMutated();
    } catch (err: any) {
      notify(err.message || 'Gagal mengganti kartu', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
          <CreditCard className="h-3.5 w-3.5 text-[#5B2ED6]" /> Siklus Kartu Pintar (M14)
        </span>
        {mode === 'idle' && (
          <div className="flex gap-1.5">
            {!activeCard && (
              <button
                type="button"
                onClick={() => setMode('issue')}
                className="rounded-xl bg-[#5B2ED6] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#4B21C2] cursor-pointer"
              >
                Terbitkan Kartu
              </button>
            )}
            {activeCard && (
              <button
                type="button"
                onClick={() => setMode('replace')}
                className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300 cursor-pointer"
              >
                Ganti Kartu Hilang
              </button>
            )}
          </div>
        )}
      </div>

      {mode === 'issue' && (
        <form onSubmit={handleIssue} className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-3 space-y-2 dark:border-slate-700 dark:bg-slate-900/60">
          <input
            type="text"
            value={cardUid}
            onChange={e => setCardUid(e.target.value)}
            placeholder="UID RFID/NFC (opsional, otomatis jika kosong)"
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono dark:border-slate-700 dark:bg-slate-800"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setMode('idle')} className="rounded-lg border px-2.5 py-1 text-xs cursor-pointer">Batal</button>
            <button type="submit" disabled={busy} className="rounded-lg bg-[#5B2ED6] px-3 py-1 text-xs font-bold text-white disabled:opacity-50 cursor-pointer">
              {busy ? 'Menerbitkan…' : 'Terbitkan Sekarang'}
            </button>
          </div>
        </form>
      )}

      {mode === 'replace' && (
        <form onSubmit={handleReplace} className="rounded-2xl border border-amber-200 bg-amber-50/50 p-3 space-y-2 dark:border-amber-900/60 dark:bg-amber-950/30">
          <input
            required
            minLength={3}
            value={reason}
            onChange={e => setReason(e.target.value)}
            placeholder="Alasan penggantian (mis. kartu hilang/rusak)"
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
          <input
            type="text"
            value={cardUid}
            onChange={e => setCardUid(e.target.value)}
            placeholder="UID Kartu Baru (opsional, otomatis jika kosong)"
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono dark:border-slate-700 dark:bg-slate-800"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setMode('idle')} className="rounded-lg border px-2.5 py-1 text-xs cursor-pointer">Batal</button>
            <button type="submit" disabled={busy} className="rounded-lg bg-amber-600 px-3 py-1 text-xs font-bold text-white disabled:opacity-50 cursor-pointer">
              {busy ? 'Mengganti…' : 'Konfirmasi Ganti Kartu'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

// ── M38: Parent Conferences Admin CRUD ──────────────────────────────────────
export function ParentConferenceAdminSection({
  token,
  schoolId,
  role,
  demo,
  notify,
}: {
  token: string;
  schoolId: string;
  role: string;
  demo?: boolean;
  notify: NotifyFn;
}) {
  const canManage = isAdminRole(role, demo);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ teacherId: 'usr_teacher_1', parentName: 'Tersedia', studentName: '-', scheduledTime: '', topic: 'Konsultasi perkembangan belajar' });
  const [editing, setEditing] = useState<any | null>(null);
  const [editForm, setEditForm] = useState({ scheduledTime: '', topic: '', status: 'SCHEDULED' });
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token || !schoolId || !canManage) return;
    setLoading(true);
    try {
      const j = await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/parent-conferences`, token);
      setItems(Array.isArray(j.data) ? j.data : []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [token, schoolId, canManage]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!canManage || !schoolId) return null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/parent-conferences`, token, {
        method: 'POST',
        body: JSON.stringify(form),
      });
      notify('Slot konsultasi wali murid berhasil dibuat.');
      setShowCreate(false);
      setForm(f => ({ ...f, scheduledTime: '', topic: 'Konsultasi perkembangan belajar' }));
      await load();
    } catch (err: any) {
      notify(err.message || 'Gagal membuat slot konsultasi', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/parent-conferences/${encodeURIComponent(editing.id)}`, token, {
        method: 'PATCH',
        body: JSON.stringify(editForm),
      });
      notify('Jadwal konsultasi wali berhasil diperbarui.');
      setEditing(null);
      await load();
    } catch (err: any) {
      notify(err.message || 'Gagal memperbarui konsultasi', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    setConfirmCancelId(null);
    setBusy(true);
    try {
      await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/parent-conferences/${encodeURIComponent(id)}`, token, {
        method: 'DELETE',
      });
      notify('Slot konsultasi wali dibatalkan.');
      await load();
    } catch (err: any) {
      notify(err.message || 'Gagal membatalkan konsultasi', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 sm:p-5 shadow-xs space-y-3 dark:border-slate-800 dark:bg-[#141c28]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="h-4 w-4 text-[#5B2ED6]" /> Slot Konsultasi Orang Tua (M38)
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Buka slot baru, ubah jadwal/status, atau batalkan sesi konsultasi wali murid.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(v => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#5B2ED6] px-3 py-2 text-xs font-bold text-white hover:bg-[#4B21C2] cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" /> Buat Slot
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-2xl border border-indigo-100 bg-[#FAF9FF] p-3.5 text-xs dark:border-slate-700 dark:bg-slate-900/60">
          <input required value={form.teacherId} onChange={e => setForm(f => ({ ...f, teacherId: e.target.value }))} placeholder="ID / Nama Guru *" className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
          <input required value={form.scheduledTime} onChange={e => setForm(f => ({ ...f, scheduledTime: e.target.value }))} placeholder="Jadwal (mis. 2026-12-28 09:00) *" className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
          <input value={form.parentName} onChange={e => setForm(f => ({ ...f, parentName: e.target.value }))} placeholder="Nama Wali (default: Tersedia)" className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
          <input value={form.topic} onChange={e => setForm(f => ({ ...f, topic: e.target.value }))} placeholder="Topik konsultasi" className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setShowCreate(false)} className="rounded-xl border px-3 py-1.5 font-semibold cursor-pointer">Batal</button>
            <button type="submit" disabled={busy} className="rounded-xl bg-[#5B2ED6] px-4 py-1.5 font-bold text-white disabled:opacity-50 cursor-pointer">{busy ? 'Menyimpan…' : 'Simpan Slot'}</button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-xs text-slate-500">Memuat jadwal konsultasi…</p>
      ) : items.length === 0 ? (
        <p className="rounded-2xl bg-slate-50 p-4 text-center text-xs text-slate-600 dark:bg-slate-900/50 dark:text-slate-400">
          Belum ada slot konsultasi wali yang terdaftar.
        </p>
      ) : (
        <div className="divide-y divide-indigo-50 dark:divide-slate-800">
          {items.map(c => (
            <div key={c.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-slate-900 dark:text-white">{c.scheduledTime}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${c.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'}`}>
                    {c.status === 'COMPLETED' ? 'Selesai' : 'Terjadwal'}
                  </span>
                </div>
                <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                  Wali: <strong>{c.parentName}</strong> · Siswa: {c.studentName} · Topik: {c.topic}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(c);
                    setEditForm({ scheduledTime: c.scheduledTime || '', topic: c.topic || '', status: c.status || 'SCHEDULED' });
                  }}
                  className="rounded-lg border border-indigo-200 px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-50 dark:border-slate-700 dark:text-indigo-300 cursor-pointer"
                >
                  Ubah
                </button>
                {confirmCancelId === c.id ? (
                  <>
                    <button type="button" onClick={() => void handleDelete(c.id)} className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer">Ya, Hapus</button>
                    <button type="button" onClick={() => setConfirmCancelId(null)} className="rounded-lg border px-2 py-1 text-[11px] cursor-pointer">Batal</button>
                  </>
                ) : (
                  <button type="button" onClick={() => setConfirmCancelId(c.id)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer" title="Batalkan Slot">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <div role="dialog" aria-modal="true" aria-label="Ubah Slot Konsultasi" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form onSubmit={handleUpdate} className="w-full max-w-md rounded-2xl border border-indigo-100 bg-white p-5 space-y-3 shadow-2xl dark:border-slate-700 dark:bg-[#141c28]">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Ubah Jadwal Konsultasi Wali</h3>
            <input required value={editForm.scheduledTime} onChange={e => setEditForm(f => ({ ...f, scheduledTime: e.target.value }))} placeholder="Waktu terjadwal *" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900" />
            <input required value={editForm.topic} onChange={e => setEditForm(f => ({ ...f, topic: e.target.value }))} placeholder="Topik konsultasi *" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900" />
            <select value={editForm.status} onChange={e => setEditForm(f => ({ ...f, status: e.target.value }))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900">
              <option value="SCHEDULED">Terjadwal</option>
              <option value="COMPLETED">Selesai</option>
            </select>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="rounded-xl border px-3.5 py-2 text-xs font-semibold cursor-pointer">Batal</button>
              <button type="submit" disabled={busy} className="rounded-xl bg-[#5B2ED6] px-4 py-2 text-xs font-bold text-white disabled:opacity-50 cursor-pointer">{busy ? 'Menyimpan…' : 'Simpan'}</button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}

// ── M40: Scholarships CRUD & Budget-Guarded Decisions ───────────────────────
export function ScholarshipSection({
  token,
  schoolId,
  role,
  demo,
  students,
  notify,
}: {
  token: string;
  schoolId: string;
  role: string;
  demo?: boolean;
  students: Array<{ id: string; fullName: string; nis?: string }>;
  notify: NotifyFn;
}) {
  const canManage = isAdminRole(role, demo);
  const [programs, setPrograms] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const [showProgramForm, setShowProgramForm] = useState(false);
  const [showAppForm, setShowAppForm] = useState(false);
  const [progForm, setProgForm] = useState({ name: '', criteria: '', totalBudget: '25000000', academicYear: '2026/2027' });
  const [appForm, setAppForm] = useState({ programId: '', studentId: students[0]?.id || '', requestedAmount: '1500000' });

  const load = useCallback(async () => {
    if (!token || !schoolId || !canManage) return;
    try {
      const j = await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/scholarships`, token);
      const progs = Array.isArray(j.data?.programs) ? j.data.programs : [];
      const apps = Array.isArray(j.data?.applications) ? j.data.applications : [];
      setPrograms(progs);
      setApplications(apps);
      if (progs[0]?.id) setAppForm(f => ({ ...f, programId: f.programId || progs[0].id }));
    } catch {
      // ignore if role lacks access
    }
  }, [token, schoolId, canManage]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!schoolId || (!canManage && programs.length === 0)) return null;

  const handleCreateProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/scholarships/programs`, token, {
        method: 'POST',
        body: JSON.stringify({ ...progForm, totalBudget: Number(progForm.totalBudget) }),
      });
      notify('Program beasiswa berhasil dibuat.');
      setShowProgramForm(false);
      setProgForm({ name: '', criteria: '', totalBudget: '25000000', academicYear: '2026/2027' });
      await load();
    } catch (err: any) {
      notify(err.message || 'Gagal membuat program beasiswa', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateApp = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/scholarships/applications`, token, {
        method: 'POST',
        body: JSON.stringify({ ...appForm, requestedAmount: Number(appForm.requestedAmount) }),
      });
      notify('Pengajuan beasiswa siswa berhasil dicatat.');
      setShowAppForm(false);
      await load();
    } catch (err: any) {
      notify(err.message || 'Gagal mengajukan beasiswa', 'error');
    } finally {
      setBusy(false);
    }
  };

  const decideApplication = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    setBusy(true);
    try {
      await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/scholarships/applications/${encodeURIComponent(id)}`, token, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      notify(status === 'APPROVED' ? 'Beasiswa disetujui & pagu dialokasikan.' : 'Pengajuan beasiswa ditolak.');
      await load();
    } catch (err: any) {
      notify(err.message || 'Gagal memproses keputusan beasiswa', 'error');
    } finally {
      setBusy(false);
    }
  };

  const studentName = (sid: string) => students.find(s => s.id === sid)?.fullName || sid;
  const programName = (pid: string) => programs.find(p => p.id === pid)?.name || pid;

  return (
    <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 sm:p-5 shadow-xs space-y-3.5 dark:border-slate-800 dark:bg-[#141c28]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
            <Award className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">Beasiswa &amp; Bantuan Pendidikan (M40)</h2>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              {programs.length} program aktif · {applications.length} pengajuan siswa dengan penjagaan pagu otomatis.
            </p>
          </div>
        </div>
        {canManage && (
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => setShowProgramForm(v => !v)} className="inline-flex items-center gap-1 rounded-xl bg-[#5B2ED6] px-3 py-1.5 text-xs font-bold text-white cursor-pointer">
              <Plus className="h-3.5 w-3.5" /> Program
            </button>
            <button
              type="button"
              onClick={() => {
                setAppForm(f => ({ ...f, programId: f.programId || programs[0]?.id || '', studentId: f.studentId || students[0]?.id || '' }));
                setShowAppForm(v => !v);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-bold text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-200 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Ajukan Siswa
            </button>
          </div>
        )}
      </div>

      {showProgramForm && (
        <form onSubmit={handleCreateProgram} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-2xl border border-indigo-100 bg-[#FAF9FF] p-3.5 text-xs dark:border-slate-700 dark:bg-slate-900/60">
          <input required minLength={3} value={progForm.name} onChange={e => setProgForm(f => ({ ...f, name: e.target.value }))} placeholder="Nama program beasiswa *" className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
          <input required type="number" min={100000} value={progForm.totalBudget} onChange={e => setProgForm(f => ({ ...f, totalBudget: e.target.value }))} placeholder="Total pagu anggaran (Rp) *" className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
          <input required minLength={4} value={progForm.criteria} onChange={e => setProgForm(f => ({ ...f, criteria: e.target.value }))} placeholder="Kriteria penerima *" className="sm:col-span-2 rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setShowProgramForm(false)} className="rounded-xl border px-3 py-1.5 font-semibold cursor-pointer">Batal</button>
            <button type="submit" disabled={busy} className="rounded-xl bg-[#5B2ED6] px-4 py-1.5 font-bold text-white disabled:opacity-50 cursor-pointer">{busy ? 'Menyimpan…' : 'Simpan Program'}</button>
          </div>
        </form>
      )}

      {showAppForm && (
        <form onSubmit={handleCreateApp} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-2xl border border-indigo-100 bg-[#FAF9FF] p-3.5 text-xs dark:border-slate-700 dark:bg-slate-900/60">
          <select required value={appForm.programId} onChange={e => setAppForm(f => ({ ...f, programId: e.target.value }))} className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
            <option value="">Pilih program *</option>
            {programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select required value={appForm.studentId} onChange={e => setAppForm(f => ({ ...f, studentId: e.target.value }))} className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
            <option value="">Pilih siswa *</option>
            {students.map(s => <option key={s.id} value={s.id}>{s.fullName}</option>)}
          </select>
          <input required type="number" min={50000} value={appForm.requestedAmount} onChange={e => setAppForm(f => ({ ...f, requestedAmount: e.target.value }))} placeholder="Nominal diajukan (Rp) *" className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
          <div className="sm:col-span-3 flex justify-end gap-2">
            <button type="button" onClick={() => setShowAppForm(false)} className="rounded-xl border px-3 py-1.5 font-semibold cursor-pointer">Batal</button>
            <button type="submit" disabled={busy} className="rounded-xl bg-[#5B2ED6] px-4 py-1.5 font-bold text-white disabled:opacity-50 cursor-pointer">{busy ? 'Mengajukan…' : 'Ajukan Beasiswa'}</button>
          </div>
        </form>
      )}

      {programs.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {programs.map(p => {
            const pct = p.totalBudget > 0 ? Math.min(100, Math.round((p.allocatedBudget / p.totalBudget) * 100)) : 0;
            return (
              <div key={p.id} className="rounded-2xl border border-indigo-100/80 bg-[#FAF9FF] p-3 text-xs space-y-1.5 dark:border-slate-800 dark:bg-slate-900/60">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-slate-900 dark:text-white">{p.name}</span>
                  <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300">{p.academicYear}</span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">{p.criteria}</p>
                <div className="flex justify-between text-[11px] font-bold">
                  <span>Teralokasi: {formatRp(p.allocatedBudget)}</span>
                  <span className="text-slate-500">Pagu: {formatRp(p.totalBudget)}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-indigo-100 dark:bg-slate-800">
                  <div className="h-full rounded-full bg-[#5B2ED6]" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {applications.length > 0 && (
        <div className="divide-y divide-indigo-50 dark:divide-slate-800">
          {applications.map(a => (
            <div key={a.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <p className="font-bold text-slate-900 dark:text-white">{studentName(a.studentId)} · {formatRp(a.requestedAmount)}</p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">{programName(a.programId)}</p>
              </div>
              <div className="flex items-center gap-1.5">
                {a.status === 'PENDING' && canManage ? (
                  <>
                    <button type="button" disabled={busy} onClick={() => void decideApplication(a.id, 'APPROVED')} className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer">Setujui</button>
                    <button type="button" disabled={busy} onClick={() => void decideApplication(a.id, 'REJECTED')} className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer">Tolak</button>
                  </>
                ) : (
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${a.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' : a.status === 'REJECTED' ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300' : 'bg-amber-50 text-amber-700'}`}>
                    {a.status === 'APPROVED' ? 'Disetujui' : a.status === 'REJECTED' ? 'Ditolak' : 'Menunggu'}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

// ── M41: Cooperative Store Items & Orders ───────────────────────────────────
export function CooperativeStoreSection({
  token,
  schoolId,
  role,
  demo,
  wallets,
  notify,
}: {
  token: string;
  schoolId: string;
  role: string;
  demo?: boolean;
  wallets: Array<{ studentId: string; studentName?: string }>;
  notify: NotifyFn;
}) {
  const canManage = isAdminRole(role, demo);
  const [items, setItems] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [showOrder, setShowOrder] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [itemForm, setItemForm] = useState({ name: '', sku: '', category: 'BOOK', price: '45000', stock: '20' });
  const [editForm, setEditForm] = useState({ name: '', price: '0', stock: '0' });
  const [orderForm, setOrderForm] = useState({ studentId: wallets[0]?.studentId || '', itemId: '', qty: '1', paymentMethod: 'CASH' as 'CASH' | 'WALLET' });

  const load = useCallback(async () => {
    if (!token || !schoolId || !canManage) return;
    try {
      const [it, ord] = await Promise.all([
        apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/cooperative/items`, token).catch(() => ({ data: [] })),
        canManage
          ? apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/cooperative/orders`, token).catch(() => ({ data: [] }))
          : Promise.resolve({ data: [] }),
      ]);
      const list = Array.isArray(it.data) ? it.data : [];
      setItems(list);
      setOrders(Array.isArray(ord.data) ? ord.data : []);
      if (list[0]?.id) setOrderForm(f => ({ ...f, itemId: f.itemId || list[0].id }));
    } catch {
      // ignore
    }
  }, [token, schoolId, canManage]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!canManage && items.length === 0) return null;

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/cooperative/items`, token, {
        method: 'POST',
        body: JSON.stringify({ ...itemForm, price: Number(itemForm.price), stock: Number(itemForm.stock) }),
      });
      notify(`Barang koperasi "${itemForm.name}" ditambahkan.`);
      setShowAdd(false);
      setItemForm({ name: '', sku: '', category: 'BOOK', price: '45000', stock: '20' });
      await load();
    } catch (err: any) {
      notify(err.message || 'Gagal menambah barang koperasi', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleEditItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    setBusy(true);
    try {
      await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/cooperative/items/${encodeURIComponent(editingItem.id)}`, token, {
        method: 'PATCH',
        body: JSON.stringify({ name: editForm.name, price: Number(editForm.price), stock: Number(editForm.stock) }),
      });
      notify('Data barang koperasi diperbarui.');
      setEditingItem(null);
      await load();
    } catch (err: any) {
      notify(err.message || 'Gagal memperbarui barang koperasi', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/cooperative/orders`, token, {
        method: 'POST',
        body: JSON.stringify({
          studentId: orderForm.studentId,
          paymentMethod: orderForm.paymentMethod,
          items: [{ itemId: orderForm.itemId, qty: Number(orderForm.qty) || 1 }],
        }),
      });
      notify('Pesanan koperasi tercatat & stok diperbarui.');
      setShowOrder(false);
      await load();
    } catch (err: any) {
      notify(err.message || 'Gagal mencatat pesanan koperasi', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 sm:p-5 shadow-xs space-y-3.5 dark:border-slate-800 dark:bg-[#141c28]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <ShoppingBag className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-[#1E164B] dark:text-white">Koperasi &amp; Toko Sekolah (M41)</h2>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">{items.length} barang tersedia · {orders.length} pesanan tercatat</p>
          </div>
        </div>
        {canManage && (
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => setShowAdd(v => !v)} className="inline-flex items-center gap-1 rounded-xl bg-[#5B2ED6] px-3 py-1.5 text-xs font-bold text-white cursor-pointer">
              <Plus className="h-3.5 w-3.5" /> Barang
            </button>
            <button
              type="button"
              onClick={() => {
                setOrderForm(f => ({ ...f, studentId: f.studentId || wallets[0]?.studentId || '', itemId: f.itemId || items[0]?.id || '' }));
                setShowOrder(v => !v);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 cursor-pointer"
            >
              <ShoppingBag className="h-3.5 w-3.5" /> Catat Pesanan
            </button>
          </div>
        )}
      </div>

      {showAdd && (
        <form onSubmit={handleAddItem} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-2xl border border-indigo-100 bg-[#FAF9FF] p-3.5 text-xs dark:border-slate-700 dark:bg-slate-900/60">
          <input required value={itemForm.name} onChange={e => setItemForm(f => ({ ...f, name: e.target.value }))} placeholder="Nama barang *" className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
          <input required value={itemForm.sku} onChange={e => setItemForm(f => ({ ...f, sku: e.target.value }))} placeholder="SKU (mis. SER-01) *" className="rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono dark:border-slate-700 dark:bg-slate-800" />
          <select value={itemForm.category} onChange={e => setItemForm(f => ({ ...f, category: e.target.value }))} className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
            <option value="UNIFORM">Seragam</option>
            <option value="BOOK">Buku</option>
            <option value="STATIONERY">Alat Tulis</option>
          </select>
          <input required type="number" min={500} value={itemForm.price} onChange={e => setItemForm(f => ({ ...f, price: e.target.value }))} placeholder="Harga (Rp) *" className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
          <input required type="number" min={0} value={itemForm.stock} onChange={e => setItemForm(f => ({ ...f, stock: e.target.value }))} placeholder="Stok awal *" className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
          <div className="flex justify-end gap-2 items-center">
            <button type="button" onClick={() => setShowAdd(false)} className="rounded-xl border px-3 py-2 font-semibold cursor-pointer">Batal</button>
            <button type="submit" disabled={busy} className="rounded-xl bg-[#5B2ED6] px-4 py-2 font-bold text-white disabled:opacity-50 cursor-pointer">Simpan</button>
          </div>
        </form>
      )}

      {showOrder && (
        <form onSubmit={handleCreateOrder} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5 text-xs dark:border-emerald-900 dark:bg-emerald-950/25">
          <select required value={orderForm.studentId} onChange={e => setOrderForm(f => ({ ...f, studentId: e.target.value }))} className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
            <option value="">Pilih siswa *</option>
            {wallets.map(w => <option key={w.studentId} value={w.studentId}>{w.studentName || w.studentId}</option>)}
          </select>
          <select required value={orderForm.itemId} onChange={e => setOrderForm(f => ({ ...f, itemId: e.target.value }))} className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
            <option value="">Pilih barang *</option>
            {items.map(i => <option key={i.id} value={i.id}>{i.name} (Stok {i.stock})</option>)}
          </select>
          <input required type="number" min={1} value={orderForm.qty} onChange={e => setOrderForm(f => ({ ...f, qty: e.target.value }))} placeholder="Qty *" className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
          <select value={orderForm.paymentMethod} onChange={e => setOrderForm(f => ({ ...f, paymentMethod: e.target.value as 'CASH' | 'WALLET' }))} className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
            <option value="CASH">Tunai (Kasir)</option>
            {demo && <option value="WALLET">Dompet Siswa (Demo)</option>}
          </select>
          <div className="sm:col-span-4 flex justify-end gap-2">
            <button type="button" onClick={() => setShowOrder(false)} className="rounded-xl border px-3 py-1.5 font-semibold cursor-pointer">Batal</button>
            <button type="submit" disabled={busy} className="rounded-xl bg-emerald-700 px-4 py-1.5 font-bold text-white disabled:opacity-50 cursor-pointer">Catat Transaksi</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {items.map(item => (
          <div key={item.id} className="rounded-2xl border border-indigo-100/80 bg-[#FAF9FF] p-3 text-xs flex items-center justify-between gap-2 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="min-w-0">
              <p className="font-extrabold text-slate-900 dark:text-white truncate">{item.name}</p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                <span className="font-mono">{item.sku}</span> · {formatRp(item.price)} · Stok <strong>{item.stock}</strong>
              </p>
            </div>
            {canManage && (
              <button
                type="button"
                onClick={() => {
                  setEditingItem(item);
                  setEditForm({ name: item.name, price: String(item.price), stock: String(item.stock) });
                }}
                className="shrink-0 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-bold text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300 cursor-pointer"
              >
                Edit
              </button>
            )}
          </div>
        ))}
      </div>

      {orders.length > 0 && (
        <div className="pt-2 border-t border-indigo-50 dark:border-slate-800 space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Transaksi Koperasi Terbaru</p>
          {orders.slice(0, 5).map(o => (
            <div key={o.id} className="flex items-center justify-between gap-2 text-xs py-1">
              <span className="truncate text-slate-700 dark:text-slate-300">
                {(o.items || []).map((l: any) => `${l.name} ×${l.qty}`).join(', ')}
              </span>
              <span className="shrink-0 font-extrabold text-emerald-700 dark:text-emerald-400">
                {formatRp(o.totalAmount)} ({o.paymentMethod})
              </span>
            </div>
          ))}
        </div>
      )}

      {editingItem && (
        <div role="dialog" aria-modal="true" aria-label="Edit Barang Koperasi" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form onSubmit={handleEditItem} className="w-full max-w-sm rounded-2xl border border-indigo-100 bg-white p-5 space-y-3 shadow-2xl dark:border-slate-700 dark:bg-[#141c28]">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Edit Barang Koperasi</h3>
            <input required value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} placeholder="Nama barang" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900" />
            <div className="grid grid-cols-2 gap-2.5">
              <input required type="number" min={500} value={editForm.price} onChange={e => setEditForm(f => ({ ...f, price: e.target.value }))} placeholder="Harga" className="rounded-xl border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900" />
              <input required type="number" min={0} value={editForm.stock} onChange={e => setEditForm(f => ({ ...f, stock: e.target.value }))} placeholder="Stok" className="rounded-xl border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingItem(null)} className="rounded-xl border px-3.5 py-2 text-xs font-semibold cursor-pointer">Batal</button>
              <button type="submit" disabled={busy} className="rounded-xl bg-[#5B2ED6] px-4 py-2 text-xs font-bold text-white disabled:opacity-50 cursor-pointer">Simpan</button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}

// ── M48: Early Warning Signals Intervention ─────────────────────────────────
export function EarlyWarningSection({
  token,
  schoolId,
  notify,
}: {
  token: string;
  schoolId: string;
  notify?: NotifyFn;
}) {
  const [signals, setSignals] = useState<any[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token || !schoolId) return;
    try {
      const j = await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/early-warning`, token);
      setSignals(Array.isArray(j.data) ? j.data : []);
    } catch {
      // ignore
    }
  }, [token, schoolId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!schoolId || signals.length === 0) return null;

  const updateSignal = async (sig: any, status: 'ACTIVE' | 'INTERVENED') => {
    setBusyId(sig.id);
    try {
      await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/early-warning/${encodeURIComponent(sig.id)}`, token, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      const msg = status === 'INTERVENED' ? 'Peringatan dini ditandai sudah ditindaklanjuti.' : 'Sinyal peringatan dini diaktifkan kembali.';
      if (notify) notify(msg);
      else setFeedback(msg);
      await load();
    } catch (err: any) {
      if (notify) notify(err.message || 'Gagal memperbarui status peringatan dini', 'error');
      else setFeedback(err.message || 'Gagal memperbarui status peringatan dini');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="rounded-3xl border border-amber-200/80 bg-white p-4 sm:p-5 shadow-xs space-y-3 dark:border-amber-900/50 dark:bg-[#141c28]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">Sistem Peringatan Dini Siswa (M48)</h2>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">Tindak lanjuti siswa berisiko kehadiran, akademik, atau pembayaran.</p>
          </div>
        </div>
        <button type="button" onClick={() => void load()} className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300 cursor-pointer">
          <RefreshCw className="h-3.5 w-3.5" /> Muat Ulang
        </button>
      </div>
      {feedback && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">{feedback}</p>}
      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {signals.map(sig => (
          <div key={sig.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-extrabold text-slate-900 dark:text-white">{sig.studentName || sig.studentId}</span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${sig.riskLevel === 'HIGH' ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300' : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'}`}>
                  Risiko {sig.riskLevel || 'MEDIUM'}
                </span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${sig.status === 'INTERVENED' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'}`}>
                  {sig.status === 'INTERVENED' ? 'Ditindaklanjuti' : 'Aktif'}
                </span>
              </div>
              <p className="mt-0.5 text-slate-600 dark:text-slate-300">{sig.reason}</p>
            </div>
            <button
              type="button"
              disabled={busyId === sig.id}
              onClick={() => void updateSignal(sig, sig.status === 'INTERVENED' ? 'ACTIVE' : 'INTERVENED')}
              className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer disabled:opacity-50 ${
                sig.status === 'INTERVENED'
                  ? 'border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                  : 'bg-[#5B2ED6] text-white hover:bg-[#4B21C2]'
              }`}
            >
              {sig.status === 'INTERVENED' ? 'Aktifkan Ulang' : 'Tindak Lanjuti'}
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

// ── M30: Automation Workflow Rules ──────────────────────────────────────────
export function AutomationRulesSection({
  token,
  schoolId,
  role,
  demo,
  notify,
}: {
  token: string;
  schoolId: string;
  role: string;
  demo?: boolean;
  notify: NotifyFn;
}) {
  const canManage = isAdminRole(role, demo);
  const [rules, setRules] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const [trigger, setTrigger] = useState<'STUDENT_ABSENT' | 'INVOICE_OVERDUE' | 'GRADE_SUBMITTED' | 'CBT_COMPLETED'>('STUDENT_ABSENT');
  const [action, setAction] = useState<'SEND_WHATSAPP' | 'NOTIFY_HOMEROOM' | 'FLAG_EARLY_WARNING'>('NOTIFY_HOMEROOM');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token || !schoolId || !canManage) return;
    try {
      const j = await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/automation/rules`, token);
      setRules(Array.isArray(j.data) ? j.data : []);
    } catch {
      // ignore
    }
  }, [token, schoolId, canManage]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!canManage || !schoolId) return null;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/automation/rules`, token, {
        method: 'POST',
        body: JSON.stringify({ eventTrigger: trigger, action, isActive: true }),
      });
      notify('Aturan otomasi workflow berhasil ditambahkan.');
      await load();
    } catch (err: any) {
      notify(err.message || 'Gagal menambah aturan otomasi', 'error');
    } finally {
      setBusy(false);
    }
  };

  const toggleRule = async (r: any) => {
    setBusy(true);
    try {
      await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/automation/rules/${encodeURIComponent(r.id)}`, token, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !r.isActive }),
      });
      notify(`Aturan otomasi ${!r.isActive ? 'diaktifkan' : 'dinonaktifkan'}.`);
      await load();
    } catch (err: any) {
      notify(err.message || 'Gagal mengubah aturan', 'error');
    } finally {
      setBusy(false);
    }
  };

  const removeRule = async (id: string) => {
    setConfirmDeleteId(null);
    setBusy(true);
    try {
      await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/automation/rules/${encodeURIComponent(id)}`, token, {
        method: 'DELETE',
      });
      notify('Aturan otomasi dihapus.');
      await load();
    } catch (err: any) {
      notify(err.message || 'Gagal menghapus aturan', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 sm:p-5 shadow-xs space-y-3 dark:border-slate-800 dark:bg-[#141c28]">
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
          <Workflow className="h-4 w-4" />
        </div>
        <div>
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">Otomasi Alur Kerja Sekolah (M30)</h2>
          <p className="text-[11px] text-slate-600 dark:text-slate-400">Aktifkan pemicu notifikasi otomatis saat absensi, tagihan, atau ujian berlangsung.</p>
        </div>
      </div>

      <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
        <select value={trigger} onChange={e => setTrigger(e.target.value as any)} className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
          <option value="STUDENT_ABSENT">Saat Siswa Absen</option>
          <option value="INVOICE_OVERDUE">Saat Tagihan Jatuh Tempo</option>
          <option value="GRADE_SUBMITTED">Saat Nilai Disimpan</option>
          <option value="CBT_COMPLETED">Saat Ujian CBT Selesai</option>
        </select>
        <select value={action} onChange={e => setAction(e.target.value as any)} className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
          <option value="NOTIFY_HOMEROOM">Notifikasi Wali Kelas</option>
          <option value="SEND_WHATSAPP">Kirim WhatsApp Wali</option>
          <option value="FLAG_EARLY_WARNING">Tandai Peringatan Dini</option>
        </select>
        <button type="submit" disabled={busy} className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#5B2ED6] px-4 py-2 font-bold text-white disabled:opacity-50 cursor-pointer">
          <Plus className="h-3.5 w-3.5" /> Tambah Aturan
        </button>
      </form>

      <div className="divide-y divide-indigo-50 dark:divide-slate-800">
        {rules.map(r => (
          <div key={r.id} className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-bold text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">{r.eventTrigger}</span>
              <span className="text-slate-400">→</span>
              <span className="rounded bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">{r.action}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => void toggleRule(r)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer ${r.isActive ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}`}
              >
                {r.isActive ? 'Aktif' : 'Nonaktif'}
              </button>
              {confirmDeleteId === r.id ? (
                <>
                  <button type="button" onClick={() => void removeRule(r.id)} className="rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-bold text-white cursor-pointer">Hapus</button>
                  <button type="button" onClick={() => setConfirmDeleteId(null)} className="rounded-lg border px-2 py-1 text-[11px] cursor-pointer">Batal</button>
                </>
              ) : (
                <button type="button" onClick={() => setConfirmDeleteId(r.id)} className="rounded-lg p-1 text-slate-400 hover:text-rose-600 cursor-pointer" title="Hapus aturan">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ── M31 (Adaptive), M32 (Portfolio), M33 (PBL STEM) ─────────────────────────
export function LearningInnovationSection({
  token,
  schoolId,
  role,
  demo,
  classrooms,
  subjects,
  notify,
}: {
  token: string;
  schoolId: string;
  role: string;
  demo?: boolean;
  classrooms: Array<{ id: string; name: string }>;
  subjects: Array<{ id: string; name: string }>;
  notify: NotifyFn;
}) {
  const canEdit = isEducatorRole(role, demo);
  const canVerify = isAdminRole(role, demo);
  const [open, setOpen] = useState(false);
  const [sub, setSub] = useState<'adaptive' | 'portfolio' | 'pbl'>('adaptive');
  const [skills, setSkills] = useState<any[]>([]);
  const [artifacts, setArtifacts] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [students, setStudents] = useState<Array<{ id: string; fullName: string }>>([]);
  const [busy, setBusy] = useState(false);

  const [skillForm, setSkillForm] = useState({ studentId: '', subjectId: subjects[0]?.id || '', skillName: '', masteryLevel: '75', recommendedRemediation: '' });
  const [portForm, setPortForm] = useState({ studentId: '', title: '', category: 'PROJECT' as 'PROJECT' | 'COMPETITION' | 'CREATIVE', description: '' });
  const [pblForm, setPblForm] = useState({ classroomId: classrooms[0]?.id || '', title: '', theme: 'P5_REKAYASA_TEKNOLOGI' as 'P5_KEWIRAUSAHAAN' | 'P5_REKAYASA_TEKNOLOGI' | 'P5_BHINNEKA_TUNGGAL_IKA', teamName: '', progressPercent: '25' });

  const load = useCallback(async () => {
    if (!token || !schoolId || !open || !canEdit) return;
    try {
      const [sk, pf, pb, st] = await Promise.all([
        apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/adaptive/skills`, token).catch(() => ({ data: [] })),
        canVerify
          ? apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/portfolio/artifacts`, token).catch(() => ({ data: [] }))
          : Promise.resolve({ data: [] }),
        apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/pbl/projects`, token).catch(() => ({ data: [] })),
        apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/students`, token).catch(() => ({ data: [] })),
      ]);
      setSkills(Array.isArray(sk.data) ? sk.data : []);
      setArtifacts(Array.isArray(pf.data) ? pf.data : []);
      setProjects(Array.isArray(pb.data) ? pb.data : []);
      const stList = Array.isArray(st.data) ? st.data : [];
      setStudents(stList);
      if (stList[0]?.id) {
        setSkillForm(f => ({ ...f, studentId: f.studentId || stList[0].id, subjectId: f.subjectId || subjects[0]?.id || '' }));
        setPortForm(f => ({ ...f, studentId: f.studentId || stList[0].id }));
      }
    } catch {
      // ignore
    }
  }, [token, schoolId, open, canEdit, canVerify, subjects]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!canEdit || !schoolId) return null;

  const createSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/adaptive/skills`, token, {
        method: 'POST',
        body: JSON.stringify({ ...skillForm, masteryLevel: Number(skillForm.masteryLevel) }),
      });
      notify('Keterampilan adaptif siswa berhasil dicatat.');
      setSkillForm(f => ({ ...f, skillName: '', recommendedRemediation: '' }));
      await load();
    } catch (err: any) {
      notify(err.message || 'Gagal mencatat keterampilan', 'error');
    } finally {
      setBusy(false);
    }
  };

  const bumpSkill = async (s: any) => {
    setBusy(true);
    try {
      const next = Math.min(100, Number(s.masteryLevel || 0) + 10);
      await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/adaptive/skills/${encodeURIComponent(s.id)}`, token, {
        method: 'PATCH',
        body: JSON.stringify({ masteryLevel: next }),
      });
      notify(`Penguasaan diperbarui menjadi ${next}%.`);
      await load();
    } catch (err: any) {
      notify(err.message || 'Gagal memperbarui penguasaan', 'error');
    } finally {
      setBusy(false);
    }
  };

  const createPortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/portfolio/artifacts`, token, {
        method: 'POST',
        body: JSON.stringify(portForm),
      });
      notify('Karya portofolio siswa berhasil dicatat.');
      setPortForm(f => ({ ...f, title: '', description: '' }));
      await load();
    } catch (err: any) {
      notify(err.message || 'Gagal mencatat portofolio', 'error');
    } finally {
      setBusy(false);
    }
  };

  const toggleVerifyPortfolio = async (p: any) => {
    setBusy(true);
    try {
      const next = p.verificationStatus === 'VERIFIED' ? 'UNVERIFIED' : 'VERIFIED';
      await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/portfolio/artifacts/${encodeURIComponent(p.id)}`, token, {
        method: 'PATCH',
        body: JSON.stringify({ verificationStatus: next }),
      });
      notify(next === 'VERIFIED' ? 'Portofolio diverifikasi.' : 'Verifikasi portofolio dicabut.');
      await load();
    } catch (err: any) {
      notify(err.message || 'Gagal memperbarui verifikasi', 'error');
    } finally {
      setBusy(false);
    }
  };

  const createPbl = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/pbl/projects`, token, {
        method: 'POST',
        body: JSON.stringify({ ...pblForm, classroomId: pblForm.classroomId || classrooms[0]?.id || '', progressPercent: Number(pblForm.progressPercent) }),
      });
      notify('Proyek PBL / P5 berhasil ditambahkan.');
      setPblForm(f => ({ ...f, title: '', teamName: '' }));
      await load();
    } catch (err: any) {
      notify(err.message || 'Gagal membuat proyek PBL', 'error');
    } finally {
      setBusy(false);
    }
  };

  const bumpPbl = async (p: any) => {
    setBusy(true);
    try {
      const next = Math.min(100, Number(p.progressPercent || 0) + 20);
      await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/pbl/projects/${encodeURIComponent(p.id)}`, token, {
        method: 'PATCH',
        body: JSON.stringify({ progressPercent: next, ...(next === 100 ? { finalScore: p.finalScore ?? 90 } : {}) }),
      });
      notify(`Progres proyek diperbarui menjadi ${next}%.`);
      await load();
    } catch (err: any) {
      notify(err.message || 'Gagal memperbarui proyek PBL', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 sm:p-5 shadow-xs space-y-3 dark:border-slate-800 dark:bg-[#141c28]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-[#5B2ED6] dark:bg-indigo-950/60 dark:text-indigo-300">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">Inovasi Belajar: Adaptif, Portofolio &amp; PBL P5 (M31–M33)</h2>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">Kelola penguasaan keterampilan, verifikasi karya siswa, dan progres proyek P5.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpen(v => !v)}
          className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-bold text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-200 cursor-pointer"
        >
          {open ? 'Sembunyikan' : 'Buka Panel M31–M33'}
        </button>
      </div>

      {open && (
        <div className="space-y-3 pt-1">
          <div className="flex flex-wrap gap-1.5">
            {([
              ['adaptive', `Adaptif M31 (${skills.length})`],
              ['portfolio', `Portofolio M32 (${artifacts.length})`],
              ['pbl', `Proyek PBL M33 (${projects.length})`],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSub(id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${sub === id ? 'bg-[#5B2ED6] text-white' : 'border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'}`}
              >
                {label}
              </button>
            ))}
          </div>

          {sub === 'adaptive' && (
            <div className="space-y-3">
              <form onSubmit={createSkill} className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-2xl border border-indigo-100 bg-[#FAF9FF] p-3 text-xs dark:border-slate-700 dark:bg-slate-900/60">
                <select required value={skillForm.studentId} onChange={e => setSkillForm(f => ({ ...f, studentId: e.target.value }))} className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
                  <option value="">Pilih siswa *</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.fullName}</option>)}
                </select>
                <select required value={skillForm.subjectId} onChange={e => setSkillForm(f => ({ ...f, subjectId: e.target.value }))} className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
                  <option value="">Pilih mapel *</option>
                  {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <input required value={skillForm.skillName} onChange={e => setSkillForm(f => ({ ...f, skillName: e.target.value }))} placeholder="Kompetensi / Skill *" className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
                <input required type="number" min={0} max={100} value={skillForm.masteryLevel} onChange={e => setSkillForm(f => ({ ...f, masteryLevel: e.target.value }))} placeholder="Penguasaan (0-100)" className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
                <input required value={skillForm.recommendedRemediation} onChange={e => setSkillForm(f => ({ ...f, recommendedRemediation: e.target.value }))} placeholder="Rekomendasi tindak lanjut *" className="sm:col-span-2 rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
                <div className="sm:col-span-2 flex justify-end">
                  <button type="submit" disabled={busy} className="rounded-xl bg-[#5B2ED6] px-4 py-1.5 font-bold text-white disabled:opacity-50 cursor-pointer">Catat Skill</button>
                </div>
              </form>
              <div className="space-y-2">
                {skills.map(s => (
                  <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-100/80 p-3 text-xs dark:border-slate-800">
                    <div>
                      <p className="font-extrabold text-slate-900 dark:text-white">{s.skillName} · {s.masteryLevel}%</p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">{s.recommendedRemediation}</p>
                    </div>
                    <button type="button" disabled={busy || s.masteryLevel >= 100} onClick={() => void bumpSkill(s)} className="rounded-lg border border-indigo-200 px-2.5 py-1 text-[11px] font-bold text-indigo-700 disabled:opacity-40 cursor-pointer">+10% Penguasaan</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {sub === 'portfolio' && (
            <div className="space-y-3">
              {canVerify && (
                <form onSubmit={createPortfolio} className="grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-2xl border border-indigo-100 bg-[#FAF9FF] p-3 text-xs dark:border-slate-700 dark:bg-slate-900/60">
                  <select required value={portForm.studentId} onChange={e => setPortForm(f => ({ ...f, studentId: e.target.value }))} className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
                    <option value="">Pilih siswa *</option>
                    {students.map(s => <option key={s.id} value={s.id}>{s.fullName}</option>)}
                  </select>
                  <input required value={portForm.title} onChange={e => setPortForm(f => ({ ...f, title: e.target.value }))} placeholder="Judul karya *" className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
                  <select value={portForm.category} onChange={e => setPortForm(f => ({ ...f, category: e.target.value as any }))} className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
                    <option value="PROJECT">Proyek</option>
                    <option value="COMPETITION">Lomba</option>
                    <option value="CREATIVE">Kreatif</option>
                  </select>
                  <input required minLength={4} value={portForm.description} onChange={e => setPortForm(f => ({ ...f, description: e.target.value }))} placeholder="Deskripsi karya *" className="sm:col-span-2 rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
                  <button type="submit" disabled={busy} className="rounded-xl bg-[#5B2ED6] px-4 py-2 font-bold text-white disabled:opacity-50 cursor-pointer">Catat Karya</button>
                </form>
              )}
              <div className="space-y-2">
                {artifacts.map(p => (
                  <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-100/80 p-3 text-xs dark:border-slate-800">
                    <div>
                      <p className="font-extrabold text-slate-900 dark:text-white">{p.title} <span className="text-[10px] font-semibold text-indigo-600">({p.category})</span></p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">{p.description}</p>
                    </div>
                    {canVerify ? (
                      <button type="button" disabled={busy} onClick={() => void toggleVerifyPortfolio(p)} className={`rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer ${p.verificationStatus === 'VERIFIED' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-[#5B2ED6] text-white'}`}>
                        {p.verificationStatus === 'VERIFIED' ? 'Terverifikasi ✓' : 'Verifikasi'}
                      </button>
                    ) : (
                      <span className="text-[11px] font-bold">{p.verificationStatus}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {sub === 'pbl' && (
            <div className="space-y-3">
              <form onSubmit={createPbl} className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-2xl border border-indigo-100 bg-[#FAF9FF] p-3 text-xs dark:border-slate-700 dark:bg-slate-900/60">
                <select required value={pblForm.classroomId} onChange={e => setPblForm(f => ({ ...f, classroomId: e.target.value }))} className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
                  <option value="">Pilih kelas *</option>
                  {classrooms.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <select value={pblForm.theme} onChange={e => setPblForm(f => ({ ...f, theme: e.target.value as any }))} className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
                  <option value="P5_REKAYASA_TEKNOLOGI">P5 Rekayasa &amp; Teknologi</option>
                  <option value="P5_KEWIRAUSAHAAN">P5 Kewirausahaan</option>
                  <option value="P5_BHINNEKA_TUNGGAL_IKA">P5 Bhinneka Tunggal Ika</option>
                </select>
                <input required minLength={3} value={pblForm.title} onChange={e => setPblForm(f => ({ ...f, title: e.target.value }))} placeholder="Judul proyek PBL *" className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
                <input required minLength={2} value={pblForm.teamName} onChange={e => setPblForm(f => ({ ...f, teamName: e.target.value }))} placeholder="Nama kelompok *" className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
                <div className="sm:col-span-2 flex justify-end">
                  <button type="submit" disabled={busy} className="inline-flex items-center gap-1 rounded-xl bg-[#5B2ED6] px-4 py-1.5 font-bold text-white disabled:opacity-50 cursor-pointer">
                    <FolderKanban className="h-3.5 w-3.5" /> Tambah Proyek
                  </button>
                </div>
              </form>
              <div className="space-y-2">
                {projects.map(p => (
                  <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-100/80 p-3 text-xs dark:border-slate-800">
                    <div>
                      <p className="font-extrabold text-slate-900 dark:text-white">{p.title} · {p.progressPercent}%</p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">Tim {p.teamName} · {p.theme} {p.finalScore !== undefined ? `· Nilai ${p.finalScore}` : ''}</p>
                    </div>
                    <button type="button" disabled={busy || p.progressPercent >= 100} onClick={() => void bumpPbl(p)} className="rounded-lg border border-indigo-200 px-2.5 py-1 text-[11px] font-bold text-indigo-700 disabled:opacity-40 cursor-pointer">+20% Progres</button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

// ── M34: Teacher CPD Training Records ───────────────────────────────────────
export function TeacherTrainingCpdSection({
  token,
  schoolId,
  role,
  demo,
  employees,
  notify,
}: {
  token: string;
  schoolId: string;
  role: string;
  demo?: boolean;
  employees: Array<{ id: string; fullName?: string; name?: string }>;
  notify: NotifyFn;
}) {
  const canManage = isAdminRole(role, demo);
  const [records, setRecords] = useState<any[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    teacherId: employees[0]?.id || 'usr_teacher_1',
    title: '',
    provider: '',
    cpdHours: '16',
    completionDate: new Date().toISOString().slice(0, 10),
    certificateNumber: '',
  });

  const load = useCallback(async () => {
    if (!token || !schoolId || !canManage) return;
    try {
      const j = await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/training/records`, token);
      setRecords(Array.isArray(j.data) ? j.data : []);
    } catch {
      // ignore
    }
  }, [token, schoolId, canManage]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!canManage && records.length === 0) return null;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/training/records`, token, {
        method: 'POST',
        body: JSON.stringify({ ...form, cpdHours: Number(form.cpdHours) }),
      });
      notify('Catatan pelatihan CPD guru berhasil disimpan.');
      setShowAdd(false);
      setForm(f => ({ ...f, title: '', provider: '', certificateNumber: '' }));
      await load();
    } catch (err: any) {
      notify(err.message || 'Gagal mencatat pelatihan guru', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 sm:p-5 shadow-xs space-y-3 dark:border-slate-800 dark:bg-[#141c28]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
            <BookOpen className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">Pengembangan &amp; Pelatihan Guru CPD (M34)</h2>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">{records.length} sertifikat pelatihan kompetensi tercatat.</p>
          </div>
        </div>
        {canManage && (
          <button type="button" onClick={() => setShowAdd(v => !v)} className="inline-flex items-center gap-1 rounded-xl bg-[#5B2ED6] px-3 py-1.5 text-xs font-bold text-white cursor-pointer">
            <Plus className="h-3.5 w-3.5" /> Catat Pelatihan
          </button>
        )}
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-2xl border border-indigo-100 bg-[#FAF9FF] p-3.5 text-xs dark:border-slate-700 dark:bg-slate-900/60">
          <select value={form.teacherId} onChange={e => setForm(f => ({ ...f, teacherId: e.target.value }))} className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
            {employees.length > 0 ? employees.map(emp => <option key={emp.id} value={emp.id}>{emp.fullName || emp.name || emp.id}</option>) : <option value="usr_teacher_1">Guru Unit</option>}
          </select>
          <input required minLength={3} value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Judul pelatihan *" className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
          <input required minLength={2} value={form.provider} onChange={e => setForm(f => ({ ...f, provider: e.target.value }))} placeholder="Penyelenggara *" className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
          <input required type="number" min={1} max={1000} value={form.cpdHours} onChange={e => setForm(f => ({ ...f, cpdHours: e.target.value }))} placeholder="Jam JP *" className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
          <input required type="date" value={form.completionDate} onChange={e => setForm(f => ({ ...f, completionDate: e.target.value }))} className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
          <input required minLength={3} value={form.certificateNumber} onChange={e => setForm(f => ({ ...f, certificateNumber: e.target.value }))} placeholder="No. Sertifikat *" className="rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono dark:border-slate-700 dark:bg-slate-800" />
          <div className="sm:col-span-3 flex justify-end gap-2">
            <button type="button" onClick={() => setShowAdd(false)} className="rounded-xl border px-3 py-1.5 font-semibold cursor-pointer">Batal</button>
            <button type="submit" disabled={busy} className="rounded-xl bg-[#5B2ED6] px-4 py-1.5 font-bold text-white disabled:opacity-50 cursor-pointer">Simpan Sertifikat</button>
          </div>
        </form>
      )}

      {records.length > 0 && (
        <div className="divide-y divide-indigo-50 dark:divide-slate-800">
          {records.map(r => (
            <div key={r.id} className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-extrabold text-slate-900 dark:text-white">{r.title}</p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">{r.provider} · {r.cpdHours} JP · Selesai {r.completionDate}</p>
              </div>
              <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">{r.certificateNumber}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

// ── M39: Alumni Opt-In Directory & Consent Revocation ───────────────────────
export function AlumniDirectorySection({
  token,
  schoolId,
  canManage,
  notify,
}: {
  token: string;
  schoolId: string;
  canManage: boolean;
  notify: NotifyFn;
}) {
  const [open, setOpen] = useState(false);
  const [alumni, setAlumni] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', graduationYear: '2024', currentProfession: '', company: '', canMentor: true });

  const load = useCallback(async () => {
    if (!token || !schoolId || !open || !canManage) return;
    try {
      const j = await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/alumni`, token);
      setAlumni(Array.isArray(j.data) ? j.data : []);
    } catch {
      // ignore
    }
  }, [token, schoolId, open, canManage]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!canManage || !schoolId) return null;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/alumni`, token, {
        method: 'POST',
        body: JSON.stringify({ ...form, graduationYear: Number(form.graduationYear) }),
      });
      notify(`Data alumni "${form.name}" berhasil ditambahkan.`);
      setForm({ name: '', graduationYear: '2024', currentProfession: '', company: '', canMentor: true });
      await load();
    } catch (err: any) {
      notify(err.message || 'Gagal menambah data alumni', 'error');
    } finally {
      setBusy(false);
    }
  };

  const toggleMentor = async (a: any) => {
    setBusy(true);
    try {
      await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/alumni/${encodeURIComponent(a.id)}`, token, {
        method: 'PATCH',
        body: JSON.stringify({ canMentor: !a.canMentor }),
      });
      notify(`Status mentor ${a.name} diperbarui.`);
      await load();
    } catch (err: any) {
      notify(err.message || 'Gagal memperbarui status mentor', 'error');
    } finally {
      setBusy(false);
    }
  };

  const removeAlumni = async (id: string) => {
    setConfirmRemoveId(null);
    setBusy(true);
    try {
      await apiJson(`/api/v1/schools/${encodeURIComponent(schoolId)}/alumni/${encodeURIComponent(id)}`, token, {
        method: 'DELETE',
      });
      notify('Data alumni dihapus sesuai pencabutan persetujuan.');
      await load();
    } catch (err: any) {
      notify(err.message || 'Gagal menghapus alumni', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 sm:p-5 shadow-xs space-y-3 dark:border-slate-800 dark:bg-[#141c28]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
            <GraduationCap className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">Jaringan Alumni &amp; Mentor (M39)</h2>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">Kelola opt-in alumni, ketersediaan mentoring, dan pencabutan persetujuan data.</p>
          </div>
        </div>
        <button type="button" onClick={() => setOpen(v => !v)} className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-bold text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-200 cursor-pointer">
          {open ? 'Tutup Direktori' : 'Buka Direktori Alumni'}
        </button>
      </div>

      {open && (
        <div className="space-y-3">
          <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 rounded-2xl border border-indigo-100 bg-[#FAF9FF] p-3 text-xs dark:border-slate-700 dark:bg-slate-900/60">
            <input required minLength={2} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Nama alumni *" className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
            <input required type="number" min={1950} max={2100} value={form.graduationYear} onChange={e => setForm(f => ({ ...f, graduationYear: e.target.value }))} placeholder="Angkatan *" className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
            <input required minLength={2} value={form.currentProfession} onChange={e => setForm(f => ({ ...f, currentProfession: e.target.value }))} placeholder="Profesi *" className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
            <input value={form.company} onChange={e => setForm(f => ({ ...f, company: e.target.value }))} placeholder="Instansi / Perusahaan" className="rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
            <button type="submit" disabled={busy} className="rounded-xl bg-[#5B2ED6] px-4 py-2 font-bold text-white disabled:opacity-50 cursor-pointer">Tambah Alumni</button>
          </form>

          <div className="divide-y divide-indigo-50 dark:divide-slate-800">
            {alumni.map(a => (
              <div key={a.id} className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-extrabold text-slate-900 dark:text-white">{a.name} <span className="font-normal text-slate-500">· Lulus {a.graduationYear}</span></p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">{a.currentProfession} {a.company && a.company !== '-' ? `di ${a.company}` : ''}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void toggleMentor(a)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer ${a.canMentor ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300' : 'border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'}`}
                  >
                    <UserCheck className="h-3 w-3" /> {a.canMentor ? 'Siap Mentor' : 'Non-Mentor'}
                  </button>
                  {confirmRemoveId === a.id ? (
                    <>
                      <button type="button" onClick={() => void removeAlumni(a.id)} className="rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-bold text-white cursor-pointer">Hapus</button>
                      <button type="button" onClick={() => setConfirmRemoveId(null)} className="rounded-lg border px-2 py-1 text-[11px] cursor-pointer">Batal</button>
                    </>
                  ) : (
                    <button type="button" onClick={() => setConfirmRemoveId(a.id)} className="rounded-lg p-1 text-slate-400 hover:text-rose-600 cursor-pointer" title="Hapus alumni">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export { CheckCircle2 };
