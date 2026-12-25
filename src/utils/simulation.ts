import {
  ORG_SLOTS,
  getCompanyLevelSpec,
  getDepartmentLeadSlotId,
  getDivisionSlotIdForDept,
  getSlotById,
  getSlotDeptRequirement,
  getVisibleParentSlotId,
  isSlotUnlockedAtLevel,
} from '../data/orgTemplates';
import { resolveUnitMemberView } from './unitMembers';
import {
  BUSINESS_PLANTS,
  getFoundedPlantIds,
  getPlantExpansionLevel,
  getPlantOutputMultiplierForSlot,
} from '../data/businessPlants';
import { ACQUISITION_TARGETS } from '../data/acquisitions';
import {
  COMPANY_ASSETS_CATALOG,
  COMPANY_BENEFITS_10,
  COMPETITION_CATALOG,
  COOPERATION_CATALOG,
  DIVISION_EQUIPMENT_SPECS,
} from '../data/corporateUpgrades';
import {
  Candidate,
  CompanyState,
  DepartmentId,
  DeptSkillKey,
  Employee,
  EmployeeDeptSkills,
  EmployeeSkills,
  EmotionReactionItem,
  EmploymentClass,
  MonthlyActivity,
  OrgSlot,
  SkillKey,
  StrategicFocus,
} from '../types/game';
import {
  DEPT_SKILL_BY_KEY,
  DeptSkillMetaItem,
  MAX_CORE_SKILL,
  computeEffectiveDeptSkills,
  computeEffectiveSkills,
  computeOverallEffectiveSkill,
  createEmptyDeptSkills,
  getCareerLevelBand,
  getCoreSkillRevenueMultiplier,
  getSpecialAmbitionBonus,
  getSpecialProductivityBonusPct,
  getSpecialQualityBonus,
  isMajorAlignedWithDeptSkill,
} from './formatters';

export interface DepartmentKpiItem {
  id: string;
  label: string;
  score: number;
}

export type DepartmentHealthStatus =
  | 'excellent'
  | 'good'
  | 'warning'
  | 'critical'
  | 'vacant'
  | 'locked';

export interface DepartmentBreakdownEntry {
  headcount: number;
  rawRevenue: number;
  revenue: number;
  payroll: number;
  hasHead: boolean;
  kpiScore: number;
  performanceMultiplier: number;
  performancePct: number;
  status: DepartmentHealthStatus;
  statusLabel: string;
  kpis: DepartmentKpiItem[];
  issues: string[];
}

export interface MonthlyProjection {
  grossRevenue: number;
  basePayroll: number;
  bonusPayroll: number;
  totalPayroll: number;
  officeOverhead: number;
  benefitsMonthlyCost: number;
  equipmentMonthlyUpkeep: number;
  assetsMonthlyUpkeep: number;
  corporateUpgradeCost: number;
  ceoDraw: number;
  netProfit: number;
  avgMorale: number;
  avgHappiness: number;
  avgAmbition: number;
  avgQuality: number;
  avgKpiScore: number;
  troubledDeptCount: number;
  headcount: number;
  valuation: number;
  acquiredCount: number;
  acquiredRevenue: number;
  acquiredCost: number;
  acquiredNetProfit: number;
  departmentBreakdown: Record<DepartmentId, DepartmentBreakdownEntry>;
}

export interface CorporateUpgradeEffects {
  benefitsMonthlyCost: number;
  equipmentMonthlyUpkeep: number;
  assetsMonthlyUpkeep: number;
  totalUpkeepCost: number;
  moraleDelta: number;
  happinessDelta: number;
  ambitionDelta: number;
  qualityBonus: number;
  companyOutputPct: number;
  levelPointsDelta: number;
  kpiBonus: number;
  monthlySkillGrowth: Partial<Record<SkillKey, number>>;
  monthlyDeptSkillGrowth: number;
  equipmentByDept: Record<
    DepartmentId,
    { level: number; outputPct: number; qualityBonus: number; kpiBonus: number }
  >;
  coopRevenuePct: number;
  coopLevelPointsDelta: number;
}

export function getCorporateUpgradeEffects(state: CompanyState): CorporateUpgradeEffects {
  const headcount = Math.max(1, getTotalHeadcount(state.employees));
  const benefitsMap = state.companyBenefits ?? {};
  const equipMap = state.divisionEquipment ?? {};
  const assetsMap = state.companyAssets ?? {};
  const activeCoops = state.activeCooperations ?? [];

  let benefitsMonthlyCost = 0;
  let moraleDelta = 0;
  let happinessDelta = 0;
  let ambitionDelta = 0;
  let qualityBonus = 0;
  let companyOutputPct = 0;
  let levelPointsDelta = 0;
  let kpiBonus = 0;
  const monthlySkillGrowth: Partial<Record<SkillKey, number>> = {};
  let monthlyDeptSkillGrowth = 0;

  for (const ben of COMPANY_BENEFITS_10) {
    const lvl = Math.max(0, Math.min(ben.maxLevel, benefitsMap[ben.id] ?? 0));
    if (lvl <= 0) continue;
    benefitsMonthlyCost += lvl * ben.monthlyPerHeadCost * headcount;
    const fx = ben.perLevelEffects;
    if (fx.moraleDelta) moraleDelta += fx.moraleDelta * lvl;
    if (fx.happinessDelta) happinessDelta += fx.happinessDelta * lvl;
    if (fx.ambitionDelta) ambitionDelta += fx.ambitionDelta * lvl;
    if (fx.qualityBonus) qualityBonus += fx.qualityBonus * lvl;
    if (fx.productivityPct) companyOutputPct += fx.productivityPct * lvl;
    if (fx.levelPointsDelta) levelPointsDelta += fx.levelPointsDelta * lvl;
    if (fx.deptSkillGainMonthly) monthlyDeptSkillGrowth += fx.deptSkillGainMonthly * lvl;
    if (fx.skillGainMonthly) {
      monthlySkillGrowth[fx.skillGainMonthly.key] =
        (monthlySkillGrowth[fx.skillGainMonthly.key] ?? 0) + fx.skillGainMonthly.amount * lvl;
    }
  }

  let equipmentMonthlyUpkeep = 0;
  const equipmentByDept: CorporateUpgradeEffects['equipmentByDept'] = {
    executive: { level: 0, outputPct: 0, qualityBonus: 0, kpiBonus: 0 },
    division: { level: 0, outputPct: 0, qualityBonus: 0, kpiBonus: 0 },
    tech: { level: 0, outputPct: 0, qualityBonus: 0, kpiBonus: 0 },
    marketing: { level: 0, outputPct: 0, qualityBonus: 0, kpiBonus: 0 },
    finance: { level: 0, outputPct: 0, qualityBonus: 0, kpiBonus: 0 },
    hr: { level: 0, outputPct: 0, qualityBonus: 0, kpiBonus: 0 },
    operations: { level: 0, outputPct: 0, qualityBonus: 0, kpiBonus: 0 },
    safety: { level: 0, outputPct: 0, qualityBonus: 0, kpiBonus: 0 },
    enviro: { level: 0, outputPct: 0, qualityBonus: 0, kpiBonus: 0 },
    supply_chain: { level: 0, outputPct: 0, qualityBonus: 0, kpiBonus: 0 },
  };

  for (const spec of DIVISION_EQUIPMENT_SPECS) {
    const lvl = Math.max(0, Math.min(spec.maxLevel, equipMap[spec.department] ?? 0));
    if (lvl <= 0) continue;
    equipmentMonthlyUpkeep += lvl * spec.monthlyUpkeepPerLevel;
    equipmentByDept[spec.department] = {
      level: lvl,
      outputPct: lvl * spec.outputPctPerLevel,
      qualityBonus: lvl * spec.qualityBonusPerLevel,
      kpiBonus: lvl * spec.kpiBonusPerLevel,
    };
  }

  let assetsMonthlyUpkeep = 0;
  for (const asset of COMPANY_ASSETS_CATALOG) {
    const lvl = Math.max(0, Math.min(asset.maxLevel, assetsMap[asset.id] ?? 0));
    if (lvl <= 0) continue;
    assetsMonthlyUpkeep += lvl * asset.monthlyUpkeepPerLevel;
    const fx = asset.effectsPerLevel;
    if (fx.outputPct) companyOutputPct += fx.outputPct * lvl;
    if (fx.moraleDelta) moraleDelta += fx.moraleDelta * lvl;
    if (fx.happinessDelta) happinessDelta += fx.happinessDelta * lvl;
    if (fx.ambitionDelta) ambitionDelta += fx.ambitionDelta * lvl;
    if (fx.qualityBonus) qualityBonus += fx.qualityBonus * lvl;
    if (fx.levelPointsDelta) levelPointsDelta += fx.levelPointsDelta * lvl;
    if (fx.kpiBonus) kpiBonus += fx.kpiBonus * lvl;
  }

  let coopRevenuePct = 0;
  let coopLevelPointsDelta = 0;
  for (const active of activeCoops) {
    const spec = COOPERATION_CATALOG.find((c) => c.id === active.partnerId);
    if (!spec) continue;
    coopRevenuePct += spec.monthlyRevenueBonusPct;
    coopLevelPointsDelta += spec.monthlyLevelPointsGain;
  }

  return {
    benefitsMonthlyCost,
    equipmentMonthlyUpkeep,
    assetsMonthlyUpkeep,
    totalUpkeepCost: benefitsMonthlyCost + equipmentMonthlyUpkeep + assetsMonthlyUpkeep,
    moraleDelta,
    happinessDelta,
    ambitionDelta,
    qualityBonus,
    companyOutputPct: Math.min(30, Number(companyOutputPct.toFixed(2))),
    levelPointsDelta,
    kpiBonus,
    monthlySkillGrowth,
    monthlyDeptSkillGrowth,
    equipmentByDept,
    coopRevenuePct: Math.min(12, coopRevenuePct),
    coopLevelPointsDelta,
  };
}

export function evaluateCompetitionEntry(
  competitionId: string,
  participantSlotIds: string[],
  state: CompanyState
): {
  teamScore: number;
  targetScore: number;
  winChancePct: number;
} {
  const comp = COMPETITION_CATALOG.find((c) => c.id === competitionId);
  if (!comp || participantSlotIds.length === 0) {
    return { teamScore: 0, targetScore: comp?.difficultyScore ?? 65, winChancePct: 0 };
  }

  const participants = participantSlotIds
    .map((id) => state.employees[id])
    .filter((e): e is Employee => Boolean(e));

  if (participants.length === 0) {
    return { teamScore: 0, targetScore: comp.difficultyScore, winChancePct: 0 };
  }

  let totalScore = 0;
  for (const emp of participants) {
    const effSkills = getEmployeeEffectiveSkills(emp);
    const effDept = getEmployeeEffectiveDeptSkills(emp);
    const recSkillsAvg =
      comp.recommendedSkillKeys.reduce((s, k) => s + effSkills[k], 0) /
      Math.max(1, comp.recommendedSkillKeys.length);
    const recSkillsNormalized = Math.min(100, (recSkillsAvg / MAX_CORE_SKILL) * 100);
    const recDeptAvg =
      comp.recommendedDeptSkills.reduce((s, k) => s + (effDept[k] ?? 40), 0) /
      Math.max(1, comp.recommendedDeptSkills.length);
    const quality = Math.min(100, getEmployeeEffectiveWorkQuality(emp, state));
    const morale = emp.morale;

    const memberScore =
      recSkillsNormalized * 0.45 + recDeptAvg * 0.33 + quality * 0.12 + morale * 0.1;
    totalScore += memberScore;
  }

  const corpEffects = getCorporateUpgradeEffects(state);
  const teamScore = Math.round(totalScore / participants.length + corpEffects.kpiBonus * 0.3);
  const diff = teamScore - comp.difficultyScore;
  const winChancePct = Math.max(18, Math.min(95, Math.round(56 + diff * 2.1)));

  return {
    teamScore,
    targetScore: comp.difficultyScore,
    winChancePct,
  };
}

export function getEmployeeUnitCount(emp: Employee): number {
  return Math.max(1, emp.unitCount ?? 1);
}

export function getEmployeeHappiness(emp: Employee): number {
  return Math.max(5, Math.min(100, Math.round(emp.happiness ?? emp.morale ?? 80)));
}

export function getEmployeeAmbition(emp: Employee): number {
  return Math.max(5, Math.min(100, Math.round(emp.ambition ?? 78)));
}

export function getEmployeeWorkQuality(emp: Employee): number {
  return Math.max(10, Math.min(100, Math.round(emp.workQuality ?? 82)));
}

export function getMaxActivitiesPerMonth(companyLevel: number): number {
  if (companyLevel >= 14) return 4;
  if (companyLevel >= 7) return 3;
  return 2;
}

export function getActivityCost(activity: MonthlyActivity, headcount: number): number {
  const effectiveHeads = Math.max(1, headcount);
  return Math.round((activity.baseCost + effectiveHeads * activity.perHeadCost) / 100_000) * 100_000;
}

export function getTotalHeadcount(employees: Record<string, Employee>): number {
  return Object.values(employees).reduce((sum, emp) => sum + getEmployeeUnitCount(emp), 0);
}

export function getEmployeeEffectiveSkills(emp: Employee): EmployeeSkills {
  return computeEffectiveSkills(emp.skills, emp.specialPerks);
}

export function getEmployeeEffectiveDeptSkills(emp: Employee): EmployeeDeptSkills {
  return computeEffectiveDeptSkills(emp.deptSkills ?? createEmptyDeptSkills(55), emp.specialPerks);
}

