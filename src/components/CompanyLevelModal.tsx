import React from 'react';
import { X, ArrowUpRight, CheckCircle2, Lock, Users, Building2 } from 'lucide-react';
import { CompanyState } from '../types/game';
import {
  COMPANY_LEVELS,
  MAX_COMPANY_LEVEL,
  MAX_EMPLOYEES_CAP,
  getCompanyLevelSpec,
  getSlotsUnlockedAtLevel,
} from '../data/orgTemplates';
import { getFoundedPlantIds, getPlantBonusEmployeeCap } from '../data/businessPlants';
import { formatCompactIDR, formatIDR } from '../utils/formatters';

interface CompanyLevelModalProps {
  open: boolean;
  state: CompanyState;
  headcount: number;
  onClose: () => void;
  onUpgradeLevel: () => void;
}

export const CompanyLevelModal: React.FC<CompanyLevelModalProps> = ({
  open,
  state,
  headcount,
  onClose,
  onUpgradeLevel,
}) => {
  if (!open) return null;

  const currentSpec = getCompanyLevelSpec(state.companyLevel);
  const plantBonusCap = getPlantBonusEmployeeCap(state);
  const foundedPlantIds = getFoundedPlantIds(state);
  const nextSpec =
    state.companyLevel < MAX_COMPANY_LEVEL ? getCompanyLevelSpec(state.companyLevel + 1) : null;
  const nextUnlockedSlots = nextSpec
    ? getSlotsUnlockedAtLevel(nextSpec.level, foundedPlantIds)
    : [];

  const hasMaxEmployees = headcount >= currentSpec.maxEmployees;
  const hasEnoughCash = nextSpec ? state.cash >= nextSpec.upgradeCost : false;
  const canUpgrade = Boolean(nextSpec && hasMaxEmployees && hasEnoughCash);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-emerald-700 truncate">
                Skala {currentSpec.scaleBracket} · Level {currentSpec.level} dari {MAX_COMPANY_LEVEL}
              </p>
              <h2 className="font-display font-bold text-lg text-slate-900 truncate">
                {currentSpec.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela skala perusahaan"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Current Status Summary */}
          <div className="grid grid-cols-3 gap-4 pb-5 border-b border-slate-200">
            <div>
              <span className="text-xs text-slate-500 block">Kapasitas Tim</span>
              <span className="font-mono text-base font-bold tabular-nums text-slate-900">
                {headcount} / {currentSpec.maxEmployees + plantBonusCap} Orang
              </span>
              {plantBonusCap > 0 && (
                <span className="text-[10px] text-emerald-700 block tabular-nums">
                  Base {currentSpec.maxEmployees} + {plantBonusCap} Plant
                </span>
              )}
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Skala Pasar</span>
              <span className="font-mono text-base font-bold tabular-nums text-emerald-700">
                {currentSpec.marketMultiplier.toFixed(2)}x
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Operasional Dasar</span>
              <span className="font-mono text-base font-bold tabular-nums text-slate-900">
                {formatCompactIDR(currentSpec.baseOverhead)}/bln
              </span>
            </div>
          </div>

          {/* Upgrade Section or Max Level Banner */}
          {nextSpec ? (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-emerald-700">
                    Target Berikutnya · Skala {nextSpec.scaleBracket}
                  </p>
                  <h3 className="font-display font-bold text-base text-slate-900 mt-0.5">
                    Level {nextSpec.level}: {nextSpec.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {nextSpec.unlockSummary}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[11px] text-slate-500 block">Biaya Ekspansi</span>
                  <span className="font-mono text-sm font-bold tabular-nums text-slate-900">
                    {formatIDR(nextSpec.upgradeCost)}
                  </span>
                </div>
              </div>

              {/* Checklist */}
              <div className="space-y-2 pt-2 border-t border-slate-200">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    {hasMaxEmployees ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Users className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span className={hasMaxEmployees ? 'text-slate-900 font-medium' : 'text-slate-600'}>
                      Penuhi kapasitas karyawan level saat ini
                    </span>
                  </div>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      hasMaxEmployees ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {headcount} / {currentSpec.maxEmployees}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    {hasEnoughCash ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span className={hasEnoughCash ? 'text-slate-900 font-medium' : 'text-slate-600'}>
                      Saldo kas mencukupi biaya ekspansi
                    </span>
                  </div>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      hasEnoughCash ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {formatCompactIDR(state.cash)} / {formatCompactIDR(nextSpec.upgradeCost)}
                  </span>
                </div>
              </div>

              {nextUnlockedSlots.length > 0 && (
                <div className="pt-2 border-t border-slate-200">
                  <p className="text-[11px] font-semibold text-slate-700 mb-1.5">
                    Posisi Baru yang Akan Terbuka ({nextUnlockedSlots.length}):
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {nextUnlockedSlots.map((s) => s.roleTitle).join(' · ')}
                  </p>
                </div>
              )}

              <button
                type="button"
                disabled={!canUpgrade}
                onClick={onUpgradeLevel}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-500 text-white text-sm font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowUpRight className="w-4 h-4" />
                {canUpgrade
                  ? `Naik ke Level ${nextSpec.level} (${formatCompactIDR(nextSpec.upgradeCost)})`
                  : !hasMaxEmployees
                  ? `Rekrut ${currentSpec.maxEmployees - headcount} Karyawan Lagi untuk Naik Level`
                  : `Butuh Kas ${formatCompactIDR(nextSpec.upgradeCost)}`}
              </button>
            </div>
          ) : (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 text-center space-y-1">
              <CheckCircle2 className="w-8 h-8 text-emerald-700 mx-auto mb-1" />
              <h3 className="font-display font-bold text-base text-slate-900">
                Perusahaan Mencapai Skala Puncak (Level {MAX_COMPANY_LEVEL}/{MAX_COMPANY_LEVEL})
              </h3>
              <p className="text-xs text-slate-600">
                Seluruh posisi struktur organisasi telah terbuka dengan kapasitas maksimal {MAX_EMPLOYEES_CAP} karyawan.
              </p>
            </div>
          )}

          {/* Roadmap Scale 1-20 */}
          <div className="space-y-3">
            <h4 className="font-display font-bold text-sm text-slate-900">
              Peta Evolusi Perusahaan (Skala 1–{MAX_COMPANY_LEVEL} · Maks. {MAX_EMPLOYEES_CAP} Karyawan)
            </h4>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {COMPANY_LEVELS.map((lvl) => {
                const isCurrent = lvl.level === state.companyLevel;
                const isUnlocked = lvl.level <= state.companyLevel;
                return (
                  <div
                    key={lvl.level}
                    className={`px-4 py-3 flex items-start justify-between gap-4 text-xs ${
                      isCurrent ? 'bg-emerald-50/70' : isUnlocked ? 'bg-white' : 'bg-slate-50/70'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900">
                        Lv.{lvl.level} · {lvl.title}{' '}
                        {isCurrent && (
                          <span className="text-emerald-700 font-semibold">(Saat Ini)</span>
                        )}
                      </p>
                      <p className="text-slate-600 mt-0.5 leading-relaxed">{lvl.unlockSummary}</p>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <span className="block font-semibold text-slate-800">{lvl.scaleBracket}</span>
                      <span className="block font-mono text-[11px] text-slate-500">
                        Maks {lvl.maxEmployees} orang
                      </span>
                      {lvl.upgradeCost > 0 && (
                        <span className="block font-mono text-[11px] text-slate-500">
                          Biaya {formatCompactIDR(lvl.upgradeCost)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
