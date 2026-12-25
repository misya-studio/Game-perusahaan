import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Layers,
  Lock,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import { CompanyState, DepartmentId, DeviceMode, EmploymentClass } from '../types/game';
import {
  MAX_COMPANY_LEVEL,
  MAX_EMPLOYEES_CAP,
  ORG_SLOTS,
  getCompanyLevelSpec,
  getEffectiveMaxEmployees,
  getSlotsUnlockedAtLevel,
  isSlotUnlockedAtLevel,
} from '../data/orgTemplates';
import {
  getFoundedPlantIds,
  getPlantBonusEmployeeCap,
} from '../data/businessPlants';
import {
  DepartmentHealthStatus,
  MonthlyProjection,
  getEmployeeUnitCount,
} from '../utils/simulation';
import {
  CAREER_LEVEL_BANDS,
  DEPARTMENT_META,
  EMPLOYMENT_CLASS_STYLE,
  formatCompactIDR,
  formatIDR,
} from '../utils/formatters';

import { buildMonthlyAgendaItems } from './ActionAgendaModal';

interface FinanceReportPanelProps {
  state: CompanyState;
  projection: MonthlyProjection;
  deviceMode: DeviceMode;
  onUpgradeLevel: () => void;
  onOpenLevelModal: () => void;
  onOpenAgenda?: () => void;
  onQuickAction?: (target: 'recruit' | 'activities') => void;
}

type ReportSectionId = 'level' | 'positions' | 'pnl' | 'departments' | 'history' | 'logs';

const POSITION_TIER_ORDER: EmploymentClass[] = [
  'non_staff',
  'staff',
  'section_head',
  'dept_head',
  'division_head',
  'general_manager',
  'board_director',
  'executive',
];

const KPI_STATUS_STYLES: Record<
  DepartmentHealthStatus,
  { text: string; bar: string; surface: string }
> = {
  excellent: {
    text: 'text-emerald-700',
    bar: 'bg-emerald-600',
    surface: 'bg-emerald-50/70 border-emerald-200',
  },
  good: {
    text: 'text-sky-700',
    bar: 'bg-sky-600',
    surface: 'bg-sky-50/70 border-sky-200',
  },
  warning: {
    text: 'text-amber-700',
    bar: 'bg-amber-500',
    surface: 'bg-amber-50/80 border-amber-200',
  },
  critical: {
    text: 'text-red-600',
    bar: 'bg-red-600',
    surface: 'bg-red-50/80 border-red-200',
  },
  vacant: {
    text: 'text-slate-600',
    bar: 'bg-slate-300',
    surface: 'bg-slate-50 border-slate-200',
  },
  locked: {
    text: 'text-slate-400',
    bar: 'bg-slate-200',
    surface: 'bg-slate-50 border-slate-200',
  },
};

