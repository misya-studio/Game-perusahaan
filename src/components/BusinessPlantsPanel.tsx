import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Building2,
  Check,
  CheckCircle2,
  Edit3,
  Factory,
  Layers,
  Lock,
  Network,
  Plus,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { CompanyState, DeviceMode } from '../types/game';
import {
  getFoundedPlantIds,
  BUSINESS_PLANTS,
  MAX_PLANT_EXPANSION_LEVEL,
  getPlantBonusCapForRecord,
  getPlantBonusEmployeeCap,
  getPlantExpansionLevel,
  getPlantNextExpansionCost,
} from '../data/businessPlants';
import {
  getEffectiveMaxEmployees,
  getPlantHeadcount,
  getSlotById,
  isExpandableUnitClass,
  isSlotUnlockedAtLevel,
} from '../data/orgTemplates';
import {
  MonthlyProjection,
  getEmployeeCareerLevel,
  getEmployeePerPersonOutput,
  getEmployeeUnitCount,
  getTotalHeadcount,
} from '../utils/simulation';
import {
  DEPARTMENT_META,
  formatCompactIDR,
  formatEmployeeNumber,
  formatTenureDuration,
  getCareerLevelBand,
  getEmploymentClassLabel,
} from '../utils/formatters';
import { AvatarBadge } from './AvatarBadge';

interface BusinessPlantsPanelProps {
  state: CompanyState;
  projection: MonthlyProjection;
  deviceMode: DeviceMode;
  onFoundPlant: (plantId: string, customName?: string) => void;
  onExpandPlant: (plantId: string) => void;
  onRenamePlant: (plantId: string, customName: string) => void;
  onOpenRecruitSlot: (slotId: string) => void;
  onOpenPromoteToSlot: (slotId: string) => void;
  onInspectEmployee: (slotId: string) => void;
  onExpandUnit: (slotId: string, addCount: number) => void;
  onNavigateOrgChart: () => void;
}

type PlantFilterMode = 'all' | 'founded' | 'ready' | 'locked';

