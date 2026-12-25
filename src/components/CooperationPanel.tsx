import React from 'react';
import { CheckCircle2, Clock, Handshake, Lock, Sparkles } from 'lucide-react';
import { CompanyState, DeviceMode } from '../types/game';
import { COOPERATION_CATALOG } from '../data/corporateUpgrades';
import { DEPARTMENT_META, DEPT_SKILL_BY_KEY, SKILL_META, formatCompactIDR } from '../utils/formatters';

interface CooperationPanelProps {
  state: CompanyState;
  deviceMode: DeviceMode;
  onStartCooperation: (partnerId: string) => void;
}

export const MAX_ACTIVE_COOPERATIONS = 3;

export const CooperationPanel: React.FC<CooperationPanelProps> = ({
  state,
  deviceMode,
  onStartCooperation,
}) => {
  const activeCoops = state.activeCooperations ?? [];
  const completedIds = state.completedCooperationIds ?? [];

  return (
    <div
      className={`flex-1 overflow-y-auto bg-[#F3F5F4] p-4 sm:p-6 ${
        deviceMode === 'hp' ? 'pb-20' : ''
      }`}
    >
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center shrink-0">
              <Handshake className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                Kerja Sama Korporasi (Cooperation)
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Jalin kemitraan multi-bulan dengan perusahaan dan institusi eksternal untuk mengakselerasi skill dasar, skill departemen, dan sinergi omzet karyawan.
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right shrink-0 tabular-nums">
            <span className="text-[11px] text-slate-500 block">Kemitraan Aktif</span>
            <span className="font-mono text-sm sm:text-base font-bold text-slate-900">
              {activeCoops.length} / {MAX_ACTIVE_COOPERATIONS} Program
            </span>
          </div>
        </div>

        {/* Active Cooperations */}
        {activeCoops.length > 0 && (
          <div className="bg-white border border-sky-200 rounded-xl p-4 sm:p-5 space-y-3">
            <h3 className="font-display font-bold text-sm text-slate-900 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-sky-700" />
              Program Kerja Sama Sedang Berjalan
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {activeCoops.map((item) => {
                const spec = COOPERATION_CATALOG.find((c) => c.id === item.partnerId);
                const progressPct = Math.round(
                  ((item.totalMonths - item.remainingMonths) / Math.max(1, item.totalMonths)) * 100
                );
                return (
                  <div
                    key={item.partnerId}
                    className="p-3.5 rounded-lg bg-sky-50/70 border border-sky-200 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {item.partnerName}
                        </p>
                        <p className="text-[11px] text-slate-600">{item.sector}</p>
                      </div>
                      <span className="font-mono text-[11px] font-bold text-sky-800 shrink-0 tabular-nums">
                        {item.remainingMonths}/{item.totalMonths} bln
                      </span>
                    </div>
                    <div className="h-1.5 bg-white rounded-full overflow-hidden">
                      <div
                        className="h-full bg-sky-600 rounded-full"
                        style={{ width: `${Math.max(12, progressPct)}%` }}
                      />
                    </div>
                    {spec && (
                      <p className="text-[11px] text-sky-900 tabular-nums">
                        Tiap bulan: +{spec.monthlySkillGain.amount}{' '}
                        {SKILL_META.find((s) => s.key === spec.monthlySkillGain.key)?.shortLabel},{' '}
                        +{spec.monthlyDeptSkillGain.amount}{' '}
                        {DEPT_SKILL_BY_KEY[spec.monthlyDeptSkillGain.key]?.shortLabel}, Omzet +
                        {spec.monthlyRevenueBonusPct}%
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Partner Catalog */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {COOPERATION_CATALOG.map((partner) => {
            const isActive = activeCoops.some((a) => a.partnerId === partner.id);
            const isCompleted = completedIds.includes(partner.id);
            const isLocked = state.companyLevel < partner.minCompanyLevel;
            const slotsFull = activeCoops.length >= MAX_ACTIVE_COOPERATIONS;
            const canAfford = state.cash >= partner.cost;
            const canStart = !isActive && !isLocked && !slotsFull && canAfford;

            const skillName =
              SKILL_META.find((s) => s.key === partner.monthlySkillGain.key)?.shortLabel ??
              partner.monthlySkillGain.key;
            const deptSkillName =
              DEPT_SKILL_BY_KEY[partner.monthlyDeptSkillGain.key]?.shortLabel ??
              partner.monthlyDeptSkillGain.key;
            const finishSkillName =
              DEPT_SKILL_BY_KEY[partner.completionDeptSkillBonus.key]?.shortLabel ??
              partner.completionDeptSkillBonus.key;
            const deptListLabel = partner.targetDepartments
              .map((d) => DEPARTMENT_META[d].shortName)
              .join(', ');

            return (
              <article
                key={partner.id}
                className={`bg-white border rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4 ${
                  isActive ? 'border-sky-300 bg-sky-50/20' : 'border-slate-200'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-semibold text-sky-700 block">
                        {partner.sector} · Sasaran: {deptListLabel}
                      </span>
                      <h3 className="font-display font-bold text-base text-slate-900">
                        {partner.partnerName}
                      </h3>
                    </div>
                    {isLocked ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 shrink-0">
                        <Lock className="w-3.5 h-3.5" />
                        Lv.{partner.minCompanyLevel}
                      </span>
                    ) : isCompleted ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Pernah Selesai
                      </span>
                    ) : null}
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">{partner.description}</p>

                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 space-y-1 text-[11px] tabular-nums">
                    <p className="text-slate-700">
                      <strong className="text-slate-900">Efek Tiap Tutup Buku:</strong>{' '}
                      <span className="text-emerald-700 font-semibold">
                        +{partner.monthlySkillGain.amount} {skillName}
                      </span>
                      ,{' '}
                      <span className="text-sky-700 font-semibold">
                        +{partner.monthlyDeptSkillGain.amount} {deptSkillName}
                      </span>
                      , +{partner.monthlyLevelPointsGain} poin level, Omzet +{partner.monthlyRevenueBonusPct}%
                    </p>
                    <p className="text-slate-700">
                      <strong className="text-slate-900">Bonus Lulus Program:</strong>{' '}
                      <span className="text-indigo-700 font-semibold">
                        +{partner.completionDeptSkillBonus.amount} {finishSkillName}
                      </span>{' '}
                      untuk divisi sasaran &amp; CEO
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="text-xs tabular-nums">
                    <span className="font-mono font-bold text-slate-900">
                      {formatCompactIDR(partner.cost)}
                    </span>
                    <span className="text-slate-500"> · {partner.durationMonths} bulan</span>
                  </div>

                  {isActive ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700">
                      <Sparkles className="w-3.5 h-3.5" />
                      Sedang Berjalan
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!canStart}
                      onClick={() => onStartCooperation(partner.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-sky-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Handshake className="w-3.5 h-3.5" />
                      {isLocked
                        ? `Butuh Lv.${partner.minCompanyLevel}`
                        : slotsFull
                        ? 'Kuota Aktif Penuh'
                        : 'Jalin Kerja Sama'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
};
