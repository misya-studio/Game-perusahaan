import React, { useState } from 'react';
import { ArrowRight, RotateCcw, Users, TrendingUp, Wallet, Monitor, Smartphone, Shuffle, Cloud } from 'lucide-react';
import { DeviceMode, EducationLevel } from '../types/game';
import { AVATAR_CATALOG, FEMALE_AVATARS, MALE_AVATARS, getAvatarStyleById } from '../data/avatarCatalog';
import { DEFAULT_CEO_AVATAR_ID, MAX_COMPANY_LEVEL, MAX_EMPLOYEES_CAP } from '../data/orgTemplates';
import { AvatarBadge } from './AvatarBadge';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';
import {
  CEO_SELECTABLE_MAJORS,
  EDUCATION_FULL_LABELS,
  formatCompactIDR,
  formatMajorDisplay,
} from '../utils/formatters';

const PRESET_COMPANY_NAMES = [
  'PT Nusantara Digital',
  'PT Garuda Niaga',
  'PT Mandala Teknologi',
  'PT Bintang Karya',
  'PT Samudra Logistik',
  'PT Cahaya Sentosa',
  'PT Puncak Finansial',
  'PT Harmoni Ekosistem',
];

interface TitleMenuProps {
  hasSavedGame: boolean;
  savedCompanyName?: string;
  savedLevel?: number;
  savedMonth?: number;
  savedCash?: number;
  deviceMode: DeviceMode;
  onChangeDeviceMode: (mode: DeviceMode) => void;
  onStartNew: (
    companyName: string,
    ceoName: string,
    ceoEducation: EducationLevel,
    ceoAvatarId: string,
    ceoMajor: string
  ) => void;
  onContinue: () => void;
  cloudUserEmail?: string | null;
  cloudVerified?: boolean;
  cloudCompanyName?: string | null;
  onOpenCloudModal?: () => void;
}

