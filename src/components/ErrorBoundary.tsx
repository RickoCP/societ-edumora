import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  title?: string;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  private static isStaleModuleError(error: unknown): boolean {
    const msg = error instanceof Error ? error.message : String(error || '');
    return /Invalid hook call|Failed to fetch dynamically imported module|Importing a module script failed|Outdated Optimize Dep/i.test(msg);
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const isStale = ErrorBoundary.isStaleModuleError(error);
    return {
      hasError: true,
      message: isStale
        ? 'Pembaruan aplikasi terdeteksi. Memuat ulang halaman agar seluruh modul sinkron…'
        : error instanceof Error
          ? error.message
          : 'Terjadi kesalahan saat memuat tampilan.',
    };
  }

  override componentDidCatch(error: unknown) {
    if (ErrorBoundary.isStaleModuleError(error) && typeof window !== 'undefined') {
      const key = 'edumora.chunk.reload.ts';
      const last = Number(sessionStorage.getItem(key) || '0');
      if (Date.now() - last > 15_000) {
        sessionStorage.setItem(key, String(Date.now()));
        window.location.reload();
      }
    }
  }

  private handleReset = () => {
    if (this.state.message.includes('Pembaruan aplikasi terdeteksi') && typeof window !== 'undefined') {
      window.location.reload();
      return;
    }
    this.setState({ hasError: false, message: '' });
    this.props.onReset?.();
  };

  override render() {
    if (this.state.hasError) {
      return (
        <section
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50/70 p-5 text-stone-900 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-slate-100"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
            <div className="min-w-0 flex-1 space-y-2">
              <h2 className="font-serif text-base font-bold">
                {this.props.title || 'Tampilan modul mengalami kendala'}
              </h2>
              <p className="text-sm text-stone-700 dark:text-slate-300">
                {this.state.message || 'Muat ulang bagian ini untuk melanjutkan pekerjaan Anda.'}
              </p>
              <button
                type="button"
                onClick={this.handleReset}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-indigo-950 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-900 dark:bg-indigo-600 dark:hover:bg-indigo-500"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Coba muat ulang
              </button>
            </div>
          </div>
        </section>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
