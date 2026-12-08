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

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Terjadi kesalahan saat memuat tampilan.',
    };
  }

  override componentDidCatch(_error: unknown) {
    // Error details stay isolated from raw stack rendering in production UI.
  }

  private handleReset = () => {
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