export const FinanceReportPanel: React.FC<FinanceReportPanelProps> = ({
  state,
  projection,
  deviceMode,
  onUpgradeLevel,
  onOpenLevelModal,
  onOpenAgenda,
  onQuickAction,
}) => {
  const [openSections, setOpenSections] = useState<Partial<Record<ReportSectionId, boolean>>>({});
  const [expandedDept, setExpandedDept] = useState<DepartmentId | null>(null);

  const toggleSection = (id: ReportSectionId) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const agendaItems = useMemo(
    () => buildMonthlyAgendaItems(state, projection),
    [state, projection]
  );

  const foundedPlantIds = useMemo(() => getFoundedPlantIds(state), [state.foundedPlants]);
  const plantBonusCap = getPlantBonusEmployeeCap(state);
  const effectiveMaxEmployees = getEffectiveMaxEmployees(state);

  const departmentsToShow: DepartmentId[] = [
    'executive',
    ...(projection.departmentBreakdown.division.status !== 'locked' ? (['division'] as const) : []),
    'tech',
    'marketing',
    'finance',
    'hr',
    ...(['operations', 'safety', 'enviro', 'supply_chain'] as const).filter(
      (d) => projection.departmentBreakdown[d].status !== 'locked'
    ),
  ];

  const history = state.history;
  const maxChartVal = Math.max(
    100_000_000,
    ...history.map((h) => Math.max(h.revenue, h.payroll + h.overhead + h.ceoDraw))
  );

  const currentSpec = getCompanyLevelSpec(state.companyLevel);
  const nextSpec =
    state.companyLevel < MAX_COMPANY_LEVEL ? getCompanyLevelSpec(state.companyLevel + 1) : null;
  const nextUnlockedSlots = nextSpec
    ? getSlotsUnlockedAtLevel(nextSpec.level, foundedPlantIds)
    : [];

  const hasMaxEmployees = projection.headcount >= currentSpec.maxEmployees;
  const employeeProgressPct = Math.min(
    100,
    Math.round((projection.headcount / Math.max(1, currentSpec.maxEmployees)) * 100)
  );
  const employeesMissing = Math.max(0, currentSpec.maxEmployees - projection.headcount);

  const hasEnoughCash = nextSpec ? state.cash >= nextSpec.upgradeCost : true;
  const cashProgressPct = nextSpec
    ? Math.max(
        0,
        Math.min(100, Math.round((Math.max(0, state.cash) / Math.max(1, nextSpec.upgradeCost)) * 100))
      )
    : 100;
  const cashMissing = nextSpec ? Math.max(0, nextSpec.upgradeCost - state.cash) : 0;
  const canUpgrade = Boolean(nextSpec && hasMaxEmployees && hasEnoughCash);

  const totalProjectedExpenses =
    projection.basePayroll +
    projection.bonusPayroll +
    projection.officeOverhead +
    projection.corporateUpgradeCost +
    projection.acquiredCost +
    projection.ceoDraw;

  const latestHistory = history.length > 0 ? history[history.length - 1] : null;
  const latestLog = state.logs[0] ?? null;

  const positionBreakdown = useMemo(() => {
    const employeesList = Object.values(state.employees);
    const totalPersonnel = Math.max(1, projection.headcount + 1);

    const rows = POSITION_TIER_ORDER.map((empClass) => {
      const style = EMPLOYMENT_CLASS_STYLE[empClass];
      const band = CAREER_LEVEL_BANDS[empClass];

      if (empClass === 'executive') {
        return {
          empClass,
          label: style.label,
          levelRange: 'Puncak · CEO',
          swatchClass: style.swatchClass,
          headcount: 1,
          sharePct: Math.round((1 / totalPersonnel) * 100),
          unlockedSlots: 1,
          totalSlots: 1,
          monthlySalaryTotal: state.ceoSalary,
          roles: [
            {
              slotId: 'ceo',
              title: `${state.ceoName} (CEO & Ketua BOD)`,
              count: 1,
            },
          ],
        };
      }

      const classSlots = ORG_SLOTS.filter(
        (s) =>
          s.employmentClass === empClass &&
          (!s.requiresPlantId || foundedPlantIds.includes(s.requiresPlantId))
      );
      const unlockedClassSlots = classSlots.filter((s) =>
        isSlotUnlockedAtLevel(s, state.companyLevel, foundedPlantIds, state.employees)
      );
      const matchingEmployees = employeesList.filter((e) => e.employmentClass === empClass);
      const headcount = matchingEmployees.reduce((sum, e) => sum + getEmployeeUnitCount(e), 0);
      const monthlySalaryTotal = matchingEmployees.reduce(
        (sum, e) => sum + e.baseSalary * getEmployeeUnitCount(e),
        0
      );
      const roles = matchingEmployees
        .map((e) => ({
          slotId: e.slotId,
          title: e.roleTitle,
          count: getEmployeeUnitCount(e),
        }))
        .sort((a, b) => b.count - a.count || a.title.localeCompare(b.title));

      return {
        empClass,
        label: style.label,
        levelRange: `Lv.${band.min}–${band.max}`,
        swatchClass: style.swatchClass,
        headcount,
        sharePct: Math.round((headcount / totalPersonnel) * 100),
        unlockedSlots: unlockedClassSlots.length,
        totalSlots: classSlots.length,
        monthlySalaryTotal,
        roles,
      };
    });

    const byClass: Record<EmploymentClass, number> = {
      non_staff: 0,
      staff: 0,
      section_head: 0,
      dept_head: 0,
      division_head: 0,
      general_manager: 0,
      board_director: 0,
      executive: 1,
    };
    for (const row of rows) {
      byClass[row.empClass] = row.headcount;
    }

    return { rows, byClass, totalPersonnel };
  }, [
    state.employees,
    state.companyLevel,
    state.ceoName,
    state.ceoSalary,
    projection.headcount,
    foundedPlantIds,
  ]);

  return (
    <div
      className={`flex-1 overflow-y-auto bg-[#F3F5F4] p-4 sm:p-6 ${
        deviceMode === 'hp' ? 'pb-20' : ''
      }`}
    >
      <div className="max-w-5xl mx-auto space-y-4">
        {/* Compact Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                Laporan Keuangan &amp; Status
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Ringkasan kondisi perusahaan. Klik baris laporan untuk melihat rinciannya.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenLevelModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100/80 active:scale-[0.98] text-xs font-semibold text-indigo-900 whitespace-nowrap shrink-0 transition-all cursor-pointer self-start sm:self-auto"
          >
            <Layers className="w-3.5 h-3.5 text-indigo-700" />
            Peta Level 1–{MAX_COMPANY_LEVEL}
          </button>
        </div>

        {/* Minimalist 4-Metric Snapshot Strip with Month-over-Month Delta */}
        <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          <div className="p-3.5 sm:px-4">
            <span className="text-[11px] text-slate-500 block">Saldo Kas Perusahaan</span>
            <span
              className={`font-mono text-sm sm:text-base font-bold tabular-nums block ${
                state.cash < 0 ? 'text-red-600' : 'text-slate-900'
              }`}
            >
              {formatCompactIDR(state.cash)}
            </span>
            {latestHistory && (
              <span className="text-[10px] font-mono text-slate-500 tabular-nums block mt-0.5">
                Bln lalu {formatCompactIDR(latestHistory.cashEnding)}
              </span>
            )}
          </div>
          <div className="p-3.5 sm:px-4">
            <span className="text-[11px] text-slate-500 block">Proyeksi Omzet / Bln</span>
            <span className="font-mono text-sm sm:text-base font-bold tabular-nums text-emerald-700 block">
              +{formatCompactIDR(projection.grossRevenue)}
            </span>
            {latestHistory && (() => {
              const revDiff = projection.grossRevenue - latestHistory.revenue;
              return (
                <span
                  className={`text-[10px] font-mono tabular-nums block mt-0.5 ${
                    revDiff >= 0 ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  vs bln lalu {revDiff >= 0 ? `+${formatCompactIDR(revDiff)}` : formatCompactIDR(revDiff)}
                </span>
              );
            })()}
          </div>
          <div className="p-3.5 sm:px-4">
            <span className="text-[11px] text-slate-500 block">Estimasi Laba Bersih</span>
            <span
              className={`font-mono text-sm sm:text-base font-bold tabular-nums block ${
                projection.netProfit >= 0 ? 'text-emerald-700' : 'text-red-600'
              }`}
            >
              {projection.netProfit >= 0
                ? `+${formatCompactIDR(projection.netProfit)}`
                : formatCompactIDR(projection.netProfit)}
            </span>
            {latestHistory && (() => {
              const profitDiff = projection.netProfit - latestHistory.netProfit;
              return (
                <span
                  className={`text-[10px] font-mono tabular-nums block mt-0.5 ${
                    profitDiff >= 0 ? 'text-emerald-700' : 'text-red-600'
                  }`}
                >
                  vs bln lalu{' '}
                  {profitDiff >= 0 ? `+${formatCompactIDR(profitDiff)}` : formatCompactIDR(profitDiff)}
                </span>
              );
            })()}
          </div>
          <div className="p-3.5 sm:px-4">
            <span className="text-[11px] text-slate-500 block">Skala · KPI Rata-rata</span>
            <span className="font-mono text-sm sm:text-base font-bold tabular-nums text-slate-900 block">
              Lv.{currentSpec.level}/{MAX_COMPANY_LEVEL} · {projection.avgKpiScore}/100
            </span>
            <span className="text-[10px] font-mono text-slate-500 tabular-nums block mt-0.5">
              Valuasi {formatCompactIDR(projection.valuation)}
            </span>
          </div>
        </div>

        {/* CEO Priority Agenda Bar */}
        {onOpenAgenda && (
          <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${
                  agendaItems.length > 0
                    ? 'bg-amber-50 border-amber-200 text-amber-700'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                }`}
              >
                <ClipboardList className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="font-display font-bold text-xs sm:text-sm text-slate-900 truncate">
                  {agendaItems.length > 0
                    ? `${agendaItems.length} Agenda Prioritas Bulan Ini`
                    : 'Semua Agenda Bulan Ini Sudah Selesai'}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {agendaItems[0]
                    ? `Terdekat: ${agendaItems[0].title}`
                    : 'Posisi terbuka, giat tim, dan misi yang selesai sudah tertangani.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenAgenda}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ClipboardList className="w-3.5 h-3.5" />
              Buka Agenda ({agendaItems.length})
            </button>
          </div>
        )}

        {/* Minimalist Click-to-Expand Report List */}
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
          {/* 1. Status Level & Target Upgrade */}
          <div>
            <button
              type="button"
              aria-expanded={Boolean(openSections.level)}
              onClick={() => toggleSection('level')}
              className={`w-full text-left px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                openSections.level ? 'bg-slate-50/90' : 'hover:bg-slate-50/70'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-sm text-slate-900 truncate">
                    Status Level &amp; Target Ekspansi
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate tabular-nums">
                    Lv.{currentSpec.level} ({currentSpec.scaleBracket}) · {projection.headcount}/
                    {currentSpec.maxEmployees} Tim · Laju {Math.round((state.businessMomentumMod ?? 1) * 100)}%
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right tabular-nums">
                  {nextSpec ? (
                    <>
                      <span
                        className={`font-mono text-xs sm:text-sm font-bold block ${
                          canUpgrade ? 'text-emerald-700' : 'text-slate-900'
                        }`}
                      >
                        {canUpgrade ? `Siap Lv.${nextSpec.level}` : formatCompactIDR(nextSpec.upgradeCost)}
                      </span>
                      <span className="text-[10px] text-slate-400 block">
                        {canUpgrade ? 'Klik untuk naik' : `Target Lv.${nextSpec.level}`}
                      </span>
                    </>
                  ) : (
                    <span className="text-xs font-semibold text-emerald-700">Puncak Lv.20</span>
                  )}
                </div>
                <span className="text-slate-400">
                  {openSections.level ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </span>
              </div>
            </button>

            {openSections.level && (
              <div className="px-4 sm:px-5 py-4 bg-slate-50/60 border-t border-slate-100 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-emerald-700 tabular-nums">
                      Level {currentSpec.level} dari {MAX_COMPANY_LEVEL} · {currentSpec.title}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">{currentSpec.unlockSummary}</p>
                  </div>

                  {nextSpec ? (
                    <button
                      type="button"
                      disabled={!canUpgrade}
                      onClick={onUpgradeLevel}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                      {canUpgrade
                        ? `Naik ke Level ${nextSpec.level} (${formatCompactIDR(nextSpec.upgradeCost)})`
                        : `Target Level ${nextSpec.level} Belum Siap`}
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      Skala Maksimal ({MAX_EMPLOYEES_CAP} Karyawan)
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 border-y border-slate-200/80 text-xs tabular-nums">
                  <div>
                    <span className="text-[11px] text-slate-500 block">Kapasitas Tim</span>
                    <span className="font-mono font-bold text-slate-900">
                      {projection.headcount} / {effectiveMaxEmployees} org
                    </span>
                    {plantBonusCap > 0 && (
                      <span className="text-[10px] text-emerald-700 block">
                        Base {currentSpec.maxEmployees} + {plantBonusCap} Plant
                      </span>
                    )}
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block">Pengali Pasar</span>
                    <span className="font-mono font-bold text-emerald-700">
                      {currentSpec.marketMultiplier.toFixed(2)}x
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block">Skala Valuasi</span>
                    <span className="font-mono font-bold text-indigo-700">
                      {currentSpec.valuationScale.toFixed(2)}x
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block">Operasional Dasar</span>
                    <span className="font-mono font-bold text-slate-900">
                      {formatCompactIDR(currentSpec.baseOverhead)}/bln
                    </span>
                  </div>
                </div>

                {nextSpec && (
                  <div className="pt-3 border-t border-slate-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-indigo-700">
                        Target Berikutnya: Level {nextSpec.level} · {nextSpec.title}
                      </span>
                      <span className="font-mono font-bold text-slate-900 tabular-nums">
                        Biaya {formatIDR(nextSpec.upgradeCost)}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                            {hasMaxEmployees ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            ) : (
                              <Users className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            )}
                            Kuota Tim Level {currentSpec.level}
                          </span>
                          <span
                            className={`font-mono font-semibold tabular-nums ${
                              hasMaxEmployees ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {projection.headcount}/{currentSpec.maxEmployees}
                            {!hasMaxEmployees ? ` (-${employeesMissing})` : ' · Siap'}
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              hasMaxEmployees ? 'bg-emerald-600' : 'bg-amber-500'
                            }`}
                            style={{ width: `${employeeProgressPct}%` }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                            {hasEnoughCash ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            ) : (
                              <Lock className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                            )}
                            Saldo Kas Ekspansi
                          </span>
                          <span
                            className={`font-mono font-semibold tabular-nums ${
                              hasEnoughCash ? 'text-emerald-700' : 'text-sky-700'
                            }`}
                          >
                            {formatCompactIDR(state.cash)} / {formatCompactIDR(nextSpec.upgradeCost)}
                            {!hasEnoughCash ? ` (-${formatCompactIDR(cashMissing)})` : ' · Siap'}
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              hasEnoughCash ? 'bg-emerald-600' : 'bg-sky-600'
                            }`}
                            style={{ width: `${cashProgressPct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {nextUnlockedSlots.length > 0 && (
                      <p className="text-[11px] text-slate-600">
                        <strong className="text-slate-800">
                          Posisi baru di Lv.{nextSpec.level} ({nextUnlockedSlots.length}):
                        </strong>{' '}
                        {nextUnlockedSlots.map((s) => s.roleTitle).join(' · ')}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 2. Komposisi & Jumlah Karyawan per Posisi (Non-Staff hingga Atas) */}
          <div>
            <button
              type="button"
              aria-expanded={Boolean(openSections.positions)}
              onClick={() => toggleSection('positions')}
              className={`w-full text-left px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                openSections.positions ? 'bg-slate-50/90' : 'hover:bg-slate-50/70'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-sm text-slate-900 truncate">
                    Jumlah Karyawan per Posisi (Non-Staff – CEO)
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate tabular-nums">
                    Non-Staff {positionBreakdown.byClass.non_staff} · Staff{' '}
                    {positionBreakdown.byClass.staff} · Head/GM{' '}
                    {positionBreakdown.byClass.section_head +
                      positionBreakdown.byClass.dept_head +
                      positionBreakdown.byClass.division_head +
                      positionBreakdown.byClass.general_manager}{' '}
                    · Direksi/CEO {positionBreakdown.byClass.board_director + 1}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right tabular-nums">
                  <span className="font-mono text-xs sm:text-sm font-bold text-slate-900 block">
                    {projection.headcount} Karyawan
                  </span>
                  <span className="text-[10px] text-slate-400 block">+ 1 CEO</span>
                </div>
                <span className="text-slate-400">
                  {openSections.positions ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </span>
              </div>
            </button>

            {openSections.positions && (
              <div className="px-4 sm:px-5 py-3.5 bg-slate-50/60 border-t border-slate-200/80 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 tabular-nums pb-2 border-b border-slate-200/80">
                  <span>
                    Total Personel Aktif:{' '}
                    <strong className="text-slate-900">
                      {projection.headcount} Karyawan + 1 CEO ({positionBreakdown.totalPersonnel} orang)
                    </strong>
                  </span>
                  <span className="font-mono text-[11px] text-slate-500">
                    Kuota Skala Lv.{currentSpec.level}: {projection.headcount}/
                    {currentSpec.maxEmployees}
                  </span>
                </div>

                <div className="divide-y divide-slate-200/70 bg-white rounded-lg border border-slate-200 overflow-hidden">
                  {positionBreakdown.rows.map((row) => (
                    <div key={row.empClass} className="px-3.5 py-2.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-2.5 h-2.5 rounded-xs shrink-0 ${row.swatchClass}`}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-display font-semibold text-xs sm:text-sm text-slate-900 truncate">
                                {row.label}
                              </span>
                              <span className="font-mono text-[10px] text-slate-500 tabular-nums shrink-0">
                                {row.levelRange}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 tabular-nums">
                              {row.empClass === 'executive'
                                ? 'Pimpinan Tertinggi'
                                : `${row.unlockedSlots}/${row.totalSlots} slot posisi terbuka di Lv.${currentSpec.level}`}
                            </p>
                          </div>
                        </div>

                        <div className="text-right tabular-nums shrink-0">
                          <span className="font-mono text-xs sm:text-sm font-bold text-slate-900 block">
                            {row.headcount} org{' '}
                            <span className="text-[11px] font-normal text-slate-500">
                              ({row.sharePct}%)
                            </span>
                          </span>
                          <span className="font-mono text-[10px] text-slate-500 block">
                            {row.monthlySalaryTotal > 0
                              ? `${formatCompactIDR(row.monthlySalaryTotal)}/bln`
                              : 'Rp 0/bln'}
                          </span>
                        </div>
                      </div>

                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${row.swatchClass}`}
                          style={{ width: `${row.headcount > 0 ? Math.max(3, row.sharePct) : 0}%` }}
                        />
                      </div>

                      {row.roles.length > 0 ? (
                        <p className="text-[11px] text-slate-600 leading-relaxed tabular-nums">
                          {row.roles
                            .map((r) => (r.count > 1 ? `${r.title} (${r.count})` : r.title))
                            .join(' · ')}
                        </p>
                      ) : (
                        <p className="text-[11px] text-slate-400 italic">
                          {row.unlockedSlots > 0
                            ? 'Belum ada personel ditempatkan di tingkat ini.'
                            : 'Slot tingkat jabatan ini terbuka di level perusahaan lebih tinggi.'}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 3. Proyeksi Laba Rugi Bulan Berjalan */}
          <div>
            <button
              type="button"
              aria-expanded={Boolean(openSections.pnl)}
              onClick={() => toggleSection('pnl')}
              className={`w-full text-left px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                openSections.pnl ? 'bg-slate-50/90' : 'hover:bg-slate-50/70'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-sm text-slate-900 truncate">
                    Proyeksi Laba Rugi Bulan Ke-{state.month}
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate tabular-nums">
                    Omzet +{formatCompactIDR(projection.grossRevenue)} · Beban -
                    {formatCompactIDR(totalProjectedExpenses)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right tabular-nums">
                  <span
                    className={`font-mono text-xs sm:text-sm font-bold block ${
                      projection.netProfit >= 0 ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    {projection.netProfit >= 0
                      ? `+${formatCompactIDR(projection.netProfit)}`
                      : formatCompactIDR(projection.netProfit)}
                  </span>
                  <span className="text-[10px] text-slate-400 block">Estimasi Laba</span>
                </div>
                <span className="text-slate-400">
                  {openSections.pnl ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </span>
              </div>
            </button>

            {openSections.pnl && (
              <div className="px-4 sm:px-5 py-3 bg-slate-50/70 border-t border-slate-200/80 divide-y divide-slate-200/70 text-xs sm:text-sm">
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-slate-600">
                    {projection.acquiredCount > 0
                      ? 'Pendapatan Kotor Induk (Omzet)'
                      : 'Pendapatan Kotor (Omzet)'}
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-emerald-700">
                    +{formatIDR(projection.grossRevenue - projection.acquiredRevenue)}
                  </span>
                </div>
                {projection.acquiredCount > 0 && (
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-600">
                      Pendapatan Anak Usaha ({projection.acquiredCount} PT)
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-emerald-700">
                      +{formatIDR(projection.acquiredRevenue)}
                    </span>
                  </div>
                )}
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-slate-600">Beban Gaji Pokok Karyawan</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    -{formatIDR(projection.basePayroll)}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-slate-600">Beban Bonus Kinerja Bulanan</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    -{formatIDR(projection.bonusPayroll)}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-slate-600">Operasional Kantor &amp; Infrastruktur</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    -{formatIDR(projection.officeOverhead)}
                  </span>
                </div>
                {projection.corporateUpgradeCost > 0 && (
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-600">
                      Benefit Karyawan, Peralatan Divisi &amp; Aset Kantor
                    </span>
                    <span className="font-mono tabular-nums text-slate-900">
                      -{formatIDR(projection.corporateUpgradeCost)}
                    </span>
                  </div>
                )}
                {projection.acquiredCount > 0 && (
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-600">
                      Operasional Anak Usaha ({projection.acquiredCount} PT)
                    </span>
                    <span className="font-mono tabular-nums text-slate-900">
                      -{formatIDR(projection.acquiredCost)}
                    </span>
                  </div>
                )}
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-slate-600">Gaji / Dividen CEO</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    -{formatIDR(projection.ceoDraw)}
                  </span>
                </div>
                <div className="pt-3 pb-1 flex items-center justify-between font-semibold">
                  <span className="font-display text-slate-900">Estimasi Laba Bersih</span>
                  <span
                    className={`font-mono text-sm sm:text-base font-bold tabular-nums ${
                      projection.netProfit >= 0 ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    {projection.netProfit >= 0
                      ? `+${formatIDR(projection.netProfit)}`
                      : formatIDR(projection.netProfit)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* 3. Performa & Skor KPI Departemen */}
          <div>
            <button
              type="button"
              aria-expanded={Boolean(openSections.departments)}
              onClick={() => toggleSection('departments')}
              className={`w-full text-left px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                openSections.departments ? 'bg-slate-50/90' : 'hover:bg-slate-50/70'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center shrink-0">
                  <Target className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-sm text-slate-900 truncate">
                    Performa &amp; KPI Departemen
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate tabular-nums">
                    {departmentsToShow.length} divisi · KPI rata-rata {projection.avgKpiScore}/100
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right tabular-nums">
                  {projection.troubledDeptCount > 0 ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-red-600">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      {projection.troubledDeptCount} Bermasalah
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      Semua Sehat
                    </span>
                  )}
                  <span className="text-[10px] text-slate-400 block">Status Divisi</span>
                </div>
                <span className="text-slate-400">
                  {openSections.departments ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </span>
              </div>
            </button>

            {openSections.departments && (
              <div className="bg-slate-50/60 border-t border-slate-200/80 divide-y divide-slate-200/80">
                {departmentsToShow.map((dept) => {
                  const meta = DEPARTMENT_META[dept];
                  const data = projection.departmentBreakdown[dept];
                  const netDept = data.revenue - data.payroll;
                  const style = KPI_STATUS_STYLES[data.status];
                  const isDeptExpanded = expandedDept === dept;
                  const leaderLabel =
                    dept === 'executive'
                      ? data.hasHead
                        ? 'Board / Non-Ops'
                        : 'CEO'
                      : dept === 'division'
                      ? data.hasHead
                        ? 'GM Aktif'
                        : 'Kosong'
                      : data.hasHead
                      ? 'Dept. Head Aktif'
                      : 'Kosong';

                  return (
                    <div key={dept}>
                      <button
                        type="button"
                        aria-expanded={isDeptExpanded}
                        onClick={() =>
                          setExpandedDept((prev) => (prev === dept ? null : dept))
                        }
                        className={`w-full text-left px-4 sm:px-6 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          isDeptExpanded ? 'bg-white/80' : 'hover:bg-white/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className={`w-2.5 h-2.5 rounded-xs shrink-0 ${meta.accentBg}`} />
                          <div className="min-w-0">
                            <span className="font-display font-semibold text-xs sm:text-sm text-slate-900 block truncate">
                              {meta.name}
                            </span>
                            <span className="text-[11px] text-slate-500 block truncate tabular-nums">
                              {data.headcount} org · {leaderLabel}
                              {data.status !== 'locked' ? ` · ${data.statusLabel}` : ''}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                          {data.status !== 'locked' ? (
                            <div className="text-right">
                              <span className={`font-mono text-xs font-bold block ${style.text}`}>
                                KPI {data.kpiScore}/100
                              </span>
                              <span
                                className={`font-mono text-[10px] block ${
                                  netDept >= 0 ? 'text-emerald-700' : 'text-red-600'
                                }`}
                              >
                                {netDept >= 0
                                  ? `+${formatCompactIDR(netDept)}`
                                  : formatCompactIDR(netDept)}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">Terkunci</span>
                          )}
                          <span className="text-slate-400">
                            {isDeptExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </span>
                        </div>
                      </button>

                      {isDeptExpanded && (
                        <div className="px-4 sm:px-6 py-3 bg-white/90 border-t border-slate-100 space-y-2.5">
                          {data.status !== 'locked' ? (
                            <>
                              <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${style.bar}`}
                                  style={{ width: `${data.kpiScore}%` }}
                                />
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-4 gap-y-1.5 py-1 text-[11px]">
                                {data.kpis.map((kpi) => (
                                  <div
                                    key={kpi.id}
                                    className="flex items-center justify-between gap-2 py-1 border-b border-slate-100 sm:border-b-0"
                                  >
                                    <span className="text-slate-600 truncate">{kpi.label}</span>
                                    <span
                                      className={`font-mono font-bold tabular-nums shrink-0 ${
                                        kpi.score === 0
                                          ? 'text-slate-400'
                                          : kpi.score < 50
                                          ? 'text-red-600'
                                          : kpi.score < 70
                                          ? 'text-amber-700'
                                          : 'text-slate-900'
                                      }`}
                                    >
                                      {kpi.score}
                                    </span>
                                  </div>
                                ))}
                              </div>

                              {data.issues.length > 0 && (
                                <div
                                  className={`rounded-lg border px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] ${style.surface}`}
                                >
                                  <div className="min-w-0">
                                    <span className={`font-semibold ${style.text}`}>Masalah KPI: </span>
                                    <span className="text-slate-700">{data.issues.join(' · ')}</span>
                                  </div>
                                  {onQuickAction && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onQuickAction(
                                          data.issues.some(
                                            (msg) =>
                                              msg.includes('kosong') || msg.includes('Belum ada')
                                          )
                                            ? 'recruit'
                                            : 'activities'
                                        )
                                      }
                                      className="font-semibold text-slate-800 hover:text-emerald-700 underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
                                    >
                                      {data.issues.some(
                                        (msg) =>
                                          msg.includes('kosong') || msg.includes('Belum ada')
                                      )
                                        ? 'Rekrut Posisi'
                                        : 'Pulihkan Tim'}
                                    </button>
                                  )}
                                </div>
                              )}

                              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-[11px] text-slate-600 tabular-nums">
                                <div>
                                  <span className="text-slate-500 block">Omzet ({data.performancePct}%)</span>
                                  <span className="font-mono font-semibold text-slate-900">
                                    {formatCompactIDR(data.revenue)}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-slate-500 block">Gaji + Bonus</span>
                                  <span className="font-mono font-semibold text-slate-900">
                                    {formatCompactIDR(data.payroll)}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-slate-500 block">Kontribusi</span>
                                  <span
                                    className={`font-mono font-semibold ${
                                      netDept >= 0 ? 'text-emerald-700' : 'text-red-600'
                                    }`}
                                  >
                                    {netDept >= 0
                                      ? `+${formatCompactIDR(netDept)}`
                                      : formatCompactIDR(netDept)}
                                  </span>
                                </div>
                              </div>
                            </>
                          ) : (
                            <p className="text-xs text-slate-500">
                              Departemen ini akan terbuka otomatis saat skala perusahaan memenuhi syarat level.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 4. Riwayat Arus Kas & Omzet Bulanan */}
          <div>
            <button
              type="button"
              aria-expanded={Boolean(openSections.history)}
              onClick={() => toggleSection('history')}
              className={`w-full text-left px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                openSections.history ? 'bg-slate-50/90' : 'hover:bg-slate-50/70'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center shrink-0">
                  <BarChart3 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-sm text-slate-900 truncate">
                    Riwayat Arus Kas &amp; Omzet Bulanan
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate tabular-nums">
                    {history.length > 0
                      ? `${history.length} periode tutup buku · Terakhir ${latestHistory?.label}`
                      : 'Belum ada riwayat tutup buku'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right tabular-nums">
                  {latestHistory ? (
                    <>
                      <span
                        className={`font-mono text-xs sm:text-sm font-bold block ${
                          latestHistory.netProfit >= 0 ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {latestHistory.netProfit >= 0
                          ? `+${formatCompactIDR(latestHistory.netProfit)}`
                          : formatCompactIDR(latestHistory.netProfit)}
                      </span>
                      <span className="text-[10px] text-slate-400 block">Laba Terakhir</span>
                    </>
                  ) : (
                    <span className="text-xs text-slate-400">0 Bulan</span>
                  )}
                </div>
                <span className="text-slate-400">
                  {openSections.history ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </span>
              </div>
            </button>

            {openSections.history && (
              <div className="px-4 sm:px-5 py-4 bg-slate-50/70 border-t border-slate-200/80">
                {history.length === 0 ? (
                  <p className="py-5 text-center text-xs text-slate-500">
                    Belum ada riwayat tutup buku. Tekan <strong>Tutup Buku Bulan Ini</strong> untuk mencatat bulan pertama.
                  </p>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-end gap-4 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" />
                        Omzet
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-xs bg-slate-400 inline-block" />
                        Pengeluaran
                      </span>
                    </div>

                    <div className="h-40 flex items-end gap-3 pt-2 border-b border-slate-200 pb-2 overflow-x-auto">
                      {history.slice(-10).map((item) => {
                        const expense = item.payroll + item.bonusPaid + item.overhead + item.ceoDraw;
                        const revHeight = Math.max(8, Math.round((item.revenue / maxChartVal) * 100));
                        const expHeight = Math.max(8, Math.round((expense / maxChartVal) * 100));

                        return (
                          <div
                            key={item.month}
                            className="flex-1 min-w-[48px] flex flex-col items-center gap-1.5 h-full justify-end"
                          >
                            <div className="w-full flex items-end justify-center gap-1 h-full">
                              <div
                                title={`Omzet ${item.label}: ${formatIDR(item.revenue)}`}
                                className="w-3.5 bg-emerald-600 rounded-t-sm"
                                style={{ height: `${revHeight}%` }}
                              />
                              <div
                                title={`Pengeluaran ${item.label}: ${formatIDR(expense)}`}
                                className="w-3.5 bg-slate-300 rounded-t-sm"
                                style={{ height: `${expHeight}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-mono text-slate-500 whitespace-nowrap">
                              {item.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="text-slate-500 border-b border-slate-200">
                            <th className="py-2 pr-3">Periode</th>
                            <th className="py-2 px-3 text-right">Tim</th>
                            <th className="py-2 px-3 text-right">Omzet</th>
                            <th className="py-2 px-3 text-right">Laba Bersih</th>
                            <th className="py-2 pl-3 text-right">Saldo Kas</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/70 tabular-nums font-mono">
                          {[...history].reverse().slice(0, 6).map((h) => (
                            <tr key={h.month}>
                              <td className="py-2 pr-3 font-sans font-medium text-slate-700">{h.label}</td>
                              <td className="py-2 px-3 text-right text-slate-600">{h.headcount}</td>
                              <td className="py-2 px-3 text-right text-slate-900">
                                {formatCompactIDR(h.revenue)}
                              </td>
                              <td
                                className={`py-2 px-3 text-right font-semibold ${
                                  h.netProfit >= 0 ? 'text-emerald-700' : 'text-red-600'
                                }`}
                              >
                                {h.netProfit >= 0
                                  ? `+${formatCompactIDR(h.netProfit)}`
                                  : formatCompactIDR(h.netProfit)}
                              </td>
                              <td className="py-2 pl-3 text-right text-slate-900">
                                {formatCompactIDR(h.cashEnding)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 5. Catatan Keputusan Direksi */}
          <div>
            <button
              type="button"
              aria-expanded={Boolean(openSections.logs)}
              onClick={() => toggleSection('logs')}
              className={`w-full text-left px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                openSections.logs ? 'bg-slate-50/90' : 'hover:bg-slate-50/70'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
                  <ClipboardList className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-sm text-slate-900 truncate">
                    Catatan Keputusan Direksi
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate">
                    {latestLog ? latestLog.message : 'Belum ada catatan aktivitas'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
                  {state.logs.length} log
                </span>
                <span className="text-slate-400">
                  {openSections.logs ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </span>
              </div>
            </button>

            {openSections.logs && (
              <div className="px-4 sm:px-5 py-2 bg-slate-50/70 border-t border-slate-200/80">
                {state.logs.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-500">
                    Belum ada catatan keputusan direksi.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200/70 overflow-y-auto max-h-72">
                    {state.logs.slice(0, 20).map((log) => (
                      <div
                        key={log.id}
                        className="py-2.5 flex items-start justify-between gap-3 text-xs"
                      >
                        <p
                          className={`leading-relaxed ${
                            log.tone === 'positive'
                              ? 'text-emerald-800'
                              : log.tone === 'danger'
                              ? 'text-red-700 font-medium'
                              : log.tone === 'warning'
                              ? 'text-amber-800'
                              : 'text-slate-700'
                          }`}
                        >
                          {log.message}
                        </p>
                        <span className="font-mono text-[11px] text-slate-400 shrink-0 tabular-nums">
                          Bln {log.month}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
