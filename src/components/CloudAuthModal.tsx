import React, { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  CloudDownload,
  CloudUpload,
  LogOut,
  Mail,
  RefreshCw,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  createUserWithEmailAndPassword,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { CloudSaveRecord } from '../services/cloudSave';
import { formatCompactIDR } from '../utils/formatters';

interface CloudAuthModalProps {
  open: boolean;
  user: User | null;
  cloudMeta: CloudSaveRecord | null;
  hasActiveGame: boolean;
  lastSyncedAt: string | null;
  syncing: boolean;
  onClose: () => void;
  onSaveNow: () => Promise<void>;
  onLoadCloud: () => Promise<void>;
  onRefreshCloudMeta: () => Promise<void>;
  onUserVerified?: () => Promise<void>;
}

type AuthMode = 'login' | 'register' | 'reset';

function mapFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Login Email/Password belum diaktifkan di konsol Firebase. Aktifkan di Authentication → Sign-in method, atau gunakan tombol Masuk dengan Google.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email atau password tidak sesuai. Periksa kembali atau daftar akun baru.';
    case 'auth/email-already-in-use':
      return 'Email ini sudah terdaftar. Silakan masuk menggunakan tab Masuk.';
    case 'auth/invalid-email':
      return 'Format email tidak valid.';
    case 'auth/weak-password':
      return 'Password minimal 6 karakter.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan. Tunggu beberapa saat lalu coba lagi.';
    case 'auth/popup-closed-by-user':
      return 'Jendela login Google ditutup sebelum selesai.';
    case 'auth/network-request-failed':
      return 'Koneksi internet bermasalah. Pastikan perangkat terhubung ke internet.';
    default:
      return err instanceof Error ? err.message : 'Gagal memproses autentikasi.';
  }
}

