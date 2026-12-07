import React, { useState, useEffect } from 'react';
import {
  Palette,
  Sun,
  Moon,
  Monitor,
  Check,
  X,
  Building,
  Sparkles,
  ShieldCheck,
  RotateCcw,
  Sliders,
  Type
} from 'lucide-react';

export interface ThemeConfig {
  mode: 'light' | 'dark' | 'system';
  primaryPreset: 'navy' | 'emerald' | 'burgundy' | 'indigo' | 'amber';
  borderRadius: 'sm' | 'md' | 'lg' | 'xl';
  fontFamily: 'sans' | 'editorial';
  schoolName?: string;
  motto?: string;
}

const PRIMARY_PRESETS = [
  { id: 'navy', label: 'Edumora Ink & Gold', primaryColor: '#19183F', accentColor: '#B48228', ringColor: 'ring-[#19183F]', bgClass: 'bg-[#19183F]' },
  { id: 'emerald', label: 'Emerald Campus', primaryColor: '#064e3b', accentColor: '#059669', ringColor: 'ring-emerald-900', bgClass: 'bg-[#064e3b]' },
  { id: 'burgundy', label: 'Heritage Wine', primaryColor: '#881337', accentColor: '#e11d48', ringColor: 'ring-rose-900', bgClass: 'bg-[#881337]' },
  { id: 'indigo', label: 'Royal Academy', primaryColor: '#312e81', accentColor: '#4f46e5', ringColor: 'ring-indigo-700', bgClass: 'bg-[#312e81]' },
  { id: 'amber', label: 'Warm Ochre', primaryColor: '#78350f', accentColor: '#d97706', ringColor: 'ring-amber-900', bgClass: 'bg-[#78350f]' },
] as const;

interface ThemeSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSchoolName?: string;
}