export function getEmployeeRoleDeptSkillScore(emp: Employee): {
  requiredDeptSkill: DeptSkillKey;
  skillMeta: DeptSkillMetaItem;
  score: number;
  minRequired: number;
} {
  const req = getSlotDeptRequirement(emp.slotId);
  const effectiveDept = getEmployeeEffectiveDeptSkills(emp);
  return {
    requiredDeptSkill: req.requiredDeptSkill,
    skillMeta: DEPT_SKILL_BY_KEY[req.requiredDeptSkill],
    score: effectiveDept[req.requiredDeptSkill],
    minRequired: req.minDeptSkill,
  };
}

export interface CandidateDeptFit {
  requiredDeptSkill: DeptSkillKey;
  skillMeta: DeptSkillMetaItem;
  currentScore: number;
  minRequired: number;
  isQualified: boolean;
  majorAlignment: 'primary' | 'secondary' | 'mismatch';
}

export function evaluateCandidateDeptFit(
  candidate: Pick<Candidate, 'deptSkills' | 'major' | 'slotId'>,
  slotId: string = candidate.slotId
): CandidateDeptFit {
  const req = getSlotDeptRequirement(slotId);
  const currentScore = candidate.deptSkills?.[req.requiredDeptSkill] ?? 40;
  const majorAlignment = isMajorAlignedWithDeptSkill(candidate.major, req.requiredDeptSkill);
  return {
    requiredDeptSkill: req.requiredDeptSkill,
    skillMeta: DEPT_SKILL_BY_KEY[req.requiredDeptSkill],
    currentScore,
    minRequired: req.minDeptSkill,
    isQualified: currentScore >= req.minDeptSkill,
    majorAlignment,
  };
}

export function getEmployeeEffectiveOverallSkill(emp: Employee): number {
  return emp.skills ? computeOverallEffectiveSkill(emp.skills, emp.specialPerks) : emp.skill;
}

export function getCeoEffectiveSkills(state: CompanyState): EmployeeSkills {
  return computeEffectiveSkills(state.ceoSkills, state.ceoSpecialPerks);
}

export function getCeoEffectiveDeptSkills(state: CompanyState): EmployeeDeptSkills {
  return computeEffectiveDeptSkills(
    state.ceoDeptSkills ?? createEmptyDeptSkills(60),
    state.ceoSpecialPerks
  );
}

export type HeadSkillKey = SkillKey | 'dept_skill';

export interface HeadSkillTierRule {
  minScore: number;
  tierName: 'Cakap' | 'Unggul' | 'Elit';
  moralePct: number;
  happinessPct: number;
  ambitionPct: number;
  qualityPct: number;
  outputPct: number;
  levelPoints: number;
  moraleDecayShield: number;
  deptEfficiencyPct: number;
  deptKpiBonus: number;
  effectText: string;
}

export interface HeadSkillMatrixSpec {
  key: HeadSkillKey;
  label: string;
  shortLabel: string;
  targetSubordinateStat: string;
  tiers: [HeadSkillTierRule, HeadSkillTierRule, HeadSkillTierRule];
}

export const HEAD_SKILL_MATRIX: HeadSkillMatrixSpec[] = [
  {
    key: 'manajerial',
    label: 'Manajerial & Kepemimpinan',
    shortLabel: 'Manajerial',
    targetSubordinateStat: 'Semangat (Moral) & Output Bawahan',
    tiers: [
      {
        minScore: 105,
        tierName: 'Cakap',
        moralePct: 2,
        happinessPct: 0,
        ambitionPct: 0,
        qualityPct: 0,
        outputPct: 3,
        levelPoints: 0,
        moraleDecayShield: 0,
        deptEfficiencyPct: 0,
        deptKpiBonus: 0,
        effectText: 'Semangat +2%/bln · Output +3%',
      },
      {
        minScore: 165,
        tierName: 'Unggul',
        moralePct: 4,
        happinessPct: 0,
        ambitionPct: 0,
        qualityPct: 0,
        outputPct: 6,
        levelPoints: 0,
        moraleDecayShield: 0,
        deptEfficiencyPct: 0,
        deptKpiBonus: 0,
        effectText: 'Semangat +4%/bln · Output +6%',
      },
      {
        minScore: 230,
        tierName: 'Elit',
        moralePct: 6,
        happinessPct: 0,
        ambitionPct: 0,
        qualityPct: 0,
        outputPct: 10,
        levelPoints: 0,
        moraleDecayShield: 0,
        deptEfficiencyPct: 0,
        deptKpiBonus: 0,
        effectText: 'Semangat +6%/bln · Output +10%',
      },
    ],
  },
  {
    key: 'komunikasi',
    label: 'Komunikasi & Negosiasi',
    shortLabel: 'Komunikasi',
    targetSubordinateStat: 'Rasa Happy & Ambisi Bawahan',
    tiers: [
      {
        minScore: 105,
        tierName: 'Cakap',
        moralePct: 0,
        happinessPct: 2,
        ambitionPct: 1,
        qualityPct: 0,
        outputPct: 0,
        levelPoints: 0,
        moraleDecayShield: 0,
        deptEfficiencyPct: 0,
        deptKpiBonus: 0,
        effectText: 'Happy +2%/bln · Ambisi +1%/bln',
      },
      {
        minScore: 165,
        tierName: 'Unggul',
        moralePct: 0,
        happinessPct: 4,
        ambitionPct: 2,
        qualityPct: 0,
        outputPct: 0,
        levelPoints: 0,
        moraleDecayShield: 0,
        deptEfficiencyPct: 0,
        deptKpiBonus: 0,
        effectText: 'Happy +4%/bln · Ambisi +2%/bln',
      },
      {
        minScore: 230,
        tierName: 'Elit',
        moralePct: 0,
        happinessPct: 6,
        ambitionPct: 4,
        qualityPct: 0,
        outputPct: 0,
        levelPoints: 0,
        moraleDecayShield: 0,
        deptEfficiencyPct: 0,
        deptKpiBonus: 0,
        effectText: 'Happy +6%/bln · Ambisi +4%/bln',
      },
    ],
  },
  {
    key: 'teknis',
    label: 'Keahlian Teknis',
    shortLabel: 'Teknis',
    targetSubordinateStat: 'Kualitas Kerja & Eksekusi Bawahan',
    tiers: [
      {
        minScore: 105,
        tierName: 'Cakap',
        moralePct: 0,
        happinessPct: 0,
        ambitionPct: 0,
        qualityPct: 2,
        outputPct: 2,
        levelPoints: 0,
        moraleDecayShield: 0,
        deptEfficiencyPct: 0,
        deptKpiBonus: 0,
        effectText: 'Kualitas +2% · Output +2%',
      },
      {
        minScore: 165,
        tierName: 'Unggul',
        moralePct: 0,
        happinessPct: 0,
        ambitionPct: 0,
        qualityPct: 4,
        outputPct: 4,
        levelPoints: 0,
        moraleDecayShield: 0,
        deptEfficiencyPct: 0,
        deptKpiBonus: 0,
        effectText: 'Kualitas +4% · Output +4%',
      },
      {
        minScore: 230,
        tierName: 'Elit',
        moralePct: 0,
        happinessPct: 0,
        ambitionPct: 0,
        qualityPct: 6,
        outputPct: 7,
        levelPoints: 0,
        moraleDecayShield: 0,
        deptEfficiencyPct: 0,
        deptKpiBonus: 0,
        effectText: 'Kualitas +6% · Output +7%',
      },
    ],
  },
  {
    key: 'kecerdasan',
    label: 'Kecerdasan & Analitis',
    shortLabel: 'Kecerdasan',
    targetSubordinateStat: 'Produktivitas & Omzet Bawahan',
    tiers: [
      {
        minScore: 105,
        tierName: 'Cakap',
        moralePct: 0,
        happinessPct: 0,
        ambitionPct: 0,
        qualityPct: 0,
        outputPct: 3,
        levelPoints: 0,
        moraleDecayShield: 0,
        deptEfficiencyPct: 0,
        deptKpiBonus: 0,
        effectText: 'Omzet / Output +3%',
      },
      {
        minScore: 165,
        tierName: 'Unggul',
        moralePct: 0,
        happinessPct: 0,
        ambitionPct: 0,
        qualityPct: 0,
        outputPct: 6,
        levelPoints: 0,
        moraleDecayShield: 0,
        deptEfficiencyPct: 0,
        deptKpiBonus: 0,
        effectText: 'Omzet / Output +6%',
      },
      {
        minScore: 230,
        tierName: 'Elit',
        moralePct: 0,
        happinessPct: 0,
        ambitionPct: 0,
        qualityPct: 0,
        outputPct: 10,
        levelPoints: 0,
        moraleDecayShield: 0,
        deptEfficiencyPct: 0,
        deptKpiBonus: 0,
        effectText: 'Omzet / Output +10%',
      },
    ],
  },
  {
    key: 'disiplin',
    label: 'Disiplin & Etos Kerja',
    shortLabel: 'Disiplin',
    targetSubordinateStat: 'Poin Level & Ketahanan Moral Bawahan',
    tiers: [
      {
        minScore: 105,
        tierName: 'Cakap',
        moralePct: 0,
        happinessPct: 0,
        ambitionPct: 0,
        qualityPct: 0,
        outputPct: 0,
        levelPoints: 5,
        moraleDecayShield: 1,
        deptEfficiencyPct: 0,
        deptKpiBonus: 0,
        effectText: 'Poin Level +5/bln · Tahan Lelah 1%',
      },
      {
        minScore: 165,
        tierName: 'Unggul',
        moralePct: 0,
        happinessPct: 0,
        ambitionPct: 0,
        qualityPct: 0,
        outputPct: 0,
        levelPoints: 10,
        moraleDecayShield: 1,
        deptEfficiencyPct: 0,
        deptKpiBonus: 0,
        effectText: 'Poin Level +10/bln · Tahan Lelah 1%',
      },
      {
        minScore: 230,
        tierName: 'Elit',
        moralePct: 0,
        happinessPct: 0,
        ambitionPct: 0,
        qualityPct: 0,
        outputPct: 0,
        levelPoints: 16,
        moraleDecayShield: 2,
        deptEfficiencyPct: 0,
        deptKpiBonus: 0,
        effectText: 'Poin Level +16/bln · Tahan Lelah 2%',
      },
    ],
  },
  {
    key: 'dept_skill',
    label: 'Skill Spesifik Departemen (Posisi Head)',
    shortLabel: 'Skill Dept.',
    targetSubordinateStat: 'Kompetensi Departemen & KPI Tim',
    tiers: [
      {
        minScore: 65,
        tierName: 'Cakap',
        moralePct: 0,
        happinessPct: 0,
        ambitionPct: 0,
        qualityPct: 0,
        outputPct: 2,
        levelPoints: 0,
        moraleDecayShield: 0,
        deptEfficiencyPct: 2,
        deptKpiBonus: 2,
        effectText: 'Kompetensi Dept +2% · KPI +2',
      },
      {
        minScore: 75,
        tierName: 'Unggul',
        moralePct: 0,
        happinessPct: 0,
        ambitionPct: 0,
        qualityPct: 0,
        outputPct: 4,
        levelPoints: 0,
        moraleDecayShield: 0,
        deptEfficiencyPct: 4,
        deptKpiBonus: 4,
        effectText: 'Kompetensi Dept +4% · KPI +4',
      },
      {
        minScore: 85,
        tierName: 'Elit',
        moralePct: 0,
        happinessPct: 0,
        ambitionPct: 0,
        qualityPct: 0,
        outputPct: 7,
        levelPoints: 0,
        moraleDecayShield: 0,
        deptEfficiencyPct: 7,
        deptKpiBonus: 6,
        effectText: 'Kompetensi Dept +7% · KPI +6',
      },
    ],
  },
];

export const LEADERSHIP_AURA_CAPS = {
  moraleBonusPct: 14,
  happinessBonusPct: 14,
  ambitionBonusPct: 10,
  qualityBonusPct: 12,
  outputBonusPct: 16,
  levelPointsBonus: 32,
  moraleDecayShield: 3,
  deptEfficiencyPct: 15,
  deptKpiBonus: 10,
};

export interface LeaderSkillEvaluationItem {
  key: HeadSkillKey;
  label: string;
  shortLabel: string;
  score: number;
  activeTier: HeadSkillTierRule | null;
  nextTier: HeadSkillTierRule | null;
}

export interface LeaderSkillEffectsSummary {
  items: LeaderSkillEvaluationItem[];
  activeCount: number;
  moralePct: number;
  happinessPct: number;
  ambitionPct: number;
  qualityPct: number;
  outputPct: number;
  levelPoints: number;
  moraleDecayShield: number;
  deptEfficiencyPct: number;
  deptKpiBonus: number;
  effectTags: string[];
}

export interface LeaderAuraContributor {
  slotId: string;
  name: string;
  roleTitle: string;
  isCeo: boolean;
  summary: LeaderSkillEffectsSummary;
}

export interface SubordinateLeadershipAura {
  moraleBonusPct: number;
  happinessBonusPct: number;
  ambitionBonusPct: number;
  qualityBonusPct: number;
  outputBonusPct: number;
  levelPointsBonus: number;
  moraleDecayShield: number;
  deptEfficiencyPct: number;
  deptKpiBonus: number;
  contributors: LeaderAuraContributor[];
}

export function isHeadLeadershipRole(empClass: EmploymentClass): boolean {
  return (
    empClass === 'section_head' ||
    empClass === 'dept_head' ||
    empClass === 'division_head' ||
    empClass === 'general_manager' ||
    empClass === 'executive'
  );
}

