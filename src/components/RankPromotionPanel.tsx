import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDownUp,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  History,
  RefreshCw,
  Scale,
  Search,
  TrendingDown,
  TrendingUp,
  Trophy,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import {
  Candidate,
  CompanyState,
  DepartmentId,
  DeptSkillKey,
  DeviceMode,
  Employee,
  EmployeeDeptSkills,
  EmploymentClass,
  RankSubView,
  SkillKey,
} from '../types/game';
import {
  MAX_COMPANY_LEVEL,
  ORG_SLOTS,
  getCompanyLevelSpec,
  getEffectiveMaxEmployees,
  getSlotById,
  getSlotDeptRequirement,
  isExpandableUnitClass,
  isSlotUnlockedAtLevel,
} from '../data/orgTemplates';
import { getFoundedPlantIds } from '../data/businessPlants';
import { AvatarBadge } from './AvatarBadge';
import {
  DEPARTMENT_META,
  DEPT_SKILL_BY_KEY,
  DEPT_SKILL_META,
  EDUCATION_RANK,
  MAX_CORE_SKILL,
  SKILL_META,
  computeOverallSkill,
  createEmptyDeptSkills,
  formatCompactIDR,
  formatEmployeeNumber,
  formatGameMonth,
  formatMajorDisplay,
  formatTenureDuration,
  getCareerLevelBand,
  getCoreSkillRevenueMultiplier,
  getEmploymentClassLabel,
} from '../utils/formatters';
import {
  EVALUATION_POINT_BOOST,
  evaluateCandidateDeptFit,
  getCeoEffectiveDeptSkills,
  getCeoEffectiveSkills,
  getDemotionAssessment,
  getDemotionPreview,
  getEffectiveRecruitmentFee,
  getEmployeeCareerLevel,
  getEmployeeEffectiveAmbition,
  getEmployeeEffectiveDeptSkills,
  getEmployeeEffectiveOverallSkill,
  getEmployeeEffectiveSkills,
  getEmployeeEffectiveWorkQuality,
  getEmployeeHappiness,
  getEmployeeLevelPoints,
  getEmployeePerPersonOutput,
  getEmployeeRoleDeptSkillScore,
  getEmployeeUnitCount,
  getLevelPromotionPreview,
  getRequiredLevelPoints,
  getStructuralPromotionPreview,
  getTotalHeadcount,
  MIN_STRUCTURAL_PROMOTION_READINESS,
} from '../utils/simulation';

type RankingCriterion =
  | 'skill'
  | 'level'
  | 'quality'
  | 'happiness'
  | 'ambition'
  | 'salary'
  | 'revenue'
  | 'morale'
  | 'roi'
  | 'tenure';

interface RankPromotionPanelProps {
  state: CompanyState;
  deviceMode: DeviceMode;
  subView: RankSubView;
  onChangeSubView: (view: RankSubView) => void;
  focusedTargetSlotId?: string | null;
  focusedRecruitSlotId?: string | null;
  focusedDemoteSlotId?: string | null;
  onSelectRecruitFocus?: (slotId: string) => void;
  onClearTargetFocus?: () => void;
  onClearRecruitFocus?: () => void;
  onClearDemoteFocus?: () => void;
  onInspectEmployee: (slotId: string) => void;
  onPromoteLevel: (slotId: string) => void;
  onPromoteAllReadyLevels?: () => void;
  onBoostLevelPoints: (slotId: string) => void;
  onPromoteStructural: (fromSlotId: string, toSlotId: string, mode?: 'regular' | 'special') => void;
  onDemoteEmployee: (
    managerSlotId: string,
    lowerSlotId: string,
    replacementSubSlotId: string | null,
    targetLevel?: number
  ) => void;
  onHireCandidate: (candidate: Candidate) => void;
  onExpandUnit: (slotId: string, addCount: number) => void;
  onRefreshCandidates: (slotId: string) => void;
  onOpenLevelModal: () => void;
  onOpenLegend: () => void;
}

interface RankedRow {
  slotId: string;
  isCeo: boolean;
  employeeNumber?: number;
  name: string;
  roleTitle: string;
  department: DepartmentId;
  employmentClass: EmploymentClass;
  classLabel: string;
  educationLabel: string;
  major: string;
  careerLevel: number;
  levelPoints: number;
  requiredPoints: number;
  avatarId?: string;
  avatarUrl?: string;
  initials: string;
  unitCount: number;
  overallSkill: number;
  skills: Employee['skills'];
  deptSkills: EmployeeDeptSkills;
  activeDeptSkillKey: DeptSkillKey;
  activeDeptSkillScore: number;
  totalCompPerPerson: number;
  outputPerPerson: number;
  morale: number;
  happiness: number;
  ambition: number;
  workQuality: number;
  roiRatio: number;
  tenureMonths: number;
  sortValue: number;
}

const CRITERION_OPTIONS: { id: RankingCriterion; label: string }[] = [
  { id: 'skill', label: 'Skill Rata-rata' },
  { id: 'level', label: 'Level & Poin' },
  { id: 'quality', label: 'Kualitas Kerja' },
  { id: 'happiness', label: 'Rasa Happy' },
  { id: 'ambition', label: 'Ambisi Kerja' },
  { id: 'revenue', label: 'Omzet / Orang' },
  { id: 'salary', label: 'Gaji + Bonus' },
  { id: 'morale', label: 'Moral Kerja' },
  { id: 'roi', label: 'Efisiensi ROI' },
  { id: 'tenure', label: 'Lama Bergabung' },
];

const RANKING_POSITION_FILTERS: { id: 'all' | EmploymentClass; label: string }[] = [
  { id: 'all', label: 'Semua Posisi' },
  { id: 'executive', label: 'CEO' },
  { id: 'board_director', label: 'BOD / Direksi' },
  { id: 'general_manager', label: 'Plant Head / GM' },
  { id: 'division_head', label: 'Division Head' },
  { id: 'dept_head', label: 'Dept. Head' },
  { id: 'section_head', label: 'Section Head' },
  { id: 'staff', label: 'Staff' },
  { id: 'non_staff', label: 'Non-Staff' },
];

const REQUIRED_MIN_BY_TARGET_CLASS: Record<string, string> = {
  staff: 'Min. Non-Staff Lv. 5 → Masuk Lv. 6',
  section_head: 'Min. Staff Lv. 10 → Masuk Lv. 11',
  dept_head: 'Min. Section Head Lv. 12 → Masuk Lv. 13',
  division_head: 'Min. Dept. Head Lv. 14 → Masuk Lv. 15',
  general_manager: 'Min. Division Head Lv. 16 → Masuk Lv. 17',
  board_director: 'Min. Plant Head / GM Lv. 18 → Masuk Lv. 19',
};

