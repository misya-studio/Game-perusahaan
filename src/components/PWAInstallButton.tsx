import React, { useState } from 'react';
import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'default' | 'compact' | 'hero';
  showFallbackHint?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'default',
  showFallbackHint = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const canDirectInstall = isInstallable;
  const shouldRender = canDirectInstall || isIOS || showFallbackHint;
  if (!shouldRender) return null;

  const handleClick = async () => {
    if (canDirectInstall) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  const buttonClass =
    variant === 'compact'
      ? 'min-h-[34px] inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-semibold whitespace-nowrap active:scale-[0.98] transition-all cursor-pointer shrink-0'
      : variant === 'hero'
      ? 'w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs sm:text-sm font-semibold transition-all cursor-pointer backdrop-blur-xs'
      : 'inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title="Pasang Korpora CEO di HP / Perangkat"
        aria-label="Pasang Aplikasi Korpora CEO"
        className={buttonClass}
      >
        <Download className={variant === 'compact' ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0'} />
        {variant === 'compact' ? 'App' : canDirectInstall ? 'Pasang di HP' : 'Install di HP'}
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/60 backdrop-blur-[1px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3
                    id="pwa-install-guide-title"
                    className="font-display font-bold text-base text-slate-900 leading-tight"
                  >
                    Pasang Korpora CEO di HP
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Main layar penuh &amp; tetap bisa diakses saat offline
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Tutup panduan instalasi"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-xs text-slate-700 leading-relaxed list-decimal list-inside bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                <li>
                  Buka game ini di <strong>Safari</strong> (iPhone / iPad).
                </li>
                <li>
                  Ketuk tombol <strong className="inline-flex items-center gap-1"><Share className="w-3.5 h-3.5 text-sky-700" /> Share / Bagikan</strong> di bilah bawah.
                </li>
                <li>
                  Gulir ke bawah lalu pilih <strong>Add to Home Screen</strong> (<em>Tambah ke Layar Utama</em>).
                </li>
                <li>
                  Ketuk <strong>Add / Tambah</strong> — ikon <strong>Korpora CEO</strong> langsung muncul di layar utama HP.
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-xs text-slate-700 leading-relaxed list-decimal list-inside bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                <li>
                  Buka link game ini di <strong>Chrome / Edge</strong> di HP Android.
                </li>
                <li>
                  Ketuk ikon menu <strong>⋮</strong> di pojok kanan atas browser.
                </li>
                <li>
                  Pilih <strong>Install app</strong> atau <strong>Tambahkan ke layar utama</strong>.
                </li>
                <li>
                  Konfirmasi <strong>Install</strong> — game akan terpasang seperti aplikasi HP biasa &amp; progres tetap tersimpan otomatis.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-16 sm:bottom-4 left-4 z-[85] inline-flex items-center gap-2 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white shadow-lg">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      Mode Offline — Game berjalan dari cache lokal
    </div>
  );
};