export const BusinessPlantsPanel: React.FC<BusinessPlantsPanelProps> = ({
  state,
  projection,
  deviceMode,
  onFoundPlant,
  onExpandPlant,
  onRenamePlant,
  onOpenRecruitSlot,
  onOpenPromoteToSlot,
  onInspectEmployee,
  onExpandUnit,
  onNavigateOrgChart,
}) => {
  const [draftNames, setDraftNames] = useState<Record<string, string>>({});
  const [editingPlantId, setEditingPlantId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [filterMode, setFilterMode] = useState<PlantFilterMode>('all');

  const foundedMap = useMemo(() => {
    const map: Record<string, NonNullable<CompanyState['foundedPlants']>[number]> = {};
    for (const item of state.foundedPlants ?? []) {
      map[item.plantId] = item;
    }
    return map;
  }, [state.foundedPlants]);

  const foundedCount = (state.foundedPlants ?? []).length;
  const readyCount = BUSINESS_PLANTS.filter(
    (p) => !foundedMap[p.id] && state.companyLevel >= p.minLevel
  ).length;
  const lockedCount = BUSINESS_PLANTS.length - foundedCount - readyCount;

  const bonusCap = getPlantBonusEmployeeCap(state);
  const effectiveMaxCap = getEffectiveMaxEmployees(state);
  const currentHeadcount = getTotalHeadcount(state.employees);
  const remainingCap = Math.max(0, effectiveMaxCap - currentHeadcount);

  const summary = useMemo(() => {
    let activeHeads = 0;
    let totalUnitHeadcount = 0;
    let totalUnitRevenue = 0;

    for (const spec of BUSINESS_PLANTS) {
      if (!foundedMap[spec.id]) continue;
      if (state.employees[spec.plantHeadSlotId]) {
        activeHeads += 1;
      }
      for (const slotId of spec.slotIds) {
        const emp = state.employees[slotId];
        if (!emp) continue;
        const units = getEmployeeUnitCount(emp);
        const deptMult = projection.departmentBreakdown[emp.department]?.performanceMultiplier ?? 1;
        totalUnitHeadcount += units;
        totalUnitRevenue += Math.round(getEmployeePerPersonOutput(emp, state) * units * deptMult);
      }
    }

    return { activeHeads, totalUnitHeadcount, totalUnitRevenue };
  }, [foundedMap, state, projection.departmentBreakdown]);

  const filteredPlants = useMemo(() => {
    return BUSINESS_PLANTS.filter((plant) => {
      const isFounded = Boolean(foundedMap[plant.id]);
      const isLevelUnlocked = state.companyLevel >= plant.minLevel;
      if (filterMode === 'founded') return isFounded;
      if (filterMode === 'ready') return !isFounded && isLevelUnlocked;
      if (filterMode === 'locked') return !isFounded && !isLevelUnlocked;
      return true;
    });
  }, [filterMode, foundedMap, state.companyLevel]);

  return (
    <div
      className={`flex-1 overflow-y-auto bg-[#F3F5F4] p-4 sm:p-6 ${
        deviceMode === 'hp' ? 'pb-20' : ''
      }`}
    >
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
              <Factory className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                10 Pilar Bisnis &amp; Plant Terpisah
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Bangun hingga 10 pilar bisnis industri mandiri (Lv.10–Lv.20) dengan Plant Head di bawah CEO, dan ekspansikan kapasitas lini setiap pilar hingga Tahap 3.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onNavigateOrgChart}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[40px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <Network className="w-3.5 h-3.5 text-emerald-700" />
            Lihat Bagan Organisasi
          </button>
        </div>

        <div
          className={`bg-white border border-slate-200 rounded-xl grid grid-cols-2 ${
            deviceMode === 'hp' ? '' : 'lg:grid-cols-4 lg:divide-y-0 lg:divide-x'
          } divide-y divide-slate-200`}
        >
          <div className="p-3.5 sm:px-4">
            <span className="text-[11px] text-slate-500 block">Pilar Plant Aktif</span>
            <span className="font-mono text-sm sm:text-base font-bold text-slate-900 tabular-nums">
              {foundedCount} / {BUSINESS_PLANTS.length} Pilar
            </span>
          </div>
          <div className="p-3.5 sm:px-4">
            <span className="text-[11px] text-slate-500 block">Kuota SDM Ekspansi</span>
            <span className="font-mono text-sm sm:text-base font-bold text-emerald-700 tabular-nums">
              +{bonusCap} Slot (Maks {effectiveMaxCap})
            </span>
          </div>
          <div className="p-3.5 sm:px-4">
            <span className="text-[11px] text-slate-500 block">Plant Head Terisi</span>
            <span className="font-mono text-sm sm:text-base font-bold text-slate-900 tabular-nums">
              {summary.activeHeads} / {foundedCount} Pimpinan
            </span>
          </div>
          <div className="p-3.5 sm:px-4">
            <span className="text-[11px] text-slate-500 block">Omzet Lini Plant / Bln</span>
            <span className="font-mono text-sm sm:text-base font-bold text-emerald-700 tabular-nums">
              +{formatCompactIDR(summary.totalUnitRevenue)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {(
            [
              { id: 'all', label: `Semua (${BUSINESS_PLANTS.length})` },
              { id: 'founded', label: `Aktif (${foundedCount})` },
              { id: 'ready', label: `Siap Dibangun (${readyCount})` },
              { id: 'locked', label: `Terkunci (${lockedCount})` },
            ] as const
          ).map((item) => {
            const active = filterMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilterMode(item.id)}
                className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="space-y-4">
          {filteredPlants.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 text-center text-xs text-slate-500">
              Belum ada pilar bisnis pada kategori ini.
            </div>
          ) : (
            filteredPlants.map((plant) => {
              const foundedRecord = foundedMap[plant.id];
              const isFounded = Boolean(foundedRecord);
              const isLevelUnlocked = state.companyLevel >= plant.minLevel;
              const canAfford = state.cash >= plant.buildCost;
              const displayName = foundedRecord?.customName?.trim() || plant.defaultName;
              const plantHeadEmp = state.employees[plant.plantHeadSlotId];
              const subSlotIds = plant.slotIds.filter((id) => id !== plant.plantHeadSlotId);

              const expansionLevel = isFounded ? getPlantExpansionLevel(foundedRecord) : 1;
              const currentBonusCap = isFounded
                ? getPlantBonusCapForRecord(plant, foundedRecord)
                : plant.bonusEmployeeCap;
              const nextExpansionLevel =
                expansionLevel < MAX_PLANT_EXPANSION_LEVEL ? expansionLevel + 1 : null;
              const nextExpansionCost = nextExpansionLevel
                ? getPlantNextExpansionCost(plant, expansionLevel)
                : 0;
              const nextExpansionCap = nextExpansionLevel
                ? getPlantBonusCapForRecord(plant, { expansionLevel: nextExpansionLevel })
                : currentBonusCap;
              const capGainOnExpand = nextExpansionCap - currentBonusCap;
              const canAffordExpand = state.cash >= nextExpansionCost;

              let plantHeadcount = 0;
              let plantRevenue = 0;
              let plantPayroll = 0;
              if (isFounded) {
                for (const slotId of plant.slotIds) {
                  const emp = state.employees[slotId];
                  if (!emp) continue;
                  const units = getEmployeeUnitCount(emp);
                  const deptMult =
                    projection.departmentBreakdown[emp.department]?.performanceMultiplier ?? 1;
                  plantHeadcount += units;
                  plantRevenue += Math.round(
                    getEmployeePerPersonOutput(emp, state) * units * deptMult
                  );
                  plantPayroll += Math.round(emp.baseSalary * (1 + emp.bonusPercent / 100)) * units;
                }
              }

              return (
                <section
                  key={plant.id}
                  className={`bg-white border rounded-xl overflow-hidden ${
                    isFounded
                      ? 'border-emerald-300 shadow-xs'
                      : isLevelUnlocked
                      ? 'border-slate-200'
                      : 'border-slate-200/80 bg-slate-50/50'
                  }`}
                >
                  <div className="p-4 sm:px-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 tabular-nums">
                          <span className="font-mono font-bold text-slate-400">
                            PILAR {String(plant.order).padStart(2, '0')}
                          </span>
                          <span>·</span>
                          <span>{plant.sector}</span>
                          <span>·</span>
                          <span>{plant.city}</span>
                          <span>·</span>
                          <span
                            className={`font-semibold ${
                              isFounded
                                ? 'text-emerald-700'
                                : isLevelUnlocked
                                ? 'text-sky-700'
                                : 'text-slate-500'
                            }`}
                          >
                            {isFounded
                              ? `Aktif sejak Bln ${foundedRecord.foundedMonth} · Tahap ${expansionLevel}/${MAX_PLANT_EXPANSION_LEVEL}`
                              : `Syarat Perusahaan Lv.${plant.minLevel}`}
                          </span>
                        </div>

                        {isFounded && editingPlantId === plant.id ? (
                          <div className="flex flex-wrap items-center gap-2 pt-0.5">
                            <input
                              type="text"
                              maxLength={42}
                              value={renameDraft}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              placeholder={plant.defaultName}
                              className="flex-1 min-w-[200px] px-3 py-1.5 text-sm font-semibold bg-slate-50 border border-emerald-400 rounded-lg text-slate-900 focus:outline-none focus:bg-white"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                onRenamePlant(plant.id, renameDraft.trim() || plant.defaultName);
                                setEditingPlantId(null);
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Simpan
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <h3 className="font-display font-bold text-base sm:text-lg text-slate-900 truncate">
                              {displayName}
                            </h3>
                            {isFounded && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPlantId(plant.id);
                                  setRenameDraft(displayName);
                                }}
                                title="Ubah nama unit bisnis"
                                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}

                        <p className="text-xs text-slate-600 leading-relaxed">{plant.description}</p>
                        <p className="text-[11px] font-semibold text-emerald-700 tabular-nums">
                          {isFounded
                            ? `+${currentBonusCap} kuota SDM aktif · +${(expansionLevel - 1) * 15}% output lini Plant`
                            : plant.synergySummary}
                        </p>
                      </div>

                      <div className="text-left sm:text-right shrink-0 tabular-nums">
                        {isFounded ? (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                              <CheckCircle2 className="w-4 h-4 shrink-0" />
                              Beroperasi · {plantHeadcount} org
                            </span>
                            <p className="font-mono text-xs font-semibold text-emerald-700">
                              Omzet +{formatCompactIDR(plantRevenue)}/bln
                            </p>
                            <p className="font-mono text-[11px] text-slate-500">
                              Beban gaji -{formatCompactIDR(plantPayroll)}/bln
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-0.5">
                            <span className="text-[11px] text-slate-500 block">
                              Investasi Pendirian
                            </span>
                            <span className="font-mono text-sm sm:text-base font-bold text-slate-900 block">
                              {formatCompactIDR(plant.buildCost)}
                            </span>
                            <span className="text-[11px] text-slate-500 block">
                              +{plant.bonusEmployeeCap} s.d. +{plant.bonusEmployeeCap * 2} kuota tim
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {!isFounded ? (
                      <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center gap-2.5">
                        {isLevelUnlocked && (
                          <input
                            type="text"
                            maxLength={42}
                            value={draftNames[plant.id] ?? ''}
                            onChange={(e) =>
                              setDraftNames((prev) => ({ ...prev, [plant.id]: e.target.value }))
                            }
                            placeholder={`Nama unit (default: ${plant.defaultName})`}
                            className="flex-1 px-3 py-2 min-h-[42px] text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white"
                          />
                        )}

                        <button
                          type="button"
                          disabled={!isLevelUnlocked || !canAfford}
                          onClick={() => onFoundPlant(plant.id, draftNames[plant.id]?.trim())}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed transition-colors"
                        >
                          {!isLevelUnlocked ? (
                            <>
                              <Lock className="w-3.5 h-3.5" />
                              Terbuka di Perusahaan Lv.{plant.minLevel}
                            </>
                          ) : !canAfford ? (
                            <>
                              <Building2 className="w-3.5 h-3.5" />
                              Kas Kurang ({formatCompactIDR(plant.buildCost)})
                            </>
                          ) : (
                            <>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                              Bangun Pilar &amp; Buka Plant Head ({formatCompactIDR(plant.buildCost)})
                            </>
                          )}
                        </button>
                      </div>
                    ) : (
                      <div className="pt-3 border-t border-slate-200/80 space-y-3">
                        <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                              <Layers className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                              Kapasitas Lini Plant: Tahap {expansionLevel}/{MAX_PLANT_EXPANSION_LEVEL}
                            </p>
                            <p className="text-[11px] text-slate-600 mt-0.5 tabular-nums">
                              {nextExpansionLevel
                                ? `Ekspansi Tahap ${nextExpansionLevel}: +${capGainOnExpand} slot SDM tambahan & +15% output tim Plant.`
                                : 'Kapasitas lini produksi pilar ini sudah mencapai ekspansi maksimal.'}
                            </p>
                          </div>

                          {nextExpansionLevel ? (
                            <button
                              type="button"
                              disabled={!canAffordExpand}
                              onClick={() => onExpandPlant(plant.id)}
                              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed transition-colors"
                            >
                              <ArrowUpRight className="w-3.5 h-3.5" />
                              Ekspansi Tahap {nextExpansionLevel} ({formatCompactIDR(nextExpansionCost)})
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-semibold whitespace-nowrap shrink-0">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Ekspansi Maksimal
                            </span>
                          )}
                        </div>

                        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          {plantHeadEmp ? (
                            <>
                              <div className="flex items-center gap-2.5 min-w-0">
                                <AvatarBadge
                                  name={plantHeadEmp.name}
                                  initials={plantHeadEmp.initials}
                                  avatarId={plantHeadEmp.avatarId}
                                  avatarUrl={plantHeadEmp.avatarUrl}
                                  department={plantHeadEmp.department}
                                  size="sm"
                                />
                                <div className="min-w-0">
                                  <p className="text-[11px] font-semibold text-emerald-700 truncate">
                                    Plant Head Terpisah (Langsung di Bawah CEO)
                                  </p>
                                  <p className="font-display font-bold text-sm text-slate-900 truncate">
                                    {plantHeadEmp.name} ·{' '}
                                    <span className="font-mono text-xs font-semibold text-slate-600">
                                      Lv.{getEmployeeCareerLevel(plantHeadEmp)}
                                    </span>
                                  </p>
                                  <p className="text-[11px] text-slate-500 truncate tabular-nums">
                                    {formatEmployeeNumber(plantHeadEmp.employeeNumber)} ·{' '}
                                    {formatTenureDuration(plantHeadEmp.tenureMonths)} · Moral {plantHeadEmp.morale}% · Gaji{' '}
                                    {formatCompactIDR(plantHeadEmp.baseSalary)}/bln
                                  </p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => onInspectEmployee(plantHeadEmp.slotId)}
                                className="inline-flex items-center justify-center gap-1 px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                Kelola Plant Head
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-amber-800">
                                  Kursi Plant Head Belum Terisi
                                </p>
                                <p className="text-[11px] text-slate-600 mt-0.5">
                                  Rekrut eksternal atau angkat pimpinan internal untuk memimpin{' '}
                                  {displayName} (+sinergi grup).
                                </p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => onOpenRecruitSlot(plant.plantHeadSlotId)}
                                  className="inline-flex items-center justify-center gap-1 px-3 py-2 min-h-[40px] rounded-lg bg-slate-900 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                                >
                                  <UserPlus className="w-3.5 h-3.5" />
                                  Rekrut Plant Head
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onOpenPromoteToSlot(plant.plantHeadSlotId)}
                                  className="inline-flex items-center justify-center gap-1 px-3 py-2 min-h-[40px] rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold whitespace-nowrap cursor-pointer"
                                >
                                  <UserCheck className="w-3.5 h-3.5" />
                                  Dari Staf
                                </button>
                              </div>
                            </>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {subSlotIds.map((slotId) => {
                            const slot = getSlotById(slotId);
                            if (!slot) return null;
                            const emp = state.employees[slotId];
                            const deptMeta = DEPARTMENT_META[slot.department];
                            const foundedPlantIds = getFoundedPlantIds(state);
                            const plantHeadcount = getPlantHeadcount(state.employees, plant.id);
                            const isSubSlotUnlocked = isSlotUnlockedAtLevel(
                              slot,
                              state.companyLevel,
                              foundedPlantIds,
                              state.employees
                            );

                            if (!emp) {
                              if (!isSubSlotUnlocked) {
                                const minReq = slot.minPlantHeadcount ?? 0;
                                return (
                                  <div
                                    key={slotId}
                                    className="rounded-lg border border-slate-200 bg-slate-100/80 p-2.5 flex items-center justify-between gap-2 opacity-80"
                                  >
                                    <div className="min-w-0">
                                      <p className="text-[11px] font-medium text-slate-500 truncate">
                                        {deptMeta.shortName} ·{' '}
                                        {getEmploymentClassLabel(slot.employmentClass)}
                                      </p>
                                      <p className="text-xs font-semibold text-slate-700 truncate">
                                        {slot.roleTitle}
                                      </p>
                                    </div>
                                    <span className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono font-semibold text-slate-600 whitespace-nowrap shrink-0 tabular-nums">
                                      <Lock className="w-3 h-3 text-slate-400" />
                                      {plantHeadcount}/{minReq} SDM
                                    </span>
                                  </div>
                                );
                              }

                              return (
                                <div
                                  key={slotId}
                                  className="rounded-lg border border-dashed border-slate-300 bg-slate-50/50 p-2.5 flex items-center justify-between gap-2"
                                >
                                  <div className="min-w-0">
                                    <p className="text-[11px] font-medium text-slate-500 truncate">
                                      {deptMeta.shortName} ·{' '}
                                      {getEmploymentClassLabel(slot.employmentClass)}
                                    </p>
                                    <p className="text-xs font-semibold text-slate-800 truncate">
                                      {slot.roleTitle}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={remainingCap <= 0}
                                    onClick={() => onOpenRecruitSlot(slotId)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-md bg-slate-900 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                                  >
                                    <UserPlus className="w-3 h-3" />
                                    Rekrut
                                  </button>
                                </div>
                              );
                            }

                            const units = getEmployeeUnitCount(emp);
                            const lvl = getEmployeeCareerLevel(emp);
                            const band = getCareerLevelBand(emp.employmentClass);
                            const expandable = isExpandableUnitClass(emp.employmentClass);

                            return (
                              <div
                                key={slotId}
                                className="rounded-lg border border-slate-200 bg-white p-2.5 flex items-center justify-between gap-2"
                              >
                                <button
                                  type="button"
                                  onClick={() => onInspectEmployee(slotId)}
                                  className="flex items-center gap-2 min-w-0 text-left cursor-pointer flex-1"
                                >
                                  <AvatarBadge
                                    name={emp.name}
                                    initials={emp.initials}
                                    avatarId={emp.avatarId}
                                    avatarUrl={emp.avatarUrl}
                                    department={emp.department}
                                    size="sm"
                                  />
                                  <div className="min-w-0">
                                    <p className="text-xs font-bold text-slate-900 truncate">
                                      {emp.name}
                                      {units > 1 ? ` (${units} org)` : ''}
                                    </p>
                                    <p className="text-[11px] text-slate-500 truncate tabular-nums">
                                      {deptMeta.shortName} · Lv.{lvl}
                                      {lvl < band.min ? `/${band.min}` : ''} · Moral {emp.morale}%
                                    </p>
                                  </div>
                                </button>

                                {expandable ? (
                                  <button
                                    type="button"
                                    disabled={remainingCap <= 0}
                                    onClick={() => onExpandUnit(slotId, 1)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-md border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-40 text-emerald-800 text-[11px] font-mono font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                                  >
                                    <Plus className="w-3 h-3" />1 Org
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => onInspectEmployee(slotId)}
                                    className="px-2.5 py-1.5 min-h-[36px] rounded-md border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                                  >
                                    Kelola
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
