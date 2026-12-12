import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';

const STORAGE_KEY = 'edumora:oidc-pending';
const randomHex = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), x => x.toString(16).padStart(2, '0')).join('');
const toBase64Url = (v: Uint8Array) =>
  btoa(String.fromCharCode(...v)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');

type Pending = {
  tenantId: string;
  nonce: string;
  state: string;
  verifier: string;
  mode: 'login' | 'link';
  expiresAt: number;
};

const fieldCls =
  'mt-1 block w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';

export default function EnterpriseLogin({
  onComplete,
}: {
  onComplete: (session: any) => Promise<void>;
}) {
  const [enabled, setEnabled] = useState(false);
  const [pending, setPending] = useState<(Pending & { code: string }) | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch('/api/v1/auth/sso/config')
      .then(r => r.json())
      .then(j => setEnabled(j.data?.browserEnabled === true))
      .catch(() => {});

    const query = new URLSearchParams(window.location.search);
    if (!query.has('code') && !query.has('error')) return;
    const raw = sessionStorage.getItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
    window.history.replaceState(null, '', window.location.pathname + window.location.hash);
    try {
      const p = JSON.parse(raw || 'null') as Pending;
      if (!p || p.state !== query.get('state') || p.expiresAt < Date.now() || !query.get('code')) {
        throw Error();
      }
      setPending({ ...p, code: query.get('code')! });
    } catch {
      setMessage('Proses SSO ditolak atau kedaluwarsa. Mulai ulang.');
    }
  }, []);

  const post = async (path: string, body: unknown) => {
    const r = await fetch('/api/v1/auth/sso/' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const j = await r.json();
    if (!r.ok) throw Error(j.error?.message || 'SSO gagal');
    return j.data;
  };

  const [showSsoMfa, setShowSsoMfa] = useState(false);

  if (!enabled && !pending && !message) return null;

  return (
    <section className="space-y-3">
      {message && (
        <p
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200"
        >
          {message}
        </p>
      )}
      {pending ? (
        <form
          className="space-y-2.5"
          onSubmit={async e => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            setBusy(true);
            try {
              const session = await post('exchange', {
                ...pending,
                password: String(f.get('password') || '') || undefined,
                mfaCode: String(f.get('mfaCode') || '') || undefined,
              });
              setPending(null);
              await onComplete(session);
            } catch (err) {
              const errMsg = err instanceof Error ? err.message : 'SSO gagal';
              if (/mfa/i.test(errMsg)) {
                setShowSsoMfa(true);
                setMessage('Akun ini memerlukan kode MFA untuk menyelesaikan masuk SSO.');
              } else {
                setPending(null);
                setMessage(errMsg);
              }
            } finally {
              setBusy(false);
            }
          }}
        >
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {pending.mode === 'link'
              ? 'Verifikasi akun Edumora untuk menghubungkan identitas.'
              : 'Selesaikan autentikasi SSO.'}
          </p>
          {pending.mode === 'link' && (
            <input
              name="password"
              className={fieldCls}
              required
              type="password"
              autoComplete="current-password"
              placeholder="Kata sandi Edumora"
            />
          )}
          {showSsoMfa ? (
            <input
              name="mfaCode"
              className={fieldCls}
              autoComplete="one-time-code"
              placeholder="Masukkan kode MFA Edumora"
            />
          ) : (
            <button
              type="button"
              onClick={() => setShowSsoMfa(true)}
              className="text-xs font-semibold text-[#5B21B6] hover:underline dark:text-violet-300 cursor-pointer"
            >
              Punya kode MFA?
            </button>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              disabled={busy}
              className="inline-flex min-h-[42px] flex-1 items-center justify-center rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] px-4 py-2 text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
            >
              Selesaikan SSO
            </button>
            <button
              type="button"
              onClick={() => setPending(null)}
              className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold dark:border-slate-700 cursor-pointer"
            >
              Batal
            </button>
          </div>
        </form>
      ) : (
        enabled && (
          <form
            className="space-y-3"
            onSubmit={async e => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              setBusy(true);
              setMessage('');
              try {
                const state = randomHex();
                const verifier = toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
                const codeChallenge = toBase64Url(
                  new Uint8Array(
                    await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
                  )
                );
                const mode = String(f.get('mode')) as Pending['mode'];
                const result = await post('authorize', {
                  slug: String(f.get('slug')),
                  state,
                  codeChallenge,
                  mode,
                });
                sessionStorage.setItem(
                  STORAGE_KEY,
                  JSON.stringify({
                    tenantId: result.tenantId,
                    nonce: result.nonce,
                    state,
                    verifier,
                    mode,
                    expiresAt: Date.now() + 300000,
                  })
                );
                window.location.assign(result.url);
              } catch (err) {
                setMessage(err instanceof Error ? err.message : 'SSO gagal');
                setBusy(false);
              }
            }}
          >
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Slug Workspace Sekolah
              <input
                required
                name="slug"
                pattern="[a-z0-9][a-z0-9-]{2,49}"
                placeholder="yayasan-nusantara"
                className={fieldCls}
              />
            </label>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Mode Autentikasi
              <select name="mode" aria-label="Mode masuk" className={fieldCls}>
                <option value="login">Masuk dengan SSO Sekolah</option>
                <option value="link">Hubungkan akun pertama kali</option>
              </select>
            </label>
            <button
              disabled={busy}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] px-4 py-2 text-sm font-bold text-white disabled:opacity-50 cursor-pointer"
            >
              Lanjutkan ke Penyedia Identitas
            </button>
          </form>
        )
      )}
    </section>
  );
}