export function evaluateLeaderSkillMatrix(
  skills: EmployeeSkills,
  deptSkillScore: number,
  deptSkillLabel?: string
): LeaderSkillEffectsSummary {
  let moralePct = 0;
  let happinessPct = 0;
  let ambitionPct = 0;
  let qualityPct = 0;
  let outputPct = 0;
  let levelPoints = 0;
  let moraleDecayShield = 0;
  let deptEfficiencyPct = 0;
  let deptKpiBonus = 0;
  let activeCount = 0;

  const items: LeaderSkillEvaluationItem[] = HEAD_SKILL_MATRIX.map((spec) => {
    const score = spec.key === 'dept_skill' ? deptSkillScore : skills[spec.key];
    let activeTier: HeadSkillTierRule | null = null;
    let nextTier: HeadSkillTierRule | null = spec.tiers[0];

    for (let i = spec.tiers.length - 1; i >= 0; i -= 1) {
      if (score >= spec.tiers[i].minScore) {
        activeTier = spec.tiers[i];
        nextTier = spec.tiers[i + 1] ?? null;
        break;
      }
    }

    if (activeTier) {
      activeCount += 1;
      moralePct += activeTier.moralePct;
      happinessPct += activeTier.happinessPct;
      ambitionPct += activeTier.ambitionPct;
      qualityPct += activeTier.qualityPct;
      outputPct += activeTier.outputPct;
      levelPoints += activeTier.levelPoints;
      moraleDecayShield += activeTier.moraleDecayShield;
      deptEfficiencyPct += activeTier.deptEfficiencyPct;
      deptKpiBonus += activeTier.deptKpiBonus;
    }

    return {
      key: spec.key,
      label: spec.key === 'dept_skill' && deptSkillLabel ? deptSkillLabel : spec.label,
      shortLabel: spec.key === 'dept_skill' && deptSkillLabel ? deptSkillLabel : spec.shortLabel,
      score,
      activeTier,
      nextTier,
    };
  });

  const effectTags: string[] = [];
  if (moralePct > 0) effectTags.push(`Semangat +${moralePct}%`);
  if (happinessPct > 0) effectTags.push(`Happy +${happinessPct}%`);
  if (ambitionPct > 0) effectTags.push(`Ambisi +${ambitionPct}%`);
  if (qualityPct > 0) effectTags.push(`Kualitas +${qualityPct}%`);
  if (outputPct > 0) effectTags.push(`Output +${outputPct}%`);
  if (levelPoints > 0) effectTags.push(`Poin +${levelPoints}/bln`);
  if (moraleDecayShield > 0) effectTags.push(`Tahan Lelah ${moraleDecayShield}%`);
  if (deptKpiBonus > 0) effectTags.push(`KPI +${deptKpiBonus}`);

  return {
    items,
    activeCount,
    moralePct,
    happinessPct,
    ambitionPct,
    qualityPct,
    outputPct,
    levelPoints,
    moraleDecayShield,
    deptEfficiencyPct,
    deptKpiBonus,
    effectTags,
  };
}

function getAncestorSlotIds(slotId: string): string[] {
  const ancestors: string[] = [];
  const visited = new Set<string>([slotId]);
  let curr = getSlotById(slotId);

  while (curr && curr.parentSlotId) {
    const parentId = curr.parentSlotId;
    if (visited.has(parentId)) break;
    visited.add(parentId);
    ancestors.push(parentId);
    if (parentId === 'ceo') break;
    curr = getSlotById(parentId);
  }

  return ancestors;
}

export function getSubordinateEmployeesForHead(
  headSlotId: string,
  employees: Record<string, Employee>
): Employee[] {
  return Object.values(employees).filter((emp) => {
    if (emp.slotId === headSlotId) return false;
    const ancestors = getAncestorSlotIds(emp.slotId);
    return ancestors.includes(headSlotId);
  });
}

export function getLeadershipAuraForSubordinate(
  empSlotId: string,
  employees: Record<string, Employee>,
  ceoSkills?: EmployeeSkills,
  ceoDeptSkills?: EmployeeDeptSkills,
  ceoName = 'CEO'
): SubordinateLeadershipAura {
  const ancestors = getAncestorSlotIds(empSlotId);
  const contributors: LeaderAuraContributor[] = [];

  let moraleSum = 0;
  let happySum = 0;
  let ambitionSum = 0;
  let qualitySum = 0;
  let outputSum = 0;
  let pointsSum = 0;
  let shieldSum = 0;
  let deptEffSum = 0;
  let deptKpiSum = 0;

  for (const parentId of ancestors) {
    if (parentId === 'ceo') {
      if (!ceoSkills) continue;
      const ceoStratScore = ceoDeptSkills?.strategi_eksekutif ?? 68;
      const summary = evaluateLeaderSkillMatrix(
        ceoSkills,
        ceoStratScore,
        DEPT_SKILL_BY_KEY.strategi_eksekutif.shortLabel
      );
      contributors.push({
        slotId: 'ceo',
        name: ceoName,
        roleTitle: 'CEO & Ketua BOD',
        isCeo: true,
        summary,
      });
      moraleSum += summary.moralePct;
      happySum += summary.happinessPct;
      ambitionSum += summary.ambitionPct;
      qualitySum += summary.qualityPct;
      outputSum += summary.outputPct;
      pointsSum += summary.levelPoints;
      shieldSum += summary.moraleDecayShield;
      deptEffSum += summary.deptEfficiencyPct;
      deptKpiSum += summary.deptKpiBonus;
      continue;
    }

    const head = employees[parentId];
    if (!head) continue;
    const headEffSkills = getEmployeeEffectiveSkills(head);
    const headRoleDept = getEmployeeRoleDeptSkillScore(head);
    const summary = evaluateLeaderSkillMatrix(
      headEffSkills,
      headRoleDept.score,
      headRoleDept.skillMeta.shortLabel
    );
    contributors.push({
      slotId: head.slotId,
      name: head.name,
      roleTitle: head.roleTitle,
      isCeo: false,
      summary,
    });
    moraleSum += summary.moralePct;
    happySum += summary.happinessPct;
    ambitionSum += summary.ambitionPct;
    qualitySum += summary.qualityPct;
    outputSum += summary.outputPct;
    pointsSum += summary.levelPoints;
    shieldSum += summary.moraleDecayShield;
    deptEffSum += summary.deptEfficiencyPct;
    deptKpiSum += summary.deptKpiBonus;
  }

  return {
    moraleBonusPct: Math.min(LEADERSHIP_AURA_CAPS.moraleBonusPct, moraleSum),
    happinessBonusPct: Math.min(LEADERSHIP_AURA_CAPS.happinessBonusPct, happySum),
    ambitionBonusPct: Math.min(LEADERSHIP_AURA_CAPS.ambitionBonusPct, ambitionSum),
    qualityBonusPct: Math.min(LEADERSHIP_AURA_CAPS.qualityBonusPct, qualitySum),
    outputBonusPct: Math.min(LEADERSHIP_AURA_CAPS.outputBonusPct, outputSum),
    levelPointsBonus: Math.min(LEADERSHIP_AURA_CAPS.levelPointsBonus, pointsSum),
    moraleDecayShield: Math.min(LEADERSHIP_AURA_CAPS.moraleDecayShield, shieldSum),
    deptEfficiencyPct: Math.min(LEADERSHIP_AURA_CAPS.deptEfficiencyPct, deptEffSum),
    deptKpiBonus: Math.min(LEADERSHIP_AURA_CAPS.deptKpiBonus, deptKpiSum),
    contributors,
  };
}

export function getEmployeeLeadershipAura(
  empSlotId: string,
  state: CompanyState
): SubordinateLeadershipAura {
  return getLeadershipAuraForSubordinate(
    empSlotId,
    state.employees,
    getCeoEffectiveSkills(state),
    getCeoEffectiveDeptSkills(state),
    state.ceoName
  );
}

export function getEmployeeEffectiveWorkQuality(emp: Employee, state?: CompanyState): number {
  const auraBonus = state ? getEmployeeLeadershipAura(emp.slotId, state).qualityBonusPct : 0;
  let upgradeQuality = 0;
  if (state) {
    const corp = getCorporateUpgradeEffects(state);
    upgradeQuality = corp.qualityBonus + (corp.equipmentByDept[emp.department]?.qualityBonus ?? 0);
  }
  return getEmployeeWorkQuality(emp) + getSpecialQualityBonus(emp.specialPerks) + auraBonus + upgradeQuality;
}

export function getEmployeeEffectiveAmbition(emp: Employee): number {
  return getEmployeeAmbition(emp) + getSpecialAmbitionBonus(emp.specialPerks);
}

export function getEmployeeEffectiveness(
  emp: Employee,
  employees: Record<string, Employee>,
  focus: StrategicFocus,
  ceoManajerial = 124,
  companyLevel = 10,
  ceoSkillsOverride?: EmployeeSkills,
  ceoDeptSkillsOverride?: EmployeeDeptSkills
): number {
  const effectiveSkills = getEmployeeEffectiveSkills(emp);
  const avgSkill = computeOverallEffectiveSkill(emp.skills, emp.specialPerks);
  const specialtyBonus =
    ((effectiveSkills.kecerdasan + effectiveSkills.teknis + effectiveSkills.komunikasi) / 3 - 75) *
    0.0005;

  const fallbackCeoSkills: EmployeeSkills = ceoSkillsOverride ?? {
    kecerdasan: 118,
    manajerial: ceoManajerial,
    komunikasi: 116,
    teknis: 102,
    disiplin: 120,
  };
  const aura = getLeadershipAuraForSubordinate(
    emp.slotId,
    employees,
    fallbackCeoSkills,
    ceoDeptSkillsOverride
  );

  const roleDept = getEmployeeRoleDeptSkillScore(emp);
  const effectiveDeptScore = roleDept.score + aura.deptEfficiencyPct;
  const deptSkillFactor = Math.max(
    0.84,
    Math.min(1.14, 0.88 + (effectiveDeptScore / 100) * 0.2)
  );
  const skillFactor = (getCoreSkillRevenueMultiplier(avgSkill) + specialtyBonus) * deptSkillFactor;
  const moraleFactor = 0.62 + (emp.morale / 100) * 0.44;
  const workQuality =
    getEmployeeWorkQuality(emp) +
    getSpecialQualityBonus(emp.specialPerks) +
    aura.qualityBonusPct;
  const ambition = getEmployeeEffectiveAmbition(emp);
  const qualityFactor = 0.76 + (Math.min(115, workQuality) / 100) * 0.24;
  const ambitionFactor = 0.92 + (ambition / 100) * 0.1;
  const bonusFactor = 1 + (emp.bonusPercent / 100) * 0.25;
  const traitFactor = 1 + emp.trait.productivityMod * 0.75;
  const perkOutputFactor = 1 + Math.min(15, getSpecialProductivityBonusPct(emp.specialPerks)) / 100;

  let leadershipFactor = 1 + (ceoManajerial - 120) * 0.0005 + aura.outputBonusPct / 100;
  const isOperationalRole =
    emp.employmentClass !== 'executive' &&
    emp.employmentClass !== 'board_director' &&
    emp.department !== 'executive';

  const empSlot = getSlotById(emp.slotId);
  const plantId = empSlot?.requiresPlantId;

  // Structural presence bonus / vacancy penalty per operational management tier
  if (isOperationalRole && emp.employmentClass !== 'general_manager') {
    const gmSlotId = plantId ? `gm_${plantId}` : 'gm_main';
    const gmSlot = getSlotById(gmSlotId);
    if (employees[gmSlotId]) {
      leadershipFactor += 0.04;
    } else if (gmSlot && (plantId || gmSlot.minLevel <= companyLevel)) {
      leadershipFactor -= 0.05;
    }
  }

  if (
    !plantId &&
    isOperationalRole &&
    (emp.employmentClass === 'dept_head' ||
      emp.employmentClass === 'section_head' ||
      emp.employmentClass === 'staff' ||
      emp.employmentClass === 'non_staff')
  ) {
    const divSlotId = getDivisionSlotIdForDept(emp.department);
    const divSlot = divSlotId ? getSlotById(divSlotId) : undefined;
    if (divSlotId && employees[divSlotId]) {
      leadershipFactor += 0.04;
    } else if (divSlot && divSlot.minLevel <= companyLevel) {
      leadershipFactor -= 0.06;
    }
  }

  if (
    !plantId &&
    isOperationalRole &&
    (emp.employmentClass === 'section_head' ||
      emp.employmentClass === 'staff' ||
      emp.employmentClass === 'non_staff')
  ) {
    const deptHeadSlotId = getDepartmentLeadSlotId(emp.department);
    const deptSlot = deptHeadSlotId ? getSlotById(deptHeadSlotId) : undefined;
    if (deptHeadSlotId && employees[deptHeadSlotId]) {
      leadershipFactor += 0.05;
    } else if (deptSlot && deptSlot.minLevel <= companyLevel) {
      leadershipFactor -= 0.08;
    }
  }

  if (
    isOperationalRole &&
    (emp.employmentClass === 'staff' || emp.employmentClass === 'non_staff') &&
    emp.managerId &&
    employees[emp.managerId]
  ) {
    leadershipFactor += 0.04;
  }

  // CEO concurrently serves as Ketua BOD at Lv. 12+, boosting governance alongside Board members
  const activeBoardCount =
    (companyLevel >= 12 ? 1 : 0) +
    ['board_strategy', 'board_audit'].filter((id) => Boolean(employees[id])).length;
  if (activeBoardCount > 0 && emp.employmentClass !== 'board_director') {
    leadershipFactor += activeBoardCount * 0.015;
  }

  let focusFactor = 1;
  if (focus === 'growth' && (emp.department === 'marketing' || emp.department === 'tech')) {
    focusFactor = 1.06;
  } else if (
    focus === 'efficiency' &&
    (emp.department === 'finance' ||
      emp.department === 'operations' ||
      emp.department === 'supply_chain')
  ) {
    focusFactor = 1.07;
  } else if (
    focus === 'culture' &&
    (emp.department === 'safety' || emp.department === 'enviro')
  ) {
    focusFactor = 1.05;
  }

  return Math.max(
    0.45,
    Math.min(
      1.42,
      skillFactor *
        moraleFactor *
        qualityFactor *
        ambitionFactor *
        bonusFactor *
        traitFactor *
        perkOutputFactor *
        leadershipFactor *
        focusFactor
    )
  );
}

