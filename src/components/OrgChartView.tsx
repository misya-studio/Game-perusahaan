import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  UserPlus,
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  Crown,
  ShieldCheck,
  Briefcase,
  Plus,
} from 'lucide-react';
import { CompanyState, DepartmentId, DeviceMode, OrgSlot } from '../types/game';
import {
  MAX_COMPANY_LEVEL,
  ORG_SLOTS,
  getCompanyLevelSpec,
  getEffectiveMaxEmployees,
  getSlotById,
  getVisibleBoardSlots,
  getVisibleDirectChildren,
  getVisibleExecSupportChildren,
  getVisibleParentSlotId,
  isExpandableUnitClass,
  isSlotUnlockedAtLevel,
} from '../data/orgTemplates';
import {
  getFoundedPlantIds,
  getPlantExpansionLevel,
  getPlantOutputMultiplierForSlot,
  getPlantSpecById,
} from '../data/businessPlants';
import { EMPLOYEE_NAME_POOL, NamePoolEntry, normalizePersonName } from '../data/namePool';
import { FEMALE_AVATARS, MALE_AVATARS } from '../data/avatarCatalog';
import { AvatarBadge } from './AvatarBadge';
import {
  DEPARTMENT_META,
  EDUCATION_LABELS,
  EMPLOYMENT_CLASS_STYLE,
  formatCompactIDR,
  formatEmployeeNumber,
  formatTenureDuration,
  getCareerLevelBand,
  getEmploymentClassLabel,
  getMoraleDescriptor,
} from '../utils/formatters';
import {
  MonthlyProjection,
  getCeoEffectiveDeptSkills,
  getCeoEffectiveSkills,
  getCorporateUpgradeEffects,
  getEmployeeCareerLevel,
  getEmployeeEffectiveness,
  getEmployeeUnitCount,
} from '../utils/simulation';
import { resolveUnitMemberView } from '../utils/unitMembers';

interface OrgChartViewProps {
  state: CompanyState;
  projection: MonthlyProjection;
  selectedSlotId: string | null;
  selectedMemberIdx?: number;
  deviceMode: DeviceMode;
  onSelectSlot: (slotId: string, memberIdx?: number) => void;
  onOpenRecruitSlot: (slotId: string) => void;
  onOpenPromoteToSlot?: (slotId: string) => void;
  onOpenLevelModal: () => void;
  onExpandUnit?: (slotId: string, addCount: number) => void;
}

const DEFAULT_VISIBLE_UNIT_CARDS = 6;

function getNameInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const DIV_HEAD_AREA_LABELS: Record<string, string> = {
  exec_affairs: 'Pendukung Direksi',
  div_biztech: 'Bisnis & Teknologi',
  div_corp: 'Keu, Ops & SDM',
  div_ops_hse: 'Ops, K3 & Enviro',
};

const DEPT_HEAD_AREA_LABELS: Record<string, string> = {
  exec_secretary: 'Sekretaris Direksi',
  exec_legal: 'Legal & Compliance',
  head_tech: 'Teknologi',
  head_marketing: 'Pemasaran',
  head_finance: 'Keuangan & Ops',
  head_hr: 'SDM / HR',
  head_operations: 'Operasional',
  head_safety: 'Safety / K3',
  head_enviro: 'Enviro / ESG',
  head_supply: 'Logistik',
};

function getOrgSlotHeaderLabel(
  slot: OrgSlot,
  effectiveClass: OrgSlot['employmentClass'],
  plantLabel?: string
): string {
  const cleanPlant = plantLabel ? plantLabel.replace(/^Plant\s+/i, '').trim() : '';

  if (effectiveClass === 'general_manager') {
    if (slot.requiresPlantId && cleanPlant) {
      return `Plant Head · ${cleanPlant}`;
    }
    if (slot.slotId === 'gm_main') {
      return 'Plant Head · Pusat (HO)';
    }
    if (slot.roleTitle.includes('·')) {
      return `Plant Head · ${slot.roleTitle.split('·').slice(1).join('·').trim()}`;
    }
    return 'Plant Head / GM';
  }

  if (effectiveClass === 'division_head') {
    const mapped = DIV_HEAD_AREA_LABELS[slot.slotId];
    if (mapped) return `Div. Head · ${mapped}`;
    if (slot.roleTitle.includes('·')) {
      return `Div. Head · ${slot.roleTitle.split('·').slice(1).join('·').trim()}`;
    }
    return `Div. Head · ${DEPARTMENT_META[slot.department].shortName}`;
  }

  if (effectiveClass === 'dept_head') {
    const mapped = DEPT_HEAD_AREA_LABELS[slot.slotId];
    if (mapped) return `Dept. Head · ${mapped}`;
    if (slot.requiresPlantId && cleanPlant) {
      if (slot.slotId.startsWith('head_ops_')) {
        return `Dept. Head · Ops ${cleanPlant}`;
      }
      if (slot.slotId.startsWith('head_hse_')) {
        return `Dept. Head · HSE ${cleanPlant}`;
      }
    }
    return `Dept. Head · ${DEPARTMENT_META[slot.department].shortName}`;
  }

  return getEmploymentClassLabel(effectiveClass);
}

type OrgChartViewFilter = 'all' | 'per_plant' | 'leadership' | 'vacant';

const ORG_VIEW_FILTERS: { id: OrgChartViewFilter; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'per_plant', label: 'Per Plant' },
  { id: 'leadership', label: 'Pimpinan & BOD' },
  { id: 'vacant', label: 'Kursi Kosong' },
];

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 1.4;

function getDefaultZoomForMode(mode: DeviceMode, filter: OrgChartViewFilter): number {
  if (mode === 'hp') return filter === 'all' ? 0.55 : 0.66;
  return filter === 'all' ? 0.84 : 0.92;
}

const orgChartViewCache: {
  companyName: string | null;
  deviceMode: DeviceMode | null;
  chartFilter: OrgChartViewFilter;
  selectedPlantScope: string;
  zoom: number;
  pan: { x: number; y: number };
  collapsedBranches: Record<string, boolean>;
  expandedUnits: Record<string, boolean>;
} = {
  companyName: null,
  deviceMode: null,
  chartFilter: 'all',
  selectedPlantScope: 'all_plants',
  zoom: 1,
  pan: { x: 0, y: 0 },
  collapsedBranches: {},
  expandedUnits: {},
};