export const TitleMenu: React.FC<TitleMenuProps> = ({
  hasSavedGame,
  savedCompanyName,
  savedLevel,
  savedMonth,
  savedCash,
  deviceMode,
  onChangeDeviceMode,
  onStartNew,
  onContinue,
  cloudUserEmail,
  cloudVerified,
  cloudCompanyName,
  onOpenCloudModal,
}) => {
  const [companyName, setCompanyName] = useState('PT Nusantara Digital');
  const [ceoName, setCeoName] = useState('Budi Santoso');
  const [ceoEducation, setCeoEducation] = useState<EducationLevel>('S2');
  const [ceoMajor, setCeoMajor] = useState<string>('Manajemen Strategis (MBA)');
  const [ceoAvatarId, setCeoAvatarId] = useState<string>(DEFAULT_CEO_AVATAR_ID);
  const [avatarFilter, setAvatarFilter] = useState<'all' | 'male' | 'female'>('all');

  const selectedAvatar = getAvatarStyleById(ceoAvatarId) ?? AVATAR_CATALOG[0];
  const displayedAvatars =
    avatarFilter === 'male'
      ? MALE_AVATARS
      : avatarFilter === 'female'
      ? FEMALE_AVATARS
      : AVATAR_CATALOG;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartNew(
      companyName.trim() || 'PT Nusantara Digital',
      ceoName.trim() || 'Direktur Utama',
      ceoEducation,
      ceoAvatarId,
      ceoMajor
    );
  };

  const handleRandomCompanyName = () => {
    const alternatives = PRESET_COMPANY_NAMES.filter((n) => n !== companyName);
    const pick = alternatives[Math.floor(Math.random() * alternatives.length)] ?? PRESET_COMPANY_NAMES[0];
    setCompanyName(pick);
  };

  return (
    <div className="min-h-screen org-blueprint-grid flex flex-col justify-center py-8 px-4 sm:px-8">
      <div className="max-w-5xl w-full mx-auto bg-white border border-slate-200/90 rounded-2xl shadow-md overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left column: Executive narrative & mechanics */}
        <div className="relative lg:col-span-5 bg-gradient-to-br from-[#0A1916] via-[#0F241F] to-[#132F28] text-white p-7 sm:p-8 flex flex-col justify-between gap-8 overflow-hidden">
          {/* Subtle architectural line art */}
          <svg
            aria-hidden="true"
            viewBox="0 0 220 220"
            fill="none"
            className="pointer-events-none absolute -top-10 -right-10 w-56 h-56 opacity-[0.07]"
          >
            <circle cx="110" cy="110" r="95" stroke="#34D399" strokeWidth="1.5" />
            <circle cx="110" cy="110" r="65" stroke="#FCD34D" strokeWidth="1.2" />
            <path d="M15 110H205M110 15V205" stroke="#34D399" strokeWidth="1" />
          </svg>

          <div className="relative space-y-6">
            <div className="flex items-center gap-3">
              <BrandLogo size="lg" />
              <div>
                <span className="font-display font-bold text-xl tracking-tight text-white block leading-none">
                  Korpora CEO
                </span>
                <span className="text-[11px] font-medium text-emerald-300/90 block mt-1">
                  Simulasi Bisnis &amp; Organisasi
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <h1 className="font-display text-3xl font-bold tracking-tight leading-tight text-balance">
                Bangun Kerajaan Bisnis dari Nol ke Skala Milyaran
              </h1>
              <p className="text-sm text-emerald-100/80 leading-relaxed">
                Mulai dari usaha rintisan bermodal puluhan juta bersama tim Staff pertama Anda.
                Penuhi kapasitas tim, naikkan skala perusahaan dari Level 1 hingga {MAX_COMPANY_LEVEL}, dan bangun
                konglomerasi hingga {MAX_EMPLOYEES_CAP} karyawan.
              </p>
            </div>

            <div className="space-y-4 pt-4 border-t border-emerald-800/60">
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-lg bg-emerald-900/70 border border-emerald-700/50 flex items-center justify-center shrink-0 mt-0.5">
                  <Users className="w-3.5 h-3.5 text-emerald-300" />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">
                    Struktur Tumbuh Bertahap (Lv. 1–{MAX_COMPANY_LEVEL})
                  </p>
                  <p className="text-xs text-emerald-100/70">
                    Mulai dari Staff &amp; Non-Staff, lalu buka Section Head, Dept. Head, hingga tim besar {MAX_EMPLOYEES_CAP} orang.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-lg bg-emerald-900/70 border border-emerald-700/50 flex items-center justify-center shrink-0 mt-0.5">
                  <Wallet className="w-3.5 h-3.5 text-amber-300" />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">Kendali Gaji, Promosi &amp; Pelatihan</p>
                  <p className="text-xs text-emerald-100/70">
                    Kelola gaji pokok tiap posisi, bonus kinerja, promosi jabatan, serta 5 kompetensi inti tim.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-lg bg-emerald-900/70 border border-emerald-700/50 flex items-center justify-center shrink-0 mt-0.5">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-300" />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">
                    {AVATAR_CATALOG.length} Karakter Anime Profesional
                  </p>
                  <p className="text-xs text-emerald-100/70">
                    Pilih dari {AVATAR_CATALOG.length} foto karakter bergaya anime ({MALE_AVATARS.length} cowo &amp; {FEMALE_AVATARS.length} cewe) untuk CEO dan tim Anda.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="relative flex items-center gap-3 pt-4 border-t border-emerald-800/60">
            <AvatarBadge
              name={ceoName || 'CEO'}
              initials="CEO"
              avatarId={ceoAvatarId}
              department="executive"
              size="md"
            />
            <div className="min-w-0">
              <p className="text-xs font-medium text-white truncate">
                CEO: {ceoName.trim() || 'Direktur Utama'} · {formatMajorDisplay(ceoEducation, ceoMajor)}
              </p>
              <p className="text-xs text-emerald-200/75 truncate">
                Karakter: {selectedAvatar.name} · {selectedAvatar.styleLabel}
              </p>
            </div>
          </div>
          <div className="relative pt-1">
            <PWAInstallButton variant="hero" showFallbackHint />
          </div>
        </div>

        {/* Right column: Setup form & Continue option */}
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          {/* Device Mode Choice: Main di HP atau PC */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-900">Pilih Mode Bermain</p>
              <p className="text-xs text-slate-500">
                Sesuaikan tata letak untuk layar HP (sentuh) atau PC (layar lebar).
              </p>
            </div>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-white border border-slate-200 rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => onChangeDeviceMode('pc')}
                className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  deviceMode === 'pc'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                Main di PC
              </button>
              <button
                type="button"
                onClick={() => onChangeDeviceMode('hp')}
                className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  deviceMode === 'hp'
                    ? 'bg-emerald-700 text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                Main di HP
              </button>
            </div>
          </div>

          {onOpenCloudModal && (
            <div className="p-3.5 rounded-xl bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                    cloudUserEmail && cloudVerified
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : cloudUserEmail
                      ? 'bg-amber-50 border-amber-200 text-amber-700'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  <Cloud className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    {cloudUserEmail ? cloudUserEmail : 'Simpan Data di Cloud (Opsional)'}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {cloudUserEmail
                      ? cloudVerified
                        ? cloudCompanyName
                          ? `Terhubung · Cloud: ${cloudCompanyName}`
                          : 'Email terverifikasi · Sinkronisasi otomatis aktif'
                        : 'Perlu verifikasi email untuk mengaktifkan Cloud Save'
                      : 'Masuk dengan email atau Google untuk simpan & lanjut di HP/PC.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenCloudModal}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Cloud className="w-3.5 h-3.5" />
                {cloudUserEmail ? 'Kelola Akun' : 'Masuk / Daftar'}
              </button>
            </div>
          )}

          {hasSavedGame && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-medium text-emerald-800">Sesi Tersimpan Ditemukan</p>
                <p className="font-display font-semibold text-base text-slate-900 truncate">
                  {savedCompanyName}
                </p>
                <p className="text-xs text-slate-600 tabular-nums">
                  Level {savedLevel ?? 1}/{MAX_COMPANY_LEVEL} · Bulan ke-{savedMonth} · Kas {formatCompactIDR(savedCash ?? 0)}
                </p>
              </div>
              <button
                type="button"
                onClick={onContinue}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Lanjutkan Perusahaan
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                Dirikan Perusahaan Baru
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Setiap perusahaan wajib merintis dari Level 1 (Skala Puluhan Juta) sebelum berkembang.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1.5">
                  <span>Nama Perusahaan</span>
                  <button
                    type="button"
                    onClick={handleRandomCompanyName}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                    title="Ganti saran nama perusahaan"
                  >
                    <Shuffle className="w-3 h-3" />
                    Acak
                  </button>
                </span>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  maxLength={38}
                  required
                  placeholder="Contoh: PT Nusantara Digital"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1.5">
                  Nama Anda (CEO)
                </span>
                <input
                  type="text"
                  value={ceoName}
                  onChange={(e) => setCeoName(e.target.value)}
                  maxLength={32}
                  required
                  placeholder="Contoh: Budi Santoso"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                />
              </label>
            </div>

            {/* 20 Art Picture Character Picker */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="block text-xs font-medium text-slate-700">
                    Pilih Karakter CEO Anime ({AVATAR_CATALOG.length} Foto)
                  </span>
                  <span className="text-[11px] text-emerald-700 font-medium">
                    Terpilih: {selectedAvatar.name} · {selectedAvatar.styleLabel}
                  </span>
                </div>
                <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg">
                  {(
                    [
                      { id: 'all', label: `Semua (${AVATAR_CATALOG.length})` },
                      { id: 'male', label: `Cowo (${MALE_AVATARS.length})` },
                      { id: 'female', label: `Cewe (${FEMALE_AVATARS.length})` },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setAvatarFilter(f.id)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        avatarFilter === f.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-5 sm:grid-cols-7 gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 max-h-[156px] overflow-y-auto">
                {displayedAvatars.map((av) => {
                  const isSelected = av.id === ceoAvatarId;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setCeoAvatarId(av.id)}
                      title={`${av.name} (${av.styleLabel})`}
                      className={`flex flex-col items-center p-1 rounded-xl transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-50 ring-2 ring-emerald-600'
                          : 'hover:bg-white'
                      }`}
                    >
                      <AvatarBadge
                        name={av.name}
                        initials="CEO"
                        avatarId={av.id}
                        department="executive"
                        size="sm"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="block text-xs font-medium text-slate-700 mb-2">
                  Pendidikan Terakhir CEO
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['S1', 'S2', 'S3'] as const).map((edu) => {
                    const selected = ceoEducation === edu;
                    return (
                      <button
                        key={edu}
                        type="button"
                        onClick={() => setCeoEducation(edu)}
                        className={`px-2 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer truncate ${
                          selected
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                        title={EDUCATION_FULL_LABELS[edu]}
                      >
                        {edu}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-2">
                  Jurusan Kuliah CEO
                </span>
                <select
                  value={ceoMajor}
                  onChange={(e) => setCeoMajor(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 cursor-pointer"
                >
                  {CEO_SELECTABLE_MAJORS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Mandatory Level 1 Starter Summary */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-bold text-sm text-slate-900">
                  Titik Awal: Level 1 · Rintisan Mikro
                </span>
                <span className="font-mono text-xs font-bold tabular-nums text-emerald-700">
                  Modal Rp 45 jt
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Anda memulai dengan 1 Staff awal dan kuota maksimal 2 karyawan. Penuhi kuota tiap
                level untuk naik ke Level 2–{MAX_COMPANY_LEVEL} hingga kapasitas puncak {MAX_EMPLOYEES_CAP} karyawan
                dan omzet puluhan miliar.
              </p>
              <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] text-slate-700 tabular-nums">
                <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                  <span className="text-slate-500 block">Lv. 1–3</span>
                  <span className="font-semibold">Puluhan Juta</span>
                </div>
                <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                  <span className="text-slate-500 block">Lv. 4–7</span>
                  <span className="font-semibold">Ratusan Juta</span>
                </div>
                <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                  <span className="text-slate-500 block">Lv. 8–{MAX_COMPANY_LEVEL}</span>
                  <span className="font-semibold">Milyaran (Maks 500)</span>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] text-white text-sm font-semibold shadow-xs transition-all cursor-pointer"
            >
              Mulai dari Level 1 (Usaha Kecil)
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
