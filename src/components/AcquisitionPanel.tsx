import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lock,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  ACQUISITION_TARGETS,
  ACQUISITION_TIER_META,
  MAX_ACQUISITION_COMPANIES,
  evaluateAcquisitionEligibility,
} from '../data/acquisitions';
import { AcquisitionTarget, AcquisitionTierId, CompanyState, DeviceMode } from '../types/game';
import { MonthlyProjection } from '../utils/simulation';
import { formatCompactIDR, formatIDR } from '../utils/formatters';

interface AcquisitionPanelProps {
  state: CompanyState;
  projection: MonthlyProjection;
  deviceMode: DeviceMode;
  onAcquireCompany: (targetId: string) => void;
  onOpenRecruitSlot: (slotId: string) => void;
}

type StatusFilter = 'all' | 'ready' | 'locked' | 'owned';
type TierFilter = 'all' | AcquisitionTierId;

export const AcquisitionPanel: React.FC<AcquisitionPanelProps> = ({
  state,
  projection,
  deviceMode,
  onAcquireCompany,
  onOpenRecruitSlot,
}) => {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const ownedMap = useMemo(() => {
    const map: Record<string, NonNullable<CompanyState['acquiredCompanies']>[number]> = {};
    for (const item of state.acquiredCompanies ?? []) {
      map[item.targetId] = item;
    }
    return map;
  }, [state.acquiredCompanies]);

  const spinOffCompanies = useMemo(
    () => (state.acquiredCompanies ?? []).filter((item) => item.targetId.startsWith('spinoff_')),
    [state.acquiredCompanies]
  );

  const evaluatedTargets = useMemo(() => {
    return ACQUISITION_TARGETS.map((target) => ({
      target,
      ownedRecord: ownedMap[target.id] ?? null,
      eligibility: evaluateAcquisitionEligibility(target, state, {
        headcount: projection.headcount,
        avgKpiScore: projection.avgKpiScore,
        avgMorale: projection.avgMorale,
      }),
    }));
  }, [ownedMap, state, projection.headcount, projection.avgKpiScore, projection.avgMorale]);

  const counts = useMemo(() => {
    let ready = 0;
    let locked = 0;
    let owned = 0;
    for (const row of evaluatedTargets) {
      if (row.eligibility.alreadyOwned) owned += 1;
      else if (row.eligibility.canAcquire) ready += 1;
      else locked += 1;
    }
    return { total: evaluatedTargets.length, ready, locked, owned };
  }, [evaluatedTargets]);

  const visibleTargets = useMemo(() => {
    return evaluatedTargets.filter(({ target, eligibility }) => {
      if (tierFilter !== 'all' && target.tier !== tierFilter) return false;
      if (statusFilter === 'owned') return eligibility.alreadyOwned;
      if (statusFilter === 'ready') return !eligibility.alreadyOwned && eligibility.canAcquire;
      if (statusFilter === 'locked') return !eligibility.alreadyOwned && !eligibility.canAcquire;
      return true;
    });
  }, [evaluatedTargets, statusFilter, tierFilter]);

  const handleAcquire = (target: AcquisitionTarget) => {
    onAcquireCompany(target.id);
  };

  return (
    <div
      className={`flex-1 overflow-y-auto bg-[#F3F5F4] p-4 sm:p-6 ${
        deviceMode === 'hp' ? 'pb-20' : ''
      }`}
    >
      <div className="max-w-5xl mx-auto space-y-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                Akuisisi Perusahaan
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Ambil alih hingga {MAX_ACQUISITION_COMPANIES} perusahaan dari skala mikro hingga konglomerasi. Klik baris untuk syarat &amp; eksekusi.
              </p>
            </div>
          </div>

          <div className="text-xs font-mono font-semibold text-slate-700 tabular-nums shrink-0 self-start sm:self-auto">
            Portofolio: {counts.owned} / {MAX_ACQUISITION_COMPANIES} PT
          </div>
        </div>

        {/* Minimalist 4-Metric Snapshot Strip */}
        <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          <div className="p-3.5 sm:px-4">
            <span className="text-[11px] text-slate-500 block">Perusahaan Diakuisisi</span>
            <span className="font-mono text-sm sm:text-base font-bold tabular-nums text-slate-900">
              {counts.owned} / {MAX_ACQUISITION_COMPANIES} PT
            </span>
          </div>
          <div className="p-3.5 sm:px-4">
            <span className="text-[11px] text-slate-500 block">Omzet Anak Usaha / Bln</span>
            <span className="font-mono text-sm sm:text-base font-bold tabular-nums text-emerald-700">
              +{formatCompactIDR(projection.acquiredRevenue)}
            </span>
          </div>
          <div className="p-3.5 sm:px-4">
            <span className="text-[11px] text-slate-500 block">Laba Bersih Anak Usaha</span>
            <span className="font-mono text-sm sm:text-base font-bold tabular-nums text-emerald-700">
              +{formatCompactIDR(projection.acquiredNetProfit)}
            </span>
          </div>
          <div className="p-3.5 sm:px-4">
            <span className="text-[11px] text-slate-500 block">Kas Perusahaan Saat Ini</span>
            <span
              className={`font-mono text-sm sm:text-base font-bold tabular-nums ${
                state.cash < 0 ? 'text-red-600' : 'text-slate-900'
              }`}
            >
              {formatCompactIDR(state.cash)}
            </span>
          </div>
        </div>

        {/* Status & Level Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg overflow-x-auto w-full md:w-fit">
            {(
              [
                { id: 'all', label: `Semua (${counts.total})` },
                { id: 'ready', label: `Siap Akuisisi (${counts.ready})` },
                { id: 'locked', label: `Belum Memenuhi (${counts.locked})` },
                { id: 'owned', label: `Dimiliki (${counts.owned})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-emerald-700 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg overflow-x-auto w-full md:w-fit">
            <button
              type="button"
              onClick={() => setTierFilter('all')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                tierFilter === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua Level
            </button>
            {(['tier1', 'tier2', 'tier3', 'tier4', 'tier5'] as const).map((tierId) => (
              <button
                key={tierId}
                type="button"
                onClick={() => setTierFilter(tierId)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  tierFilter === tierId
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {ACQUISITION_TIER_META[tierId].shortLabel}
              </button>
            ))}
          </div>
        </div>

        {/* Minimalist Click-to-Expand Target List */}
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
          {visibleTargets.length === 0 ? (
            <div className="p-8 text-center text-xs sm:text-sm text-slate-500">
              Tidak ada target perusahaan pada filter ini.
            </div>
          ) : (
            visibleTargets.map(({ target, ownedRecord, eligibility }) => {
              const tierMeta = ACQUISITION_TIER_META[target.tier];
              const isExpanded = expandedId === target.id;
              const monthlyNet = target.monthlyRevenue - target.monthlyOperatingCost;
              const monthsOwned = ownedRecord
                ? Math.max(1, state.month - ownedRecord.acquiredMonth)
                : 0;

              return (
                <div key={target.id}>
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => setExpandedId((prev) => (prev === target.id ? null : target.id))}
                    className={`w-full text-left px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      isExpanded ? 'bg-slate-50/90' : 'hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center font-mono text-xs font-bold text-slate-700 shrink-0 tabular-nums">
                        {String(target.order).padStart(2, '0')}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className={`w-2 h-2 rounded-xs shrink-0 ${tierMeta.swatchClass}`} />
                          <h3 className="font-display font-bold text-sm text-slate-900 truncate">
                            {target.name}
                          </h3>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate tabular-nums">
                          {target.sector} · {target.city} · CEO {target.leadership.ceoName} · Min. Lv.{target.minCompanyLevel} ·{' '}
                          {eligibility.alreadyOwned ? (
                            <span className="font-semibold text-emerald-700">Sudah Dimiliki</span>
                          ) : eligibility.canAcquire ? (
                            <span className="font-semibold text-emerald-700">Siap Diakuisisi</span>
                          ) : (
                            <span className="font-medium text-amber-700">
                              {eligibility.unmetCount} syarat belum terpenuhi
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right tabular-nums">
                        {eligibility.alreadyOwned ? (
                          <>
                            <span className="font-mono text-xs sm:text-sm font-bold text-emerald-700 block">
                              +{formatCompactIDR(monthlyNet)}/bln
                            </span>
                            <span className="text-[10px] text-slate-400 block">Laba Bersih</span>
                          </>
                        ) : (
                          <>
                            <span className="font-mono text-xs sm:text-sm font-bold text-slate-900 block">
                              {formatCompactIDR(target.acquisitionCost)}
                            </span>
                            <span className="text-[10px] text-slate-400 block">
                              Min. Kas {formatCompactIDR(target.minCashRequired)}
                            </span>
                          </>
                        )}
                      </div>
                      <span className="text-slate-400">
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </span>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="px-4 sm:px-5 py-4 bg-slate-50/70 border-t border-slate-200/80 space-y-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                          <span className={`font-semibold ${tierMeta.textClass}`}>
                            {tierMeta.label}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>±{target.employeeCountNote.toLocaleString('id-ID')} karyawan anak usaha</span>
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed">{target.description}</p>
                        <p className="text-xs text-emerald-800 leading-relaxed">
                          <strong>Sinergi Grup:</strong> {target.synergyBenefit}
                        </p>
                      </div>

                      {/* Financial Projection Strip */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 border-y border-slate-200/80 text-xs tabular-nums">
                        <div>
                          <span className="text-[11px] text-slate-500 block">Harga Akuisisi</span>
                          <span className="font-mono font-bold text-slate-900">
                            {formatIDR(target.acquisitionCost)}
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-500 block">Minimal Saldo Kas</span>
                          <span className="font-mono font-bold text-indigo-700">
                            {formatIDR(target.minCashRequired)}
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-500 block">Omzet · Biaya / Bln</span>
                          <span className="font-mono font-semibold text-slate-800">
                            +{formatCompactIDR(target.monthlyRevenue)} / -
                            {formatCompactIDR(target.monthlyOperatingCost)}
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-500 block">
                            Laba Bersih · Valuasi
                          </span>
                          <span className="font-mono font-bold text-emerald-700">
                            +{formatCompactIDR(monthlyNet)}/bln · +{formatCompactIDR(target.valuationBonus)}
                          </span>
                        </div>
                      </div>

                      {/* Leadership & Key Executives */}
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="text-xs font-bold text-slate-800 inline-flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                            <span>Jajaran Direksi &amp; Manajemen</span>
                          </h4>
                          <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                            Berdiri {target.leadership.establishedYear}
                          </span>
                        </div>

                        <div className="divide-y divide-slate-200/70 border-y border-slate-200/80 text-xs">
                          <div className="py-2.5 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
                            <div>
                              <span className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700 block">
                                CEO / Direktur Utama
                              </span>
                              <span className="font-display font-bold text-slate-900 text-sm">
                                {target.leadership.ceoName}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 sm:text-right max-w-md">
                              {target.leadership.ceoBackground}
                            </p>
                          </div>

                          <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-x-4 gap-y-2">
                            {target.leadership.keyExecutives.map((exec) => (
                              <div key={`${target.id}-${exec.role}-${exec.name}`} className="min-w-0">
                                <span className="text-[10px] text-slate-500 block truncate">
                                  {exec.role}
                                </span>
                                <span className="text-xs font-semibold text-slate-800 block truncate">
                                  {exec.name}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      {ownedRecord ? (
                        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div className="inline-flex items-center gap-2 text-emerald-800 font-semibold">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>
                              Resmi menjadi anak usaha sejak Bulan ke-{ownedRecord.acquiredMonth} (
                              {monthsOwned} bln berjalan · total estimasi kontribusi +
                              {formatCompactIDR(monthlyNet * monthsOwned)}).
                            </span>
                          </div>
                        </div>
                      ) : (
                        <>
                          {/* Requirements Checklist */}
                          <div className="space-y-2">
                            <h4 className="text-xs font-bold text-slate-800">
                              Syarat Pengambilalihan ({eligibility.checks.filter((c) => c.met).length}/
                              {eligibility.checks.length} terpenuhi)
                            </h4>
                            <div className="divide-y divide-slate-200/70 border-y border-slate-200/80">
                              {eligibility.checks.map((check) => (
                                <div
                                  key={check.id}
                                  className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                                >
                                  <span className="inline-flex items-center gap-2 text-slate-700 font-medium">
                                    {check.met ? (
                                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                    ) : check.id === 'cash' || check.id === 'level' ? (
                                      <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                    ) : (
                                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                    )}
                                    <span>{check.label}</span>
                                  </span>

                                  <div className="flex items-center gap-2.5 tabular-nums">
                                    <span
                                      className={`font-mono font-semibold ${
                                        check.met ? 'text-emerald-700' : 'text-amber-700'
                                      }`}
                                    >
                                      {check.currentText} / {check.requiredText}
                                    </span>
                                    {check.missingSlotId && (
                                      <button
                                        type="button"
                                        onClick={() => onOpenRecruitSlot(check.missingSlotId!)}
                                        className="font-semibold text-sky-700 hover:text-sky-900 underline underline-offset-2 cursor-pointer"
                                      >
                                        Rekrut
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Execute Acquisition Action */}
                          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <span className="text-[11px] text-slate-600 inline-flex items-center gap-1.5">
                              <TrendingUp className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                              Arus kas anak usaha masuk otomatis setiap tutup buku bulanan.
                            </span>

                            <button
                              type="button"
                              disabled={!eligibility.canAcquire}
                              onClick={() => handleAcquire(target)}
                              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs font-semibold whitespace-nowrap transition-all cursor-pointer disabled:cursor-not-allowed"
                            >
                              <Building2 className="w-3.5 h-3.5" />
                              {eligibility.canAcquire
                                ? `Akuisisi (${formatCompactIDR(target.acquisitionCost)})`
                                : `${eligibility.unmetCount} Syarat Belum Terpenuhi`}
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Executive Spin-Off Subsidiaries (outside OrgChart) */}
        {spinOffCompanies.length > 0 && (
          <div className="bg-white border border-indigo-200 rounded-xl overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-indigo-100 bg-indigo-50/60 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <Building2 className="w-4 h-4 text-indigo-700 shrink-0" />
                <div>
                  <h3 className="font-display font-bold text-sm text-indigo-950">
                    Anak Perusahaan Spin-Off Eksekutif ({spinOffCompanies.length})
                  </h3>
                  <p className="text-[11px] text-indigo-700">
                    Beroperasi di luar OrgChart — tetap menyumbang pendapatan &amp; imbal hasil investasi bulanan.
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs font-bold text-emerald-700 tabular-nums">
                +
                {formatCompactIDR(
                  spinOffCompanies.reduce(
                    (sum, c) => sum + (c.monthlyRevenue - c.monthlyOperatingCost),
                    0
                  )
                )}
                /bln
              </span>
            </div>
            <div className="divide-y divide-slate-100">
              {spinOffCompanies.map((sub) => {
                const netMonthly = sub.monthlyRevenue - sub.monthlyOperatingCost;
                return (
                  <div
                    key={sub.targetId}
                    className="px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm text-slate-900 truncate">
                        {sub.name}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {sub.sector} · Dipimpin {sub.ceoName ?? 'Eksekutif'} · Modal{' '}
                        {formatCompactIDR(sub.purchasePrice)}
                      </p>
                    </div>
                    <div className="text-left sm:text-right tabular-nums shrink-0">
                      <p className="font-mono text-xs font-bold text-emerald-700">
                        +{formatCompactIDR(netMonthly)}/bln
                      </p>
                      <p className="text-[10px] text-slate-400">
                        Omzet {formatCompactIDR(sub.monthlyRevenue)} · Biaya{' '}
                        {formatCompactIDR(sub.monthlyOperatingCost)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
