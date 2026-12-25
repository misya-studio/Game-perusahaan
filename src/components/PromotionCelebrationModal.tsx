import React from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  CheckCircle2,
  Gift,
  HeartHandshake,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import { DepartmentId } from '../types/game';
import { AvatarBadge } from './AvatarBadge';
import {
  DEPARTMENT_META,
  formatCompactIDR,
  formatEmployeeNumber,
  formatTenureDuration,
} from '../utils/formatters';

export type PromotionConditionKey =
  | 'recovered_from_dip'
  | 'special_adjustment'
  | 'accelerated_trust'
  | 'loyal_veteran'
  | 'high_performer_reward'
  | 'standard_milestone';

export interface PromotionVitalDelta {
  label: string;
  before: number;
  after: number;
}

export interface PromotionSkillDelta {
  label: string;
  delta: number;
  after: number;
}

export interface PromotionCelebrationReport {
  id: string;
  employeeName: string;
  initials: string;
  avatarId?: string;
  avatarUrl?: string;
  employeeNumber?: number;
  tenureMonths: number;
  fromRoleTitle: string;
  fromDepartment: DepartmentId;
  fromLevel: number;
  toRoleTitle: string;
  toDepartment: DepartmentId;
  toLevel: number;
  isAccelerated: boolean;
  isSpecialMode: boolean;
  conditionKey: PromotionConditionKey;
  conditionLabel: string;
  conditionReason: string;
  quote: string;
  vitals: PromotionVitalDelta[];
  skillDeltas: PromotionSkillDelta[];
  salaryBefore: number;
  salaryAfter: number;
  specialItemName: string | null;
  hasCoworkerReaction: boolean;
}

interface PromotionCelebrationModalProps {
  report: PromotionCelebrationReport | null;
  onClose: () => void;
}

const CONDITION_ACCENT: Record<
  PromotionConditionKey,
  { headerBg: string; iconWrap: string; labelColor: string; quoteBorder: string }
> = {
  recovered_from_dip: {
    headerBg: 'bg-gradient-to-r from-rose-50/90 via-amber-50/60 to-white',
    iconWrap: 'bg-rose-100 border-rose-200 text-rose-700',
    labelColor: 'text-rose-700',
    quoteBorder: 'border-rose-300 bg-rose-50/40',
  },
  special_adjustment: {
    headerBg: 'bg-gradient-to-r from-indigo-50/90 via-sky-50/60 to-white',
    iconWrap: 'bg-indigo-100 border-indigo-200 text-indigo-700',
    labelColor: 'text-indigo-700',
    quoteBorder: 'border-indigo-300 bg-indigo-50/40',
  },
  accelerated_trust: {
    headerBg: 'bg-gradient-to-r from-amber-50/95 via-emerald-50/55 to-white',
    iconWrap: 'bg-amber-100 border-amber-200 text-amber-800',
    labelColor: 'text-amber-800',
    quoteBorder: 'border-amber-300 bg-amber-50/40',
  },
  loyal_veteran: {
    headerBg: 'bg-gradient-to-r from-emerald-50/95 via-teal-50/60 to-white',
    iconWrap: 'bg-emerald-100 border-emerald-200 text-emerald-800',
    labelColor: 'text-emerald-700',
    quoteBorder: 'border-emerald-300 bg-emerald-50/40',
  },
  high_performer_reward: {
    headerBg: 'bg-gradient-to-r from-sky-50/95 via-emerald-50/65 to-white',
    iconWrap: 'bg-sky-100 border-sky-200 text-sky-800',
    labelColor: 'text-sky-700',
    quoteBorder: 'border-sky-300 bg-sky-50/40',
  },
  standard_milestone: {
    headerBg: 'bg-gradient-to-r from-emerald-50/95 via-lime-50/55 to-white',
    iconWrap: 'bg-emerald-100 border-emerald-200 text-emerald-800',
    labelColor: 'text-emerald-700',
    quoteBorder: 'border-emerald-300 bg-emerald-50/40',
  },
};