const DEPT_KPI_LABELS: Record<DepartmentId, [string, string, string]> = {
  executive: ['Tata Kelola & Strategi', 'Kualitas Keputusan', 'Kesehatan Organisasi'],
  division: ['Koordinasi Lintas Unit', 'Standar Pengawasan', 'Soliditas Pimpinan'],
  tech: ['Keandalan & Eksekusi Teknis', 'Kualitas & SLA Rilis', 'Stabilitas & Semangat Tim'],
  marketing: ['Daya Jual & Konversi', 'Kualitas Kampanye', 'Energi & Retensi Sales'],
  finance: ['Akurasi & Efisiensi Biaya', 'Kepatuhan & Audit', 'Ketahanan Operasional'],
  hr: ['Kepemimpinan & Talenta', 'Kualitas Layanan SDM', 'Keterikatan & Moral Tim'],
  operations: ['Output & Utilisasi Lini', 'Ketepatan Proses Produksi', 'Disiplin & Moral Lapangan'],
  safety: ['Kepatuhan K3 & Zero Accident', 'Inspeksi & Mitigasi Risiko', 'Kesiapsiagaan Tim Safety'],
  enviro: ['Kepatuhan AMDAL & Baku Mutu', 'Pengolahan Limbah & Emisi', 'Komitmen ESG Tim'],
  supply_chain: ['Ketepatan Pasok & Stok', 'Kualitas Manajemen Gudang', 'Keandalan Armada Logistik'],
};

