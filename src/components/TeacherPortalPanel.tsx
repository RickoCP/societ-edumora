import { useEffect, useState } from 'react';
import { BookOpen, Calendar, ClipboardCheck, GraduationCap, RefreshCw } from 'lucide-react';

export default function TeacherPortalPanel({ token }: { token: string }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    fetch('/api/v1/teacher-portal/me', {
      headers: { Authorization: 'Bearer ' + token },
      signal: controller.signal,
    })
      .then(async r => {
        const j = await r.json();
        if (!r.ok) throw Error(j.error?.message || 'Portal guru tidak tersedia');
        return j.data;
      })
      .then(d => {
        if (!controller.signal.aborted) setData(d);
      })
      .catch(e => {
        if (!controller.signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token]);

  if (loading) {
    return (
      <section className="flex items-center gap-2 rounded-2xl border border-[#e8e3d8] bg-white p-5 text-xs text-stone-500 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
        <RefreshCw className="h-4 w-4 animate-spin text-indigo-700" />
        Memuat ringkasan Portal Guru (M23)…
      </section>
    );
  }

  if (error || !data) {
    return error ? (
      <p
        role="alert"
        className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200"
      >
        {error}
      </p>
    ) : null;
  }

  return (
    <section className="space-y-4 rounded-2xl border border-[#e8e3d8] bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <GraduationCap className="h-4 w-4 text-indigo-700 dark:text-amber-300" />
          <h2 className="font-serif text-base font-bold text-stone-900 dark:text-white">
            Portal Guru & Wali Kelas (M23)
          </h2>
        </div>
        <span className="font-mono text-xs text-stone-500 dark:text-slate-400">
          {data.teacher?.name}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-xl border border-stone-200 bg-[#fbf8f1] p-3 dark:border-slate-800 dark:bg-slate-900/60">
          <p className="text-[11px] text-stone-500 dark:text-slate-400">Kelas Ampuan</p>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-stone-900 dark:text-white">
            {data.classrooms?.length || 0}
          </p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-[#fbf8f1] p-3 dark:border-slate-800 dark:bg-slate-900/60">
          <p className="text-[11px] text-stone-500 dark:text-slate-400">Slot Jadwal</p>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-stone-900 dark:text-white">
            {data.timetables?.length || 0}
          </p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-[#fbf8f1] p-3 dark:border-slate-800 dark:bg-slate-900/60">
          <p className="text-[11px] text-stone-500 dark:text-slate-400">Modul LMS</p>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-stone-900 dark:text-white">
            {data.lmsModules?.length || 0}
          </p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-[#fbf8f1] p-3 dark:border-slate-800 dark:bg-slate-900/60">
          <p className="text-[11px] text-stone-500 dark:text-slate-400">Pengumpulan Tugas</p>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-stone-900 dark:text-white">
            {data.recentSubmissions?.length || 0}
          </p>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-2 rounded-xl border border-stone-200 p-3.5 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-800 dark:text-slate-200">
            <Calendar className="h-3.5 w-3.5 text-indigo-700 dark:text-amber-300" />
            Jadwal Mengajar Terdekat
          </div>
          {data.timetables?.length ? (
            <ul className="space-y-1.5 text-xs">
              {data.timetables.slice(0, 4).map((t: any) => (
                <li
                  key={t.id}
                  className="flex items-center justify-between gap-2 border-b border-stone-100 pb-1 last:border-0 dark:border-slate-800"
                >
                  <span className="font-medium text-stone-800 dark:text-slate-200">
                    {t.subjectName || t.subjectId} · {t.classroomName || t.classroomId}
                  </span>
                  <span className="font-mono text-[11px] text-stone-500">
                    {t.startTime}–{t.endTime}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-stone-500">Belum ada jadwal mengajar terpasang.</p>
          )}
        </div>

        <div className="space-y-2 rounded-xl border border-stone-200 p-3.5 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-800 dark:text-slate-200">
            <ClipboardCheck className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
            Kelas & Materi Aktif
          </div>
          {data.classrooms?.length ? (
            <div className="space-y-1.5 text-xs">
              {data.classrooms.map((c: any) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 rounded-lg bg-[#fbf8f1] px-2.5 py-1.5 dark:bg-slate-900"
                >
                  <span className="font-semibold text-stone-800 dark:text-slate-100">
                    Kelas {c.name}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-stone-500">
                    <BookOpen className="h-3 w-3" /> Tingkat {c.gradeLevel}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-stone-500">Belum ada kelas ampuan terdaftar.</p>
          )}
        </div>
      </div>
    </section>
  );
}