export const ThemeSettingsModal: React.FC<ThemeSettingsModalProps> = ({
  isOpen,
  onClose,
  currentSchoolName = 'SD Nusantara Utama'
}) => {
  const [theme, setTheme] = useState<ThemeConfig>(() => {
    try {
      const saved = localStorage.getItem('edumora_theme_config');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      // fallback
    }
    return {
      mode: 'light',
      primaryPreset: 'navy',
      borderRadius: 'lg',
      fontFamily: 'sans',
      schoolName: currentSchoolName,
      motto: 'Unggul dalam Akhlak, Cerdas dalam Sains & Teknologi'
    };
  });

  const [previewSuccess, setPreviewSuccess] = useState(false);

  // Apply theme to DOM
  useEffect(() => {
    const root = document.documentElement;
    const isDark =
      theme.mode === 'dark' ||
      (theme.mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    const preset = PRIMARY_PRESETS.find((p) => p.id === theme.primaryPreset) || PRIMARY_PRESETS[0];
    root.style.setProperty('--brand-primary', preset.primaryColor);
    root.style.setProperty('--brand-accent', preset.accentColor);

    try {
      localStorage.setItem('edumora_theme_config', JSON.stringify(theme));
    } catch (e) {
      // ignore
    }
  }, [theme]);

  if (!isOpen) return null;

  const handleReset = () => {
    setTheme({
      mode: 'light',
      primaryPreset: 'navy',
      borderRadius: 'lg',
      fontFamily: 'sans',
      schoolName: currentSchoolName,
      motto: 'Unggul dalam Akhlak, Cerdas dalam Sains & Teknologi'
    });
  };

  const handleSave = () => {
    setPreviewSuccess(true);
    setTimeout(() => {
      setPreviewSuccess(false);
      onClose();
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-[#fdfbf7] dark:bg-slate-900 border border-[#e6e1d8] dark:border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden my-auto animate-in fade-in duration-200">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#e6e1d8] dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-900/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 flex items-center justify-center text-amber-800 dark:text-amber-400">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-slate-900 dark:text-slate-100 text-base flex items-center gap-2">
                Dynamic Theme & Brand Engine
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80">
                  Modern Academic
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sesuaikan identitas warna institusi, mode tampilan, dan tipografi sekolah.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg transition-colors cursor-pointer"
            aria-label="Tutup pengaturan tema"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 space-y-6 max-h-[72vh] overflow-y-auto">
          {/* Mode Selector */}
          <div>
            <label className="text-xs font-semibold tracking-wide uppercase text-slate-600 dark:text-slate-400 mb-2.5 block">
              Mode Pencahayaan (Lighting Mode)
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setTheme((prev) => ({ ...prev, mode: 'light' }))}
                className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                  theme.mode === 'light'
                    ? 'border-indigo-800 dark:border-indigo-400 bg-white dark:bg-slate-800 text-indigo-900 dark:text-indigo-200 shadow-sm ring-2 ring-indigo-800/20'
                    : 'border-[#e6e1d8] dark:border-slate-800 bg-white/70 dark:bg-slate-800/40 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                }`}
              >
                <Sun className="w-4 h-4 text-amber-600" />
                <span>Kertas Akademik (Light)</span>
              </button>

              <button
                type="button"
                onClick={() => setTheme((prev) => ({ ...prev, mode: 'dark' }))}
                className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                  theme.mode === 'dark'
                    ? 'border-indigo-800 dark:border-indigo-400 bg-white dark:bg-slate-800 text-indigo-900 dark:text-indigo-200 shadow-sm ring-2 ring-indigo-800/20'
                    : 'border-[#e6e1d8] dark:border-slate-800 bg-white/70 dark:bg-slate-800/40 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                }`}
              >
                <Moon className="w-4 h-4 text-indigo-400" />
                <span>Night Slate (Dark)</span>
              </button>

              <button
                type="button"
                onClick={() => setTheme((prev) => ({ ...prev, mode: 'system' }))}
                className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                  theme.mode === 'system'
                    ? 'border-indigo-800 dark:border-indigo-400 bg-white dark:bg-slate-800 text-indigo-900 dark:text-indigo-200 shadow-sm ring-2 ring-indigo-800/20'
                    : 'border-[#e6e1d8] dark:border-slate-800 bg-white/70 dark:bg-slate-800/40 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                }`}
              >
                <Monitor className="w-4 h-4 text-slate-500" />
                <span>Ikuti Sistem</span>
              </button>
            </div>
          </div>

          {/* Institutional Palette Presets */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-xs font-semibold tracking-wide uppercase text-slate-600 dark:text-slate-400 block">
                Palet Identitas Institusi / Sekolah
              </label>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">WCAG AA Compliant</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {PRIMARY_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setTheme((prev) => ({ ...prev, primaryPreset: preset.id }))}
                  className={`p-3 rounded-xl border flex items-center gap-3 transition-all cursor-pointer text-left ${
                    theme.primaryPreset === preset.id
                      ? 'border-indigo-900 dark:border-indigo-400 bg-white dark:bg-slate-800 shadow-xs ring-2 ring-indigo-900/15'
                      : 'border-[#e6e1d8] dark:border-slate-800 bg-white/60 dark:bg-slate-800/30 hover:bg-white dark:hover:bg-slate-800'
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-lg ${preset.bgClass} flex items-center justify-center shrink-0 shadow-xs text-white`}
                  >
                    {theme.primaryPreset === preset.id && <Check className="w-4 h-4 stroke-[3]" />}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">{preset.label}</p>
                    <p className="text-[10px] text-slate-500 font-mono">{preset.primaryColor}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Border Radius scale */}
          <div>
            <label className="text-xs font-semibold tracking-wide uppercase text-slate-600 dark:text-slate-400 mb-2.5 block">
              Karakter Sudut (Corner Curvature)
            </label>
            <div className="grid grid-cols-4 gap-2.5">
              {[
                { id: 'sm', label: 'Tegas (6px)', class: 'rounded-sm' },
                { id: 'md', label: 'Klasik (8px)', class: 'rounded-md' },
                { id: 'lg', label: 'Akademik (12px)', class: 'rounded-xl' },
                { id: 'xl', label: 'Modern (16px)', class: 'rounded-2xl' },
              ].map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setTheme((prev) => ({ ...prev, borderRadius: r.id as any }))}
                  className={`p-2.5 text-center text-xs font-semibold border transition-all cursor-pointer ${r.class} ${
                    theme.borderRadius === r.id
                      ? 'border-indigo-900 dark:border-indigo-400 bg-white dark:bg-slate-800 text-indigo-900 dark:text-indigo-200 ring-2 ring-indigo-900/15'
                      : 'border-[#e6e1d8] dark:border-slate-800 bg-white/50 dark:bg-slate-800/30 text-slate-600 dark:text-slate-300 hover:bg-white'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {/* Live School Branding Preview */}
          <div className="p-4 bg-white dark:bg-slate-800/80 border border-[#e6e1d8] dark:border-slate-800 rounded-xl space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                Pratinjau Kartu Identitas Sekolah (Live Preview)
              </span>
              <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800/60">
                Akreditasi A Unggul
              </span>
            </div>

            <div className="flex items-center gap-3.5 pt-1">
              <div className="w-12 h-12 rounded-xl bg-indigo-950 text-amber-400 flex items-center justify-center font-bold text-lg border border-amber-400/30 shadow-xs">
                ED
              </div>
              <div>
                <h4 className="font-serif font-bold text-base text-slate-900 dark:text-slate-100">
                  {currentSchoolName}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 italic">
                  &ldquo;{theme.motto}&rdquo;
                </p>
                <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                  NPSN: 20109988 &bull; Tapel 2024/2025 Ganjil &bull; Kurikulum Merdeka
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-white dark:bg-slate-900/90 border-t border-[#e6e1d8] dark:border-slate-800 flex items-center justify-between">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Bawaan</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-indigo-950 hover:bg-indigo-900 dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-lg shadow-sm transition-all cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{previewSuccess ? 'Tersimpan!' : 'Terapkan Tema'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