export const CloudAuthModal: React.FC<CloudAuthModalProps> = ({
  open,
  user,
  cloudMeta,
  hasActiveGame,
  lastSyncedAt,
  syncing,
  onClose,
  onSaveNow,
  onLoadCloud,
  onRefreshCloudMeta,
  onUserVerified,
}) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMsg('Masukkan alamat email terlebih dahulu.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
        setInfoMsg('Berhasil masuk! Data cloud Anda siap disinkronkan.');
        setPassword('');
      } else if (mode === 'register') {
        if (password.length < 6) {
          setErrorMsg('Password minimal 6 karakter.');
          setBusy(false);
          return;
        }
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        try {
          await sendEmailVerification(cred.user);
          setInfoMsg(
            'Akun berhasil dibuat! Cek kotak masuk / spam email Anda untuk verifikasi agar Cloud Save aktif.'
          );
        } catch {
          setInfoMsg('Akun berhasil dibuat. Gunakan tombol kirim ulang verifikasi jika belum masuk.');
        }
        setPassword('');
      } else {
        await sendPasswordResetEmail(auth, cleanEmail);
        setInfoMsg('Link reset password telah dikirim ke email Anda.');
      }
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      setInfoMsg('Berhasil masuk dengan Google! Cloud Save aktif.');
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (!user) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      await sendEmailVerification(user);
      setInfoMsg('Email verifikasi baru sudah dikirim. Cek inbox atau folder spam.');
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCheckVerified = async () => {
    if (!user) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      await reload(user);
      if (auth.currentUser?.emailVerified) {
        await auth.currentUser.getIdToken(true);
        setInfoMsg('Email terverifikasi! Cloud Save kini aktif.');
        if (onUserVerified) await onUserVerified();
      } else {
        setInfoMsg('Email belum terverifikasi. Klik tautan pada email Anda lalu cek kembali.');
      }
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      await signOut(auth);
      setInfoMsg('Anda telah keluar. Progres lokal tetap aman di perangkat ini.');
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-900/60 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cloud-auth-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3 bg-gradient-to-r from-[#0A1916] to-[#065F46] text-white">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <Cloud className="w-5 h-5 text-emerald-200" />
            </div>
            <div className="min-w-0">
              <h3 id="cloud-auth-title" className="font-display font-bold text-base leading-tight">
                Akun &amp; Cloud Save
              </h3>
              <p className="text-[11px] text-emerald-100/90 mt-0.5 truncate">
                Simpan &amp; lanjutkan perusahaan lintas HP dan PC
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela akun"
            className="p-1.5 rounded-lg text-emerald-100/80 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {errorMsg && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-800 leading-relaxed flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}
          {infoMsg && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-800 leading-relaxed flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>{infoMsg}</span>
            </div>
          )}

          {!user ? (
            <>
              {/* Mode tabs */}
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl text-xs font-semibold">
                {(
                  [
                    { id: 'login', label: 'Masuk' },
                    { id: 'register', label: 'Daftar' },
                    { id: 'reset', label: 'Lupa Sandi' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setMode(tab.id);
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className={`py-2 rounded-lg transition-colors cursor-pointer ${
                      mode === tab.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Email</span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    autoComplete="email"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                  />
                </label>

                {mode !== 'reset' && (
                  <label className="block">
                    <span className="block text-xs font-medium text-slate-700 mb-1">Password</span>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                    />
                  </label>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white text-sm font-semibold cursor-pointer"
                >
                  <Mail className="w-4 h-4" />
                  {busy
                    ? 'Memproses...'
                    : mode === 'login'
                    ? 'Masuk dengan Email'
                    : mode === 'register'
                    ? 'Daftar dengan Email'
                    : 'Kirim Link Reset Password'}
                </button>
              </form>

              <div className="relative flex items-center py-0.5">
                <div className="flex-1 border-t border-slate-200" />
                <span className="px-3 text-[11px] font-medium text-slate-400">atau</span>
                <div className="flex-1 border-t border-slate-200" />
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handleGoogleSignIn}
                className="w-full inline-flex items-center justify-center gap-2.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Masuk Cepat dengan Google
              </button>
            </>
          ) : (
            <div className="space-y-4">
              {/* Logged-in Account Card */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-500">Akun Aktif</span>
                  <span
                    className={`text-[11px] font-semibold ${
                      user.emailVerified ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {user.emailVerified ? 'Terverifikasi' : 'Belum Verifikasi Email'}
                  </span>
                </div>
                <p className="font-display font-bold text-sm text-slate-900 truncate">
                  {user.displayName || user.email?.split('@')[0] || 'CEO'}
                </p>
                <p className="text-xs text-slate-600 truncate">{user.email}</p>
                {lastSyncedAt && user.emailVerified && (
                  <p className="text-[11px] text-emerald-700 font-medium tabular-nums">
                    Tersinkron otomatis pukul {lastSyncedAt}
                  </p>
                )}
              </div>

              {!user.emailVerified && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 space-y-2.5">
                  <p className="text-xs text-amber-900 leading-relaxed">
                    Untuk keamanan data cloud, verifikasi email Anda terlebih dahulu agar penyimpanan
                    otomatis ke cloud aktif. Progres lokal di perangkat ini tetap berjalan normal.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleCheckVerified}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Sudah Verifikasi? Cek
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleResendVerification}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 bg-white hover:bg-amber-100 text-amber-900 text-xs font-semibold cursor-pointer"
                    >
                      Kirim Ulang Email
                    </button>
                  </div>
                </div>
              )}

              {/* Cloud Save Metadata */}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-emerald-900">Data di Cloud</span>
                  <button
                    type="button"
                    disabled={syncing || busy}
                    onClick={onRefreshCloudMeta}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${syncing ? 'animate-spin' : ''}`} />
                    Segarkan
                  </button>
                </div>
                {cloudMeta ? (
                  <div className="text-xs text-slate-700 tabular-nums space-y-0.5">
                    <p className="font-display font-bold text-slate-900">{cloudMeta.companyName}</p>
                    <p>
                      Level {cloudMeta.companyLevel} · Bulan ke-{cloudMeta.month} · Kas{' '}
                      <strong>{formatCompactIDR(cloudMeta.cash)}</strong>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Diperbarui: {cloudMeta.updatedAtLabel}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-slate-600">
                    Belum ada data tersimpan di cloud untuk akun ini.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!user.emailVerified || !hasActiveGame || syncing || busy}
                  onClick={onSaveNow}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
                >
                  <CloudUpload className="w-4 h-4" />
                  {syncing ? 'Menyimpan...' : 'Simpan ke Cloud'}
                </button>
                <button
                  type="button"
                  disabled={!cloudMeta || syncing || busy}
                  onClick={onLoadCloud}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-emerald-300 bg-white hover:bg-emerald-50 disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-200 text-emerald-800 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
                >
                  <CloudDownload className="w-4 h-4" />
                  Muat dari Cloud
                </button>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handleLogout}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-slate-600 text-xs font-semibold cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar Akun
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