export const PromotionCelebrationModal: React.FC<PromotionCelebrationModalProps> = ({
  report,
  onClose,
}) => {
  if (!report) return null;

  const accent = CONDITION_ACCENT[report.conditionKey];
  const salaryDelta = Math.max(0, report.salaryAfter - report.salaryBefore);
  const toDeptMeta = DEPARTMENT_META[report.toDepartment];
  const fromDeptMeta = DEPARTMENT_META[report.fromDepartment];
  const HeaderIcon =
    report.conditionKey === 'recovered_from_dip'
      ? HeartHandshake
      : report.conditionKey === 'high_performer_reward'
      ? Award
      : report.conditionKey === 'accelerated_trust'
      ? TrendingUp
      : Sparkles;

  return (
    <div
      className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="promotion-celebration-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Celebratory Header */}
        <div
          className={`px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3 shrink-0 ${accent.headerBg}`}
        >
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${accent.iconWrap}`}
            >
              <HeaderIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className={`text-[11px] font-bold uppercase tracking-wide ${accent.labelColor}`}>
                Promosi Jabatan · {report.conditionLabel}
              </p>
              <h2
                id="promotion-celebration-title"
                className="font-display font-bold text-base sm:text-lg text-slate-900 leading-snug mt-0.5"
              >
                Selamat, {report.employeeName}!
              </h2>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                {report.conditionReason}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup ucapan promosi"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white/80 cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#F8FAF9]">
          {/* Employee Profile & Transition Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-3 min-w-0">
              <AvatarBadge
                name={report.employeeName}
                initials={report.initials}
                avatarId={report.avatarId}
                avatarUrl={report.avatarUrl}
                department={report.toDepartment}
                size="md"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="font-display font-bold text-sm sm:text-base text-slate-900 truncate">
                    {report.employeeName}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                    {formatEmployeeNumber(report.employeeNumber)} ·{' '}
                    {formatTenureDuration(report.tenureMonths)}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
                  <span>
                    {report.fromRoleTitle} ({fromDeptMeta.shortName}, Lv. {report.fromLevel})
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="font-semibold text-slate-900">
                    {report.toRoleTitle} ({toDeptMeta.shortName}, Lv. {report.toLevel})
                  </span>
                </div>
              </div>
            </div>

            {/* Thank-you Quote */}
            <blockquote
              className={`border-l-4 rounded-r-lg px-3.5 py-2.5 text-xs sm:text-[13px] text-slate-800 italic leading-relaxed ${accent.quoteBorder}`}
            >
              &ldquo;{report.quote}&rdquo;
            </blockquote>
          </div>

          {/* Vital Status Boosts */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                Peningkatan Status Karyawan
              </h3>
              <span className="text-[11px] font-semibold text-emerald-700">
                Langsung Diterapkan
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {report.vitals.map((v) => {
                const delta = v.after - v.before;
                return (
                  <div
                    key={v.label}
                    className="bg-slate-50 border border-slate-200/80 rounded-lg px-2.5 py-2"
                  >
                    <span className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wide">
                      {v.label}
                    </span>
                    <div className="flex items-baseline justify-between gap-1 mt-0.5 tabular-nums">
                      <span className="font-mono text-xs font-semibold text-slate-800">
                        {v.before}% → {v.after}%
                      </span>
                      <span className="inline-flex items-center gap-0.5 font-mono text-[11px] font-bold text-emerald-700">
                        <ArrowUpRight className="w-3 h-3" />
                        {delta > 0 ? `+${delta}` : delta}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Skill & Compensation Summary */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <h3 className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
              Kompetensi &amp; Penyesuaian
            </h3>

            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {report.skillDeltas.map((s) => (
                <div key={s.label} className="text-xs tabular-nums">
                  <span className="text-slate-500">{s.label}</span>{' '}
                  <span className="font-mono font-bold text-emerald-700">+{s.delta}</span>{' '}
                  <span className="font-mono text-slate-400">({s.after})</span>
                </div>
              ))}
            </div>

            <div className="pt-2.5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 text-slate-700 tabular-nums">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                {salaryDelta > 0 ? (
                  <span>
                    Gaji pokok:{' '}
                    <span className="font-mono text-slate-500">
                      {formatCompactIDR(report.salaryBefore)}
                    </span>{' '}
                    →{' '}
                    <span className="font-mono font-bold text-slate-900">
                      {formatCompactIDR(report.salaryAfter)}
                    </span>{' '}
                    <span className="font-mono font-semibold text-emerald-700">
                      (+{formatCompactIDR(salaryDelta)})
                    </span>
                  </span>
                ) : report.isAccelerated ? (
                  <span>
                    Promosi cepat: gaji &amp; level menyusul saat mencapai standar jabatan.
                  </span>
                ) : (
                  <span>
                    Gaji pokok tetap{' '}
                    <span className="font-mono font-semibold text-slate-900">
                      {formatCompactIDR(report.salaryAfter)}
                    </span>
                    /bln.
                  </span>
                )}
              </div>

              {report.specialItemName && (
                <div className="inline-flex items-center gap-1.5 text-amber-800 font-semibold shrink-0">
                  <Gift className="w-3.5 h-3.5 text-amber-600" />
                  <span>{report.specialItemName}</span>
                </div>
              )}
            </div>
          </div>

          {report.hasCoworkerReaction && (
            <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200/80 rounded-lg px-3 py-2 leading-relaxed">
              Catatan: Sebagian rekan tim memberikan tanggapan atas promosi ini dan akan tampil
              setelah ucapan ini ditutup.
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-white border-t border-slate-200 flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
          >
            Terima Kasih &amp; Lanjutkan
          </button>
        </div>
      </div>
    </div>
  );
};