function clampScore(val: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

function getPerformanceMultiplierFromKpi(score: number): number {
  if (score >= 85) {
    return Number((1.0 + ((score - 85) / 15) * 0.1).toFixed(2));
  }
  if (score >= 70) {
    return Number((0.88 + ((score - 70) / 14) * 0.11).toFixed(2));
  }
  if (score >= 50) {
    return Number((0.65 + ((score - 50) / 19) * 0.2).toFixed(2));
  }
  return Number((0.35 + (Math.max(0, score) / 49) * 0.26).toFixed(2));
}

function evaluateDepartmentKpi(
  dept: DepartmentId,
  state: CompanyState,
  deptEmployees: Employee[],
  rawRevenue: number,
  payroll: number,
  hasHead: boolean,
  ceoSkills: EmployeeSkills,
  companyAvgMorale: number,
  companyAvgHappiness: number
): DepartmentBreakdownEntry {
  const labels = DEPT_KPI_LABELS[dept];
  const foundedPlantIds = getFoundedPlantIds(state);
  const unlockedSlots = ORG_SLOTS.filter(
    (s) =>
      s.department === dept &&
      isSlotUnlockedAtLevel(s, state.companyLevel, foundedPlantIds, state.employees)
  );
  const minDeptLevel = ORG_SLOTS.filter(
    (s) => s.department === dept && !s.requiresPlantId
  ).reduce((min, s) => Math.min(min, s.minLevel), 99);
  const headcount =
    (dept === 'executive' ? 1 : 0) +
    deptEmployees.reduce((sum, emp) => sum + getEmployeeUnitCount(emp), 0);

  if (dept !== 'executive' && unlockedSlots.length === 0) {
    return {
      headcount: 0,
      rawRevenue: 0,
      revenue: 0,
      payroll: 0,
      hasHead: false,
      kpiScore: 0,
      performanceMultiplier: 1,
      performancePct: 0,
      status: 'locked',
      statusLabel: `Terbuka Lv. ${minDeptLevel}`,
      kpis: [],
      issues: [],
    };
  }

  if (dept !== 'executive' && headcount === 0) {
    return {
      headcount: 0,
      rawRevenue: 0,
      revenue: 0,
      payroll: 0,
      hasHead: false,
      kpiScore: 0,
      performanceMultiplier: 0,
      performancePct: 0,
      status: 'vacant',
      statusLabel: 'Belum Terisi',
      kpis: [
        { id: `${dept}_kpi_1`, label: labels[0], score: 0 },
        { id: `${dept}_kpi_2`, label: labels[1], score: 0 },
        { id: `${dept}_kpi_3`, label: labels[2], score: 0 },
      ],
      issues: ['Belum ada personel aktif pada posisi departemen yang sudah terbuka.'],
    };
  }

  // Aggregate weighted department metrics
  let totalUnits = 0;
  let kecSum = 0;
  let mgrSum = 0;
  let komSum = 0;
  let tekSum = 0;
  let disSum = 0;
  let moraleSum = 0;
  let happySum = 0;
  let ambitionSum = 0;
  let qualitySum = 0;
  let salaryRatioSum = 0;
  let roleDeptSkillSum = 0;
  let headKpiBonusSum = 0;

  if (dept === 'executive') {
    totalUnits += 1;
    kecSum += ceoSkills.kecerdasan;
    mgrSum += ceoSkills.manajerial;
    komSum += ceoSkills.komunikasi;
    tekSum += ceoSkills.teknis;
    disSum += ceoSkills.disiplin;
    moraleSum += Math.max(60, companyAvgMorale);
    happySum += Math.max(60, companyAvgHappiness);
    ambitionSum += 92;
    qualitySum += Math.min(
      100,
      72 + Math.round((computeOverallSkillAvg(ceoSkills) / MAX_CORE_SKILL) * 26)
    );
    salaryRatioSum += 1;
    roleDeptSkillSum += getCeoEffectiveDeptSkills(state).strategi_eksekutif;
  }

  for (const emp of deptEmployees) {
    const units = getEmployeeUnitCount(emp);
    const eff = getEmployeeEffectiveSkills(emp);
    const roleDept = getEmployeeRoleDeptSkillScore(emp);
    const empAura = getEmployeeLeadershipAura(emp.slotId, state);
    totalUnits += units;
    kecSum += eff.kecerdasan * units;
    mgrSum += eff.manajerial * units;
    komSum += eff.komunikasi * units;
    tekSum += eff.teknis * units;
    disSum += eff.disiplin * units;
    moraleSum += emp.morale * units;
    happySum += getEmployeeHappiness(emp) * units;
    ambitionSum += getEmployeeEffectiveAmbition(emp) * units;
    qualitySum += Math.min(105, getEmployeeEffectiveWorkQuality(emp, state)) * units;
    salaryRatioSum += (emp.baseSalary / Math.max(1, emp.marketSalary)) * units;
    roleDeptSkillSum += (roleDept.score + empAura.deptEfficiencyPct) * units;
    headKpiBonusSum += empAura.deptKpiBonus * units;
  }

  const avgKec = kecSum / totalUnits;
  const avgMgr = mgrSum / totalUnits;
  const avgKom = komSum / totalUnits;
  const avgTek = tekSum / totalUnits;
  const avgDis = disSum / totalUnits;
  const avgMorale = Math.round(moraleSum / totalUnits);
  const avgHappy = Math.round(happySum / totalUnits);
  const avgAmbition = Math.round(ambitionSum / totalUnits);
  const avgQuality = Math.round(qualitySum / totalUnits);
  const avgSalaryRatio = salaryRatioSum / totalUnits;
  const avgRoleDeptSkill = Math.round(roleDeptSkillSum / totalUnits);
  const avgHeadKpiBonus = Math.round(headKpiBonusSum / totalUnits);

  const issues: string[] = [];
  let leadershipPenalty = 0;
  let extraPenalty = 0;

  // 1. Leadership & structural vacancy checks for unlocked positions
  if (
    dept === 'tech' ||
    dept === 'marketing' ||
    dept === 'finance' ||
    dept === 'hr' ||
    dept === 'operations' ||
    dept === 'safety' ||
    dept === 'enviro' ||
    dept === 'supply_chain'
  ) {
    const leadSlotId = getDepartmentLeadSlotId(dept);
    const leadSlot = leadSlotId ? getSlotById(leadSlotId) : undefined;
    if (leadSlot && leadSlot.minLevel <= state.companyLevel && !state.employees[leadSlot.slotId]) {
      leadershipPenalty += 18;
      extraPenalty += 12;
      issues.push(`${leadSlot.roleTitle} masih kosong`);
    }

    const emptySectionHeads = unlockedSlots.filter(
      (s) => s.employmentClass === 'section_head' && !state.employees[s.slotId]
    );
    if (emptySectionHeads.length > 0) {
      leadershipPenalty += Math.min(14, emptySectionHeads.length * 8);
      extraPenalty += Math.min(10, emptySectionHeads.length * 5);
      issues.push(
        emptySectionHeads.length === 1
          ? `${emptySectionHeads[0].roleTitle} kosong`
          : `${emptySectionHeads.length} kursi Section Head kosong`
      );
    }

    const emptyUnlockedCount = unlockedSlots.filter((s) => !state.employees[s.slotId]).length;
    if (unlockedSlots.length >= 3 && emptyUnlockedCount > unlockedSlots.length / 2) {
      extraPenalty += 6;
      issues.push(`${emptyUnlockedCount} dari ${unlockedSlots.length} posisi terbuka belum terisi`);
    }
  } else if (dept === 'division') {
    const emptyDivLeads = unlockedSlots.filter((s) => !state.employees[s.slotId]);
    if (emptyDivLeads.length > 0) {
      leadershipPenalty += Math.min(20, emptyDivLeads.length * 10);
      extraPenalty += Math.min(12, emptyDivLeads.length * 6);
      issues.push(`${emptyDivLeads.length} posisi pimpinan divisi belum terisi`);
    }
  } else if (dept === 'executive') {
    const emptyBoardOrSupport = unlockedSlots.filter((s) => !state.employees[s.slotId]);
    if (emptyBoardOrSupport.length > 0) {
      leadershipPenalty += Math.min(14, emptyBoardOrSupport.length * 4);
      extraPenalty += Math.min(10, emptyBoardOrSupport.length * 3);
      issues.push(
        `${emptyBoardOrSupport.length} kursi Board / Pendukung Direksi masih kosong`
      );
    }
  }

  // 2. Team morale, happiness, quality, salary & skill problems
  if (avgMorale < 42) {
    extraPenalty += 18;
    issues.push(`Moral tim kritis (${avgMorale}%)`);
  } else if (avgMorale < 62) {
    extraPenalty += 9;
    issues.push(`Moral tim menurun (${avgMorale}%)`);
  }

  if (avgHappy < 45) {
    extraPenalty += 12;
    issues.push(`Rasa happy rendah (${avgHappy}%)`);
  } else if (avgHappy < 62) {
    extraPenalty += 6;
    issues.push(`Kepuasan tim kurang optimal (${avgHappy}%)`);
  }

  if (avgQuality < 52) {
    extraPenalty += 16;
    issues.push(`Kualitas kerja kritis (${avgQuality}%)`);
  } else if (avgQuality < 68) {
    extraPenalty += 8;
    issues.push(`Kualitas kerja di bawah standar (${avgQuality}%)`);
  }

  if (avgSalaryRatio < 0.85) {
    extraPenalty += 9;
    issues.push('Gaji tim jauh di bawah standar pasar');
  }

  // 3. Department-specific 3 KPI scores
  const coreToKpi100 = (val: number) => Math.min(100, 50 + (val / MAX_CORE_SKILL) * 50);
  const kecKpi = coreToKpi100(avgKec);
  const mgrKpi = coreToKpi100(avgMgr);
  const komKpi = coreToKpi100(avgKom);
  const tekKpi = coreToKpi100(avgTek);
  const disKpi = coreToKpi100(avgDis);

  let kpi1Raw = 75;
  let focusBonus = 0;

  if (dept === 'tech') {
    kpi1Raw = tekKpi * 0.35 + kecKpi * 0.3 + avgRoleDeptSkill * 0.35;
    if (avgTek < 75) {
      extraPenalty += 6;
      issues.push('Skor teknis tim masih di bawah target (75)');
    }
    if (state.strategicFocus === 'growth') focusBonus = 4;
  } else if (dept === 'marketing') {
    kpi1Raw = komKpi * 0.35 + avgAmbition * 0.3 + avgRoleDeptSkill * 0.35;
    if (avgKom < 75) {
      extraPenalty += 6;
      issues.push('Komunikasi & daya jual tim masih rendah');
    }
    if (state.strategicFocus === 'growth') focusBonus = 4;
  } else if (dept === 'finance') {
    kpi1Raw = kecKpi * 0.35 + disKpi * 0.3 + avgRoleDeptSkill * 0.35;
    if (avgKec < 75) {
      extraPenalty += 6;
      issues.push('Ketelitian & analisis keuangan perlu ditingkatkan');
    }
    if (state.strategicFocus === 'efficiency') focusBonus = 5;
  } else if (dept === 'hr') {
    kpi1Raw = komKpi * 0.32 + mgrKpi * 0.33 + avgRoleDeptSkill * 0.35;
    if (state.strategicFocus === 'culture') focusBonus = 5;
  } else if (dept === 'operations') {
    kpi1Raw = tekKpi * 0.33 + disKpi * 0.32 + avgRoleDeptSkill * 0.35;
    if (state.strategicFocus === 'efficiency') focusBonus = 4;
  } else if (dept === 'safety') {
    kpi1Raw = disKpi * 0.38 + kecKpi * 0.27 + avgRoleDeptSkill * 0.35;
    if (avgDis < 75) {
      extraPenalty += 6;
      issues.push('Disiplin protokol keselamatan kerja perlu ditingkatkan');
    }
    if (state.strategicFocus === 'culture') focusBonus = 4;
  } else if (dept === 'enviro') {
    kpi1Raw = kecKpi * 0.35 + disKpi * 0.3 + avgRoleDeptSkill * 0.35;
    if (state.strategicFocus === 'culture') focusBonus = 4;
  } else if (dept === 'supply_chain') {
    kpi1Raw = kecKpi * 0.32 + disKpi * 0.33 + avgRoleDeptSkill * 0.35;
    if (state.strategicFocus === 'efficiency') focusBonus = 4;
  } else if (dept === 'division') {
    kpi1Raw = mgrKpi * 0.4 + kecKpi * 0.25 + avgRoleDeptSkill * 0.35;
  } else {
    kpi1Raw = mgrKpi * 0.38 + kecKpi * 0.27 + avgRoleDeptSkill * 0.35;
  }

  if (avgRoleDeptSkill < 58) {
    extraPenalty += 7;
    issues.push(`Kompetensi spesifik departemen tim rendah (${avgRoleDeptSkill}/58) — kirim ke training departemen`);
  }

  const corpUpgrades = getCorporateUpgradeEffects(state);
  const deptEquipKpiBonus = corpUpgrades.equipmentByDept[dept]?.kpiBonus ?? 0;

  const kpi1 = clampScore(
    kpi1Raw -
      leadershipPenalty * 0.55 +
      focusBonus +
      avgHeadKpiBonus +
      deptEquipKpiBonus +
      corpUpgrades.kpiBonus,
    8,
    100
  );
  const kpi2 = clampScore(
    avgQuality * 0.68 + disKpi * 0.32 + focusBonus - (avgQuality < 65 ? 8 : 0),
    8,
    100
  );
  const salaryScore = clampScore(avgSalaryRatio * 85, 25, 100);
  const kpi3Raw =
    dept === 'hr'
      ? companyAvgMorale * 0.4 + companyAvgHappiness * 0.35 + salaryScore * 0.25
      : avgMorale * 0.45 + avgHappy * 0.35 + salaryScore * 0.2;
  const kpi3 = clampScore(kpi3Raw, 8, 100);

  const weightedKpi = kpi1 * 0.38 + kpi2 * 0.34 + kpi3 * 0.28;
  const kpiScore = clampScore(weightedKpi - extraPenalty * 0.45, 10, 100);

  let status: DepartmentHealthStatus = 'good';
  let statusLabel = 'Stabil';
  if (kpiScore >= 85) {
    status = 'excellent';
    statusLabel = 'Sangat Baik';
  } else if (kpiScore >= 70) {
    status = 'good';
    statusLabel = 'Stabil';
  } else if (kpiScore >= 50) {
    status = 'warning';
    statusLabel = 'Perlu Perhatian';
  } else {
    status = 'critical';
    statusLabel = 'Bermasalah';
  }

  const performanceMultiplier = getPerformanceMultiplierFromKpi(kpiScore);
  const adjustedRevenue = Math.round(rawRevenue * performanceMultiplier);

  return {
    headcount,
    rawRevenue,
    revenue: adjustedRevenue,
    payroll,
    hasHead,
    kpiScore,
    performanceMultiplier,
    performancePct: Math.round(performanceMultiplier * 100),
    status,
    statusLabel,
    kpis: [
      { id: `${dept}_kpi_1`, label: labels[0], score: kpi1 },
      { id: `${dept}_kpi_2`, label: labels[1], score: kpi2 },
      { id: `${dept}_kpi_3`, label: labels[2], score: kpi3 },
    ],
    issues,
  };
}

function computeOverallSkillAvg(skills: EmployeeSkills): number {
  return Math.round(
    (skills.kecerdasan +
      skills.manajerial +
      skills.komunikasi +
      skills.teknis +
      skills.disiplin) /
      5
  );
}

export function calculateMonthlyProjection(state: CompanyState): MonthlyProjection {
  const levelSpec = getCompanyLevelSpec(state.companyLevel);
  const empList = Object.values(state.employees);
  const headcount = getTotalHeadcount(state.employees);
  const ceoEffectiveSkills = getCeoEffectiveSkills(state);
  const ceoEffectiveDeptSkills = getCeoEffectiveDeptSkills(state);
  const ceoAvg = computeOverallEffectiveSkill(state.ceoSkills, state.ceoSpecialPerks);
  const ceoPerkOutputMult = 1 + getSpecialProductivityBonusPct(state.ceoSpecialPerks) / 100;
  const ceoBaselineRevenue = Math.round(
    8_500_000 *
      getCoreSkillRevenueMultiplier(ceoAvg) *
      ceoPerkOutputMult *
      levelSpec.marketMultiplier
  );

  const employeesByDept: Record<DepartmentId, Employee[]> = {
    executive: [],
    division: [],
    tech: [],
    marketing: [],
    finance: [],
    hr: [],
    operations: [],
    safety: [],
    enviro: [],
    supply_chain: [],
  };
  const rawRevenueByDept: Record<DepartmentId, number> = {
    executive: ceoBaselineRevenue,
    division: 0,
    tech: 0,
    marketing: 0,
    finance: 0,
    hr: 0,
    operations: 0,
    safety: 0,
    enviro: 0,
    supply_chain: 0,
  };
  const payrollByDept: Record<DepartmentId, number> = {
    executive: state.ceoSalary,
    division: 0,
    tech: 0,
    marketing: 0,
    finance: 0,
    hr: 0,
    operations: 0,
    safety: 0,
    enviro: 0,
    supply_chain: 0,
  };

  let basePayroll = 0;
  let bonusPayroll = 0;
  let moraleSum = 0;
  let happinessSum = 0;
  let ambitionSum = 0;
  let qualitySum = 0;

  const corpEffects = getCorporateUpgradeEffects(state);

  for (const emp of empList) {
    const unitCount = getEmployeeUnitCount(emp);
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
    const perPersonRev = Math.round(
      emp.baseRevenueOutput * eff * deptEquipMult * plantOutputMult * levelSpec.marketMultiplier
    );
    let rev = 0;
    let unitBaseSalary = 0;
    let bonus = 0;

    if (unitCount > 1 && Array.isArray(emp.unitMembers) && emp.unitMembers.length > 0) {
      for (let mIdx = 0; mIdx < unitCount; mIdx++) {
        const mv = resolveUnitMemberView(emp, mIdx);
        const mRev = Math.round(perPersonRev * mv.outputScale);
        const mBonus = Math.round(mv.baseSalary * (mv.bonusPercent / 100));
        rev += mRev;
        unitBaseSalary += mv.baseSalary;
        bonus += mBonus;
        moraleSum += mv.morale;
        happinessSum += mv.happiness;
        ambitionSum += mIdx === 0 ? getEmployeeEffectiveAmbition(emp) : mv.ambition;
        qualitySum += mIdx === 0 ? Math.min(100, getEmployeeEffectiveWorkQuality(emp, state)) : Math.min(100, mv.workQuality);
      }
    } else {
      rev = perPersonRev * unitCount;
      unitBaseSalary = emp.baseSalary * unitCount;
      bonus = Math.round(unitBaseSalary * (emp.bonusPercent / 100));
      moraleSum += emp.morale * unitCount;
      happinessSum += getEmployeeHappiness(emp) * unitCount;
      ambitionSum += getEmployeeEffectiveAmbition(emp) * unitCount;
      qualitySum += Math.min(100, getEmployeeEffectiveWorkQuality(emp, state)) * unitCount;
    }

    basePayroll += unitBaseSalary;
    bonusPayroll += bonus;

    employeesByDept[emp.department].push(emp);
    rawRevenueByDept[emp.department] += rev;
    payrollByDept[emp.department] += unitBaseSalary + bonus;
  }

  const avgMorale = headcount > 0 ? Math.round(moraleSum / headcount) : 85;
  const avgHappiness = headcount > 0 ? Math.round(happinessSum / headcount) : 84;
  const avgAmbition = headcount > 0 ? Math.round(ambitionSum / headcount) : 80;
  const avgQuality = headcount > 0 ? Math.round(qualitySum / headcount) : 84;

  const hasHeadMap: Record<DepartmentId, boolean> = {
    executive: true,
    division: Boolean(
      state.employees['gm_main'] ||
        state.employees['div_biztech'] ||
        state.employees['div_corp'] ||
        state.employees['div_ops_hse']
    ),
    tech: Boolean(state.employees['head_tech']),
    marketing: Boolean(state.employees['head_marketing']),
    finance: Boolean(state.employees['head_finance']),
    hr: Boolean(state.employees['head_hr']),
    operations: Boolean(state.employees['head_operations']),
    safety: Boolean(state.employees['head_safety']),
    enviro: Boolean(state.employees['head_enviro']),
    supply_chain: Boolean(state.employees['head_supply']),
  };

  const departmentBreakdown: MonthlyProjection['departmentBreakdown'] = {
    executive: evaluateDepartmentKpi(
      'executive',
      state,
      employeesByDept.executive,
      rawRevenueByDept.executive,
      payrollByDept.executive,
      hasHeadMap.executive,
      ceoEffectiveSkills,
      avgMorale,
      avgHappiness
    ),
    division: evaluateDepartmentKpi(
      'division',
      state,
      employeesByDept.division,
      rawRevenueByDept.division,
      payrollByDept.division,
      hasHeadMap.division,
      ceoEffectiveSkills,
      avgMorale,
      avgHappiness
    ),
    tech: evaluateDepartmentKpi(
      'tech',
      state,
      employeesByDept.tech,
      rawRevenueByDept.tech,
      payrollByDept.tech,
      hasHeadMap.tech,
      ceoEffectiveSkills,
      avgMorale,
      avgHappiness
    ),
    marketing: evaluateDepartmentKpi(
      'marketing',
      state,
      employeesByDept.marketing,
      rawRevenueByDept.marketing,
      payrollByDept.marketing,
      hasHeadMap.marketing,
      ceoEffectiveSkills,
      avgMorale,
      avgHappiness
    ),
    finance: evaluateDepartmentKpi(
      'finance',
      state,
      employeesByDept.finance,
      rawRevenueByDept.finance,
      payrollByDept.finance,
      hasHeadMap.finance,
      ceoEffectiveSkills,
      avgMorale,
      avgHappiness
    ),
    hr: evaluateDepartmentKpi(
      'hr',
      state,
      employeesByDept.hr,
      rawRevenueByDept.hr,
      payrollByDept.hr,
      hasHeadMap.hr,
      ceoEffectiveSkills,
      avgMorale,
      avgHappiness
    ),
    operations: evaluateDepartmentKpi(
      'operations',
      state,
      employeesByDept.operations,
      rawRevenueByDept.operations,
      payrollByDept.operations,
      hasHeadMap.operations,
      ceoEffectiveSkills,
      avgMorale,
      avgHappiness
    ),
    safety: evaluateDepartmentKpi(
      'safety',
      state,
      employeesByDept.safety,
      rawRevenueByDept.safety,
      payrollByDept.safety,
      hasHeadMap.safety,
      ceoEffectiveSkills,
      avgMorale,
      avgHappiness
    ),
    enviro: evaluateDepartmentKpi(
      'enviro',
      state,
      employeesByDept.enviro,
      rawRevenueByDept.enviro,
      payrollByDept.enviro,
      hasHeadMap.enviro,
      ceoEffectiveSkills,
      avgMorale,
      avgHappiness
    ),
    supply_chain: evaluateDepartmentKpi(
      'supply_chain',
      state,
      employeesByDept.supply_chain,
      rawRevenueByDept.supply_chain,
      payrollByDept.supply_chain,
      hasHeadMap.supply_chain,
      ceoEffectiveSkills,
      avgMorale,
      avgHappiness
    ),
  };

  const populatedDeptEntries = Object.values(departmentBreakdown).filter(
    (entry) => entry.status !== 'locked' && entry.status !== 'vacant'
  );
  const avgKpiScore =
    populatedDeptEntries.length > 0
      ? Math.round(
          populatedDeptEntries.reduce((sum, entry) => sum + entry.kpiScore, 0) /
            populatedDeptEntries.length
        )
      : 80;
  const troubledDeptCount = Object.values(departmentBreakdown).filter(
    (entry) => entry.status === 'critical' || entry.status === 'warning'
  ).length;

  const employeeRevenue = Object.values(departmentBreakdown).reduce(
    (sum, entry) => sum + entry.revenue,
    0
  );

  const mktHead = state.employees['head_marketing'];
  const mktSynergyPct = mktHead
    ? Math.min(10, (getEmployeeEffectiveSkills(mktHead).komunikasi / MAX_CORE_SKILL) * 10)
    : 0;

  const techHead = state.employees['head_tech'];
  const techSynergyPct = techHead
    ? Math.min(8, (getEmployeeEffectiveSkills(techHead).teknis / MAX_CORE_SKILL) * 8)
    : 0;

  const boardCount =
    (state.companyLevel >= 12 ? 1 : 0) +
    ['board_strategy', 'board_audit'].filter((id) => Boolean(state.employees[id])).length;
  const boardSynergyPct = boardCount * 2;

  const activePlantSynergyUnits = (state.foundedPlants ?? []).reduce((sum, fp) => {
    const spec = BUSINESS_PLANTS.find((p) => p.id === fp.plantId);
    if (!spec || !state.employees[spec.plantHeadSlotId]) return sum;
    const expLvl = getPlantExpansionLevel(fp);
    return sum + 1 + (expLvl - 1) * 0.5;
  }, 0);
  const plantSynergyPct = Math.min(25, Math.round(activePlantSynergyUnits * 2));

  const eventMult = state.activeRevenueBoost ? state.activeRevenueBoost.multiplier : 1;
  const clampedMomentum = Math.max(0.82, Math.min(1.22, state.businessMomentumMod ?? 1));
  const momentumPct = (clampedMomentum - 1) * 100;
  const corpBoostPct = corpEffects.companyOutputPct + corpEffects.coopRevenuePct;
  const totalOrgBonusMult = Math.max(
    0.75,
    1 +
      (mktSynergyPct +
        techSynergyPct +
        boardSynergyPct +
        plantSynergyPct +
        momentumPct +
        corpBoostPct) /
        100
  );

  const indukRevenue = Math.round(employeeRevenue * totalOrgBonusMult * eventMult);

  const acquiredList = state.acquiredCompanies ?? [];
  const acquiredCount = acquiredList.length;
  const acquiredRevenue = acquiredList.reduce((sum, item) => sum + item.monthlyRevenue, 0);
  const acquiredCost = acquiredList.reduce((sum, item) => sum + item.monthlyOperatingCost, 0);
  const acquiredNetProfit = acquiredRevenue - acquiredCost;
  const acquiredValuationBonus = acquiredList.reduce((sum, item) => {
    const spec = ACQUISITION_TARGETS.find((t) => t.id === item.targetId);
    return sum + (spec ? spec.valuationBonus : Math.round(item.purchasePrice * 1.4));
  }, 0);

  const grossRevenue = indukRevenue + acquiredRevenue;

  const rawFixedOverhead = levelSpec.baseOverhead + headcount * levelSpec.perHeadOverhead;
  const rawOpsCogs = Math.round(
    indukRevenue * (0.11 + Math.min(0.18, state.companyLevel * 0.009))
  );
  const rawOverhead = rawFixedOverhead + rawOpsCogs;
  const finHead = state.employees['head_finance'];
  const finSavings = finHead
    ? Math.min(
        0.22,
        0.07 + (getEmployeeEffectiveSkills(finHead).kecerdasan / MAX_CORE_SKILL) * 0.15
      )
    : 0;
  const safetySavings = state.employees['head_safety'] ? 0.03 : 0;
  const execSupportSavings =
    (state.employees['exec_secretary'] ? 0.025 : 0) + (state.employees['exec_legal'] ? 0.035 : 0);
  const focusSavings = state.strategicFocus === 'efficiency' ? 0.06 : 0;
  const totalOverheadSavings = Math.min(
    0.28,
    finSavings + safetySavings + execSupportSavings + focusSavings
  );
  const officeOverhead = Math.round(rawOverhead * (1 - totalOverheadSavings));

  const benefitsMonthlyCost = corpEffects.benefitsMonthlyCost;
  const equipmentMonthlyUpkeep = corpEffects.equipmentMonthlyUpkeep;
  const assetsMonthlyUpkeep = corpEffects.assetsMonthlyUpkeep;
  const corporateUpgradeCost = corpEffects.totalUpkeepCost;

  const totalPayroll = basePayroll + bonusPayroll;
  const ceoDraw = state.ceoSalary;
  const netProfit =
    grossRevenue -
    totalPayroll -
    officeOverhead -
    corporateUpgradeCost -
    acquiredCost -
    ceoDraw;

  const enviroValuationBonus = state.employees['head_enviro'] ? 0.05 : 0;
  const boardValuationMult =
    1 + boardCount * 0.1 + (state.employees['exec_affairs'] ? 0.08 : 0) + enviroValuationBonus;
  const annualizedRevenue = indukRevenue * 12;
  const annualizedProfit = Math.max(
    0,
    (indukRevenue - totalPayroll - officeOverhead - corporateUpgradeCost - ceoDraw) * 12
  );
  const valuation = Math.max(
    state.cash,
    Math.round(
      state.cash +
        acquiredValuationBonus +
        (annualizedRevenue * 1.1 + annualizedProfit * 2.5) *
          levelSpec.valuationScale *
          boardValuationMult
    )
  );

  return {
    grossRevenue,
    basePayroll,
    bonusPayroll,
    totalPayroll,
    officeOverhead,
    benefitsMonthlyCost,
    equipmentMonthlyUpkeep,
    assetsMonthlyUpkeep,
    corporateUpgradeCost,
    ceoDraw,
    netProfit,
    avgMorale,
    avgHappiness,
    avgAmbition,
    avgQuality,
    avgKpiScore,
    troubledDeptCount,
    headcount,
    valuation,
    acquiredCount,
    acquiredRevenue,
    acquiredCost,
    acquiredNetProfit,
    departmentBreakdown,
  };
}

export function getEffectiveRecruitmentFee(slotId: string, state: CompanyState): number {
  const slot = ORG_SLOTS.find((s) => s.slotId === slotId);
  if (!slot) return 0;
  const hrHead = state.employees['head_hr'];
  const hrSkill = hrHead ? getEmployeeEffectiveOverallSkill(hrHead) : 0;
  const discount = hrHead ? 0.18 + Math.min(0.18, (hrSkill / MAX_CORE_SKILL) * 0.18) : 0;
  return Math.round(slot.recruitmentCost * (1 - discount));
}

export function computeNextMonthMorale(emp: Employee, state: CompanyState): number {
  const salaryRatio = emp.baseSalary / Math.max(1, emp.marketSalary);
  const aura = getEmployeeLeadershipAura(emp.slotId, state);
  const corp = getCorporateUpgradeEffects(state);
  let delta = 0;

  if (salaryRatio >= 1.15) delta += 5;
  else if (salaryRatio >= 1.02) delta += 2;
  else if (salaryRatio >= 0.92) delta -= 1;
  else if (salaryRatio >= 0.8) delta -= 5;
  else delta -= 10;

  if (emp.bonusPercent >= 20) delta += 5;
  else if (emp.bonusPercent >= 10) delta += 3;
  else if (emp.bonusPercent >= 5) delta += 1;

  const hrHead = state.employees['head_hr'];
  if (hrHead) {
    delta += (hrHead.skills?.komunikasi ?? 110) >= 180 ? 3 : 2;
  }
  if (state.strategicFocus === 'culture') delta += 3;
  if (state.strategicFocus === 'growth') delta -= 1;

  // Head Leadership Aura + Company Benefits & Assets
  delta += aura.moraleBonusPct + Math.min(14, Math.round(corp.moraleDelta * 0.25));

  // High discipline (personal + Head aura) reduces monthly morale fatigue
  const discipline = emp.skills?.disiplin ?? 75;
  const disciplineProtection = discipline >= 180 ? -1 : 0;
  delta -= Math.max(
    0,
    1 + emp.trait.moraleDecayMod + disciplineProtection - aura.moraleDecayShield
  );

  return Math.max(5, Math.min(100, emp.morale + delta));
}

export function computeNextMonthVitals(
  emp: Employee,
  state: CompanyState
): { morale: number; happiness: number; ambition: number; workQuality: number } {
  const aura = getEmployeeLeadershipAura(emp.slotId, state);
  const corp = getCorporateUpgradeEffects(state);
  const nextMorale = computeNextMonthMorale(emp, state);
  const salaryRatio = emp.baseSalary / Math.max(1, emp.marketSalary);
  const currentHappy = getEmployeeHappiness(emp);
  const currentAmbition = getEmployeeAmbition(emp);
  const currentQuality = getEmployeeWorkQuality(emp);

  let happyDelta = 0;
  if (salaryRatio >= 1.12) happyDelta += 3;
  else if (salaryRatio < 0.88) happyDelta -= 5;
  if (emp.bonusPercent >= 15) happyDelta += 2;
  if (state.strategicFocus === 'culture') happyDelta += 3;
  if (state.strategicFocus === 'growth') happyDelta -= 1;
  if (state.employees['head_hr']) happyDelta += 1;
  // Head Leadership Aura + Company Benefits & Assets
  happyDelta += aura.happinessBonusPct + Math.min(14, Math.round(corp.happinessDelta * 0.25));
  happyDelta -= Math.max(0, 1 + emp.trait.moraleDecayMod - aura.moraleDecayShield);
  const nextHappy = Math.max(5, Math.min(100, currentHappy + happyDelta));

  let ambitionDelta = 0;
  if (state.strategicFocus === 'growth') ambitionDelta += 2;
  if (emp.bonusPercent >= 10) ambitionDelta += 2;
  if (emp.lastPromotedMonth === state.month) ambitionDelta += 3;
  ambitionDelta += aura.ambitionBonusPct + Math.min(10, Math.round(corp.ambitionDelta * 0.25));
  if (nextHappy < 45) ambitionDelta -= 4;
  else ambitionDelta -= 1; // gentle baseline cooling unless fed by programs/promotions
  const nextAmbition = Math.max(10, Math.min(100, currentAmbition + ambitionDelta));

  const overallSkill = getEmployeeEffectiveOverallSkill(emp);
  const overallSkillQualityScore = Math.min(100, 56 + (overallSkill / MAX_CORE_SKILL) * 44);
  const targetQuality = Math.round(
    Math.min(
      100,
      overallSkillQualityScore * 0.4 +
        nextHappy * 0.32 +
        nextAmbition * 0.28 +
        (aura.qualityBonusPct + corp.qualityBonus * 0.15) * 0.35
    )
  );
  const maxStep = aura.qualityBonusPct > 0 || corp.qualityBonus > 0 ? 5 : 4;
  const qualityStep =
    Math.sign(targetQuality - currentQuality) *
    Math.min(maxStep, Math.abs(targetQuality - currentQuality));
  const nextQuality = Math.max(15, Math.min(100, currentQuality + qualityStep));

  return {
    morale: nextMorale,
    happiness: nextHappy,
    ambition: nextAmbition,
    workQuality: nextQuality,
  };
}

export function getEmployeePerPersonOutput(emp: Employee, state: CompanyState): number {
  const levelSpec = getCompanyLevelSpec(state.companyLevel);
  const ceoEffectiveSkills = getCeoEffectiveSkills(state);
  const ceoEffectiveDeptSkills = getCeoEffectiveDeptSkills(state);
  const eff = getEmployeeEffectiveness(
    emp,
    state.employees,
    state.strategicFocus,
    ceoEffectiveSkills.manajerial,
    state.companyLevel,
    ceoEffectiveSkills,
    ceoEffectiveDeptSkills
  );
  const plantOutputMult = getPlantOutputMultiplierForSlot(emp.slotId, state);
  return Math.round(emp.baseRevenueOutput * eff * plantOutputMult * levelSpec.marketMultiplier);
}

export function getMonthlyPromotionQuota(companyLevel: number): number {
  if (companyLevel >= 17) return 6;
  if (companyLevel >= 13) return 5;
  if (companyLevel >= 8) return 4;
  if (companyLevel >= 4) return 3;
  return 2;
}

const CLASS_RANK_ORDER: Record<Employee['employmentClass'], number> = {
  non_staff: 1,
  staff: 2,
  section_head: 3,
  dept_head: 4,
  division_head: 5,
  general_manager: 6,
  board_director: 7,
  executive: 8,
};

export function getEmployeeCareerLevel(emp: Employee): number {
  const band = getCareerLevelBand(emp.employmentClass);
  if (typeof emp.careerLevel === 'number') {
    return Math.max(1, Math.min(band.max, Math.round(emp.careerLevel)));
  }
  const legacyOffset = Math.max(0, (emp.gradeLevel ?? 1) - 1);
  return Math.max(band.min, Math.min(band.max, band.min + legacyOffset));
}

export const EVALUATION_POINT_BOOST = 50;

export const LEVEL_POINT_GAPS: Record<number, number> = {
  1: 100,
  2: 150,
  3: 210,
  4: 280,
  5: 360,
  6: 400,
  7: 520,
  8: 660,
  9: 820,
  10: 960,
  11: 1100,
  12: 1280,
  13: 1450,
  14: 1680,
  15: 1900,
  16: 2200,
  17: 2500,
  18: 2900,
  19: 3400,
};

export function getRequiredLevelPoints(currentLevel: number): number {
  const clamped = Math.max(1, Math.min(19, Math.round(currentLevel)));
  return LEVEL_POINT_GAPS[clamped] ?? 3400;
}

export function getEmployeeLevelPoints(emp: Employee): number {
  return Math.max(0, Math.round(emp.levelPoints ?? 0));
}

export function getMonthlyLevelPointsGain(emp: Employee, state: CompanyState): number {
  const aura = getEmployeeLeadershipAura(emp.slotId, state);
  const corp = getCorporateUpgradeEffects(state);
  const quality = getEmployeeEffectiveWorkQuality(emp, state);
  const ambition = getEmployeeEffectiveAmbition(emp);
  const discipline = getEmployeeEffectiveSkills(emp).disiplin;

  const baseGain = 30;
  const qualityBonus = Math.round((Math.min(115, quality) / 100) * 20);
  const ambitionBonus = Math.round((ambition / 100) * 18);
  const disciplineBonus = Math.min(20, Math.round((discipline / MAX_CORE_SKILL) * 20));
  const moraleBonus = emp.morale >= 80 ? 10 : emp.morale >= 55 ? 5 : 0;
  const hrBonus = state.employees['head_hr'] ? 8 : 0;
  const focusBonus = state.strategicFocus === 'growth' ? 4 : 0;

  return Math.max(
    20,
    baseGain +
      qualityBonus +
      ambitionBonus +
      disciplineBonus +
      moraleBonus +
      hrBonus +
      focusBonus +
      aura.levelPointsBonus +
      corp.levelPointsDelta +
      corp.coopLevelPointsDelta
  );
}

export function getEmployeeGradeLevel(emp: Employee): number {
  return Math.max(1, Math.min(6, emp.gradeLevel ?? 1));
}

export function getLevelPromotionPreview(emp: Employee, state: CompanyState): {
  currentLevel: number;
  nextLevel: number;
  minLevelForClass: number;
  maxLevelForClass: number;
  isMaxLevelForClass: boolean;
  isUnderStandardLevel: boolean;
  reachesStandardThisStep: boolean;
  nextClassLabel?: string;
  alreadyPromotedThisMonth: boolean;
  readinessScore: number;
  currentPoints: number;
  requiredPoints: number;
  pointsRemaining: number;
  pointProgressPct: number;
  monthlyPointGain: number;
  estimatedMonthsRemaining: number;
  pointsReady: boolean;
  eligible: boolean;
  reason?: string;
  salaryRaisePerPerson: number;
  newMarketSalary: number;
  outputGainPerPerson: number;
  adminFee: number;
} {
  const band = getCareerLevelBand(emp.employmentClass);
  const currentLevel = getEmployeeCareerLevel(emp);
  const nextLevel = Math.min(band.max, currentLevel + 1);
  const isMaxLevelForClass = currentLevel >= band.max;
  const isUnderStandardLevel = currentLevel < band.min;
  const reachesStandardThisStep = isUnderStandardLevel && nextLevel >= band.min;
  const alreadyPromotedThisMonth = emp.lastPromotedMonth === state.month;
  const overallSkill = getEmployeeEffectiveOverallSkill(emp);
  const discipline = getEmployeeEffectiveSkills(emp).disiplin;

  const requiredPoints = getRequiredLevelPoints(currentLevel);
  const currentPoints = getEmployeeLevelPoints(emp);
  const pointsRemaining = isMaxLevelForClass ? 0 : Math.max(0, requiredPoints - currentPoints);
  const pointProgressPct = isMaxLevelForClass
    ? 100
    : Math.min(100, Math.round((currentPoints / Math.max(1, requiredPoints)) * 100));
  const monthlyPointGain = isMaxLevelForClass ? 0 : getMonthlyLevelPointsGain(emp, state);
  const estimatedMonthsRemaining =
    isMaxLevelForClass || pointsRemaining === 0
      ? 0
      : Math.max(1, Math.ceil(pointsRemaining / Math.max(1, monthlyPointGain)));
  const pointsReady = !isMaxLevelForClass && currentPoints >= requiredPoints;

  const overallSkillPct = Math.min(100, (overallSkill / MAX_CORE_SKILL) * 100);
  const disciplinePct = Math.min(100, (discipline / MAX_CORE_SKILL) * 100);

  const readinessScore = Math.min(
    100,
    Math.round(
      pointProgressPct * 0.45 +
        overallSkillPct * 0.3 +
        emp.morale * 0.15 +
        disciplinePct * 0.1
    )
  );

  // Skill minimum mengikuti level aktual karyawan (skala 300 max)
  const minSkillReq =
    currentLevel <= 5
      ? 45 + (currentLevel - 1) * 5
      : currentLevel <= 10
      ? 70 + (currentLevel - 6) * 8
      : currentLevel <= 14
      ? 110 + (currentLevel - 11) * 12
      : 160 + (currentLevel - 15) * 16;

  let eligible = true;
  let reason: string | undefined;

  if (isMaxLevelForClass) {
    eligible = false;
    reason = band.nextClassLabel
      ? `Sudah di Level maksimal (${band.max}) untuk posisi ini. Siap naik jabatan ke ${band.nextClassLabel}!`
      : `Sudah mencapai Level puncak karier (${band.max}).`;
  } else if (!pointsReady) {
    eligible = false;
    reason = `Butuh ${pointsRemaining.toLocaleString('id-ID')} poin lagi (+${monthlyPointGain}/bln · ±${estimatedMonthsRemaining} bln).`;
  } else if (emp.morale < 40) {
    eligible = false;
    reason = 'Moral minimal 40% diperlukan untuk naik level.';
  } else if (overallSkill < minSkillReq) {
    eligible = false;
    reason = `Rata-rata skill minimal ${minSkillReq} untuk naik ke Level ${currentLevel + 1}.`;
  }

  const unitCount = getEmployeeUnitCount(emp);
  const baseRaise = Math.max(
    400_000,
    Math.round((emp.baseSalary * 0.08) / 200_000) * 200_000
  );
  const slot = getSlotById(emp.slotId);
  const standardSlotMarket = slot?.defaultMarketSalary ?? emp.marketSalary;
  const standardSlotBaseTarget =
    Math.round((standardSlotMarket * 0.92) / 500_000) * 500_000;

  const salaryRaisePerPerson = reachesStandardThisStep
    ? Math.max(baseRaise, standardSlotBaseTarget - emp.baseSalary)
    : baseRaise;
  const newMarketSalary = reachesStandardThisStep
    ? Math.max(emp.marketSalary, standardSlotMarket)
    : emp.marketSalary + Math.round(baseRaise * 0.8);

  const currentPerPersonOut = getEmployeePerPersonOutput(emp, state);
  const outputGainPerPerson = Math.round(currentPerPersonOut * 0.05);
  const adminFee = Math.round((emp.baseSalary * 0.12 * Math.min(unitCount, 5)) / 100_000) * 100_000;

  return {
    currentLevel,
    nextLevel,
    minLevelForClass: band.min,
    maxLevelForClass: band.max,
    isMaxLevelForClass,
    isUnderStandardLevel,
    reachesStandardThisStep,
    nextClassLabel: band.nextClassLabel,
    alreadyPromotedThisMonth,
    readinessScore,
    currentPoints,
    requiredPoints,
    pointsRemaining,
    pointProgressPct,
    monthlyPointGain,
    estimatedMonthsRemaining,
    pointsReady,
    eligible,
    reason,
    salaryRaisePerPerson,
    newMarketSalary,
    outputGainPerPerson,
    adminFee,
  };
}

export const MIN_STRUCTURAL_PROMOTION_READINESS = 75;

export function getStructuralPromotionPreview(
  emp: Employee,
  targetSlotId: string,
  state: CompanyState,
  mode: 'regular' | 'special' = 'regular'
): {
  currentLevel: number;
  requiredLevel: number;
  targetEntryLevel: number;
  levelsNeeded: number;
  isAccelerated: boolean;
  isDirectSubordinate: boolean;
  isCrossDepartment: boolean;
  isCrossPlant: boolean;
  adjustmentLabel: string;
  readinessScore: number;
  eligible: boolean;
  reason?: string;
  internalFee: number;
  newBaseSalary: number;
  newMarketSalary: number;
  estimatedNewOutput: number;
  targetDeptSkillKey: DeptSkillKey;
  targetDeptSkillLabel: string;
  employeeTargetDeptScore: number;
  minTargetDeptScore: number;
  deptSkillQualified: boolean;
} | null {
  const targetSlot = getSlotById(targetSlotId);
  if (!targetSlot) return null;

  const sourceOrder = CLASS_RANK_ORDER[emp.employmentClass] ?? 1;
  const targetOrder = CLASS_RANK_ORDER[targetSlot.employmentClass] ?? 1;
  if (sourceOrder >= targetOrder) return null;

  const empSlot = getSlotById(emp.slotId);
  const foundedPlantIds = getFoundedPlantIds(state);
  const isDirectSubordinate =
    targetSlot.slotBranch === 'board'
      ? emp.employmentClass === 'general_manager'
      : Boolean(
          empSlot &&
            getVisibleParentSlotId(
              empSlot,
              state.companyLevel,
              state.employees,
              false,
              foundedPlantIds
            ) === targetSlot.slotId
        );

  const isCrossPlant = (empSlot?.requiresPlantId ?? 'ho') !== (targetSlot.requiresPlantId ?? 'ho');
  const isCrossDepartment =
    emp.department !== targetSlot.department && targetSlot.department !== 'division';
  const adjustmentLabel = isCrossPlant
    ? 'Lintas Unit / Plant · Adjustment'
    : isCrossDepartment
    ? 'Lintas Departemen · Adjustment'
    : 'Loncat Jalur · Adjustment';

  const sourceBand = getCareerLevelBand(emp.employmentClass);
  const targetBand = getCareerLevelBand(targetSlot.employmentClass);

  const currentLevel = getEmployeeCareerLevel(emp);
  // Acuan standar minimal adalah level masuk jabatan tujuan (atau maks jenjang tepat di bawahnya)
  const requiredLevel = Math.max(sourceBand.max, targetBand.min - 1);
  const levelsNeeded = Math.max(0, targetBand.min - currentLevel);
  const isAccelerated = currentLevel < requiredLevel;

  const overallSkill = getEmployeeEffectiveOverallSkill(emp);
  const manajerial = getEmployeeEffectiveSkills(emp).manajerial;
  const targetDeptReq = getSlotDeptRequirement(targetSlotId);
  const empEffDeptSkills = getEmployeeEffectiveDeptSkills(emp);
  const employeeTargetDeptScore = empEffDeptSkills[targetDeptReq.requiredDeptSkill];
  const deptSkillQualified = employeeTargetDeptScore >= targetDeptReq.minDeptSkill;
  const sameDept =
    emp.department === targetSlot.department || targetSlot.department === 'division';

  const overallSkillPct = Math.min(100, (overallSkill / MAX_CORE_SKILL) * 100);
  const manajerialPct = Math.min(100, (manajerial / MAX_CORE_SKILL) * 100);

  const readinessScore = Math.min(
    100,
    Math.round(
      Math.min(1, currentLevel / Math.max(1, targetBand.min)) * 30 +
        overallSkillPct * 0.25 +
        manajerialPct * 0.15 +
        employeeTargetDeptScore * 0.22 +
        (sameDept ? 8 : 0)
    )
  );

  const meetsReadiness = readinessScore >= MIN_STRUCTURAL_PROMOTION_READINESS;
  const eligible = (mode === 'special' ? true : isDirectSubordinate) && meetsReadiness;
  const reason =
    mode === 'regular' && !isDirectSubordinate
      ? 'Kandidat lintas departemen/jalur akan diproses dengan penyesuaian skill.'
      : !meetsReadiness
      ? `Kesiapan ${readinessScore}% belum memenuhi minimal ${MIN_STRUCTURAL_PROMOTION_READINESS}%. Tingkatkan level, skill, atau kirim training terlebih dahulu.`
      : isAccelerated
      ? `Status tetap Lv. ${currentLevel} & gaji belum naik (acuan standar ${targetBand.min} · akan disesuaikan bertahap).`
      : mode === 'special'
      ? `${adjustmentLabel} · +4 penyesuaian skill departemen tujuan.`
      : undefined;

  const externalFee = getEffectiveRecruitmentFee(targetSlotId, state);
  const internalFee = isAccelerated
    ? 0
    : Math.round((externalFee * (mode === 'special' ? 0.6 : 0.45)) / 100_000) * 100_000;

  const targetEntryLevel = isAccelerated ? currentLevel : targetBand.min;
  const newBaseSalary = isAccelerated
    ? emp.baseSalary
    : Math.max(
        emp.baseSalary + 1_000_000,
        Math.round((targetSlot.defaultMarketSalary * 0.92) / 500_000) * 500_000
      );
  const newMarketSalary = isAccelerated ? emp.marketSalary : targetSlot.defaultMarketSalary;

  const levelSpec = getCompanyLevelSpec(state.companyLevel);
  const skillBoostRatio = getCoreSkillRevenueMultiplier(Math.min(MAX_CORE_SKILL, overallSkill + 6));
  const maturityScale = isAccelerated
    ? Math.max(0.55, Math.min(0.95, 0.52 + (currentLevel / Math.max(1, targetBand.min)) * 0.43))
    : 1;
  const estimatedNewOutput = Math.round(
    targetSlot.defaultBaseRevenue *
      skillBoostRatio *
      maturityScale *
      (1 + emp.trait.productivityMod * 0.75) *
      levelSpec.marketMultiplier
  );

  return {
    currentLevel,
    requiredLevel,
    targetEntryLevel,
    levelsNeeded,
    isAccelerated,
    isDirectSubordinate,
    isCrossDepartment,
    isCrossPlant,
    adjustmentLabel,
    readinessScore,
    eligible,
    reason,
    internalFee,
    newBaseSalary,
    newMarketSalary,
    estimatedNewOutput,
    targetDeptSkillKey: targetDeptReq.requiredDeptSkill,
    targetDeptSkillLabel: DEPT_SKILL_BY_KEY[targetDeptReq.requiredDeptSkill].shortLabel,
    employeeTargetDeptScore,
    minTargetDeptScore: targetDeptReq.minDeptSkill,
    deptSkillQualified,
  };
}

export function getDirectSubordinateEmployees(
  targetSlotId: string,
  state: CompanyState
): Employee[] {
  const targetSlot = getSlotById(targetSlotId);
  if (!targetSlot) return [];
  const targetOrder = CLASS_RANK_ORDER[targetSlot.employmentClass] ?? 1;
  const foundedPlantIds = getFoundedPlantIds(state);

  return Object.values(state.employees)
    .filter((emp) => {
      if (emp.slotId === targetSlotId) return false;
      const empOrder = CLASS_RANK_ORDER[emp.employmentClass] ?? 1;
      if (empOrder >= targetOrder) return false;
      if (targetSlot.slotBranch === 'board') {
        return emp.employmentClass === 'general_manager';
      }
      const empSlot = getSlotById(emp.slotId);
      if (!empSlot) return false;
      return (
        getVisibleParentSlotId(
          empSlot,
          state.companyLevel,
          state.employees,
          false,
          foundedPlantIds
        ) === targetSlotId
      );
    })
    .sort((a, b) => {
      const lvlDiff = getEmployeeCareerLevel(b) - getEmployeeCareerLevel(a);
      if (lvlDiff !== 0) return lvlDiff;
      return getEmployeeEffectiveOverallSkill(b) - getEmployeeEffectiveOverallSkill(a);
    });
}

export function getDirectVacantChildSlots(
  parentSlotId: string,
  state: CompanyState
): OrgSlot[] {
  const parentSlot = getSlotById(parentSlotId);
  if (!parentSlot) return [];
  const parentOrder = CLASS_RANK_ORDER[parentSlot.employmentClass] ?? 1;
  const foundedPlantIds = getFoundedPlantIds(state);

  return ORG_SLOTS.filter((slot) => {
    if (state.employees[slot.slotId]) return false;
    if (!isSlotUnlockedAtLevel(slot, state.companyLevel, foundedPlantIds, state.employees)) {
      return false;
    }
    const slotOrder = CLASS_RANK_ORDER[slot.employmentClass] ?? 1;
    if (slotOrder >= parentOrder) return false;
    if (parentSlot.slotBranch === 'board') {
      return slot.employmentClass === 'general_manager';
    }
    return (
      getVisibleParentSlotId(
        slot,
        state.companyLevel,
        state.employees,
        false,
        foundedPlantIds
      ) === parentSlotId
    );
  }).sort((a, b) => a.tier - b.tier);
}

export function applyVitalDeltas(
  emp: Employee,
  deltas: { morale: number; happiness: number; ambition: number; quality: number }
): Employee {
  return {
    ...emp,
    morale: Math.max(5, Math.min(100, Math.round(emp.morale + deltas.morale))),
    happiness: Math.max(5, Math.min(100, Math.round(getEmployeeHappiness(emp) + deltas.happiness))),
    ambition: Math.max(5, Math.min(100, Math.round(getEmployeeAmbition(emp) + deltas.ambition))),
    workQuality: Math.max(
      10,
      Math.min(100, Math.round(getEmployeeWorkQuality(emp) + deltas.quality))
    ),
  };
}

export function buildEmotionReactionItem(
  beforeEmp: Employee,
  afterEmp: Employee,
  reactionTitle: string,
  reactionTone: 'positive' | 'warning' | 'negative',
  quote: string
): EmotionReactionItem {
  return {
    slotId: afterEmp.slotId,
    name: afterEmp.name,
    roleTitle: afterEmp.roleTitle,
    department: afterEmp.department,
    avatarId: afterEmp.avatarId,
    avatarUrl: afterEmp.avatarUrl,
    initials: afterEmp.initials,
    reactionTitle,
    reactionTone,
    quote,
    moraleBefore: Math.round(beforeEmp.morale),
    moraleAfter: Math.round(afterEmp.morale),
    happinessBefore: getEmployeeHappiness(beforeEmp),
    happinessAfter: getEmployeeHappiness(afterEmp),
    ambitionBefore: getEmployeeAmbition(beforeEmp),
    ambitionAfter: getEmployeeAmbition(afterEmp),
    qualityBefore: getEmployeeWorkQuality(beforeEmp),
    qualityAfter: getEmployeeWorkQuality(afterEmp),
  };
}

export interface DemotionReplacementCandidate {
  emp: Employee;
  readinessScore: number;
  performanceScore: number;
  deptSkillScore: number;
  minDeptSkill: number;
  deptSkillQualified: boolean;
  unitCount: number;
}

export interface DemotionMetricCheck {
  key: 'dept_skill' | 'quality' | 'morale' | 'happiness' | 'effectiveness';
  label: string;
  valueLabel: string;
  targetLabel: string;
  passed: boolean;
}

export interface DemotionAssessment {
  emp: Employee;
  performanceScore: number;
  effectivenessPct: number;
  qualityScore: number;
  happinessScore: number;
  ambitionScore: number;
  deptSkillScore: number;
  minDeptSkill: number;
  deptSkillLabel: string;
  status: 'kritis' | 'peringatan' | 'sehat';
  poorReasons: string[];
  metrics: DemotionMetricCheck[];
  canDemote: boolean;
  directReplacements: DemotionReplacementCandidate[];
  vacantLowerSlots: OrgSlot[];
}

export function getDemotionAssessment(
  emp: Employee,
  state: CompanyState
): DemotionAssessment {
  const rankOrder = CLASS_RANK_ORDER[emp.employmentClass] ?? 1;
  const ceoEffSkills = getCeoEffectiveSkills(state);
  const ceoEffDeptSkills = getCeoEffectiveDeptSkills(state);
  const eff = getEmployeeEffectiveness(
    emp,
    state.employees,
    state.strategicFocus,
    ceoEffSkills.manajerial,
    state.companyLevel,
    ceoEffSkills,
    ceoEffDeptSkills
  );
  const effectivenessPct = Math.round(eff * 100);
  const qualityScore = getEmployeeEffectiveWorkQuality(emp, state);
  const happinessScore = getEmployeeHappiness(emp);
  const ambitionScore = getEmployeeEffectiveAmbition(emp);
  const roleDept = getEmployeeRoleDeptSkillScore(emp);

  const deptRatioPct = Math.min(100, (roleDept.score / Math.max(1, roleDept.minRequired)) * 90);
  const effRatioPct = Math.min(100, (eff / 1.0) * 90);
  const performanceScore = Math.max(
    5,
    Math.min(
      100,
      Math.round(
        Math.min(100, qualityScore) * 0.34 +
          emp.morale * 0.22 +
          deptRatioPct * 0.24 +
          effRatioPct * 0.2
      )
    )
  );

  const deptPassed = roleDept.score >= roleDept.minRequired;
  const qualityPassed = qualityScore >= 65;
  const moralePassed = emp.morale >= 55;
  const happinessPassed = happinessScore >= 55;
  const effPassed = eff >= 0.85;

  const metrics: DemotionMetricCheck[] = [
    {
      key: 'dept_skill',
      label: roleDept.skillMeta.shortLabel,
      valueLabel: `${roleDept.score}`,
      targetLabel: `min. ${roleDept.minRequired}`,
      passed: deptPassed,
    },
    {
      key: 'quality',
      label: 'Kualitas Kerja',
      valueLabel: `${qualityScore}%`,
      targetLabel: 'min. 65%',
      passed: qualityPassed,
    },
    {
      key: 'morale',
      label: 'Moral',
      valueLabel: `${emp.morale}%`,
      targetLabel: 'min. 55%',
      passed: moralePassed,
    },
    {
      key: 'happiness',
      label: 'Rasa Happy',
      valueLabel: `${happinessScore}%`,
      targetLabel: 'min. 55%',
      passed: happinessPassed,
    },
    {
      key: 'effectiveness',
      label: 'Efektivitas',
      valueLabel: `${effectivenessPct}%`,
      targetLabel: 'min. 85%',
      passed: effPassed,
    },
  ];

  const poorReasons: string[] = [];
  if (!deptPassed) {
    const gap = roleDept.minRequired - roleDept.score;
    poorReasons.push(
      `Skill ${roleDept.skillMeta.shortLabel} di bawah standar (${roleDept.score}/${roleDept.minRequired}, kurang ${gap})`
    );
  }
  if (!qualityPassed) {
    poorReasons.push(`Kualitas kerja rendah (${qualityScore}% < 65%)`);
  }
  if (!moralePassed) {
    poorReasons.push(`Moral melemah (${emp.morale}% < 55%)`);
  }
  if (!happinessPassed) {
    poorReasons.push(`Rasa happy rendah (${happinessScore}% < 55%)`);
  }
  if (!effPassed) {
    poorReasons.push(`Efektivitas output rendah (${effectivenessPct}% < 85%)`);
  }

  const status: DemotionAssessment['status'] =
    performanceScore < 60 || poorReasons.length >= 2
      ? 'kritis'
      : performanceScore < 72 || poorReasons.length === 1
      ? 'peringatan'
      : 'sehat';

  if (poorReasons.length === 0 && status !== 'sehat') {
    poorReasons.push(`Skor kinerja gabungan rendah (${performanceScore}/100 < 72)`);
  }

  const directSubs = getDirectSubordinateEmployees(emp.slotId, state);
  const directReplacements: DemotionReplacementCandidate[] = directSubs
    .map((sub) => {
      const subPromo = getStructuralPromotionPreview(sub, emp.slotId, state, 'regular');
      const subEff = getEmployeeEffectiveness(
        sub,
        state.employees,
        state.strategicFocus,
        ceoEffSkills.manajerial,
        state.companyLevel,
        ceoEffSkills,
        ceoEffDeptSkills
      );
      const subQual = getEmployeeEffectiveWorkQuality(sub, state);
      const subRoleDept = getEmployeeRoleDeptSkillScore(sub);
      const subPerf = Math.max(
        5,
        Math.min(
          100,
          Math.round(
            Math.min(100, subQual) * 0.34 +
              sub.morale * 0.22 +
              Math.min(100, (subRoleDept.score / Math.max(1, subRoleDept.minRequired)) * 90) * 0.24 +
              Math.min(100, (subEff / 1.0) * 90) * 0.2
          )
        )
      );
      return {
        emp: sub,
        readinessScore: subPromo?.readinessScore ?? subPerf,
        performanceScore: subPerf,
        deptSkillScore: subPromo?.employeeTargetDeptScore ?? subRoleDept.score,
        minDeptSkill: subPromo?.minTargetDeptScore ?? roleDept.minRequired,
        deptSkillQualified: subPromo?.deptSkillQualified ?? false,
        unitCount: getEmployeeUnitCount(sub),
      };
    })
    .sort((a, b) => {
      if (b.readinessScore !== a.readinessScore) return b.readinessScore - a.readinessScore;
      return b.performanceScore - a.performanceScore;
    });

  const vacantLowerSlots = getDirectVacantChildSlots(emp.slotId, state);
  const canDemote =
    rankOrder > 1 && (directReplacements.length > 0 || vacantLowerSlots.length > 0);

  return {
    emp,
    performanceScore,
    effectivenessPct,
    qualityScore,
    happinessScore,
    ambitionScore,
    deptSkillScore: roleDept.score,
    minDeptSkill: roleDept.minRequired,
    deptSkillLabel: roleDept.skillMeta.shortLabel,
    status,
    poorReasons,
    metrics,
    canDemote,
    directReplacements,
    vacantLowerSlots,
  };
}

export function getDemotionPreview(
  managerEmp: Employee,
  lowerSlotId: string,
  replacementSubEmp: Employee | null,
  state: CompanyState,
  customTargetLevel?: number
): {
  lowerSlot: OrgSlot;
  lowerBand: { min: number; max: number; label: string };
  managerOldLevel: number;
  managerNewLevel: number;
  managerOldSalary: number;
  managerNewSalary: number;
  managerNewOutput: number;
  replacementPreview: ReturnType<typeof getStructuralPromotionPreview>;
} | null {
  const lowerSlot = getSlotById(lowerSlotId);
  if (!lowerSlot) return null;

  const lowerBand = getCareerLevelBand(lowerSlot.employmentClass);
  const managerOldLevel = getEmployeeCareerLevel(managerEmp);
  const defaultNewLevel = Math.max(
    lowerBand.min,
    Math.min(managerOldLevel, lowerBand.max)
  );
  const managerNewLevel =
    typeof customTargetLevel === 'number' && Number.isFinite(customTargetLevel)
      ? Math.max(lowerBand.min, Math.min(lowerBand.max, Math.round(customTargetLevel)))
      : defaultNewLevel;
  const bandSpan = Math.max(1, lowerBand.max - lowerBand.min);
  const levelRatio =
    lowerBand.max === lowerBand.min
      ? 1
      : (managerNewLevel - lowerBand.min) / bandSpan;
  const levelSalaryFactor = 0.78 + levelRatio * 0.22;
  const targetLowerSalary = Math.max(
    4_000_000,
    Math.round((lowerSlot.defaultMarketSalary * 0.9 * levelSalaryFactor) / 500_000) * 500_000
  );
  const managerNewSalary = Math.min(managerEmp.baseSalary, targetLowerSalary);
  const managerNewOutput = lowerSlot.defaultBaseRevenue;

  const replacementPreview = replacementSubEmp
    ? getStructuralPromotionPreview(replacementSubEmp, managerEmp.slotId, state, 'special')
    : null;

  return {
    lowerSlot,
    lowerBand: { min: lowerBand.min, max: lowerBand.max, label: lowerBand.label },
    managerOldLevel,
    managerNewLevel,
    managerOldSalary: managerEmp.baseSalary,
    managerNewSalary,
    managerNewOutput,
    replacementPreview,
  };
}