export const OrgChartView: React.FC<OrgChartViewProps> = ({
  state,
  projection,
  selectedSlotId,
  selectedMemberIdx = 0,
  deviceMode,
  onSelectSlot,
  onOpenRecruitSlot,
  onOpenPromoteToSlot,
  onOpenLevelModal,
  onExpandUnit,
}) => {
  const canRestoreCache =
    orgChartViewCache.companyName === state.companyName &&
    orgChartViewCache.deviceMode === deviceMode;

  const [chartFilter, setChartFilter] = useState<OrgChartViewFilter>(() =>
    canRestoreCache ? orgChartViewCache.chartFilter : 'all'
  );
  const [selectedPlantScope, setSelectedPlantScope] = useState<string>(() =>
    canRestoreCache ? orgChartViewCache.selectedPlantScope : 'all_plants'
  );
  const [zoom, setZoom] = useState(() =>
    canRestoreCache ? orgChartViewCache.zoom : getDefaultZoomForMode(deviceMode, 'all')
  );
  const [pan, setPan] = useState(() =>
    canRestoreCache ? orgChartViewCache.pan : { x: 0, y: deviceMode === 'hp' ? 10 : 0 }
  );
  const [isDragging, setIsDragging] = useState(false);
  const [isPinching, setIsPinching] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, startX: 0, startY: 0, moved: false });
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);
  const suppressClickRef = useRef(false);
  const [collapsedBranches, setCollapsedBranches] = useState<Record<string, boolean>>(() =>
    canRestoreCache ? orgChartViewCache.collapsedBranches : {}
  );
  const [expandedUnits, setExpandedUnits] = useState<Record<string, boolean>>(() =>
    canRestoreCache ? orgChartViewCache.expandedUnits : {}
  );

  useEffect(() => {
    const modeChanged =
      orgChartViewCache.deviceMode !== null && orgChartViewCache.deviceMode !== deviceMode;
    const companyChanged =
      orgChartViewCache.companyName !== null &&
      orgChartViewCache.companyName !== state.companyName;

    if (modeChanged || companyChanged) {
      const nextFilter: OrgChartViewFilter = companyChanged ? 'all' : chartFilter;
      const nextZoom = getDefaultZoomForMode(deviceMode, nextFilter);
      const nextPan = { x: 0, y: deviceMode === 'hp' ? 10 : 0 };
      setZoom(nextZoom);
      setPan(nextPan);
      if (companyChanged) {
        setChartFilter('all');
        setSelectedPlantScope('all_plants');
        setCollapsedBranches({});
        setExpandedUnits({});
      }
      orgChartViewCache.zoom = nextZoom;
      orgChartViewCache.pan = nextPan;
    }

    orgChartViewCache.companyName = state.companyName;
    orgChartViewCache.deviceMode = deviceMode;
  }, [deviceMode, state.companyName]);

  useEffect(() => {
    orgChartViewCache.chartFilter = chartFilter;
    orgChartViewCache.selectedPlantScope = selectedPlantScope;
    orgChartViewCache.zoom = zoom;
    orgChartViewCache.pan = pan;
    orgChartViewCache.collapsedBranches = collapsedBranches;
    orgChartViewCache.expandedUnits = expandedUnits;
  }, [chartFilter, selectedPlantScope, zoom, pan, collapsedBranches, expandedUnits]);

  const levelSpec = getCompanyLevelSpec(state.companyLevel);
  const effectiveMaxEmployees = getEffectiveMaxEmployees(state);
  const foundedPlantIds = useMemo(() => getFoundedPlantIds(state), [state.foundedPlants]);
  const foundedPlantInfoMap = useMemo(() => {
    const map: Record<string, { label: string; expansionLevel: number }> = {};
    for (const fp of state.foundedPlants ?? []) {
      const spec = getPlantSpecById(fp.plantId);
      map[fp.plantId] = {
        label: fp.customName?.trim() || spec?.shortLabel || fp.plantId,
        expansionLevel: getPlantExpansionLevel(fp),
      };
    }
    return map;
  }, [state.foundedPlants]);
  const isAtCapacity = projection.headcount >= effectiveMaxEmployees;
  const corpEffects = useMemo(() => getCorporateUpgradeEffects(state), [state]);
  const ceoEffectiveSkills = useMemo(() => getCeoEffectiveSkills(state), [state]);
  const ceoEffectiveDeptSkills = useMemo(() => getCeoEffectiveDeptSkills(state), [state]);

  const expandableMemberEntries = useMemo(() => {
    const usedNames = new Set<string>();
    const ceoKey = normalizePersonName(state.ceoName);
    if (ceoKey) usedNames.add(ceoKey);

    for (const emp of Object.values(state.employees)) {
      const key = normalizePersonName(emp.name);
      if (key) usedNames.add(key);
    }
    for (const list of Object.values(state.candidatesBySlot ?? {})) {
      for (const cand of list ?? []) {
        const key = normalizePersonName(cand.name);
        if (key) usedNames.add(key);
      }
    }

    const result: Record<string, NamePoolEntry[]> = {};
    const poolLen = EMPLOYEE_NAME_POOL.length;
    const expandableEmps = Object.values(state.employees)
      .filter((emp) => isExpandableUnitClass(emp.employmentClass) && getEmployeeUnitCount(emp) > 1)
      .sort((a, b) => a.slotId.localeCompare(b.slotId));

    for (const emp of expandableEmps) {
      const extraCount = getEmployeeUnitCount(emp) - 1;
      const baseSeed = hashString(emp.slotId);
      const list: NamePoolEntry[] = [];

      for (let i = 0; i < extraCount; i++) {
        let picked: NamePoolEntry | null = null;
        if (poolLen > 0) {
          const startIdx = (baseSeed + (i + 1) * 37) % poolLen;
          for (let offset = 0; offset < poolLen; offset++) {
            const candidate = EMPLOYEE_NAME_POOL[(startIdx + offset) % poolLen];
            const key = normalizePersonName(candidate.name);
            if (!usedNames.has(key)) {
              usedNames.add(key);
              picked = candidate;
              break;
            }
          }
        }
        if (!picked) {
          let suffix = i + 2;
          while (true) {
            const fallbackName = `${emp.name} (${suffix})`;
            const key = normalizePersonName(fallbackName);
            if (!usedNames.has(key)) {
              usedNames.add(key);
              picked = { name: fallbackName, gender: 'male' };
              break;
            }
            suffix += 1;
          }
        }
        list.push(picked);
      }
      result[emp.slotId] = list;
    }

    return result;
  }, [state.ceoName, state.employees, state.candidatesBySlot]);

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    suppressClickRef.current = false;
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX - pan.x,
      y: e.clientY - pan.y,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const dist = Math.hypot(
      e.clientX - dragStartRef.current.startX,
      e.clientY - dragStartRef.current.startY
    );
    if (dist > 6) {
      dragStartRef.current.moved = true;
      suppressClickRef.current = true;
    }
    setPan({
      x: e.clientX - dragStartRef.current.x,
      y: e.clientY - dragStartRef.current.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    if (suppressClickRef.current) {
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 150);
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    suppressClickRef.current = false;
    if (e.touches.length === 2) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
      pinchStartRef.current = { dist, zoom };
      setIsPinching(true);
      setIsDragging(false);
      suppressClickRef.current = true;
      return;
    }

    if (e.touches.length === 1) {
      const t = e.touches[0];
      pinchStartRef.current = null;
      setIsPinching(false);
      setIsDragging(true);
      dragStartRef.current = {
        x: t.clientX - pan.x,
        y: t.clientY - pan.y,
        startX: t.clientX,
        startY: t.clientY,
        moved: false,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartRef.current) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
      if (pinchStartRef.current.dist > 0) {
        const nextZoom = Math.min(
          MAX_ZOOM,
          Math.max(
            MIN_ZOOM,
            Number((pinchStartRef.current.zoom * (dist / pinchStartRef.current.dist)).toFixed(2))
          )
        );
        setZoom(nextZoom);
      }
      return;
    }

    if (e.touches.length === 1 && isDragging) {
      const t = e.touches[0];
      const dist = Math.hypot(
        t.clientX - dragStartRef.current.startX,
        t.clientY - dragStartRef.current.startY
      );
      if (dist > 6) {
        dragStartRef.current.moved = true;
        suppressClickRef.current = true;
      }
      setPan({
        x: t.clientX - dragStartRef.current.x,
        y: t.clientY - dragStartRef.current.y,
      });
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length < 2) {
      pinchStartRef.current = null;
      setIsPinching(false);
    }
    if (e.touches.length === 1) {
      const t = e.touches[0];
      dragStartRef.current = {
        x: t.clientX - pan.x,
        y: t.clientY - pan.y,
        startX: t.clientX,
        startY: t.clientY,
        moved: true,
      };
      setIsDragging(true);
      return;
    }
    setIsDragging(false);
    if (suppressClickRef.current) {
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 150);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.08 : -0.08;
      setZoom((z) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number((z + delta).toFixed(2)))));
    } else if (Math.abs(e.deltaX) > 0) {
      setPan((prev) => ({
        x: prev.x - e.deltaX,
        y: prev.y,
      }));
    }
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      e.stopPropagation();
      e.preventDefault();
      suppressClickRef.current = false;
    }
  };

  const toggleCollapse = (slotId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCollapsedBranches((prev) => ({ ...prev, [slotId]: !prev[slotId] }));
  };

  const effectivePlantScope =
    selectedPlantScope === 'all_plants' ||
    selectedPlantScope === 'ho' ||
    foundedPlantIds.includes(selectedPlantScope)
      ? selectedPlantScope
      : 'all_plants';

  const vacantUnlockedMeta = useMemo(() => {
    const vacantSlots = ORG_SLOTS.filter(
      (s) =>
        !state.employees[s.slotId] &&
        isSlotUnlockedAtLevel(s, state.companyLevel, foundedPlantIds, state.employees)
    );
    const ancestorIds = new Set<string>();
    for (const vSlot of vacantSlots) {
      ancestorIds.add(vSlot.slotId);
      let cursor: OrgSlot | undefined = vSlot;
      let guard = 0;
      while (cursor && guard < 12) {
        guard += 1;
        const visParentId = getVisibleParentSlotId(
          cursor,
          state.companyLevel,
          state.employees,
          isAtCapacity,
          foundedPlantIds
        );
        if (!visParentId || visParentId === 'ceo') break;
        ancestorIds.add(visParentId);
        cursor = getSlotById(visParentId);
      }
    }
    return {
      count: vacantSlots.length,
      branchSlotIds: ancestorIds,
    };
  }, [state.companyLevel, state.employees, isAtCapacity, foundedPlantIds]);

  const showGovernanceAndSupport =
    chartFilter === 'all' || chartFilter === 'leadership' || chartFilter === 'vacant';
  const rawBoardSlots = showGovernanceAndSupport
    ? getVisibleBoardSlots(state.companyLevel, state.employees, isAtCapacity, foundedPlantIds)
    : [];
  const boardSlots =
    chartFilter === 'vacant'
      ? rawBoardSlots.filter((s) => vacantUnlockedMeta.branchSlotIds.has(s.slotId))
      : rawBoardSlots;
  const rawExecSupportRoots = showGovernanceAndSupport
    ? getVisibleExecSupportChildren(
        'ceo',
        state.companyLevel,
        state.employees,
        isAtCapacity,
        foundedPlantIds
      )
    : [];
  const execSupportRoots =
    chartFilter === 'vacant'
      ? rawExecSupportRoots.filter((s) => vacantUnlockedMeta.branchSlotIds.has(s.slotId))
      : rawExecSupportRoots;

  const matchesPlantScope = (slot: OrgSlot): boolean => {
    if (effectivePlantScope === 'all_plants') return true;
    if (effectivePlantScope === 'ho') return !slot.requiresPlantId;
    return slot.requiresPlantId === effectivePlantScope;
  };

  const rootSlots = useMemo(() => {
    const baseRoots = getVisibleDirectChildren(
      'ceo',
      state.companyLevel,
      state.employees,
      isAtCapacity,
      foundedPlantIds
    );
    if (chartFilter === 'leadership') {
      return baseRoots.filter((s) => s.employmentClass === 'general_manager');
    }
    if (chartFilter === 'per_plant') {
      return baseRoots.filter((s) => matchesPlantScope(s));
    }
    if (chartFilter === 'vacant') {
      return baseRoots.filter((s) => vacantUnlockedMeta.branchSlotIds.has(s.slotId));
    }
    return baseRoots;
  }, [
    chartFilter,
    effectivePlantScope,
    state.companyLevel,
    state.employees,
    isAtCapacity,
    foundedPlantIds,
    vacantUnlockedMeta.branchSlotIds,
  ]);

  const getFilteredChildSlots = (slot: OrgSlot): OrgSlot[] => {
    if (chartFilter === 'leadership' && slot.employmentClass === 'general_manager') {
      return [];
    }
    const children = getVisibleDirectChildren(
      slot.slotId,
      state.companyLevel,
      state.employees,
      isAtCapacity,
      foundedPlantIds
    );
    if (chartFilter === 'per_plant') {
      return children.filter((c) => matchesPlantScope(c));
    }
    if (chartFilter === 'vacant') {
      return children.filter((c) => vacantUnlockedMeta.branchSlotIds.has(c.slotId));
    }
    return children;
  };

  const renderSlotCard = (slot: OrgSlot, childSlots: OrgSlot[] = [], isCollapsed = false) => {
    const emp = state.employees[slot.slotId];
    const deptMeta = DEPARTMENT_META[slot.department];
    const isSelected = selectedSlotId === slot.slotId;
    const effectiveClass = emp ? emp.employmentClass : slot.employmentClass;
    const roleStyle = EMPLOYMENT_CLASS_STYLE[effectiveClass];
    const classBand = getCareerLevelBand(effectiveClass);
    const unitCount = emp ? getEmployeeUnitCount(emp) : 1;
    const careerLevel = emp ? getEmployeeCareerLevel(emp) : classBand.min;
    const plantInfo = slot.requiresPlantId ? foundedPlantInfoMap[slot.requiresPlantId] : undefined;
    const plantLabel = plantInfo?.label;
    const headerLabel = getOrgSlotHeaderLabel(slot, effectiveClass, plantLabel);

    if (emp) {
      const eff = getEmployeeEffectiveness(
        emp,
        state.employees,
        state.strategicFocus,
        ceoEffectiveSkills.manajerial,
        state.companyLevel,
        ceoEffectiveSkills,
        ceoEffectiveDeptSkills
      );
      const deptEquipMult =
        1 + Math.min(20, corpEffects.equipmentByDept[emp.department]?.outputPct ?? 0) / 100;
      const plantOutputMult = getPlantOutputMultiplierForSlot(emp.slotId, state);
      const perPersonOutput = Math.round(
        emp.baseRevenueOutput * eff * deptEquipMult * plantOutputMult * levelSpec.marketMultiplier
      );
      const perPersonCost = emp.baseSalary * (1 + emp.bonusPercent / 100);
      const isExpandableTier = isExpandableUnitClass(emp.employmentClass);

      if (isExpandableTier) {
        const isUnitExpanded = Boolean(expandedUnits[slot.slotId]);
        const visibleCount =
          unitCount > DEFAULT_VISIBLE_UNIT_CARDS && !isUnitExpanded
            ? DEFAULT_VISIBLE_UNIT_CARDS
            : unitCount;
        const hiddenCount = Math.max(0, unitCount - visibleCount);
        const baseSeed = hashString(slot.slotId);

        const slotExtraEntries = expandableMemberEntries[slot.slotId] ?? [];

        return (
          <div className="flex flex-col items-center">
            {Array.from({ length: visibleCount }, (_, memberIdx) => {
              const isPrimary = memberIdx === 0;
              const entry = isPrimary ? null : slotExtraEntries[memberIdx - 1] ?? null;
              const mv = resolveUnitMemberView(emp, memberIdx);
              const hasStoredMember =
                isPrimary || Boolean(emp.unitMembers && emp.unitMembers[memberIdx - 1]);
              const memberName = hasStoredMember
                ? mv.name
                : entry?.name ?? mv.name;
              const memberInitials = hasStoredMember
                ? mv.initials
                : getNameInitials(memberName);
              const avatarPool = entry?.gender === 'female' ? FEMALE_AVATARS : MALE_AVATARS;
              const memberAvatarId = hasStoredMember
                ? mv.avatarId
                : avatarPool[(baseSeed + memberIdx * 13) % avatarPool.length].id;
              const memberAvatarUrl = hasStoredMember ? mv.avatarUrl : undefined;
              const memberCost = Math.round(mv.baseSalary * (1 + mv.bonusPercent / 100));
              const memberOutput = Math.round(perPersonOutput * mv.outputScale);
              const isCardSelected = isSelected && selectedMemberIdx === memberIdx;
              const moraleDesc = getMoraleDescriptor(mv.morale);

              return (
                <React.Fragment key={`${slot.slotId}_m_${memberIdx}`}>
                  {memberIdx > 0 && <div className="w-px h-3.5 bg-slate-300" />}
                  <button
                    type="button"
                    onClick={() => onSelectSlot(slot.slotId, memberIdx)}
                    className={`group relative w-[252px] text-left rounded-xl border overflow-hidden transition-all duration-150 cursor-pointer ${
                      roleStyle.cardBg
                    } ${
                      isCardSelected
                        ? 'border-emerald-700 ring-2 ring-emerald-700/20 shadow-md -translate-y-0.5'
                        : `${roleStyle.cardBorder} hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99] shadow-[0_1px_2px_rgba(15,23,42,0.05)]`
                    }`}
                  >
                    <div
                      className={`px-3 py-1.5 border-b flex items-center justify-between gap-2 ${roleStyle.headerBg} ${roleStyle.headerBorder}`}
                    >
                      <span
                        title={headerLabel}
                        className={`inline-flex items-center gap-1.5 text-[11px] font-semibold truncate ${roleStyle.headerText}`}
                      >
                        <span className={`w-2 h-2 rounded-xs shrink-0 ${roleStyle.swatchClass}`} />
                        <span className="truncate">
                          {headerLabel}
                          {unitCount > 1 ? ` · #${memberIdx + 1}/${unitCount}` : ''}
                        </span>
                      </span>
                      <span
                        className={`font-mono text-[11px] font-bold tabular-nums shrink-0 ${roleStyle.levelColor}`}
                        title={
                          mv.careerLevel < classBand.min
                            ? `Status Lv.${mv.careerLevel} · Acuan standar jabatan Lv.${classBand.min}–${classBand.max}`
                            : undefined
                        }
                      >
                        Lv.{mv.careerLevel}
                        {mv.careerLevel < classBand.min ? `/${classBand.min}` : ''}
                      </span>
                    </div>

                    <div className="p-3">
                      <div className="flex items-start gap-2.5">
                        <AvatarBadge
                          name={memberName}
                          initials={memberInitials}
                          avatarId={memberAvatarId}
                          avatarUrl={memberAvatarUrl}
                          department={emp.department}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-medium text-slate-500 truncate tabular-nums">
                            {formatEmployeeNumber(mv.employeeNumber)} · {EDUCATION_LABELS[mv.education]} ·{' '}
                            {formatTenureDuration(mv.tenureMonths)}
                          </p>
                          <h4 className="font-display font-bold text-sm text-slate-900 truncate leading-snug">
                            {memberName}
                          </h4>
                          <p className="text-xs text-slate-600 truncate">
                            {emp.roleTitle} · Skill {mv.skill}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-[11px] text-slate-500 block">Gaji + Bonus</span>
                          <span className="font-mono font-semibold tabular-nums text-slate-900">
                            {formatCompactIDR(memberCost)}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-[11px] text-slate-500 block">Output/Bln</span>
                          <span className="font-mono font-semibold tabular-nums text-emerald-700">
                            +{formatCompactIDR(memberOutput)}
                          </span>
                        </div>
                      </div>

                      <div className="mt-2.5">
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className={`font-medium ${moraleDesc.textClass}`}>
                            Moral {mv.morale}% · {moraleDesc.label}
                          </span>
                          <span className="font-mono text-slate-500 tabular-nums">
                            Bonus {mv.bonusPercent}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${moraleDesc.barClass}`}
                            style={{ width: `${mv.morale}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </button>
                </React.Fragment>
              );
            })}

            {unitCount > DEFAULT_VISIBLE_UNIT_CARDS && (
              <>
                <div className="w-px h-2.5 bg-slate-300" />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setExpandedUnits((prev) => ({
                      ...prev,
                      [slot.slotId]: !prev[slot.slotId],
                    }));
                  }}
                  className="w-[252px] py-1.5 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 shadow-xs transition-colors cursor-pointer"
                >
                  {hiddenCount > 0
                    ? `Tampilkan +${hiddenCount} anggota lagi (Total ${unitCount})`
                    : `Ringkas tampilan (${DEFAULT_VISIBLE_UNIT_CARDS}/${unitCount} kartu)`}
                </button>
              </>
            )}

            {onExpandUnit && (
              <>
                <div className="w-px h-2.5 bg-slate-300" />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isAtCapacity) {
                      onOpenLevelModal();
                    } else {
                      onExpandUnit(slot.slotId, 1);
                    }
                  }}
                  className={`w-[252px] py-1.5 px-3 rounded-lg border border-dashed text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                    isAtCapacity
                      ? 'border-amber-300 bg-amber-50/80 hover:bg-amber-100 text-amber-800'
                      : 'border-emerald-300 bg-emerald-50/80 hover:bg-emerald-100 text-emerald-800'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  {isAtCapacity
                    ? `Kuota Penuh (${projection.headcount}/${effectiveMaxEmployees})`
                    : `Tambah +1 ${emp.roleTitle}`}
                </button>
              </>
            )}
          </div>
        );
      }

      return (
        <button
          type="button"
          onClick={() => onSelectSlot(slot.slotId)}
          className={`group relative w-[252px] text-left rounded-xl border overflow-hidden transition-all duration-150 cursor-pointer ${
            roleStyle.cardBg
          } ${
            isSelected
              ? 'border-emerald-700 ring-2 ring-emerald-700/20 shadow-md -translate-y-0.5'
              : `${roleStyle.cardBorder} hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99] shadow-[0_1px_2px_rgba(15,23,42,0.05)]`
          }`}
        >
          <div
            className={`px-3 py-1.5 border-b flex items-center justify-between gap-2 ${roleStyle.headerBg} ${roleStyle.headerBorder}`}
          >
            <span
              title={headerLabel}
              className={`inline-flex items-center gap-1.5 text-[11px] font-semibold truncate ${roleStyle.headerText}`}
            >
              <span className={`w-2 h-2 rounded-xs shrink-0 ${roleStyle.swatchClass}`} />
              <span className="truncate">{headerLabel}</span>
            </span>
            <span
              className={`font-mono text-[11px] font-bold tabular-nums shrink-0 ${roleStyle.levelColor}`}
              title={
                careerLevel < classBand.min
                  ? `Status Lv.${careerLevel} · Acuan standar jabatan Lv.${classBand.min}–${classBand.max}`
                  : undefined
              }
            >
              Lv.{careerLevel}
              {careerLevel < classBand.min ? `/${classBand.min}` : ''}
            </span>
          </div>

          <div className="p-3">
            <div className="flex items-start gap-2.5">
              <AvatarBadge
                name={emp.name}
                initials={emp.initials}
                avatarId={emp.avatarId}
                avatarUrl={emp.avatarUrl}
                department={emp.department}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium text-slate-500 truncate tabular-nums">
                  {formatEmployeeNumber(emp.employeeNumber)} ·{' '}
                  {unitCount > 1 ? `${unitCount} org` : EDUCATION_LABELS[emp.education]} ·{' '}
                  {formatTenureDuration(emp.tenureMonths)}
                </p>
                <h4 className="font-display font-bold text-sm text-slate-900 truncate leading-snug">
                  {emp.name}
                </h4>
                <p className="text-xs text-slate-600 truncate">
                  {plantLabel && slot.employmentClass === 'general_manager'
                    ? `Plant Head · ${plantLabel}${
                        plantInfo && plantInfo.expansionLevel > 1
                          ? ` (T${plantInfo.expansionLevel})`
                          : ''
                      }`
                    : `${emp.roleTitle} · ${deptMeta.shortName}`}
                </p>
              </div>
            </div>

            <div className="mt-3 pt-2.5 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-[11px] text-slate-500 block">
                  {unitCount > 1 ? `Beban (${unitCount} org)` : 'Gaji + Bonus'}
                </span>
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  {formatCompactIDR(perPersonCost * unitCount)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-slate-500 block">Output/Bln</span>
                <span className="font-mono font-semibold tabular-nums text-emerald-700">
                  +{formatCompactIDR(perPersonOutput * unitCount)}
                </span>
              </div>
            </div>

            <div className="mt-2.5">
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className={`font-medium ${getMoraleDescriptor(emp.morale).textClass}`}>
                  Moral {emp.morale}% · {getMoraleDescriptor(emp.morale).label}
                </span>
                <span className="font-mono text-slate-500 tabular-nums">
                  Bonus {emp.bonusPercent}%
                </span>
              </div>
              <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${getMoraleDescriptor(emp.morale).barClass}`}
                  style={{ width: `${emp.morale}%` }}
                />
              </div>
            </div>

            {childSlots.length > 0 && (
              <span
                role="button"
                tabIndex={0}
                onClick={(e) => toggleCollapse(slot.slotId, e)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    toggleCollapse(slot.slotId, e as unknown as React.MouseEvent);
                  }
                }}
                className="mt-2.5 w-full flex items-center justify-center gap-1 py-1 rounded-md bg-slate-50 hover:bg-slate-100 text-[11px] font-medium text-slate-600 transition-colors"
              >
                {isCollapsed ? (
                  <>
                    <ChevronRight className="w-3.5 h-3.5" />
                    Tampilkan {childSlots.length} Posisi Bawahan
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    {childSlots.length} Posisi Bawahan
                  </>
                )}
              </span>
            )}
          </div>
        </button>
      );
    }

    if (!isAtCapacity) {
      return (
        <div
          role="button"
          tabIndex={0}
          onClick={() => onOpenRecruitSlot(slot.slotId)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenRecruitSlot(slot.slotId);
            }
          }}
          className={`w-[252px] text-left bg-white/95 hover:bg-white rounded-xl border border-dashed overflow-hidden hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99] transition-all duration-150 cursor-pointer group ${roleStyle.cardBorder}`}
        >
          <div
            className={`px-3 py-1.5 border-b border-dashed flex items-center justify-between gap-2 ${roleStyle.headerBg} ${roleStyle.headerBorder}`}
          >
            <span
              title={headerLabel}
              className={`inline-flex items-center gap-1.5 text-[11px] font-semibold truncate ${roleStyle.headerText}`}
            >
              <span className={`w-2 h-2 rounded-xs shrink-0 ${roleStyle.swatchClass}`} />
              <span className="truncate">{headerLabel}</span>
            </span>
            <span
              className={`font-mono text-[11px] font-semibold tabular-nums shrink-0 ${roleStyle.levelColor}`}
            >
              Lv.{classBand.min}–{classBand.max}
            </span>
          </div>
          <div className="p-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 shrink-0 group-hover:bg-slate-900 group-hover:text-white transition-colors">
                <UserPlus className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-500 truncate">
                  Posisi Kosong · {deptMeta.shortName}
                </p>
                <p className="font-display font-semibold text-xs text-slate-900 truncate">
                  Rekrut {slot.roleTitle}
                </p>
              </div>
            </div>
            <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] text-slate-500 tabular-nums">
              <span>Gaji {formatCompactIDR(slot.defaultMarketSalary)}</span>
              <div className="flex items-center gap-2 shrink-0">
                {onOpenPromoteToSlot && slot.employmentClass !== 'non_staff' && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenPromoteToSlot(slot.slotId);
                    }}
                    className="font-semibold text-indigo-700 hover:text-indigo-800 hover:underline cursor-pointer"
                  >
                    Promosi
                  </button>
                )}
                <span className="font-semibold text-emerald-700">Rekrut</span>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={onOpenLevelModal}
        className="w-[252px] text-left bg-amber-50/60 hover:bg-amber-50 rounded-xl border border-dashed border-amber-300 overflow-hidden transition-colors cursor-pointer"
      >
        <div
          className={`px-3 py-1.5 border-b border-dashed flex items-center justify-between gap-2 ${roleStyle.headerBg} ${roleStyle.headerBorder}`}
        >
          <span
            title={headerLabel}
            className={`inline-flex items-center gap-1.5 text-[11px] font-semibold truncate ${roleStyle.headerText}`}
          >
            <span className={`w-2 h-2 rounded-xs shrink-0 ${roleStyle.swatchClass}`} />
            <span className="truncate">{headerLabel}</span>
          </span>
          <span
            className={`font-mono text-[11px] font-semibold tabular-nums shrink-0 ${roleStyle.levelColor}`}
          >
            Lv.{classBand.min}–{classBand.max}
          </span>
        </div>
        <div className="p-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center text-amber-800 shrink-0">
              <ArrowUpRight className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-amber-800 truncate">
                Kuota Penuh ({projection.headcount}/{effectiveMaxEmployees})
              </p>
              <p className="font-display font-semibold text-xs text-slate-900 truncate">
                {slot.roleTitle}
              </p>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-amber-800">
            {state.companyLevel < MAX_COMPANY_LEVEL
              ? `Naikkan perusahaan ke Lv.${state.companyLevel + 1} untuk rekrut lagi.`
              : 'Kapasitas puncak 500 karyawan tercapai.'}
          </p>
        </div>
      </button>
    );
  };

  const DEPT_GROUP_BOX_STYLE: Record<
    DepartmentId,
    { box: string; header: string; dot: string; stem: string }
  > = {
    executive: {
      box: 'border-purple-300 bg-purple-50/40',
      header: 'text-purple-900',
      dot: 'bg-purple-600',
      stem: 'bg-purple-300',
    },
    division: {
      box: 'border-slate-300 bg-slate-100/50',
      header: 'text-slate-900',
      dot: 'bg-slate-600',
      stem: 'bg-slate-300',
    },
    tech: {
      box: 'border-sky-300 bg-sky-50/45',
      header: 'text-sky-900',
      dot: 'bg-sky-600',
      stem: 'bg-sky-300',
    },
    marketing: {
      box: 'border-emerald-300 bg-emerald-50/45',
      header: 'text-emerald-900',
      dot: 'bg-emerald-600',
      stem: 'bg-emerald-300',
    },
    finance: {
      box: 'border-amber-300 bg-amber-50/45',
      header: 'text-amber-900',
      dot: 'bg-amber-600',
      stem: 'bg-amber-300',
    },
    hr: {
      box: 'border-indigo-300 bg-indigo-50/45',
      header: 'text-indigo-900',
      dot: 'bg-indigo-600',
      stem: 'bg-indigo-300',
    },
    operations: {
      box: 'border-cyan-300 bg-cyan-50/45',
      header: 'text-cyan-900',
      dot: 'bg-cyan-600',
      stem: 'bg-cyan-300',
    },
    safety: {
      box: 'border-orange-300 bg-orange-50/45',
      header: 'text-orange-900',
      dot: 'bg-orange-600',
      stem: 'bg-orange-300',
    },
    enviro: {
      box: 'border-lime-300 bg-lime-50/45',
      header: 'text-lime-900',
      dot: 'bg-lime-600',
      stem: 'bg-lime-300',
    },
    supply_chain: {
      box: 'border-teal-300 bg-teal-50/45',
      header: 'text-teal-900',
      dot: 'bg-teal-600',
      stem: 'bg-teal-300',
    },
  };

  const renderSlotBranch = (
    slot: OrgSlot,
    isExecSupportBranch = false,
    activeDeptBox: DepartmentId | null = null
  ) => {
    const rawExecChildren = isExecSupportBranch
      ? getVisibleExecSupportChildren(
          slot.slotId,
          state.companyLevel,
          state.employees,
          isAtCapacity,
          foundedPlantIds
        )
      : [];
    const childSlots = isExecSupportBranch
      ? chartFilter === 'vacant'
        ? rawExecChildren.filter((c) => vacantUnlockedMeta.branchSlotIds.has(c.slotId))
        : rawExecChildren
      : getFilteredChildSlots(slot);
    const isCollapsed = Boolean(collapsedBranches[slot.slotId]);
    const showChildren = childSlots.length > 0 && !isCollapsed;
    const stackChildrenVertically =
      showChildren && childSlots.every((child) => child.tier === 6);

    const shouldWrapDeptBox =
      !isExecSupportBranch &&
      slot.department !== 'executive' &&
      slot.department !== 'division' &&
      activeDeptBox !== slot.department;
    const nextDeptBox = shouldWrapDeptBox ? slot.department : activeDeptBox;
    const deptStyle = nextDeptBox ? DEPT_GROUP_BOX_STYLE[nextDeptBox] : null;
    const stemLineClass = isExecSupportBranch
      ? 'bg-purple-300'
      : deptStyle
      ? deptStyle.stem
      : 'bg-slate-300';

    const branchContent = (
      <div className="flex flex-col items-center">
        {renderSlotCard(slot, childSlots, isCollapsed)}

        {showChildren && stackChildrenVertically && (
          <div className="flex flex-col items-center">
            {childSlots.map((child) => (
              <React.Fragment key={child.slotId}>
                <div className={`w-px h-5 ${stemLineClass}`} />
                {renderSlotBranch(child, isExecSupportBranch, nextDeptBox)}
              </React.Fragment>
            ))}
          </div>
        )}

        {showChildren && !stackChildrenVertically && (
          <>
            <div className={`w-px h-6 ${stemLineClass}`} />
            <div className="flex items-start justify-center">
              {childSlots.map((child, idx) => {
                const isFirst = idx === 0;
                const isLast = idx === childSlots.length - 1;
                const isOnly = childSlots.length === 1;

                return (
                  <div key={child.slotId} className="relative flex flex-col items-center px-2 pt-6">
                    <div
                      className={`w-px h-6 ${stemLineClass} absolute top-0 left-1/2 -translate-x-1/2`}
                    />
                    {!isOnly && (
                      <div
                        className={`h-px ${stemLineClass} absolute top-0 ${
                          isFirst ? 'left-1/2 right-0' : isLast ? 'left-0 right-1/2' : 'left-0 right-0'
                        }`}
                      />
                    )}
                    {renderSlotBranch(child, isExecSupportBranch, nextDeptBox)}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    );

    if (shouldWrapDeptBox && deptStyle) {
      return (
        <div
          className={`rounded-2xl border-2 border-dashed ${deptStyle.box} px-3.5 py-3 shadow-xs flex flex-col items-center`}
        >
          <div className={`flex items-center gap-1.5 mb-2.5 text-[11px] font-bold ${deptStyle.header}`}>
            <span className={`w-2 h-2 rounded-full shrink-0 ${deptStyle.dot}`} />
            <span>{DEPARTMENT_META[slot.department].name}</span>
          </div>
          {branchContent}
        </div>
      );
    }

    return branchContent;
  };

  const isHp = deviceMode === 'hp';

  return (
    <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
      {/* Org Chart Toolbar (Responsive for PC & HP) */}
      <div
        className={`bg-white border-b border-slate-200 shrink-0 ${
          isHp
            ? 'px-3 py-1.5 flex items-center gap-2 overflow-x-auto'
            : 'px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3'
        }`}
      >
        <div
          className={`flex flex-wrap items-center gap-2 max-w-full ${
            isHp ? 'w-full' : ''
          }`}
        >
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full">
            {ORG_VIEW_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setChartFilter(f.id);
                  setPan({ x: 0, y: isHp ? 10 : 0 });
                  setZoom(getDefaultZoomForMode(deviceMode, f.id));
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  chartFilter === f.id
                    ? f.id === 'leadership'
                      ? 'bg-purple-700 text-white shadow-xs'
                      : f.id === 'vacant'
                      ? 'bg-sky-700 text-white shadow-xs'
                      : 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f.id === 'vacant' ? `${f.label} (${vacantUnlockedMeta.count})` : f.label}
              </button>
            ))}
          </div>

          {chartFilter === 'per_plant' && (
            <select
              value={effectivePlantScope}
              onChange={(e) => {
                setSelectedPlantScope(e.target.value);
                setPan({ x: 0, y: isHp ? 10 : 0 });
              }}
              aria-label="Pilih Plant"
              className="px-2.5 py-1.5 text-xs font-semibold bg-emerald-50/70 border border-emerald-200 rounded-lg text-emerald-900 focus:outline-none focus:border-emerald-700 cursor-pointer"
            >
              <option value="all_plants">
                Semua Plant ({1 + foundedPlantIds.length})
              </option>
              <option value="ho">Perusahaan Utama (HO)</option>
              {foundedPlantIds.map((pid) => {
                const info = foundedPlantInfoMap[pid];
                return (
                  <option key={pid} value={pid}>
                    {info?.label ?? pid}
                  </option>
                );
              })}
            </select>
          )}
        </div>
      </div>

      {/* Interactive Blueprint Canvas (Branching Org Chart with Touch Pan & Pinch Zoom) */}
      <div
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        onWheel={handleWheel}
        onClickCapture={handleClickCapture}
        className={`flex-1 org-blueprint-grid overflow-hidden touch-none relative select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div
          className={`min-w-max py-8 px-10 ${
            isHp ? 'pb-28' : 'pb-12'
          } flex flex-col items-center absolute top-0 left-1/2 origin-top ${
            isDragging || isPinching ? '' : 'transition-transform duration-100'
          }`}
          style={{
            transform: `translate3d(calc(-50% + ${pan.x}px), ${pan.y}px, 0) scale(${zoom})`,
          }}
        >
          {/* Tier 0: Board of Directors Governance (CEO serves concurrently as Ketua BOD at Lv. 12+) */}
          {showGovernanceAndSupport && (state.companyLevel >= 12 || boardSlots.length > 0) && (
            <div className="flex flex-col items-center">
              <div className="rounded-2xl border border-purple-200 bg-purple-50/55 px-5 py-4 shadow-xs">
                <div className="flex items-center justify-center gap-2 mb-3 text-xs font-bold text-purple-900">
                  <ShieldCheck className="w-4 h-4 text-purple-700" />
                  <span>Board of Directors · Ketua BOD: {state.ceoName} (Rangkap CEO)</span>
                </div>
                <div className="flex items-start justify-center gap-4">
                  <button
                    type="button"
                    onClick={() => onSelectSlot('ceo')}
                    className="w-[252px] text-left rounded-xl border border-purple-300 bg-white hover:border-purple-500 overflow-hidden shadow-xs transition-all cursor-pointer"
                  >
                    <div className="px-3 py-1.5 border-b border-purple-200 bg-purple-100/70 flex items-center justify-between gap-2 text-[11px] font-semibold text-purple-900">
                      <span className="truncate">Ketua BOD · Rangkap CEO</span>
                      <span className="font-mono font-bold tabular-nums shrink-0">Lv.20</span>
                    </div>
                    <div className="p-3 flex items-center gap-2.5">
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
                        <p className="text-[11px] text-purple-800 truncate tabular-nums">
                          Chairman of the Board (CEO) · {formatTenureDuration(state.month)}
                        </p>
                      </div>
                    </div>
                  </button>
                  {boardSlots.map((slot) => (
                    <div key={slot.slotId}>{renderSlotCard(slot)}</div>
                  ))}
                </div>
              </div>
              <div className="w-px h-7 bg-purple-400" />
            </div>
          )}

          {/* Tier 1: CEO Node (Dead Center) */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => onSelectSlot('ceo')}
              className={`w-[280px] text-left bg-gradient-to-br from-[#0A1916] via-[#0F241F] to-[#132F28] text-white rounded-xl overflow-hidden border hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.99] transition-all duration-150 cursor-pointer shrink-0 ${
                selectedSlotId === 'ceo'
                  ? 'border-amber-400 ring-2 ring-amber-400/35 shadow-md'
                  : 'border-emerald-900/80 hover:border-emerald-700 shadow-sm'
              }`}
            >
              <div className="px-4 py-1.5 bg-[#07110F]/80 border-b border-emerald-900/70 flex items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-amber-300 font-semibold">
                  <Crown className="w-3.5 h-3.5 shrink-0" />
                  <span>CEO &amp; Ketua BOD</span>
                </span>
                <span className="font-mono font-bold text-amber-300 tabular-nums">Lv.20</span>
              </div>

              <div className="p-4">
                <div className="flex items-center gap-3">
                  <AvatarBadge
                    name={state.ceoName}
                    initials="CEO"
                    avatarId={state.ceoAvatarId}
                    avatarUrl={state.ceoAvatar}
                    department="executive"
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display font-bold text-base text-white truncate">
                      {state.ceoName}
                    </h3>
                    <p className="text-xs text-slate-300 truncate tabular-nums">
                      CEO &amp; Ketua BOD · {EDUCATION_LABELS[state.ceoEducation]} ·{' '}
                      {formatTenureDuration(state.month)}
                    </p>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[11px] text-slate-400 block">Gaji/Dividen CEO</span>
                    <span className="font-mono font-semibold tabular-nums text-white">
                      {formatCompactIDR(state.ceoSalary)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-slate-400 block">
                      Usaha Lv.{state.companyLevel}/{MAX_COMPANY_LEVEL} · {levelSpec.scaleBracket}
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-emerald-400">
                      {projection.headcount} / {effectiveMaxEmployees} Maks
                    </span>
                  </div>
                </div>
              </div>
            </button>
          </div>

          {/* Tier 2 Under CEO: Operational Plant Heads + Separate Non-Operational Pendukung Direksi (Division Head -> Dept Head) */}
          {(() => {
            const totalTier2Branches = rootSlots.length + execSupportRoots.length;

            if (totalTier2Branches === 0) {
              return (
                <div className="mt-6 px-5 py-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-600">
                  {chartFilter === 'leadership'
                    ? 'Kursi Plant Head & Pendukung Direksi Non-Ops mulai terbuka di Lv.10–11.'
                    : `Belum ada posisi terbuka pada tampilan ini di Level ${state.companyLevel}.`}
                </div>
              );
            }

            return (
              <>
                <div
                  className={`w-px h-7 ${
                    rootSlots.length === 0 && execSupportRoots.length > 0
                      ? 'bg-purple-400'
                      : 'bg-slate-400'
                  }`}
                />

                <div className="flex items-start justify-center">
                  {rootSlots.map((slot, idx) => {
                    const isFirst = idx === 0;
                    const isLast = idx === rootSlots.length - 1 && execSupportRoots.length === 0;
                    const isOnly = totalTier2Branches === 1;

                    return (
                      <div key={slot.slotId} className="relative flex flex-col items-center px-4 pt-6">
                        <div className="w-px h-6 bg-slate-400 absolute top-0 left-1/2 -translate-x-1/2" />
                        {!isOnly && (
                          <div
                            className={`h-px bg-slate-400 absolute top-0 ${
                              isFirst ? 'left-1/2 right-0' : isLast ? 'left-0 right-1/2' : 'left-0 right-0'
                            }`}
                          />
                        )}
                        {renderSlotBranch(slot)}
                      </div>
                    );
                  })}

                  {execSupportRoots.map((execRoot, idx) => {
                    const isFirst = rootSlots.length === 0 && idx === 0;
                    const isLast = idx === execSupportRoots.length - 1;
                    const isOnly = totalTier2Branches === 1;

                    return (
                      <div
                        key={execRoot.slotId}
                        className="relative flex flex-col items-center px-4 pt-6"
                      >
                        <div className="w-0 h-6 border-l-2 border-dashed border-purple-400 absolute top-0 left-1/2 -translate-x-1/2" />
                        {!isOnly && (
                          <div
                            className={`h-0 border-t-2 border-dashed border-purple-400 absolute top-0 ${
                              isFirst ? 'left-1/2 right-0' : isLast ? 'left-0 right-1/2' : 'left-0 right-0'
                            }`}
                          />
                        )}
                        <div className="rounded-2xl border-2 border-dashed border-purple-300 bg-purple-50/35 px-4 py-3.5 shadow-xs flex flex-col items-center">
                          <div className="flex items-center gap-1.5 mb-2.5 text-[11px] font-bold text-purple-900">
                            <Briefcase className="w-3.5 h-3.5 text-purple-700 shrink-0" />
                            <span>Pendukung Direksi · Non-Operasional (Div. Head – Dept. Head)</span>
                          </div>
                          {renderSlotBranch(execRoot, true)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            );
          })()}
        </div>
      </div>
    </div>
  );
};

