import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Briefcase,
  Building2,
  ChevronDown,
  ChevronRight,
  Cpu,
  Factory,
  GitBranch,
  Lock,
  MapPin,
  Network,
  Store,
  UserCheck,
  UserPlus,
  Warehouse,
  X,
} from 'lucide-react';
import { ActiveTab, CompanyState, DeviceMode } from '../types/game';
import {
  BUSINESS_LOCATIONS,
  BUSINESS_PILLARS,
  BusinessLocationRuntime,
  BusinessLocationType,
  BusinessPillarId,
  HO_ROOT_LOCATION,
  LOCATION_TYPE_META,
  resolveLocationRuntime,
} from '../data/branchLocations';
import { getSlotById, isSlotUnlockedAtLevel } from '../data/orgTemplates';
import { getFoundedPlantIds, getPlantSpecById } from '../data/businessPlants';
import { MonthlyProjection, getEmployeeCareerLevel, getEmployeeUnitCount } from '../utils/simulation';
import {
  DEPARTMENT_META,
  formatCompactIDR,
  formatEmployeeNumber,
  formatTenureDuration,
  getCareerLevelBand,
  getEmploymentClassLabel,
} from '../utils/formatters';
import { AvatarBadge } from './AvatarBadge';

interface BusinessExpansionTreeViewProps {
  state: CompanyState;
  projection: MonthlyProjection;
  deviceMode: DeviceMode;
  onInspectEmployee: (slotId: string) => void;
  onOpenRecruitSlot: (slotId: string) => void;
  onOpenPromoteToSlot: (slotId: string) => void;
  onOpenLevelModal: () => void;
  onOpenPlantsSubView?: () => void;
  onNavigateTab: (tab: ActiveTab) => void;
}

type TreeFilter = 'all' | 'active' | 'needs_pic' | 'locked';

function getUnitIcon(type: BusinessLocationType) {
  switch (type) {
    case 'hq':
      return Building2;
    case 'store':
      return Store;
    case 'branch':
      return MapPin;
    case 'hub':
      return Cpu;
    case 'warehouse':
      return Warehouse;
    case 'office':
      return Briefcase;
    case 'plant':
      return Factory;
  }
}

