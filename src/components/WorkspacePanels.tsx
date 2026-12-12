import { useEffect, useState } from 'react';
import { downloadCsv } from './AcademicWorkspace.tsx';

type Context = { token: string; schoolId: string };
const url = (schoolId: string, path: string) => '/api/v1/schools/' + encodeURIComponent(schoolId) + '/' + path;

async function request(c: Context, path: string, body?: unknown, method = 'POST', signal?: AbortSignal) {
  const r = await fetch(url(c.schoolId, path), {
    method: body === undefined ? 'GET' : method,
    headers: {
      Authorization: 'Bearer ' + c.token,
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  });
  const j = await r.json();
  if (!r.ok) throw Error(j.error?.message || 'Permintaan gagal');
  return j.data;
}

export function Inbox(c: Context) {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [unread, setUnread] = useState(false);
  const [live, setLive] = useState(false);
  const [online, setOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));

  useEffect(() => {
    const syncNet = () => setOnline(navigator.onLine);
    window.addEventListener('online', syncNet);
    window.addEventListener('offline', syncNet);
    return () => {
      window.removeEventListener('online', syncNet);
      window.removeEventListener('offline', syncNet);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let delay = 1000;
    let timer: ReturnType<typeof setTimeout>;
    const fallback = async () => {
      try {
        const d = await request(c, 'workspace/inbox', undefined, 'GET', controller.signal);
        if (!controller.signal.aborted) {
          setData(d);
          setError('');
        }
      } catch (e) {
        if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Inbox tidak tersedia');
      }
    };
    const connect = async () => {
      try {
        const r = await fetch(url(c.schoolId, 'workspace/inbox/stream'), {
          headers: { Authorization: 'Bearer ' + c.token, Accept: 'text/event-stream' },
          signal: controller.signal,
        });
        if (!r.ok || !r.body || !r.headers.get('content-type')?.includes('text/event-stream')) {
          throw Error('Stream unavailable');
        }
        setLive(true);
        delay = 1000;
        const reader = r.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        try {
          while (!controller.signal.aborted) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            let split;
            while ((split = buffer.indexOf('\n\n')) >= 0) {
              const frame = buffer.slice(0, split);
              buffer = buffer.slice(split + 2);
              const line = frame.split('\n').find(l => l.startsWith('data: '));
              if (line) {
                setData(JSON.parse(line.slice(6)));
                setError('');
              }
            }
            if (buffer.length > 2000000) throw Error('Invalid stream');
          }
        } finally {
          await reader.cancel().catch(() => {});
        }
      } catch {
        // Fallback polling kicks in immediately in finally block
      } finally {
        if (!controller.signal.aborted) {
          setLive(false);
          await fallback();
          if (!controller.signal.aborted) {
            timer = setTimeout(connect, delay);
            delay = Math.min(delay * 2, 15000);
          }
        }
      }
    };
    void connect();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [c.schoolId, c.token]);

  const update = async (body: unknown) => {
    setBusy(true);
    try {
      await request(c, 'workspace/inbox', body, 'PATCH');
      setData(await request(c, 'workspace/inbox'));
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menyimpan');
    } finally {
      setBusy(false);
    }
  };

  const unreadCount = data ? data.entries.filter((m: any) => !m.read).length : 0;
  const connText = !online
    ? 'Offline · menunggu jaringan'
    : live
      ? 'Terhubung langsung · real-time'
      : data
        ? 'Sinkronisasi berkala aktif'
        : error
          ? 'Koneksi inbox terganggu'
          : 'Menyambungkan inbox…';
  const connTone = !online
    ? 'text-amber-700 dark:text-amber-300'
    : live
      ? 'text-emerald-700 dark:text-emerald-400'
      : error
        ? 'text-rose-700 dark:text-rose-400'
        : 'text-slate-500 dark:text-slate-400';

  return (
    <section className="space-y-3 rounded-3xl border border-indigo-100/80 bg-white p-4 shadow-[0_6px_22px_-10px_rgba(79,70,229,0.14)] dark:border-slate-800 dark:bg-[#141c28]">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-sans text-[15px] font-extrabold text-slate-900 dark:text-white leading-tight">
            Inbox sekolah{data ? ` · ${unreadCount} belum dibaca` : ''}
          </h2>
          <p role="status" className={`mt-0.5 text-[11px] font-medium ${connTone}`}>
            {connText}
          </p>
        </div>
        {unreadCount > 0 && (
          <span className="shrink-0 min-w-[22px] h-[22px] px-1.5 rounded-full bg-rose-500 text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
            {unreadCount}
          </span>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 dark:bg-rose-950/50 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-300">
          {error}
        </p>
      )}

      {data?.deliverySummary && (
        <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-indigo-50 bg-[#FAF9FF] p-2.5 text-center text-[11px] dark:border-slate-800 dark:bg-slate-900/60">
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">Terkirim</span>
            <p className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {data.deliverySummary.sent}
            </p>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">Antrean</span>
            <p className="font-mono font-bold text-amber-700 dark:text-amber-400 tabular-nums">
              {data.deliverySummary.queued}
            </p>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">Gagal</span>
            <p className="font-mono font-bold text-rose-700 dark:text-rose-400 tabular-nums">
              {data.deliverySummary.failed}
            </p>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">Ditahan</span>
            <p className="font-mono font-bold text-slate-700 dark:text-slate-300 tabular-nums">
              {data.deliverySummary.suppressed}
            </p>
          </div>
        </div>
      )}

      {data && (
        <>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-indigo-300 cursor-pointer"
              onClick={() => setUnread(v => !v)}
            >
              {unread ? 'Tampilkan semua' : 'Belum dibaca'}
            </button>
            <button
              type="button"
              className="rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-indigo-700 dark:text-indigo-300 hover:border-indigo-300 cursor-pointer disabled:opacity-50"
              disabled={busy}
              onClick={() => void update({ readIds: data.entries.map((m: any) => m.id) })}
            >
              Tandai semua dibaca
            </button>
          </div>

          <div className="max-h-60 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
            {data.entries
              .filter((m: any) => !unread || !m.read)
              .map((m: any) => (
                <article key={m.id} className="py-2.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <strong className="text-slate-900 dark:text-slate-100 font-bold leading-snug">
                      {m.title} {!m.read && <span className="text-[#5B52EA]">•</span>}
                    </strong>
                    {!m.read && (
                      <button
                        type="button"
                        className="shrink-0 text-[11px] font-bold text-[#5B52EA] dark:text-indigo-300 hover:underline cursor-pointer"
                        disabled={busy}
                        onClick={() => void update({ readIds: [m.id] })}
                      >
                        Tandai dibaca
                      </button>
                    )}
                  </div>
                  <p className="mt-0.5 whitespace-pre-wrap break-words text-[11.5px] text-slate-600 dark:text-slate-300 leading-snug">
                    {m.body}
                  </p>
                  <p className="mt-1 text-[10.5px] text-slate-400 dark:text-slate-500 tabular-nums">
                    {m.channel === 'ANNOUNCEMENT' ? 'Pengumuman' : m.channel} ·{' '}
                    {(() => {
                      const d = new Date(m.date);
                      if (Number.isNaN(d.getTime())) return m.date;
                      return new Intl.DateTimeFormat('id-ID', {
                        timeZone: 'Asia/Jakarta',
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      }).format(d);
                    })()}
                  </p>
                </article>
              ))}
          </div>

          <fieldset
            disabled={busy}
            className="rounded-2xl border border-solid border-indigo-100 bg-[#FAF9FF] dark:bg-slate-900/50 p-3 dark:border-slate-800"
          >
            <legend className="px-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300">
              Preferensi pengiriman eksternal
            </legend>
            <div className="flex flex-wrap gap-4">
              {(['EMAIL', 'WHATSAPP', 'PUSH'] as const).map(ch => (
                <label key={ch} className="flex items-center gap-2 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={data.preferences[ch]}
                    onChange={e => void update({ channels: { ...data.preferences, [ch]: e.target.checked } })}
                    className="h-4 w-4 rounded accent-[#5B52EA]"
                  />
                  {ch}
                </label>
              ))}
            </div>
            <p className="mt-1 text-[10.5px] text-slate-500 dark:text-slate-400">
              Pesan tetap dapat dibaca di inbox. Pengiriman eksternal memerlukan gateway terkonfigurasi.
            </p>
          </fieldset>
        </>
      )}
    </section>
  );
}

export function StudentDossier({ studentId, ...c }: Context & { studentId: string }) {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const ac = new AbortController();
    request(c, 'students/' + encodeURIComponent(studentId) + '/dossier', undefined, 'GET', ac.signal)
      .then(setData)
      .catch(e => {
        if (!ac.signal.aborted) setError(e.message);
      });
    return () => ac.abort();
  }, [c.token, c.schoolId, studentId]);

  if (error)
    return (
      <p role="alert" className="text-xs font-medium text-rose-700 dark:text-rose-400">
        {error}
      </p>
    );
  if (!data)
    return (
      <p role="status" className="text-xs text-stone-500">
        Memuat riwayat siswa…
      </p>
    );

  const sections = [
    ['Presensi', data.attendance, (r: any) => [r.date, r.status]],
    ['Nilai', data.grades, (r: any) => [r.title, r.score]],
    ['Rapor', data.reportCards, (r: any) => [r.status, r.finalAverage]],
    ['Tagihan', data.invoices, (r: any) => [r.title, r.status, String(r.amountDue - r.amountPaid)]],
    ['Peminjaman buku', data.loans, (r: any) => [r.title, r.status, r.dueDate]],
  ] as const;

  return (
    <section className="max-h-[52vh] space-y-2 overflow-y-auto">
      {sections.map(
        ([name, rows, format]) =>
          rows !== null && (
            <details key={name} className="rounded-xl border border-stone-200 p-2.5 dark:border-slate-800">
              <summary className="cursor-pointer text-sm font-medium">
                {name} ({rows.length})
              </summary>
              {rows.map((r: any) => (
                <div key={r.id} className="border-t border-stone-100 py-1 text-xs tabular-nums dark:border-slate-800">
                  {format(r).join(' · ')}
                </div>
              ))}
              {rows.length > 0 && (
                <button
                  type="button"
                  className="mt-1 text-xs font-semibold text-indigo-700 underline dark:text-indigo-300"
                  onClick={() => downloadCsv(name, rows.map(format))}
                >
                  Ekspor {name}
                </button>
              )}
            </details>
          ),
      )}
      {data.wallet && (
        <p className="text-sm font-semibold tabular-nums">
          Saldo dompet: Rp {data.wallet.balance.toLocaleString('id-ID')}
        </p>
      )}
    </section>
  );
}