export const RankPromotionPanel: React.FC<RankPromotionPanelProps> = ({
  state,
  deviceMode,
  subView,
  onChangeSubView,
  focusedTargetSlotId,
  focusedRecruitSlotId,
  focusedDemoteSlotId,
  onSelectRecruitFocus,
  onClearTargetFocus,
  onClearRecruitFocus,
  onClearDemoteFocus,
  onInspectEmployee,
  onPromoteLevel,
  onPromoteAllReadyLevels,
  onBoostLevelPoints,
  onPromoteStructural,
  onDemoteEmployee,
  onHireCandidate,
  onExpandUnit,
  onRefreshCandidates,
  onOpenLevelModal,
  onOpenLegend,
}) => {
  // Ranking & Recruit filters
  const [criterion, setCriterion] = useState<RankingCriterion>('skill');
  const [skillMetric, setSkillMetric] = useState<'overall' | SkillKey>('overall');
  const [sortDesc, setSortDesc] = useState(true);
  const [deptFilter, setDeptFilter] = useState<'all' | DepartmentId>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | EmploymentClass>('all');
  const [recruitDeptFilter, setRecruitDeptFilter] = useState<'all' | DepartmentId>('all');
  const [includeCeo, setIncludeCeo] = useState(false);
  const [search, setSearch] = useState('');
  const [compareSlotA, setCompareSlotA] = useState<string>('');
  const [compareSlotB, setCompareSlotB] = useState<string>('');
  const [compareTargetSlotId, setCompareTargetSlotId] = useState<string>('');
  const panelScrollRef = useRef<HTMLDivElement>(null);
  const [expandedCandidateSkills, setExpandedCandidateSkills] = useState<Record<string, boolean>>({});
  const [selectedDemoteAction, setSelectedDemoteAction] = useState<Record<string, string>>({});
  const [selectedDemoteLevel, setSelectedDemoteLevel] = useState<Record<string, number>>({});

  const toggleCandidateSkills = (candidateId: string) => {
    setExpandedCandidateSkills((prev) => ({
      ...prev,
      [candidateId]: !prev[candidateId],
    }));
  };

  // Recruitment calculations
  const levelSpec = getCompanyLevelSpec(state.companyLevel);
  const foundedPlantIds = useMemo(() => getFoundedPlantIds(state), [state.foundedPlants]);
  const effectiveMaxEmployees = getEffectiveMaxEmployees(state);
  const nextSpec =
    state.companyLevel < MAX_COMPANY_LEVEL ? getCompanyLevelSpec(state.companyLevel + 1) : null;
  const currentHeadcount = getTotalHeadcount(state.employees);
  const remainingTeamQuota = Math.max(0, effectiveMaxEmployees - currentHeadcount);
  const isAtCapacity = currentHeadcount >= effectiveMaxEmployees;

  const allUnlockedOpenSlots = useMemo(
    () =>
      ORG_SLOTS.filter(
        (slot) =>
          isSlotUnlockedAtLevel(slot, state.companyLevel, foundedPlantIds, state.employees) &&
          !state.employees[slot.slotId]
      ),
    [state.companyLevel, state.employees, foundedPlantIds]
  );

  const filledExpandableUnits = useMemo(
    () =>
      Object.values(state.employees)
        .filter((emp) => {
          if (!isExpandableUnitClass(emp.employmentClass)) return false;
          if (focusedRecruitSlotId) return emp.slotId === focusedRecruitSlotId;
          if (recruitDeptFilter !== 'all' && emp.department !== recruitDeptFilter) return false;
          return true;
        })
        .sort((a, b) => a.department.localeCompare(b.department) || a.roleTitle.localeCompare(b.roleTitle)),
    [state.employees, focusedRecruitSlotId, recruitDeptFilter]
  );

  const sortedOpenSlots = useMemo(() => {
    if (isAtCapacity) return [];
    return allUnlockedOpenSlots
      .filter((slot) => {
        if (focusedRecruitSlotId) return slot.slotId === focusedRecruitSlotId;
        if (recruitDeptFilter !== 'all' && slot.department !== recruitDeptFilter) return false;
        return true;
      })
      .sort((a, b) => a.tier - b.tier);
  }, [isAtCapacity, allUnlockedOpenSlots, focusedRecruitSlotId, recruitDeptFilter]);

  const focusedRecruitSlot = focusedRecruitSlotId ? getSlotById(focusedRecruitSlotId) : null;

  const levelCandidates = useMemo(() => {
    return Object.values(state.employees)
      .map((emp) => ({
        emp,
        unitCount: getEmployeeUnitCount(emp),
        overallSkill: emp.skills ? computeOverallSkill(emp.skills) : emp.skill,
        preview: getLevelPromotionPreview(emp, state),
      }))
      .sort((a, b) => {
        if (a.preview.eligible !== b.preview.eligible) {
          return a.preview.eligible ? -1 : 1;
        }
        return b.preview.readinessScore - a.preview.readinessScore;
      });
  }, [state]);

  const readyToLevelUpCount = useMemo(
    () => levelCandidates.filter((item) => item.preview.eligible).length,
    [levelCandidates]
  );

  const vacantTargetSlots = useMemo(() => {
    return ORG_SLOTS.filter(
      (slot) =>
        slot.employmentClass !== 'non_staff' &&
        isSlotUnlockedAtLevel(slot, state.companyLevel, foundedPlantIds, state.employees) &&
        !state.employees[slot.slotId]
    ).sort((a, b) => a.tier - b.tier);
  }, [state.companyLevel, state.employees, foundedPlantIds]);

  const [selectedTargetSlotId, setSelectedTargetSlotId] = useState<string>(
    () => focusedTargetSlotId ?? focusedRecruitSlotId ?? ''
  );

  useEffect(() => {
    const nextFocus = focusedTargetSlotId || focusedRecruitSlotId;
    if (!nextFocus) return;
    setSelectedTargetSlotId(nextFocus);
    setRecruitDeptFilter('all');
    panelScrollRef.current?.scrollTo({ top: 0 });
  }, [focusedTargetSlotId, focusedRecruitSlotId]);

  const preferredTargetSlotId =
    selectedTargetSlotId || focusedTargetSlotId || focusedRecruitSlotId || '';
  const activeTargetSlotId =
    vacantTargetSlots.find((s) => s.slotId === preferredTargetSlotId)?.slotId ??
    vacantTargetSlots[0]?.slotId ??
    '';
  const activeTargetSlot = activeTargetSlotId ? getSlotById(activeTargetSlotId) : undefined;

  const structuralCandidates = useMemo(() => {
    if (!activeTargetSlot) return [];
    return Object.values(state.employees)
      .map((emp) => {
        const regPreview = getStructuralPromotionPreview(
          emp,
          activeTargetSlot.slotId,
          state,
          'regular'
        );
        if (regPreview && regPreview.isDirectSubordinate) {
          return { emp, preview: regPreview };
        }
        const adjPreview = getStructuralPromotionPreview(
          emp,
          activeTargetSlot.slotId,
          state,
          'special'
        );
        return adjPreview ? { emp, preview: adjPreview } : null;
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => {
        if (a.preview.eligible !== b.preview.eligible) {
          return a.preview.eligible ? -1 : 1;
        }
        if (a.preview.isDirectSubordinate !== b.preview.isDirectSubordinate) {
          return a.preview.isDirectSubordinate ? -1 : 1;
        }
        if (a.preview.currentLevel !== b.preview.currentLevel) {
          return b.preview.currentLevel - a.preview.currentLevel;
        }
        return b.preview.readinessScore - a.preview.readinessScore;
      });
  }, [activeTargetSlot, state]);

  const demotionAssessments = useMemo(() => {
    const statusWeight = { kritis: 0, peringatan: 1, sehat: 2 };
    return Object.values(state.employees)
      .map((emp) => getDemotionAssessment(emp, state))
      .filter((a) => a.canDemote)
      .sort((a, b) => {
        if (focusedDemoteSlotId) {
          if (a.emp.slotId === focusedDemoteSlotId) return -1;
          if (b.emp.slotId === focusedDemoteSlotId) return 1;
        }
        const stDiff = statusWeight[a.status] - statusWeight[b.status];
        if (stDiff !== 0) return stDiff;
        return a.performanceScore - b.performanceScore;
      });
  }, [state, focusedDemoteSlotId]);

  const flaggedDemotionCount = useMemo(
    () => demotionAssessments.filter((a) => a.status !== 'sehat').length,
    [demotionAssessments]
  );

  useEffect(() => {
    if (subView === 'demotion' && focusedDemoteSlotId) {
      panelScrollRef.current?.scrollTo({ top: 0 });
    }
  }, [subView, focusedDemoteSlotId]);

  const compareEmployeeOptions = useMemo(() => {
    return Object.values(state.employees).sort((a, b) => {
      const tierA = getSlotById(a.slotId)?.tier ?? 99;
      const tierB = getSlotById(b.slotId)?.tier ?? 99;
      if (tierA !== tierB) return tierA - tierB;
      return (a.employeeNumber ?? 9999) - (b.employeeNumber ?? 9999);
    });
  }, [state.employees]);

  const effectiveCompareTargetSlot = useMemo(
    () =>
      compareTargetSlotId
        ? vacantTargetSlots.find((s) => s.slotId === compareTargetSlotId) ?? null
        : null,
    [compareTargetSlotId, vacantTargetSlots]
  );

  const resolvedCompareSlotA = useMemo(() => {
    if (compareSlotA && state.employees[compareSlotA]) return compareSlotA;
    return compareEmployeeOptions[0]?.slotId ?? '';
  }, [compareSlotA, state.employees, compareEmployeeOptions]);

  const resolvedCompareSlotB = useMemo(() => {
    if (compareSlotB && state.employees[compareSlotB] && compareSlotB !== resolvedCompareSlotA) {
      return compareSlotB;
    }
    return (
      compareEmployeeOptions.find((emp) => emp.slotId !== resolvedCompareSlotA)?.slotId ??
      compareEmployeeOptions[0]?.slotId ??
      ''
    );
  }, [compareSlotB, state.employees, compareEmployeeOptions, resolvedCompareSlotA]);

  const compareProfileA = useMemo(() => {
    const emp = resolvedCompareSlotA ? state.employees[resolvedCompareSlotA] : undefined;
    if (!emp) return null;
    const unitCount = getEmployeeUnitCount(emp);
    const effSkills = getEmployeeEffectiveSkills(emp);
    const effDeptSkills = getEmployeeEffectiveDeptSkills(emp);
    const roleDept = getEmployeeRoleDeptSkillScore(emp);
    const overallSkill = getEmployeeEffectiveOverallSkill(emp);
    const totalCompPerPerson = Math.round(emp.baseSalary * (1 + emp.bonusPercent / 100));
    const outputPerPerson = getEmployeePerPersonOutput(emp, state);
    const roiRatio = totalCompPerPerson > 0 ? outputPerPerson / totalCompPerPerson : 0;
    const careerLevel = getEmployeeCareerLevel(emp);
    const levelPoints = getEmployeeLevelPoints(emp);
    const requiredPoints = getRequiredLevelPoints(careerLevel);
    const workQuality = getEmployeeEffectiveWorkQuality(emp, state);
    const happiness = getEmployeeHappiness(emp);
    const ambition = getEmployeeEffectiveAmbition(emp);
    const specialPreview = effectiveCompareTargetSlot
      ? getStructuralPromotionPreview(emp, effectiveCompareTargetSlot.slotId, state, 'special')
      : null;

    return {
      emp,
      unitCount,
      effSkills,
      effDeptSkills,
      roleDept,
      overallSkill,
      totalCompPerPerson,
      outputPerPerson,
      roiRatio,
      careerLevel,
      levelPoints,
      requiredPoints,
      workQuality,
      happiness,
      ambition,
      educationRank: EDUCATION_RANK[emp.education] ?? 1,
      educationLabel: formatMajorDisplay(emp.education, emp.major),
      perksCount: (emp.specialPerks ?? []).length,
      specialPreview,
    };
  }, [resolvedCompareSlotA, state, effectiveCompareTargetSlot]);

  const compareProfileB = useMemo(() => {
    const emp = resolvedCompareSlotB ? state.employees[resolvedCompareSlotB] : undefined;
    if (!emp) return null;
    const unitCount = getEmployeeUnitCount(emp);
    const effSkills = getEmployeeEffectiveSkills(emp);
    const effDeptSkills = getEmployeeEffectiveDeptSkills(emp);
    const roleDept = getEmployeeRoleDeptSkillScore(emp);
    const overallSkill = getEmployeeEffectiveOverallSkill(emp);
    const totalCompPerPerson = Math.round(emp.baseSalary * (1 + emp.bonusPercent / 100));
    const outputPerPerson = getEmployeePerPersonOutput(emp, state);
    const roiRatio = totalCompPerPerson > 0 ? outputPerPerson / totalCompPerPerson : 0;
    const careerLevel = getEmployeeCareerLevel(emp);
    const levelPoints = getEmployeeLevelPoints(emp);
    const requiredPoints = getRequiredLevelPoints(careerLevel);
    const workQuality = getEmployeeEffectiveWorkQuality(emp, state);
    const happiness = getEmployeeHappiness(emp);
    const ambition = getEmployeeEffectiveAmbition(emp);
    const specialPreview = effectiveCompareTargetSlot
      ? getStructuralPromotionPreview(emp, effectiveCompareTargetSlot.slotId, state, 'special')
      : null;

    return {
      emp,
      unitCount,
      effSkills,
      effDeptSkills,
      roleDept,
      overallSkill,
      totalCompPerPerson,
      outputPerPerson,
      roiRatio,
      careerLevel,
      levelPoints,
      requiredPoints,
      workQuality,
      happiness,
      ambition,
      educationRank: EDUCATION_RANK[emp.education] ?? 1,
      educationLabel: formatMajorDisplay(emp.education, emp.major),
      perksCount: (emp.specialPerks ?? []).length,
      specialPreview,
    };
  }, [resolvedCompareSlotB, state, effectiveCompareTargetSlot]);

  const compareSummary = useMemo(() => {
    if (!compareProfileA || !compareProfileB || compareProfileA.emp.slotId === compareProfileB.emp.slotId) {
      return null;
    }
    const pairs: { label: string; a: number; b: number }[] = [
      { label: 'Level Karier', a: compareProfileA.careerLevel, b: compareProfileB.careerLevel },
      { label: 'Skill Rata-rata', a: compareProfileA.overallSkill, b: compareProfileB.overallSkill },
      {
        label: 'Skill Dept',
        a: compareProfileA.specialPreview
          ? compareProfileA.specialPreview.employeeTargetDeptScore
          : compareProfileA.roleDept.score,
        b: compareProfileB.specialPreview
          ? compareProfileB.specialPreview.employeeTargetDeptScore
          : compareProfileB.roleDept.score,
      },
      { label: 'Kualitas Kerja', a: compareProfileA.workQuality, b: compareProfileB.workQuality },
      { label: 'Moral', a: compareProfileA.emp.morale, b: compareProfileB.emp.morale },
      { label: 'Rasa Happy', a: compareProfileA.happiness, b: compareProfileB.happiness },
      { label: 'Ambisi', a: compareProfileA.ambition, b: compareProfileB.ambition },
      { label: 'Omzet / Orang', a: compareProfileA.outputPerPerson, b: compareProfileB.outputPerPerson },
      { label: 'Efisiensi ROI', a: compareProfileA.roiRatio, b: compareProfileB.roiRatio },
      { label: 'Pendidikan', a: compareProfileA.educationRank, b: compareProfileB.educationRank },
      { label: 'Special Skill', a: compareProfileA.perksCount, b: compareProfileB.perksCount },
      { label: 'Lama Bergabung', a: compareProfileA.emp.tenureMonths, b: compareProfileB.emp.tenureMonths },
    ];
    if (effectiveCompareTargetSlot) {
      pairs.push({
        label: 'Skor Kesiapan Target',
        a: compareProfileA.specialPreview?.readinessScore ?? -1,
        b: compareProfileB.specialPreview?.readinessScore ?? -1,
      });
    }

    let winsA = 0;
    let winsB = 0;
    let ties = 0;
    const winningLabelsA: string[] = [];
    const winningLabelsB: string[] = [];

    for (const p of pairs) {
      if (Math.abs(p.a - p.b) < 0.0001) {
        ties += 1;
      } else if (p.a > p.b) {
        winsA += 1;
        winningLabelsA.push(p.label);
      } else {
        winsB += 1;
        winningLabelsB.push(p.label);
      }
    }

    return {
      winsA,
      winsB,
      ties,
      totalCriteria: pairs.length,
      winningLabelsA,
      winningLabelsB,
    };
  }, [compareProfileA, compareProfileB, effectiveCompareTargetSlot]);

  const rankingPositionCounts = useMemo(() => {
    const counts: Record<'all' | EmploymentClass, number> = {
      all: Object.keys(state.employees).length + (includeCeo ? 1 : 0),
      executive: 1,
      board_director: 0,
      general_manager: 0,
      division_head: 0,
      dept_head: 0,
      section_head: 0,
      staff: 0,
      non_staff: 0,
    };
    for (const emp of Object.values(state.employees)) {
      counts[emp.employmentClass] = (counts[emp.employmentClass] ?? 0) + 1;
    }
    return counts;
  }, [state.employees, includeCeo]);

  const rankedRows = useMemo<RankedRow[]>(() => {
    const rows: RankedRow[] = [];

    if (includeCeo || roleFilter === 'executive') {
      const ceoEffSkills = getCeoEffectiveSkills(state);
      const ceoEffDeptSkills = getCeoEffectiveDeptSkills(state);
      const ceoSkill = computeOverallSkill(ceoEffSkills);
      const ceoOut = Math.round(10_000_000 * getCoreSkillRevenueMultiplier(ceoSkill));
      const ceoRoi = state.ceoSalary > 0 ? ceoOut / state.ceoSalary : 0;
      rows.push({
        slotId: 'ceo',
        isCeo: true,
        name: state.ceoName,
        roleTitle: 'CEO & Ketua BOD',
        department: 'executive',
        employmentClass: 'executive',
        classLabel: 'CEO · Ketua BOD',
        educationLabel: formatMajorDisplay(state.ceoEducation, state.ceoMajor),
        major: state.ceoMajor ?? 'Manajemen Bisnis',
        careerLevel: 20,
        levelPoints: 0,
        requiredPoints: 0,
        avatarId: state.ceoAvatarId,
        avatarUrl: state.ceoAvatar,
        initials: 'CEO',
        unitCount: 1,
        overallSkill: ceoSkill,
        skills: ceoEffSkills,
        deptSkills: ceoEffDeptSkills,
        activeDeptSkillKey: 'strategi_eksekutif',
        activeDeptSkillScore: ceoEffDeptSkills.strategi_eksekutif,
        totalCompPerPerson: state.ceoSalary,
        outputPerPerson: ceoOut,
        morale: 100,
        happiness: 92,
        ambition: 95,
        workQuality: 94,
        roiRatio: ceoRoi,
        tenureMonths: state.month,
        sortValue: 0,
      });
    }

    for (const emp of Object.values(state.employees)) {
      const unitCount = getEmployeeUnitCount(emp);
      const effSkills = getEmployeeEffectiveSkills(emp);
      const effDeptSkills = getEmployeeEffectiveDeptSkills(emp);
      const roleDept = getEmployeeRoleDeptSkillScore(emp);
      const overallSkill = getEmployeeEffectiveOverallSkill(emp);
      const totalCompPerPerson = Math.round(emp.baseSalary * (1 + emp.bonusPercent / 100));
      const outputPerPerson = getEmployeePerPersonOutput(emp, state);
      const roiRatio = totalCompPerPerson > 0 ? outputPerPerson / totalCompPerPerson : 0;
      const careerLevel = getEmployeeCareerLevel(emp);
      const levelPoints = getEmployeeLevelPoints(emp);
      const requiredPoints = getRequiredLevelPoints(careerLevel);

      rows.push({
        slotId: emp.slotId,
        isCeo: false,
        employeeNumber: emp.employeeNumber,
        name: emp.name,
        roleTitle: emp.roleTitle,
        department: emp.department,
        employmentClass: emp.employmentClass,
        classLabel: getEmploymentClassLabel(emp.employmentClass),
        educationLabel: formatMajorDisplay(emp.education, emp.major),
        major: emp.major ?? '',
        careerLevel,
        levelPoints,
        requiredPoints,
        avatarId: emp.avatarId,
        avatarUrl: emp.avatarUrl,
        initials: emp.initials,
        unitCount,
        overallSkill,
        skills: effSkills,
        deptSkills: effDeptSkills,
        activeDeptSkillKey: roleDept.requiredDeptSkill,
        activeDeptSkillScore: roleDept.score,
        totalCompPerPerson,
        outputPerPerson,
        morale: emp.morale,
        happiness: getEmployeeHappiness(emp),
        ambition: getEmployeeEffectiveAmbition(emp),
        workQuality: getEmployeeEffectiveWorkQuality(emp, state),
        roiRatio,
        tenureMonths: emp.tenureMonths,
        sortValue: 0,
      });
    }

    const filtered = rows
      .filter((row) => {
        if (deptFilter !== 'all' && row.department !== deptFilter) return false;
        if (roleFilter !== 'all' && row.employmentClass !== roleFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          const numStr = row.employeeNumber
            ? formatEmployeeNumber(row.employeeNumber).toLowerCase()
            : '';
          return (
            row.name.toLowerCase().includes(q) ||
            row.roleTitle.toLowerCase().includes(q) ||
            row.classLabel.toLowerCase().includes(q) ||
            row.educationLabel.toLowerCase().includes(q) ||
            row.major.toLowerCase().includes(q) ||
            numStr.includes(q)
          );
        }
        return true;
      })
      .map((row) => {
        let sortValue = row.overallSkill;
        if (criterion === 'skill') {
          sortValue = skillMetric === 'overall' ? row.overallSkill : row.skills[skillMetric];
        } else if (criterion === 'level') {
          sortValue = row.careerLevel * 10_000 + row.levelPoints;
        } else if (criterion === 'quality') {
          sortValue = row.workQuality;
        } else if (criterion === 'happiness') {
          sortValue = row.happiness;
        } else if (criterion === 'ambition') {
          sortValue = row.ambition;
        } else if (criterion === 'salary') {
          sortValue = row.totalCompPerPerson;
        } else if (criterion === 'revenue') {
          sortValue = row.outputPerPerson;
        } else if (criterion === 'morale') {
          sortValue = row.morale;
        } else if (criterion === 'roi') {
          sortValue = row.roiRatio;
        } else if (criterion === 'tenure') {
          sortValue = row.tenureMonths;
        }
        return { ...row, sortValue };
      });

    filtered.sort((a, b) => {
      const diff = sortDesc ? b.sortValue - a.sortValue : a.sortValue - b.sortValue;
      if (Math.abs(diff) > 0.0001) return diff;
      return b.overallSkill - a.overallSkill;
    });

    return filtered;
  }, [state, includeCeo, deptFilter, roleFilter, search, criterion, skillMetric, sortDesc]);

  const formatHighlightMetric = (row: RankedRow): string => {
    if (criterion === 'skill') {
      return skillMetric === 'overall'
        ? `Skill ${row.overallSkill}/${MAX_CORE_SKILL}`
        : `${SKILL_META.find((m) => m.key === skillMetric)?.shortLabel ?? ''} ${row.skills[skillMetric]}/${MAX_CORE_SKILL}`;
    }
    if (criterion === 'level') return `Lv.${row.careerLevel}`;
    if (criterion === 'quality') return `Kualitas ${row.workQuality}%`;
    if (criterion === 'happiness') return `Happy ${row.happiness}%`;
    if (criterion === 'ambition') return `Ambisi ${row.ambition}%`;
    if (criterion === 'salary') return formatCompactIDR(row.totalCompPerPerson);
    if (criterion === 'revenue') return `+${formatCompactIDR(row.outputPerPerson)}`;
    if (criterion === 'morale') return `Moral ${row.morale}%`;
    if (criterion === 'tenure') return formatTenureDuration(row.tenureMonths);
    return `${row.roiRatio.toFixed(2)}x`;
  };

  const promotionHistory = state.promotionHistory ?? [];

  return (
    <div
      ref={panelScrollRef}
      className={`flex-1 overflow-y-auto bg-[#F3F5F4] p-4 sm:p-6 ${
        deviceMode === 'hp' ? 'pb-20' : ''
      }`}
    >
      <div className="max-w-5xl mx-auto space-y-4">
        {/* Minimalist Header + Sub-Tab Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${
                subView === 'recruit'
                  ? 'bg-sky-50 border-sky-200 text-sky-700'
                  : subView === 'demotion'
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : subView === 'compare'
                  ? 'bg-teal-50 border-teal-200 text-teal-700'
                  : 'bg-amber-50 border-amber-200 text-amber-700'
              }`}
            >
              {subView === 'recruit' ? (
                <UserPlus className="w-5 h-5" />
              ) : subView === 'demotion' ? (
                <TrendingDown className="w-5 h-5" />
              ) : subView === 'compare' ? (
                <Scale className="w-5 h-5" />
              ) : (
                <Trophy className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                {focusedRecruitSlot && subView === 'recruit'
                  ? `Rekrutmen · ${focusedRecruitSlot.roleTitle}`
                  : activeTargetSlot && (subView === 'structural' || subView === 'special')
                  ? `Naik Jabatan · ${activeTargetSlot.roleTitle}`
                  : subView === 'demotion'
                  ? `Evaluasi & Demosi Jabatan · ${formatGameMonth(state.month)}`
                  : subView === 'compare'
                  ? `Bandingkan 2 Karyawan · ${formatGameMonth(state.month)}`
                  : `Rank, Promosi & Rekrutmen · ${formatGameMonth(state.month)}`}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                Promosi: <strong className="text-emerald-700">Tanpa Batas</strong>
                {' · '}
                <span className={readyToLevelUpCount > 0 ? 'text-emerald-700 font-semibold' : ''}>
                  {readyToLevelUpCount} siap naik level
                </span>
                {' · '}
                Kuota tim <strong className="text-slate-800">{currentHeadcount}/{effectiveMaxEmployees}</strong>
                {' · '}
                {allUnlockedOpenSlots.length} posisi kosong
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto shrink-0">
            <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => {
                  onChangeSubView('ranking');
                  if (focusedRecruitSlotId) onClearRecruitFocus?.();
                  if (focusedTargetSlotId) onClearTargetFocus?.();
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  subView === 'ranking'
                    ? 'bg-amber-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                Peringkat
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeSubView('compare');
                  if (focusedRecruitSlotId) onClearRecruitFocus?.();
                  if (focusedTargetSlotId) onClearTargetFocus?.();
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  subView === 'compare'
                    ? 'bg-teal-700 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Scale className="w-3.5 h-3.5" />
                Bandingkan
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeSubView('level');
                  if (focusedRecruitSlotId) onClearRecruitFocus?.();
                  if (focusedTargetSlotId) onClearTargetFocus?.();
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  subView === 'level'
                    ? 'bg-emerald-700 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" />
                Naik Level{readyToLevelUpCount > 0 ? ` (${readyToLevelUpCount})` : ''}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (
                    focusedRecruitSlotId &&
                    focusedRecruitSlot &&
                    focusedRecruitSlot.employmentClass !== 'non_staff' &&
                    !state.employees[focusedRecruitSlotId]
                  ) {
                    setSelectedTargetSlotId(focusedRecruitSlotId);
                  }
                  onChangeSubView('structural');
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  subView === 'structural' || subView === 'special'
                    ? 'bg-indigo-700 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                Naik Jabatan ({vacantTargetSlots.length})
              </button>
              <button
                type="button"
                onClick={() => onChangeSubView('demotion')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  subView === 'demotion'
                    ? 'bg-rose-700 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <TrendingDown className="w-3.5 h-3.5" />
                Demosi{flaggedDemotionCount > 0 ? ` (${flaggedDemotionCount})` : ''}
              </button>
              <button
                type="button"
                onClick={() => onChangeSubView('recruit')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  subView === 'recruit'
                    ? 'bg-sky-700 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                Rekrutmen ({allUnlockedOpenSlots.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeSubView('history');
                  if (focusedRecruitSlotId) onClearRecruitFocus?.();
                  if (focusedTargetSlotId) onClearTargetFocus?.();
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  subView === 'history'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                Riwayat
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenLegend}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/70 text-xs font-semibold text-emerald-800 whitespace-nowrap shrink-0 cursor-pointer"
              title="Buka Legenda Warna & Syarat Level"
            >
              <BookOpen className="w-3.5 h-3.5 text-emerald-700" />
              Legenda
            </button>
          </div>
        </div>

        {/* SUBVIEW 1: MINIMALIST RANKING */}
        {subView === 'ranking' && (
          <div className="space-y-3">
            {/* Single Compact Toolbar */}
            <div className="bg-white border border-slate-200 rounded-xl p-2.5 flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[170px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama, No. karyawan, jabatan..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-600"
                />
              </div>

              <select
                value={criterion}
                onChange={(e) => setCriterion(e.target.value as RankingCriterion)}
                aria-label="Urutkan peringkat berdasarkan"
                className="px-2.5 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-emerald-600 cursor-pointer"
              >
                {CRITERION_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    Urut: {opt.label}
                  </option>
                ))}
              </select>

              {criterion === 'skill' && (
                <select
                  value={skillMetric}
                  onChange={(e) => setSkillMetric(e.target.value as 'overall' | SkillKey)}
                  aria-label="Fokus aspek skill"
                  className="px-2.5 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-emerald-600 cursor-pointer"
                >
                  <option value="overall">5 Skill (Rata-rata)</option>
                  {SKILL_META.map((sk) => (
                    <option key={sk.key} value={sk.key}>
                      {sk.shortLabel}
                    </option>
                  ))}
                </select>
              )}

              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value as 'all' | DepartmentId)}
                aria-label="Filter divisi"
                className="px-2.5 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-emerald-600 cursor-pointer"
              >
                <option value="all">Semua Divisi</option>
                <option value="executive">Board & Non-Ops</option>
                <option value="division">Plant Head & Divisi</option>
                <option value="tech">Teknologi</option>
                <option value="marketing">Pemasaran</option>
                <option value="finance">Keuangan</option>
                <option value="hr">SDM / HR</option>
                <option value="operations">Operasional</option>
                <option value="safety">Safety K3</option>
                <option value="enviro">Enviro ESG</option>
                <option value="supply_chain">Logistik</option>
              </select>

              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as 'all' | EmploymentClass)}
                aria-label="Filter posisi peringkat"
                className="px-2.5 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-emerald-600 cursor-pointer"
              >
                {RANKING_POSITION_FILTERS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label} ({rankingPositionCounts[opt.id] ?? 0})
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setSortDesc((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap cursor-pointer"
              >
                <ArrowDownUp className="w-3.5 h-3.5 text-emerald-700" />
                {sortDesc ? 'Tertinggi' : 'Terendah'}
              </button>

              <button
                type="button"
                onClick={() => setIncludeCeo((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  includeCeo
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {includeCeo ? 'CEO: Ya' : '+ CEO'}
              </button>
            </div>

            {rankedRows.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
                Tidak ada karyawan yang cocok dengan filter pencarian saat ini.
              </div>
            ) : deviceMode === 'hp' ? (
              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
                {rankedRows.map((row, idx) => {
                  const deptMeta = DEPARTMENT_META[row.department];
                  return (
                    <button
                      key={row.slotId}
                      type="button"
                      onClick={() => onInspectEmployee(row.slotId)}
                      className="w-full px-3.5 py-3 text-left flex items-center justify-between gap-2.5 hover:bg-slate-50 active:bg-slate-100 cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`font-mono text-xs font-bold tabular-nums w-6 shrink-0 ${
                            idx === 0
                              ? 'text-amber-600'
                              : idx === 1
                              ? 'text-slate-600'
                              : idx === 2
                              ? 'text-orange-700'
                              : 'text-slate-400'
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <AvatarBadge
                          name={row.name}
                          initials={row.initials}
                          avatarId={row.avatarId}
                          avatarUrl={row.avatarUrl}
                          department={row.department}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="font-display font-bold text-xs text-slate-900 truncate">
                            {row.name} {row.unitCount > 1 ? `(${row.unitCount})` : ''}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate tabular-nums">
                            {row.employeeNumber ? `${formatEmployeeNumber(row.employeeNumber)} · ` : ''}
                            {row.roleTitle} · {formatTenureDuration(row.tenureMonths)} · {row.educationLabel}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-mono text-xs font-bold tabular-nums text-emerald-700 block">
                          {formatHighlightMetric(row)}
                        </span>
                        <span className="text-[10px] text-slate-500 tabular-nums">
                          Lv.{row.careerLevel} · {DEPT_SKILL_BY_KEY[row.activeDeptSkillKey].shortLabel}{' '}
                          {row.activeDeptSkillScore}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-600">
                        <th className="py-2.5 px-4 w-12">Rank</th>
                        <th className="py-2.5 px-4">Karyawan</th>
                        <th className="py-2.5 px-4 text-right">Level</th>
                        <th className="py-2.5 px-4 text-right">Skill · Kualitas</th>
                        <th className="py-2.5 px-4 text-right">Gaji · Omzet</th>
                        <th className="py-2.5 px-4 text-right">Fokus</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {rankedRows.map((row, idx) => {
                        const deptMeta = DEPARTMENT_META[row.department];
                        return (
                          <tr
                            key={row.slotId}
                            onClick={() => onInspectEmployee(row.slotId)}
                            className="hover:bg-slate-50 transition-colors cursor-pointer"
                          >
                            <td className="py-2.5 px-4 font-mono font-bold tabular-nums">
                              <span
                                className={
                                  idx === 0
                                    ? 'text-amber-600'
                                    : idx === 1
                                    ? 'text-slate-600'
                                    : idx === 2
                                    ? 'text-orange-700'
                                    : 'text-slate-400'
                                }
                              >
                                #{idx + 1}
                              </span>
                            </td>
                            <td className="py-2.5 px-4">
                              <div className="flex items-center gap-2.5">
                                <AvatarBadge
                                  name={row.name}
                                  initials={row.initials}
                                  avatarId={row.avatarId}
                                  avatarUrl={row.avatarUrl}
                                  department={row.department}
                                  size="sm"
                                />
                                <div className="min-w-0">
                                  <p className="font-display font-semibold text-sm text-slate-900 truncate">
                                    {row.name}
                                    {row.unitCount > 1 ? ` · ${row.unitCount} org` : ''}
                                  </p>
                                  <p className="text-[11px] text-slate-500 truncate tabular-nums">
                                    {row.employeeNumber
                                      ? `${formatEmployeeNumber(row.employeeNumber)} · `
                                      : ''}
                                    {row.roleTitle} · {deptMeta.shortName} · {formatTenureDuration(row.tenureMonths)} · {row.educationLabel}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                              <span className="font-semibold text-slate-900">Lv.{row.careerLevel}</span>
                              {!row.isCeo && (
                                <span className="block text-[11px] text-slate-500">
                                  {row.levelPoints.toLocaleString('id-ID')}/
                                  {row.requiredPoints.toLocaleString('id-ID')}
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                              <span className="font-semibold text-slate-900">
                                Skill {row.overallSkill}/{MAX_CORE_SKILL} ·{' '}
                                {DEPT_SKILL_BY_KEY[row.activeDeptSkillKey].shortLabel}{' '}
                                {row.activeDeptSkillScore}
                              </span>
                              <span className="block text-[11px] text-slate-500">
                                Kualitas {row.workQuality}% · Happy {row.happiness}%
                              </span>
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                              <span className="text-emerald-700 font-semibold">
                                +{formatCompactIDR(row.outputPerPerson)}
                              </span>
                              <span className="block text-[11px] text-slate-500">
                                Gaji {formatCompactIDR(row.totalCompPerPerson)} · ROI{' '}
                                {row.roiRatio.toFixed(2)}x
                              </span>
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono font-bold tabular-nums text-emerald-700">
                              {formatHighlightMetric(row)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* SUBVIEW 2: MINIMALIST LEVEL PROMOTION */}
        {subView === 'level' && (
          <div className="space-y-3">
            {(() => {
              const readyList = levelCandidates.filter(
                ({ preview }) => preview.pointsReady && preview.eligible
              );
              if (readyList.length === 0) return null;
              const totalAdminFee = readyList.reduce((sum, item) => sum + item.preview.adminFee, 0);
              const totalSalaryRaise = readyList.reduce(
                (sum, item) => sum + item.preview.salaryRaisePerPerson * item.unitCount,
                0
              );
              return (
                <div className="bg-white border border-emerald-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <p className="font-display font-bold text-xs sm:text-sm text-slate-900">
                      {readyList.length} Karyawan Poin Penuh &amp; Siap Naik Level
                    </p>
                    <p className="text-[11px] text-slate-600 tabular-nums">
                      Total biaya pelantikan {formatCompactIDR(totalAdminFee)} · Total naik gaji{' '}
                      +{formatCompactIDR(totalSalaryRaise)}/bln
                    </p>
                  </div>
                  {onPromoteAllReadyLevels && (
                    <button
                      type="button"
                      disabled={state.cash < readyList[0].preview.adminFee}
                      onClick={onPromoteAllReadyLevels}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      Naikkan Semua Layak ({readyList.length})
                    </button>
                  )}
                </div>
              );
            })()}

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              {levelCandidates.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  Belum ada karyawan aktif untuk evaluasi kenaikan level.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                {levelCandidates.map(({ emp, unitCount, overallSkill, preview }) => {
                  const salaryRaiseTotal = preview.salaryRaisePerPerson * unitCount;
                  const canAfford = state.cash >= preview.adminFee;
                  const canPromote = preview.eligible && canAfford;

                  return (
                    <div
                      key={emp.slotId}
                      className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => onInspectEmployee(emp.slotId)}
                        className="flex items-center gap-3 min-w-0 text-left cursor-pointer group flex-1"
                      >
                        <AvatarBadge
                          name={emp.name}
                          initials={emp.initials}
                          avatarId={emp.avatarId}
                          avatarUrl={emp.avatarUrl}
                          department={emp.department}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="font-display font-bold text-sm text-slate-900 group-hover:text-emerald-700 truncate">
                              {emp.name}
                              {unitCount > 1 ? ` (${unitCount} org)` : ''}
                            </span>
                            <span className="text-[11px] text-slate-500 tabular-nums">
                              {formatEmployeeNumber(emp.employeeNumber)} · {emp.roleTitle} ·{' '}
                              {formatTenureDuration(emp.tenureMonths)}
                            </span>
                          </div>

                          {/* Compact progress row */}
                          {!preview.isMaxLevelForClass ? (
                            <div className="mt-1.5 flex items-center gap-2.5 max-w-md">
                              <span className="font-mono text-[11px] font-semibold text-slate-800 whitespace-nowrap tabular-nums">
                                Lv.{preview.currentLevel}
                                <ArrowRight className="w-3 h-3 inline mx-0.5 text-emerald-700" />
                                {preview.nextLevel}
                              </span>
                              <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    preview.pointsReady ? 'bg-emerald-600' : 'bg-slate-800'
                                  }`}
                                  style={{ width: `${preview.pointProgressPct}%` }}
                                />
                              </div>
                              <span className="font-mono text-[11px] text-slate-500 whitespace-nowrap tabular-nums">
                                {preview.currentPoints.toLocaleString('id-ID')}/
                                {preview.requiredPoints.toLocaleString('id-ID')}
                              </span>
                            </div>
                          ) : (
                            <p className="text-[11px] text-emerald-700 font-medium mt-0.5">
                              Lv.{preview.currentLevel} (Maks. jenjang)
                              {preview.nextClassLabel
                                ? ` · Siap naik jabatan ke ${preview.nextClassLabel}`
                                : ''}
                            </p>
                          )}
                        </div>
                      </button>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        {!preview.isMaxLevelForClass && (
                          <div className="text-[11px] text-slate-500 tabular-nums sm:text-right">
                            <span className="block">
                              Skill {overallSkill} · Gaji +{formatCompactIDR(salaryRaiseTotal)}
                            </span>
                            <span>
                              {preview.pointsReady
                                ? `Biaya ${formatCompactIDR(preview.adminFee)}`
                                : `+${preview.monthlyPointGain} poin/bln · ±${preview.estimatedMonthsRemaining} bln`}
                            </span>
                          </div>
                        )}

                        {preview.isMaxLevelForClass && preview.nextClassLabel ? (
                          <button
                            type="button"
                            onClick={() => onChangeSubView('structural')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            Naik Jabatan
                          </button>
                        ) : preview.pointsReady ? (
                          <button
                            type="button"
                            disabled={!canPromote}
                            title={
                              !canAfford
                                ? `Kas kurang (butuh ${formatCompactIDR(preview.adminFee)})`
                                : preview.reason
                            }
                            onClick={() => onPromoteLevel(emp.slotId)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                          >
                            <Award className="w-3.5 h-3.5" />
                            Naikkan Lv
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={preview.isMaxLevelForClass || preview.alreadyPromotedThisMonth}
                            onClick={() => onBoostLevelPoints(emp.slotId)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                          >
                            {preview.alreadyPromotedThisMonth ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Dievaluasi
                              </>
                            ) : (
                              <>
                                <TrendingUp className="w-3.5 h-3.5" />
                                +{EVALUATION_POINT_BOOST} Poin
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            </div>
          </div>
        )}

        {/* SUBVIEW 3: UNIFIED STRUCTURAL JOB PROMOTION (DIRECT & CROSS-DEPARTMENT) */}
        {(subView === 'structural' || subView === 'special') && (
          <div className="space-y-3">
            {vacantTargetSlots.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
                <p className="font-display font-semibold text-sm text-slate-900">
                  Semua Kursi Jabatan Terbuka Sudah Terisi
                </p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Naikkan level perusahaan untuk membuka kursi jabatan baru di struktur organisasi.
                </p>
                <button
                  type="button"
                  onClick={onOpenLevelModal}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Peta Level Perusahaan
                </button>
              </div>
            ) : (
              <>
                <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-semibold text-slate-700 whitespace-nowrap">
                      Kursi Tujuan:
                    </span>
                    <select
                      value={activeTargetSlotId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setSelectedTargetSlotId(nextId);
                        if (focusedRecruitSlotId) onSelectRecruitFocus?.(nextId);
                      }}
                      className="px-2.5 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-emerald-600 cursor-pointer"
                    >
                      {vacantTargetSlots.map((slot) => (
                        <option key={slot.slotId} value={slot.slotId}>
                          {getEmploymentClassLabel(slot.employmentClass)} · {slot.roleTitle}
                        </option>
                      ))}
                    </select>
                  </div>
                  {activeTargetSlot && (
                    <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-slate-500 tabular-nums">
                      <span>
                        Menampilkan kandidat 1 garis langsung
                        {REQUIRED_MIN_BY_TARGET_CLASS[activeTargetSlot.employmentClass]
                          ? ` (${REQUIRED_MIN_BY_TARGET_CLASS[activeTargetSlot.employmentClass]})`
                          : ''}{' '}
                        serta lintas departemen/jalur · Minimal kesiapan{' '}
                        <strong className="text-slate-800">{MIN_STRUCTURAL_PROMOTION_READINESS}%</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectRecruitFocus?.(activeTargetSlot.slotId);
                          onChangeSubView('recruit');
                        }}
                        className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:text-sky-800 cursor-pointer whitespace-nowrap"
                      >
                        <UserPlus className="w-3 h-3" />
                        Rekrut dari Luar
                      </button>
                      {structuralCandidates.length >= 2 && (
                        <button
                          type="button"
                          onClick={() => {
                            setCompareTargetSlotId(activeTargetSlot.slotId);
                            setCompareSlotA(structuralCandidates[0].emp.slotId);
                            setCompareSlotB(structuralCandidates[1].emp.slotId);
                            onChangeSubView('compare');
                          }}
                          className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:text-teal-800 cursor-pointer whitespace-nowrap"
                        >
                          <Scale className="w-3 h-3" />
                          Bandingkan Top 2
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {structuralCandidates.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
                    <p className="font-display font-semibold text-sm text-slate-900">
                      Belum Ada Kandidat Internal untuk {activeTargetSlot?.roleTitle}
                    </p>
                    <p className="text-xs text-slate-500 max-w-lg mx-auto">
                      Saat ini belum ada karyawan dari tingkat di bawahnya yang bisa dipromosikan ke posisi ini. Anda dapat merekrut kandidat eksternal.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (activeTargetSlot) onSelectRecruitFocus?.(activeTargetSlot.slotId);
                          onChangeSubView('recruit');
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        Rekrut Kandidat Eksternal
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
                    {structuralCandidates.map(({ emp, preview }) => {
                      const canAfford = state.cash >= preview.internalFee;
                      const canPromote = preview.eligible && canAfford;
                      const isDirect = preview.isDirectSubordinate;
                      const promoMode = isDirect ? 'regular' : 'special';
                      const targetBand = activeTargetSlot
                        ? getCareerLevelBand(activeTargetSlot.employmentClass)
                        : null;
                      const deptMeta = DEPARTMENT_META[emp.department];

                      return (
                        <div
                          key={emp.slotId}
                          className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <button
                            type="button"
                            onClick={() => onInspectEmployee(emp.slotId)}
                            className="flex items-center gap-3 min-w-0 text-left cursor-pointer group flex-1"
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
                              <p className="font-display font-bold text-sm text-slate-900 group-hover:text-emerald-700 truncate">
                                {emp.name}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate tabular-nums">
                                {formatEmployeeNumber(emp.employeeNumber)} · {emp.roleTitle}
                                {!isDirect ? ` (${deptMeta.shortName})` : ''} ·{' '}
                                {formatTenureDuration(emp.tenureMonths)} ·{' '}
                                {isDirect ? (
                                  <span className="text-emerald-700 font-semibold">1 Garis Bawah</span>
                                ) : (
                                  <span className="text-purple-700 font-semibold">
                                    {preview.adjustmentLabel}
                                  </span>
                                )}{' '}
                                · Skill {computeOverallSkill(emp.skills)}
                              </p>
                              <p className="font-mono text-[11px] tabular-nums mt-0.5">
                                <span
                                  className={
                                    preview.deptSkillQualified
                                      ? 'text-emerald-700 font-semibold'
                                      : 'text-amber-700 font-semibold'
                                  }
                                >
                                  {preview.targetDeptSkillLabel}: {preview.employeeTargetDeptScore}/
                                  {preview.minTargetDeptScore}
                                </span>
                                <span className="text-slate-400"> · </span>
                                <span
                                  className={
                                    preview.readinessScore >= MIN_STRUCTURAL_PROMOTION_READINESS
                                      ? 'text-emerald-700 font-semibold'
                                      : 'text-rose-700 font-semibold'
                                  }
                                >
                                  Kesiapan {preview.readinessScore}%
                                  {preview.readinessScore < MIN_STRUCTURAL_PROMOTION_READINESS
                                    ? ` (min. ${MIN_STRUCTURAL_PROMOTION_READINESS}%)`
                                    : ''}
                                </span>
                                {!isDirect ? (
                                  <span className="text-purple-700 font-sans font-medium">
                                    {' '}
                                    · +4 penyesuaian skill saat adjustment
                                  </span>
                                ) : (
                                  !preview.deptSkillQualified && (
                                    <span className="text-slate-500 font-sans">
                                      {' '}
                                      · Perlu Training {preview.targetDeptSkillLabel}
                                    </span>
                                  )
                                )}
                              </p>
                            </div>
                          </button>

                          <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                            <div className="text-[11px] tabular-nums sm:text-right">
                              <span
                                className={`font-mono font-bold block ${
                                  preview.isAccelerated
                                    ? 'text-amber-700'
                                    : isDirect
                                    ? 'text-emerald-700'
                                    : 'text-purple-700'
                                }`}
                              >
                                {preview.isAccelerated
                                  ? `Status Lv.${preview.currentLevel} (Acuan Lv.${targetBand?.min ?? preview.requiredLevel})`
                                  : `Memenuhi Acuan Lv.${preview.currentLevel}`}
                              </span>
                              <span className="text-slate-500">
                                {preview.isAccelerated
                                  ? `Gaji tetap ${formatCompactIDR(preview.newBaseSalary)} · ${isDirect ? 'menyusul' : 'Biaya 0'}`
                                  : `Gaji ${formatCompactIDR(preview.newBaseSalary)} · ${isDirect ? 'Biaya' : 'Biaya Adj.'} ${formatCompactIDR(preview.internalFee)}`}
                              </span>
                            </div>

                            <button
                              type="button"
                              disabled={!canPromote || !activeTargetSlot}
                              title={preview.reason}
                              onClick={() =>
                                activeTargetSlot &&
                                onPromoteStructural(emp.slotId, activeTargetSlot.slotId, promoMode)
                              }
                              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold whitespace-nowrap cursor-pointer disabled:cursor-not-allowed ${
                                isDirect
                                  ? 'bg-slate-900 hover:bg-emerald-700'
                                  : 'bg-purple-700 hover:bg-purple-800'
                              }`}
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              {preview.readinessScore < MIN_STRUCTURAL_PROMOTION_READINESS
                                ? `Min. ${MIN_STRUCTURAL_PROMOTION_READINESS}%`
                                : preview.isAccelerated
                                ? 'Isi Posisi'
                                : 'Angkat'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* SUBVIEW 4: RECRUITMENT FOR VACANT ROLES & TEAM EXPANSION */}
        {subView === 'recruit' && (
          <div className="space-y-4">
            {/* Compact Filter / Back Bar */}
            <div className="bg-white border border-slate-200 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2">
              {focusedRecruitSlot ? (
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onClearRecruitFocus?.();
                      onClearTargetFocus?.();
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Lihat Semua Posisi ({allUnlockedOpenSlots.length})
                  </button>
                  {focusedRecruitSlot.employmentClass !== 'non_staff' &&
                    !state.employees[focusedRecruitSlot.slotId] && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTargetSlotId(focusedRecruitSlot.slotId);
                          onSelectRecruitFocus?.(focusedRecruitSlot.slotId);
                          onChangeSubView('structural');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100/70 text-xs font-semibold text-indigo-800 cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        Atau Isi dari Staf (Naik Jabatan)
                      </button>
                    )}
                </div>
              ) : (
                <select
                  value={recruitDeptFilter}
                  onChange={(e) => setRecruitDeptFilter(e.target.value as 'all' | DepartmentId)}
                  aria-label="Filter divisi lowongan"
                  className="px-2.5 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-emerald-600 cursor-pointer"
                >
                  <option value="all">Semua Divisi</option>
                  <option value="executive">Board &amp; Non-Ops</option>
                  <option value="division">Plant Head &amp; Divisi</option>
                  <option value="tech">Teknologi</option>
                  <option value="marketing">Pemasaran</option>
                  <option value="finance">Keuangan</option>
                  <option value="hr">SDM / HR</option>
                  <option value="operations">Operasional</option>
                  <option value="safety">Safety K3</option>
                  <option value="enviro">Enviro ESG</option>
                  <option value="supply_chain">Logistik</option>
                </select>
              )}

              <span className="text-[11px] text-slate-500 tabular-nums px-1">
                {isAtCapacity
                  ? `Kuota Tim Penuh (${currentHeadcount}/${effectiveMaxEmployees})`
                  : `Sisa kuota: ${remainingTeamQuota} karyawan (maks. ${effectiveMaxEmployees})`}
              </span>
            </div>

            {/* Minimalist Batch Unit Expansion */}
            {filledExpandableUnits.length > 0 && (
              <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">
                    Tambah Anggota Tim Aktif (Staff &amp; Non-Staff)
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-emerald-700 tabular-nums">
                    Sisa {remainingTeamQuota} slot
                  </span>
                </div>
                <div className="divide-y divide-slate-100">
                  {filledExpandableUnits.map((emp) => {
                    const unitCount = getEmployeeUnitCount(emp);
                    const feePerPerson = getEffectiveRecruitmentFee(emp.slotId, state);
                    const deptMeta = DEPARTMENT_META[emp.department];

                    return (
                      <div
                        key={emp.slotId}
                        className="px-4 py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="font-display font-semibold text-xs sm:text-sm text-slate-900 truncate">
                            {emp.roleTitle}
                          </p>
                          <p className="text-[11px] text-slate-500 tabular-nums">
                            {deptMeta.shortName} · {unitCount} org aktif ·{' '}
                            {formatCompactIDR(feePerPerson)}/org
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {[1, 5, 10].map((qty) => {
                            const addQty = Math.min(qty, remainingTeamQuota);
                            const cost = feePerPerson * addQty;
                            const disabled = remainingTeamQuota <= 0 || state.cash < cost;
                            return (
                              <button
                                key={qty}
                                type="button"
                                disabled={disabled}
                                onClick={() => onExpandUnit(emp.slotId, qty)}
                                title={
                                  remainingTeamQuota > 0
                                    ? `Tambah ${addQty} orang (${formatCompactIDR(cost)})`
                                    : 'Kuota level penuh'
                                }
                                className="px-2.5 py-1.5 rounded-md bg-slate-900 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-mono font-semibold cursor-pointer disabled:cursor-not-allowed"
                              >
                                +{qty}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Open Slots & Candidates */}
            {sortedOpenSlots.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2.5">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                <p className="font-display font-bold text-sm text-slate-900">
                  {isAtCapacity
                    ? `Kuota Tim Penuh (${currentHeadcount}/${effectiveMaxEmployees})`
                    : 'Semua Posisi Terbuka Sudah Terisi'}
                </p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  {remainingTeamQuota > 0
                    ? 'Tambah anggota Staff & Non-Staff di atas atau naikkan level perusahaan untuk membuka jabatan baru.'
                    : nextSpec
                    ? `Naikkan perusahaan ke Level ${nextSpec.level} untuk kuota ${nextSpec.maxEmployees} karyawan.`
                    : 'Kapasitas puncak 500 karyawan telah tercapai.'}
                </p>
                {isAtCapacity && nextSpec && (
                  <button
                    type="button"
                    onClick={onOpenLevelModal}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    Naik ke Level {nextSpec.level}
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {sortedOpenSlots.map((slot) => {
                  const candidates = state.candidatesBySlot[slot.slotId] ?? [];
                  const fee = getEffectiveRecruitmentFee(slot.slotId, state);
                  const deptMeta = DEPARTMENT_META[slot.department];
                  const slotReq = getSlotDeptRequirement(slot.slotId);
                  const reqSkillMeta = DEPT_SKILL_BY_KEY[slotReq.requiredDeptSkill];

                  return (
                    <section
                      key={slot.slotId}
                      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
                    >
                      <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="font-display font-bold text-sm sm:text-base text-slate-900">
                            {slot.roleTitle}
                          </h3>
                          <p className="text-[11px] text-slate-500 tabular-nums">
                            {deptMeta.shortName} · {getEmploymentClassLabel(slot.employmentClass)} ·
                            Biaya rekrut {formatCompactIDR(fee)} ·{' '}
                            <span className="font-semibold text-slate-700">
                              Syarat: {reqSkillMeta.shortLabel} min. {slotReq.minDeptSkill}
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          {slot.employmentClass !== 'non_staff' && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedTargetSlotId(slot.slotId);
                                onSelectRecruitFocus?.(slot.slotId);
                                onChangeSubView('structural');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100/70 text-xs font-semibold text-indigo-800 whitespace-nowrap cursor-pointer"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              Isi dari Staf
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onRefreshCandidates(slot.slotId)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            Cari Lain
                          </button>
                        </div>
                      </div>

                      <div className="divide-y divide-slate-100">
                        {candidates.map((cand) => {
                          const canAfford = state.cash >= fee;
                          const deptFit = evaluateCandidateDeptFit(cand, slot.slotId);
                          const disabled = isAtCapacity || !canAfford || !deptFit.isQualified;
                          const scaledEstRevenue = Math.round(
                            cand.estimatedRevenue * levelSpec.marketMultiplier
                          );
                          const candDeptSkills = cand.deptSkills ?? createEmptyDeptSkills(40);
                          const isSkillsOpen = Boolean(expandedCandidateSkills[cand.id]);

                          const fitLabel = !deptFit.isQualified
                            ? 'Beda Jurusan · Skill Kurang (Gk Masuk)'
                            : deptFit.majorAlignment === 'mismatch'
                            ? 'Lintas Jurusan · Terlatih & Memenuhi'
                            : 'Jurusan Sesuai · Memenuhi';
                          const fitClass = !deptFit.isQualified
                            ? 'text-red-700 font-semibold'
                            : deptFit.majorAlignment === 'mismatch'
                            ? 'text-sky-700 font-semibold'
                            : 'text-emerald-700 font-semibold';

                          return (
                            <div key={cand.id} className="px-4 py-3 space-y-2.5">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="flex items-start gap-3 min-w-0">
                                  <AvatarBadge
                                    name={cand.name}
                                    initials={cand.initials}
                                    avatarId={cand.avatarId}
                                    avatarUrl={cand.avatarUrl}
                                    department={cand.department}
                                    size="sm"
                                  />
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-x-2">
                                      <span className="font-display font-bold text-sm text-slate-900">
                                        {cand.name}
                                      </span>
                                      <span className="text-[11px] font-medium text-slate-700 tabular-nums">
                                        {formatMajorDisplay(cand.education, cand.major)}
                                      </span>
                                      <span className="text-[11px] text-slate-500 tabular-nums">
                                        · {cand.experienceYears} thn · {cand.trait.label}
                                      </span>
                                    </div>
                                    <p className="font-mono text-[11px] text-slate-500 tabular-nums mt-0.5">
                                      Umum {cand.skill}/{MAX_CORE_SKILL} (C:{cand.skills.kecerdasan} M:
                                      {cand.skills.manajerial} K:{cand.skills.komunikasi} T:
                                      {cand.skills.teknis} D:{cand.skills.disiplin})
                                    </p>
                                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] mt-0.5 tabular-nums">
                                      <span className="font-mono font-semibold text-slate-800">
                                        {reqSkillMeta.shortLabel}:{' '}
                                        <span
                                          className={
                                            deptFit.isQualified
                                              ? 'text-emerald-700'
                                              : 'text-red-700'
                                          }
                                        >
                                          {deptFit.currentScore}
                                        </span>
                                        /{deptFit.minRequired}
                                      </span>
                                      <span className={fitClass}>· {fitLabel}</span>
                                      <button
                                        type="button"
                                        onClick={() => toggleCandidateSkills(cand.id)}
                                        className="inline-flex items-center gap-0.5 font-medium text-slate-600 hover:text-slate-900 underline underline-offset-2 cursor-pointer"
                                      >
                                        {isSkillsOpen ? 'Tutup 10 Skill Dept.' : '10 Skill Dept.'}
                                        {isSkillsOpen ? (
                                          <ChevronUp className="w-3 h-3" />
                                        ) : (
                                          <ChevronDown className="w-3 h-3" />
                                        )}
                                      </button>
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                                  <div className="text-[11px] tabular-nums sm:text-right">
                                    <span className="block text-slate-700 font-medium">
                                      Gaji {formatCompactIDR(cand.expectedSalary)}/bln
                                    </span>
                                    <span className="block font-mono font-semibold text-emerald-700">
                                      Omzet +{formatCompactIDR(scaledEstRevenue)}/bln
                                    </span>
                                  </div>

                                  <button
                                    type="button"
                                    disabled={disabled}
                                    onClick={() => onHireCandidate({ ...cand, recruitmentFee: fee })}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs font-semibold whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                                  >
                                    {!deptFit.isQualified ? (
                                      <>
                                        <AlertCircle className="w-3.5 h-3.5 text-red-600" />
                                        Tidak Masuk
                                      </>
                                    ) : (
                                      <>
                                        <UserPlus className="w-3.5 h-3.5" />
                                        {canAfford ? `Rekrut (${formatCompactIDR(fee)})` : 'Kas Kurang'}
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>

                              {isSkillsOpen && (
                                <div className="pt-2 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-5 gap-x-3 gap-y-1.5 text-[11px] tabular-nums">
                                  {DEPT_SKILL_META.map((meta) => {
                                    const score = candDeptSkills[meta.key] ?? 40;
                                    const isReq = meta.key === deptFit.requiredDeptSkill;
                                    return (
                                      <div
                                        key={meta.key}
                                        className={`flex items-center justify-between gap-1.5 py-0.5 ${
                                          isReq ? 'font-bold text-slate-900' : 'text-slate-600'
                                        }`}
                                      >
                                        <span className="truncate">
                                          {isReq ? `* ${meta.shortLabel}` : meta.shortLabel}
                                        </span>
                                        <span
                                          className={`font-mono ${
                                            isReq
                                              ? score >= deptFit.minRequired
                                                ? 'text-emerald-700'
                                                : 'text-red-700'
                                              : 'text-slate-800'
                                          }`}
                                        >
                                          {score}
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* SUBVIEW 4B: DEMOTION & REPLACEMENT */}
        {subView === 'demotion' && (
          <div className="space-y-3">
            <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    Evaluasi Kinerja Pimpinan &amp; Demosi Posisi
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                    Pimpinan ditandai <span className="font-semibold text-red-700">Kritis</span> jika skor gabungan &lt; 60 atau ada 2+ indikator di bawah standar, dan <span className="font-semibold text-amber-700">Perlu Perhatian</span> jika skor &lt; 72 atau ada 1 indikator di bawah standar.
                  </p>
                </div>
                {focusedDemoteSlotId && (
                  <button
                    type="button"
                    onClick={() => onClearDemoteFocus?.()}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 whitespace-nowrap cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Tampilkan Urutan Default
                  </button>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 pt-1.5 border-t border-slate-100 tabular-nums">
                <span>
                  Bermasalah:{' '}
                  <strong className={flaggedDemotionCount > 0 ? 'text-red-700' : 'text-emerald-700'}>
                    {flaggedDemotionCount}
                  </strong>
                </span>
                <span>
                  Sehat:{' '}
                  <strong className="text-emerald-700">
                    {demotionAssessments.length - flaggedDemotionCount}
                  </strong>
                </span>
                <span className="text-slate-400">
                  · Indikator standar: Kualitas ≥65%, Moral ≥55%, Happy ≥55%, Efektivitas ≥85%, Skill Dept. sesuai jabatan
                </span>
              </div>
            </div>

            {demotionAssessments.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2">
                <p className="font-display font-semibold text-sm text-slate-900">
                  Belum Ada Pimpinan yang Bisa Didemosikan
                </p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Demosi tersedia untuk jabatan di atas Non-Staff yang memiliki bawahan langsung atau posisi kosong di bawahnya.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {demotionAssessments.map((assess) => {
                  const emp = assess.emp;
                  const deptMeta = DEPARTMENT_META[emp.department];
                  const isFocused = focusedDemoteSlotId === emp.slotId;
                  const defaultOption =
                    assess.directReplacements.length > 0
                      ? `sub:${assess.directReplacements[0].emp.slotId}`
                      : assess.vacantLowerSlots.length > 0
                      ? `vacant:${assess.vacantLowerSlots[0].slotId}`
                      : '';
                  const chosenOption = selectedDemoteAction[emp.slotId] ?? defaultOption;
                  const isSubSwap = chosenOption.startsWith('sub:');
                  const targetLowerSlotId = chosenOption.replace(/^(sub:|vacant:)/, '');
                  const replacementEmp = isSubSwap
                    ? assess.directReplacements.find((r) => r.emp.slotId === targetLowerSlotId)?.emp ??
                      null
                    : null;
                  const levelStateKey = `${emp.slotId}::${targetLowerSlotId}`;
                  const basePreview = targetLowerSlotId
                    ? getDemotionPreview(emp, targetLowerSlotId, replacementEmp, state)
                    : null;
                  const levelOptions = basePreview
                    ? Array.from(
                        { length: basePreview.lowerBand.max - basePreview.lowerBand.min + 1 },
                        (_, idx) => basePreview.lowerBand.max - idx
                      )
                    : [];
                  const chosenTargetLevel = basePreview
                    ? selectedDemoteLevel[levelStateKey] ?? basePreview.managerNewLevel
                    : undefined;
                  const preview = targetLowerSlotId
                    ? getDemotionPreview(
                        emp,
                        targetLowerSlotId,
                        replacementEmp,
                        state,
                        chosenTargetLevel
                      )
                    : null;

                  const statusLabel =
                    assess.status === 'kritis'
                      ? 'Perlu Demosi · Kinerja Kritis'
                      : assess.status === 'peringatan'
                      ? 'Perlu Evaluasi · Kinerja Menurun'
                      : 'Kinerja Sehat · Tidak Perlu Demosi';
                  const statusClass =
                    assess.status === 'kritis'
                      ? 'text-red-700 font-semibold'
                      : assess.status === 'peringatan'
                      ? 'text-amber-700 font-semibold'
                      : 'text-emerald-700 font-semibold';

                  return (
                    <div
                      key={emp.slotId}
                      className={`bg-white border rounded-xl p-4 space-y-3 ${
                        isFocused
                          ? 'border-rose-400 ring-1 ring-rose-200'
                          : assess.status === 'kritis'
                          ? 'border-red-200'
                          : assess.status === 'peringatan'
                          ? 'border-amber-200'
                          : 'border-slate-200'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => onInspectEmployee(emp.slotId)}
                          className="flex items-start gap-3 min-w-0 text-left cursor-pointer group flex-1"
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
                            <div className="flex flex-wrap items-center gap-x-2">
                              <span className="font-display font-bold text-sm text-slate-900 group-hover:text-rose-700 truncate">
                                {emp.name}
                              </span>
                              <span className="text-[11px] text-slate-500 tabular-nums">
                                {formatEmployeeNumber(emp.employeeNumber)} · {emp.roleTitle} ·{' '}
                                {deptMeta.shortName} · Lv.{getEmployeeCareerLevel(emp)} ·{' '}
                                {formatTenureDuration(emp.tenureMonths)}
                              </span>
                            </div>
                            <p className="text-[11px] mt-0.5 tabular-nums">
                              <span className={statusClass}>{statusLabel}</span>
                              <span className="text-slate-500">
                                {' '}
                                · Skor Kinerja Gabungan: <strong className="text-slate-800">{assess.performanceScore}/100</strong>
                              </span>
                            </p>
                          </div>
                        </button>
                      </div>

                      {/* 5-Indicator Breakdown: Nilai vs Standar */}
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {assess.metrics.map((m) => (
                          <div
                            key={m.key}
                            className={`rounded-lg border px-2.5 py-1.5 text-[11px] tabular-nums ${
                              m.passed
                                ? 'bg-slate-50/70 border-slate-200/80'
                                : 'bg-rose-50 border-rose-200'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1 text-[10px]">
                              <span className={m.passed ? 'text-slate-500' : 'text-rose-700 font-semibold'}>
                                {m.label}
                              </span>
                              {m.passed ? (
                                <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                              ) : (
                                <AlertCircle className="w-3 h-3 text-rose-600 shrink-0" />
                              )}
                            </div>
                            <p
                              className={`font-mono font-bold text-xs mt-0.5 ${
                                m.passed ? 'text-slate-900' : 'text-rose-700'
                              }`}
                            >
                              {m.valueLabel}
                              <span className="font-sans font-normal text-[10px] text-slate-500 ml-1">
                                ({m.targetLabel})
                              </span>
                            </p>
                          </div>
                        ))}
                      </div>

                      {/* Explicit Reason Box */}
                      {assess.poorReasons.length > 0 ? (
                        <div
                          className={`rounded-lg border px-3 py-2 text-[11px] leading-relaxed ${
                            assess.status === 'kritis'
                              ? 'bg-red-50 border-red-200 text-red-800'
                              : 'bg-amber-50 border-amber-200 text-amber-800'
                          }`}
                        >
                          <span className="font-semibold">
                            Alasan {assess.status === 'kritis' ? 'Disarankan Demosi' : 'Perlu Evaluasi'} ({assess.poorReasons.length}):
                          </span>{' '}
                          {assess.poorReasons.join(' · ')}.
                        </div>
                      ) : (
                        <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[11px] text-emerald-800">
                          Semua indikator memenuhi standar jabatan — tidak ada alasan kinerja untuk mendemosikan {emp.name}.
                        </div>
                      )}

                      <div className="pt-2.5 border-t border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="grid grid-cols-1 sm:grid-cols-[1fr_180px] gap-2">
                            <div className="min-w-0 space-y-1">
                              <label className="block text-[11px] font-semibold text-slate-700">
                                {isSubSwap
                                  ? 'Pilih Bawahan Pengganti (Tukar Posisi):'
                                  : 'Pilih Posisi Tujuan Demosi:'}
                              </label>
                              <select
                                value={chosenOption}
                                onChange={(e) =>
                                  setSelectedDemoteAction((prev) => ({
                                    ...prev,
                                    [emp.slotId]: e.target.value,
                                  }))
                                }
                                className="w-full px-2.5 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-rose-600 cursor-pointer"
                              >
                                {assess.directReplacements.map((rep) => (
                                  <option key={`sub:${rep.emp.slotId}`} value={`sub:${rep.emp.slotId}`}>
                                    Gantikan dengan {rep.emp.name} ({rep.emp.roleTitle} · Kinerja{' '}
                                    {rep.performanceScore}/100 · {assess.deptSkillLabel}{' '}
                                    {rep.deptSkillScore}/{rep.minDeptSkill})
                                  </option>
                                ))}
                                {assess.vacantLowerSlots.map((slot) => (
                                  <option key={`vacant:${slot.slotId}`} value={`vacant:${slot.slotId}`}>
                                    Turunkan ke Slot Kosong: {slot.roleTitle} (
                                    {getEmploymentClassLabel(slot.employmentClass)})
                                  </option>
                                ))}
                              </select>
                            </div>

                            {preview && levelOptions.length > 0 && (
                              <div className="space-y-1">
                                <label className="block text-[11px] font-semibold text-slate-700">
                                  Level Jabatan Tujuan:
                                </label>
                                <select
                                  value={preview.managerNewLevel}
                                  onChange={(e) =>
                                    setSelectedDemoteLevel((prev) => ({
                                      ...prev,
                                      [levelStateKey]: Number(e.target.value),
                                    }))
                                  }
                                  className="w-full px-2.5 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-rose-600 tabular-nums cursor-pointer"
                                >
                                  {levelOptions.map((lvl) => {
                                    const lvlPreview = getDemotionPreview(
                                      emp,
                                      targetLowerSlotId,
                                      replacementEmp,
                                      state,
                                      lvl
                                    );
                                    return (
                                      <option key={lvl} value={lvl}>
                                        Lv. {lvl}
                                        {lvl === preview.lowerBand.max ? ' (Maks)' : lvl === preview.lowerBand.min ? ' (Dasar)' : ''}
                                        {lvlPreview ? ` · ${formatCompactIDR(lvlPreview.managerNewSalary)}` : ''}
                                      </option>
                                    );
                                  })}
                                </select>
                              </div>
                            )}
                          </div>

                          {preview && (
                            <p className="text-[11px] text-slate-500 tabular-nums">
                              {emp.name}: turun ke {preview.lowerSlot.roleTitle} (Lv.
                              {preview.managerOldLevel} → Lv.{preview.managerNewLevel}, gaji{' '}
                              {formatCompactIDR(preview.managerOldSalary)} →{' '}
                              {formatCompactIDR(preview.managerNewSalary)}).{' '}
                              {replacementEmp && preview.replacementPreview
                                ? `${replacementEmp.name} naik ke ${emp.roleTitle} (gaji ${formatCompactIDR(
                                    preview.replacementPreview.newBaseSalary
                                  )}).`
                                : ''}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={!targetLowerSlotId}
                          onClick={() =>
                            targetLowerSlotId &&
                            onDemoteEmployee(
                              emp.slotId,
                              targetLowerSlotId,
                              isSubSwap ? targetLowerSlotId : null,
                              preview?.managerNewLevel
                            )
                          }
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-700 hover:bg-rose-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <TrendingDown className="w-3.5 h-3.5" />
                          {isSubSwap ? 'Demosi & Gantikan' : 'Turunkan Posisi'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* SUBVIEW: BANDINGKAN 2 KARYAWAN */}
        {subView === 'compare' && (
          <div className="space-y-3">
            {compareEmployeeOptions.length < 2 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2">
                <p className="font-display font-semibold text-sm text-slate-900">
                  Minimal Butuh 2 Karyawan Aktif
                </p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Rekrut minimal 2 karyawan terlebih dahulu untuk membandingkan kelayakan promosi antar kandidat.
                </p>
              </div>
            ) : (
              <>
                {/* Selector Bar: Target Posisi + Karyawan A vs Karyawan B */}
                <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                    <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
                      <label className="text-xs font-semibold text-slate-700 whitespace-nowrap">
                        Pertimbangan Promosi ke:
                      </label>
                      <select
                        value={effectiveCompareTargetSlot?.slotId ?? ''}
                        onChange={(e) => setCompareTargetSlotId(e.target.value)}
                        aria-label="Target posisi promosi perbandingan"
                        className="px-2.5 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700 cursor-pointer max-w-full"
                      >
                        <option value="">Perbandingan Umum (Tanpa Target Posisi)</option>
                        {vacantTargetSlots.map((slot) => (
                          <option key={slot.slotId} value={slot.slotId}>
                            {getEmploymentClassLabel(slot.employmentClass)} · {slot.roleTitle}
                          </option>
                        ))}
                      </select>
                    </div>
                    {effectiveCompareTargetSlot && (
                      <button
                        type="button"
                        onClick={() => {
                          const rankedForSlot = Object.values(state.employees)
                            .map((emp) => ({
                              emp,
                              preview: getStructuralPromotionPreview(
                                emp,
                                effectiveCompareTargetSlot.slotId,
                                state,
                                'special'
                              ),
                            }))
                            .filter(
                              (item): item is { emp: Employee; preview: NonNullable<typeof item.preview> } =>
                                item.preview !== null
                            )
                            .sort((x, y) => {
                              if (x.preview.isDirectSubordinate !== y.preview.isDirectSubordinate) {
                                return x.preview.isDirectSubordinate ? -1 : 1;
                              }
                              return y.preview.readinessScore - x.preview.readinessScore;
                            });
                          if (rankedForSlot[0]) setCompareSlotA(rankedForSlot[0].emp.slotId);
                          if (rankedForSlot[1]) setCompareSlotB(rankedForSlot[1].emp.slotId);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-teal-200 bg-teal-50/70 hover:bg-teal-100/70 text-xs font-semibold text-teal-800 whitespace-nowrap cursor-pointer shrink-0"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        Pilih Top 2 Kandidat
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-end gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Kandidat A
                      </label>
                      <select
                        value={resolvedCompareSlotA}
                        onChange={(e) => setCompareSlotA(e.target.value)}
                        aria-label="Pilih karyawan pertama"
                        className="w-full px-2.5 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700 cursor-pointer"
                      >
                        {compareEmployeeOptions.map((emp) => (
                          <option key={emp.slotId} value={emp.slotId}>
                            {formatEmployeeNumber(emp.employeeNumber)} · {emp.name} ({emp.roleTitle} · Lv.
                            {getEmployeeCareerLevel(emp)})
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setCompareSlotA(resolvedCompareSlotB);
                        setCompareSlotB(resolvedCompareSlotA);
                      }}
                      title="Tukar posisi Kandidat A dan B"
                      className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer shrink-0"
                    >
                      <ArrowDownUp className="w-3.5 h-3.5 text-teal-700" />
                      Tukar
                    </button>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Kandidat B
                      </label>
                      <select
                        value={resolvedCompareSlotB}
                        onChange={(e) => setCompareSlotB(e.target.value)}
                        aria-label="Pilih karyawan kedua"
                        className="w-full px-2.5 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700 cursor-pointer"
                      >
                        {compareEmployeeOptions.map((emp) => (
                          <option key={emp.slotId} value={emp.slotId}>
                            {formatEmployeeNumber(emp.employeeNumber)} · {emp.name} ({emp.roleTitle} · Lv.
                            {getEmployeeCareerLevel(emp)})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {compareProfileA && compareProfileB && (
                  <>
                    {/* Verdict Banner */}
                    {compareSummary && (
                      <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-display font-bold text-sm text-slate-900">
                            {compareSummary.winsA === compareSummary.winsB
                              ? `Berimbang (${compareSummary.winsA} vs ${compareSummary.winsB} aspek)`
                              : compareSummary.winsA > compareSummary.winsB
                              ? `${compareProfileA.emp.name} unggul di ${compareSummary.winsA} dari ${compareSummary.totalCriteria} aspek`
                              : `${compareProfileB.emp.name} unggul di ${compareSummary.winsB} dari ${compareSummary.totalCriteria} aspek`}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                            {compareProfileA.emp.name}: {compareSummary.winsA} unggul
                            {compareSummary.winningLabelsA.length > 0
                              ? ` (${compareSummary.winningLabelsA.slice(0, 4).join(', ')}${
                                  compareSummary.winningLabelsA.length > 4 ? ', ...' : ''
                                })`
                              : ''}
                            {' · '}
                            {compareProfileB.emp.name}: {compareSummary.winsB} unggul
                            {compareSummary.winningLabelsB.length > 0
                              ? ` (${compareSummary.winningLabelsB.slice(0, 4).join(', ')}${
                                  compareSummary.winningLabelsB.length > 4 ? ', ...' : ''
                                })`
                              : ''}
                            {compareSummary.ties > 0 ? ` · ${compareSummary.ties} seri` : ''}
                          </p>
                        </div>
                        <div className="font-mono text-xs font-bold tabular-nums shrink-0 text-teal-700">
                          Skor Aspek {compareSummary.winsA} : {compareSummary.winsB}
                        </div>
                      </div>
                    )}

                    {/* Candidate Profile Cards + Direct Promotion Actions */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {[compareProfileA, compareProfileB].map((prof, sideIdx) => {
                        const deptMeta = DEPARTMENT_META[prof.emp.department];
                        const preview = prof.specialPreview;
                        const canPromoteHere =
                          Boolean(effectiveCompareTargetSlot) &&
                          Boolean(preview?.eligible) &&
                          state.cash >= (preview?.internalFee ?? 0);
                        const isDirect = Boolean(preview?.isDirectSubordinate);

                        return (
                          <div
                            key={`${sideIdx}-${prof.emp.slotId}`}
                            className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3"
                          >
                            <div className="flex items-start justify-between gap-2.5">
                              <button
                                type="button"
                                onClick={() => onInspectEmployee(prof.emp.slotId)}
                                className="flex items-center gap-3 min-w-0 text-left cursor-pointer group flex-1"
                              >
                                <AvatarBadge
                                  name={prof.emp.name}
                                  initials={prof.emp.initials}
                                  avatarId={prof.emp.avatarId}
                                  avatarUrl={prof.emp.avatarUrl}
                                  department={prof.emp.department}
                                  size="md"
                                />
                                <div className="min-w-0">
                                  <span className="text-[11px] font-semibold text-teal-700 block">
                                    Kandidat {sideIdx === 0 ? 'A' : 'B'} ·{' '}
                                    {formatEmployeeNumber(prof.emp.employeeNumber)}
                                  </span>
                                  <p className="font-display font-bold text-sm text-slate-900 group-hover:text-teal-700 truncate">
                                    {prof.emp.name}
                                    {prof.unitCount > 1 ? ` (${prof.unitCount} org)` : ''}
                                  </p>
                                  <p className="text-[11px] text-slate-500 truncate tabular-nums">
                                    {prof.emp.roleTitle} · {deptMeta.shortName} ·{' '}
                                    {formatTenureDuration(prof.emp.tenureMonths)}
                                  </p>
                                </div>
                              </button>
                              <span className="font-mono text-xs font-bold text-slate-900 tabular-nums shrink-0">
                                Lv.{prof.careerLevel}
                              </span>
                            </div>

                            <div className="text-[11px] text-slate-600 space-y-1 border-t border-slate-100 pt-2.5 tabular-nums">
                              <p className="truncate">
                                Pendidikan: <strong className="text-slate-900">{prof.educationLabel}</strong>
                                {prof.emp.trait ? ` · Sifat: ${prof.emp.trait.label}` : ''}
                              </p>
                              {effectiveCompareTargetSlot && (
                                <p>
                                  {preview ? (
                                    <span
                                      className={
                                        preview.readinessScore < MIN_STRUCTURAL_PROMOTION_READINESS
                                          ? 'text-rose-700 font-semibold'
                                          : isDirect
                                          ? 'text-emerald-700 font-semibold'
                                          : 'text-purple-700 font-semibold'
                                      }
                                    >
                                      {isDirect
                                        ? 'Jalur 1 Garis Bawah (Promosi Reguler)'
                                        : preview.adjustmentLabel}{' '}
                                      · Kesiapan {preview.readinessScore}%
                                      {preview.readinessScore < MIN_STRUCTURAL_PROMOTION_READINESS
                                        ? ` (min. ${MIN_STRUCTURAL_PROMOTION_READINESS}%)`
                                        : ''}
                                    </span>
                                  ) : (
                                    <span className="text-slate-500">
                                      Posisi saat ini setara atau lebih tinggi dari {effectiveCompareTargetSlot.roleTitle}
                                    </span>
                                  )}
                                </p>
                              )}
                            </div>

                            {effectiveCompareTargetSlot && preview && (
                              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                                <span className="text-[11px] text-slate-500 tabular-nums">
                                  Biaya{' '}
                                  <strong className="text-slate-800">
                                    {formatCompactIDR(preview.internalFee)}
                                  </strong>{' '}
                                  · Gaji {formatCompactIDR(preview.newBaseSalary)}
                                </span>
                                <button
                                  type="button"
                                  disabled={!canPromoteHere}
                                  title={preview.reason}
                                  onClick={() =>
                                    onPromoteStructural(
                                      prof.emp.slotId,
                                      effectiveCompareTargetSlot.slotId,
                                      isDirect ? 'regular' : 'special'
                                    )
                                  }
                                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-white text-xs font-semibold whitespace-nowrap cursor-pointer disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed ${
                                    isDirect
                                      ? 'bg-slate-900 hover:bg-emerald-700'
                                      : 'bg-purple-700 hover:bg-purple-800'
                                  }`}
                                >
                                  <UserCheck className="w-3.5 h-3.5" />
                                  {preview.readinessScore < MIN_STRUCTURAL_PROMOTION_READINESS
                                    ? `Min. ${MIN_STRUCTURAL_PROMOTION_READINESS}%`
                                    : isDirect
                                    ? 'Angkat'
                                    : 'Angkat (Lintas)'}
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Side-by-Side Comparison Metrics Table */}
                    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                      <div className="grid grid-cols-[1.2fr_1fr_1fr] bg-slate-50/80 border-b border-slate-200 px-4 py-2.5 text-[11px] font-semibold text-slate-600">
                        <span>Aspek Penilaian</span>
                        <span className="text-right truncate">{compareProfileA.emp.name}</span>
                        <span className="text-right truncate">{compareProfileB.emp.name}</span>
                      </div>

                      <div className="divide-y divide-slate-100 text-xs tabular-nums">
                        {(() => {
                          const rows: {
                            group?: string;
                            label: string;
                            valA: number;
                            valB: number;
                            displayA: string;
                            displayB: string;
                            higherIsBetter?: boolean;
                          }[] = [
                            {
                              group: 'Kesiapan & Jenjang Karier',
                              label: 'Level Karier',
                              valA: compareProfileA.careerLevel,
                              valB: compareProfileB.careerLevel,
                              displayA: `Lv.${compareProfileA.careerLevel}`,
                              displayB: `Lv.${compareProfileB.careerLevel}`,
                            },
                            {
                              label: 'Lama Bergabung di Perusahaan',
                              valA: compareProfileA.emp.tenureMonths,
                              valB: compareProfileB.emp.tenureMonths,
                              displayA: formatTenureDuration(compareProfileA.emp.tenureMonths),
                              displayB: formatTenureDuration(compareProfileB.emp.tenureMonths),
                            },
                            {
                              label: 'Poin Menuju Naik Level',
                              valA:
                                compareProfileA.requiredPoints > 0
                                  ? compareProfileA.levelPoints / compareProfileA.requiredPoints
                                  : 1,
                              valB:
                                compareProfileB.requiredPoints > 0
                                  ? compareProfileB.levelPoints / compareProfileB.requiredPoints
                                  : 1,
                              displayA:
                                compareProfileA.requiredPoints > 0
                                  ? `${compareProfileA.levelPoints}/${compareProfileA.requiredPoints}`
                                  : 'Maks.',
                              displayB:
                                compareProfileB.requiredPoints > 0
                                  ? `${compareProfileB.levelPoints}/${compareProfileB.requiredPoints}`
                                  : 'Maks.',
                            },
                            ...(effectiveCompareTargetSlot
                              ? [
                                  {
                                    label: `Skor ${
                                      DEPT_SKILL_BY_KEY[getSlotDeptRequirement(effectiveCompareTargetSlot.slotId).requiredDeptSkill].shortLabel
                                    } (Syarat ${getSlotDeptRequirement(effectiveCompareTargetSlot.slotId).minDeptSkill})`,
                                    valA:
                                      compareProfileA.effDeptSkills[
                                        getSlotDeptRequirement(effectiveCompareTargetSlot.slotId).requiredDeptSkill
                                      ],
                                    valB:
                                      compareProfileB.effDeptSkills[
                                        getSlotDeptRequirement(effectiveCompareTargetSlot.slotId).requiredDeptSkill
                                      ],
                                    displayA: `${
                                      compareProfileA.effDeptSkills[
                                        getSlotDeptRequirement(effectiveCompareTargetSlot.slotId).requiredDeptSkill
                                      ]
                                    }/100`,
                                    displayB: `${
                                      compareProfileB.effDeptSkills[
                                        getSlotDeptRequirement(effectiveCompareTargetSlot.slotId).requiredDeptSkill
                                      ]
                                    }/100`,
                                  },
                                  {
                                    label: 'Skor Kesiapan Target',
                                    valA: compareProfileA.specialPreview?.readinessScore ?? -1,
                                    valB: compareProfileB.specialPreview?.readinessScore ?? -1,
                                    displayA: compareProfileA.specialPreview
                                      ? `${compareProfileA.specialPreview.readinessScore}/100`
                                      : 'N/A',
                                    displayB: compareProfileB.specialPreview
                                      ? `${compareProfileB.specialPreview.readinessScore}/100`
                                      : 'N/A',
                                  },
                                ]
                              : [
                                  {
                                    label: 'Skill Departemen Utama',
                                    valA: compareProfileA.roleDept.score,
                                    valB: compareProfileB.roleDept.score,
                                    displayA: `${DEPT_SKILL_BY_KEY[compareProfileA.roleDept.requiredDeptSkill].shortLabel} ${compareProfileA.roleDept.score}`,
                                    displayB: `${DEPT_SKILL_BY_KEY[compareProfileB.roleDept.requiredDeptSkill].shortLabel} ${compareProfileB.roleDept.score}`,
                                  },
                                ]),
                            {
                              group: '5 Skill Inti',
                              label: 'Rata-rata 5 Skill',
                              valA: compareProfileA.overallSkill,
                              valB: compareProfileB.overallSkill,
                              displayA: `${compareProfileA.overallSkill}/${MAX_CORE_SKILL}`,
                              displayB: `${compareProfileB.overallSkill}/${MAX_CORE_SKILL}`,
                            },
                            ...SKILL_META.map((sk) => ({
                              label: sk.label,
                              valA: compareProfileA.effSkills[sk.key],
                              valB: compareProfileB.effSkills[sk.key],
                              displayA: `${compareProfileA.effSkills[sk.key]}`,
                              displayB: `${compareProfileB.effSkills[sk.key]}`,
                            })),
                            {
                              group: 'Kinerja, Vital & Kompetensi',
                              label: 'Kualitas Kerja',
                              valA: compareProfileA.workQuality,
                              valB: compareProfileB.workQuality,
                              displayA: `${compareProfileA.workQuality}%`,
                              displayB: `${compareProfileB.workQuality}%`,
                            },
                            {
                              label: 'Moral Kerja',
                              valA: compareProfileA.emp.morale,
                              valB: compareProfileB.emp.morale,
                              displayA: `${compareProfileA.emp.morale}%`,
                              displayB: `${compareProfileB.emp.morale}%`,
                            },
                            {
                              label: 'Rasa Happy',
                              valA: compareProfileA.happiness,
                              valB: compareProfileB.happiness,
                              displayA: `${compareProfileA.happiness}%`,
                              displayB: `${compareProfileB.happiness}%`,
                            },
                            {
                              label: 'Ambisi Kerja',
                              valA: compareProfileA.ambition,
                              valB: compareProfileB.ambition,
                              displayA: `${compareProfileA.ambition}%`,
                              displayB: `${compareProfileB.ambition}%`,
                            },
                            {
                              label: 'Tingkat Pendidikan',
                              valA: compareProfileA.educationRank,
                              valB: compareProfileB.educationRank,
                              displayA: compareProfileA.emp.education.replace('_', '/'),
                              displayB: compareProfileB.emp.education.replace('_', '/'),
                            },
                            {
                              label: 'Special Skill & Item',
                              valA: compareProfileA.perksCount,
                              valB: compareProfileB.perksCount,
                              displayA: `${compareProfileA.perksCount} item`,
                              displayB: `${compareProfileB.perksCount} item`,
                            },
                            {
                              group: 'Kontribusi & Kompensasi',
                              label: 'Omzet / Orang / Bln',
                              valA: compareProfileA.outputPerPerson,
                              valB: compareProfileB.outputPerPerson,
                              displayA: formatCompactIDR(compareProfileA.outputPerPerson),
                              displayB: formatCompactIDR(compareProfileB.outputPerPerson),
                            },
                            {
                              label: 'Gaji + Bonus / Orang',
                              valA: compareProfileA.totalCompPerPerson,
                              valB: compareProfileB.totalCompPerPerson,
                              displayA: formatCompactIDR(compareProfileA.totalCompPerPerson),
                              displayB: formatCompactIDR(compareProfileB.totalCompPerPerson),
                              higherIsBetter: false,
                            },
                            {
                              label: 'Efisiensi ROI',
                              valA: compareProfileA.roiRatio,
                              valB: compareProfileB.roiRatio,
                              displayA: `${compareProfileA.roiRatio.toFixed(2)}x`,
                              displayB: `${compareProfileB.roiRatio.toFixed(2)}x`,
                            },
                          ];

                          return rows.map((r) => {
                            const higherWins = r.higherIsBetter !== false;
                            const diff = r.valA - r.valB;
                            const tie = Math.abs(diff) < 0.0001;
                            const aWins = !tie && (higherWins ? diff > 0 : diff < 0);
                            const bWins = !tie && (higherWins ? diff < 0 : diff > 0);

                            return (
                              <React.Fragment key={r.label}>
                                {r.group && (
                                  <div className="px-4 py-1.5 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                                    {r.group}
                                  </div>
                                )}
                                <div className="grid grid-cols-[1.2fr_1fr_1fr] items-center px-4 py-2.5 gap-2">
                                  <span className="text-slate-600 font-medium">{r.label}</span>
                                  <span
                                    className={`text-right font-mono ${
                                      aWins ? 'font-bold text-emerald-700' : 'text-slate-700'
                                    }`}
                                  >
                                    {r.displayA}
                                  </span>
                                  <span
                                    className={`text-right font-mono ${
                                      bWins ? 'font-bold text-emerald-700' : 'text-slate-700'
                                    }`}
                                  >
                                    {r.displayB}
                                  </span>
                                </div>
                              </React.Fragment>
                            );
                          });
                        })()}
                      </div>
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        )}

        {/* SUBVIEW 5: MINIMALIST HISTORY */}
        {subView === 'history' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {promotionHistory.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                Belum ada riwayat promosi karyawan.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {promotionHistory.map((item) => (
                  <div
                    key={item.id}
                    className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-display font-semibold text-sm text-slate-900 truncate">
                        {item.employeeName}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate tabular-nums">
                        {formatGameMonth(item.month)} ·{' '}
                        {item.type === 'demotion'
                          ? 'Demosi'
                          : item.type === 'special'
                          ? 'Jabatan (Lintas Jalur)'
                          : item.type === 'position' || item.type === 'structural'
                          ? 'Jabatan'
                          : 'Level'}{' '}
                        · {item.fromTitle} →{' '}
                        <span
                          className={`font-medium ${
                            item.type === 'demotion' ? 'text-rose-700' : 'text-emerald-700'
                          }`}
                        >
                          {item.toTitle}
                        </span>
                      </p>
                    </div>
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums shrink-0 ${
                        item.salaryDelta < 0 ? 'text-rose-700' : 'text-slate-900'
                      }`}
                    >
                      {item.salaryDelta > 0
                        ? `+${formatCompactIDR(item.salaryDelta)}/bln`
                        : item.salaryDelta < 0
                        ? `${formatCompactIDR(item.salaryDelta)}/bln`
                        : 'Tetap'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
