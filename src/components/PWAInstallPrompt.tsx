import React, { useState } from 'react';
import { Download, Wifi, WifiOff, X, Share2, PlusSquare, Sparkles, CheckCircle2 } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';

interface PWAInstallPromptProps {
  variant?: 'banner' | 'header-button' | 'settings';
}

export const PWAInstallPrompt: React.FC<PWAInstallPromptProps> = ({ variant = 'banner' }) => {
  const { isInstallable, isInstalled, isIOS, isOnline, installApp } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [installing, setInstalling] = useState(false);

  const handleInstallClick = async () => {
    if (isIOS) {
      setShowIOSGuide(true);
      return;
    }
    setInstalling(true);
    try {
      await installApp();
    } finally {
      setInstalling(false);
    }
  };

  // Header quick button variant
  if (variant === 'header-button') {
    if (isInstalled) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 rounded-md">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span className="hidden sm:inline">PWA Standalone</span>
        </span>
      );
    }

    return (
      <>
        <button
          onClick={handleInstallClick}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/60 border border-amber-300/80 dark:border-amber-700/80 rounded-md transition-all shadow-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          title="Pasang Edumora sebagai Progressive Web App di perangkat"
        >
          <Download className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
          <span className="hidden md:inline">Install PWA</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 max-w-sm w-full shadow-2xl">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-serif font-bold text-base text-slate-900 dark:text-slate-100">
                  Pasang Edumora di iOS Safari
                </h3>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-md"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mb-4 leading-relaxed">
                Untuk memasang Edumora pada iPhone atau iPad Anda tanpa App Store:
              </p>
              <div className="space-y-2.5 text-xs text-slate-700 dark:text-slate-200 mb-5">
                <div className="flex items-center gap-2.5 p-2 bg-slate-50 dark:bg-slate-800/60 rounded-lg">
                  <Share2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span>1. Ketuk tombol <strong>Bagikan (Share)</strong> di bilah navigasi Safari</span>
                </div>
                <div className="flex items-center gap-2.5 p-2 bg-slate-50 dark:bg-slate-800/60 rounded-lg">
                  <PlusSquare className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span>2. Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama</strong></span>
                </div>
              </div>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2 text-xs font-semibold text-white bg-indigo-900 hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-lg transition-colors cursor-pointer"
              >
                Saya Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  // Banner Variant (Displayed at top of app when appropriate or offline)
  return (
    <>
      {/* Offline Alert Banner (M49 Offline Education Mode) */}
      {!isOnline && (
        <div className="bg-amber-800 text-amber-50 px-4 py-2 text-xs flex items-center justify-between border-b border-amber-900/50 shadow-xs">
          <div className="flex items-center gap-2">
            <WifiOff className="w-4 h-4 text-amber-300 animate-pulse" />
            <span>
              <strong>Modus Offline Aktif (M49)</strong> — Koneksi internet terputus. Data yang sudah terbuka mungkin masih tersedia. Presensi offline pada paket yang mendukung harus disinkronkan secara eksplisit; data akun tidak dicache.
            </span>
          </div>
          <span className="text-[11px] font-mono uppercase bg-amber-950/60 px-2 py-0.5 rounded text-amber-200">
            Offline
          </span>
        </div>
      )}

      {/* Install App Promo Banner */}
      {!isInstalled && (isInstallable || isIOS) && !bannerDismissed && (
        <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-indigo-950 text-white px-4 py-2.5 text-xs flex items-center justify-between border-b border-indigo-800/50">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-indigo-800/80 border border-indigo-700/80 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-amber-300" />
            </div>
            <div>
              <p className="font-semibold text-slate-100 flex items-center gap-1.5">
                Pasang Edumora App untuk Pengalaman Belajar Cepat & Offline
              </p>
              <p className="text-[11px] text-slate-300 hidden sm:block">
                Akses cepat dari Home Screen tanpa unduhan berat, hemat kuota data, tanpa penyimpanan data sensitif pada cache.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleInstallClick}
              disabled={installing}
              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-xs shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isIOS ? 'Cara Pasang iOS' : 'Pasang Sekarang'}</span>
            </button>
            <button
              onClick={() => setBannerDismissed(true)}
              className="p-1.5 text-slate-400 hover:text-white rounded-md transition-colors"
              title="Tutup banner"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* iOS Modal */}
      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 max-w-sm w-full shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-serif font-bold text-base text-slate-900 dark:text-slate-100">
                Pasang Edumora di iOS Safari
              </h3>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mb-4 leading-relaxed">
              Untuk memasang Edumora pada iPhone atau iPad Anda tanpa App Store:
            </p>
            <div className="space-y-2.5 text-xs text-slate-700 dark:text-slate-200 mb-5">
              <div className="flex items-center gap-2.5 p-2 bg-slate-50 dark:bg-slate-800/60 rounded-lg">
                <Share2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span>1. Ketuk tombol <strong>Bagikan (Share)</strong> di bilah navigasi Safari</span>
              </div>
              <div className="flex items-center gap-2.5 p-2 bg-slate-50 dark:bg-slate-800/60 rounded-lg">
                <PlusSquare className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span>2. Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama</strong></span>
              </div>
            </div>
            <button
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2 text-xs font-semibold text-white bg-indigo-900 hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-lg transition-colors cursor-pointer"
            >
              Saya Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
};