export function ServiceWorkspace({
  role,
  kind,
  modules,
  demo,
  ...c
}: Context & { role: string; kind: 'library' | 'canteen'; modules: string[]; demo: boolean }) {
  const [payments, setPayments] = useState<any[]>([]);
  const [report, setReport] = useState<any>(null);
  const [enabled, setEnabled] = useState(false);
  const [paymentMode, setPaymentMode] = useState<string>(demo ? 'DEMO_WALLET' : 'NOT_CONFIGURED');
  const [data, setData] = useState<any[]>([]);
  const [loans, setLoans] = useState<any[]>([]);
  const [borrowers, setBorrowers] = useState<any[]>([]);
  const [student, setStudent] = useState('');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [item, setItem] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [confirmOrder, setConfirmOrder] = useState(false);
  const [status, setStatus] = useState('');
  const [orderKey, setOrderKey] = useState(() => crypto.randomUUID());
  const [wallet, setWallet] = useState<any>(null);

  const isCanteenStaff = ['CANTEEN_OPERATOR', 'SCHOOL_ADMIN', 'SCHOOL_PRINCIPAL', 'YAYASAN_ADMIN'].includes(role);

  const load = async () => {
    try {
      const catalog = await request(c, kind === 'library' ? 'library/books' : 'canteen/items');
      setData(catalog);
      if (kind === 'library') {
        setLoans(await request(c, 'library/my-loans'));
        if (role === 'LIBRARIAN') setBorrowers(await request(c, 'library/borrowers'));
      } else {
        if (isCanteenStaff) {
          setBorrowers(await request(c, demo ? 'wallets' : 'canteen/buyers'));
          setReport(await request(c, 'canteen/report').catch(() => null));
        } else if (role === 'STUDENT') {
          const own = await request(c, 'canteen/me');
          setStudent(own.studentId);
          setWallet(own.wallet);
        }
        const cfg = await request(c, 'canteen/payment-config').catch(() => ({ enabled: false, mode: demo ? 'DEMO_WALLET' : 'NOT_CONFIGURED' }));
        setEnabled(Boolean(cfg.enabled));
        setPaymentMode(cfg.mode || (demo ? 'DEMO_WALLET' : 'NOT_CONFIGURED'));
        setPayments(await request(c, 'canteen/payments').catch(() => []));
      }
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat');
    }
  };

  useEffect(() => {
    void load();
  }, [c.schoolId, c.token, kind, role]);

  useEffect(() => {
    if (kind !== 'canteen' || demo || !payments.some(p => p.status === 'PENDING' && p.checkoutState === 'CREATING')) return;
    const timer = setTimeout(() => void load(), 5000);
    return () => clearTimeout(timer);
  }, [payments, kind, demo]);

  const run = async (path: string, body: unknown) => {
    setBusy(true);
    setStatus('');
    setError('');
    try {
      await request(c, path, body);
      setStatus('Berhasil disimpan');
      setOrderKey(crypto.randomUUID());
      setCart({});
      setConfirmOrder(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal');
    } finally {
      setBusy(false);
    }
  };

  const selected = data.find(d => d.id === item);

  const updateCart = (itemId: string, delta: number) => {
    const product = data.find(d => d.id === itemId);
    if (!product) return;
    setOrderKey(crypto.randomUUID());
    setConfirmOrder(false);
    setCart(prev => {
      const nextQty = (prev[itemId] || 0) + delta;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      return { ...prev, [itemId]: Math.min(nextQty, product.stock || 1) };
    });
  };

  const cartLines = Object.entries(cart)
    .map(([itemId, qty]) => {
      const product = data.find(d => d.id === itemId);
      return product && qty > 0 ? { itemId, qty, name: product.name, price: product.price, stock: product.stock } : null;
    })
    .filter((x): x is { itemId: string; qty: number; name: string; price: number; stock: number } => Boolean(x));

  const cartTotal = cartLines.reduce((sum, l) => sum + l.price * l.qty, 0);

  const submitCanteenOrder = async () => {
    if (!cartLines.length || !student) return;
    const items = cartLines.map(({ itemId, qty }) => ({ itemId, qty }));
    if (demo) {
      await run('canteen/order', { studentId: student, items, paymentMethod: 'WALLET', idempotencyKey: orderKey });
      return;
    }
    setBusy(true);
    setError('');
    setStatus('');
    try {
      const o = await request(c, 'canteen/checkout', { studentId: student, items, idempotencyKey: orderKey });
      setStatus(o.paymentUrl ? 'Pesanan siap dibayar melalui Midtrans.' : 'Pesanan dicatat; worker menyiapkan tautan pembayaran Midtrans.');
      setOrderKey(crypto.randomUUID());
      setCart({});
      setConfirmOrder(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal membuat pesanan');
    } finally {
      setBusy(false);
    }
  };

  const canPayCanteen =
    !busy &&
    cartLines.length > 0 &&
    Boolean(student) &&
    (demo
      ? modules.includes('M12') && (role !== 'STUDENT' || (Boolean(wallet) && !wallet.isFrozen))
      : enabled);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-serif text-xl font-bold text-stone-900 dark:text-white">
          {kind === 'library' ? 'Perpustakaan' : 'Kantin sekolah'}
        </h1>
        {kind === 'canteen' && (
          <span className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-medium text-stone-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            Mode pembayaran:{' '}
            {paymentMode === 'SANDBOX'
              ? 'Midtrans Sandbox'
              : paymentMode === 'PRODUCTION'
                ? 'Midtrans Produksi'
                : paymentMode === 'DEMO_WALLET'
                  ? 'Dompet Demo Sintetis'
                  : 'Gateway Belum Dikonfigurasi'}
          </span>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </p>
      )}

      <input
        aria-label="Cari katalog"
        value={search}
        onChange={e => setSearch(e.target.value)}
        placeholder="Cari katalog…"
        className="w-full rounded-xl border border-stone-300 bg-white p-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
      />

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {data
          .filter(d => String(d.title || d.name).toLowerCase().includes(search.toLowerCase()))
          .map(d => {
            const inCart = cart[d.id] || 0;
            const outOfStock = kind === 'canteen' && (!d.isAvailable || d.stock <= 0);
            return (
              <div
                key={d.id}
                data-record-id={d.id}
                className={`flex flex-col justify-between rounded-xl border bg-white p-3 text-left transition dark:bg-[#141c28] ${
                  item === d.id || inCart > 0
                    ? 'border-indigo-500 ring-1 ring-indigo-500/20'
                    : 'border-[#e8e3d8] dark:border-slate-800'
                }`}
              >
                <button
                  type="button"
                  aria-pressed={item === d.id || inCart > 0}
                  disabled={outOfStock}
                  onClick={() => {
                    if (kind === 'library') {
                      if (item !== d.id) setOrderKey(crypto.randomUUID());
                      setItem(d.id);
                    } else if (!outOfStock) {
                      updateCart(d.id, 1);
                    }
                  }}
                  className="text-left"
                >
                  <strong className="text-sm text-stone-900 dark:text-slate-100">{d.title || d.name}</strong>
                  <p className="mt-0.5 text-xs text-stone-600 dark:text-slate-400 tabular-nums">
                    {kind === 'library'
                      ? `${d.author} · tersedia ${d.availableCopies}`
                      : `Rp ${d.price.toLocaleString('id-ID')} · stok ${d.stock}${!d.isAvailable ? ' · nonaktif' : ''}`}
                  </p>
                </button>
                {kind === 'canteen' && !outOfStock && (
                  <div className="mt-2.5 flex items-center justify-between border-t border-stone-100 pt-2 dark:border-slate-800">
                    <span className="text-[11px] text-stone-500">Keranjang</span>
                    <div className="flex items-center gap-1.5">
                      {inCart > 0 && (
                        <>
                          <button
                            type="button"
                            aria-label={`Kurangi ${d.name}`}
                            onClick={() => updateCart(d.id, -1)}
                            className="h-7 w-7 rounded-lg border border-stone-300 text-xs font-bold dark:border-slate-700"
                          >
                            −
                          </button>
                          <span className="w-6 text-center font-mono text-xs font-bold tabular-nums">{inCart}</span>
                        </>
                      )}
                      <button
                        type="button"
                        aria-label={`Tambah ${d.name}`}
                        disabled={inCart >= d.stock}
                        onClick={() => updateCart(d.id, 1)}
                        className="rounded-lg bg-indigo-950 px-2.5 py-1 text-xs font-semibold text-white dark:bg-indigo-600"
                      >
                        {inCart > 0 ? '+' : 'Tambah'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
      </div>

      {kind === 'library' && role === 'LIBRARIAN' && (
        <form
          onSubmit={e => {
            e.preventDefault();
            void run('library/borrow', { studentId: student, bookId: item, durationDays: 7 });
          }}
          className="space-y-2 rounded-2xl border border-[#e8e3d8] bg-white p-4 dark:border-slate-800 dark:bg-[#141c28]"
        >
          <h2 className="font-serif text-base font-bold">Catat peminjaman</h2>
          <p className="text-xs text-stone-600 dark:text-slate-400">{selected?.title || 'Pilih buku dari katalog'}</p>
          <select
            aria-label="Pilih peminjam"
            className="w-full rounded-xl border border-stone-300 bg-white p-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            required
            value={student}
            onChange={e => {
              setOrderKey(crypto.randomUUID());
              setStudent(e.target.value);
            }}
          >
            <option value="">Pilih siswa</option>
            {borrowers.map(s => (
              <option key={s.id} value={s.id}>
                {s.fullName} · {s.nis}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-xl bg-indigo-950 px-4 py-2 text-xs font-semibold text-white dark:bg-indigo-600"
            disabled={busy || !item || !student || !selected?.availableCopies}
          >
            Pinjam 7 hari
          </button>
        </form>
      )}

      {kind === 'library' && (
        <section className="rounded-2xl border border-[#e8e3d8] bg-white p-4 dark:border-slate-800 dark:bg-[#141c28]">
          <h2 className="font-serif text-base font-bold">Riwayat peminjaman</h2>
          {loans.map(l => (
            <article key={l.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 py-2.5 text-xs dark:border-slate-800">
              <div>
                <strong className="text-sm">{l.title}</strong>
                <p className="text-stone-500 tabular-nums">
                  {l.studentName} · {l.status} · Jatuh tempo {l.dueDate}
                </p>
              </div>
              {role === 'LIBRARIAN' && l.status !== 'RETURNED' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void run('library/return', { loanId: l.id })}
                  className="rounded-xl border border-stone-300 px-3 py-1.5 text-xs font-semibold dark:border-slate-700"
                >
                  Catat pengembalian
                </button>
              )}
            </article>
          ))}
          {!loans.length && <p className="mt-2 text-xs text-stone-500">Belum ada pinjaman.</p>}
        </section>
      )}

      {kind === 'canteen' && (
        <div className="space-y-4">
          <div className="space-y-3 rounded-2xl border border-[#e8e3d8] bg-white p-4 dark:border-slate-800 dark:bg-[#141c28]">
            <h2 className="font-serif text-base font-bold">Keranjang &amp; Pembelian</h2>
            {role === 'STUDENT' && wallet && (
              <p className="text-xs text-stone-600 dark:text-slate-300 tabular-nums">
                Saldo Rp {wallet.balance.toLocaleString('id-ID')} · batas harian Rp{' '}
                {wallet.dailySpendingLimit.toLocaleString('id-ID')}
                {wallet.isFrozen ? ' · dibekukan' : ''}
              </p>
            )}
            {!demo && (
              <p className="text-xs text-stone-500 dark:text-slate-400">
                {enabled
                  ? 'Pembayaran melalui Midtrans Snap; total dihitung ulang di server dan status diverifikasi melalui webhook serta rekonsiliasi server.'
                  : 'Gateway pembayaran Midtrans belum diaktifkan pada profil environment ini.'}
              </p>
            )}
            {isCanteenStaff && (
              <select
                aria-label="Pilih siswa kantin"
                className="w-full rounded-xl border border-stone-300 bg-white p-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                value={student}
                onChange={e => {
                  setOrderKey(crypto.randomUUID());
                  setStudent(e.target.value);
                }}
              >
                <option value="">Pilih siswa</option>
                {borrowers.map(s => (
                  <option key={s.studentId} value={s.studentId}>
                    {s.studentName}
                  </option>
                ))}
              </select>
            )}

            {cartLines.length === 0 ? (
              <p className="text-xs text-stone-500 dark:text-slate-400">
                Pilih satu atau lebih produk dari katalog di atas untuk menambahkan ke keranjang.
              </p>
            ) : (
              <div className="space-y-2 rounded-xl border border-stone-200 bg-stone-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50">
                {cartLines.map(line => (
                  <div key={line.itemId} className="flex items-center justify-between gap-2 text-xs">
                    <span>
                      {line.name} × <strong className="tabular-nums">{line.qty}</strong>
                    </span>
                    <span className="font-mono font-semibold tabular-nums">
                      Rp {(line.price * line.qty).toLocaleString('id-ID')}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between border-t border-stone-200 pt-2 text-sm font-bold dark:border-slate-800">
                  <span>Total perkiraan (diverifikasi server)</span>
                  <span className="font-mono tabular-nums">Rp {cartTotal.toLocaleString('id-ID')}</span>
                </div>
              </div>
            )}

            {confirmOrder ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100">
                <span>
                  {demo
                    ? `Konfirmasi pembelian ${cartLines.length} produk senilai Rp ${cartTotal.toLocaleString('id-ID')} menggunakan dompet demo?`
                    : `Buat transaksi Midtrans Snap untuk ${cartLines.length} produk senilai Rp ${cartTotal.toLocaleString('id-ID')}?`}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={!canPayCanteen}
                    onClick={() => void submitCanteenOrder()}
                    className="rounded-lg bg-indigo-950 px-3 py-1.5 font-semibold text-white dark:bg-indigo-600"
                  >
                    Ya, proses sekarang
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmOrder(false)}
                    className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 font-medium text-stone-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    Batal
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={!canPayCanteen}
                onClick={() => setConfirmOrder(true)}
                className="rounded-xl bg-indigo-950 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-900 dark:bg-indigo-600"
              >
                Bayar Rp {cartTotal.toLocaleString('id-ID')}
              </button>
            )}
          </div>

          {payments.length > 0 && (
            <section className="space-y-2 rounded-2xl border border-[#e8e3d8] bg-white p-4 dark:border-slate-800 dark:bg-[#141c28]">
              <h2 className="font-serif text-base font-bold">Riwayat pembayaran gateway</h2>
              {payments.map(p => (
                <article
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 py-2.5 text-xs dark:border-slate-800"
                >
                  <div>
                    <strong className="font-mono text-sm tabular-nums">
                      Rp {p.amount.toLocaleString('id-ID')} · {p.status}
                    </strong>
                    <p className="text-stone-600 dark:text-slate-400">
                      {p.items.map((i: any) => `${i.name} × ${i.qty}`).join(', ')}
                    </p>
                    {p.providerStatus && (
                      <p className="text-[11px] text-stone-500">Status provider: {p.providerStatus}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {p.status === 'PENDING' && p.paymentUrl && (
                      <a
                        className="rounded-xl bg-indigo-950 px-3 py-1.5 font-semibold text-white dark:bg-indigo-600"
                        href={p.paymentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Buka pembayaran Midtrans
                      </a>
                    )}
                    {!demo && ['PENDING', 'PAID', 'REVIEW'].includes(p.status) && (
                      <button
                        type="button"
                        disabled={busy}
                        className="rounded-xl border border-stone-300 px-3 py-1.5 font-semibold dark:border-slate-700"
                        onClick={() => void run('canteen/payments/' + p.id + '/reconcile', {})}
                      >
                        Periksa status
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </section>
          )}

          {isCanteenStaff && report && (
            <section className="space-y-3 rounded-2xl border border-[#e8e3d8] bg-white p-4 dark:border-slate-800 dark:bg-[#141c28]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-base font-bold">Laporan penjualan kantin</h2>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv('laporan-kantin', [
                      ['Produk', 'Qty Terjual', 'Pendapatan (IDR)'],
                      ...(report.topItems || []).map((i: any) => [i.name, i.qty, i.revenue]),
                    ])
                  }
                  className="rounded-xl border border-stone-300 px-3 py-1.5 text-xs font-semibold dark:border-slate-700"
                >
                  Ekspor laporan CSV
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4">
                <div className="rounded-xl border border-stone-200 p-2.5 dark:border-slate-800">
                  <span className="text-stone-500">Total lunas</span>
                  <p className="mt-1 font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    Rp {Number(report.totalSettledAmount || 0).toLocaleString('id-ID')}
                  </p>
                </div>
                <div className="rounded-xl border border-stone-200 p-2.5 dark:border-slate-800">
                  <span className="text-stone-500">Gateway lunas</span>
                  <p className="mt-1 font-mono text-sm font-bold tabular-nums">
                    {report.gateway?.PAID?.count || 0} trx · Rp {Number(report.gateway?.PAID?.amount || 0).toLocaleString('id-ID')}
                  </p>
                </div>
                <div className="rounded-xl border border-stone-200 p-2.5 dark:border-slate-800">
                  <span className="text-stone-500">Menunggu / Review</span>
                  <p className="mt-1 font-mono text-sm font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                    {report.gateway?.PENDING?.count || 0} / {report.gateway?.REVIEW?.count || 0}
                  </p>
                </div>
                <div className="rounded-xl border border-stone-200 p-2.5 dark:border-slate-800">
                  <span className="text-stone-500">Dompet siswa</span>
                  <p className="mt-1 font-mono text-sm font-bold tabular-nums">
                    {report.wallet?.count || 0} trx · Rp {Number(report.wallet?.amount || 0).toLocaleString('id-ID')}
                  </p>
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      {status && (
        <p role="status" className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
          {status}
        </p>
      )}
    </section>
  );
}
