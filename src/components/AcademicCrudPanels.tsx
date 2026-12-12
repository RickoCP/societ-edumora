import React, { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, FileText, Megaphone, Plus, Send, Trash2, Users } from 'lucide-react';

interface BaseProps {
  token: string;
  schoolId: string;
  role: string;
  notify: (message: string, type?: 'success' | 'error') => void;
  onRefresh: () => void;
}

export function AnnouncementsBroadcastPanel({
  token,
  schoolId,
  role,
  announcements,
  notify,
  onRefresh,
}: BaseProps & {
  announcements: Array<{ id: string; title: string; content: string; targetRole?: string; isPinned?: boolean; publishedAt?: string }>;
}) {
  const canManage = ['YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'PLATFORM_SUPER_ADMIN'].includes(role);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [targetRole, setTargetRole] = useState('ALL');
  const [busy, setBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [broadcasts, setBroadcasts] = useState<any[]>([]);
  const [bcChannel, setBcChannel] = useState<'WHATSAPP' | 'EMAIL' | 'PUSH'>('WHATSAPP');
  const [bcRecipient, setBcRecipient] = useState('');
  const [bcTarget, setBcTarget] = useState('');
  const [bcMessage, setBcMessage] = useState('');

  const loadBroadcasts = async () => {
    if (!canManage || !token || !schoolId) return;
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/broadcasts`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const j = await res.json();
        setBroadcasts(Array.isArray(j.data) ? j.data : []);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void loadBroadcasts();
  }, [token, schoolId, canManage]);

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim() || busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/announcements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title: title.trim(), content: content.trim(), targetRole }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok) {
        setTitle('');
        setContent('');
        notify('Pengumuman berhasil diterbitkan dan disiarkan ke inbox.');
        onRefresh();
      } else {
        notify(j.error?.message || 'Gagal menerbitkan pengumuman', 'error');
      }
    } catch {
      notify('Koneksi ke server gagal', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    setConfirmDeleteId(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/announcements/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        notify('Pengumuman berhasil dihapus.');
        onRefresh();
      } else {
        const j = await res.json().catch(() => ({}));
        notify(j.error?.message || 'Gagal menghapus pengumuman', 'error');
      }
    } catch {
      notify('Koneksi ke server gagal', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bcRecipient.trim() || !bcTarget.trim() || !bcMessage.trim() || busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/broadcasts/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          channel: bcChannel,
          recipientName: bcRecipient.trim(),
          recipientTarget: bcTarget.trim(),
          message: bcMessage.trim(),
        }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok) {
        setBcRecipient('');
        setBcTarget('');
        setBcMessage('');
        notify('Pesan broadcast masuk antrean pengiriman.');
        void loadBroadcasts();
      } else {
        notify(j.error?.message || 'Gagal mengirim broadcast', 'error');
      }
    } catch {
      notify('Koneksi ke server gagal', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <h1 className="font-serif text-xl font-bold text-stone-900 dark:text-slate-100">
          Pusat Pengumuman &amp; Siaran Sekolah
        </h1>
        <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
          Kelola pengumuman resmi sekolah dan siaran pesan terarah ke wali murid, guru, dan siswa.
        </p>
      </div>

      {canManage && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <form onSubmit={handleCreateAnnouncement} className="rounded-2xl border border-[#e8e3d8] bg-white p-5 space-y-3 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
            <div className="flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-white">
              <Megaphone className="w-4 h-4 text-indigo-600" />
              <span>Terbitkan Pengumuman Baru</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                required
                minLength={3}
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="Judul pengumuman *"
                className="sm:col-span-2 rounded-xl border border-stone-300 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <select
                value={targetRole}
                onChange={e => setTargetRole(e.target.value)}
                className="rounded-xl border border-stone-300 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="ALL">Semua Warga</option>
                <option value="TEACHER">Guru</option>
                <option value="PARENT_GUARDIAN">Wali Murid</option>
                <option value="STUDENT">Siswa</option>
              </select>
            </div>
            <textarea
              required
              minLength={5}
              rows={3}
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="Isi pengumuman resmi sekolah..."
              className="w-full rounded-xl border border-stone-300 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-950 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-900 disabled:opacity-50 dark:bg-indigo-600"
            >
              <Plus className="w-3.5 h-3.5" />
              {busy ? 'Memproses…' : 'Terbitkan Pengumuman'}
            </button>
          </form>

          <form onSubmit={handleSendBroadcast} className="rounded-2xl border border-[#e8e3d8] bg-white p-5 space-y-3 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
            <div className="flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-white">
              <Send className="w-4 h-4 text-emerald-600" />
              <span>Kirim Siaran Pesan (Broadcast)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                value={bcChannel}
                onChange={e => setBcChannel(e.target.value as any)}
                className="rounded-xl border border-stone-300 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="WHATSAPP">WhatsApp</option>
                <option value="EMAIL">Email</option>
                <option value="PUSH">Push App</option>
              </select>
              <input
                type="text"
                required
                value={bcRecipient}
                onChange={e => setBcRecipient(e.target.value)}
                placeholder="Nama penerima *"
                className="rounded-xl border border-stone-300 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <input
                type="text"
                required
                value={bcTarget}
                onChange={e => setBcTarget(e.target.value)}
                placeholder="No HP / Email / User ID *"
                className="rounded-xl border border-stone-300 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <textarea
              required
              minLength={3}
              rows={3}
              value={bcMessage}
              onChange={e => setBcMessage(e.target.value)}
              placeholder="Tulis pesan siaran..."
              className="w-full rounded-xl border border-stone-300 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              {busy ? 'Mengirim…' : 'Kirim Broadcast'}
            </button>
          </form>
        </div>
      )}

      <div className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-stone-500">
          Daftar Pengumuman ({announcements.length})
        </h2>
        {announcements.length === 0 ? (
          <div className="rounded-2xl border border-[#e8e3d8] bg-white p-6 text-center text-xs text-stone-500 dark:border-slate-800 dark:bg-[#141c28]">
            Belum ada pengumuman sekolah yang diterbitkan.
          </div>
        ) : (
          announcements.map(a => (
            <article key={a.id} data-record-id={a.id} className="rounded-2xl border border-[#e8e3d8] bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-sm text-stone-900 dark:text-white">{a.title}</h3>
                    {a.targetRole && (
                      <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        {a.targetRole}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-stone-600 dark:text-slate-300 whitespace-pre-wrap">{a.content}</p>
                </div>
                {canManage && (
                  confirmDeleteId === a.id ? (
                    <div className="flex items-center gap-1 shrink-0">
                      <button type="button" onClick={() => handleDeleteAnnouncement(a.id)} className="rounded bg-rose-600 px-2 py-1 text-[10px] font-bold text-white">Hapus</button>
                      <button type="button" onClick={() => setConfirmDeleteId(null)} className="rounded border px-2 py-1 text-[10px]">Batal</button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => setConfirmDeleteId(a.id)} className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600" title="Hapus Pengumuman">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )
                )}
              </div>
            </article>
          ))
        )}
      </div>

      {canManage && broadcasts.length > 0 && (
        <div className="rounded-2xl border border-[#e8e3d8] bg-white p-4 space-y-2.5 dark:border-slate-800 dark:bg-[#141c28]">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-500">Riwayat Outbox Broadcast ({broadcasts.length})</h2>
          <div className="divide-y divide-stone-100 dark:divide-slate-800">
            {broadcasts.slice(0, 10).map(b => (
              <div key={b.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-stone-100 dark:bg-slate-800 mr-2">{b.channel}</span>
                  <span className="font-semibold text-stone-900 dark:text-white">{b.recipientName}</span>
                  <span className="text-stone-400 ml-1.5 font-mono text-[11px]">({b.recipientTarget})</span>
                  <p className="text-stone-600 dark:text-slate-300 truncate mt-0.5">{b.message}</p>
                </div>
                <span className="shrink-0 rounded px-2 py-0.5 text-[10px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                  {b.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export function LmsManagementPanel({
  token,
  schoolId,
  role,
  courseModules,
  assignments,
  classrooms,
  subjects,
  notify,
  onRefresh,
}: BaseProps & {
  courseModules: any[];
  assignments: any[];
  classrooms: Array<{ id: string; name: string }>;
  subjects: Array<{ id: string; name: string; code: string }>;
}) {
  const canAuthor = ['YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'TEACHER', 'HOMEROOM_TEACHER', 'PLATFORM_SUPER_ADMIN'].includes(role);
  const canDelete = ['YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'PLATFORM_SUPER_ADMIN'].includes(role);
  const isStudent = role === 'STUDENT';

  const [showAddModule, setShowAddModule] = useState(false);
  const [showAddAssignment, setShowAddAssignment] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmDeleteModId, setConfirmDeleteModId] = useState<string | null>(null);
  const [confirmDeleteAsgId, setConfirmDeleteAsgId] = useState<string | null>(null);

  const [modForm, setModForm] = useState({ classroomId: classrooms[0]?.id || '', subjectId: subjects[0]?.id || '', title: '', description: '', contentUrl: '' });
  const [asgForm, setAsgForm] = useState({ classroomId: classrooms[0]?.id || '', subjectId: subjects[0]?.id || '', title: '', instructions: '', dueDate: '', maxScore: 100 });

  // Student submit modal
  const [submitTarget, setSubmitTarget] = useState<any | null>(null);
  const [submitContent, setSubmitContent] = useState('');
  const [submitUrl, setSubmitUrl] = useState('');

  // Teacher submissions grading drawer
  const [gradingAssignment, setGradingAssignment] = useState<any | null>(null);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [gradeDrafts, setGradeDrafts] = useState<Record<string, { score: string; feedback: string }>>({});

  const openSubmissions = async (assignment: any) => {
    setGradingAssignment(assignment);
    setSubmissions([]);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/lms/assignments/${encodeURIComponent(assignment.id)}/submissions`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const j = await res.json();
      if (res.ok) setSubmissions(j.data || []);
      else notify(j.error?.message || 'Gagal memuat pengumpulan tugas', 'error');
    } catch {
      notify('Koneksi ke server gagal', 'error');
    }
  };

  const handleCreateModule = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/lms/modules`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(modForm),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok) {
        notify('Materi pembelajaran berhasil ditambahkan!');
        setShowAddModule(false);
        setModForm({ classroomId: classrooms[0]?.id || '', subjectId: subjects[0]?.id || '', title: '', description: '', contentUrl: '' });
        onRefresh();
      } else notify(j.error?.message || 'Gagal menambah materi', 'error');
    } catch {
      notify('Koneksi ke server gagal', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteModule = async (id: string) => {
    setConfirmDeleteModId(null);
    const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/lms/modules/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) { notify('Materi dihapus.'); onRefresh(); }
    else notify('Gagal menghapus materi', 'error');
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/lms/assignments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...asgForm, maxScore: Number(asgForm.maxScore) || 100, dueDate: asgForm.dueDate || undefined }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok) {
        notify('Tugas baru berhasil dibuat!');
        setShowAddAssignment(false);
        setAsgForm({ classroomId: classrooms[0]?.id || '', subjectId: subjects[0]?.id || '', title: '', instructions: '', dueDate: '', maxScore: 100 });
        onRefresh();
      } else notify(j.error?.message || 'Gagal membuat tugas', 'error');
    } catch {
      notify('Koneksi ke server gagal', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAssignment = async (id: string) => {
    setConfirmDeleteAsgId(null);
    const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/lms/assignments/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) { notify('Tugas dihapus.'); onRefresh(); }
    else notify('Gagal menghapus tugas', 'error');
  };

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submitTarget) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/lms/assignments/${encodeURIComponent(submitTarget.id)}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ content: submitContent, attachmentUrl: submitUrl }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok) {
        notify('Jawaban tugas berhasil dikumpulkan!');
        setSubmitTarget(null);
        setSubmitContent('');
        setSubmitUrl('');
        onRefresh();
      } else notify(j.error?.message || 'Gagal mengumpulkan tugas', 'error');
    } catch {
      notify('Koneksi ke server gagal', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleGradeSubmission = async (subId: string) => {
    const draft = gradeDrafts[subId];
    if (!draft) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/lms/submissions/${encodeURIComponent(subId)}/grade`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ score: Number(draft.score), feedback: draft.feedback || '' }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok) {
        notify('Nilai tugas berhasil disimpan!');
        if (gradingAssignment) void openSubmissions(gradingAssignment);
      } else notify(j.error?.message || 'Gagal menilai tugas', 'error');
    } catch {
      notify('Koneksi ke server gagal', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-serif font-bold tracking-tight text-stone-900 dark:text-white">
            Learning Management System &bull; LMS
          </h1>
          <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
            Distribusi materi ajar digital, penugasan kelas, pengumpulan tugas siswa, dan penilaian guru.
          </p>
        </div>
        {canAuthor && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setModForm(f => ({ ...f, classroomId: f.classroomId || classrooms[0]?.id || '', subjectId: f.subjectId || subjects[0]?.id || '' }));
                setShowAddModule(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-950 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-900 dark:bg-indigo-600"
            >
              <Plus className="w-3.5 h-3.5" /> Tambah Materi
            </button>
            <button
              type="button"
              onClick={() => {
                setAsgForm(f => ({ ...f, classroomId: f.classroomId || classrooms[0]?.id || '', subjectId: f.subjectId || subjects[0]?.id || '' }));
                setShowAddAssignment(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-300 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-900 hover:bg-indigo-100 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200"
            >
              <Plus className="w-3.5 h-3.5" /> Buat Tugas
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-600 dark:text-slate-400 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-600" />
            <span>Materi &amp; Modul Pembelajaran ({courseModules.length})</span>
          </h2>
          {courseModules.length === 0 ? (
            <div className="rounded-xl border border-stone-200 bg-white p-6 text-center text-xs text-stone-500 dark:border-slate-800 dark:bg-[#141c28]">
              Belum ada materi pembelajaran di kelas ini.
            </div>
          ) : courseModules.map(mod => (
            <div key={mod.id} className="bg-white dark:bg-[#141c28] p-4 rounded-xl border border-stone-200 dark:border-slate-800 shadow-xs space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 dark:bg-indigo-950/60 dark:text-indigo-300 px-2 py-0.5 rounded border border-indigo-100 dark:border-indigo-800">
                    {mod.subjectName || 'Mapel'}
                  </span>
                  <div className="text-sm font-bold text-stone-900 dark:text-white mt-1.5">{mod.title}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-mono text-stone-400">{mod.classroomName}</span>
                  {canDelete && (
                    confirmDeleteModId === mod.id ? (
                      <span className="inline-flex gap-1">
                        <button type="button" onClick={() => handleDeleteModule(mod.id)} className="rounded bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">Hapus</button>
                        <button type="button" onClick={() => setConfirmDeleteModId(null)} className="rounded border px-2 py-0.5 text-[10px]">Batal</button>
                      </span>
                    ) : (
                      <button type="button" onClick={() => setConfirmDeleteModId(mod.id)} className="p-1 text-stone-400 hover:text-rose-600" title="Hapus Materi">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )
                  )}
                </div>
              </div>
              <p className="text-xs text-stone-600 dark:text-slate-300">{mod.description}</p>
              {mod.contentUrl && (
                <a href={mod.contentUrl} target="_blank" rel="noreferrer" className="inline-block text-xs font-medium text-indigo-600 hover:underline">
                  Buka tautan materi →
                </a>
              )}
            </div>
          ))}
        </div>

        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-600 dark:text-slate-400 flex items-center gap-2">
            <FileText className="w-4 h-4 text-emerald-600" />
            <span>Tugas &amp; Penilaian ({assignments.length})</span>
          </h2>
          {assignments.length === 0 ? (
            <div className="rounded-xl border border-stone-200 bg-white p-6 text-center text-xs text-stone-500 dark:border-slate-800 dark:bg-[#141c28]">
              Belum ada tugas kelas yang aktif.
            </div>
          ) : assignments.map(asg => (
            <div key={asg.id} className="bg-white dark:bg-[#141c28] p-4 rounded-xl border border-stone-200 dark:border-slate-800 shadow-xs space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-300 px-2 py-0.5 rounded border border-emerald-100 dark:border-emerald-800">
                    {asg.subjectName || 'Mapel'}
                  </span>
                  <div className="text-sm font-bold text-stone-900 dark:text-white mt-1.5">{asg.title}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-mono text-rose-600 font-semibold">Tenggat: {asg.dueDate}</span>
                  {canDelete && (
                    confirmDeleteAsgId === asg.id ? (
                      <span className="inline-flex gap-1">
                        <button type="button" onClick={() => handleDeleteAssignment(asg.id)} className="rounded bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">Hapus</button>
                        <button type="button" onClick={() => setConfirmDeleteAsgId(null)} className="rounded border px-2 py-0.5 text-[10px]">Batal</button>
                      </span>
                    ) : (
                      <button type="button" onClick={() => setConfirmDeleteAsgId(asg.id)} className="p-1 text-stone-400 hover:text-rose-600" title="Hapus Tugas">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )
                  )}
                </div>
              </div>
              <p className="text-xs text-stone-600 dark:text-slate-300">{asg.instructions}</p>
              <div className="pt-2 border-t border-stone-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                <span className="text-stone-500">Skor Maks: {asg.maxScore} · {asg.submissionsCount ?? 0} dikumpulkan</span>
                <div className="flex items-center gap-2">
                  {isStudent && (
                    <button
                      type="button"
                      onClick={() => setSubmitTarget(asg)}
                      className="rounded-lg bg-emerald-700 px-3 py-1 font-semibold text-white hover:bg-emerald-800"
                    >
                      Kumpulkan Tugas
                    </button>
                  )}
                  {canAuthor && (
                    <button
                      type="button"
                      onClick={() => void openSubmissions(asg)}
                      className="inline-flex items-center gap-1 rounded-lg border border-indigo-300 px-2.5 py-1 font-semibold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-700 dark:text-indigo-300"
                    >
                      <Users className="w-3 h-3" /> Lihat &amp; Nilai
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal: Tambah Materi */}
      {showAddModule && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateModule} className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-5 space-y-3 border border-stone-200 dark:border-slate-700">
            <h3 className="text-base font-bold">Tambah Materi Pembelajaran</h3>
            <div className="grid grid-cols-2 gap-2.5">
              <select required value={modForm.classroomId} onChange={e => setModForm({ ...modForm, classroomId: e.target.value })} className="rounded-xl border p-2 text-xs dark:bg-slate-800">
                <option value="">Pilih kelas</option>
                {classrooms.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select required value={modForm.subjectId} onChange={e => setModForm({ ...modForm, subjectId: e.target.value })} className="rounded-xl border p-2 text-xs dark:bg-slate-800">
                <option value="">Pilih mapel</option>
                {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <input required minLength={2} value={modForm.title} onChange={e => setModForm({ ...modForm, title: e.target.value })} placeholder="Judul materi *" className="w-full rounded-xl border p-2.5 text-xs dark:bg-slate-800" />
            <textarea rows={3} value={modForm.description} onChange={e => setModForm({ ...modForm, description: e.target.value })} placeholder="Ringkasan materi" className="w-full rounded-xl border p-2.5 text-xs dark:bg-slate-800" />
            <input type="url" value={modForm.contentUrl} onChange={e => setModForm({ ...modForm, contentUrl: e.target.value })} placeholder="URL lampiran/video (opsional)" className="w-full rounded-xl border p-2.5 text-xs dark:bg-slate-800" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddModule(false)} className="rounded-xl border px-3.5 py-2 text-xs">Batal</button>
              <button type="submit" disabled={busy} className="rounded-xl bg-indigo-950 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 dark:bg-indigo-600">{busy ? 'Menyimpan…' : 'Simpan Materi'}</button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Buat Tugas */}
      {showAddAssignment && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateAssignment} className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-5 space-y-3 border border-stone-200 dark:border-slate-700">
            <h3 className="text-base font-bold">Buat Tugas Kelas Baru</h3>
            <div className="grid grid-cols-2 gap-2.5">
              <select required value={asgForm.classroomId} onChange={e => setAsgForm({ ...asgForm, classroomId: e.target.value })} className="rounded-xl border p-2 text-xs dark:bg-slate-800">
                <option value="">Pilih kelas</option>
                {classrooms.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select required value={asgForm.subjectId} onChange={e => setAsgForm({ ...asgForm, subjectId: e.target.value })} className="rounded-xl border p-2 text-xs dark:bg-slate-800">
                <option value="">Pilih mapel</option>
                {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <input required minLength={2} value={asgForm.title} onChange={e => setAsgForm({ ...asgForm, title: e.target.value })} placeholder="Judul tugas *" className="w-full rounded-xl border p-2.5 text-xs dark:bg-slate-800" />
            <textarea rows={3} value={asgForm.instructions} onChange={e => setAsgForm({ ...asgForm, instructions: e.target.value })} placeholder="Instruksi pengerjaan" className="w-full rounded-xl border p-2.5 text-xs dark:bg-slate-800" />
            <div className="grid grid-cols-2 gap-2.5">
              <input type="date" value={asgForm.dueDate} onChange={e => setAsgForm({ ...asgForm, dueDate: e.target.value })} className="rounded-xl border p-2 text-xs dark:bg-slate-800" />
              <input type="number" min={1} max={1000} value={asgForm.maxScore} onChange={e => setAsgForm({ ...asgForm, maxScore: Number(e.target.value) })} className="rounded-xl border p-2 text-xs dark:bg-slate-800" placeholder="Skor Maks" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddAssignment(false)} className="rounded-xl border px-3.5 py-2 text-xs">Batal</button>
              <button type="submit" disabled={busy} className="rounded-xl bg-indigo-950 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 dark:bg-indigo-600">{busy ? 'Menyimpan…' : 'Simpan Tugas'}</button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Siswa Kumpulkan Tugas */}
      {submitTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleStudentSubmit} className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-5 space-y-3 border border-stone-200 dark:border-slate-700">
            <h3 className="text-base font-bold">Kumpulkan Tugas: {submitTarget.title}</h3>
            <textarea required minLength={3} rows={4} value={submitContent} onChange={e => setSubmitContent(e.target.value)} placeholder="Tuliskan jawaban atau ringkasan tugas Anda *" className="w-full rounded-xl border p-2.5 text-xs dark:bg-slate-800" />
            <input type="url" value={submitUrl} onChange={e => setSubmitUrl(e.target.value)} placeholder="Tautan file/dokumen (opsional)" className="w-full rounded-xl border p-2.5 text-xs dark:bg-slate-800" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setSubmitTarget(null)} className="rounded-xl border px-3.5 py-2 text-xs">Batal</button>
              <button type="submit" disabled={busy} className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">{busy ? 'Mengirim…' : 'Kirim Jawaban'}</button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Guru Nilai Pengumpulan Tugas */}
      {gradingAssignment && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-5 space-y-4 border border-stone-200 dark:border-slate-700 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-bold">Pengumpulan Tugas: {gradingAssignment.title}</h3>
              <button type="button" onClick={() => setGradingAssignment(null)} className="text-xs text-stone-500 hover:underline">Tutup</button>
            </div>
            {submissions.length === 0 ? (
              <p className="text-xs text-stone-500 py-6 text-center">Belum ada siswa yang mengumpulkan tugas ini.</p>
            ) : (
              <div className="space-y-3">
                {submissions.map(sub => {
                  const draft = gradeDrafts[sub.id] || { score: String(sub.score ?? ''), feedback: sub.feedback || '' };
                  return (
                    <div key={sub.id} className="rounded-xl border p-3.5 space-y-2 text-xs dark:border-slate-700">
                      <div className="flex items-center justify-between">
                        <span className="font-bold">{sub.studentName} ({sub.studentNis})</span>
                        <span className="rounded px-2 py-0.5 text-[10px] font-semibold bg-emerald-50 text-emerald-700">{sub.status} {sub.score !== undefined ? `· Nilai ${sub.score}` : ''}</span>
                      </div>
                      <p className="text-stone-600 dark:text-slate-300 whitespace-pre-wrap bg-stone-50 dark:bg-slate-800 p-2 rounded">{sub.content}</p>
                      <div className="flex flex-wrap gap-2 items-center pt-1">
                        <input
                          type="number"
                          min={0}
                          max={gradingAssignment.maxScore}
                          placeholder={`Nilai (0-${gradingAssignment.maxScore})`}
                          value={draft.score}
                          onChange={e => setGradeDrafts(prev => ({ ...prev, [sub.id]: { ...draft, score: e.target.value } }))}
                          className="w-28 rounded-lg border p-1.5 text-xs dark:bg-slate-800"
                        />
                        <input
                          type="text"
                          placeholder="Catatan umpan balik guru"
                          value={draft.feedback}
                          onChange={e => setGradeDrafts(prev => ({ ...prev, [sub.id]: { ...draft, feedback: e.target.value } }))}
                          className="flex-1 min-w-[160px] rounded-lg border p-1.5 text-xs dark:bg-slate-800"
                        />
                        <button
                          type="button"
                          disabled={busy || draft.score === ''}
                          onClick={() => void handleGradeSubmission(sub.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-950 px-3 py-1.5 font-semibold text-white disabled:opacity-50 dark:bg-indigo-600"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Simpan Nilai
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function StudentEditModal({
  student,
  classrooms,
  token,
  schoolId,
  notify,
  onClose,
  onSaved,
}: {
  student: any;
  classrooms: Array<{ id: string; name: string }>;
  token: string;
  schoolId: string;
  notify: (message: string, type?: 'success' | 'error') => void;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    fullName: student.fullName || '',
    nis: student.nis || '',
    nisn: student.nisn || '',
    gender: student.gender || 'L',
    classroomId: student.classroomId || classrooms[0]?.id || '',
    status: student.status || 'ACTIVE',
  });
  const [busy, setBusy] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/students/${encodeURIComponent(student.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(`Data siswa "${form.fullName}" berhasil diperbarui.`);
        onSaved();
        onClose();
      } else {
        notify(j.error?.message || 'Gagal memperbarui data siswa', 'error');
      }
    } catch {
      notify('Koneksi ke server gagal', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Edit biodata siswa" className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white dark:bg-[#141c28] rounded-t-3xl sm:rounded-3xl shadow-2xl max-w-md w-full p-5 sm:p-6 border border-violet-100 dark:border-slate-800 max-h-[88dvh] overflow-y-auto">
        <div className="w-10 h-1 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto mb-3 sm:hidden" />
        <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">Edit Biodata Siswa</h2>
        <form onSubmit={handleSave} className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Nama Lengkap *</label>
            <input required value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} className="w-full rounded-xl border p-2.5 text-xs dark:bg-slate-800" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">NIS *</label>
              <input required value={form.nis} onChange={e => setForm({ ...form, nis: e.target.value })} className="w-full rounded-xl border p-2.5 text-xs font-mono dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">NISN</label>
              <input value={form.nisn} onChange={e => setForm({ ...form, nisn: e.target.value })} className="w-full rounded-xl border p-2.5 text-xs font-mono dark:bg-slate-800" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Kelas / Rombel</label>
              <select value={form.classroomId} onChange={e => setForm({ ...form, classroomId: e.target.value })} className="w-full rounded-xl border p-2.5 text-xs dark:bg-slate-800">
                {classrooms.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Jenis Kelamin</label>
              <select value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })} className="w-full rounded-xl border p-2.5 text-xs dark:bg-slate-800">
                <option value="L">Laki-laki</option>
                <option value="P">Perempuan</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Status Siswa</label>
            <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} className="w-full rounded-xl border p-2.5 text-xs dark:bg-slate-800">
              <option value="ACTIVE">Aktif</option>
              <option value="GRADUATED">Lulus</option>
              <option value="TRANSFERRED">Pindah / Mutasi</option>
              <option value="INACTIVE">Nonaktif</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t">
            <button type="button" disabled={busy} onClick={onClose} className="rounded-xl border px-3.5 py-2 text-xs">Batal</button>
            <button type="submit" disabled={busy} className="rounded-xl bg-indigo-950 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 dark:bg-indigo-600">{busy ? 'Menyimpan…' : 'Simpan Perubahan'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