export const BusinessExpansionTreeView: React.FC<BusinessExpansionTreeViewProps> = ({
  state,
  projection,
  deviceMode,
  onInspectEmployee,
  onOpenRecruitSlot,
  onOpenPromoteToSlot,
  onOpenLevelModal,
  onOpenPlantsSubView,
  onNavigateTab,
}) => {
  const [filter, setFilter] = useState<TreeFilter>('all');
  const [selectedLocId, setSelectedLocId] = useState<string>('hq_main');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);
  const [collapsedPillars, setCollapsedPillars] = useState<Record<string, boolean>>({});
  const [zoom, setZoom] = useState<number>(0.8);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, moved: false });

  const hqRuntime = useMemo(
    () => resolveLocationRuntime(HO_ROOT_LOCATION, state, projection),
    [state, projection]
  );

  const runtimes = useMemo(
    () => BUSINESS_LOCATIONS.map((loc) => resolveLocationRuntime(loc, state, projection)),
    [state, projection]
  );

  const runtimeMap = useMemo(() => {
    const map: Record<string, BusinessLocationRuntime> = {
      [hqRuntime.spec.id]: hqRuntime,
    };
    for (const rt of runtimes) {
      map[rt.spec.id] = rt;
    }
    return map;
  }, [hqRuntime, runtimes]);

  const matchesFilter = (rt: BusinessLocationRuntime): boolean => {
    if (filter === 'active') return rt.isUnlocked;
    if (filter === 'needs_pic') return rt.isUnlocked && rt.healthStatus === 'needs_pic';
    if (filter === 'locked') return !rt.isUnlocked;
    return true;
  };

  const activeCount = useMemo(() => runtimes.filter((r) => r.isUnlocked).length, [runtimes]);
  const picFilledCount = useMemo(
    () => runtimes.filter((r) => r.isUnlocked && Boolean(r.picSlotId)).length,
    [runtimes]
  );
  const needsPicCount = useMemo(
    () => runtimes.filter((r) => r.healthStatus === 'needs_pic').length,
    [runtimes]
  );
  const lockedCount = useMemo(() => runtimes.filter((r) => !r.isUnlocked).length, [runtimes]);

  const pillarGroups = useMemo(() => {
    return BUSINESS_PILLARS.map((pillar) => {
      const units = runtimes.filter((r) => r.spec.pillar === pillar.id);
      const unlockedUnits = units.filter((u) => u.isUnlocked);
      const picCount = unlockedUnits.filter((u) => Boolean(u.picSlotId)).length;
      const pillarRevenue = unlockedUnits.reduce(
        (sum, u) => sum + u.monthlyRevenueContribution,
        0
      );
      const pillarHeadcount = unlockedUnits.reduce((sum, u) => sum + u.teamHeadcount, 0);
      return {
        pillar,
        units,
        unlockedCount: unlockedUnits.length,
        picCount,
        pillarRevenue,
        pillarHeadcount,
      };
    });
  }, [runtimes]);

  const selectedRuntime = runtimeMap[selectedLocId] ?? hqRuntime ?? runtimes[0];

  const handleSelectUnit = (locId: string) => {
    if (dragStartRef.current.moved) return;
    setSelectedLocId(locId);
    if (deviceMode === 'hp') {
      setMobileDrawerOpen(true);
    }
  };

  const togglePillar = (pillarId: BusinessPillarId, e: React.MouseEvent) => {
    e.stopPropagation();
    setCollapsedPillars((prev) => ({ ...prev, [pillarId]: !prev[pillarId] }));
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX - pan.x,
      y: e.clientY - pan.y,
      moved: false,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const nextX = e.clientX - dragStartRef.current.x;
    const nextY = e.clientY - dragStartRef.current.y;
    if (Math.abs(nextX - pan.x) > 4 || Math.abs(nextY - pan.y) > 4) {
      dragStartRef.current.moved = true;
    }
    setPan({ x: nextX, y: nextY });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    window.setTimeout(() => {
      dragStartRef.current.moved = false;
    }, 30);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.08 : -0.08;
      setZoom((z) => Math.min(1.25, Math.max(0.45, Number((z + delta).toFixed(2)))));
    } else if (Math.abs(e.deltaX) > 0) {
      setPan((prev) => ({ ...prev, x: prev.x - e.deltaX }));
    }
  };

  const renderUnitNodeCard = (rt: BusinessLocationRuntime, isRootHo = false) => {
    const typeMeta = LOCATION_TYPE_META[rt.spec.type];
    const Icon = rt.isUnlocked ? getUnitIcon(rt.spec.type) : Lock;
    const isSelected = selectedLocId === rt.spec.id;
    const dimmed = !matchesFilter(rt);

    if (!rt.isUnlocked) {
      const plantSpec = rt.spec.requiresPlantId
        ? getPlantSpecById(rt.spec.requiresPlantId)
        : undefined;
      return (
        <button
          key={rt.spec.id}
          type="button"
          onClick={() => handleSelectUnit(rt.spec.id)}
          className={`text-left rounded-xl border transition-all cursor-pointer bg-white overflow-hidden ${
            isRootHo ? 'w-[280px]' : 'w-full sm:w-[238px]'
          } ${
            isSelected
              ? 'border-slate-900 ring-2 ring-slate-900/15 shadow-md'
              : 'border-dashed border-slate-300 hover:border-slate-400'
          } ${dimmed ? 'opacity-35' : 'opacity-90'}`}
        >
          <div className="px-3 py-1.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1.5 truncate">
              <Lock className="w-3 h-3 shrink-0" />
              <span className="truncate">{rt.spec.categoryLabel}</span>
            </span>
            <span className="font-mono text-[10px] font-bold text-slate-700 shrink-0 tabular-nums">
              Lv.{rt.spec.unlockLevel}
            </span>
          </div>
          <div className="p-3 space-y-1.5">
            <p className="font-display font-bold text-sm text-slate-800 truncate">{rt.spec.name}</p>
            <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
              {rt.spec.roleImpactNote}
            </p>
            <p className="text-[11px] font-semibold text-slate-600 pt-0.5 tabular-nums truncate">
              {!rt.isLevelUnlocked
                ? `Terbuka di Perusahaan Lv.${rt.spec.unlockLevel}`
                : `Dirikan ${plantSpec?.shortLabel ?? 'Plant'} di Bisnis & Plant`}
            </p>
          </div>
        </button>
      );
    }

    const picBand = rt.picEmployee ? getCareerLevelBand(rt.picEmployee.employmentClass) : null;
    const isPicActing =
      Boolean(rt.picEmployee && picBand && (rt.picCareerLevel ?? 1) < picBand.min);

    return (
      <button
        key={rt.spec.id}
        type="button"
        onClick={() => handleSelectUnit(rt.spec.id)}
        className={`text-left rounded-xl border transition-all cursor-pointer bg-white overflow-hidden ${
          isRootHo ? 'w-[292px]' : 'w-full sm:w-[238px]'
        } ${
          isSelected
            ? 'border-emerald-700 ring-2 ring-emerald-500/20 shadow-md'
            : 'border-slate-200 hover:border-slate-300 shadow-xs'
        } ${dimmed ? 'opacity-30' : 'opacity-100'}`}
      >
        {/* Colored Top Header Strip */}
        <div
          className={`px-3 py-1.5 flex items-center justify-between gap-2 text-[11px] font-semibold ${typeMeta.headerBg} ${typeMeta.headerText}`}
        >
          <span className="inline-flex items-center gap-1.5 truncate">
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{rt.spec.categoryLabel}</span>
          </span>
          <span className="font-mono text-[10px] opacity-90 shrink-0 tabular-nums">
            {isRootHo ? `HO · Lv.${state.companyLevel}` : `Buka Lv.${rt.spec.unlockLevel}`}
          </span>
        </div>

        <div className="p-3 space-y-2.5">
          <div>
            <p className="font-display font-bold text-sm text-slate-900 truncate">
              {rt.spec.name}
            </p>
            <p className="text-[11px] text-slate-500 truncate mt-0.5">
              <span
                className={`font-semibold ${
                  rt.healthStatus === 'thriving'
                    ? 'text-emerald-700'
                    : rt.healthStatus === 'needs_pic'
                    ? 'text-amber-700'
                    : 'text-sky-700'
                }`}
              >
                {rt.statusLabel}
              </span>
              <span aria-hidden="true"> · </span>
              <span>{rt.spec.district}</span>
            </p>
          </div>

          {/* PIC Row */}
          {rt.isCeoPic ? (
            <div className="flex items-center gap-2 rounded-lg bg-emerald-50/70 border border-emerald-200/80 px-2 py-1.5">
              <AvatarBadge
                name={state.ceoName}
                initials="CEO"
                avatarId={state.ceoAvatarId}
                avatarUrl={state.ceoAvatar}
                department="executive"
                size="sm"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 truncate">{state.ceoName}</p>
                <p className="text-[10px] text-emerald-800 truncate">
                  {state.employees['gm_main']
                    ? 'Plant Head / GM HO'
                    : 'CEO & Ketua BOD · Pimpinan HO'}
                </p>
              </div>
            </div>
          ) : rt.picEmployee ? (
            <div className="flex items-center gap-2 rounded-lg bg-slate-50 border border-slate-200/80 px-2 py-1.5">
              <AvatarBadge
                name={rt.picEmployee.name}
                initials={rt.picEmployee.initials}
                avatarId={rt.picEmployee.avatarId}
                avatarUrl={rt.picEmployee.avatarUrl}
                department={rt.picEmployee.department}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-900 truncate">
                  {rt.picEmployee.name}
                </p>
                <p className="text-[10px] text-slate-500 truncate tabular-nums">
                  PIC · Lv.{rt.picCareerLevel}
                  {isPicActing && picBand ? `/${picBand.min}` : ''} · {rt.picEmployee.roleTitle}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-amber-300 bg-amber-50/70 px-2.5 py-2 text-[11px] font-semibold text-amber-800 truncate">
              Kosong · Min. Dept. Head
            </div>
          )}

          {/* Bottom Metrics Row */}
          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 text-[11px] tabular-nums">
            <span className="font-mono font-bold text-emerald-700">
              +{formatCompactIDR(rt.monthlyRevenueContribution)}/bln
            </span>
            <span className="text-slate-500 font-medium">
              {rt.teamHeadcount} org · KPI {rt.deptKpiScore > 0 ? rt.deptKpiScore : '—'}
            </span>
          </div>
        </div>
      </button>
    );
  };

  const renderDetailPanel = (rt: BusinessLocationRuntime) => {
    const typeMeta = LOCATION_TYPE_META[rt.spec.type];
    const deptMeta = DEPARTMENT_META[rt.spec.department];
    const picBand = rt.picEmployee ? getCareerLevelBand(rt.picEmployee.employmentClass) : null;
    const isPicActing =
      Boolean(rt.picEmployee && picBand && (rt.picCareerLevel ?? 1) < picBand.min);

    const foundedPlantIds = getFoundedPlantIds(state);
    const plantSpec = rt.spec.requiresPlantId
      ? getPlantSpecById(rt.spec.requiresPlantId)
      : undefined;
    const requiredDeptHeadSlot = getSlotById(rt.spec.picDeptHeadSlotId);

    const vacantUnlockedSlots = rt.spec.linkedSlotIds
      .map((id) => getSlotById(id))
      .filter(
        (s): s is NonNullable<typeof s> =>
          Boolean(
            s &&
              isSlotUnlockedAtLevel(s, state.companyLevel, foundedPlantIds, state.employees) &&
              !state.employees[s.slotId]
          )
      );

    return (
      <div className="p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 flex flex-wrap items-center gap-1.5">
              <span>{typeMeta.label}</span>
              <span aria-hidden="true">·</span>
              <span>{rt.spec.district}</span>
            </p>
            <h3 className="font-display font-bold text-base sm:text-lg text-slate-900 mt-0.5 leading-snug">
              {rt.spec.name}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5 tabular-nums">
              <span
                className={`font-semibold ${
                  rt.healthStatus === 'thriving'
                    ? 'text-emerald-700'
                    : rt.healthStatus === 'needs_pic'
                    ? 'text-amber-700'
                    : rt.healthStatus === 'locked'
                    ? 'text-slate-500'
                    : 'text-sky-700'
                }`}
              >
                {rt.statusLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span>Divisi {deptMeta.shortName}</span>
              <span aria-hidden="true">·</span>
              <span>Buka Lv.{rt.spec.unlockLevel}</span>
            </p>
          </div>
          {deviceMode === 'hp' && (
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              aria-label="Tutup detail unit bisnis"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">{rt.spec.description}</p>

        {rt.advisoryNote && (
          <div className="rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-900 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{rt.advisoryNote}</span>
          </div>
        )}

        {rt.isUnlocked ? (
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2">
              <span className="text-[11px] text-slate-500 block">Kontribusi Omzet</span>
              <span className="font-mono font-bold text-sm tabular-nums text-emerald-700">
                +{formatCompactIDR(rt.monthlyRevenueContribution)}
              </span>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2">
              <span className="text-[11px] text-slate-500 block">Beban Gaji Unit</span>
              <span className="font-mono font-bold text-sm tabular-nums text-slate-900">
                -{formatCompactIDR(rt.monthlyPayroll)}
              </span>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2">
              <span className="text-[11px] text-slate-500 block">Tim di Unit Ini</span>
              <span className="font-mono font-bold text-sm tabular-nums text-slate-900">
                {rt.teamHeadcount} org ({rt.filledSlotCount}/{rt.unlockedSlotCount} kursi)
              </span>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2">
              <span className="text-[11px] text-slate-500 block">Skor KPI Unit</span>
              <span
                className={`font-mono font-bold text-sm tabular-nums ${
                  rt.deptKpiScore >= 80
                    ? 'text-emerald-700'
                    : rt.deptKpiScore >= 60
                    ? 'text-slate-900'
                    : 'text-amber-700'
                }`}
              >
                {rt.deptKpiScore > 0 ? `${rt.deptKpiScore} / 100` : 'Belum aktif'}
              </span>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
              <Lock className="w-4 h-4 text-slate-500 shrink-0" />
              <span>
                {!rt.isLevelUnlocked
                  ? `Terbuka pada Skala Perusahaan Level ${rt.spec.unlockLevel}`
                  : `Menunggu Pendirian ${plantSpec?.shortLabel ?? 'Plant'}`}
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{rt.spec.roleImpactNote}</p>
            {!rt.isLevelUnlocked ? (
              <button
                type="button"
                onClick={() => {
                  setMobileDrawerOpen(false);
                  onOpenLevelModal();
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                Cek Target Naik Level Perusahaan
              </button>
            ) : onOpenPlantsSubView ? (
              <button
                type="button"
                onClick={() => {
                  setMobileDrawerOpen(false);
                  onOpenPlantsSubView();
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Factory className="w-3.5 h-3.5" />
                Bangun {plantSpec?.shortLabel ?? 'Plant'} di Bisnis &amp; Plant
              </button>
            ) : null}
          </div>
        )}

        {/* PIC (Min. Dept. Head) */}
        {rt.isUnlocked && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-semibold text-slate-800">
                {rt.spec.id === 'hq_main'
                  ? 'Pimpinan Kantor Pusat (HO)'
                  : 'Penanggung Jawab (Min. Dept. Head)'}
              </h4>
              {rt.picCareerLevel && (
                <span className="font-mono text-[11px] font-semibold text-slate-600 tabular-nums">
                  Lv.{rt.picCareerLevel}
                  {isPicActing && picBand ? ` (Acuan ${picBand.min})` : ''}
                </span>
              )}
            </div>

            {rt.isCeoPic ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <AvatarBadge
                    name={state.ceoName}
                    initials="CEO"
                    avatarId={state.ceoAvatarId}
                    avatarUrl={state.ceoAvatar}
                    department="executive"
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="font-display font-bold text-sm text-slate-900 truncate">
                      {state.ceoName}
                    </p>
                    <p className="text-[11px] text-slate-600 truncate">
                      CEO &amp; Ketua BOD · Pimpinan HO
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    onInspectEmployee('ceo');
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-white hover:bg-emerald-50 text-[11px] font-semibold text-emerald-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Profil CEO
                </button>
              </div>
            ) : rt.picEmployee ? (
              <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <AvatarBadge
                    name={rt.picEmployee.name}
                    initials={rt.picEmployee.initials}
                    avatarId={rt.picEmployee.avatarId}
                    avatarUrl={rt.picEmployee.avatarUrl}
                    department={rt.picEmployee.department}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="font-display font-bold text-sm text-slate-900 truncate">
                      {rt.picEmployee.name}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate tabular-nums">
                      {formatEmployeeNumber(rt.picEmployee.employeeNumber)} ·{' '}
                      {rt.picEmployee.roleTitle} · {formatTenureDuration(rt.picEmployee.tenureMonths)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-600 pt-1 border-t border-slate-100 tabular-nums">
                  <span>
                    {getEmploymentClassLabel(rt.picEmployee.employmentClass)} · Moral{' '}
                    <strong className="text-slate-900">{rt.picEmployee.morale}%</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileDrawerOpen(false);
                      onInspectEmployee(rt.picEmployee!.slotId);
                    }}
                    className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                  >
                    Kelola PIC &amp; Gaji
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50/50 p-3 space-y-2.5">
                <p className="text-xs text-slate-700 leading-relaxed">
                  Lini bisnis ini wajib dipimpin minimal{' '}
                  <strong className="text-slate-900">Dept. Head</strong> sebagai PIC.{' '}
                  {rt.recommendedSlotTitle ?? requiredDeptHeadSlot?.roleTitle ? (
                    <span>
                      Posisi PIC:{' '}
                      <strong className="text-slate-900">
                        {rt.recommendedSlotTitle ?? requiredDeptHeadSlot?.roleTitle}
                      </strong>
                      .
                    </span>
                  ) : null}
                </p>
                {rt.recommendedSlotId && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileDrawerOpen(false);
                        onOpenRecruitSlot(rt.recommendedSlotId!);
                      }}
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg bg-slate-900 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      Rekrut Dept. Head
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileDrawerOpen(false);
                        onOpenPromoteToSlot(rt.recommendedSlotId!);
                      }}
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      Promosi Staf
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Active Team Roster */}
        {rt.isUnlocked && (
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-slate-800 flex items-center justify-between">
              <span>Personel di Lini Ini</span>
              <span className="font-mono text-[11px] font-normal text-slate-500 tabular-nums">
                {rt.teamEmployees.length} posisi terisi
              </span>
            </h4>

            {rt.teamEmployees.length === 0 && rt.spec.id !== 'hq_main' ? (
              <p className="text-xs text-slate-500">
                Belum ada personel yang ditempatkan di lini bisnis ini.
              </p>
            ) : (
              <div className="space-y-1.5">
                {rt.teamEmployees.map((emp) => {
                  const lvl = getEmployeeCareerLevel(emp);
                  const band = getCareerLevelBand(emp.employmentClass);
                  const units = getEmployeeUnitCount(emp);
                  return (
                    <button
                      key={emp.id}
                      type="button"
                      onClick={() => {
                        setMobileDrawerOpen(false);
                        onInspectEmployee(emp.slotId);
                      }}
                      className="w-full rounded-lg border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/30 px-2.5 py-2 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <AvatarBadge
                          name={emp.name}
                          initials={emp.initials}
                          avatarId={emp.avatarId}
                          avatarUrl={emp.avatarUrl}
                          department={emp.department}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">
                            {emp.name}
                            {units > 1 ? ` (${units} org)` : ''}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">{emp.roleTitle}</p>
                        </div>
                      </div>
                      <span className="font-mono text-[11px] font-semibold text-slate-700 shrink-0 tabular-nums">
                        Lv.{lvl}
                        {lvl < band.min ? `/${band.min}` : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {vacantUnlockedSlots.length > 0 && (
              <div className="pt-1 space-y-1.5">
                <p className="text-[11px] font-medium text-slate-500">
                  Kursi terbuka di lini ini ({vacantUnlockedSlots.length}):
                </p>
                {vacantUnlockedSlots.slice(0, 4).map((slot) => (
                  <div
                    key={slot.slotId}
                    className="rounded-lg border border-dashed border-slate-200 bg-slate-50/60 px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="text-slate-700 truncate">{slot.roleTitle}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileDrawerOpen(false);
                        onOpenRecruitSlot(slot.slotId);
                      }}
                      className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      + Rekrut
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Quick cross-links */}
        <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setMobileDrawerOpen(false);
              onNavigateTab('orgchart');
            }}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
          >
            <Network className="w-3.5 h-3.5 text-emerald-700" />
            Struktur Tim
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileDrawerOpen(false);
              onNavigateTab('finance');
            }}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
          >
            <BarChart3 className="w-3.5 h-3.5 text-indigo-700" />
            Laporan Keuangan
          </button>
        </div>
      </div>
    );
  };

  return (
    <div
      className={`flex-1 flex flex-col min-h-0 overflow-hidden bg-[#F3F5F4] ${
        deviceMode === 'hp' ? 'pb-16' : ''
      }`}
    >
      {/* Top Toolbar */}
      <div className="bg-white border-b border-slate-200 px-3.5 sm:px-6 py-2.5 flex flex-col xl:flex-row xl:items-center justify-between gap-2.5 shrink-0">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
              <GitBranch className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display font-bold text-sm sm:text-base text-slate-900 leading-tight">
                Struktur Ekspansi &amp; Lini Bisnis
              </h2>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {BUSINESS_LOCATIONS.length} Lini &amp; Bisnis (PIC Min. Dept. Head) · {activeCount}/
                {BUSINESS_LOCATIONS.length} aktif · {picFilledCount} terisi PIC
                {needsPicCount > 0 ? ` · ${needsPicCount} butuh PIC` : ''} · Skala{' '}
                <strong className="text-emerald-700">{selectedRuntime.districtScaleLabel}</strong>
              </p>
            </div>
          </div>

          {/* Filter buttons */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full">
            {(
              [
                { id: 'all', label: `Semua (${BUSINESS_LOCATIONS.length})` },
                { id: 'active', label: `Aktif (${activeCount})` },
                { id: 'needs_pic', label: `Butuh PIC (${needsPicCount})` },
                { id: 'locked', label: `Terkunci (${lockedCount})` },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  filter === item.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content Split */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden relative">
        {deviceMode === 'pc' ? (
          /* PC Interactive Business Expansion Org Chart */
          <div
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onWheel={handleWheel}
            className={`flex-1 overflow-hidden relative bg-[#F3F5F4] select-none ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
            style={{
              backgroundImage: 'radial-gradient(#cfd8d4 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          >
            <div
              className="w-full h-full flex items-start justify-center pt-6"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: 'top center',
              }}
            >
              <div className="flex flex-col items-center px-8 pb-16">
                {/* TIER 1: HO COMMAND ROOT */}
                <div className="flex items-center justify-center">
                  {renderUnitNodeCard(hqRuntime, true)}
                </div>

                {/* Vertical Connector from HO to 5 Business Line Pillars */}
                <div className="w-px h-7 bg-slate-300" />

                {/* TIER 2: 5 PILLARS TOTALING 30 DEPT-HEAD BUSINESS LINES */}
                <div className="flex items-start justify-center gap-5">
                  {pillarGroups.map(
                    (
                      { pillar, units, unlockedCount, picCount, pillarRevenue, pillarHeadcount },
                      idx
                    ) => {
                      const isCollapsed = Boolean(collapsedPillars[pillar.id]);
                      const isFirst = idx === 0;
                      const isLast = idx === pillarGroups.length - 1;

                      return (
                        <div key={pillar.id} className="flex flex-col items-center relative">
                          {/* Horizontal Bridge Connector across Pillars */}
                          <div className="w-full h-5 relative flex items-center justify-center">
                            {!isFirst && (
                              <div className="absolute left-0 right-1/2 top-0 h-px bg-slate-300" />
                            )}
                            {!isLast && (
                              <div className="absolute left-1/2 right-0 top-0 h-px bg-slate-300" />
                            )}
                            <div className="w-px h-5 bg-slate-300" />
                          </div>

                          {/* Pillar Header Card */}
                          <button
                            type="button"
                            onClick={(e) => togglePillar(pillar.id, e)}
                            className={`w-[238px] rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${pillar.headerBg} ${pillar.headerBorder}`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className={`font-display font-bold text-xs ${pillar.accentText}`}>
                                {pillar.title}
                              </span>
                              {isCollapsed ? (
                                <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                              )}
                            </div>
                            <p className="text-[11px] text-slate-600 mt-0.5 truncate">
                              {pillar.subtitle}
                            </p>
                            <div className="mt-2 pt-1.5 border-t border-slate-200/70 flex items-center justify-between text-[11px] tabular-nums">
                              <span className="font-semibold text-slate-800">
                                {unlockedCount}/{units.length} buka · {picCount} PIC · {pillarHeadcount} org
                              </span>
                              <span className="font-mono font-bold text-emerald-700">
                                +{formatCompactIDR(pillarRevenue)}
                              </span>
                            </div>
                          </button>

                          {/* Pillar Child Business Units */}
                          {!isCollapsed && (
                            <div className="flex flex-col items-center">
                              {units.map((unitRt) => (
                                <div key={unitRt.spec.id} className="flex flex-col items-center">
                                  <div className="w-px h-4 bg-slate-300" />
                                  {renderUnitNodeCard(unitRt)}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    }
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* HP Clean Mobile Vertical Hierarchy */
          <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
            {/* HO Root */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-600">Kantor Induk (HO)</p>
              {renderUnitNodeCard(hqRuntime, true)}
            </div>

            {/* 5 Business Pillars (30 Dept-Head Lines) */}
            {pillarGroups.map(({ pillar, units, unlockedCount, picCount, pillarRevenue }) => {
              const isCollapsed = Boolean(collapsedPillars[pillar.id]);
              return (
                <div key={pillar.id} className="space-y-2">
                  <button
                    type="button"
                    onClick={(e) => togglePillar(pillar.id, e)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-left flex items-center justify-between gap-2 cursor-pointer ${pillar.headerBg} ${pillar.headerBorder}`}
                  >
                    <div className="min-w-0">
                      <p className={`font-display font-bold text-xs ${pillar.accentText}`}>
                        {pillar.title}
                      </p>
                      <p className="text-[11px] text-slate-600 tabular-nums">
                        {unlockedCount}/{units.length} aktif · {picCount} PIC · +
                        {formatCompactIDR(pillarRevenue)}/bln
                      </p>
                    </div>
                    {isCollapsed ? (
                      <ChevronRight className="w-4 h-4 text-slate-600 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-600 shrink-0" />
                    )}
                  </button>

                  {!isCollapsed && (
                    <div className="ml-2 pl-3 border-l-2 border-slate-300 space-y-2.5">
                      {units.map((rt) => renderUnitNodeCard(rt))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Detail View: Side Panel on PC, Full Centered Popup Modal on HP */}
        {deviceMode === 'pc' ? (
          <aside className="w-80 lg:w-96 shrink-0 bg-white border-l border-slate-200 overflow-y-auto">
            {renderDetailPanel(selectedRuntime)}
          </aside>
        ) : (
          mobileDrawerOpen && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Detail ${selectedRuntime.spec.name}`}
              onClick={() => setMobileDrawerOpen(false)}
              className="fixed inset-0 z-[70] bg-slate-900/55 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-4"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[400px] max-h-[88vh] bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-y-auto"
              >
                {renderDetailPanel(selectedRuntime)}
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
};
