import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  LogOut,
  ClipboardList,
  MessageSquare,
  SkipForward,
  Monitor,
  Smartphone,
  Network,
  BarChart3,
  ArrowUpRight,
  Trophy,
  Sparkles,
  BookOpen,
  GitBranch,
  Briefcase,
  Building,
  Handshake,
  Crown,
  Maximize2,
  Minimize2,
  Factory,
  Cloud,
} from 'lucide-react';
import { BrandLogo } from './components/BrandLogo';
import {
  ActiveCooperation,
  ActiveTab,
  ActiveTrainingAssignment,
  ActivitiesSubView,
  Candidate,
  CompanyState,
  CompetitionResultRecord,
  CorporateEvent,
  DepartmentId,
  DeptSkillKey,
  DeviceMode,
  EducationLevel,
  Employee,
  EmployeeDeptSkills,
  EmployeeSkills,
  EmployeeVoiceMessage,
  EmotionPopupReport,
  EmotionReactionItem,
  EventChoice,
  EventOutcomeMetricItem,
  EventOutcomeReport,
  ExpansionSubView,
  FinanceSubView,
  GamePhase,
  GraduationEventItem,
  MonthlyActivity,
  OfficeSubView,
  OrgSlot,
  PersonalPerk,
  PromotionRecord,
  RankSubView,
  SkillKey,
  SolvedStudyCaseRecord,
  StrategicFocus,
} from './types/game';
import {
  CORPORATE_EVENTS,
  DEFAULT_CEO_AVATAR_ID,
  MAX_COMPANY_LEVEL,
  ORG_SLOTS,
  PROMOTION_SPECIAL_ITEMS,
  buildDeptSkillsForProfile,
  collectUsedCompanyNames,
  createStarterCeoDeptSkills,
  createStarterCeoSkills,
  createStarterEmployees,
  generateCandidatesForSlot,
  getCompanyLevelSpec,
  getEffectiveMaxEmployees,
  getSlotById,
  getSlotDeptRequirement,
  getTrainingProgramById,
  isExpandableUnitClass,
  isSlotUnlockedAtLevel,
  pickDefaultMajorForSlot,
} from './data/orgTemplates';
import {
  FEMALE_AVATARS,
  MALE_AVATARS,
  getAvatarStyleById,
  resolveFallbackAvatarId,
} from './data/avatarCatalog';
import { normalizePersonName, pickUniqueEmployeeName } from './data/namePool';
import {
  isCorrectStudyCaseChoice,
  isStudyCaseId,
  pickLevelUpStudyCase,
  pickMonthlyQuest,
} from './data/studyCases';
import {
  ACQUISITION_TARGETS,
  MAX_ACQUISITION_COMPANIES,
  evaluateAcquisitionEligibility,
} from './data/acquisitions';
import { CORPORATE_MILESTONES } from './data/milestones';
import {
  canSpinOffAsSubsidiary,
  computeExecutiveSpinOffTerms,
  generateMonthlyEmployeeVoices,
  getDeptTrainingProposalTargets,
} from './data/employeeVoice';
import {
  CEO_PERSONAL_ASSETS_100,
  COMPANY_ASSETS_CATALOG,
  COMPANY_BENEFITS_10,
  COMPETITION_CATALOG,
  COOPERATION_CATALOG,
  DIVISION_EQUIPMENT_SPECS,
  getCompanyAssetUpgradeCost,
  getCompanyBenefitUpgradeCost,
  getDivisionEquipmentUpgradeCost,
} from './data/corporateUpgrades';
import {
  BUSINESS_PLANTS,
  MAX_PLANT_EXPANSION_LEVEL,
  getFoundedPlantIds,
  getPlantBonusCapForRecord,
  getPlantExpansionLevel,
  getPlantNextExpansionCost,
  getPlantSpecById,
} from './data/businessPlants';
import {
  EVALUATION_POINT_BOOST,
  applyVitalDeltas,
  buildEmotionReactionItem,
  calculateMonthlyProjection,
  computeNextMonthVitals,
  evaluateCandidateDeptFit,
  evaluateCompetitionEntry,
  getActivityCost,
  getCorporateUpgradeEffects,
  getDemotionPreview,
  getDirectSubordinateEmployees,
  getDirectVacantChildSlots,
  getEffectiveRecruitmentFee,
  getEmployeeAmbition,
  getEmployeeCareerLevel,
  getEmployeeHappiness,
  getEmployeeLevelPoints,
  getEmployeeUnitCount,
  getEmployeeWorkQuality,
  getLevelPromotionPreview,
  getMaxActivitiesPerMonth,
  getMonthlyLevelPointsGain,
  getRequiredLevelPoints,
  getStructuralPromotionPreview,
  getTotalHeadcount,
} from './utils/simulation';
import {
  DEPARTMENT_META,
  DEPT_SKILL_BY_KEY,
  DEPT_SKILL_META,
  EDUCATION_LABELS,
  EDUCATION_RANK,
  MAX_CORE_SKILL,
  SKILL_META,
  computeOverallSkill,
  formatCompactIDR,
  formatEmployeeNumber,
  formatGameMonth,
  formatMajorDisplay,
  getCareerLevelBand,
  getCoreSkillRevenueMultiplier,
  getEmploymentClassLabel,
  getMoraleDescriptor,
} from './utils/formatters';
import { ensureUnitMembers, generateUnitMemberProfile } from './utils/unitMembers';
import { soundFX } from './utils/sound';
import { TitleMenu } from './components/TitleMenu';
import { OrgChartView } from './components/OrgChartView';
import { EmployeeInspector } from './components/EmployeeInspector';
import { FinanceReportPanel } from './components/FinanceReportPanel';
import { RankPromotionPanel } from './components/RankPromotionPanel';
import { MonthlyActivitiesPanel } from './components/MonthlyActivitiesPanel';
import { LegendPanel, LegendSectionTab } from './components/LegendPanel';
import { BusinessExpansionTreeView } from './components/BusinessExpansionTreeView';
import { AcquisitionPanel } from './components/AcquisitionPanel';
import { BusinessPlantsPanel } from './components/BusinessPlantsPanel';
import { OfficeOperationsPanel } from './components/OfficeOperationsPanel';
import { CooperationPanel, MAX_ACTIVE_COOPERATIONS } from './components/CooperationPanel';
import { CeoLifestylePanel } from './components/CeoLifestylePanel';
import { EventModal, GameOverModal } from './components/EventModal';
import { CompanyLevelModal } from './components/CompanyLevelModal';
import { GraduationModal } from './components/GraduationModal';
import { EmotionPopupModal } from './components/EmotionPopupModal';
import {
  PromotionCelebrationModal,
  PromotionCelebrationReport,
  PromotionConditionKey,
  PromotionSkillDelta,
} from './components/PromotionCelebrationModal';
import { NewSlotUnlockModal } from './components/NewSlotUnlockModal';
import {
  ActionAgendaModal,
  AgendaActionTarget,
  buildMonthlyAgendaItems,
} from './components/ActionAgendaModal';
import { EmployeeVoiceModal, VoiceActionType } from './components/EmployeeVoiceModal';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { CloudAuthModal } from './components/CloudAuthModal';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from './firebase';
import {
  CloudSaveRecord,
  isQuotaExceededError,
  loadGameFromCloud,
  saveGameToCloud,
} from './services/cloudSave';

const STORAGE_KEY = 'korpora_ceo_save_v4';
const DEVICE_MODE_KEY = 'korpora_ceo_device_mode_v1';

function buildInitialCandidates(
  initialBlockedNames?: Set<string>
): Record<string, Candidate[]> {
  const usedNames = new Set<string>(initialBlockedNames ?? []);
  const map: Record<string, Candidate[]> = {};
  for (const slot of ORG_SLOTS) {
    map[slot.slotId] = generateCandidatesForSlot(slot, 3, usedNames);
  }
  return map;
}

function makeInitialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return 'KR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatPerkEffectsLabel(
  perk: Omit<PersonalPerk, 'acquiredMonth' | 'sourceLabel'>
): string {
  const parts: string[] = [];
  for (const sk of SKILL_META) {
    const val = perk.skillBonuses[sk.key] ?? 0;
    if (val > 0) parts.push(`${sk.shortLabel} +${val}`);
  }
  if (perk.deptSkillBonuses) {
    for (const dMeta of DEPT_SKILL_META) {
      const val = perk.deptSkillBonuses[dMeta.key] ?? 0;
      if (val > 0) parts.push(`${dMeta.shortLabel} +${val}`);
    }
  }
  if (perk.productivityBonusPct) parts.push(`Output +${perk.productivityBonusPct}%`);
  if (perk.qualityBonus) parts.push(`Kualitas +${perk.qualityBonus}`);
  if (perk.ambitionBonus) parts.push(`Ambisi +${perk.ambitionBonus}`);
  return parts.join(', ');
}

function resequenceEmployeeNumbers(employees: Record<string, Employee>): {
  employees: Record<string, Employee>;
  nextEmployeeNumber: number;
} {
  type PersonEntry = {
    slotId: string;
    memberIdx: number;
    sortKey: number;
    tieTenure: number;
    tieTier: number;
  };
  const entries: PersonEntry[] = [];

  for (const [slotId, emp] of Object.entries(employees)) {
    const unitCount = getEmployeeUnitCount(emp);
    const baseNum =
      typeof emp.employeeNumber === 'number' && emp.employeeNumber >= 1
        ? emp.employeeNumber
        : 999999;
    const extraNums = Array.isArray(emp.memberEmployeeNumbers)
      ? emp.memberEmployeeNumbers
      : [];

    for (let memberIdx = 0; memberIdx < unitCount; memberIdx++) {
      const existingExtra = extraNums[memberIdx - 1];
      const sortKey =
        memberIdx === 0
          ? baseNum
          : typeof existingExtra === 'number' && existingExtra >= 1
          ? existingExtra
          : baseNum + memberIdx * 0.001;
      entries.push({
        slotId,
        memberIdx,
        sortKey,
        tieTenure: emp.tenureMonths ?? 1,
        tieTier: emp.tier ?? 99,
      });
    }
  }

  entries.sort((a, b) => {
    if (a.sortKey !== b.sortKey) return a.sortKey - b.sortKey;
    if (b.tieTenure !== a.tieTenure) return b.tieTenure - a.tieTenure;
    if (a.tieTier !== b.tieTier) return a.tieTier - b.tieTier;
    const slotCmp = a.slotId.localeCompare(b.slotId);
    if (slotCmp !== 0) return slotCmp;
    return a.memberIdx - b.memberIdx;
  });

  const primaryMap = new Map<string, number>();
  const extraMap = new Map<string, number[]>();

  entries.forEach((entry, idx) => {
    const seq = idx + 1;
    if (entry.memberIdx === 0) {
      primaryMap.set(entry.slotId, seq);
    } else {
      const arr = extraMap.get(entry.slotId) ?? [];
      arr[entry.memberIdx - 1] = seq;
      extraMap.set(entry.slotId, arr);
    }
  });

  const nextEmployees: Record<string, Employee> = {};
  for (const [slotId, emp] of Object.entries(employees)) {
    const unitCount = getEmployeeUnitCount(emp);
    const extras =
      unitCount > 1 ? (extraMap.get(slotId) ?? []).slice(0, unitCount - 1) : undefined;
    nextEmployees[slotId] = {
      ...emp,
      employeeNumber: primaryMap.get(slotId) ?? emp.employeeNumber ?? 1,
      memberEmployeeNumbers: extras && extras.length > 0 ? extras : undefined,
    };
  }

  return {
    employees: nextEmployees,
    nextEmployeeNumber: entries.length + 1,
  };
}

function normalizeLoadedCompanyState(raw: CompanyState): CompanyState {
  const normalizedEmployees: Record<string, Employee> = {};
  const rawEntries = Object.entries(raw.employees ?? {}).filter(
    ([slotId]) => slotId !== 'board_chair' && slotId !== 'exec_protocol'
  );
  const usedNumbers = new Set<number>();
  let highestAssigned = 0;

  for (const [, emp] of rawEntries) {
    if (typeof emp.employeeNumber === 'number' && emp.employeeNumber >= 1) {
      usedNumbers.add(emp.employeeNumber);
      highestAssigned = Math.max(highestAssigned, emp.employeeNumber);
    }
  }

  // Assign deterministic sequential join numbers for legacy saves missing employeeNumber
  const missingEntries = rawEntries
    .filter(([, emp]) => typeof emp.employeeNumber !== 'number' || emp.employeeNumber < 1)
    .sort(([, a], [, b]) => {
      if ((b.tenureMonths ?? 1) !== (a.tenureMonths ?? 1)) {
        return (b.tenureMonths ?? 1) - (a.tenureMonths ?? 1);
      }
      if (a.tier !== b.tier) return a.tier - b.tier;
      return a.name.localeCompare(b.name);
    });

  let fallbackCursor = 1;
  const assignedFallback = new Map<string, number>();
  for (const [slotId] of missingEntries) {
    while (usedNumbers.has(fallbackCursor)) {
      fallbackCursor += 1;
    }
    usedNumbers.add(fallbackCursor);
    assignedFallback.set(slotId, fallbackCursor);
    highestAssigned = Math.max(highestAssigned, fallbackCursor);
    fallbackCursor += 1;
  }

  const seenNames = new Set<string>();
  if (raw.ceoName) {
    seenNames.add(normalizePersonName(raw.ceoName));
  }

  const sortedEntriesForDedup = [...rawEntries].sort(([, a], [, b]) => a.tier - b.tier);

  for (const [slotId, emp] of sortedEntriesForDedup) {
    const slot = getSlotById(slotId);
    const syncedExecSupport =
      slot && slot.slotBranch === 'exec_support'
        ? {
            employmentClass: slot.employmentClass,
            roleTitle: slot.roleTitle,
            careerLevel: Math.max(
              emp.careerLevel ?? 1,
              getCareerLevelBand(slot.employmentClass).min
            ),
          }
        : {};
    const baseEmp = slot
      ? { ...emp, ...syncedExecSupport, tier: slot.tier, managerId: slot.parentSlotId }
      : emp;
    const empNumber =
      typeof baseEmp.employeeNumber === 'number' && baseEmp.employeeNumber >= 1
        ? baseEmp.employeeNumber
        : assignedFallback.get(slotId) ?? 1;

    let resolvedName = baseEmp.name;
    const nameKey = normalizePersonName(resolvedName);
    let resolvedAvatar = getAvatarStyleById(
      baseEmp.avatarId || resolveFallbackAvatarId(resolvedName, baseEmp.avatarUrl)
    );

    if (!nameKey || seenNames.has(nameKey)) {
      const replacement = pickUniqueEmployeeName(seenNames);
      resolvedName = replacement.name;
      const genderPool = replacement.gender === 'male' ? MALE_AVATARS : FEMALE_AVATARS;
      resolvedAvatar = genderPool[empNumber % genderPool.length];
    } else {
      seenNames.add(nameKey);
    }

    const resolvedMajor =
      typeof baseEmp.major === 'string' && baseEmp.major.trim()
        ? baseEmp.major.trim()
        : pickDefaultMajorForSlot(slotId, baseEmp.education, 'matching');
    const slotReq = getSlotDeptRequirement(slotId);
    const fallbackDeptSkills = buildDeptSkillsForProfile({
      major: resolvedMajor,
      education: baseEmp.education,
      baseLevel: baseEmp.skill || 68,
      boostedDeptSkill: {
        key: slotReq.requiredDeptSkill,
        minTarget: slotReq.minDeptSkill,
      },
    });
    const resolvedDeptSkills: EmployeeDeptSkills =
      baseEmp.deptSkills && typeof baseEmp.deptSkills === 'object'
        ? { ...fallbackDeptSkills, ...baseEmp.deptSkills }
        : fallbackDeptSkills;

    const normalizedBaseOutput = slot
      ? Math.min(baseEmp.baseRevenueOutput, Math.round(slot.defaultBaseRevenue * 1.15))
      : baseEmp.baseRevenueOutput;

    const rawEmpForMembers: Employee = {
      ...baseEmp,
      name: resolvedName,
      initials: makeInitialsFromName(resolvedName),
      avatarId: resolvedAvatar?.id ?? baseEmp.avatarId,
      avatarUrl: resolvedAvatar?.imageUrl ?? baseEmp.avatarUrl,
      major: resolvedMajor,
      deptSkills: resolvedDeptSkills,
      baseRevenueOutput: normalizedBaseOutput,
      employeeNumber: empNumber,
      levelPoints: typeof baseEmp.levelPoints === 'number' ? Math.max(0, baseEmp.levelPoints) : 0,
      specialPerks: Array.isArray(baseEmp.specialPerks) ? baseEmp.specialPerks : [],
      activeTraining: baseEmp.activeTraining ?? null,
    };
    const ensuredMembers = ensureUnitMembers(rawEmpForMembers, seenNames, { deterministic: true });
    normalizedEmployees[slotId] = {
      ...rawEmpForMembers,
      unitMembers: ensuredMembers,
    };
  }

  const normalizedCandidates: Record<string, Candidate[]> = {};
  const rawCandidates = raw.candidatesBySlot ?? {};
  for (const slot of ORG_SLOTS) {
    const existingList = rawCandidates[slot.slotId];
    if (!existingList || existingList.length === 0) {
      normalizedCandidates[slot.slotId] = generateCandidatesForSlot(slot, 3, seenNames);
    } else {
      const candDeptReq = getSlotDeptRequirement(slot.slotId);
      normalizedCandidates[slot.slotId] = existingList.map((cand, idx) => {
        let resolvedName = cand.name;
        const nameKey = normalizePersonName(resolvedName);
        let resolvedAvatar = getAvatarStyleById(
          cand.avatarId || resolveFallbackAvatarId(resolvedName, cand.avatarUrl)
        );

        if (!nameKey || seenNames.has(nameKey)) {
          const replacement = pickUniqueEmployeeName(seenNames);
          resolvedName = replacement.name;
          const genderPool = replacement.gender === 'male' ? MALE_AVATARS : FEMALE_AVATARS;
          resolvedAvatar = genderPool[idx % genderPool.length];
        } else {
          seenNames.add(nameKey);
        }

        const candMajor =
          typeof cand.major === 'string' && cand.major.trim()
            ? cand.major.trim()
            : pickDefaultMajorForSlot(
                slot.slotId,
                cand.education,
                idx === 1 ? 'mismatch' : 'matching'
              );
        const fallbackCandDeptSkills = buildDeptSkillsForProfile({
          major: candMajor,
          education: cand.education,
          baseLevel: cand.skill || 65,
          ...(idx === 1
            ? {
                cappedLowDeptSkill: {
                  key: candDeptReq.requiredDeptSkill,
                  maxTarget: Math.max(28, candDeptReq.minDeptSkill - 9),
                },
              }
            : {
                boostedDeptSkill: {
                  key: candDeptReq.requiredDeptSkill,
                  minTarget: candDeptReq.minDeptSkill + 3,
                },
              }),
        });
        const resolvedCandDeptSkills: EmployeeDeptSkills =
          cand.deptSkills && typeof cand.deptSkills === 'object'
            ? { ...fallbackCandDeptSkills, ...cand.deptSkills }
            : fallbackCandDeptSkills;

        return {
          ...cand,
          name: resolvedName,
          initials: makeInitialsFromName(resolvedName),
          avatarId: resolvedAvatar?.id ?? cand.avatarId,
          avatarUrl: resolvedAvatar?.imageUrl ?? cand.avatarUrl,
          major: candMajor,
          deptSkills: resolvedCandDeptSkills,
        };
      });
    }
  }

  const resequenced = resequenceEmployeeNumbers(normalizedEmployees);
  const nextEmployeeNumber = resequenced.nextEmployeeNumber;

  const normalizedCeoStyle = getAvatarStyleById(raw.ceoAvatarId || DEFAULT_CEO_AVATAR_ID);
  const resolvedCeoMajor =
    typeof raw.ceoMajor === 'string' && raw.ceoMajor.trim()
      ? raw.ceoMajor.trim()
      : 'Manajemen Strategis (MBA)';
  const fallbackCeoDeptSkills = createStarterCeoDeptSkills(
    raw.ceoEducation || 'S2',
    resolvedCeoMajor
  );
  const resolvedCeoDeptSkills: EmployeeDeptSkills =
    raw.ceoDeptSkills && typeof raw.ceoDeptSkills === 'object'
      ? { ...fallbackCeoDeptSkills, ...raw.ceoDeptSkills }
      : fallbackCeoDeptSkills;

  return {
    ...raw,
    ceoAvatarId: normalizedCeoStyle?.id ?? raw.ceoAvatarId ?? DEFAULT_CEO_AVATAR_ID,
    ceoAvatar: normalizedCeoStyle?.imageUrl ?? raw.ceoAvatar ?? '',
    ceoMajor: resolvedCeoMajor,
    ceoDeptSkills: resolvedCeoDeptSkills,
    ceoPersonalCash: typeof raw.ceoPersonalCash === 'number' ? raw.ceoPersonalCash : 25_000_000,
    ceoOwnedAssets: Array.isArray(raw.ceoOwnedAssets) ? raw.ceoOwnedAssets : [],
    businessMomentumMod:
      typeof raw.businessMomentumMod === 'number' ? raw.businessMomentumMod : 1,
    completedStudyCaseIds: Array.isArray(raw.completedStudyCaseIds)
      ? raw.completedStudyCaseIds
      : [],
    solvedStudyCases:
      raw.solvedStudyCases && typeof raw.solvedStudyCases === 'object'
        ? raw.solvedStudyCases
        : {},
    nextEmployeeNumber,
    ceoSpecialPerks: Array.isArray(raw.ceoSpecialPerks) ? raw.ceoSpecialPerks : [],
    ceoActiveTraining: raw.ceoActiveTraining ?? null,
    employees: resequenced.employees,
    candidatesBySlot: normalizedCandidates,
    acquiredCompanies: Array.isArray(raw.acquiredCompanies)
      ? raw.acquiredCompanies.map((acq) => {
          const spec = ACQUISITION_TARGETS.find((t) => t.id === acq.targetId);
          return spec
            ? {
                ...acq,
                monthlyRevenue: spec.monthlyRevenue,
                monthlyOperatingCost: spec.monthlyOperatingCost,
              }
            : acq;
        })
      : [],
    companyBenefits:
      raw.companyBenefits && typeof raw.companyBenefits === 'object' ? raw.companyBenefits : {},
    divisionEquipment:
      raw.divisionEquipment && typeof raw.divisionEquipment === 'object'
        ? raw.divisionEquipment
        : {},
    companyAssets:
      raw.companyAssets && typeof raw.companyAssets === 'object' ? raw.companyAssets : {},
    activeCooperations: Array.isArray(raw.activeCooperations) ? raw.activeCooperations : [],
    completedCooperationIds: Array.isArray(raw.completedCooperationIds)
      ? raw.completedCooperationIds
      : [],
    competitionHistory: Array.isArray(raw.competitionHistory) ? raw.competitionHistory : [],
    lastCompetitionMonth:
      typeof raw.lastCompetitionMonth === 'number' ? raw.lastCompetitionMonth : undefined,
    foundedPlants: Array.isArray(raw.foundedPlants)
      ? raw.foundedPlants.map((fp) => ({
          ...fp,
          expansionLevel: getPlantExpansionLevel(fp),
        }))
      : [],
    claimedMilestoneIds: Array.isArray(raw.claimedMilestoneIds)
      ? raw.claimedMilestoneIds
      : [],
    employeeVoiceMessages: Array.isArray(raw.employeeVoiceMessages)
      ? raw.employeeVoiceMessages
      : [],
  };
}

function createNewCompanyState(
  companyName: string,
  ceoName: string,
  ceoEducation: EducationLevel = 'S2',
  ceoAvatarId: string = DEFAULT_CEO_AVATAR_ID,
  ceoMajor = 'Manajemen Strategis (MBA)'
): CompanyState {
  const ceoStyle = getAvatarStyleById(ceoAvatarId);
  const starterEmployees = createStarterEmployees(ceoName);
  const initialBlockedNames = collectUsedCompanyNames({
    ceoName,
    employees: starterEmployees,
  });

  return {
    companyName,
    ceoName,
    ceoAvatarId: ceoStyle?.id ?? ceoAvatarId,
    ceoAvatar: ceoStyle?.imageUrl ?? '',
    ceoEducation,
    ceoMajor,
    ceoSkills: createStarterCeoSkills(ceoEducation),
    ceoDeptSkills: createStarterCeoDeptSkills(ceoEducation, ceoMajor),
    ceoSpecialPerks: [],
    ceoActiveTraining: null,
    ceoSalary: 3_500_000,
    ceoPersonalCash: 25_000_000,
    ceoOwnedAssets: [],
    companyLevel: 1,
    strategicFocus: 'growth',
    businessMomentumMod: 1,
    completedStudyCaseIds: [],
    solvedStudyCases: {},
    month: 1,
    cash: 45_000_000,
    consecutiveDeficitMonths: 0,
    nextEmployeeNumber: 2,
    employees: starterEmployees,
    candidatesBySlot: buildInitialCandidates(initialBlockedNames),
    history: [],
    logs: [
      {
        id: `log_init_${Date.now()}`,
        month: 1,
        message: `${companyName} resmi berdiri di Level 1 (Rintisan Mikro) bersama CEO ${ceoName} (${formatMajorDisplay(
          ceoEducation,
          ceoMajor
        )}) dan modal Rp 45 jt.`,
        tone: 'positive',
      },
    ],
    activeEvent: pickMonthlyQuest(1, [], CORPORATE_EVENTS),
    activeRevenueBoost: null,
    milestonesReached: [],
    promotionsUsedThisMonth: 0,
    promotionHistory: [],
    activitiesDoneThisMonth: [],
    acquiredCompanies: [],
    companyBenefits: {},
    divisionEquipment: {},
    companyAssets: {},
    activeCooperations: [],
    completedCooperationIds: [],
    competitionHistory: [],
    foundedPlants: [],
    claimedMilestoneIds: [],
    employeeVoiceMessages: [],
  };
}

export default function App() {
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [activeTab, setActiveTab] = useState<ActiveTab>('orgchart');
  const [expansionSubView, setExpansionSubView] = useState<ExpansionSubView>('tree');
  const [officeSubView, setOfficeSubView] = useState<OfficeSubView>('benefits');
  const [talentSubView, setTalentSubView] = useState<RankSubView>('ranking');
  const [activitiesSubTab, setActivitiesSubTab] = useState<ActivitiesSubView>('team');
  const [financeSubView, setFinanceSubView] = useState<FinanceSubView>('report');
  const [legendInitialTab, setLegendInitialTab] = useState<LegendSectionTab>('ranks');
  const [trainingAssigneeId, setTrainingAssigneeId] = useState<string>('ceo');
  const [lastCompetitionResult, setLastCompetitionResult] =
    useState<CompetitionResultRecord | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [selectedMemberIdx, setSelectedMemberIdx] = useState<number>(0);
  const [recruitFocusSlotId, setRecruitFocusSlotId] = useState<string | null>(null);
  const [promoFocusSlotId, setPromoFocusSlotId] = useState<string | null>(null);
  const [demoteFocusSlotId, setDemoteFocusSlotId] = useState<string | null>(null);
  const [showLevelModal, setShowLevelModal] = useState(false);
  const [showAgendaModal, setShowAgendaModal] = useState(false);
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [graduationPopupItems, setGraduationPopupItems] = useState<GraduationEventItem[]>([]);
  const [promotionPopup, setPromotionPopup] = useState<PromotionCelebrationReport | null>(null);
  const [emotionPopup, setEmotionPopup] = useState<EmotionPopupReport | null>(null);
  const [newUnlockedSlots, setNewUnlockedSlots] = useState<OrgSlot[]>([]);
  const prevUnlockedSlotIdsRef = useRef<Set<string> | null>(null);
  const [resolvedEventOutcome, setResolvedEventOutcome] = useState<EventOutcomeReport | null>(null);
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMaximizedFallback, setIsMaximizedFallback] = useState(false);
  const [deviceMode, setDeviceMode] = useState<DeviceMode>(() => {
    try {
      const saved = localStorage.getItem(DEVICE_MODE_KEY);
      if (saved === 'hp' || saved === 'pc') return saved;
      if (typeof window !== 'undefined' && window.innerWidth < 768) return 'hp';
    } catch {
      // ignore
    }
    return 'pc';
  });
  const [toast, setToast] = useState<{ text: string; tone: 'positive' | 'warning' | 'danger' } | null>(
    null
  );

  useEffect(() => {
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (!active) setIsMaximizedFallback(false);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = async () => {
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        // ignore
      }
      setIsFullscreen(false);
      setIsMaximizedFallback(false);
      return;
    }

    if (isMaximizedFallback) {
      setIsMaximizedFallback(false);
      setIsFullscreen(false);
      return;
    }

    try {
      await document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } catch {
      // Fallback for sandboxed iframes restricting native fullscreen
      setIsMaximizedFallback(true);
      setIsFullscreen(true);
    }
  };

  useEffect(() => {
    try {
      localStorage.setItem(DEVICE_MODE_KEY, deviceMode);
    } catch {
      // ignore
    }
  }, [deviceMode]);

  const [savedSnapshot, setSavedSnapshot] = useState<CompanyState | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return normalizeLoadedCompanyState(JSON.parse(raw) as CompanyState);
    } catch {
      return null;
    }
  });

  const [company, setCompany] = useState<CompanyState | null>(null);

  useEffect(() => {
    if (company && phase === 'PLAYING') {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(company));
        setSavedSnapshot(company);
      } catch {
        // Ignore storage quota errors
      }
    }
  }, [company, phase]);

  useEffect(() => {
    if (phase !== 'PLAYING' || !company) {
      prevUnlockedSlotIdsRef.current = null;
      setNewUnlockedSlots([]);
      return;
    }

    const foundedPlantIds = getFoundedPlantIds(company);
    const unlockedSlots = ORG_SLOTS.filter((s) =>
      isSlotUnlockedAtLevel(s, company.companyLevel, foundedPlantIds, company.employees)
    );
    const currentIds = new Set(unlockedSlots.map((s) => s.slotId));

    if (prevUnlockedSlotIdsRef.current === null) {
      prevUnlockedSlotIdsRef.current = currentIds;
      return;
    }

    const prevSet = prevUnlockedSlotIdsRef.current;
    const newlyUnlocked = unlockedSlots
      .filter((s) => !prevSet.has(s.slotId) && !company.employees[s.slotId])
      .sort((a, b) => a.tier - b.tier || a.roleTitle.localeCompare(b.roleTitle));

    prevUnlockedSlotIdsRef.current = currentIds;

    if (newlyUnlocked.length > 0) {
      setNewUnlockedSlots((existing) => {
        const merged = new Map<string, OrgSlot>();
        for (const item of existing) {
          if (!company.employees[item.slotId]) {
            merged.set(item.slotId, item);
          }
        }
        for (const item of newlyUnlocked) {
          merged.set(item.slotId, item);
        }
        return Array.from(merged.values()).sort(
          (a, b) => a.tier - b.tier || a.roleTitle.localeCompare(b.roleTitle)
        );
      });
    }
  }, [phase, company]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (text: string, tone: 'positive' | 'warning' | 'danger' = 'positive') => {
    setToast({ text, tone });
  };

  const [authReady, setAuthReady] = useState(false);
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [cloudMeta, setCloudMeta] = useState<CloudSaveRecord | null>(null);
  const [showCloudModal, setShowCloudModal] = useState(false);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [cloudLastSyncedAt, setCloudLastSyncedAt] = useState<string | null>(null);
  const lastCloudSigRef = useRef<string>('');

  const buildCloudSaveSignature = (c: CompanyState, mode: DeviceMode): string => {
    const empCount = Object.keys(c.employees).length;
    return [
      c.companyName,
      c.companyLevel,
      c.month,
      Math.round(c.cash),
      empCount,
      c.logs.length,
      c.activeEvent?.id ?? '',
      (c.employeeVoiceMessages ?? []).filter((m) => m.status === 'pending').length,
      (c.activitiesDoneThisMonth ?? []).length,
      mode,
    ].join('|');
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setCloudUser(u);
      setAuthReady(true);
      if (!u) {
        setCloudMeta(null);
        setCloudLastSyncedAt(null);
        lastCloudSigRef.current = '';
        return;
      }
      try {
        const record = await loadGameFromCloud(u);
        setCloudMeta(record);
      } catch (err) {
        if (isQuotaExceededError(err)) {
          showToast('Kuota Cloud Save harian penuh. Data tetap tersimpan lokal.', 'warning');
        }
      }
    });
    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRefreshCloudMeta = async () => {
    if (!cloudUser) return;
    setCloudSyncing(true);
    try {
      const record = await loadGameFromCloud(cloudUser);
      setCloudMeta(record);
      showToast(record ? 'Metadata cloud berhasil diperbarui.' : 'Belum ada data di cloud.', 'positive');
    } catch (err) {
      if (isQuotaExceededError(err)) {
        showToast('Kuota Cloud Save harian penuh. Data tetap aman di perangkat.', 'warning');
      } else {
        showToast('Gagal memuat data cloud. Periksa koneksi Anda.', 'warning');
      }
    } finally {
      setCloudSyncing(false);
    }
  };

  const handleCloudSaveNow = async () => {
    if (!cloudUser || !company) return;
    if (!cloudUser.emailVerified) {
      showToast('Verifikasi email terlebih dahulu untuk menyimpan ke cloud.', 'warning');
      return;
    }
    setCloudSyncing(true);
    try {
      const { savedAt } = await saveGameToCloud(cloudUser, company, deviceMode);
      lastCloudSigRef.current = buildCloudSaveSignature(company, deviceMode);
      setCloudLastSyncedAt(savedAt);
      setCloudMeta({
        ownerUid: cloudUser.uid,
        companyName: company.companyName,
        companyLevel: company.companyLevel,
        month: company.month,
        cash: Math.round(company.cash),
        deviceMode,
        schemaVersion: 1,
        saveData: company,
        updatedAtLabel: `Hari ini, ${savedAt}`,
      });
      showToast(`Data berhasil disimpan ke Cloud (${savedAt}).`, 'positive');
    } catch (err) {
      if (isQuotaExceededError(err)) {
        showToast('Kuota Cloud Save harian penuh. Progres tetap tersimpan lokal.', 'warning');
      } else {
        showToast('Gagal menyimpan ke Cloud. Data lokal tetap aman.', 'warning');
      }
    } finally {
      setCloudSyncing(false);
    }
  };

  const handleCloudLoad = async () => {
    if (!cloudUser) return;
    setCloudSyncing(true);
    try {
      const record = await loadGameFromCloud(cloudUser);
      if (!record || !record.saveData) {
        showToast('Belum ada data perusahaan tersimpan di Cloud.', 'warning');
        setCloudMeta(null);
        return;
      }
      const hydrated = normalizeLoadedCompanyState(record.saveData);
      setCompany(hydrated);
      setSavedSnapshot(hydrated);
      if (record.deviceMode === 'hp' || record.deviceMode === 'pc') {
        setDeviceMode(record.deviceMode);
      }
      lastCloudSigRef.current = buildCloudSaveSignature(hydrated, record.deviceMode);
      setCloudMeta(record);
      setSelectedSlotId(null);
      setSelectedMemberIdx(0);
      setRecruitFocusSlotId(null);
      setPromoFocusSlotId(null);
      setDemoteFocusSlotId(null);
      setShowLevelModal(false);
      setShowAgendaModal(false);
      setShowVoiceModal(false);
      setGraduationPopupItems([]);
      setPromotionPopup(null);
      setEmotionPopup(null);
      setNewUnlockedSlots([]);
      prevUnlockedSlotIdsRef.current = null;
      setResolvedEventOutcome(null);
      setTalentSubView('ranking');
      setExpansionSubView('tree');
      setOfficeSubView('benefits');
      setActivitiesSubTab('team');
      setFinanceSubView('report');
      setLegendInitialTab('ranks');
      setLastCompetitionResult(null);
      setActiveTab('orgchart');
      setShowCloudModal(false);
      setPhase('PLAYING');
      showToast(`Memuat "${hydrated.companyName}" dari Cloud.`, 'positive');
    } catch (err) {
      if (isQuotaExceededError(err)) {
        showToast('Kuota Cloud Save harian penuh. Coba lagi nanti.', 'warning');
      } else {
        showToast('Gagal memuat data dari Cloud.', 'warning');
      }
    } finally {
      setCloudSyncing(false);
    }
  };

  const handleUserVerified = async () => {
    if (auth.currentUser) {
      setCloudUser(auth.currentUser);
      try {
        const record = await loadGameFromCloud(auth.currentUser);
        setCloudMeta(record);
      } catch {
        // ignore
      }
      if (company && phase === 'PLAYING') {
        try {
          const { savedAt } = await saveGameToCloud(auth.currentUser, company, deviceMode);
          lastCloudSigRef.current = buildCloudSaveSignature(company, deviceMode);
          setCloudLastSyncedAt(savedAt);
          setCloudMeta({
            ownerUid: auth.currentUser.uid,
            companyName: company.companyName,
            companyLevel: company.companyLevel,
            month: company.month,
            cash: Math.round(company.cash),
            deviceMode,
            schemaVersion: 1,
            saveData: company,
            updatedAtLabel: `Hari ini, ${savedAt}`,
          });
        } catch {
          // ignore
        }
      }
    }
  };

  // Debounced quota-friendly auto-save to Firestore when email-verified user is actively playing
  useEffect(() => {
    if (!authReady || !cloudUser?.emailVerified || !company || phase !== 'PLAYING') {
      return;
    }
    const sig = buildCloudSaveSignature(company, deviceMode);
    if (sig === lastCloudSigRef.current) return;

    const timer = window.setTimeout(async () => {
      try {
        const { savedAt } = await saveGameToCloud(cloudUser, company, deviceMode);
        lastCloudSigRef.current = sig;
        setCloudLastSyncedAt(savedAt);
        setCloudMeta({
          ownerUid: cloudUser.uid,
          companyName: company.companyName,
          companyLevel: company.companyLevel,
          month: company.month,
          cash: Math.round(company.cash),
          deviceMode,
          schemaVersion: 1,
          saveData: company,
          updatedAtLabel: `Hari ini, ${savedAt}`,
        });
      } catch (err) {
        if (isQuotaExceededError(err)) {
          showToast('Auto-save Cloud dijeda karena kuota harian penuh. Data lokal tetap aman.', 'warning');
        }
      }
    }, 2500);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, cloudUser, company, deviceMode, phase]);

  const projection = useMemo(() => {
    if (!company) return null;
    return calculateMonthlyProjection(company);
  }, [company]);

  const agendaItems = useMemo(() => {
    if (!company || !projection) return [];
    return buildMonthlyAgendaItems(company, projection);
  }, [company, projection]);

  const voiceCounts = useMemo(() => {
    const pending = (company?.employeeVoiceMessages ?? []).filter((m) => m.status === 'pending');
    return {
      total: pending.length,
      resign: pending.filter((m) => m.kind === 'resignation').length,
      issues: pending.filter((m) => m.kind === 'complaint' || m.kind === 'conflict').length,
    };
  }, [company?.employeeVoiceMessages]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundFX.muted = next;
  };

  const handleStartNew = (
    companyName: string,
    ceoName: string,
    ceoEducation: EducationLevel,
    ceoAvatarId: string,
    ceoMajor = 'Manajemen Strategis (MBA)'
  ) => {
    const fresh = createNewCompanyState(
      companyName,
      ceoName,
      ceoEducation,
      ceoAvatarId,
      ceoMajor
    );
    setCompany(fresh);
    setSelectedSlotId('ceo');
    setSelectedMemberIdx(0);
    setRecruitFocusSlotId(null);
    setPromoFocusSlotId(null);
    setDemoteFocusSlotId(null);
    setShowLevelModal(false);
    setShowAgendaModal(false);
    setShowVoiceModal(false);
    setGraduationPopupItems([]);
    setPromotionPopup(null);
    setEmotionPopup(null);
    setNewUnlockedSlots([]);
    prevUnlockedSlotIdsRef.current = null;
    setResolvedEventOutcome(null);
    setTalentSubView('ranking');
    setExpansionSubView('tree');
    setOfficeSubView('benefits');
    setActivitiesSubTab('team');
    setFinanceSubView('report');
    setLegendInitialTab('ranks');
    setLastCompetitionResult(null);
    setActiveTab('orgchart');
    setPhase('PLAYING');
    soundFX.playHire();
  };

  const handleContinue = () => {
    if (!savedSnapshot) return;
    setCompany(normalizeLoadedCompanyState(savedSnapshot));
    setSelectedSlotId(null);
    setSelectedMemberIdx(0);
    setRecruitFocusSlotId(null);
    setPromoFocusSlotId(null);
    setDemoteFocusSlotId(null);
    setShowLevelModal(false);
    setShowAgendaModal(false);
    setShowVoiceModal(false);
    setGraduationPopupItems([]);
    setPromotionPopup(null);
    setEmotionPopup(null);
    setNewUnlockedSlots([]);
    prevUnlockedSlotIdsRef.current = null;
    setResolvedEventOutcome(null);
    setTalentSubView('ranking');
    setExpansionSubView('tree');
    setOfficeSubView('benefits');
    setActivitiesSubTab('team');
    setFinanceSubView('report');
    setLegendInitialTab('ranks');
    setLastCompetitionResult(null);
    setActiveTab('orgchart');
    setPhase('PLAYING');
  };

  const handleNewSlotPromote = (slotId: string, _mode: 'regular' | 'special') => {
    setNewUnlockedSlots([]);
    setPromoFocusSlotId(slotId);
    setRecruitFocusSlotId(slotId);
    setTalentSubView('structural');
    setActiveTab('talent');
  };

  const handleNewSlotRecruit = (slotId: string) => {
    setNewUnlockedSlots([]);
    setRecruitFocusSlotId(slotId);
    setPromoFocusSlotId(null);
    setTalentSubView('recruit');
    setActiveTab('talent');
  };

  const handleHireCandidate = (candidate: Candidate): boolean => {
    if (!company) return false;
    const effectiveCap = getEffectiveMaxEmployees(company);
    const currentHeadcount = getTotalHeadcount(company.employees);
    if (currentHeadcount >= effectiveCap) {
      showToast(
        `Kapasitas SDM penuh (${currentHeadcount}/${effectiveCap}). Naikkan level perusahaan atau dirikan Unit Bisnis baru.`,
        'warning'
      );
      soundFX.playAlert();
      setShowLevelModal(true);
      return false;
    }

    if (company.cash < candidate.recruitmentFee) {
      showToast('Kas perusahaan tidak mencukupi untuk biaya rekrutmen.', 'danger');
      soundFX.playAlert();
      return false;
    }

    const slot = ORG_SLOTS.find((s) => s.slotId === candidate.slotId);
    if (!slot) return false;

    const deptFit = evaluateCandidateDeptFit(candidate, candidate.slotId);
    if (!deptFit.isQualified) {
      showToast(
        `Tidak masuk: ${candidate.name} (${formatMajorDisplay(
          candidate.education,
          candidate.major
        )}) skill ${deptFit.skillMeta.shortLabel} ${deptFit.currentScore} < min. ${deptFit.minRequired}.`,
        'danger'
      );
      soundFX.playAlert();
      return false;
    }

    const assignedNumber = getTotalHeadcount(company.employees) + 1;

    const existingUsed = collectUsedCompanyNames({
      ceoName: company.ceoName,
      employees: company.employees,
    });
    let finalHireName = candidate.name;
    let finalAvatarId = candidate.avatarId;
    let finalAvatarUrl = candidate.avatarUrl;
    if (existingUsed.has(normalizePersonName(finalHireName))) {
      const replacement = pickUniqueEmployeeName(existingUsed);
      finalHireName = replacement.name;
      const genderPool = replacement.gender === 'male' ? MALE_AVATARS : FEMALE_AVATARS;
      const pickedAvatar = genderPool[assignedNumber % genderPool.length];
      finalAvatarId = pickedAvatar.id;
      finalAvatarUrl = pickedAvatar.imageUrl;
    }

    const newEmployee: Employee = {
      id: candidate.id,
      slotId: candidate.slotId,
      employeeNumber: assignedNumber,
      name: finalHireName,
      roleTitle: candidate.roleTitle,
      department: candidate.department,
      tier: candidate.tier,
      employmentClass: candidate.employmentClass,
      education: candidate.education,
      major: candidate.major,
      skills: candidate.skills,
      deptSkills: candidate.deptSkills,
      managerId: slot.parentSlotId,
      avatarId: finalAvatarId,
      avatarUrl: finalAvatarUrl,
      initials: makeInitialsFromName(finalHireName),
      skill: candidate.skill,
      morale: 84,
      happiness: 82,
      ambition: 78,
      workQuality: 82,
      baseSalary: candidate.expectedSalary,
      marketSalary: candidate.marketSalary,
      bonusPercent: 5,
      baseRevenueOutput: slot.defaultBaseRevenue,
      tenureMonths: 1,
      roleMonths: 1,
      unitCount: 1,
      careerLevel: getCareerLevelBand(candidate.employmentClass).min,
      levelPoints: 0,
      specialPerks: [],
      activeTraining: null,
      trait: candidate.trait,
    };

    const bypassedSubs = getDirectSubordinateEmployees(candidate.slotId, company);
    const hireReactions: EmotionReactionItem[] = [];
    const bypassedAdjustments: Record<string, Employee> = {};

    for (const sub of bypassedSubs) {
      const subPreview = getStructuralPromotionPreview(sub, candidate.slotId, company, 'regular');
      const highReadiness = (subPreview?.readinessScore ?? 0) >= 60;
      const deltas = highReadiness
        ? { morale: -10, happiness: -12, ambition: -10, quality: -4 }
        : { morale: -6, happiness: -8, ambition: -6, quality: -2 };
      const afterSub = applyVitalDeltas(sub, deltas);
      bypassedAdjustments[sub.slotId] = afterSub;
      hireReactions.push(
        buildEmotionReactionItem(
          sub,
          afterSub,
          highReadiness ? 'Kecewa · Terlewati Rekrutmen Luar' : 'Terdampak · Rekrutmen Luar',
          highReadiness ? 'negative' : 'warning',
          highReadiness
            ? 'Saya sudah berjuang menjaga kinerja unit ini, tapi posisi di atas justru diisi kandidat dari luar.'
            : 'Kesempatan promosi internal terasa tertutup karena pimpinan baru direkrut dari luar.'
        )
      );
    }

    if (hireReactions.length > 0) {
      soundFX.playAlert();
    } else {
      soundFX.playHire();
    }

    setCompany((prev) => {
      if (!prev) return prev;
      const nextNum = Math.max(prev.nextEmployeeNumber ?? 1, assignedNumber) + 1;
      const nextEmployees: Record<string, Employee> = {
        ...prev.employees,
      };
      for (const [subSlotId, updatedSub] of Object.entries(bypassedAdjustments)) {
        if (nextEmployees[subSlotId]) {
          nextEmployees[subSlotId] = updatedSub;
        }
      }
      nextEmployees[candidate.slotId] = {
        ...newEmployee,
        employeeNumber: getTotalHeadcount(prev.employees) + 1,
      };
      const resequenced = resequenceEmployeeNumbers(nextEmployees);
      const usedAfterHire = collectUsedCompanyNames({
        ceoName: prev.ceoName,
        employees: resequenced.employees,
        candidatesBySlot: prev.candidatesBySlot,
        excludeSlotId: candidate.slotId,
      });
      usedAfterHire.add(normalizePersonName(finalHireName));
      return {
        ...prev,
        cash: prev.cash - candidate.recruitmentFee,
        nextEmployeeNumber: resequenced.nextEmployeeNumber,
        employees: resequenced.employees,
        candidatesBySlot: {
          ...prev.candidatesBySlot,
          [candidate.slotId]: generateCandidatesForSlot(slot, 3, usedAfterHire),
        },
        logs: [
          {
            id: `log_hire_${Date.now()}`,
            month: prev.month,
            message: `Merekrut ${finalHireName} (${formatEmployeeNumber(
              assignedNumber
            )}) sebagai ${candidate.roleTitle} (biaya ${formatCompactIDR(
              candidate.recruitmentFee
            )}).${
              hireReactions.length > 0
                ? ` ${hireReactions.length} bawahan langsung merasa terlewati sehingga Moral, Happy & Ambisi menurun.`
                : ''
            }`,
            tone: hireReactions.length > 0 ? 'warning' : 'positive',
          },
          ...prev.logs,
        ],
      };
    });

    if (hireReactions.length > 0) {
      setEmotionPopup({
        id: `emo_hire_${candidate.slotId}_${Date.now()}`,
        title: `Bawahan Terlewati oleh Rekrutmen Luar`,
        subtitle: `Posisi ${candidate.roleTitle} diisi kandidat eksternal (${finalHireName}) meski ada ${hireReactions.length} bawahan langsung di bawahnya.`,
        triggerKind: 'external_hire_bypass',
        tone: 'negative',
        targetRoleTitle: candidate.roleTitle,
        actorName: finalHireName,
        reactions: hireReactions,
      });
    }

    setRecruitFocusSlotId(null);
    setPromoFocusSlotId(null);
    setActiveTab('orgchart');
    setSelectedSlotId(candidate.slotId);
    showToast(
      hireReactions.length > 0
        ? `${finalHireName} bergabung, tetapi ${hireReactions.length} bawahan kecewa karena terlewati.`
        : `${finalHireName} (${formatEmployeeNumber(assignedNumber)}) bergabung sebagai ${candidate.roleTitle}.`,
      hireReactions.length > 0 ? 'warning' : 'positive'
    );
    return true;
  };

  const handleExpandUnit = (slotId: string, addCount: number) => {
    if (!company || addCount <= 0) return;
    const emp = company.employees[slotId];
    if (!emp || !isExpandableUnitClass(emp.employmentClass)) return;

    const effectiveCap = getEffectiveMaxEmployees(company);
    const currentHeadcount = getTotalHeadcount(company.employees);
    const remainingSlots = Math.max(0, effectiveCap - currentHeadcount);

    if (remainingSlots <= 0) {
      showToast(
        `Kapasitas SDM penuh (${currentHeadcount}/${effectiveCap}). Naikkan level perusahaan atau dirikan Unit Bisnis baru.`,
        'warning'
      );
      soundFX.playAlert();
      setShowLevelModal(true);
      return;
    }

    const actualAdd = Math.min(addCount, remainingSlots);
    const feePerPerson = getEffectiveRecruitmentFee(slotId, company);
    const totalFee = feePerPerson * actualAdd;

    if (company.cash < totalFee) {
      showToast(
        `Kas butuh ${formatCompactIDR(totalFee)} untuk merekrut ${actualAdd} anggota ${emp.roleTitle}.`,
        'danger'
      );
      soundFX.playAlert();
      return;
    }

    const nextUnitCount = getEmployeeUnitCount(emp) + actualAdd;
    soundFX.playHire();

    setCompany((prev) => {
      if (!prev || !prev.employees[slotId]) return prev;
      const target = prev.employees[slotId];
      const baseNext = getTotalHeadcount(prev.employees) + 1;
      const existingCount = getEmployeeUnitCount(target);
      const existingExtras = Array.isArray(target.memberEmployeeNumbers)
        ? [...target.memberEmployeeNumbers]
        : [];
      const blockedNames = collectUsedCompanyNames({
        ceoName: prev.ceoName,
        employees: prev.employees,
        candidatesBySlot: prev.candidatesBySlot,
      });
      const existingMembers = ensureUnitMembers(target, blockedNames, { deterministic: true }) ?? [];
      for (let i = 0; i < actualAdd; i++) {
        existingExtras.push(baseNext + i);
        existingMembers.push(
          generateUnitMemberProfile(target, existingCount + i, blockedNames, {
            deterministic: false,
            tenureMonths: 1,
            seedSalt: Date.now() + i * 97,
          })
        );
      }
      const nextEmployees = {
        ...prev.employees,
        [slotId]: {
          ...target,
          unitCount: existingCount + actualAdd,
          memberEmployeeNumbers: existingExtras,
          unitMembers: existingMembers,
        },
      };
      const resequenced = resequenceEmployeeNumbers(nextEmployees);
      return {
        ...prev,
        cash: prev.cash - totalFee,
        nextEmployeeNumber: resequenced.nextEmployeeNumber,
        employees: resequenced.employees,
        logs: [
          {
            id: `log_expand_${slotId}_${Date.now()}`,
            month: prev.month,
            message: `Menambah ${actualAdd} anggota tim ${target.roleTitle} (total ${nextUnitCount} orang, biaya ${formatCompactIDR(totalFee)}).`,
            tone: 'positive',
          },
          ...prev.logs,
        ],
      };
    });

    showToast(
      `+${actualAdd} anggota bergabung di unit ${emp.roleTitle} (total ${nextUnitCount} orang).`,
      'positive'
    );
  };

  const handleReduceUnit = (slotId: string, removeCount: number) => {
    if (!company || removeCount <= 0) return;
    const emp = company.employees[slotId];
    if (!emp || !isExpandableUnitClass(emp.employmentClass)) return;

    const currentCount = getEmployeeUnitCount(emp);
    if (currentCount <= 1) return;

    const actualRemove = Math.min(removeCount, currentCount - 1);
    const severance = Math.round(emp.baseSalary * 0.5 * actualRemove);
    const nextUnitCount = currentCount - actualRemove;

    soundFX.playAlert();
    setCompany((prev) => {
      if (!prev || !prev.employees[slotId]) return prev;
      const target = prev.employees[slotId];
      const nextCount = Math.max(1, getEmployeeUnitCount(target) - actualRemove);
      const nextExtras =
        nextCount > 1 && Array.isArray(target.memberEmployeeNumbers)
          ? target.memberEmployeeNumbers.slice(0, nextCount - 1)
          : undefined;
      const nextMembers =
        nextCount > 1 && Array.isArray(target.unitMembers)
          ? target.unitMembers.slice(0, nextCount - 1)
          : undefined;
      const resequenced = resequenceEmployeeNumbers({
        ...prev.employees,
        [slotId]: {
          ...target,
          unitCount: nextCount,
          memberEmployeeNumbers: nextExtras,
          unitMembers: nextMembers,
        },
      });
      return {
        ...prev,
        cash: prev.cash - severance,
        nextEmployeeNumber: resequenced.nextEmployeeNumber,
        employees: resequenced.employees,
        logs: [
          {
            id: `log_reduce_${slotId}_${Date.now()}`,
            month: prev.month,
            message: `Mengurangi ${actualRemove} anggota unit ${target.roleTitle} (pesangon ${formatCompactIDR(severance)}).`,
            tone: 'warning',
          },
          ...prev.logs,
        ],
      };
    });

    if (selectedSlotId === slotId && selectedMemberIdx >= nextUnitCount) {
      setSelectedMemberIdx(Math.max(0, nextUnitCount - 1));
    }
    showToast(
      `-${actualRemove} anggota unit ${emp.roleTitle} diberhentikan (sisa ${nextUnitCount} orang).`,
      'warning'
    );
  };

  const handleRefreshCandidates = (slotId: string) => {
    const slot = ORG_SLOTS.find((s) => s.slotId === slotId);
    if (!slot || !company) return;

    const refreshCost = 1_500_000;
    if (company.cash < refreshCost) {
      showToast('Butuh kas Rp 1,5 jt untuk membuka lowongan kandidat baru.', 'warning');
      return;
    }

    setCompany((prev) => {
      if (!prev) return prev;
      const blockedNames = collectUsedCompanyNames({
        ceoName: prev.ceoName,
        employees: prev.employees,
        candidatesBySlot: prev.candidatesBySlot,
      });
      return {
        ...prev,
        cash: prev.cash - refreshCost,
        candidatesBySlot: {
          ...prev.candidatesBySlot,
          [slotId]: generateCandidatesForSlot(slot, 3, blockedNames),
        },
      };
    });
    showToast(`Daftar kandidat baru untuk ${slot.roleTitle} tersedia.`, 'positive');
  };

  const handleUpdateSalary = (slotId: string, newSalary: number, memberIdx = 0) => {
    setCompany((prev) => {
      if (!prev || !prev.employees[slotId]) return prev;
      const emp = prev.employees[slotId];
      if (memberIdx > 0 && getEmployeeUnitCount(emp) > 1) {
        const blocked = collectUsedCompanyNames({
          ceoName: prev.ceoName,
          employees: prev.employees,
        });
        const members = ensureUnitMembers(emp, blocked, { deterministic: true }) ?? [];
        const targetIdx = memberIdx - 1;
        if (members[targetIdx]) {
          members[targetIdx] = { ...members[targetIdx], baseSalary: newSalary };
          return {
            ...prev,
            employees: {
              ...prev.employees,
              [slotId]: { ...emp, unitMembers: members },
            },
          };
        }
      }
      return {
        ...prev,
        employees: {
          ...prev.employees,
          [slotId]: {
            ...emp,
            baseSalary: newSalary,
          },
        },
      };
    });
  };

  const handleUpdateBonus = (slotId: string, bonusPercent: number, memberIdx = 0) => {
    setCompany((prev) => {
      if (!prev || !prev.employees[slotId]) return prev;
      const emp = prev.employees[slotId];
      if (memberIdx > 0 && getEmployeeUnitCount(emp) > 1) {
        const blocked = collectUsedCompanyNames({
          ceoName: prev.ceoName,
          employees: prev.employees,
        });
        const members = ensureUnitMembers(emp, blocked, { deterministic: true }) ?? [];
        const targetIdx = memberIdx - 1;
        if (members[targetIdx]) {
          members[targetIdx] = { ...members[targetIdx], bonusPercent };
          return {
            ...prev,
            employees: {
              ...prev.employees,
              [slotId]: { ...emp, unitMembers: members },
            },
          };
        }
      }
      return {
        ...prev,
        employees: {
          ...prev.employees,
          [slotId]: {
            ...emp,
            bonusPercent,
          },
        },
      };
    });
  };

  const handleGiveSpotBonus = (slotId: string, amount: number, memberIdx = 0) => {
    if (!company) return;
    const emp = company.employees[slotId];
    if (!emp) return;

    const unitCount = getEmployeeUnitCount(emp);
    const isSubMember = memberIdx > 0 && unitCount > 1;
    const targetSub = isSubMember ? emp.unitMembers?.[memberIdx - 1] : undefined;
    const alreadyGiven = isSubMember
      ? targetSub?.lastSpotBonusMonth === company.month
      : emp.lastSpotBonusMonth === company.month;
    if (alreadyGiven) return;

    const totalCost = amount;
    if (company.cash < totalCost) return;

    const moraleGain = amount >= 12_000_000 ? 25 : amount >= 6_000_000 ? 15 : 8;
    soundFX.playBonus();

    setCompany((prev) => {
      if (!prev || !prev.employees[slotId]) return prev;
      const target = prev.employees[slotId];
      if (isSubMember) {
        const blocked = collectUsedCompanyNames({
          ceoName: prev.ceoName,
          employees: prev.employees,
        });
        const members = ensureUnitMembers(target, blocked, { deterministic: true }) ?? [];
        const idx = memberIdx - 1;
        if (!members[idx]) return prev;
        const recipientName = members[idx].name;
        members[idx] = {
          ...members[idx],
          morale: Math.min(100, members[idx].morale + moraleGain),
          lastSpotBonusMonth: prev.month,
        };
        return {
          ...prev,
          cash: prev.cash - totalCost,
          employees: {
            ...prev.employees,
            [slotId]: { ...target, unitMembers: members },
          },
          logs: [
            {
              id: `log_spot_${Date.now()}`,
              month: prev.month,
              message: `Memberikan bonus apresiasi ${formatCompactIDR(totalCost)} kepada ${recipientName} (+${moraleGain} moral).`,
              tone: 'positive',
            },
            ...prev.logs,
          ],
        };
      }
      return {
        ...prev,
        cash: prev.cash - totalCost,
        employees: {
          ...prev.employees,
          [slotId]: {
            ...target,
            morale: Math.min(100, target.morale + moraleGain),
            lastSpotBonusMonth: prev.month,
          },
        },
        logs: [
          {
            id: `log_spot_${Date.now()}`,
            month: prev.month,
            message: `Memberikan bonus apresiasi ${formatCompactIDR(totalCost)} kepada ${target.name} (+${moraleGain} moral).`,
            tone: 'positive',
          },
          ...prev.logs,
        ],
      };
    });

    const recipientLabel = isSubMember && targetSub ? targetSub.name : emp.name;
    showToast(
      `Bonus apresiasi dikirim ke ${recipientLabel}. Moral naik +${moraleGain}!`,
      'positive'
    );
  };

  const handleStartTrainingProgram = (assigneeSlotIds: string[], programId: string) => {
    if (!company) return;
    const program = getTrainingProgramById(programId);
    if (!program) return;

    const uniqueIds = Array.from(new Set(assigneeSlotIds));
    const eligibleIds: string[] = [];
    const enrolledNames: string[] = [];

    for (const id of uniqueIds) {
      const isCeo = id === 'ceo';
      const targetEmp = isCeo ? null : company.employees[id];
      if (!isCeo && !targetEmp) continue;

      const activeAssignment = isCeo ? company.ceoActiveTraining : targetEmp?.activeTraining;
      if (activeAssignment) continue;

      const currentEducation = isCeo ? company.ceoEducation : targetEmp!.education;
      if (
        program.allowedCurrentEducation &&
        !program.allowedCurrentEducation.includes(currentEducation)
      ) {
        continue;
      }

      eligibleIds.push(id);
      enrolledNames.push(isCeo ? `CEO ${company.ceoName}` : targetEmp!.name);
    }

    if (eligibleIds.length === 0) {
      showToast(
        `Pilih minimal 1 peserta yang memenuhi syarat untuk ${program.title}.`,
        'warning'
      );
      soundFX.playAlert();
      return;
    }

    const totalCost = program.cost * eligibleIds.length;
    if (company.cash < totalCost) {
      showToast(
        `Kas perusahaan membutuhkan ${formatCompactIDR(totalCost)} untuk mendaftarkan ${eligibleIds.length} peserta ke ${program.title}.`,
        'danger'
      );
      soundFX.playAlert();
      return;
    }

    const assignment: ActiveTrainingAssignment = {
      programId: program.id,
      programTitle: program.title,
      category: program.category,
      startedMonth: company.month,
      totalMonths: program.durationMonths,
      remainingMonths: program.durationMonths,
    };

    soundFX.playHire();

    setCompany((prev) => {
      if (!prev) return prev;
      let nextCeoTraining = prev.ceoActiveTraining ?? null;
      const nextEmployees = { ...prev.employees };
      let actualCount = 0;

      for (const id of eligibleIds) {
        if (id === 'ceo') {
          if (!nextCeoTraining) {
            nextCeoTraining = assignment;
            actualCount += 1;
          }
        } else {
          const target = nextEmployees[id];
          if (target && !target.activeTraining) {
            nextEmployees[id] = {
              ...target,
              activeTraining: assignment,
            };
            actualCount += 1;
          }
        }
      }

      if (actualCount === 0) return prev;
      const actualCost = program.cost * actualCount;

      return {
        ...prev,
        cash: prev.cash - actualCost,
        ceoActiveTraining: nextCeoTraining,
        employees: nextEmployees,
        logs: [
          {
            id: `log_prog_batch_${program.id}_${Date.now()}`,
            month: prev.month,
            message: `${
              actualCount === 1 ? enrolledNames[0] : `${actualCount} peserta (${enrolledNames.join(', ')})`
            } terdaftar di ${program.title} (${program.durationMonths} bulan, biaya ${formatCompactIDR(
              actualCost
            )}).`,
            tone: 'positive',
          },
          ...prev.logs,
        ],
      };
    });

    showToast(
      eligibleIds.length === 1
        ? `${enrolledNames[0]} memulai ${program.title} (${program.durationMonths} bulan).`
        : `${eligibleIds.length} peserta resmi memulai ${program.title} (${program.durationMonths} bulan).`,
      'positive'
    );
  };

  const handleUpgradeCompanyLevel = () => {
    if (!company || company.companyLevel >= MAX_COMPANY_LEVEL) return;
    const currentSpec = getCompanyLevelSpec(company.companyLevel);
    const nextSpec = getCompanyLevelSpec(company.companyLevel + 1);
    const currentHeadcount = getTotalHeadcount(company.employees);

    if (currentHeadcount < currentSpec.maxEmployees) {
      showToast(
        `Penuhi kuota karyawan (${currentHeadcount}/${currentSpec.maxEmployees}) sebelum naik level.`,
        'warning'
      );
      soundFX.playAlert();
      return;
    }

    if (company.cash < nextSpec.upgradeCost) {
      showToast(
        `Kas belum mencukupi biaya ekspansi ${formatCompactIDR(nextSpec.upgradeCost)}.`,
        'danger'
      );
      soundFX.playAlert();
      return;
    }

    soundFX.playMonthClose(true);
    setCompany((prev) => {
      if (!prev || prev.companyLevel >= MAX_COMPANY_LEVEL) return prev;
      const upgradedSpec = getCompanyLevelSpec(prev.companyLevel + 1);
      const levelStudyCase = pickLevelUpStudyCase(
        upgradedSpec.level,
        prev.completedStudyCaseIds ?? [],
        Object.keys(prev.solvedStudyCases ?? {})
      );
      return {
        ...prev,
        cash: prev.cash - upgradedSpec.upgradeCost,
        companyLevel: upgradedSpec.level,
        activeEvent: levelStudyCase,
        logs: [
          {
            id: `log_lvl_${upgradedSpec.level}_${Date.now()}`,
            month: prev.month,
            message: `Ekspansi berhasil! Perusahaan naik ke Level ${upgradedSpec.level}/${MAX_COMPANY_LEVEL} · ${upgradedSpec.title} (${upgradedSpec.scaleBracket}, maks. ${upgradedSpec.maxEmployees} karyawan). Study case spesial menanti keputusan CEO.`,
            tone: 'positive',
          },
          ...prev.logs,
        ],
      };
    });

    setShowLevelModal(false);
    setActiveTab('orgchart');
    showToast(
      `Naik ke Level ${nextSpec.level} (${nextSpec.title})! Selesaikan Study Case spesial untuk menentukan arah perusahaan.`,
      'positive'
    );
  };

  const handleTerminate = (slotId: string, memberIdx = 0) => {
    if (!company || !company.employees[slotId]) return;
    const target = company.employees[slotId];
    const unitCount = getEmployeeUnitCount(target);

    if (memberIdx > 0 && unitCount > 1) {
      const blockedNames = collectUsedCompanyNames({
        ceoName: company.ceoName,
        employees: company.employees,
      });
      const members = ensureUnitMembers(target, blockedNames, { deterministic: true }) ?? [];
      const removeIdx = memberIdx - 1;
      const removedMember = members[removeIdx];
      if (removedMember) {
        const memberSeverance = Math.round(removedMember.baseSalary * 0.5);
        setCompany((prev) => {
          if (!prev || !prev.employees[slotId]) return prev;
          const cur = prev.employees[slotId];
          const curCount = getEmployeeUnitCount(cur);
          if (curCount <= 1) return prev;
          const curExtras = Array.isArray(cur.memberEmployeeNumbers)
            ? [...cur.memberEmployeeNumbers]
            : [];
          const curMembers = ensureUnitMembers(
            cur,
            collectUsedCompanyNames({ ceoName: prev.ceoName, employees: prev.employees }),
            { deterministic: true }
          ) ?? [];
          curExtras.splice(removeIdx, 1);
          curMembers.splice(removeIdx, 1);
          const resequenced = resequenceEmployeeNumbers({
            ...prev.employees,
            [slotId]: {
              ...cur,
              unitCount: curCount - 1,
              memberEmployeeNumbers: curExtras.length > 0 ? curExtras : undefined,
              unitMembers: curMembers.length > 0 ? curMembers : undefined,
            },
          });
          return {
            ...prev,
            cash: prev.cash - memberSeverance,
            nextEmployeeNumber: resequenced.nextEmployeeNumber,
            employees: resequenced.employees,
            logs: [
              {
                id: `log_fire_member_${Date.now()}`,
                month: prev.month,
                message: `${removedMember.name} (${cur.roleTitle}) diberhentikan dengan pesangon ${formatCompactIDR(
                  memberSeverance
                )}.`,
                tone: 'warning',
              },
              ...prev.logs,
            ],
          };
        });
        setSelectedMemberIdx(Math.max(0, memberIdx - 1));
        soundFX.playAlert();
        showToast(`${removedMember.name} diberhentikan dari unit ${target.roleTitle}.`, 'warning');
        return;
      }
    }

    const severance = Math.round(target.baseSalary * 0.5 * unitCount);

    setCompany((prev) => {
      if (!prev) return prev;
      const nextEmployees: Record<string, Employee> = {};
      const hasHrHead = Boolean(prev.employees['head_hr']);
      const shockHappy = hasHrHead ? -2 : -4;
      const shockQuality = hasHrHead ? -1 : -3;

      for (const [k, emp] of Object.entries(prev.employees)) {
        if (k === slotId) continue;
        nextEmployees[k] = {
          ...emp,
          happiness: Math.max(5, getEmployeeHappiness(emp) + shockHappy),
          workQuality: Math.max(15, getEmployeeWorkQuality(emp) + shockQuality),
        };
      }

      const resequenced = resequenceEmployeeNumbers(nextEmployees);
      return {
        ...prev,
        cash: prev.cash - severance,
        nextEmployeeNumber: resequenced.nextEmployeeNumber,
        employees: resequenced.employees,
        logs: [
          {
            id: `log_fire_${Date.now()}`,
            month: prev.month,
            message: `${target.name} (${target.roleTitle}) diberhentikan dengan pesangon ${formatCompactIDR(
              severance
            )}. Ketenangan & kualitas tim sedikit terguncang.`,
            tone: 'warning',
          },
          ...prev.logs,
        ],
      };
    });

    setSelectedSlotId(null);
    setSelectedMemberIdx(0);
    soundFX.playAlert();
    showToast(`${target.name} diberhentikan. Happy & kualitas tim sedikit menurun.`, 'warning');
  };

  const handlePromoteLevel = (slotId: string) => {
    if (!company) return;
    const emp = company.employees[slotId];
    if (!emp) return;

    const preview = getLevelPromotionPreview(emp, company);
    if (!preview.eligible) {
      showToast(preview.reason ?? 'Karyawan belum memenuhi syarat naik level.', 'warning');
      soundFX.playAlert();
      return;
    }

    if (company.cash < preview.adminFee) {
      showToast(
        `Kas membutuhkan ${formatCompactIDR(preview.adminFee)} untuk biaya pelantikan level baru.`,
        'danger'
      );
      soundFX.playAlert();
      return;
    }

    const unitCount = getEmployeeUnitCount(emp);
    const nextSkills = {
      ...emp.skills,
      kecerdasan: Math.min(MAX_CORE_SKILL, emp.skills.kecerdasan + 4),
      manajerial: Math.min(MAX_CORE_SKILL, emp.skills.manajerial + 4),
    };
    const activeRoleDeptKey = getSlotDeptRequirement(emp.slotId).requiredDeptSkill;
    const nextSkill = computeOverallSkill(nextSkills);
    const nextLevel = preview.nextLevel;
    const existingPerks = [...(emp.specialPerks ?? [])];
    let earnedStandardItemName: string | null = null;
    if (preview.reachesStandardThisStep) {
      const promoItemTemplate = PROMOTION_SPECIAL_ITEMS[emp.employmentClass];
      if (promoItemTemplate && !existingPerks.some((p) => p.id === promoItemTemplate.id)) {
        const grantedPerk: PersonalPerk = {
          ...promoItemTemplate,
          sourceLabel: `Penyesuaian Standar ${emp.roleTitle}`,
          acquiredMonth: company.month,
        };
        existingPerks.push(grantedPerk);
        earnedStandardItemName = grantedPerk.name;
      }
    }

    const promoRecord: PromotionRecord = {
      id: `promo_lvl_${slotId}_${Date.now()}`,
      month: company.month,
      type: 'level',
      employeeName: unitCount > 1 ? `${emp.name} (${unitCount} org)` : emp.name,
      fromTitle: `${emp.roleTitle} · Lv. ${preview.currentLevel}`,
      toTitle: preview.reachesStandardThisStep
        ? `${emp.roleTitle} · Lv. ${nextLevel} (Gaji Standar Jabatan)`
        : `${emp.roleTitle} · Lv. ${nextLevel}`,
      salaryDelta: preview.salaryRaisePerPerson * unitCount,
    };

    soundFX.playBonus();
    setCompany((prev) => {
      if (!prev || !prev.employees[slotId]) return prev;
      const target = prev.employees[slotId];
      const remainingPoints = Math.max(
        0,
        getEmployeeLevelPoints(target) - preview.requiredPoints
      );
      const targetSlot = getSlotById(target.slotId);
      const nextOutput = preview.reachesStandardThisStep && targetSlot
        ? targetSlot.defaultBaseRevenue
        : Math.round(target.baseRevenueOutput * 1.05);

      return {
        ...prev,
        cash: prev.cash - preview.adminFee,
        promotionsUsedThisMonth: (prev.promotionsUsedThisMonth ?? 0) + 1,
        promotionHistory: [promoRecord, ...(prev.promotionHistory ?? [])].slice(0, 50),
        employees: {
          ...prev.employees,
          [slotId]: {
            ...target,
            careerLevel: nextLevel,
            levelPoints: remainingPoints,
            lastPromotedMonth: prev.month,
            skills: nextSkills,
            deptSkills: {
              ...target.deptSkills,
              [activeRoleDeptKey]: Math.min(100, (target.deptSkills?.[activeRoleDeptKey] ?? 50) + 1),
            },
            skill: nextSkill,
            specialPerks: existingPerks,
            baseSalary: target.baseSalary + preview.salaryRaisePerPerson,
            marketSalary: preview.newMarketSalary,
            baseRevenueOutput: nextOutput,
            morale: Math.min(100, target.morale + 12),
            happiness: Math.min(100, getEmployeeHappiness(target) + 8),
            ambition: Math.min(100, getEmployeeAmbition(target) + 12),
            workQuality: Math.min(100, getEmployeeWorkQuality(target) + 4),
          },
        },
        logs: [
          {
            id: `log_promo_${slotId}_${Date.now()}`,
            month: prev.month,
            message: preview.reachesStandardThisStep
              ? `Standar jabatan tercapai: ${promoRecord.employeeName} naik ke Lv. ${nextLevel} & gaji disesuaikan ke standar ${target.roleTitle}${
                  earnedStandardItemName ? ` + meraih ${earnedStandardItemName}` : ''
                }.`
              : `Promosi level: ${promoRecord.employeeName} naik ke Level ${nextLevel} (${getEmploymentClassLabel(
                  target.employmentClass
                )}).`,
            tone: 'positive',
          },
          ...prev.logs,
        ],
      };
    });

    const reachedMaxClassLevel = nextLevel >= preview.maxLevelForClass && preview.nextClassLabel;
    showToast(
      preview.reachesStandardThisStep
        ? `${emp.name} mencapai Level standar ${nextLevel}! Gaji & tunjangan ${emp.roleTitle} otomatis disesuaikan.`
        : reachedMaxClassLevel
        ? `${emp.name} mencapai Level ${nextLevel} dan memenuhi acuan standar ke ${preview.nextClassLabel}!`
        : `${emp.name} naik ke Level ${nextLevel}/${preview.maxLevelForClass}!`,
      'positive'
    );
  };

  const handlePromoteAllReadyLevels = () => {
    if (!company) return;
    const readyList = Object.values(company.employees)
      .map((emp) => ({
        emp,
        preview: getLevelPromotionPreview(emp, company),
      }))
      .filter((item) => item.preview.pointsReady && item.preview.eligible)
      .sort((a, b) => a.preview.adminFee - b.preview.adminFee);

    if (readyList.length === 0) {
      showToast('Belum ada karyawan yang siap naik level saat ini.', 'warning');
      soundFX.playAlert();
      return;
    }

    let cashBudget = company.cash;
    const affordableItems: typeof readyList = [];
    let totalPlannedFee = 0;
    for (const item of readyList) {
      if (cashBudget >= item.preview.adminFee) {
        cashBudget -= item.preview.adminFee;
        totalPlannedFee += item.preview.adminFee;
        affordableItems.push(item);
      }
    }

    if (affordableItems.length === 0) {
      showToast(
        `Kas tidak cukup. Minimal butuh ${formatCompactIDR(readyList[0].preview.adminFee)} untuk menaikkan ${readyList[0].emp.name}.`,
        'danger'
      );
      soundFX.playAlert();
      return;
    }

    soundFX.playBonus();
    setCompany((prev) => {
      if (!prev) return prev;
      let nextCash = prev.cash;
      const nextEmployees = { ...prev.employees };
      const newRecords: PromotionRecord[] = [];
      const upgradedLabels: string[] = [];

      for (const { emp } of affordableItems) {
        const target = nextEmployees[emp.slotId];
        if (!target) continue;
        const preview = getLevelPromotionPreview(target, prev);
        if (!preview.pointsReady || !preview.eligible || nextCash < preview.adminFee) continue;

        nextCash -= preview.adminFee;
        const unitCount = getEmployeeUnitCount(target);
        const nextSkills = {
          ...target.skills,
          kecerdasan: Math.min(MAX_CORE_SKILL, target.skills.kecerdasan + 4),
          manajerial: Math.min(MAX_CORE_SKILL, target.skills.manajerial + 4),
        };
        const activeRoleDeptKey = getSlotDeptRequirement(target.slotId).requiredDeptSkill;
        const nextSkill = computeOverallSkill(nextSkills);
        const nextLevel = preview.nextLevel;
        const existingPerks = [...(target.specialPerks ?? [])];
        if (preview.reachesStandardThisStep) {
          const promoItemTemplate = PROMOTION_SPECIAL_ITEMS[target.employmentClass];
          if (promoItemTemplate && !existingPerks.some((p) => p.id === promoItemTemplate.id)) {
            existingPerks.push({
              ...promoItemTemplate,
              sourceLabel: `Penyesuaian Standar ${target.roleTitle}`,
              acquiredMonth: prev.month,
            });
          }
        }

        const remainingPoints = Math.max(
          0,
          getEmployeeLevelPoints(target) - preview.requiredPoints
        );
        const targetSlot = getSlotById(target.slotId);
        const nextOutput =
          preview.reachesStandardThisStep && targetSlot
            ? targetSlot.defaultBaseRevenue
            : Math.round(target.baseRevenueOutput * 1.05);

        const displayName = unitCount > 1 ? `${target.name} (${unitCount} org)` : target.name;
        newRecords.push({
          id: `promo_lvl_batch_${target.slotId}_${Date.now()}_${newRecords.length}`,
          month: prev.month,
          type: 'level',
          employeeName: displayName,
          fromTitle: `${target.roleTitle} · Lv. ${preview.currentLevel}`,
          toTitle: preview.reachesStandardThisStep
            ? `${target.roleTitle} · Lv. ${nextLevel} (Gaji Standar Jabatan)`
            : `${target.roleTitle} · Lv. ${nextLevel}`,
          salaryDelta: preview.salaryRaisePerPerson * unitCount,
        });
        upgradedLabels.push(`${target.name} (Lv.${nextLevel})`);

        nextEmployees[target.slotId] = {
          ...target,
          careerLevel: nextLevel,
          levelPoints: remainingPoints,
          lastPromotedMonth: prev.month,
          skills: nextSkills,
          deptSkills: {
            ...target.deptSkills,
            [activeRoleDeptKey]: Math.min(100, (target.deptSkills?.[activeRoleDeptKey] ?? 50) + 1),
          },
          skill: nextSkill,
          specialPerks: existingPerks,
          baseSalary: target.baseSalary + preview.salaryRaisePerPerson,
          marketSalary: preview.newMarketSalary,
          baseRevenueOutput: nextOutput,
          morale: Math.min(100, target.morale + 12),
          happiness: Math.min(100, getEmployeeHappiness(target) + 8),
          ambition: Math.min(100, getEmployeeAmbition(target) + 12),
          workQuality: Math.min(100, getEmployeeWorkQuality(target) + 4),
        };
      }

      if (newRecords.length === 0) return prev;

      return {
        ...prev,
        cash: nextCash,
        promotionsUsedThisMonth: (prev.promotionsUsedThisMonth ?? 0) + newRecords.length,
        promotionHistory: [...newRecords, ...(prev.promotionHistory ?? [])].slice(0, 50),
        employees: nextEmployees,
        logs: [
          {
            id: `log_promo_batch_${Date.now()}`,
            month: prev.month,
            message: `Pelantikan serentak: ${newRecords.length} karyawan naik level sekaligus (${upgradedLabels.slice(0, 4).join(', ')}${upgradedLabels.length > 4 ? `, +${upgradedLabels.length - 4} lainnya` : ''}).`,
            tone: 'positive',
          },
          ...prev.logs,
        ],
      };
    });

    const skippedDueToCash = readyList.length - affordableItems.length;
    showToast(
      skippedDueToCash > 0
        ? `${affordableItems.length} karyawan naik level (${formatCompactIDR(totalPlannedFee)}); ${skippedDueToCash} tertunda karena kas.`
        : `${affordableItems.length} karyawan berhasil naik level serentak (${formatCompactIDR(totalPlannedFee)})!`,
      'positive'
    );
  };

  const handleClaimMilestone = (milestoneId: string) => {
    if (!company || !projection) return;
    const ms = CORPORATE_MILESTONES.find((m) => m.id === milestoneId);
    if (!ms) return;
    if ((company.claimedMilestoneIds ?? []).includes(ms.id)) {
      showToast('Hadiah target ini sudah pernah diklaim.', 'warning');
      return;
    }
    const progress = ms.evaluateProgress(company, projection);
    if (!progress.completed) {
      showToast('Target korporasi belum terpenuhi sepenuhnya.', 'warning');
      soundFX.playAlert();
      return;
    }

    soundFX.playBonus();
    setCompany((prev) => {
      if (!prev) return prev;
      if ((prev.claimedMilestoneIds ?? []).includes(ms.id)) return prev;
      const nextMomentum = ms.rewardMomentumPct
        ? Math.min(1.3, Number(((prev.businessMomentumMod ?? 1) + ms.rewardMomentumPct / 100).toFixed(3)))
        : (prev.businessMomentumMod ?? 1);
      const rewardParts = [`Kas +${formatCompactIDR(ms.rewardCash)}`];
      if (ms.rewardCeoCash) rewardParts.push(`Kas CEO +${formatCompactIDR(ms.rewardCeoCash)}`);
      if (ms.rewardMomentumPct) rewardParts.push(`Laju Bisnis +${ms.rewardMomentumPct}%`);

      return {
        ...prev,
        cash: prev.cash + ms.rewardCash,
        ceoPersonalCash: (prev.ceoPersonalCash ?? 0) + (ms.rewardCeoCash ?? 0),
        businessMomentumMod: nextMomentum,
        claimedMilestoneIds: [...(prev.claimedMilestoneIds ?? []), ms.id],
        milestonesReached: Array.from(new Set([...(prev.milestonesReached ?? []), ms.id])),
        logs: [
          {
            id: `log_ms_${ms.id}_${Date.now()}`,
            month: prev.month,
            message: `Target korporasi tercapai: "${ms.title}"! Hadiah diklaim (${rewardParts.join(' · ')}).`,
            tone: 'positive',
          },
          ...prev.logs,
        ],
      };
    });

    const bonusMsg = [
      `+${formatCompactIDR(ms.rewardCash)} Kas Usaha`,
      ms.rewardCeoCash ? `+${formatCompactIDR(ms.rewardCeoCash)} Kas CEO` : null,
      ms.rewardMomentumPct ? `+${ms.rewardMomentumPct}% Laju Bisnis` : null,
    ]
      .filter(Boolean)
      .join(' · ');
    showToast(`Target "${ms.title}" diklaim: ${bonusMsg}`, 'positive');
  };

  const handleBoostLevelPoints = (slotId: string) => {
    if (!company) return;
    const emp = company.employees[slotId];
    if (!emp) return;

    const preview = getLevelPromotionPreview(emp, company);
    if (preview.pointsReady) {
      handlePromoteLevel(slotId);
      return;
    }
    if (preview.isMaxLevelForClass || preview.alreadyPromotedThisMonth) {
      showToast(
        preview.alreadyPromotedThisMonth
          ? 'Karyawan sudah menerima evaluasi bulan ini.'
          : preview.reason ?? 'Karyawan sudah di level maksimal.',
        'warning'
      );
      soundFX.playAlert();
      return;
    }

    const nextPoints = getEmployeeLevelPoints(emp) + EVALUATION_POINT_BOOST;
    soundFX.playBonus();
    setCompany((prev) => {
      if (!prev || !prev.employees[slotId]) return prev;
      const target = prev.employees[slotId];
      return {
        ...prev,
        promotionsUsedThisMonth: (prev.promotionsUsedThisMonth ?? 0) + 1,
        employees: {
          ...prev.employees,
          [slotId]: {
            ...target,
            levelPoints: getEmployeeLevelPoints(target) + EVALUATION_POINT_BOOST,
            lastPromotedMonth: prev.month,
            ambition: Math.min(100, getEmployeeAmbition(target) + 4),
          },
        },
        logs: [
          {
            id: `log_boost_${slotId}_${Date.now()}`,
            month: prev.month,
            message: `Evaluasi bulanan: ${target.name} menerima +${EVALUATION_POINT_BOOST} poin kenaikan level (${nextPoints.toLocaleString(
              'id-ID'
            )}/${preview.requiredPoints.toLocaleString('id-ID')}).`,
            tone: 'positive',
          },
          ...prev.logs,
        ],
      };
    });

    if (nextPoints >= preview.requiredPoints) {
      showToast(
        `${emp.name} mendapat +${EVALUATION_POINT_BOOST} poin dan kini Siap Naik Level!`,
        'positive'
      );
    } else {
      showToast(
        `+${EVALUATION_POINT_BOOST} poin diberikan ke ${emp.name} (${nextPoints}/${preview.requiredPoints}).`,
        'positive'
      );
    }
  };

  const handlePromoteStructural = (
    fromSlotId: string,
    toSlotId: string,
    mode: 'regular' | 'special' = 'regular'
  ): boolean => {
    if (!company) return false;
    const sourceEmp = company.employees[fromSlotId];
    const targetSlot = getSlotById(toSlotId);
    if (!sourceEmp || !targetSlot || company.employees[toSlotId]) return false;
    if (
      !isSlotUnlockedAtLevel(
        targetSlot,
        company.companyLevel,
        getFoundedPlantIds(company),
        company.employees
      )
    ) {
      return false;
    }

    const preview = getStructuralPromotionPreview(sourceEmp, toSlotId, company, mode);
    if (!preview || !preview.eligible) {
      showToast(
        preview?.reason ?? 'Karyawan belum memenuhi syarat untuk promosi jabatan.',
        'warning'
      );
      soundFX.playAlert();
      return false;
    }

    if (company.cash < preview.internalFee) {
      showToast(
        `Kas membutuhkan ${formatCompactIDR(preview.internalFee)} untuk biaya ${
          mode === 'special' ? 'adjustment lintas jalur' : 'transisi jabatan internal'
        }.`,
        'danger'
      );
      soundFX.playAlert();
      return false;
    }

    const isAccelerated = preview.isAccelerated;
    const moraleBefore = Math.round(sourceEmp.morale);
    const happinessBefore = Math.round(getEmployeeHappiness(sourceEmp));
    const ambitionBefore = Math.round(getEmployeeAmbition(sourceEmp));
    const qualityBefore = Math.round(getEmployeeWorkQuality(sourceEmp));
    const tenureMonthsVal = sourceEmp.tenureMonths ?? 1;
    const roleMonthsVal = sourceEmp.roleMonths ?? tenureMonthsVal;

    // Tentukan kondisi promosi untuk variasi ucapan terima kasih & bonus status
    let conditionKey: PromotionConditionKey = 'standard_milestone';
    let conditionLabel = 'Kenaikan Jenjang Karier';
    let conditionReason =
      'Memenuhi standar kualifikasi jabatan dan siap mengemban tanggung jawab yang lebih luas.';
    let moraleBoost = 14;
    let happinessBoost = 10;
    let ambitionBoost = 14;
    let qualityBoost = 6;
    let manajerialBoost = 6;
    let komunikasiBoost = 4;
    let kecerdasanBoost = 0;

    if (moraleBefore < 65 || happinessBefore < 65) {
      conditionKey = 'recovered_from_dip';
      conditionLabel = 'Bangkit dari Masa Sulit';
      conditionReason =
        'Kepercayaan di saat semangat sedang turun memulihkan motivasi kerja secara signifikan.';
      moraleBoost = 22;
      happinessBoost = 18;
      ambitionBoost = 14;
      qualityBoost = 9;
    } else if (mode === 'special') {
      conditionKey = 'special_adjustment';
      conditionLabel = 'Promosi Khusus · Lintas Jalur';
      conditionReason =
        'Dipercaya mengisi peran baru lintas departemen/jalur dengan penyesuaian skill khusus.';
      ambitionBoost = 18;
      qualityBoost = 8;
      komunikasiBoost = 6;
    } else if (isAccelerated) {
      conditionKey = 'accelerated_trust';
      conditionLabel = 'Kepercayaan Promosi Cepat';
      conditionReason =
        'Diangkat mendahului rentang level standar sehingga memacu ambisi dan kepemimpinan.';
      moraleBoost = 17;
      ambitionBoost = 20;
      manajerialBoost = 8;
    } else if (tenureMonthsVal >= 6 || roleMonthsVal >= 5) {
      conditionKey = 'loyal_veteran';
      conditionLabel = 'Apresiasi Loyalitas & Penantian';
      conditionReason =
        'Pengabdian dan konsistensi panjang akhirnya membuahkan pengakuan resmi dan naik jabatan.';
      moraleBoost = 18;
      happinessBoost = 16;
      ambitionBoost = 16;
      qualityBoost = 9;
      kecerdasanBoost = 2;
    } else if (qualityBefore >= 80 || sourceEmp.skill >= 78) {
      conditionKey = 'high_performer_reward';
      conditionLabel = 'Ganjaran Kinerja Terbaik';
      conditionReason =
        'Kualitas kerja dan kompetensi unggul layak mendapatkan lonjakan kepercayaan lebih besar.';
      ambitionBoost = 18;
      qualityBoost = 10;
      manajerialBoost = 8;
      kecerdasanBoost = 2;
    }

    const PROMO_QUOTES: Record<PromotionConditionKey, string[]> = {
      recovered_from_dip: [
        'Jujur belakangan ini saya sempat merasa lelah dan ragu. Terima kasih CEO masih melihat usaha saya—semangat saya kembali penuh!',
        'Kepercayaan ini datang di waktu yang sangat tepat. Saya berjanji membayar dukungan ini dengan kinerja yang jauh lebih baik.',
        'Terima kasih sudah mau mendengarkan dan memberi kesempatan baru. Rasanya seluruh perjuangan saya akhirnya dihargai.',
      ],
      special_adjustment: [
        'Terima kasih atas kepercayaan lintas jalur ini! Meski peran baru ini menantang, saya siap belajar cepat dan beradaptasi bersama tim.',
        'Kesempatan berpindah ke posisi strategis ini sangat berarti buat saya. Mohon bimbingan agar saya bisa segera memberi dampak nyata.',
        'Saya tidak menyangka dipercaya mengambil tantangan di lini baru. Terima kasih CEO, saya siap membuktikan kapasitas terbaik saya!',
      ],
      accelerated_trust: [
        'Terima kasih atas kepercayaan besar meski saya dipromosikan lebih cepat dari biasanya! Saya akan bekerja ekstra keras untuk pantas di kursi ini.',
        'Promosi cepat ini jadi dorongan luar biasa untuk saya berkembang lebih matang. Siap membuktikan bahwa keputusan CEO tidak salah!',
        'Saya merasa sangat tersanjung mendapat kesempatan lebih awal. Target saya sekarang jelas: segera mengejar standar tertinggi di posisi ini.',
      ],
      loyal_veteran: [
        'Akhirnya penantian dan kerja keras selama ini terbayar! Terima kasih banyak atas apresiasinya, CEO. Saya bangga terus tumbuh di perusahaan ini.',
        'Sudah cukup lama saya menjaga ritme di posisi sebelumnya. Promosi ini membuat saya semakin yakin untuk memberikan yang terbaik ke depan.',
        'Terima kasih tidak melupakan dedikasi kami yang setia sejak awal. Saya siap membimbing rekan-rekan baru dari pengalaman yang sudah saya kumpulkan.',
      ],
      high_performer_reward: [
        'Terima kasih atas penghargaan untuk hasil kerja saya! Ini bukan garis akhir—justru bahan bakar baru untuk membawa target tim lebih tinggi lagi.',
        'Senang sekali standar tinggi yang saya jaga diakui secara resmi. Saya siap memikul tanggung jawab lebih besar dan mencetak prestasi baru.',
        'Kepercayaan CEO membuat saya semakin tertantang untuk meningkatkan kualitas eksekusi tim. Mari kita capai rekor baru bulan ini!',
      ],
      standard_milestone: [
        'Terima kasih atas promosi dan kepercayaannya, CEO! Saya siap mengemban amanah baru dan terus berkontribusi untuk kemajuan perusahaan.',
        'Alhamdulillah, senang sekali bisa naik jenjang karier di sini. Terima kasih atas bimbingan dan kesempatan berkembangnya.',
        'Terima kasih sebesar-besarnya atas dukungan CEO dan rekan tim. Saya bersemangat memulai babak baru di posisi ini!',
        'Kepercayaan ini adalah tanggung jawab yang akan saya jaga sebaik mungkin. Terima kasih, mari kita bangun hasil terbaik bersama!',
      ],
    };
    const quotePool = PROMO_QUOTES[conditionKey];
    const pickedQuote =
      quotePool[Math.floor(Math.random() * quotePool.length)] ?? quotePool[0];

    const nextSkills = {
      ...sourceEmp.skills,
      manajerial: Math.min(MAX_CORE_SKILL, sourceEmp.skills.manajerial + manajerialBoost),
      komunikasi: Math.min(MAX_CORE_SKILL, sourceEmp.skills.komunikasi + komunikasiBoost),
      kecerdasan: Math.min(MAX_CORE_SKILL, sourceEmp.skills.kecerdasan + kecerdasanBoost),
    };
    const targetDeptKey = getSlotDeptRequirement(targetSlot.slotId).requiredDeptSkill;
    const deptSkillBefore = sourceEmp.deptSkills?.[targetDeptKey] ?? 48;
    const deptSkillAdjustment = mode === 'special' ? 4 : 2;
    const deptSkillAfter = Math.min(100, deptSkillBefore + deptSkillAdjustment);
    const nextDeptSkills: EmployeeDeptSkills = {
      ...sourceEmp.deptSkills,
      [targetDeptKey]: deptSkillAfter,
    };

    const promoSkillDeltas: PromotionSkillDelta[] = [
      {
        label: 'Manajerial',
        delta: nextSkills.manajerial - sourceEmp.skills.manajerial,
        after: nextSkills.manajerial,
      },
      {
        label: 'Komunikasi',
        delta: nextSkills.komunikasi - sourceEmp.skills.komunikasi,
        after: nextSkills.komunikasi,
      },
      {
        label: preview.targetDeptSkillLabel,
        delta: deptSkillAfter - deptSkillBefore,
        after: deptSkillAfter,
      },
    ];
    if (kecerdasanBoost > 0 && nextSkills.kecerdasan > sourceEmp.skills.kecerdasan) {
      promoSkillDeltas.push({
        label: 'Kecerdasan',
        delta: nextSkills.kecerdasan - sourceEmp.skills.kecerdasan,
        after: nextSkills.kecerdasan,
      });
    }

    const moraleAfter = Math.min(100, moraleBefore + moraleBoost);
    const happinessAfter = Math.min(100, happinessBefore + happinessBoost);
    const ambitionAfter = Math.min(100, ambitionBefore + ambitionBoost);
    const qualityAfter = Math.min(100, qualityBefore + qualityBoost);

    const targetBand = getCareerLevelBand(targetSlot.employmentClass);
    const promoItemTemplate = !isAccelerated
      ? PROMOTION_SPECIAL_ITEMS[targetSlot.employmentClass]
      : undefined;
    const existingPerks = [...(sourceEmp.specialPerks ?? [])];
    let earnedPromoItemName: string | null = null;
    if (promoItemTemplate && !existingPerks.some((p) => p.id === promoItemTemplate.id)) {
      const grantedPerk: PersonalPerk = {
        ...promoItemTemplate,
        sourceLabel:
          mode === 'special'
            ? `Special Promo ${targetSlot.roleTitle}`
            : `Promosi ${targetSlot.roleTitle}`,
        acquiredMonth: company.month,
      };
      existingPerks.push(grantedPerk);
      earnedPromoItemName = grantedPerk.name;
    }

    const nextOverallSkill = computeOverallSkill(nextSkills);
    const maturityScale = isAccelerated
      ? Math.max(0.55, Math.min(0.95, 0.52 + (preview.currentLevel / Math.max(1, targetBand.min)) * 0.43))
      : 1;
    const promotedEmp: Employee = {
      ...sourceEmp,
      id: `emp_promo_${toSlotId}_${Date.now()}`,
      slotId: targetSlot.slotId,
      roleTitle: targetSlot.roleTitle,
      department: targetSlot.department,
      tier: targetSlot.tier,
      employmentClass: targetSlot.employmentClass,
      managerId: targetSlot.parentSlotId,
      skills: nextSkills,
      deptSkills: nextDeptSkills,
      skill: nextOverallSkill,
      morale: moraleAfter,
      happiness: happinessAfter,
      ambition: ambitionAfter,
      workQuality: qualityAfter,
      baseSalary: preview.newBaseSalary,
      marketSalary: preview.newMarketSalary,
      baseRevenueOutput: Math.round(targetSlot.defaultBaseRevenue * maturityScale),
      unitCount: 1,
      careerLevel: preview.targetEntryLevel,
      levelPoints: isAccelerated ? getEmployeeLevelPoints(sourceEmp) : 0,
      specialPerks: existingPerks,
      activeTraining: sourceEmp.activeTraining ?? null,
      lastPromotedMonth: isAccelerated ? sourceEmp.lastPromotedMonth : company.month,
      roleMonths: 1,
    };

    const promoRecord: PromotionRecord = {
      id: `promo_struct_${toSlotId}_${Date.now()}`,
      month: company.month,
      type: mode === 'special' ? 'special' : 'position',
      employeeName: sourceEmp.name,
      fromTitle: `${sourceEmp.roleTitle} (Lv. ${preview.currentLevel})`,
      toTitle:
        mode === 'special'
          ? isAccelerated
            ? `${targetSlot.roleTitle} (Special Promo · Adjustment, status Lv. ${preview.currentLevel})`
            : `${targetSlot.roleTitle} (Special Promo · Lv. ${preview.targetEntryLevel})`
          : isAccelerated
          ? `${targetSlot.roleTitle} (Posisi Naik · Status Lv. ${preview.currentLevel}, gaji menyusul)`
          : `${targetSlot.roleTitle} (Lv. ${preview.targetEntryLevel})`,
      salaryDelta: Math.max(0, preview.newBaseSalary - sourceEmp.baseSalary),
    };

    const promoReactions: EmotionReactionItem[] = [];
    const affectedSiblings: Record<string, Employee> = {};
    let promoPopupTitle = '';
    let promoPopupSubtitle = '';
    let promoTriggerKind: EmotionPopupReport['triggerKind'] = 'special_promo_bypass';

    if (mode === 'special') {
      const bypassedSubs = getDirectSubordinateEmployees(toSlotId, company).filter(
        (s) => s.slotId !== fromSlotId
      );
      if (bypassedSubs.length > 0) {
        promoTriggerKind = 'special_promo_bypass';
        promoPopupTitle = 'Bawahan Merasa Dilangkahi Special Promo';
        promoPopupSubtitle = `${sourceEmp.name} dipindahkan lintas departemen/jalur ke ${targetSlot.roleTitle} padahal sudah ada ${bypassedSubs.length} bawahan langsung di lini ini.`;
        for (const sub of bypassedSubs) {
          const afterSub = applyVitalDeltas(sub, {
            morale: -9,
            happiness: -10,
            ambition: -9,
            quality: -3,
          });
          affectedSiblings[sub.slotId] = afterSub;
          promoReactions.push(
            buildEmotionReactionItem(
              sub,
              afterSub,
              'Cemburu · Dilangkahi Lintas Jalur',
              'negative',
              'Kami menjaga jalur departemen ini dari bawah, tetapi kursi atasan justru diambil dari departemen/unit lain.'
            )
          );
        }
        promoReactions.push(
          buildEmotionReactionItem(
            sourceEmp,
            promotedEmp,
            'Semangat · Dipercaya Adjustment',
            'positive',
            'Terima kasih atas kepercayaannya, saya siap menyesuaikan diri di posisi baru ini.'
          )
        );
      }
    } else {
      const directSubs = getDirectSubordinateEmployees(toSlotId, company);
      const skippedSeniors = directSubs.filter((s) => {
        if (s.slotId === fromSlotId) return false;
        const sPreview = getStructuralPromotionPreview(s, toSlotId, company, 'regular');
        const sLvl = getEmployeeCareerLevel(s);
        const sReady = sPreview?.readinessScore ?? 0;
        return (
          sLvl > preview.currentLevel ||
          (sLvl === preview.currentLevel && sReady >= preview.readinessScore + 8)
        );
      });
      if (skippedSeniors.length > 0) {
        promoTriggerKind = 'sibling_bypass';
        promoPopupTitle = 'Rekan Lebih Senior Merasa Terlewati';
        promoPopupSubtitle = `${sourceEmp.name} diangkat ke ${targetSlot.roleTitle}, mendahului rekan bawahan langsung dengan level/kesiapan lebih tinggi.`;
        for (const senior of skippedSeniors) {
          const afterSenior = applyVitalDeltas(senior, {
            morale: -7,
            happiness: -8,
            ambition: -7,
            quality: -2,
          });
          affectedSiblings[senior.slotId] = afterSenior;
          promoReactions.push(
            buildEmotionReactionItem(
              senior,
              afterSenior,
              'Kecewa · Senioritas Terlewati',
              'warning',
              'Saya merasa level dan kesiapan saya lebih unggul untuk kursi ini, keputusan ini cukup mengecewakan.'
            )
          );
        }
        promoReactions.push(
          buildEmotionReactionItem(
            sourceEmp,
            promotedEmp,
            'Bangga · Dipercaya Naik Jabatan',
            'positive',
            'Saya akan membuktikan kepercayaan CEO dengan membawa tim ini lebih solid.'
          )
        );
      }
    }

    if (promoReactions.length > 0) {
      soundFX.playAlert();
    } else {
      soundFX.playHire();
    }

    setCompany((prev) => {
      if (!prev || !prev.employees[fromSlotId] || prev.employees[toSlotId]) return prev;
      const nextEmployees = { ...prev.employees };
      const currentUnitCount = getEmployeeUnitCount(prev.employees[fromSlotId]);
      const prevNextEmpNum = prev.nextEmployeeNumber ?? getTotalHeadcount(prev.employees) + 1;

      for (const [subId, updatedSub] of Object.entries(affectedSiblings)) {
        if (nextEmployees[subId]) {
          nextEmployees[subId] = updatedSub;
        }
      }

      if (currentUnitCount > 1) {
        const remainingUnitEmp = prev.employees[fromSlotId];
        const remainingExtras = Array.isArray(remainingUnitEmp.memberEmployeeNumbers)
          ? [...remainingUnitEmp.memberEmployeeNumbers]
          : [];
        const remainingMembers = Array.isArray(remainingUnitEmp.unitMembers)
          ? [...remainingUnitEmp.unitMembers]
          : [];
        const promotedPrimaryNumber =
          remainingUnitEmp.employeeNumber ?? prevNextEmpNum;
        const nextRemainingPrimaryNumber =
          remainingExtras.length > 0 ? remainingExtras[0] : prevNextEmpNum;
        const nextRemainingExtras = remainingExtras.slice(1);
        const promotedToPrimary = remainingMembers[0];
        const nextRemainingMembers = remainingMembers.slice(1);

        nextEmployees[toSlotId] = {
          ...promotedEmp,
          employeeNumber: promotedPrimaryNumber,
          memberEmployeeNumbers: undefined,
          unitMembers: undefined,
        };
        if (promotedToPrimary) {
          nextEmployees[fromSlotId] = {
            ...remainingUnitEmp,
            employeeNumber: nextRemainingPrimaryNumber,
            memberEmployeeNumbers:
              nextRemainingExtras.length > 0 ? nextRemainingExtras : undefined,
            unitMembers:
              nextRemainingMembers.length > 0 ? nextRemainingMembers : undefined,
            name: promotedToPrimary.name,
            initials: promotedToPrimary.initials,
            avatarId: promotedToPrimary.avatarId,
            avatarUrl: promotedToPrimary.avatarUrl,
            education: promotedToPrimary.education,
            major: promotedToPrimary.major,
            skills: promotedToPrimary.skills,
            skill: promotedToPrimary.skill,
            morale: promotedToPrimary.morale,
            happiness: promotedToPrimary.happiness,
            ambition: promotedToPrimary.ambition,
            workQuality: promotedToPrimary.workQuality,
            baseSalary: promotedToPrimary.baseSalary,
            marketSalary: promotedToPrimary.marketSalary,
            bonusPercent: promotedToPrimary.bonusPercent,
            tenureMonths: promotedToPrimary.tenureMonths,
            careerLevel: promotedToPrimary.careerLevel ?? remainingUnitEmp.careerLevel,
            trait: promotedToPrimary.trait ?? remainingUnitEmp.trait,
            activeTraining: null,
            unitCount: currentUnitCount - 1,
          };
        } else {
          const blockedNames = collectUsedCompanyNames({
            ceoName: prev.ceoName,
            employees: nextEmployees,
            candidatesBySlot: prev.candidatesBySlot,
          });
          const replacement = pickUniqueEmployeeName(blockedNames);
          const genderPool = replacement.gender === 'male' ? MALE_AVATARS : FEMALE_AVATARS;
          const replacementAvatar =
            genderPool[(nextRemainingPrimaryNumber + currentUnitCount) % genderPool.length];
          nextEmployees[fromSlotId] = {
            ...remainingUnitEmp,
            employeeNumber: nextRemainingPrimaryNumber,
            memberEmployeeNumbers:
              nextRemainingExtras.length > 0 ? nextRemainingExtras : undefined,
            unitMembers: undefined,
            name: replacement.name,
            initials: makeInitialsFromName(replacement.name),
            avatarId: replacementAvatar.id,
            avatarUrl: replacementAvatar.imageUrl,
            activeTraining: null,
            unitCount: currentUnitCount - 1,
          };
        }
      } else {
        delete nextEmployees[fromSlotId];
        nextEmployees[toSlotId] = {
          ...promotedEmp,
          memberEmployeeNumbers: undefined,
        };
      }

      const resequenced = resequenceEmployeeNumbers(nextEmployees);
      const sourceSlot = getSlotById(fromSlotId);
      const nextCandidates = { ...prev.candidatesBySlot };
      if (currentUnitCount <= 1 && sourceSlot) {
        const blockedNames = collectUsedCompanyNames({
          ceoName: prev.ceoName,
          employees: resequenced.employees,
          candidatesBySlot: nextCandidates,
          excludeSlotId: fromSlotId,
        });
        nextCandidates[fromSlotId] = generateCandidatesForSlot(sourceSlot, 3, blockedNames);
      }

      return {
        ...prev,
        cash: prev.cash - preview.internalFee,
        nextEmployeeNumber: resequenced.nextEmployeeNumber,
        employees: resequenced.employees,
        candidatesBySlot: nextCandidates,
        promotionHistory: [promoRecord, ...(prev.promotionHistory ?? [])].slice(0, 50),
        logs: [
          {
            id: `log_struct_promo_${toSlotId}_${Date.now()}`,
            month: prev.month,
            message:
              mode === 'special'
                ? `Special Promotion / Adjustment: ${sourceEmp.name} dipindahkan ke ${targetSlot.roleTitle} (${preview.adjustmentLabel}, +4 skill ${preview.targetDeptSkillLabel}).`
                : isAccelerated
                ? `Naik posisi aktual: ${sourceEmp.name} mengisi ${targetSlot.roleTitle} (status tetap Lv. ${preview.currentLevel} & gaji belum naik; disesuaikan saat mencapai acuan Lv. ${targetBand.min}).`
                : `Promosi jabatan: ${sourceEmp.name} (Lv. ${preview.currentLevel}) resmi diangkat menjadi ${targetSlot.roleTitle} (Lv. ${preview.targetEntryLevel})${
                    earnedPromoItemName ? ` + memperoleh Special Item: ${earnedPromoItemName}` : ''
                  }.`,
            tone: Object.keys(affectedSiblings).length > 0 ? 'warning' : 'positive',
          },
          ...prev.logs,
        ],
      };
    });

    setPromotionPopup({
      id: `promo_celeb_${toSlotId}_${Date.now()}`,
      employeeName: sourceEmp.name,
      initials: sourceEmp.initials,
      avatarId: sourceEmp.avatarId,
      avatarUrl: sourceEmp.avatarUrl,
      employeeNumber: sourceEmp.employeeNumber,
      tenureMonths: tenureMonthsVal,
      fromRoleTitle: sourceEmp.roleTitle,
      fromDepartment: sourceEmp.department,
      fromLevel: preview.currentLevel,
      toRoleTitle: targetSlot.roleTitle,
      toDepartment: targetSlot.department,
      toLevel: preview.targetEntryLevel,
      isAccelerated,
      isSpecialMode: mode === 'special',
      conditionKey,
      conditionLabel,
      conditionReason,
      quote: pickedQuote,
      vitals: [
        { label: 'Moral', before: moraleBefore, after: moraleAfter },
        { label: 'Happy', before: happinessBefore, after: happinessAfter },
        { label: 'Ambisi', before: ambitionBefore, after: ambitionAfter },
        { label: 'Kualitas', before: qualityBefore, after: qualityAfter },
      ],
      skillDeltas: promoSkillDeltas.filter((s) => s.delta > 0),
      salaryBefore: sourceEmp.baseSalary,
      salaryAfter: preview.newBaseSalary,
      specialItemName: earnedPromoItemName,
      hasCoworkerReaction: promoReactions.length > 0,
    });

    if (promoReactions.length > 0) {
      setEmotionPopup({
        id: `emo_promo_${toSlotId}_${Date.now()}`,
        title: promoPopupTitle,
        subtitle: promoPopupSubtitle,
        triggerKind: promoTriggerKind,
        tone: 'warning',
        targetRoleTitle: targetSlot.roleTitle,
        actorName: sourceEmp.name,
        reactions: promoReactions,
      });
    }

    setRecruitFocusSlotId(null);
    setPromoFocusSlotId(null);
    setSelectedSlotId(toSlotId);
    showToast(
      mode === 'special'
        ? `Special Promotion: ${sourceEmp.name} resmi menempati ${targetSlot.roleTitle} (+4 adjustment ${preview.targetDeptSkillLabel})!`
        : isAccelerated
        ? `${sourceEmp.name} mengisi posisi ${targetSlot.roleTitle}! Status Lv.${preview.currentLevel} & gaji akan disesuaikan bertahap.`
        : `${sourceEmp.name} resmi naik jabatan ke ${targetSlot.roleTitle}${
            earnedPromoItemName ? ` & meraih ${earnedPromoItemName}` : ''
          }!`,
      Object.keys(affectedSiblings).length > 0 ? 'warning' : 'positive'
    );
    return true;
  };

  const handleDemoteEmployee = (
    managerSlotId: string,
    lowerSlotId: string,
    replacementSubSlotId: string | null,
    targetLevel?: number
  ) => {
    if (!company) return;
    const managerEmp = company.employees[managerSlotId];
    const managerSlot = getSlotById(managerSlotId);
    const lowerSlot = getSlotById(lowerSlotId);
    if (!managerEmp || !managerSlot || !lowerSlot) return;

    const replacementSub = replacementSubSlotId
      ? company.employees[replacementSubSlotId] ?? null
      : null;
    if (replacementSubSlotId && !replacementSub) return;
    if (!replacementSub && company.employees[lowerSlotId]) return;

    const preview = getDemotionPreview(
      managerEmp,
      lowerSlotId,
      replacementSub,
      company,
      targetLevel
    );
    if (!preview) return;

    const demotedCore = applyVitalDeltas(managerEmp, {
      morale: -14,
      happiness: -14,
      ambition: -12,
      quality: -5,
    });
    const preservedUnitCount = replacementSub ? getEmployeeUnitCount(replacementSub) : 1;
    const demotedEmp: Employee = {
      ...demotedCore,
      slotId: lowerSlot.slotId,
      roleTitle: lowerSlot.roleTitle,
      department: lowerSlot.department,
      tier: lowerSlot.tier,
      employmentClass: lowerSlot.employmentClass,
      managerId: lowerSlot.parentSlotId,
      careerLevel: preview.managerNewLevel,
      levelPoints: 0,
      baseSalary: preview.managerNewSalary,
      marketSalary: lowerSlot.defaultMarketSalary,
      baseRevenueOutput: preview.managerNewOutput,
      unitCount: preservedUnitCount,
      roleMonths: 1,
    };

    const managerDemoteRecord: PromotionRecord = {
      id: `demote_${managerSlotId}_${Date.now()}`,
      month: company.month,
      type: 'demotion',
      employeeName: managerEmp.name,
      fromTitle: `${managerEmp.roleTitle} (Lv.${preview.managerOldLevel})`,
      toTitle: `${lowerSlot.roleTitle} (Lv.${preview.managerNewLevel})`,
      salaryDelta: preview.managerNewSalary - managerEmp.baseSalary,
    };

    const reactions: EmotionReactionItem[] = [
      buildEmotionReactionItem(
        managerEmp,
        demotedEmp,
        'Tertekan & Kecewa · Didemosi',
        'negative',
        replacementSub
          ? `Posisi saya diturunkan dan digantikan oleh ${replacementSub.name}. Saya harus berbenah dari bawah lagi.`
          : 'Penurunan posisi ini jadi pukulan berat bagi saya untuk memperbaiki kualitas kerja.'
      ),
    ];

    let promotedReplacement: Employee | null = null;
    let replacementPromoRecord: PromotionRecord | null = null;

    if (replacementSub) {
      const repPreview =
        preview.replacementPreview ??
        getStructuralPromotionPreview(replacementSub, managerSlotId, company, 'special');
      const repTargetDeptKey = getSlotDeptRequirement(managerSlot.slotId).requiredDeptSkill;
      const repNextDeptSkills: EmployeeDeptSkills = {
        ...replacementSub.deptSkills,
        [repTargetDeptKey]: Math.min(
          100,
          (replacementSub.deptSkills?.[repTargetDeptKey] ?? 48) + 2
        ),
      };
      const repNextSkills = {
        ...replacementSub.skills,
        manajerial: Math.min(MAX_CORE_SKILL, replacementSub.skills.manajerial + 5),
        komunikasi: Math.min(MAX_CORE_SKILL, replacementSub.skills.komunikasi + 3),
      };
      const repTargetBand = getCareerLevelBand(managerSlot.employmentClass);
      const repOldLvl = getEmployeeCareerLevel(replacementSub);
      const repIsAccel = repPreview?.isAccelerated ?? repOldLvl < repTargetBand.min;
      const repNewLvl = repPreview?.targetEntryLevel ?? repOldLvl;
      const repMaturityScale = repIsAccel
        ? Math.max(0.55, Math.min(0.95, 0.52 + (repOldLvl / Math.max(1, repTargetBand.min)) * 0.43))
        : 1;
      const repBoosted = applyVitalDeltas(replacementSub, {
        morale: 14,
        happiness: 10,
        ambition: 14,
        quality: 6,
      });

      promotedReplacement = {
        ...repBoosted,
        id: `emp_rep_${managerSlotId}_${Date.now()}`,
        slotId: managerSlot.slotId,
        roleTitle: managerSlot.roleTitle,
        department: managerSlot.department,
        tier: managerSlot.tier,
        employmentClass: managerSlot.employmentClass,
        managerId: managerSlot.parentSlotId,
        skills: repNextSkills,
        deptSkills: repNextDeptSkills,
        skill: computeOverallSkill(repNextSkills),
        baseSalary: repPreview?.newBaseSalary ?? replacementSub.baseSalary,
        marketSalary: repPreview?.newMarketSalary ?? managerSlot.defaultMarketSalary,
        baseRevenueOutput: Math.round(managerSlot.defaultBaseRevenue * repMaturityScale),
        unitCount: 1,
        careerLevel: repNewLvl,
        levelPoints: repIsAccel ? getEmployeeLevelPoints(replacementSub) : 0,
        lastPromotedMonth: repIsAccel ? replacementSub.lastPromotedMonth : company.month,
        roleMonths: 1,
      };

      replacementPromoRecord = {
        id: `promo_rep_${managerSlotId}_${Date.now() + 1}`,
        month: company.month,
        type: 'position',
        employeeName: replacementSub.name,
        fromTitle: `${replacementSub.roleTitle} (Lv.${repOldLvl})`,
        toTitle: `${managerSlot.roleTitle} (Lv.${repNewLvl})`,
        salaryDelta: Math.max(0, promotedReplacement.baseSalary - replacementSub.baseSalary),
      };

      reactions.push(
        buildEmotionReactionItem(
          replacementSub,
          promotedReplacement,
          'Bangga · Dipercaya Menggantikan Atasan',
          'positive',
          `Saya siap memimpin posisi ${managerSlot.roleTitle} dan memperbaiki performa lini ini.`
        )
      );
    }

    soundFX.playAlert();
    setCompany((prev) => {
      if (!prev || !prev.employees[managerSlotId]) return prev;
      const nextEmployees = { ...prev.employees };
      if (promotedReplacement) {
        nextEmployees[managerSlotId] = promotedReplacement;
        nextEmployees[lowerSlotId] = demotedEmp;
      } else {
        delete nextEmployees[managerSlotId];
        nextEmployees[lowerSlotId] = demotedEmp;
      }

      const nextCandidates = { ...prev.candidatesBySlot };
      if (!promotedReplacement) {
        const blockedNames = collectUsedCompanyNames({
          ceoName: prev.ceoName,
          employees: nextEmployees,
          candidatesBySlot: nextCandidates,
          excludeSlotId: managerSlotId,
        });
        nextCandidates[managerSlotId] = generateCandidatesForSlot(managerSlot, 3, blockedNames);
      }

      const newHistory = replacementPromoRecord
        ? [replacementPromoRecord, managerDemoteRecord, ...(prev.promotionHistory ?? [])].slice(0, 50)
        : [managerDemoteRecord, ...(prev.promotionHistory ?? [])].slice(0, 50);

      return {
        ...prev,
        employees: nextEmployees,
        candidatesBySlot: nextCandidates,
        promotionHistory: newHistory,
        logs: [
          {
            id: `log_demote_${managerSlotId}_${Date.now()}`,
            month: prev.month,
            message: promotedReplacement
              ? `Demosi & Penggantian: ${managerEmp.name} diturunkan ke ${lowerSlot.roleTitle}, digantikan oleh ${promotedReplacement.name} sebagai ${managerSlot.roleTitle}.`
              : `Demosi: ${managerEmp.name} diturunkan dari ${managerSlot.roleTitle} ke ${lowerSlot.roleTitle}.`,
            tone: 'warning',
          },
          ...prev.logs,
        ],
      };
    });

    setEmotionPopup({
      id: `emo_demote_${managerSlotId}_${Date.now()}`,
      title: promotedReplacement
        ? `Demosi & Pergantian Pimpinan: ${managerSlot.roleTitle}`
        : `Demosi Posisi: ${managerSlot.roleTitle}`,
      subtitle: promotedReplacement
        ? `${managerEmp.name} diturunkan ke ${lowerSlot.roleTitle} dan posisinya digantikan oleh ${promotedReplacement.name}.`
        : `${managerEmp.name} diturunkan dari ${managerSlot.roleTitle} ke ${lowerSlot.roleTitle}.`,
      triggerKind: 'demotion',
      tone: promotedReplacement ? 'warning' : 'negative',
      targetRoleTitle: managerSlot.roleTitle,
      actorName: managerEmp.name,
      reactions,
    });

    setDemoteFocusSlotId(null);
    showToast(
      promotedReplacement
        ? `${managerEmp.name} didemosi ke ${lowerSlot.roleTitle}; ${promotedReplacement.name} kini menjabat ${managerSlot.roleTitle}.`
        : `${managerEmp.name} didemosi ke ${lowerSlot.roleTitle}.`,
      'warning'
    );
  };

  const handleRunActivity = (activity: MonthlyActivity, participantSlotIds: string[]) => {
    if (!company || !projection) return;
    const doneIds = company.activitiesDoneThisMonth ?? [];
    const maxSlots = getMaxActivitiesPerMonth(company.companyLevel);

    if (doneIds.includes(activity.id)) {
      showToast('Kegiatan ini sudah dijalankan di bulan berjalan.', 'warning');
      return;
    }
    if (doneIds.length >= maxSlots) {
      showToast('Kuota kegiatan bulanan sudah penuh. Tutup buku bulan ini untuk kuota baru.', 'warning');
      soundFX.playAlert();
      return;
    }

    const validParticipantIds = Array.from(new Set(participantSlotIds)).filter(
      (id) => Boolean(company.employees[id])
    );
    if (validParticipantIds.length === 0) {
      showToast('Pilih minimal 1 peserta yang ikut kegiatan ini terlebih dahulu.', 'warning');
      soundFX.playAlert();
      return;
    }

    const participantHeadcount = validParticipantIds.reduce(
      (sum, id) => sum + getEmployeeUnitCount(company.employees[id]),
      0
    );

    const cost = getActivityCost(activity, participantHeadcount);
    if (company.cash < cost) {
      showToast(`Kas membutuhkan ${formatCompactIDR(cost)} untuk menjalankan kegiatan ini.`, 'danger');
      soundFX.playAlert();
      return;
    }

    const participantSet = new Set(validParticipantIds);
    const participantNames = validParticipantIds.map((id) => company.employees[id].name);
    const participantSummary =
      participantNames.length <= 2
        ? participantNames.join(' & ')
        : `${participantNames.length} posisi (${participantHeadcount} org)`;

    soundFX.playBonus();
    setCompany((prev) => {
      if (!prev) return prev;
      const nextEmps: Record<string, Employee> = {};
      for (const [k, emp] of Object.entries(prev.employees)) {
        if (!participantSet.has(k)) {
          nextEmps[k] = emp;
          continue;
        }
        let nextSkills = emp.skills;
        if (activity.skillBoost) {
          nextSkills = { ...emp.skills };
          for (const key of activity.skillBoost.keys) {
            nextSkills[key] = Math.min(
              MAX_CORE_SKILL,
              nextSkills[key] + activity.skillBoost.amount
            );
          }
        }
        let nextDeptSkills = emp.deptSkills;
        if (activity.deptSkillBoost) {
          const roleDeptKey = getSlotDeptRequirement(emp.slotId).requiredDeptSkill;
          nextDeptSkills = {
            ...emp.deptSkills,
            [roleDeptKey]: Math.min(
              100,
              (emp.deptSkills?.[roleDeptKey] ?? 50) + activity.deptSkillBoost
            ),
          };
        }
        const empBand = getCareerLevelBand(emp.employmentClass);
        const empLvl = getEmployeeCareerLevel(emp);
        const levelPtsGain =
          empLvl < empBand.max ? activity.levelPointsDelta ?? 0 : 0;
        nextEmps[k] = {
          ...emp,
          skills: nextSkills,
          deptSkills: nextDeptSkills,
          skill: computeOverallSkill(nextSkills),
          morale: Math.max(5, Math.min(100, emp.morale + activity.moraleDelta)),
          happiness: Math.max(5, Math.min(100, getEmployeeHappiness(emp) + activity.happinessDelta)),
          ambition: Math.max(10, Math.min(100, getEmployeeAmbition(emp) + activity.ambitionDelta)),
          workQuality: Math.max(15, Math.min(100, getEmployeeWorkQuality(emp) + activity.qualityDelta)),
          levelPoints: getEmployeeLevelPoints(emp) + levelPtsGain,
        };
      }

      const nextBoost = activity.revenueBoostMultiplier
        ? prev.activeRevenueBoost && prev.activeRevenueBoost.multiplier > activity.revenueBoostMultiplier
          ? prev.activeRevenueBoost
          : { multiplier: activity.revenueBoostMultiplier, remainingMonths: 1 }
        : prev.activeRevenueBoost;

      return {
        ...prev,
        cash: prev.cash - cost,
        employees: nextEmps,
        activitiesDoneThisMonth: [...(prev.activitiesDoneThisMonth ?? []), activity.id],
        activeRevenueBoost: nextBoost,
        logs: [
          {
            id: `log_act_${activity.id}_${Date.now()}`,
            month: prev.month,
            message: `Kegiatan Bulanan: ${activity.title} diikuti ${participantSummary} (${formatCompactIDR(
              cost
            )}). Nilai peserta${
              activity.levelPointsDelta ? ` & +${activity.levelPointsDelta} poin level` : ''
            } meningkat!`,
            tone: 'positive',
          },
          ...prev.logs,
        ],
      };
    });

    showToast(
      `${activity.title} selesai untuk ${participantSummary}!${
        activity.levelPointsDelta ? ` Peserta +${activity.levelPointsDelta} poin level.` : ''
      }`,
      'positive'
    );
  };

  const handleAcquireCompany = (targetId: string) => {
    if (!company || !projection) return;
    const target = ACQUISITION_TARGETS.find((t) => t.id === targetId);
    if (!target) return;

    const eligibility = evaluateAcquisitionEligibility(target, company, {
      headcount: projection.headcount,
      avgKpiScore: projection.avgKpiScore,
      avgMorale: projection.avgMorale,
    });

    if (eligibility.alreadyOwned) {
      showToast(`${target.name} sudah masuk portofolio anak usaha Anda.`, 'warning');
      return;
    }

    if (!eligibility.canAcquire) {
      const firstUnmet = eligibility.checks.find((c) => !c.met);
      showToast(
        firstUnmet
          ? `Belum memenuhi syarat: ${firstUnmet.label} (${firstUnmet.currentText} / ${firstUnmet.requiredText}).`
          : 'Syarat akuisisi belum terpenuhi.',
        'warning'
      );
      soundFX.playAlert();
      return;
    }

    const monthlyNet = target.monthlyRevenue - target.monthlyOperatingCost;
    const nextAcquiredCount =
      (company.acquiredCompanies ?? []).filter((a) => !a.targetId.startsWith('spinoff_')).length +
      1;

    if (
      nextAcquiredCount === MAX_ACQUISITION_COMPANIES ||
      nextAcquiredCount === 1 ||
      nextAcquiredCount === 10 ||
      nextAcquiredCount === 25
    ) {
      soundFX.playMonthClose(true);
    } else {
      soundFX.playBonus();
    }

    setCompany((prev) => {
      if (!prev) return prev;
      const prevOwned = prev.acquiredCompanies ?? [];
      if (prevOwned.some((a) => a.targetId === target.id)) return prev;

      const nextOwned = [
        ...prevOwned,
        {
          targetId: target.id,
          name: target.name,
          sector: target.sector,
          ceoName: target.leadership.ceoName,
          acquiredMonth: prev.month,
          purchasePrice: target.acquisitionCost,
          monthlyRevenue: target.monthlyRevenue,
          monthlyOperatingCost: target.monthlyOperatingCost,
        },
      ];
      const nextAcqOnlyCount = nextOwned.filter((a) => !a.targetId.startsWith('spinoff_')).length;

      const nextMilestones = [...prev.milestonesReached];
      const extraLogs: typeof prev.logs = [];

      if (nextAcqOnlyCount >= 1 && !nextMilestones.includes('acq_1')) {
        nextMilestones.push('acq_1');
        extraLogs.push({
          id: `log_ms_acq1_${Date.now()}`,
          month: prev.month,
          message: `Pencapaian: Akuisisi perdana (${target.name}) resmi bergabung menjadi anak usaha!`,
          tone: 'positive',
        });
      }
      if (nextAcqOnlyCount >= 10 && !nextMilestones.includes('acq_10')) {
        nextMilestones.push('acq_10');
        extraLogs.push({
          id: `log_ms_acq10_${Date.now()}`,
          month: prev.month,
          message: 'Pencapaian: Portofolio grup kini menaungi 10 perusahaan terakuisisi!',
          tone: 'positive',
        });
      }
      if (nextAcqOnlyCount >= 25 && !nextMilestones.includes('acq_25')) {
        nextMilestones.push('acq_25');
        extraLogs.push({
          id: `log_ms_acq25_${Date.now()}`,
          month: prev.month,
          message: 'Pencapaian: Separuh target terpenuhi — 25 anak usaha telah bergabung dalam grup!',
          tone: 'positive',
        });
      }
      if (nextAcqOnlyCount >= MAX_ACQUISITION_COMPANIES && !nextMilestones.includes('acq_50')) {
        nextMilestones.push('acq_50');
        extraLogs.push({
          id: `log_ms_acq50_${Date.now()}`,
          month: prev.month,
          message: `Pencapaian Puncak: Seluruh ${MAX_ACQUISITION_COMPANIES} target perusahaan berhasil diakuisisi ke dalam konglomerasi!`,
          tone: 'positive',
        });
      }

      return {
        ...prev,
        cash: prev.cash - target.acquisitionCost,
        acquiredCompanies: nextOwned,
        milestonesReached: nextMilestones,
        logs: [
          ...extraLogs,
          {
            id: `log_acq_${target.id}_${Date.now()}`,
            month: prev.month,
            message: `Akuisisi Berhasil: ${target.name} (${target.sector} · CEO ${target.leadership.ceoName}) resmi diambil alih senilai ${formatCompactIDR(
              target.acquisitionCost
            )} · kontribusi laba +${formatCompactIDR(monthlyNet)}/bln.`,
            tone: 'positive',
          },
          ...prev.logs,
        ],
      };
    });

    showToast(
      `Akuisisi ${target.name} berhasil! Anak usaha ${nextAcquiredCount}/${MAX_ACQUISITION_COMPANIES} (+${formatCompactIDR(
        monthlyNet
      )}/bln).`,
      'positive'
    );
  };

  const handleUpgradeBenefit = (benefitId: string) => {
    if (!company) return;
    const spec = COMPANY_BENEFITS_10.find((b) => b.id === benefitId);
    if (!spec) return;
    const currLevel = company.companyBenefits?.[benefitId] ?? 0;
    if (currLevel >= spec.maxLevel) return;

    const nextLevel = currLevel + 1;
    const cost = getCompanyBenefitUpgradeCost(spec, nextLevel);
    if (company.cash < cost) {
      showToast(`Kas membutuhkan ${formatCompactIDR(cost)} untuk upgrade ${spec.name}.`, 'danger');
      soundFX.playAlert();
      return;
    }

    soundFX.playBonus();
    setCompany((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        cash: prev.cash - cost,
        companyBenefits: {
          ...(prev.companyBenefits ?? {}),
          [benefitId]: nextLevel,
        },
        logs: [
          {
            id: `log_ben_${benefitId}_${Date.now()}`,
            month: prev.month,
            message: `Company Benefit: ${spec.name} ditingkatkan ke Level ${nextLevel}/${spec.maxLevel} (biaya ${formatCompactIDR(cost)}).`,
            tone: 'positive',
          },
          ...prev.logs,
        ],
      };
    });
    showToast(`${spec.name} naik ke Level ${nextLevel}!`, 'positive');
  };

  const handleUpgradeEquipment = (department: DepartmentId) => {
    if (!company) return;
    const spec = DIVISION_EQUIPMENT_SPECS.find((e) => e.department === department);
    if (!spec) return;
    const currLevel = company.divisionEquipment?.[department] ?? 0;
    if (currLevel >= spec.maxLevel) return;

    const nextLevel = currLevel + 1;
    const cost = getDivisionEquipmentUpgradeCost(spec, nextLevel);
    if (company.cash < cost) {
      showToast(`Kas membutuhkan ${formatCompactIDR(cost)} untuk upgrade peralatan divisi.`, 'danger');
      soundFX.playAlert();
      return;
    }

    soundFX.playBonus();
    setCompany((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        cash: prev.cash - cost,
        divisionEquipment: {
          ...(prev.divisionEquipment ?? {}),
          [department]: nextLevel,
        },
        logs: [
          {
            id: `log_eq_${department}_${Date.now()}`,
            month: prev.month,
            message: `Peralatan Divisi ${DEPARTMENT_META[department].shortName}: ${spec.tierNames[nextLevel]} (Lv.${nextLevel}) aktif (biaya ${formatCompactIDR(cost)}).`,
            tone: 'positive',
          },
          ...prev.logs,
        ],
      };
    });
    showToast(`Peralatan Divisi ${DEPARTMENT_META[department].shortName} naik ke Lv.${nextLevel}!`, 'positive');
  };

  const handleUpgradeAsset = (assetId: string) => {
    if (!company) return;
    const spec = COMPANY_ASSETS_CATALOG.find((a) => a.id === assetId);
    if (!spec) return;
    const currLevel = company.companyAssets?.[assetId] ?? 0;
    if (currLevel >= spec.maxLevel) return;

    const nextLevel = currLevel + 1;
    const cost = getCompanyAssetUpgradeCost(spec, nextLevel);
    if (company.cash < cost) {
      showToast(`Kas membutuhkan ${formatCompactIDR(cost)} untuk ${spec.name}.`, 'danger');
      soundFX.playAlert();
      return;
    }

    soundFX.playBonus();
    setCompany((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        cash: prev.cash - cost,
        companyAssets: {
          ...(prev.companyAssets ?? {}),
          [assetId]: nextLevel,
        },
        logs: [
          {
            id: `log_asset_${assetId}_${Date.now()}`,
            month: prev.month,
            message: `Aset Perusahaan: ${spec.name} ditingkatkan ke Level ${nextLevel}/${spec.maxLevel} (biaya ${formatCompactIDR(cost)}).`,
            tone: 'positive',
          },
          ...prev.logs,
        ],
      };
    });
    showToast(`${spec.name} kini Level ${nextLevel}!`, 'positive');
  };

  const handleStartCooperation = (partnerId: string) => {
    if (!company) return;
    const spec = COOPERATION_CATALOG.find((c) => c.id === partnerId);
    if (!spec) return;
    const active = company.activeCooperations ?? [];
    if (active.some((a) => a.partnerId === partnerId)) return;
    if (active.length >= MAX_ACTIVE_COOPERATIONS) {
      showToast(`Maksimal ${MAX_ACTIVE_COOPERATIONS} kerja sama berjalan bersamaan.`, 'warning');
      return;
    }
    if (company.companyLevel < spec.minCompanyLevel) {
      showToast(`Membutuhkan perusahaan Level ${spec.minCompanyLevel}.`, 'warning');
      return;
    }
    if (company.cash < spec.cost) {
      showToast(`Kas membutuhkan ${formatCompactIDR(spec.cost)} untuk kemitraan ini.`, 'danger');
      soundFX.playAlert();
      return;
    }

    const newCoop: ActiveCooperation = {
      partnerId: spec.id,
      partnerName: spec.partnerName,
      sector: spec.sector,
      startedMonth: company.month,
      totalMonths: spec.durationMonths,
      remainingMonths: spec.durationMonths,
    };

    soundFX.playHire();
    setCompany((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        cash: prev.cash - spec.cost,
        activeCooperations: [...(prev.activeCooperations ?? []), newCoop],
        logs: [
          {
            id: `log_coop_${spec.id}_${Date.now()}`,
            month: prev.month,
            message: `Kerja Sama Dimulai: ${spec.partnerName} (${spec.durationMonths} bulan, biaya ${formatCompactIDR(spec.cost)}).`,
            tone: 'positive',
          },
          ...prev.logs,
        ],
      };
    });
    showToast(`Kemitraan dengan ${spec.partnerName} aktif selama ${spec.durationMonths} bulan!`, 'positive');
  };

  const handleFoundBusinessPlant = (plantId: string, customName?: string) => {
    if (!company) return;
    const spec = getPlantSpecById(plantId);
    if (!spec) return;
    const existing = (company.foundedPlants ?? []).some((p) => p.plantId === plantId);
    if (existing) {
      showToast(`${spec.defaultName} sudah berdiri.`, 'warning');
      return;
    }
    if (company.companyLevel < spec.minLevel) {
      showToast(
        `Membutuhkan perusahaan Level ${spec.minLevel} untuk membuka ${spec.defaultName}.`,
        'warning'
      );
      soundFX.playAlert();
      return;
    }
    if (company.cash < spec.buildCost) {
      showToast(
        `Kas membutuhkan ${formatCompactIDR(spec.buildCost)} untuk mendirikan ${spec.defaultName}.`,
        'danger'
      );
      soundFX.playAlert();
      return;
    }

    const finalName = customName?.trim() ? customName.trim() : spec.defaultName;
    soundFX.playHire();
    setCompany((prev) => {
      if (!prev) return prev;
      if ((prev.foundedPlants ?? []).some((p) => p.plantId === plantId)) return prev;
      return {
        ...prev,
        cash: prev.cash - spec.buildCost,
        foundedPlants: [
          ...(prev.foundedPlants ?? []),
          {
            plantId,
            customName: finalName,
            foundedMonth: prev.month,
            buildCost: spec.buildCost,
            expansionLevel: 1,
          },
        ],
        logs: [
          {
            id: `log_plant_${plantId}_${Date.now()}`,
            month: prev.month,
            message: `Unit Bisnis Baru Berdiri: ${finalName} (${spec.sector}, +${spec.bonusEmployeeCap} kuota SDM, biaya ${formatCompactIDR(spec.buildCost)}).`,
            tone: 'positive',
          },
          ...prev.logs,
        ],
      };
    });
    showToast(`${finalName} resmi berdiri! Rekrut Plant Head di bawah CEO.`, 'positive');
  };

  const handleExpandBusinessPlant = (plantId: string) => {
    if (!company) return;
    const spec = getPlantSpecById(plantId);
    const existing = (company.foundedPlants ?? []).find((p) => p.plantId === plantId);
    if (!spec || !existing) return;

    const currentLevel = getPlantExpansionLevel(existing);
    if (currentLevel >= MAX_PLANT_EXPANSION_LEVEL) {
      showToast(`${existing.customName || spec.defaultName} sudah mencapai ekspansi maksimal.`, 'warning');
      return;
    }

    const nextLevel = currentLevel + 1;
    const cost = getPlantNextExpansionCost(spec, currentLevel);
    if (company.cash < cost) {
      showToast(
        `Kas membutuhkan ${formatCompactIDR(cost)} untuk ekspansi ke Tahap ${nextLevel}.`,
        'danger'
      );
      soundFX.playAlert();
      return;
    }

    const oldCap = getPlantBonusCapForRecord(spec, existing);
    const newCap = getPlantBonusCapForRecord(spec, { expansionLevel: nextLevel });
    const extraCap = newCap - oldCap;
    const plantDisplayName = existing.customName || spec.defaultName;

    soundFX.playBonus();
    setCompany((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        cash: prev.cash - cost,
        foundedPlants: (prev.foundedPlants ?? []).map((fp) =>
          fp.plantId === plantId ? { ...fp, expansionLevel: nextLevel } : fp
        ),
        logs: [
          {
            id: `log_plant_expand_${plantId}_${nextLevel}_${Date.now()}`,
            month: prev.month,
            message: `Ekspansi ${plantDisplayName} ke Tahap ${nextLevel}/${MAX_PLANT_EXPANSION_LEVEL} (+${extraCap} kuota SDM & +15% output lini, biaya ${formatCompactIDR(cost)}).`,
            tone: 'positive',
          },
          ...prev.logs,
        ],
      };
    });
    showToast(
      `${plantDisplayName} naik ke Tahap ${nextLevel}/${MAX_PLANT_EXPANSION_LEVEL} (+${extraCap} slot SDM)!`,
      'positive'
    );
  };

  const handleRenameBusinessPlant = (plantId: string, customName: string) => {
    if (!company) return;
    const spec = getPlantSpecById(plantId);
    if (!spec) return;
    const trimmed = customName.trim();
    const resolved = trimmed || spec.defaultName;
    setCompany((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        foundedPlants: (prev.foundedPlants ?? []).map((fp) =>
          fp.plantId === plantId ? { ...fp, customName: resolved } : fp
        ),
      };
    });
    showToast(`Nama unit bisnis diperbarui menjadi "${resolved}".`, 'positive');
  };

  const handleRunCompetition = (competitionId: string, participantSlotIds: string[]) => {
    if (!company) return;
    if (company.lastCompetitionMonth === company.month) {
      showToast('Kompetisi hanya dapat diikuti 1 kali per bulan.', 'warning');
      return;
    }
    const comp = COMPETITION_CATALOG.find((c) => c.id === competitionId);
    if (!comp) return;

    const uniqueIds = Array.from(new Set(participantSlotIds)).filter((id) =>
      Boolean(company.employees[id])
    );
    if (uniqueIds.length !== 3) {
      showToast('Pilih tepat 3 karyawan perwakilan.', 'warning');
      return;
    }
    if (company.companyLevel < comp.minCompanyLevel) {
      showToast(`Membutuhkan perusahaan Level ${comp.minCompanyLevel}.`, 'warning');
      return;
    }
    if (company.cash < comp.entryFee) {
      showToast(`Kas membutuhkan ${formatCompactIDR(comp.entryFee)} untuk biaya pendaftaran.`, 'danger');
      soundFX.playAlert();
      return;
    }

    const { teamScore, targetScore, winChancePct } = evaluateCompetitionEntry(
      competitionId,
      uniqueIds,
      company
    );
    const won = Math.random() * 100 < winChancePct;
    const participantNames = uniqueIds.map((id) => company.employees[id].name);

    const rewardSummary = won
      ? `Menang! Kas +${formatCompactIDR(comp.cashPrize)}, 3 wakil +${comp.rewards.levelPoints} poin level, kenaikan skill, dan meraih ${comp.rewards.perk.name}.`
      : `Kalah tipis. Ketiga wakil tetap memperoleh pengalaman (+35 poin level & +2 ambisi).`;

    const resultRecord: CompetitionResultRecord = {
      id: `comp_${comp.id}_${Date.now()}`,
      competitionId: comp.id,
      title: comp.title,
      month: company.month,
      won,
      participantSlotIds: uniqueIds,
      participantNames,
      teamScore,
      targetScore,
      winChancePct,
      prizeCash: won ? comp.cashPrize : 0,
      rewardSummary,
    };

    if (won) {
      soundFX.playMonthClose(true);
    } else {
      soundFX.playAlert();
    }

    setLastCompetitionResult(resultRecord);
    setCompany((prev) => {
      if (!prev) return prev;
      const nextEmployees = { ...prev.employees };
      const selectedSet = new Set(uniqueIds);

      for (const [k, emp] of Object.entries(nextEmployees)) {
        if (!selectedSet.has(k)) continue;
        const empBand = getCareerLevelBand(emp.employmentClass);
        const empLvl = getEmployeeCareerLevel(emp);
        const canGainPts = empLvl < empBand.max;

        if (won) {
          const nextSkills = { ...emp.skills };
          for (const sk of Object.keys(comp.rewards.skillGains) as SkillKey[]) {
            const g = comp.rewards.skillGains[sk] ?? 0;
            nextSkills[sk] = Math.min(MAX_CORE_SKILL, nextSkills[sk] + g);
          }
          const roleDeptKey = getSlotDeptRequirement(emp.slotId).requiredDeptSkill;
          const bonusDeptKey = comp.recommendedDeptSkills[0] ?? roleDeptKey;
          const nextDeptSkills = {
            ...emp.deptSkills,
            [roleDeptKey]: Math.min(
              100,
              (emp.deptSkills?.[roleDeptKey] ?? 50) + comp.rewards.deptSkillBoost
            ),
            [bonusDeptKey]: Math.min(
              100,
              (emp.deptSkills?.[bonusDeptKey] ?? 50) +
                (bonusDeptKey === roleDeptKey ? comp.rewards.deptSkillBoost : Math.ceil(comp.rewards.deptSkillBoost / 2))
            ),
          };
          const nextPerks = [...(emp.specialPerks ?? [])];
          let bonusPtsIfDup = 0;
          if (!nextPerks.some((p) => p.id === comp.rewards.perk.id)) {
            nextPerks.push({
              ...comp.rewards.perk,
              sourceLabel: `Juara ${comp.title}`,
              acquiredMonth: prev.month,
            });
          } else {
            bonusPtsIfDup = 40;
          }

          nextEmployees[k] = {
            ...emp,
            skills: nextSkills,
            deptSkills: nextDeptSkills,
            skill: computeOverallSkill(nextSkills),
            morale: Math.min(100, emp.morale + comp.rewards.moraleGain),
            ambition: Math.min(100, getEmployeeAmbition(emp) + comp.rewards.ambitionGain),
            levelPoints:
              getEmployeeLevelPoints(emp) + (canGainPts ? comp.rewards.levelPoints + bonusPtsIfDup : 0),
            specialPerks: nextPerks,
          };
        } else {
          nextEmployees[k] = {
            ...emp,
            ambition: Math.min(100, getEmployeeAmbition(emp) + 2),
            levelPoints: getEmployeeLevelPoints(emp) + (canGainPts ? 35 : 0),
          };
        }
      }

      return {
        ...prev,
        cash: prev.cash - comp.entryFee + (won ? comp.cashPrize : 0),
        employees: nextEmployees,
        lastCompetitionMonth: prev.month,
        competitionHistory: [resultRecord, ...(prev.competitionHistory ?? [])].slice(0, 30),
        logs: [
          {
            id: `log_comp_${Date.now()}`,
            month: prev.month,
            message: `${won ? 'Juara Kompetisi' : 'Partisipasi Kompetisi'}: ${comp.title} oleh ${participantNames.join(', ')}. ${rewardSummary}`,
            tone: won ? 'positive' : 'warning',
          },
          ...prev.logs,
        ],
      };
    });

    showToast(
      won
        ? `Juara ${comp.title}! 3 wakil meraih ${comp.rewards.perk.name} & +${comp.rewards.levelPoints} poin!`
        : `${comp.title}: Tim belum juara, 3 wakil tetap dapat +35 poin pengalaman.`,
      won ? 'positive' : 'warning'
    );
  };

  const handleBuyCeoPersonalAsset = (assetId: string) => {
    if (!company) return;
    const spec = CEO_PERSONAL_ASSETS_100.find((a) => a.id === assetId);
    if (!spec) return;
    const owned = company.ceoOwnedAssets ?? [];
    if (owned.includes(assetId)) return;

    const personalCash = company.ceoPersonalCash ?? 25_000_000;
    if (personalCash < spec.price) {
      showToast(
        `Dana pribadi CEO butuh ${formatCompactIDR(spec.price)} (gaji CEO masuk tiap tutup buku).`,
        'warning'
      );
      soundFX.playAlert();
      return;
    }

    soundFX.playBonus();
    setCompany((prev) => {
      if (!prev) return prev;
      const currPersonal = prev.ceoPersonalCash ?? 25_000_000;
      if (currPersonal < spec.price) return prev;
      const currOwned = prev.ceoOwnedAssets ?? [];
      if (currOwned.includes(assetId)) return prev;
      return {
        ...prev,
        ceoPersonalCash: currPersonal - spec.price,
        ceoOwnedAssets: [...currOwned, assetId],
      };
    });
    showToast(`Selamat! ${spec.name} resmi menjadi koleksi pribadi CEO ${company.ceoName}.`, 'positive');
  };

  const handleCloseMonth = () => {
    if (!company || !projection) return;

    const cashAfterMonth = company.cash + projection.netProfit;
    const nextDeficitStreak = cashAfterMonth < 0 ? company.consecutiveDeficitMonths + 1 : 0;

    // Update employee morale, happiness, ambition, workQuality, tenure, monthly level points, active training/education programs, and check resignations
    const nextEmployees: Record<string, Employee> = {};
    const resignMessages: string[] = [];
    const graduationMessages: string[] = [];
    const graduationItems: GraduationEventItem[] = [];
    let totalMonthlyPointsAdded = 0;
    let pointEligibleEmployeesCount = 0;
    let readyToLevelUpCount = 0;

    // Compute monthly skill/deptSkill growth from Company Benefits + Active Cooperations
    const corpEffects = getCorporateUpgradeEffects(company);
    const activeCoops = company.activeCooperations ?? [];
    const nextActiveCoops: ActiveCooperation[] = [];
    const completedCoopIds = new Set(company.completedCooperationIds ?? []);
    const coopCompletionMessages: string[] = [];

    for (const active of activeCoops) {
      const spec = COOPERATION_CATALOG.find((c) => c.id === active.partnerId);
      if (active.remainingMonths <= 1) {
        completedCoopIds.add(active.partnerId);
        if (spec) {
          coopCompletionMessages.push(
            `Kerja Sama Selesai: ${spec.partnerName} lulus! Divisi sasaran meraih +${spec.completionDeptSkillBonus.amount} ${
              DEPT_SKILL_BY_KEY[spec.completionDeptSkillBonus.key]?.shortLabel ??
              spec.completionDeptSkillBonus.key
            }.`
          );
        }
      } else {
        nextActiveCoops.push({
          ...active,
          remainingMonths: active.remainingMonths - 1,
        });
      }
    }

    // Apply fractional monthly benefit skill gains reliably using month cadence
    const benefitSkillTicks: Partial<Record<SkillKey, number>> = {};
    for (const sk of Object.keys(corpEffects.monthlySkillGrowth) as SkillKey[]) {
      const rawAmt = corpEffects.monthlySkillGrowth[sk] ?? 0;
      if (rawAmt <= 0) continue;
      const whole = Math.floor(rawAmt);
      const frac = rawAmt - whole;
      const cadence = frac > 0 ? Math.max(1, Math.round(1 / frac)) : 0;
      const extra = cadence > 0 && company.month % cadence === 0 ? 1 : 0;
      if (whole + extra > 0) {
        benefitSkillTicks[sk] = whole + extra;
      }
    }
    const benefitDeptWhole = Math.floor(corpEffects.monthlyDeptSkillGrowth);
    const benefitDeptFrac = corpEffects.monthlyDeptSkillGrowth - benefitDeptWhole;
    const benefitDeptCadence =
      benefitDeptFrac > 0 ? Math.max(1, Math.round(1 / benefitDeptFrac)) : 0;
    const benefitDeptExtra =
      benefitDeptCadence > 0 && company.month % benefitDeptCadence === 0 ? 1 : 0;
    const benefitDeptTick = benefitDeptWhole + benefitDeptExtra;

    // Tick CEO Active Training Program
    let nextCeoEducation = company.ceoEducation;
    let nextCeoSkills = { ...company.ceoSkills };
    let nextCeoDeptSkills: EmployeeDeptSkills = { ...company.ceoDeptSkills };
    let nextCeoPerks = [...(company.ceoSpecialPerks ?? [])];
    let nextCeoTraining: ActiveTrainingAssignment | null = company.ceoActiveTraining ?? null;

    // Apply completed cooperation executive bonus to CEO too
    for (const active of activeCoops) {
      const spec = COOPERATION_CATALOG.find((c) => c.id === active.partnerId);
      if (!spec) continue;
      if (spec.targetDepartments.includes('executive')) {
        nextCeoSkills[spec.monthlySkillGain.key] = Math.min(
          MAX_CORE_SKILL,
          nextCeoSkills[spec.monthlySkillGain.key] + spec.monthlySkillGain.amount
        );
        nextCeoDeptSkills[spec.monthlyDeptSkillGain.key] = Math.min(
          100,
          (nextCeoDeptSkills[spec.monthlyDeptSkillGain.key] ?? 50) + spec.monthlyDeptSkillGain.amount
        );
      }
      if (active.remainingMonths <= 1) {
        nextCeoDeptSkills[spec.completionDeptSkillBonus.key] = Math.min(
          100,
          (nextCeoDeptSkills[spec.completionDeptSkillBonus.key] ?? 50) +
            spec.completionDeptSkillBonus.amount
        );
      }
    }

    if (nextCeoTraining) {
      const program = getTrainingProgramById(nextCeoTraining.programId);
      if (nextCeoTraining.remainingMonths <= 1) {
        if (program) {
          const prevCeoSkills = { ...nextCeoSkills };
          const ceoSkillBeforeAvg = computeOverallSkill(prevCeoSkills);
          const ceoSkillDiffs: GraduationEventItem['skillGains'] = [];
          const ceoDeptSkillDiffs: NonNullable<GraduationEventItem['deptSkillGains']> = [];

          for (const key of Object.keys(program.skillGains) as SkillKey[]) {
            const gain = program.skillGains[key] ?? 0;
            if (gain <= 0) continue;
            const beforeVal = prevCeoSkills[key];
            const afterVal = Math.min(MAX_CORE_SKILL, beforeVal + gain);
            nextCeoSkills[key] = afterVal;
            const meta = SKILL_META.find((s) => s.key === key);
            ceoSkillDiffs.push({
              key,
              label: meta?.shortLabel ?? key,
              before: beforeVal,
              after: afterVal,
              gain: afterVal - beforeVal,
            });
          }

          if (program.deptSkillGains) {
            for (const dKey of Object.keys(program.deptSkillGains) as DeptSkillKey[]) {
              const gain = program.deptSkillGains[dKey] ?? 0;
              if (gain <= 0) continue;
              const beforeVal = nextCeoDeptSkills[dKey] ?? 48;
              const afterVal = Math.min(100, beforeVal + gain);
              nextCeoDeptSkills[dKey] = afterVal;
              ceoDeptSkillDiffs.push({
                key: dKey,
                label: DEPT_SKILL_BY_KEY[dKey]?.shortLabel ?? dKey,
                before: beforeVal,
                after: afterVal,
                gain: afterVal - beforeVal,
              });
            }
          }

          let eduChanged: GraduationEventItem['educationChanged'];
          if (
            program.targetEducation &&
            EDUCATION_RANK[program.targetEducation] > EDUCATION_RANK[nextCeoEducation]
          ) {
            eduChanged = { from: nextCeoEducation, to: program.targetEducation };
            nextCeoEducation = program.targetEducation;
          }

          let perkNote = '';
          let grantedPerk: GraduationEventItem['rewardPerk'];
          if (program.rewardPerk && !nextCeoPerks.some((p) => p.id === program.rewardPerk!.id)) {
            nextCeoPerks.push({
              ...program.rewardPerk,
              sourceLabel: `Lulus ${program.title}`,
              acquiredMonth: company.month,
            });
            perkNote = ` + meraih ${program.rewardPerk.name}`;
            grantedPerk = {
              name: program.rewardPerk.name,
              kind: program.rewardPerk.kind,
              description: program.rewardPerk.description,
              effectsLabel: formatPerkEffectsLabel(program.rewardPerk),
            };
          }

          graduationMessages.push(
            `CEO ${company.ceoName} lulus ${program.title}${perkNote}!`
          );
          graduationItems.push({
            id: `grad_ceo_${company.month}_${program.id}`,
            slotId: 'ceo',
            isCeo: true,
            personName: company.ceoName,
            roleTitle: company.companyLevel >= 12 ? 'CEO & Ketua BOD' : 'Chief Executive Officer',
            department: 'executive',
            avatarId: company.ceoAvatarId,
            avatarUrl: company.ceoAvatar,
            initials: 'CEO',
            programCategory: program.category,
            programTitle: program.title,
            educationChanged: eduChanged,
            skillGains: ceoSkillDiffs,
            deptSkillGains: ceoDeptSkillDiffs.length > 0 ? ceoDeptSkillDiffs : undefined,
            overallSkillBefore: ceoSkillBeforeAvg,
            overallSkillAfter: computeOverallSkill(nextCeoSkills),
            careerLevel: 20,
            isAtClassMax: true,
            pointsBefore: 0,
            pointsAfter: 0,
            requiredPoints: 0,
            programPointsGain: 0,
            monthlyPointsGain: 0,
            readyToLevelUp: false,
            vitalGains: { morale: 0, happiness: 0, ambition: 0, quality: 0 },
            rewardPerk: grantedPerk,
          });
        }
        nextCeoTraining = null;
      } else {
        nextCeoTraining = {
          ...nextCeoTraining,
          remainingMonths: nextCeoTraining.remainingMonths - 1,
        };
      }
    }

    for (const [slotId, emp] of Object.entries(company.employees)) {
      const vitals = computeNextMonthVitals(emp, company);
      // Resign risk if morale drops below 20
      if (vitals.morale < 20 && Math.random() < 0.45) {
        resignMessages.push(`${emp.name} (${emp.roleTitle}) mengundurkan diri karena moral rendah.`);
        continue;
      }

      let nextSkills: EmployeeSkills = { ...emp.skills };
      let nextDeptSkills: EmployeeDeptSkills = { ...emp.deptSkills };
      let nextEducation = emp.education;
      let nextMorale = vitals.morale;
      let nextHappy = vitals.happiness;
      let nextAmbition = vitals.ambition;
      let nextQuality = vitals.workQuality;
      const nextPerks = [...(emp.specialPerks ?? [])];
      let nextTraining: ActiveTrainingAssignment | null = emp.activeTraining ?? null;
      let trainingBonusLevelPts = 0;
      let graduatedProgram: ReturnType<typeof getTrainingProgramById> | undefined;
      let graduatedSkillDiffs: GraduationEventItem['skillGains'] = [];
      let graduatedDeptSkillDiffs: NonNullable<GraduationEventItem['deptSkillGains']> = [];
      let graduatedEduChange: GraduationEventItem['educationChanged'];
      let graduatedPerk: GraduationEventItem['rewardPerk'];
      const skillBeforeAvg = computeOverallSkill(emp.skills);

      if (nextTraining) {
        const program = getTrainingProgramById(nextTraining.programId);
        if (nextTraining.remainingMonths <= 1) {
          if (program) {
            graduatedProgram = program;
            for (const key of Object.keys(program.skillGains) as SkillKey[]) {
              const gain = program.skillGains[key] ?? 0;
              if (gain <= 0) continue;
              const beforeVal = nextSkills[key];
              const afterVal = Math.min(MAX_CORE_SKILL, beforeVal + gain);
              nextSkills[key] = afterVal;
              const meta = SKILL_META.find((s) => s.key === key);
              graduatedSkillDiffs.push({
                key,
                label: meta?.shortLabel ?? key,
                before: beforeVal,
                after: afterVal,
                gain: afterVal - beforeVal,
              });
            }
            if (program.deptSkillGains) {
              for (const dKey of Object.keys(program.deptSkillGains) as DeptSkillKey[]) {
                const gain = program.deptSkillGains[dKey] ?? 0;
                if (gain <= 0) continue;
                const beforeVal = nextDeptSkills[dKey] ?? 40;
                const afterVal = Math.min(100, beforeVal + gain);
                nextDeptSkills[dKey] = afterVal;
                graduatedDeptSkillDiffs.push({
                  key: dKey,
                  label: DEPT_SKILL_BY_KEY[dKey]?.shortLabel ?? dKey,
                  before: beforeVal,
                  after: afterVal,
                  gain: afterVal - beforeVal,
                });
              }
            }
            if (
              program.targetEducation &&
              EDUCATION_RANK[program.targetEducation] > EDUCATION_RANK[nextEducation]
            ) {
              graduatedEduChange = { from: nextEducation, to: program.targetEducation };
              nextEducation = program.targetEducation;
            }
            nextMorale = Math.min(100, nextMorale + program.moraleGain);
            nextHappy = Math.min(100, nextHappy + program.happinessGain);
            nextAmbition = Math.min(100, nextAmbition + program.ambitionGain);
            nextQuality = Math.min(100, nextQuality + program.qualityGain);
            trainingBonusLevelPts += program.levelPointsGain;

            let perkNote = '';
            if (program.rewardPerk) {
              if (!nextPerks.some((p) => p.id === program.rewardPerk!.id)) {
                nextPerks.push({
                  ...program.rewardPerk,
                  sourceLabel: `Lulus ${program.title}`,
                  acquiredMonth: company.month,
                });
                perkNote = ` + ${program.rewardPerk.name}`;
                graduatedPerk = {
                  name: program.rewardPerk.name,
                  kind: program.rewardPerk.kind,
                  description: program.rewardPerk.description,
                  effectsLabel: formatPerkEffectsLabel(program.rewardPerk),
                };
              } else {
                trainingBonusLevelPts += 25;
              }
            }
            graduationMessages.push(
              `${emp.name} lulus ${program.title} (+${trainingBonusLevelPts} poin level${perkNote})!`
            );
          }
          nextTraining = null;
        } else {
          nextTraining = {
            ...nextTraining,
            remainingMonths: nextTraining.remainingMonths - 1,
          };
        }
      }

      const band = getCareerLevelBand(emp.employmentClass);
      const currLevel = getEmployeeCareerLevel(emp);
      const isAtClassMax = currLevel >= band.max;
      const pointsBefore = getEmployeeLevelPoints(emp);
      const requiredPoints = getRequiredLevelPoints(currLevel);
      const monthlyGain = isAtClassMax ? 0 : getMonthlyLevelPointsGain(emp, company);
      const nextPoints = isAtClassMax
        ? pointsBefore
        : pointsBefore + monthlyGain + trainingBonusLevelPts;
      if (!isAtClassMax) {
        totalMonthlyPointsAdded += monthlyGain + trainingBonusLevelPts;
        pointEligibleEmployeesCount += 1;
        if (nextPoints >= requiredPoints) {
          readyToLevelUpCount += 1;
        }
      }

      if (graduatedProgram) {
        graduationItems.push({
          id: `grad_${emp.slotId}_${company.month}_${graduatedProgram.id}`,
          slotId: emp.slotId,
          isCeo: false,
          personName: emp.name,
          employeeNumber: emp.employeeNumber,
          roleTitle: emp.roleTitle,
          department: emp.department,
          avatarId: emp.avatarId,
          avatarUrl: emp.avatarUrl,
          initials: emp.initials,
          programCategory: graduatedProgram.category,
          programTitle: graduatedProgram.title,
          educationChanged: graduatedEduChange,
          skillGains: graduatedSkillDiffs,
          deptSkillGains: graduatedDeptSkillDiffs.length > 0 ? graduatedDeptSkillDiffs : undefined,
          overallSkillBefore: skillBeforeAvg,
          overallSkillAfter: computeOverallSkill(nextSkills),
          careerLevel: currLevel,
          isAtClassMax,
          pointsBefore,
          pointsAfter: nextPoints,
          requiredPoints,
          programPointsGain: trainingBonusLevelPts,
          monthlyPointsGain: monthlyGain,
          readyToLevelUp: !isAtClassMax && nextPoints >= requiredPoints,
          vitalGains: {
            morale: graduatedProgram.moraleGain,
            happiness: graduatedProgram.happinessGain,
            ambition: graduatedProgram.ambitionGain,
            quality: graduatedProgram.qualityGain,
          },
          rewardPerk: graduatedPerk,
        });
      }

      // Apply monthly growth from Company Benefits & Active Cooperations
      for (const sk of Object.keys(benefitSkillTicks) as SkillKey[]) {
        const g = benefitSkillTicks[sk] ?? 0;
        if (g > 0) nextSkills[sk] = Math.min(MAX_CORE_SKILL, nextSkills[sk] + g);
      }
      if (benefitDeptTick > 0) {
        const empRoleDeptKey = getSlotDeptRequirement(emp.slotId).requiredDeptSkill;
        nextDeptSkills[empRoleDeptKey] = Math.min(
          100,
          (nextDeptSkills[empRoleDeptKey] ?? 45) + benefitDeptTick
        );
      }
      for (const active of activeCoops) {
        const spec = COOPERATION_CATALOG.find((c) => c.id === active.partnerId);
        if (!spec || !spec.targetDepartments.includes(emp.department)) continue;
        nextSkills[spec.monthlySkillGain.key] = Math.min(
          MAX_CORE_SKILL,
          nextSkills[spec.monthlySkillGain.key] + spec.monthlySkillGain.amount
        );
        nextDeptSkills[spec.monthlyDeptSkillGain.key] = Math.min(
          100,
          (nextDeptSkills[spec.monthlyDeptSkillGain.key] ?? 45) + spec.monthlyDeptSkillGain.amount
        );
        if (active.remainingMonths <= 1) {
          nextDeptSkills[spec.completionDeptSkillBonus.key] = Math.min(
            100,
            (nextDeptSkills[spec.completionDeptSkillBonus.key] ?? 45) +
              spec.completionDeptSkillBonus.amount
          );
        }
      }

      nextEmployees[slotId] = {
        ...emp,
        education: nextEducation,
        skills: nextSkills,
        deptSkills: nextDeptSkills,
        skill: computeOverallSkill(nextSkills),
        morale: nextMorale,
        happiness: nextHappy,
        ambition: nextAmbition,
        workQuality: nextQuality,
        levelPoints: nextPoints,
        specialPerks: nextPerks,
        activeTraining: nextTraining,
        tenureMonths: emp.tenureMonths + 1,
        roleMonths: (emp.roleMonths ?? emp.tenureMonths) + 1,
        unitMembers: Array.isArray(emp.unitMembers)
          ? emp.unitMembers.map((m) => ({
              ...m,
              tenureMonths: m.tenureMonths + 1,
            }))
          : undefined,
      };
    }

    // Refresh candidates every 2 months automatically
    const nextCandidates = { ...company.candidatesBySlot };
    if (company.month % 2 === 0) {
      const blockedNames = collectUsedCompanyNames({
        ceoName: company.ceoName,
        employees: nextEmployees,
      });
      for (const slot of ORG_SLOTS) {
        if (nextEmployees[slot.slotId]) {
          for (const cand of nextCandidates[slot.slotId] ?? []) {
            blockedNames.add(normalizePersonName(cand.name));
          }
        }
      }
      for (const slot of ORG_SLOTS) {
        if (!nextEmployees[slot.slotId]) {
          nextCandidates[slot.slotId] = generateCandidatesForSlot(slot, 3, blockedNames);
        }
      }
    }

    const nextBoost =
      company.activeRevenueBoost && company.activeRevenueBoost.remainingMonths > 1
        ? {
            multiplier: company.activeRevenueBoost.multiplier,
            remainingMonths: company.activeRevenueBoost.remainingMonths - 1,
          }
        : null;

    // Trigger 3-choice monthly decision quest at the start of every new month
    let triggeredEvent: CorporateEvent | null = null;
    if (nextDeficitStreak < 2) {
      triggeredEvent = pickMonthlyQuest(
        company.companyLevel,
        company.completedStudyCaseIds ?? [],
        CORPORATE_EVENTS,
        Object.keys(company.solvedStudyCases ?? {})
      );
    }

    const record = {
      month: company.month,
      label: formatGameMonth(company.month),
      revenue: projection.grossRevenue,
      payroll: projection.basePayroll,
      bonusPaid: projection.bonusPayroll,
      overhead:
        projection.officeOverhead + projection.corporateUpgradeCost + projection.acquiredCost,
      ceoDraw: projection.ceoDraw,
      netProfit: projection.netProfit,
      cashEnding: cashAfterMonth,
      headcount: getTotalHeadcount(nextEmployees),
      avgMorale: projection.avgMorale,
      valuation: projection.valuation,
    };

    const avgGainLog =
      pointEligibleEmployeesCount > 0
        ? Math.round(totalMonthlyPointsAdded / pointEligibleEmployeesCount)
        : 0;
    const newLogs = [...company.logs];
    newLogs.unshift({
      id: `log_close_${company.month}_${Date.now()}`,
      month: company.month,
      message: `Tutup buku ${record.label}: Omzet ${formatCompactIDR(record.revenue)}, Laba Bersih ${
        record.netProfit >= 0 ? `+${formatCompactIDR(record.netProfit)}` : formatCompactIDR(record.netProfit)
      }${avgGainLog > 0 ? `. Poin level tim +${avgGainLog} rata-rata` : ''}${
        readyToLevelUpCount > 0 ? ` (${readyToLevelUpCount} siap naik level!)` : ''
      }.`,
      tone: record.netProfit >= 0 ? 'positive' : 'warning',
    });

    for (const coopMsg of coopCompletionMessages) {
      newLogs.unshift({
        id: `log_coop_done_${Date.now()}_${Math.random()}`,
        month: company.month,
        message: coopMsg,
        tone: 'positive',
      });
    }

    for (const gradMsg of graduationMessages) {
      newLogs.unshift({
        id: `log_grad_${Date.now()}_${Math.random()}`,
        month: company.month,
        message: `Kelulusan Program: ${gradMsg}`,
        tone: 'positive',
      });
    }

    for (const msg of resignMessages) {
      newLogs.unshift({
        id: `log_resign_${Date.now()}_${Math.random()}`,
        month: company.month,
        message: msg,
        tone: 'danger',
      });
    }

    // Check milestones
    const nextMilestones = [...company.milestonesReached];
    const allHeadsHired =
      Boolean(nextEmployees['head_tech']) &&
      Boolean(nextEmployees['head_marketing']) &&
      Boolean(nextEmployees['head_finance']) &&
      Boolean(nextEmployees['head_hr']);

    if (allHeadsHired && !nextMilestones.includes('all_heads')) {
      nextMilestones.push('all_heads');
      newLogs.unshift({
        id: `log_ms_heads_${Date.now()}`,
        month: company.month,
        message: 'Pencapaian: Seluruh 4 kursi Department Head telah terisi lengkap!',
        tone: 'positive',
      });
    }
    if (projection.valuation >= 3_000_000_000 && !nextMilestones.includes('val_3b')) {
      nextMilestones.push('val_3b');
      newLogs.unshift({
        id: `log_ms_3b_${Date.now()}`,
        month: company.month,
        message: 'Pencapaian: Valuasi perusahaan menembus Rp 3 Miliar!',
        tone: 'positive',
      });
    }

    // Generate realistic monthly workplace issues, praise, conflicts & resignation requests
    const voiceBatch = generateMonthlyEmployeeVoices(
      company,
      company.month + 1,
      nextEmployees
    );
    const reseqAfterVoice =
      voiceBatch.autoResignedMessages.length > 0
        ? resequenceEmployeeNumbers(voiceBatch.updatedEmployees)
        : {
            employees: voiceBatch.updatedEmployees,
            nextEmployeeNumber: getTotalHeadcount(voiceBatch.updatedEmployees) + 1,
          };
    const finalEmployees = reseqAfterVoice.employees;

    for (const autoMsg of voiceBatch.autoResignedMessages) {
      resignMessages.push(autoMsg);
      newLogs.unshift({
        id: `log_auto_resign_${Date.now()}_${Math.random()}`,
        month: company.month + 1,
        message: autoMsg,
        tone: 'danger',
      });
    }
    if (voiceBatch.summaryNote) {
      newLogs.unshift({
        id: `log_voice_${Date.now()}`,
        month: company.month + 1,
        message: voiceBatch.summaryNote,
        tone: voiceBatch.messages.some((m) => m.status === 'pending' && m.kind === 'resignation')
          ? 'danger'
          : 'warning',
      });
    }

    soundFX.playMonthClose(projection.netProfit >= 0);

    setCompany({
      ...company,
      month: company.month + 1,
      cash: cashAfterMonth,
      ceoPersonalCash: (company.ceoPersonalCash ?? 25_000_000) + company.ceoSalary,
      ceoEducation: nextCeoEducation,
      ceoSkills: nextCeoSkills,
      ceoDeptSkills: nextCeoDeptSkills,
      ceoSpecialPerks: nextCeoPerks,
      ceoActiveTraining: nextCeoTraining,
      consecutiveDeficitMonths: nextDeficitStreak,
      nextEmployeeNumber: reseqAfterVoice.nextEmployeeNumber,
      employees: finalEmployees,
      candidatesBySlot: nextCandidates,
      activeCooperations: nextActiveCoops,
      completedCooperationIds: Array.from(completedCoopIds),
      history: [...company.history, record],
      logs: (
        (company.month + 1) > 1 && company.month % 12 === 0
          ? newLogs.filter((l) => l.month >= company.month + 1)
          : newLogs
      ).slice(0, 60),
      activeEvent: triggeredEvent,
      activeRevenueBoost: nextBoost,
      milestonesReached: nextMilestones,
      promotionsUsedThisMonth: 0,
      activitiesDoneThisMonth: [],
      employeeVoiceMessages: voiceBatch.messages,
    });

    if (nextDeficitStreak >= 2) {
      soundFX.playAlert();
      setPhase('GAME_OVER');
      localStorage.removeItem(STORAGE_KEY);
      setSavedSnapshot(null);
      return;
    }

    if (graduationItems.length > 0) {
      setGraduationPopupItems(graduationItems);
      soundFX.playBonus();
    }

    if (resignMessages.length > 0) {
      showToast(resignMessages[0], 'danger');
    } else if (cashAfterMonth < 0) {
      showToast('Peringatan: Kas perusahaan defisit! Segera efisiensi atau tingkatkan omzet.', 'danger');
    } else if (graduationMessages.length > 0) {
      showToast(graduationMessages[0], 'positive');
    } else {
      showToast(
        `Bulan ${record.label} ditutup. Laba ${
          record.netProfit >= 0 ? `+${formatCompactIDR(record.netProfit)}` : formatCompactIDR(record.netProfit)
        }${
          readyToLevelUpCount > 0
            ? ` · ${readyToLevelUpCount} karyawan poin penuh & siap naik level!`
            : avgGainLog > 0
            ? ` · Tim +${avgGainLog} poin level.`
            : '.'
        }`,
        record.netProfit >= 0 ? 'positive' : 'warning'
      );
    }
  };

  const handleResolveEvent = (choice: EventChoice) => {
    if (!company || !company.activeEvent) return;

    const currentEvent = company.activeEvent;
    const resolvedKind = currentEvent.kind ?? 'monthly_quest';
    const isFromStudyCases200 = isStudyCaseId(currentEvent.id);
    const isCorrectAnswer = isCorrectStudyCaseChoice(choice);
    const causesQualityDrop =
      !isCorrectAnswer ||
      (choice.qualityDeltaAll ?? 0) < 0 ||
      (choice.qualityDeltaDept?.delta ?? 0) < 0 ||
      ((choice.cashDelta ?? 0) < -5_000_000 && choice.impactKind === 'loss') ||
      (choice.momentumDeltaPct ?? 0) < 0;

    const prevEmpsList = Object.values(company.employees);
    const activeHeadcount = prevEmpsList.length;

    const avgMetric = (
      list: Employee[],
      getter: (emp: Employee) => number
    ): number => {
      if (list.length === 0) return 0;
      const sum = list.reduce((acc, item) => acc + getter(item), 0);
      return Math.round(sum / list.length);
    };

    const nextCash = company.cash + (choice.cashDelta ?? 0);
    const nextEmps: Record<string, Employee> = {};

    for (const [k, emp] of Object.entries(company.employees)) {
      let nextSalary = emp.baseSalary;
      if (choice.salaryRaisePercentAll) {
        nextSalary =
          Math.round((emp.baseSalary * (1 + choice.salaryRaisePercentAll / 100)) / 500_000) *
          500_000;
      }
      let moraleDelta = choice.moraleDeltaAll ?? 0;
      if (choice.moraleDeltaDept && emp.department === choice.moraleDeltaDept.department) {
        moraleDelta += choice.moraleDeltaDept.delta;
      }

      let happyDelta = choice.happinessDeltaAll ?? 0;
      if (choice.happinessDeltaDept && emp.department === choice.happinessDeltaDept.department) {
        happyDelta += choice.happinessDeltaDept.delta;
      }

      let ambitionDelta = choice.ambitionDeltaAll ?? 0;
      if (choice.ambitionDeltaDept && emp.department === choice.ambitionDeltaDept.department) {
        ambitionDelta += choice.ambitionDeltaDept.delta;
      }

      let qualityDelta = choice.qualityDeltaAll ?? 0;
      if (choice.qualityDeltaDept && emp.department === choice.qualityDeltaDept.department) {
        qualityDelta += choice.qualityDeltaDept.delta;
      }

      nextEmps[k] = {
        ...emp,
        baseSalary: nextSalary,
        morale: Math.max(5, Math.min(100, emp.morale + moraleDelta)),
        happiness: Math.max(5, Math.min(100, getEmployeeHappiness(emp) + happyDelta)),
        ambition: Math.max(10, Math.min(100, getEmployeeAmbition(emp) + ambitionDelta)),
        workQuality: Math.max(15, Math.min(100, getEmployeeWorkQuality(emp) + qualityDelta)),
      };
    }

    const nextEmpsList = Object.values(nextEmps);

    const nextBoost = choice.revenueBoostMonths
      ? {
          multiplier: choice.revenueBoostMonths.multiplier,
          remainingMonths: choice.revenueBoostMonths.months,
        }
      : company.activeRevenueBoost;

    const prevMomentum = company.businessMomentumMod ?? 1;
    const nextMomentum = choice.momentumDeltaPct
      ? Math.max(
          0.82,
          Math.min(1.22, Number((prevMomentum + choice.momentumDeltaPct / 100).toFixed(3)))
        )
      : prevMomentum;

    const nextFocus = choice.strategicFocusChange ?? company.strategicFocus;
    const prevCompleted = company.completedStudyCaseIds ?? [];
    const nextCompleted = prevCompleted.includes(currentEvent.id)
      ? prevCompleted
      : [...prevCompleted, currentEvent.id];

    const prevSolved = company.solvedStudyCases ?? {};
    const newlyUnlockedInArchive = Boolean(
      isFromStudyCases200 && isCorrectAnswer && !prevSolved[currentEvent.id]
    );
    let nextSolved: Record<string, SolvedStudyCaseRecord> = prevSolved;
    if (isFromStudyCases200 && isCorrectAnswer) {
      nextSolved = {
        ...prevSolved,
        [currentEvent.id]: {
          caseId: currentEvent.id,
          choiceId: choice.id,
          choiceLabel: choice.label,
          solvedMonth: company.month,
          kind: resolvedKind,
        },
      };
    }

    const momentumNote = choice.momentumDeltaPct
      ? ` Laju bisnis ${choice.momentumDeltaPct > 0 ? `+${choice.momentumDeltaPct}%` : `${choice.momentumDeltaPct}%`}.`
      : '';
    const cashNote =
      choice.cashDelta && choice.cashDelta !== 0
        ? ` Kas ${choice.cashDelta > 0 ? `+${formatCompactIDR(choice.cashDelta)}` : `-${formatCompactIDR(Math.abs(choice.cashDelta))}`}.`
        : '';
    const unlockNote = newlyUnlockedInArchive ? ' Study case terbuka di Arsip Legenda.' : '';

    // Susun rincian metrik dampak untuk respon pasca-keputusan
    const metrics: EventOutcomeMetricItem[] = [];

    if (choice.moraleDeltaAll && choice.moraleDeltaAll !== 0) {
      const before = avgMetric(prevEmpsList, (e) => e.morale);
      const after = avgMetric(nextEmpsList, (e) => e.morale);
      metrics.push({
        id: 'morale_all',
        label: 'Moral Kerja Tim',
        category: 'vital',
        direction: choice.moraleDeltaAll > 0 ? 'up' : 'down',
        deltaText: `${choice.moraleDeltaAll > 0 ? `+${choice.moraleDeltaAll}` : choice.moraleDeltaAll} poin`,
        beforeAfterText: activeHeadcount > 0 ? `Rata-rata ${before} → ${after}` : undefined,
        scopeLabel: 'Seluruh Karyawan',
      });
    }

    if (choice.moraleDeltaDept && choice.moraleDeltaDept.delta !== 0) {
      const dept = choice.moraleDeltaDept.department;
      const deptName = DEPARTMENT_META[dept].shortName;
      const prevDept = prevEmpsList.filter((e) => e.department === dept);
      const nextDept = nextEmpsList.filter((e) => e.department === dept);
      metrics.push({
        id: `morale_dept_${dept}`,
        label: `Moral Divisi ${deptName}`,
        category: 'vital',
        direction: choice.moraleDeltaDept.delta > 0 ? 'up' : 'down',
        deltaText: `${choice.moraleDeltaDept.delta > 0 ? `+${choice.moraleDeltaDept.delta}` : choice.moraleDeltaDept.delta} poin`,
        beforeAfterText:
          prevDept.length > 0
            ? `Rata-rata ${avgMetric(prevDept, (e) => e.morale)} → ${avgMetric(nextDept, (e) => e.morale)}`
            : 'Berlaku saat divisi terisi',
        scopeLabel: `Divisi ${deptName}`,
      });
    }

    if (choice.happinessDeltaAll && choice.happinessDeltaAll !== 0) {
      const before = avgMetric(prevEmpsList, getEmployeeHappiness);
      const after = avgMetric(nextEmpsList, getEmployeeHappiness);
      metrics.push({
        id: 'happiness_all',
        label: 'Rasa Happy Tim',
        category: 'vital',
        direction: choice.happinessDeltaAll > 0 ? 'up' : 'down',
        deltaText: `${choice.happinessDeltaAll > 0 ? `+${choice.happinessDeltaAll}` : choice.happinessDeltaAll} poin`,
        beforeAfterText: activeHeadcount > 0 ? `Rata-rata ${before} → ${after}` : undefined,
        scopeLabel: 'Seluruh Karyawan',
      });
    }

    if (choice.happinessDeltaDept && choice.happinessDeltaDept.delta !== 0) {
      const dept = choice.happinessDeltaDept.department;
      const deptName = DEPARTMENT_META[dept].shortName;
      const prevDept = prevEmpsList.filter((e) => e.department === dept);
      const nextDept = nextEmpsList.filter((e) => e.department === dept);
      metrics.push({
        id: `happiness_dept_${dept}`,
        label: `Rasa Happy Divisi ${deptName}`,
        category: 'vital',
        direction: choice.happinessDeltaDept.delta > 0 ? 'up' : 'down',
        deltaText: `${choice.happinessDeltaDept.delta > 0 ? `+${choice.happinessDeltaDept.delta}` : choice.happinessDeltaDept.delta} poin`,
        beforeAfterText:
          prevDept.length > 0
            ? `Rata-rata ${avgMetric(prevDept, getEmployeeHappiness)} → ${avgMetric(nextDept, getEmployeeHappiness)}`
            : 'Berlaku saat divisi terisi',
        scopeLabel: `Divisi ${deptName}`,
      });
    }

    if (choice.ambitionDeltaAll && choice.ambitionDeltaAll !== 0) {
      const before = avgMetric(prevEmpsList, getEmployeeAmbition);
      const after = avgMetric(nextEmpsList, getEmployeeAmbition);
      metrics.push({
        id: 'ambition_all',
        label: 'Ambisi Kerja Tim',
        category: 'vital',
        direction: choice.ambitionDeltaAll > 0 ? 'up' : 'down',
        deltaText: `${choice.ambitionDeltaAll > 0 ? `+${choice.ambitionDeltaAll}` : choice.ambitionDeltaAll} poin`,
        beforeAfterText: activeHeadcount > 0 ? `Rata-rata ${before} → ${after}` : undefined,
        scopeLabel: 'Seluruh Karyawan',
      });
    }

    if (choice.ambitionDeltaDept && choice.ambitionDeltaDept.delta !== 0) {
      const dept = choice.ambitionDeltaDept.department;
      const deptName = DEPARTMENT_META[dept].shortName;
      const prevDept = prevEmpsList.filter((e) => e.department === dept);
      const nextDept = nextEmpsList.filter((e) => e.department === dept);
      metrics.push({
        id: `ambition_dept_${dept}`,
        label: `Ambisi Divisi ${deptName}`,
        category: 'vital',
        direction: choice.ambitionDeltaDept.delta > 0 ? 'up' : 'down',
        deltaText: `${choice.ambitionDeltaDept.delta > 0 ? `+${choice.ambitionDeltaDept.delta}` : choice.ambitionDeltaDept.delta} poin`,
        beforeAfterText:
          prevDept.length > 0
            ? `Rata-rata ${avgMetric(prevDept, getEmployeeAmbition)} → ${avgMetric(nextDept, getEmployeeAmbition)}`
            : 'Berlaku saat divisi terisi',
        scopeLabel: `Divisi ${deptName}`,
      });
    }

    if (choice.qualityDeltaAll && choice.qualityDeltaAll !== 0) {
      const before = avgMetric(prevEmpsList, getEmployeeWorkQuality);
      const after = avgMetric(nextEmpsList, getEmployeeWorkQuality);
      metrics.push({
        id: 'quality_all',
        label: 'Kualitas Kerja Tim',
        category: 'vital',
        direction: choice.qualityDeltaAll > 0 ? 'up' : 'down',
        deltaText: `${choice.qualityDeltaAll > 0 ? `+${choice.qualityDeltaAll}` : choice.qualityDeltaAll} poin`,
        beforeAfterText: activeHeadcount > 0 ? `Rata-rata ${before} → ${after}` : undefined,
        scopeLabel: 'Seluruh Karyawan',
      });
    }

    if (choice.qualityDeltaDept && choice.qualityDeltaDept.delta !== 0) {
      const dept = choice.qualityDeltaDept.department;
      const deptName = DEPARTMENT_META[dept].shortName;
      const prevDept = prevEmpsList.filter((e) => e.department === dept);
      const nextDept = nextEmpsList.filter((e) => e.department === dept);
      metrics.push({
        id: `quality_dept_${dept}`,
        label: `Kualitas Divisi ${deptName}`,
        category: 'vital',
        direction: choice.qualityDeltaDept.delta > 0 ? 'up' : 'down',
        deltaText: `${choice.qualityDeltaDept.delta > 0 ? `+${choice.qualityDeltaDept.delta}` : choice.qualityDeltaDept.delta} poin`,
        beforeAfterText:
          prevDept.length > 0
            ? `Rata-rata ${avgMetric(prevDept, getEmployeeWorkQuality)} → ${avgMetric(nextDept, getEmployeeWorkQuality)}`
            : 'Berlaku saat divisi terisi',
        scopeLabel: `Divisi ${deptName}`,
      });
    }

    if (choice.momentumDeltaPct && choice.momentumDeltaPct !== 0) {
      const prevPct = Math.round(prevMomentum * 100);
      const nextPct = Math.round(nextMomentum * 100);
      metrics.push({
        id: 'momentum',
        label: 'Laju Bisnis (Momentum)',
        category: 'finance',
        direction: choice.momentumDeltaPct > 0 ? 'up' : 'down',
        deltaText: `${choice.momentumDeltaPct > 0 ? `+${choice.momentumDeltaPct}%` : `${choice.momentumDeltaPct}%`}`,
        beforeAfterText: `${prevPct}% → ${nextPct}%`,
        scopeLabel: 'Performa Jangka Panjang',
      });
    }

    if (choice.cashDelta && choice.cashDelta !== 0) {
      metrics.push({
        id: 'cash',
        label: 'Kas Perusahaan',
        category: 'finance',
        direction: choice.cashDelta > 0 ? 'up' : 'down',
        deltaText:
          choice.cashDelta > 0
            ? `+${formatCompactIDR(choice.cashDelta)}`
            : `-${formatCompactIDR(Math.abs(choice.cashDelta))}`,
        beforeAfterText: `${formatCompactIDR(company.cash)} → ${formatCompactIDR(nextCash)}`,
        scopeLabel: choice.cashDelta < 0 ? 'Biaya / Investasi' : 'Pemasukan Langsung',
      });
    }

    if (choice.revenueBoostMonths) {
      const boostPct = Math.round((choice.revenueBoostMonths.multiplier - 1) * 100);
      metrics.push({
        id: 'revenue_boost',
        label: 'Bonus Omzet Aktif',
        category: 'finance',
        direction: 'up',
        deltaText: `+${boostPct}% omzet`,
        beforeAfterText: `Aktif ${choice.revenueBoostMonths.months} bulan`,
        scopeLabel: 'Pendapatan Bulanan',
      });
    }

    if (choice.salaryRaisePercentAll && choice.salaryRaisePercentAll > 0) {
      metrics.push({
        id: 'salary_raise',
        label: 'Penyesuaian Gaji Tim',
        category: 'finance',
        direction: 'up',
        deltaText: `+${choice.salaryRaisePercentAll}% gaji pokok`,
        beforeAfterText: `${activeHeadcount} karyawan terdampak`,
        scopeLabel: 'Beban Payroll',
      });
    }

    if (choice.strategicFocusChange) {
      const focusLabels: Record<StrategicFocus, string> = {
        growth: 'Ekspansi Cepat',
        efficiency: 'Efisiensi Margin',
        culture: 'Budaya & Retensi',
      };
      metrics.push({
        id: 'strategic_focus',
        label: 'Arah Strategis Perusahaan',
        category: 'strategy',
        direction: 'neutral',
        deltaText: focusLabels[choice.strategicFocusChange],
        beforeAfterText:
          company.strategicFocus === choice.strategicFocusChange
            ? `Tetap di ${focusLabels[nextFocus]}`
            : `${focusLabels[company.strategicFocus]} → ${focusLabels[nextFocus]}`,
        scopeLabel: 'Orientasi Eksekutif',
      });
    }

    const upNames = metrics.filter((m) => m.direction === 'up').map((m) => m.label);
    const downNames = metrics.filter((m) => m.direction === 'down').map((m) => m.label);
    const hasNonCashDrop = metrics.some((m) => m.direction === 'down' && m.id !== 'cash');

    let overallTone: EventOutcomeReport['overallTone'] = 'positive';
    let headline = 'Respon Keputusan: Dampak Positif Tercatat';
    if (causesQualityDrop || hasNonCashDrop || choice.impactKind === 'loss') {
      overallTone = 'negative';
      headline =
        upNames.length > 0
          ? 'Respon Keputusan: Kenaikan & Penurunan Item Terjadi'
          : 'Respon Keputusan: Penurunan Indikator Terjadi';
    } else if (downNames.length > 0 || choice.impactKind === 'balanced') {
      overallTone = 'balanced';
      headline = 'Respon Keputusan: Investasi & Penyesuaian Tercatat';
    }

    const narrativeParts: string[] = [];
    if (upNames.length > 0) {
      narrativeParts.push(`Peningkatan terjadi pada ${upNames.join(', ')}.`);
    }
    if (downNames.length > 0) {
      narrativeParts.push(`Penurunan tercatat pada ${downNames.join(', ')}.`);
    }
    if (narrativeParts.length === 0) {
      narrativeParts.push('Operasional perusahaan berjalan stabil tanpa fluktuasi indikator vital.');
    }

    const outcomeReport: EventOutcomeReport = {
      eventId: currentEvent.id,
      eventTitle: currentEvent.title,
      kind: resolvedKind,
      caseNumber: currentEvent.caseNumber,
      targetLevel: currentEvent.targetLevel,
      categoryLabel: currentEvent.categoryLabel,
      department: currentEvent.department,
      month: company.month,
      choiceLabel: choice.label,
      choiceSummary: choice.summary,
      impactKind: choice.impactKind ?? 'balanced',
      overallTone,
      headline,
      narrative: narrativeParts.join(' '),
      isFromStudyCases200,
      isCorrectAnswer,
      newlyUnlockedInArchive,
      metrics,
    };

    setCompany({
      ...company,
      cash: nextCash,
      strategicFocus: nextFocus,
      businessMomentumMod: nextMomentum,
      completedStudyCaseIds: nextCompleted,
      solvedStudyCases: nextSolved,
      employees: nextEmps,
      activeEvent: null,
      activeRevenueBoost: nextBoost,
      logs: [
        {
          id: `log_evt_${Date.now()}`,
          month: company.month,
          message: `${
            resolvedKind === 'level_study_case' ? 'Study Case Naik Level' : 'Quest Bulanan'
          } (${currentEvent.title}): ${choice.label}.${cashNote}${momentumNote}${unlockNote}${
            causesQualityDrop ? ' Dampak: Keputusan merugikan, belum tercatat benar.' : ''
          }`,
          tone: causesQualityDrop ? 'warning' : 'positive',
        },
        ...company.logs,
      ],
    });

    setResolvedEventOutcome(outcomeReport);

    if (causesQualityDrop) {
      soundFX.playAlert();
      showToast(
        'Keputusan berdampak negatif pada kas, laju bisnis, atau semangat tim. Kasus belum terbuka di arsip.',
        'warning'
      );
    } else if (isFromStudyCases200 && currentEvent.caseNumber) {
      soundFX.playBonus();
      showToast(
        `Study Case #${String(currentEvent.caseNumber).padStart(3, '0')} dijawab tepat & terbuka di Arsip Legenda!`,
        'positive'
      );
    } else {
      soundFX.playBonus();
      showToast(`Keputusan diambil: ${choice.label}`, 'positive');
    }
  };

  if (phase === 'TITLE_MENU' || !company || !projection) {
    return (
      <>
        <TitleMenu
          hasSavedGame={Boolean(savedSnapshot)}
          savedCompanyName={savedSnapshot?.companyName}
          savedLevel={savedSnapshot?.companyLevel}
          savedMonth={savedSnapshot?.month}
          savedCash={savedSnapshot?.cash}
          deviceMode={deviceMode}
          onChangeDeviceMode={setDeviceMode}
          onStartNew={handleStartNew}
          onContinue={handleContinue}
          cloudUserEmail={cloudUser?.email ?? null}
          cloudVerified={Boolean(cloudUser?.emailVerified)}
          cloudCompanyName={cloudMeta?.companyName ?? null}
          onOpenCloudModal={() => setShowCloudModal(true)}
        />
        <CloudAuthModal
          open={showCloudModal}
          user={cloudUser}
          cloudMeta={cloudMeta}
          hasActiveGame={Boolean(savedSnapshot)}
          lastSyncedAt={cloudLastSyncedAt}
          syncing={cloudSyncing}
          onClose={() => setShowCloudModal(false)}
          onSaveNow={handleCloudSaveNow}
          onLoadCloud={handleCloudLoad}
          onRefreshCloudMeta={handleRefreshCloudMeta}
          onUserVerified={handleUserVerified}
        />
      </>
    );
  }

  const moraleMeta = getMoraleDescriptor(projection.avgMorale);
  const levelSpec = getCompanyLevelSpec(company.companyLevel);
  const effectiveMaxEmployees = getEffectiveMaxEmployees(company);
  const nextLevelSpec =
    company.companyLevel < MAX_COMPANY_LEVEL ? getCompanyLevelSpec(company.companyLevel + 1) : null;
  const readyToLevelUp = Boolean(
    nextLevelSpec &&
      projection.headcount >= levelSpec.maxEmployees &&
      company.cash >= nextLevelSpec.upgradeCost
  );
  const peakValuation = Math.max(
    projection.valuation,
    ...company.history.map((h) => h.valuation)
  );

  const deviceSwitcher = (
    <div
      className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-lg shrink-0"
      role="group"
      aria-label="Pilih mode tampilan PC atau HP"
    >
      <button
        type="button"
        onClick={() => setDeviceMode('pc')}
        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
          deviceMode === 'pc'
            ? 'bg-slate-900 text-white'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        <Monitor className="w-3.5 h-3.5" />
        PC
      </button>
      <button
        type="button"
        onClick={() => setDeviceMode('hp')}
        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
          deviceMode === 'hp'
            ? 'bg-emerald-700 text-white'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        <Smartphone className="w-3.5 h-3.5" />
        HP
      </button>
    </div>
  );

  const empRatio = nextLevelSpec
    ? Math.min(1, projection.headcount / Math.max(1, levelSpec.maxEmployees))
    : 1;
  const cashRatio = nextLevelSpec
    ? Math.max(0, Math.min(1, Math.max(0, company.cash) / Math.max(1, nextLevelSpec.upgradeCost)))
    : 1;
  const levelProgressPct = nextLevelSpec
    ? Math.round((empRatio * 0.5 + cashRatio * 0.5) * 100)
    : 100;

  const handleNavigateTab = (tab: ActiveTab) => {
    if (tab === 'acquisition') {
      setActiveTab('expansion');
      setExpansionSubView('acquisition');
      setRecruitFocusSlotId(null);
      setPromoFocusSlotId(null);
      setDemoteFocusSlotId(null);
      return;
    }
    if (tab === 'legend') {
      setLegendInitialTab('ranks');
      setActiveTab('finance');
      setFinanceSubView('legend');
      setRecruitFocusSlotId(null);
      setPromoFocusSlotId(null);
      setDemoteFocusSlotId(null);
      return;
    }
    setActiveTab(tab);
    if (tab !== 'finance') {
      setLegendInitialTab('ranks');
    }
    if (tab !== 'talent') {
      setRecruitFocusSlotId(null);
      setPromoFocusSlotId(null);
      setDemoteFocusSlotId(null);
    }
  };

  const handleExecuteAgendaAction = (target: AgendaActionTarget) => {
    setRecruitFocusSlotId(null);
    setPromoFocusSlotId(null);
    setDemoteFocusSlotId(null);

    if (target.type === 'level_modal') {
      setShowLevelModal(true);
      return;
    }
    if (target.type === 'milestones') {
      setLegendInitialTab('milestones');
      setFinanceSubView('legend');
      setActiveTab('finance');
      return;
    }
    if (target.type === 'inspect_employee') {
      setSelectedSlotId(target.slotId ?? null);
      setActiveTab('orgchart');
      return;
    }
    if (target.type === 'activities') {
      setActivitiesSubTab(target.activitiesSubTab ?? 'team');
      setActiveTab('activities');
      return;
    }
    if (target.type === 'voice') {
      setShowVoiceModal(true);
      return;
    }
    if (target.type === 'talent') {
      if (target.talentSubView === 'recruit' && target.slotId) {
        setRecruitFocusSlotId(target.slotId);
        setPromoFocusSlotId(target.slotId);
      } else if (target.talentSubView === 'demotion' && target.slotId) {
        setDemoteFocusSlotId(target.slotId);
      }
      setTalentSubView(target.talentSubView ?? 'ranking');
      setActiveTab('talent');
    }
  };

  const handleVoiceAction = (msg: EmployeeVoiceMessage, action: VoiceActionType) => {
    if (!company) return;
    const emp = company.employees[msg.slotId];
    const markResolved = (
      list: EmployeeVoiceMessage[] | undefined,
      resolutionLabel: string
    ): EmployeeVoiceMessage[] =>
      (list ?? []).map((item) =>
        item.id === msg.id ? { ...item, status: 'resolved', resolutionLabel } : item
      );

    if (action === 'send_training') {
      setShowVoiceModal(false);
      setTrainingAssigneeId(msg.slotId);
      setActivitiesSubTab('program');
      setActiveTab('activities');
      return;
    }
    if (action === 'open_hr_dept_training') {
      setShowVoiceModal(false);
      setActivitiesSubTab('program');
      setActiveTab('activities');
      return;
    }
    if (action === 'approve_hr_dept_training') {
      const program = msg.proposedProgramId
        ? getTrainingProgramById(msg.proposedProgramId)
        : undefined;
      const targetDept = msg.proposedDepartment;
      if (!program || !targetDept) return;
      const eligibleTargets = getDeptTrainingProposalTargets(company, targetDept);
      if (eligibleTargets.length === 0) {
        setCompany((prev) =>
          prev
            ? {
                ...prev,
                employeeVoiceMessages: markResolved(
                  prev.employeeVoiceMessages,
                  'Semua karyawan Section Head ke bawah di departemen ini sudah mengikuti training'
                ),
              }
            : prev
        );
        showToast('Semua karyawan eligible di departemen ini sedang menjalani training.', 'warning');
        return;
      }
      const totalCost = program.cost * eligibleTargets.length;
      if (company.cash < totalCost) {
        showToast(
          `Kas membutuhkan ${formatCompactIDR(totalCost)} untuk menyetujui ${program.title} (${eligibleTargets.length} peserta).`,
          'danger'
        );
        soundFX.playAlert();
        return;
      }
      const assignment: ActiveTrainingAssignment = {
        programId: program.id,
        programTitle: program.title,
        category: program.category,
        startedMonth: company.month,
        totalMonths: program.durationMonths,
        remainingMonths: program.durationMonths,
      };
      const deptLabel = DEPARTMENT_META[targetDept].shortName;
      const hrHeadName = msg.relatedName ?? `HR Dept. Head (${msg.employeeName})`;
      soundFX.playHire();
      setCompany((prev) => {
        if (!prev) return prev;
        const nextEmployees = { ...prev.employees };
        const liveTargets = getDeptTrainingProposalTargets(prev, targetDept);
        let actualCount = 0;
        for (const t of liveTargets) {
          const cur = nextEmployees[t.slotId];
          if (cur && !cur.activeTraining) {
            nextEmployees[t.slotId] = {
              ...cur,
              activeTraining: assignment,
              morale: Math.min(100, cur.morale + 3),
              happiness: Math.min(100, getEmployeeHappiness(cur) + 3),
            };
            actualCount += 1;
          }
        }
        if (actualCount === 0) return prev;
        const actualCost = program.cost * actualCount;
        return {
          ...prev,
          cash: prev.cash - actualCost,
          employees: nextEmployees,
          employeeVoiceMessages: markResolved(
            prev.employeeVoiceMessages,
            `Disetujui: ${actualCount} karyawan ${deptLabel} ikut ${program.title} (${formatCompactIDR(actualCost)})`
          ),
          logs: [
            {
              id: `log_hr_dept_trn_${targetDept}_${Date.now()}`,
              month: prev.month,
              message: `Usulan ${hrHeadName} disetujui CEO: ${actualCount} karyawan Section Head ke bawah di ${deptLabel} memulai ${program.title} (${program.durationMonths} bln, biaya ${formatCompactIDR(actualCost)}).`,
              tone: 'positive',
            },
            ...prev.logs,
          ],
        };
      });
      showToast(
        `${eligibleTargets.length} karyawan ${deptLabel} memulai ${program.title}!`,
        'positive'
      );
      return;
    }
    if (action === 'send_training_related') {
      if (!msg.relatedSlotId) return;
      setShowVoiceModal(false);
      setTrainingAssigneeId(msg.relatedSlotId);
      setActivitiesSubTab('program');
      setActiveTab('activities');
      return;
    }
    if (action === 'review_employee') {
      setShowVoiceModal(false);
      setSelectedSlotId(msg.slotId);
      setSelectedMemberIdx(0);
      setActiveTab('orgchart');
      return;
    }
    if (action === 'review_related') {
      if (!msg.relatedSlotId) return;
      setShowVoiceModal(false);
      setSelectedSlotId(msg.relatedSlotId);
      setSelectedMemberIdx(0);
      setActiveTab('orgchart');
      return;
    }
    if (action === 'open_promotion') {
      setShowVoiceModal(false);
      setRecruitFocusSlotId(null);
      setPromoFocusSlotId(null);
      setDemoteFocusSlotId(null);
      setTalentSubView('structural');
      setActiveTab('talent');
      return;
    }
    if (action === 'open_level_review') {
      setShowVoiceModal(false);
      setRecruitFocusSlotId(null);
      setPromoFocusSlotId(null);
      setDemoteFocusSlotId(null);
      setTalentSubView('level');
      setActiveTab('talent');
      return;
    }
    if (action === 'open_demotion_roi') {
      setShowVoiceModal(false);
      setRecruitFocusSlotId(null);
      setPromoFocusSlotId(null);
      setDemoteFocusSlotId(msg.slotId);
      setTalentSubView('demotion');
      setActiveTab('talent');
      return;
    }
    if (action === 'open_recruit_vacant') {
      const vacantSlots = getDirectVacantChildSlots(msg.slotId, company);
      setShowVoiceModal(false);
      setPromoFocusSlotId(null);
      setDemoteFocusSlotId(null);
      setRecruitFocusSlotId(vacantSlots[0]?.slotId ?? null);
      setTalentSubView('recruit');
      setActiveTab('talent');
      return;
    }
    if (action === 'ignore' && msg.issueTag === 'hr_dept_training_proposal') {
      setCompany((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          employeeVoiceMessages: markResolved(
            prev.employeeVoiceMessages,
            'Pengajuan training tahunan ditunda'
          ),
        };
      });
      showToast(`Usulan training tahunan dari ${msg.employeeName} ditunda.`);
      return;
    }
    if (!emp) return;

    const bonusCost = Math.max(
      500_000,
      Math.round((emp.baseSalary * 0.5) / 100_000) * 100_000
    );
    const desiredSalary = msg.desiredSalary ?? Math.round(emp.baseSalary * 1.18);
    const retentionBonusCost = msg.retentionBonusCost ?? Math.round(emp.baseSalary * 1.2);

    if (action === 'give_bonus' && company.cash < bonusCost) {
      showToast(`Kas butuh ${formatCompactIDR(bonusCost)} untuk bonus apresiasi.`, 'danger');
      soundFX.playAlert();
      return;
    }
    if (action === 'counter_bonus' && company.cash < retentionBonusCost) {
      showToast(`Kas butuh ${formatCompactIDR(retentionBonusCost)} untuk bonus retensi.`, 'danger');
      soundFX.playAlert();
      return;
    }

    if (action === 'thank_praise') {
      soundFX.playBonus();
      setCompany((prev) => {
        if (!prev || !prev.employees[msg.slotId]) return prev;
        const target = prev.employees[msg.slotId];
        return {
          ...prev,
          employees: {
            ...prev.employees,
            [msg.slotId]: {
              ...target,
              morale: Math.min(100, target.morale + 2),
              happiness: Math.min(100, getEmployeeHappiness(target) + 3),
            },
          },
          employeeVoiceMessages: markResolved(
            prev.employeeVoiceMessages,
            'Diapresiasi balik oleh CEO (+2 Moral, +3 Happy)'
          ),
        };
      });
      showToast(`Apresiasi terkirim ke ${emp.name}.`, 'positive');
      return;
    }

    if (action === 'give_bonus') {
      soundFX.playBonus();
      setCompany((prev) => {
        if (!prev || !prev.employees[msg.slotId]) return prev;
        const target = prev.employees[msg.slotId];
        return {
          ...prev,
          cash: prev.cash - bonusCost,
          employees: {
            ...prev.employees,
            [msg.slotId]: {
              ...target,
              morale: Math.min(100, target.morale + 11),
              happiness: Math.min(100, getEmployeeHappiness(target) + 10),
              workQuality: Math.min(100, getEmployeeWorkQuality(target) + 4),
              ...(msg.issueTag === 'no_promotion'
                ? { lastPromoComplaintResolvedMonth: prev.month }
                : {}),
            },
          },
          employeeVoiceMessages: markResolved(
            prev.employeeVoiceMessages,
            `Bonus apresiasi ${formatCompactIDR(bonusCost)} diberikan`
          ),
          logs: [
            {
              id: `log_voice_bonus_${Date.now()}`,
              month: prev.month,
              message: `CEO memberi bonus apresiasi ${formatCompactIDR(bonusCost)} kepada ${emp.name} untuk meredam keluhan.`,
              tone: 'positive',
            },
            ...prev.logs,
          ],
        };
      });
      showToast(`Bonus ${formatCompactIDR(bonusCost)} diberikan ke ${emp.name}.`, 'positive');
      return;
    }

    if (action === 'ignore') {
      soundFX.playAlert();
      setCompany((prev) => {
        if (!prev || !prev.employees[msg.slotId]) return prev;
        const target = prev.employees[msg.slotId];
        return {
          ...prev,
          employees: {
            ...prev.employees,
            [msg.slotId]: {
              ...target,
              morale: Math.max(5, target.morale - 3),
              happiness: Math.max(5, getEmployeeHappiness(target) - 3),
              workQuality: Math.max(15, getEmployeeWorkQuality(target) - 2),
            },
          },
          employeeVoiceMessages: markResolved(
            prev.employeeVoiceMessages,
            'Diabaikan (-3 Moral/Happy, -2 Kualitas)'
          ),
        };
      });
      showToast(`Keluhan ${emp.name} diabaikan. Moral & kualitas sedikit turun.`, 'warning');
      return;
    }

    if (action === 'counter_salary') {
      soundFX.playBonus();
      setCompany((prev) => {
        if (!prev || !prev.employees[msg.slotId]) return prev;
        const target = prev.employees[msg.slotId];
        const nextSalary = Math.max(target.baseSalary, desiredSalary);
        return {
          ...prev,
          employees: {
            ...prev.employees,
            [msg.slotId]: {
              ...target,
              baseSalary: nextSalary,
              marketSalary: Math.max(target.marketSalary, Math.round(nextSalary * 0.95)),
              morale: Math.min(100, target.morale + 14),
              happiness: Math.min(100, getEmployeeHappiness(target) + 12),
              ambition: Math.min(100, getEmployeeAmbition(target) + 6),
              workQuality: Math.min(100, getEmployeeWorkQuality(target) + 4),
              ...(msg.issueTag === 'no_promotion' || msg.kind === 'resignation'
                ? { lastPromoComplaintResolvedMonth: prev.month }
                : {}),
            },
          },
          employeeVoiceMessages: markResolved(
            prev.employeeVoiceMessages,
            `Counter offer diterima: gaji naik ke ${formatCompactIDR(nextSalary)}/bln`
          ),
          logs: [
            {
              id: `log_voice_counter_${Date.now()}`,
              month: prev.month,
              message: `Resign dibatalkan: ${target.name} menerima counter offer kenaikan gaji menjadi ${formatCompactIDR(nextSalary)}/bln.`,
              tone: 'positive',
            },
            ...prev.logs,
          ],
        };
      });
      showToast(`${emp.name} bertahan setelah counter offer gaji ${formatCompactIDR(desiredSalary)}!`, 'positive');
      return;
    }

    if (action === 'counter_bonus') {
      soundFX.playBonus();
      setCompany((prev) => {
        if (!prev || !prev.employees[msg.slotId]) return prev;
        const target = prev.employees[msg.slotId];
        return {
          ...prev,
          cash: prev.cash - retentionBonusCost,
          employees: {
            ...prev.employees,
            [msg.slotId]: {
              ...target,
              morale: Math.min(100, target.morale + 12),
              happiness: Math.min(100, getEmployeeHappiness(target) + 10),
              workQuality: Math.min(100, getEmployeeWorkQuality(target) + 3),
              ...(msg.issueTag === 'no_promotion' || msg.kind === 'resignation'
                ? { lastPromoComplaintResolvedMonth: prev.month }
                : {}),
            },
          },
          employeeVoiceMessages: markResolved(
            prev.employeeVoiceMessages,
            `Bertahan dengan bonus retensi ${formatCompactIDR(retentionBonusCost)}`
          ),
          logs: [
            {
              id: `log_voice_ret_${Date.now()}`,
              month: prev.month,
              message: `Resign dibatalkan: ${target.name} menerima bonus retensi ${formatCompactIDR(retentionBonusCost)}.`,
              tone: 'positive',
            },
            ...prev.logs,
          ],
        };
      });
      showToast(`${emp.name} membatalkan resign dengan bonus retensi.`, 'positive');
      return;
    }

    if (action === 'accept_resign') {
      soundFX.playAlert();
      setCompany((prev) => {
        if (!prev || !prev.employees[msg.slotId]) return prev;
        const nextEmployees: Record<string, Employee> = { ...prev.employees };
        const target = nextEmployees[msg.slotId];
        const unitCount = getEmployeeUnitCount(target);
        if (unitCount > 1) {
          const extras = Array.isArray(target.memberEmployeeNumbers)
            ? [...target.memberEmployeeNumbers]
            : [];
          const members = Array.isArray(target.unitMembers)
            ? [...target.unitMembers]
            : [];
          const nextPrimary = members[0];
          nextEmployees[msg.slotId] = nextPrimary
            ? {
                ...target,
                employeeNumber: extras.length > 0 ? extras[0] : target.employeeNumber,
                memberEmployeeNumbers: extras.length > 1 ? extras.slice(1) : undefined,
                unitMembers: members.length > 1 ? members.slice(1) : undefined,
                name: nextPrimary.name,
                initials: nextPrimary.initials,
                avatarId: nextPrimary.avatarId,
                avatarUrl: nextPrimary.avatarUrl,
                education: nextPrimary.education,
                major: nextPrimary.major,
                skills: nextPrimary.skills,
                skill: nextPrimary.skill,
                morale: nextPrimary.morale,
                happiness: nextPrimary.happiness,
                ambition: nextPrimary.ambition,
                workQuality: nextPrimary.workQuality,
                baseSalary: nextPrimary.baseSalary,
                marketSalary: nextPrimary.marketSalary,
                bonusPercent: nextPrimary.bonusPercent,
                tenureMonths: nextPrimary.tenureMonths,
                careerLevel: nextPrimary.careerLevel ?? target.careerLevel,
                trait: nextPrimary.trait ?? target.trait,
                unitCount: unitCount - 1,
              }
            : {
                ...target,
                employeeNumber: extras.length > 0 ? extras[0] : target.employeeNumber,
                memberEmployeeNumbers: extras.length > 1 ? extras.slice(1) : undefined,
                unitCount: unitCount - 1,
              };
        } else {
          delete nextEmployees[msg.slotId];
        }
        for (const k of Object.keys(nextEmployees)) {
          nextEmployees[k] = {
            ...nextEmployees[k],
            happiness: Math.max(5, getEmployeeHappiness(nextEmployees[k]) - 2),
            workQuality: Math.max(15, getEmployeeWorkQuality(nextEmployees[k]) - 1),
          };
        }
        const reseq = resequenceEmployeeNumbers(nextEmployees);
        return {
          ...prev,
          nextEmployeeNumber: reseq.nextEmployeeNumber,
          employees: reseq.employees,
          employeeVoiceMessages: markResolved(
            prev.employeeVoiceMessages,
            'Pengajuan resign disetujui'
          ),
          logs: [
            {
              id: `log_voice_resign_ok_${Date.now()}`,
              month: prev.month,
              message: `CEO menyetujui resignasi ${target.name} (${target.roleTitle}).`,
              tone: 'warning',
            },
            ...prev.logs,
          ],
        };
      });
      showToast(`Pengajuan resign ${emp.name} disetujui.`, 'warning');
      return;
    }

    if (action === 'approve_fire_sub') {
      if (!msg.relatedSlotId || !company.employees[msg.relatedSlotId]) return;
      const targetSub = company.employees[msg.relatedSlotId];
      const severance = Math.round((targetSub.baseSalary * 0.5) / 100_000) * 100_000;
      soundFX.playAlert();
      setCompany((prev) => {
        if (!prev || !msg.relatedSlotId || !prev.employees[msg.relatedSlotId]) return prev;
        const nextEmployees: Record<string, Employee> = { ...prev.employees };
        const sub = nextEmployees[msg.relatedSlotId];
        const unitCount = getEmployeeUnitCount(sub);
        if (unitCount > 1) {
          const extras = Array.isArray(sub.memberEmployeeNumbers)
            ? [...sub.memberEmployeeNumbers]
            : [];
          const members = Array.isArray(sub.unitMembers) ? [...sub.unitMembers] : [];
          const nextPrimary = members[0];
          nextEmployees[msg.relatedSlotId] = nextPrimary
            ? {
                ...sub,
                employeeNumber: extras.length > 0 ? extras[0] : sub.employeeNumber,
                memberEmployeeNumbers: extras.length > 1 ? extras.slice(1) : undefined,
                unitMembers: members.length > 1 ? members.slice(1) : undefined,
                name: nextPrimary.name,
                initials: nextPrimary.initials,
                avatarId: nextPrimary.avatarId,
                avatarUrl: nextPrimary.avatarUrl,
                education: nextPrimary.education,
                major: nextPrimary.major,
                skills: nextPrimary.skills,
                skill: nextPrimary.skill,
                morale: nextPrimary.morale,
                happiness: nextPrimary.happiness,
                ambition: nextPrimary.ambition,
                workQuality: nextPrimary.workQuality,
                baseSalary: nextPrimary.baseSalary,
                marketSalary: nextPrimary.marketSalary,
                bonusPercent: nextPrimary.bonusPercent,
                tenureMonths: nextPrimary.tenureMonths,
                careerLevel: nextPrimary.careerLevel ?? sub.careerLevel,
                trait: nextPrimary.trait ?? sub.trait,
                unitCount: unitCount - 1,
              }
            : {
                ...sub,
                employeeNumber: extras.length > 0 ? extras[0] : sub.employeeNumber,
                memberEmployeeNumbers: extras.length > 1 ? extras.slice(1) : undefined,
                unitCount: unitCount - 1,
              };
        } else {
          delete nextEmployees[msg.relatedSlotId];
        }
        for (const k of Object.keys(nextEmployees)) {
          if (k === msg.slotId) {
            nextEmployees[k] = {
              ...nextEmployees[k],
              morale: Math.min(100, nextEmployees[k].morale + 4),
              happiness: Math.min(100, getEmployeeHappiness(nextEmployees[k]) + 3),
            };
          } else {
            nextEmployees[k] = {
              ...nextEmployees[k],
              happiness: Math.max(5, getEmployeeHappiness(nextEmployees[k]) - 2),
            };
          }
        }
        const reseq = resequenceEmployeeNumbers(nextEmployees);
        return {
          ...prev,
          cash: prev.cash - severance,
          nextEmployeeNumber: reseq.nextEmployeeNumber,
          employees: reseq.employees,
          employeeVoiceMessages: markResolved(
            prev.employeeVoiceMessages,
            `PHK ${sub.name} disetujui (pesangon ${formatCompactIDR(severance)})`
          ),
          logs: [
            {
              id: `log_voice_fire_sub_${Date.now()}`,
              month: prev.month,
              message: `CEO menyetujui usulan ${emp.name}: ${sub.name} (${sub.roleTitle}) resmi di-PHK dengan pesangon ${formatCompactIDR(severance)}.`,
              tone: 'warning',
            },
            ...prev.logs,
          ],
        };
      });
      showToast(
        `Usulan PHK disetujui: ${targetSub.name} diberhentikan (pesangon ${formatCompactIDR(severance)}).`,
        'warning'
      );
      return;
    }

    if (action === 'issue_sp') {
      if (!msg.relatedSlotId || !company.employees[msg.relatedSlotId]) return;
      const targetSub = company.employees[msg.relatedSlotId];
      soundFX.playAlert();
      setCompany((prev) => {
        if (!prev || !msg.relatedSlotId || !prev.employees[msg.relatedSlotId]) return prev;
        const nextEmployees: Record<string, Employee> = { ...prev.employees };
        const sub = nextEmployees[msg.relatedSlotId];
        nextEmployees[msg.relatedSlotId] = {
          ...sub,
          morale: Math.max(5, sub.morale - 10),
          happiness: Math.max(5, getEmployeeHappiness(sub) - 10),
          workQuality: Math.min(100, getEmployeeWorkQuality(sub) + 6),
        };
        if (nextEmployees[msg.slotId]) {
          const mgr = nextEmployees[msg.slotId];
          nextEmployees[msg.slotId] = {
            ...mgr,
            morale: Math.min(100, mgr.morale + 4),
            happiness: Math.min(100, getEmployeeHappiness(mgr) + 3),
          };
        }
        return {
          ...prev,
          employees: nextEmployees,
          employeeVoiceMessages: markResolved(
            prev.employeeVoiceMessages,
            `SP resmi diterbitkan ke ${sub.name} (-10 Moral/Happy, +6 Kualitas)`
          ),
          logs: [
            {
              id: `log_voice_sp_${Date.now()}`,
              month: prev.month,
              message: `CEO menerbitkan Surat Peringatan (SP) kepada ${sub.name} atas usulan ${emp.name}.`,
              tone: 'warning',
            },
            ...prev.logs,
          ],
        };
      });
      showToast(`SP resmi diterbitkan ke ${targetSub.name}.`, 'warning');
      return;
    }

    if (action === 'reject_escalation') {
      setCompany((prev) => {
        if (!prev || !prev.employees[msg.slotId]) return prev;
        const nextEmployees: Record<string, Employee> = { ...prev.employees };
        const mgr = nextEmployees[msg.slotId];
        nextEmployees[msg.slotId] = {
          ...mgr,
          morale: Math.max(5, mgr.morale - 4),
          happiness: Math.max(5, getEmployeeHappiness(mgr) - 3),
        };
        const subName = msg.relatedName ?? 'bawahan';
        if (msg.relatedSlotId && nextEmployees[msg.relatedSlotId]) {
          const sub = nextEmployees[msg.relatedSlotId];
          nextEmployees[msg.relatedSlotId] = {
            ...sub,
            morale: Math.min(100, sub.morale + 5),
            happiness: Math.min(100, getEmployeeHappiness(sub) + 6),
          };
        }
        const label =
          msg.issueTag === 'manager_fire_request'
            ? `Usulan PHK ${subName} ditolak (diberi kesempatan)`
            : `Usulan SP ${subName} ditolak`;
        return {
          ...prev,
          employees: nextEmployees,
          employeeVoiceMessages: markResolved(prev.employeeVoiceMessages, label),
          logs: [
            {
              id: `log_voice_reject_esc_${Date.now()}`,
              month: prev.month,
              message: `CEO menolak eskalasi dari ${emp.name} terhadap ${subName} dan memilih memberi kesempatan.`,
              tone: 'neutral',
            },
            ...prev.logs,
          ],
        };
      });
      showToast(`Usulan ${emp.name} ditolak.`);
      return;
    }

    if (action === 'cut_bonus_roi') {
      soundFX.playAlert();
      setCompany((prev) => {
        if (!prev || !prev.employees[msg.slotId]) return prev;
        const target = prev.employees[msg.slotId];
        const oldBonus = target.bonusPercent;
        const updatedEmp: Employee = {
          ...target,
          bonusPercent: 0,
          morale: Math.max(5, target.morale - 5),
          happiness: Math.max(5, getEmployeeHappiness(target) - 6),
        };
        return {
          ...prev,
          employees: {
            ...prev.employees,
            [msg.slotId]: updatedEmp,
          },
          employeeVoiceMessages: markResolved(
            prev.employeeVoiceMessages,
            `Bonus dipangkas (${oldBonus}% → 0%) untuk perbaiki ROI`
          ),
          logs: [
            {
              id: `log_roi_bonus_${Date.now()}`,
              month: prev.month,
              message: `Menindaklanjuti laporan Head HR, CEO memangkas bonus ${target.name} dari ${oldBonus}% ke 0% demi memperbaiki ROI.`,
              tone: 'warning',
            },
            ...prev.logs,
          ],
        };
      });
      showToast(`Bonus ${emp.name} dipangkas ke 0% untuk memperbaiki ROI.`, 'warning');
      return;
    }

    if (action === 'cut_salary_roi') {
      soundFX.playAlert();
      const targetSalary = Math.min(emp.baseSalary, emp.marketSalary);
      setCompany((prev) => {
        if (!prev || !prev.employees[msg.slotId]) return prev;
        const target = prev.employees[msg.slotId];
        const oldSalary = target.baseSalary;
        const nextSalary = Math.min(oldSalary, target.marketSalary);
        return {
          ...prev,
          employees: {
            ...prev.employees,
            [msg.slotId]: {
              ...target,
              baseSalary: nextSalary,
              morale: Math.max(5, target.morale - 8),
              happiness: Math.max(5, getEmployeeHappiness(target) - 9),
            },
          },
          employeeVoiceMessages: markResolved(
            prev.employeeVoiceMessages,
            `Gaji disesuaikan ke pasar (${formatCompactIDR(oldSalary)} → ${formatCompactIDR(nextSalary)})`
          ),
          logs: [
            {
              id: `log_roi_sal_${Date.now()}`,
              month: prev.month,
              message: `Menindaklanjuti laporan Head HR, gaji ${target.name} disesuaikan ke standar pasar ${formatCompactIDR(nextSalary)}/bln.`,
              tone: 'warning',
            },
            ...prev.logs,
          ],
        };
      });
      showToast(`Gaji ${emp.name} disesuaikan ke pasar (${formatCompactIDR(targetSalary)}).`, 'warning');
      return;
    }

    if (action === 'fire_low_roi') {
      const severance = Math.round((emp.baseSalary * 0.5) / 100_000) * 100_000;
      soundFX.playAlert();
      setCompany((prev) => {
        if (!prev || !prev.employees[msg.slotId]) return prev;
        const nextEmployees: Record<string, Employee> = { ...prev.employees };
        const target = nextEmployees[msg.slotId];
        const unitCount = getEmployeeUnitCount(target);
        if (unitCount > 1) {
          const extras = Array.isArray(target.memberEmployeeNumbers)
            ? [...target.memberEmployeeNumbers]
            : [];
          const members = Array.isArray(target.unitMembers)
            ? [...target.unitMembers]
            : [];
          const nextPrimary = members[0];
          nextEmployees[msg.slotId] = nextPrimary
            ? {
                ...target,
                employeeNumber: extras.length > 0 ? extras[0] : target.employeeNumber,
                memberEmployeeNumbers: extras.length > 1 ? extras.slice(1) : undefined,
                unitMembers: members.length > 1 ? members.slice(1) : undefined,
                name: nextPrimary.name,
                initials: nextPrimary.initials,
                avatarId: nextPrimary.avatarId,
                avatarUrl: nextPrimary.avatarUrl,
                education: nextPrimary.education,
                major: nextPrimary.major,
                skills: nextPrimary.skills,
                skill: nextPrimary.skill,
                morale: nextPrimary.morale,
                happiness: nextPrimary.happiness,
                ambition: nextPrimary.ambition,
                workQuality: nextPrimary.workQuality,
                baseSalary: nextPrimary.baseSalary,
                marketSalary: nextPrimary.marketSalary,
                bonusPercent: nextPrimary.bonusPercent,
                tenureMonths: nextPrimary.tenureMonths,
                careerLevel: nextPrimary.careerLevel ?? target.careerLevel,
                trait: nextPrimary.trait ?? target.trait,
                unitCount: unitCount - 1,
              }
            : {
                ...target,
                employeeNumber: extras.length > 0 ? extras[0] : target.employeeNumber,
                memberEmployeeNumbers: extras.length > 1 ? extras.slice(1) : undefined,
                unitCount: unitCount - 1,
              };
        } else {
          delete nextEmployees[msg.slotId];
        }
        for (const k of Object.keys(nextEmployees)) {
          nextEmployees[k] = {
            ...nextEmployees[k],
            happiness: Math.max(5, getEmployeeHappiness(nextEmployees[k]) - 2),
          };
        }
        const reseq = resequenceEmployeeNumbers(nextEmployees);
        return {
          ...prev,
          cash: prev.cash - severance,
          nextEmployeeNumber: reseq.nextEmployeeNumber,
          employees: reseq.employees,
          employeeVoiceMessages: markResolved(
            prev.employeeVoiceMessages,
            `PHK akibat ROI rendah (pesangon ${formatCompactIDR(severance)})`
          ),
          logs: [
            {
              id: `log_roi_fire_${Date.now()}`,
              month: prev.month,
              message: `Menindaklanjuti laporan Head HR, ${target.name} (${target.roleTitle}) resmi di-PHK akibat ROI rendah dengan pesangon ${formatCompactIDR(severance)}.`,
              tone: 'warning',
            },
            ...prev.logs,
          ],
        };
      });
      showToast(
        `${emp.name} di-PHK akibat ROI rendah (pesangon ${formatCompactIDR(severance)}).`,
        'warning'
      );
      return;
    }

    if (action === 'auto_recruit_vacant') {
      const vacantSlots = getDirectVacantChildSlots(msg.slotId, company);
      const targetSlot = vacantSlots[0];
      if (!targetSlot) {
        showToast('Belum ada slot bawahan kosong yang terbuka untuk direkrut.', 'warning');
        return;
      }
      const effectiveCap = getEffectiveMaxEmployees(company);
      const currentHeadcount = getTotalHeadcount(company.employees);
      if (currentHeadcount >= effectiveCap) {
        showToast(
          `Kapasitas SDM penuh (${currentHeadcount}/${effectiveCap}). Naikkan level perusahaan terlebih dahulu.`,
          'warning'
        );
        soundFX.playAlert();
        setShowLevelModal(true);
        return;
      }
      const existingPool = company.candidatesBySlot[targetSlot.slotId] ?? [];
      let chosen = existingPool
        .filter((c) => evaluateCandidateDeptFit(c, targetSlot.slotId).isQualified)
        .sort((a, b) => b.skill - a.skill)[0];
      if (!chosen) {
        const blockedNames = collectUsedCompanyNames({
          ceoName: company.ceoName,
          employees: company.employees,
        });
        const generated = generateCandidatesForSlot(targetSlot, 8, blockedNames);
        chosen = generated
          .filter((c) => evaluateCandidateDeptFit(c, targetSlot.slotId).isQualified)
          .sort((a, b) => b.skill - a.skill)[0];
      }
      if (!chosen) {
        showToast(`Belum ada kandidat yang memenuhi syarat untuk ${targetSlot.roleTitle}.`, 'warning');
        return;
      }
      if (company.cash < chosen.recruitmentFee) {
        showToast(
          `Kas tidak cukup untuk rekrut ${chosen.name} (${formatCompactIDR(chosen.recruitmentFee)}).`,
          'danger'
        );
        soundFX.playAlert();
        return;
      }
      const hired = handleHireCandidate(chosen);
      if (!hired) return;
      setCompany((prev) => {
        if (!prev) return prev;
        const mgr = prev.employees[msg.slotId];
        return {
          ...prev,
          employees: mgr
            ? {
                ...prev.employees,
                [msg.slotId]: {
                  ...mgr,
                  morale: Math.min(100, mgr.morale + 6),
                  happiness: Math.min(100, getEmployeeHappiness(mgr) + 6),
                },
              }
            : prev.employees,
          employeeVoiceMessages: markResolved(
            prev.employeeVoiceMessages,
            `Rekrut otomatis ${chosen!.name} ke ${targetSlot.roleTitle}`
          ),
        };
      });
      return;
    }

    if (action === 'auto_promote_vacant') {
      const vacantSlots = getDirectVacantChildSlots(msg.slotId, company);
      const targetSlot = vacantSlots[0];
      if (!targetSlot) {
        showToast('Belum ada slot bawahan kosong yang terbuka untuk diisi.', 'warning');
        return;
      }
      let bestEmp: Employee | null = null;
      let bestMode: 'regular' | 'special' = 'regular';
      let bestNeededCash = 0;
      for (const mode of ['regular', 'special'] as const) {
        const readyCandidates = Object.values(company.employees)
          .filter((e) => e.slotId !== msg.slotId)
          .map((e) => ({
            emp: e,
            preview: getStructuralPromotionPreview(e, targetSlot.slotId, company, mode),
          }))
          .filter((item) => Boolean(item.preview?.eligible));
        const affordable = readyCandidates
          .filter((item) => company.cash >= (item.preview?.internalFee ?? 0))
          .sort(
            (a, b) => (b.preview?.readinessScore ?? 0) - (a.preview?.readinessScore ?? 0)
          )[0];
        if (affordable) {
          bestEmp = affordable.emp;
          bestMode = mode;
          break;
        }
        if (readyCandidates.length > 0 && bestNeededCash === 0) {
          const cheapest = readyCandidates.sort(
            (a, b) => (a.preview?.internalFee ?? 0) - (b.preview?.internalFee ?? 0)
          )[0];
          bestNeededCash = cheapest.preview?.internalFee ?? 0;
        }
      }
      if (!bestEmp) {
        showToast(
          bestNeededCash > 0
            ? `Kas belum mencukupi (${formatCompactIDR(bestNeededCash)}) untuk promosi otomatis ke ${targetSlot.roleTitle}.`
            : `Belum ada karyawan dengan kesiapan ≥ 75% untuk naik ke ${targetSlot.roleTitle}.`,
          bestNeededCash > 0 ? 'danger' : 'warning'
        );
        soundFX.playAlert();
        return;
      }
      const promoted = handlePromoteStructural(bestEmp.slotId, targetSlot.slotId, bestMode);
      if (!promoted) return;
      setCompany((prev) => {
        if (!prev) return prev;
        const mgr = prev.employees[msg.slotId];
        return {
          ...prev,
          employees: mgr
            ? {
                ...prev.employees,
                [msg.slotId]: {
                  ...mgr,
                  morale: Math.min(100, mgr.morale + 6),
                  happiness: Math.min(100, getEmployeeHappiness(mgr) + 6),
                },
              }
            : prev.employees,
          employeeVoiceMessages: markResolved(
            prev.employeeVoiceMessages,
            `${bestEmp!.name} dinaikkan ke ${targetSlot.roleTitle}`
          ),
        };
      });
      return;
    }

    if (action === 'spin_off_subsidiary') {
      if (!canSpinOffAsSubsidiary(emp.employmentClass)) {
        showToast('Opsi anak perusahaan hanya tersedia untuk minimal Division Head.', 'warning');
        return;
      }
      const terms = computeExecutiveSpinOffTerms(emp);
      if (company.cash < terms.investmentCost) {
        showToast(
          `Kas butuh ${formatCompactIDR(terms.investmentCost)} untuk modal pendirian ${terms.companyName}.`,
          'danger'
        );
        soundFX.playAlert();
        return;
      }
      soundFX.playBonus();
      setCompany((prev) => {
        if (!prev || !prev.employees[msg.slotId]) return prev;
        const nextEmployees: Record<string, Employee> = { ...prev.employees };
        const target = nextEmployees[msg.slotId];
        delete nextEmployees[msg.slotId];
        for (const k of Object.keys(nextEmployees)) {
          nextEmployees[k] = {
            ...nextEmployees[k],
            morale: Math.min(100, nextEmployees[k].morale + 2),
            happiness: Math.min(100, getEmployeeHappiness(nextEmployees[k]) + 3),
          };
        }
        const reseq = resequenceEmployeeNumbers(nextEmployees);
        const newSubsidiary = {
          targetId: `spinoff_${target.slotId}_${Date.now()}`,
          name: terms.companyName,
          sector: terms.sector,
          ceoName: target.name,
          acquiredMonth: prev.month,
          purchasePrice: terms.investmentCost,
          monthlyRevenue: terms.monthlyRevenue,
          monthlyOperatingCost: terms.monthlyOperatingCost,
        };
        return {
          ...prev,
          cash: prev.cash - terms.investmentCost,
          nextEmployeeNumber: reseq.nextEmployeeNumber,
          employees: reseq.employees,
          acquiredCompanies: [...(prev.acquiredCompanies ?? []), newSubsidiary],
          employeeVoiceMessages: markResolved(
            prev.employeeVoiceMessages,
            `Spin-off ke ${terms.companyName} (Modal ${formatCompactIDR(terms.investmentCost)}, hasil +${formatCompactIDR(terms.monthlyNetIncome)}/bln)`
          ),
          logs: [
            {
              id: `log_spinoff_${Date.now()}`,
              month: prev.month,
              message: `CEO mendirikan anak perusahaan ${terms.companyName} (${terms.sector}) di luar OrgChart yang dipimpin ${target.name} dengan modal ${formatCompactIDR(terms.investmentCost)} (hasil bersih +${formatCompactIDR(terms.monthlyNetIncome)}/bln).`,
              tone: 'positive',
            },
            ...prev.logs,
          ],
        };
      });
      showToast(
        `${emp.name} kini memimpin ${terms.companyName} (+${formatCompactIDR(terms.monthlyNetIncome)}/bln)!`,
        'positive'
      );
    }
  };

  const openRecruitForSlot = (slotId: string) => {
    setRecruitFocusSlotId(slotId);
    setPromoFocusSlotId(slotId);
    setDemoteFocusSlotId(null);
    setTalentSubView('recruit');
    setActiveTab('talent');
  };

  const openPromoteForSlot = (slotId: string) => {
    setRecruitFocusSlotId(slotId);
    setPromoFocusSlotId(slotId);
    setDemoteFocusSlotId(null);
    setTalentSubView('structural');
    setActiveTab('talent');
  };

  const openDemoteForEmployee = (slotId: string) => {
    setSelectedSlotId(null);
    setRecruitFocusSlotId(null);
    setPromoFocusSlotId(null);
    setDemoteFocusSlotId(slotId);
    setTalentSubView('demotion');
    setActiveTab('talent');
  };

  const openTrainingForAssignee = (slotId: string) => {
    setTrainingAssigneeId(slotId);
    setActivitiesSubTab('program');
    handleNavigateTab('activities');
  };

  const mainViews = (
    <>
      {activeTab === 'orgchart' && (
        <OrgChartView
          state={company}
          projection={projection}
          selectedSlotId={selectedSlotId}
          selectedMemberIdx={selectedMemberIdx}
          deviceMode={deviceMode}
          onSelectSlot={(slotId, memberIdx = 0) => {
            setSelectedSlotId(slotId);
            setSelectedMemberIdx(memberIdx);
          }}
          onOpenRecruitSlot={openRecruitForSlot}
          onOpenPromoteToSlot={openPromoteForSlot}
          onOpenLevelModal={() => setShowLevelModal(true)}
          onExpandUnit={handleExpandUnit}
        />
      )}

      {activeTab === 'expansion' && (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="bg-white border-b border-slate-200 px-3 sm:px-6 py-2 flex items-center gap-2 overflow-x-auto shrink-0">
            {(
              [
                { id: 'tree', label: 'Pohon Ekspansi Bisnis', icon: GitBranch },
                {
                  id: 'plants',
                  label: `Bisnis & Plant (${(company.foundedPlants ?? []).length}/${BUSINESS_PLANTS.length})`,
                  icon: Factory,
                },
                {
                  id: 'acquisition',
                  label: (() => {
                    const acqOnly = (company.acquiredCompanies ?? []).filter(
                      (c) => !c.targetId.startsWith('spinoff_')
                    ).length;
                    const spinOnly = (company.acquiredCompanies ?? []).length - acqOnly;
                    return spinOnly > 0
                      ? `Akuisisi (${acqOnly}/${MAX_ACQUISITION_COMPANIES}) +${spinOnly} Spin-Off`
                      : `Akuisisi Usaha (${acqOnly}/${MAX_ACQUISITION_COMPANIES})`;
                  })(),
                  icon: Briefcase,
                },
                {
                  id: 'cooperation',
                  label: `Kerja Sama / Coop (${(company.activeCooperations ?? []).length})`,
                  icon: Handshake,
                },
              ] as const
            ).map((sub) => {
              const Icon = sub.icon;
              const active = expansionSubView === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setExpansionSubView(sub.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {sub.label}
                </button>
              );
            })}
          </div>

          {expansionSubView === 'tree' && (
            <BusinessExpansionTreeView
              state={company}
              projection={projection}
              deviceMode={deviceMode}
              onInspectEmployee={(slotId) => {
                setSelectedSlotId(slotId);
                setSelectedMemberIdx(0);
              }}
              onOpenRecruitSlot={openRecruitForSlot}
              onOpenPromoteToSlot={openPromoteForSlot}
              onOpenLevelModal={() => setShowLevelModal(true)}
              onOpenPlantsSubView={() => setExpansionSubView('plants')}
              onNavigateTab={handleNavigateTab}
            />
          )}

          {expansionSubView === 'plants' && (
            <BusinessPlantsPanel
              state={company}
              projection={projection}
              deviceMode={deviceMode}
              onFoundPlant={handleFoundBusinessPlant}
              onExpandPlant={handleExpandBusinessPlant}
              onRenamePlant={handleRenameBusinessPlant}
              onOpenRecruitSlot={openRecruitForSlot}
              onOpenPromoteToSlot={openPromoteForSlot}
              onInspectEmployee={(slotId) => {
                setSelectedSlotId(slotId);
                setSelectedMemberIdx(0);
              }}
              onExpandUnit={handleExpandUnit}
              onNavigateOrgChart={() => setActiveTab('orgchart')}
            />
          )}

          {expansionSubView === 'acquisition' && (
            <AcquisitionPanel
              state={company}
              projection={projection}
              deviceMode={deviceMode}
              onAcquireCompany={handleAcquireCompany}
              onOpenRecruitSlot={openRecruitForSlot}
            />
          )}

          {expansionSubView === 'cooperation' && (
            <CooperationPanel
              state={company}
              deviceMode={deviceMode}
              onStartCooperation={handleStartCooperation}
            />
          )}
        </div>
      )}

      {activeTab === 'office' && (
        <OfficeOperationsPanel
          state={company}
          projection={projection}
          deviceMode={deviceMode}
          subTab={officeSubView}
          onChangeSubTab={setOfficeSubView}
          onUpgradeBenefit={handleUpgradeBenefit}
          onUpgradeEquipment={handleUpgradeEquipment}
          onUpgradeAsset={handleUpgradeAsset}
        />
      )}

      {activeTab === 'talent' && (
        <RankPromotionPanel
          state={company}
          deviceMode={deviceMode}
          subView={talentSubView}
          onChangeSubView={setTalentSubView}
          focusedTargetSlotId={promoFocusSlotId}
          focusedRecruitSlotId={recruitFocusSlotId}
          focusedDemoteSlotId={demoteFocusSlotId}
          onSelectRecruitFocus={(slotId) => {
            setRecruitFocusSlotId(slotId);
            setPromoFocusSlotId(slotId);
          }}
          onClearTargetFocus={() => setPromoFocusSlotId(null)}
          onClearRecruitFocus={() => setRecruitFocusSlotId(null)}
          onClearDemoteFocus={() => setDemoteFocusSlotId(null)}
          onInspectEmployee={(slotId) => {
            setSelectedSlotId(slotId);
            setSelectedMemberIdx(0);
          }}
          onPromoteLevel={handlePromoteLevel}
          onPromoteAllReadyLevels={handlePromoteAllReadyLevels}
          onBoostLevelPoints={handleBoostLevelPoints}
          onPromoteStructural={handlePromoteStructural}
          onDemoteEmployee={handleDemoteEmployee}
          onHireCandidate={handleHireCandidate}
          onExpandUnit={handleExpandUnit}
          onRefreshCandidates={handleRefreshCandidates}
          onOpenLevelModal={() => setShowLevelModal(true)}
          onOpenLegend={() => handleNavigateTab('legend')}
        />
      )}

      {activeTab === 'activities' && (
        <MonthlyActivitiesPanel
          state={company}
          projection={projection}
          deviceMode={deviceMode}
          subTab={activitiesSubTab}
          selectedAssigneeId={trainingAssigneeId}
          lastCompetitionResult={lastCompetitionResult}
          onChangeSubTab={setActivitiesSubTab}
          onChangeAssignee={setTrainingAssigneeId}
          onRunActivity={handleRunActivity}
          onStartProgram={handleStartTrainingProgram}
          onRunCompetition={handleRunCompetition}
        />
      )}

      {activeTab === 'finance' && (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="bg-white border-b border-slate-200 px-3 sm:px-6 py-2 flex items-center gap-2 overflow-x-auto shrink-0">
            {(
              [
                { id: 'report', label: 'Laporan Keuangan', icon: BarChart3 },
                {
                  id: 'ceo_assets',
                  label: `Aset Pribadi CEO (${(company.ceoOwnedAssets ?? []).length}/${CEO_PERSONAL_ASSETS_100.length})`,
                  icon: Crown,
                },
                { id: 'legend', label: 'Target & Legenda', icon: BookOpen },
              ] as const
            ).map((sub) => {
              const Icon = sub.icon;
              const active = financeSubView === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => {
                    if (sub.id === 'legend' || financeSubView === 'legend') {
                      setLegendInitialTab('ranks');
                    }
                    setFinanceSubView(sub.id);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? sub.id === 'ceo_assets'
                        ? 'bg-amber-600 text-white'
                        : 'bg-indigo-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {sub.label}
                </button>
              );
            })}
          </div>

          {financeSubView === 'report' && (
            <FinanceReportPanel
              state={company}
              projection={projection}
              deviceMode={deviceMode}
              onUpgradeLevel={handleUpgradeCompanyLevel}
              onOpenLevelModal={() => setShowLevelModal(true)}
              onOpenAgenda={() => setShowAgendaModal(true)}
              onQuickAction={(target) => {
                if (target === 'recruit') {
                  setRecruitFocusSlotId(null);
                  setPromoFocusSlotId(null);
                  setTalentSubView('recruit');
                  setActiveTab('talent');
                } else {
                  setActivitiesSubTab('team');
                  setActiveTab('activities');
                }
              }}
            />
          )}

          {financeSubView === 'ceo_assets' && (
            <CeoLifestylePanel
              state={company}
              deviceMode={deviceMode}
              onBuyPersonalAsset={handleBuyCeoPersonalAsset}
            />
          )}

          {financeSubView === 'legend' && (
            <LegendPanel
              state={company}
              projection={projection}
              deviceMode={deviceMode}
              initialSectionTab={legendInitialTab}
              onNavigateTab={handleNavigateTab}
              onClaimMilestone={handleClaimMilestone}
            />
          )}
        </div>
      )}

      {selectedSlotId &&
        (activeTab === 'orgchart' ||
          (activeTab === 'expansion' && (expansionSubView === 'tree' || expansionSubView === 'plants')) ||
          (activeTab === 'talent' && talentSubView !== 'recruit')) && (
          <EmployeeInspector
            selectedSlotId={selectedSlotId}
            selectedMemberIdx={selectedMemberIdx}
            state={company}
            deviceMode={deviceMode}
            onClose={() => {
              setSelectedSlotId(null);
              setSelectedMemberIdx(0);
            }}
            onUpdateSalary={handleUpdateSalary}
            onUpdateBonus={handleUpdateBonus}
            onGiveSpotBonus={handleGiveSpotBonus}
            onOpenTrainingProgram={openTrainingForAssignee}
            onExpandUnit={handleExpandUnit}
            onReduceUnit={handleReduceUnit}
            onTerminate={handleTerminate}
            onUpdateCeoSalary={(newSalary) =>
              setCompany((prev) => (prev ? { ...prev, ceoSalary: newSalary } : prev))
            }
            onUpdateCeoName={(newName) => {
              if (!company) return;
              const trimmed = newName.trim();
              if (!trimmed) return;
              const targetKey = normalizePersonName(trimmed);
              const empConflict = Object.values(company.employees).some(
                (emp) => normalizePersonName(emp.name) === targetKey
              );
              if (empConflict) {
                showToast('Nama tersebut sudah digunakan oleh karyawan perusahaan.', 'warning');
                soundFX.playAlert();
                return;
              }
              setCompany((prev) => {
                if (!prev) return prev;
                const nextCandidates = { ...prev.candidatesBySlot };
                const usedNames = collectUsedCompanyNames({
                  ceoName: trimmed,
                  employees: prev.employees,
                  candidatesBySlot: nextCandidates,
                });
                for (const [slotId, list] of Object.entries(nextCandidates)) {
                  if (list.some((c) => normalizePersonName(c.name) === targetKey)) {
                    nextCandidates[slotId] = list.map((c, idx) => {
                      if (normalizePersonName(c.name) !== targetKey) return c;
                      const replacement = pickUniqueEmployeeName(usedNames);
                      const pool = replacement.gender === 'male' ? MALE_AVATARS : FEMALE_AVATARS;
                      const av = pool[idx % pool.length];
                      return {
                        ...c,
                        name: replacement.name,
                        initials: makeInitialsFromName(replacement.name),
                        avatarId: av.id,
                        avatarUrl: av.imageUrl,
                      };
                    });
                  }
                }
                return {
                  ...prev,
                  ceoName: trimmed,
                  candidatesBySlot: nextCandidates,
                };
              });
            }}
            onUpdateCeoAvatar={(avatarId) =>
              setCompany((prev) => {
                if (!prev) return prev;
                const style = getAvatarStyleById(avatarId);
                return {
                  ...prev,
                  ceoAvatarId: avatarId,
                  ceoAvatar: style?.imageUrl ?? '',
                };
              })
            }
            onUpdateFocus={(focus: StrategicFocus) =>
              setCompany((prev) => (prev ? { ...prev, strategicFocus: focus } : prev))
            }
            onConfirmCeo={() => {
              setSelectedSlotId(null);
              soundFX.playBonus();
              showToast('Profil & identitas CEO dikonfirmasi.', 'positive');
            }}
            onOpenDemotion={openDemoteForEmployee}
          />
        )}
    </>
  );

  if (deviceMode === 'hp') {
    return (
      <div
        className={`${
          isMaximizedFallback ? 'fixed inset-0 z-[60]' : ''
        } h-screen w-screen bg-slate-200/75 flex justify-center overflow-hidden`}
      >
        <div
          className={`w-full ${
            isMaximizedFallback ? 'max-w-none' : 'max-w-[430px] sm:border-x sm:border-slate-300'
          } h-full bg-[#F3F5F4] shadow-lg flex flex-col relative overflow-hidden`}
        >
          {/* Slim Top Utility Strip for HP: shifts PC/HP switcher & Maximize out of main header so month stays fully visible */}
          <div className="bg-slate-50 border-b border-slate-200 px-3 py-1 flex items-center justify-between gap-2 shrink-0">
            <span className="font-display font-bold text-[11px] tracking-tight text-slate-700 truncate">
              Korpora CEO
            </span>
            <div className="flex items-center gap-1 shrink-0">
              {deviceSwitcher}
              <button
                type="button"
                onClick={handleToggleFullscreen}
                aria-label={isFullscreen ? 'Keluar layar penuh' : 'Layar penuh'}
                title={isFullscreen ? 'Keluar layar penuh' : 'Perbesar layar penuh'}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 active:scale-95 text-[11px] font-semibold transition-all cursor-pointer"
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                <span>{isFullscreen ? 'Normal' : 'Penuh'}</span>
              </button>
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={muted ? 'Aktifkan suara' : 'Bisukan suara'}
                className="p-1.5 rounded-md text-slate-500 hover:bg-slate-200/70 active:scale-95 transition-all cursor-pointer"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setShowCloudModal(true)}
                aria-label="Akun & Cloud Save"
                title={
                  cloudUser
                    ? cloudUser.emailVerified
                      ? `Cloud Save aktif (${cloudUser.email})`
                      : 'Verifikasi email untuk Cloud Save'
                    : 'Masuk untuk Cloud Save'
                }
                className={`p-1.5 rounded-md active:scale-95 transition-all cursor-pointer ${
                  cloudUser?.emailVerified
                    ? 'text-emerald-700 hover:bg-emerald-50'
                    : cloudUser
                    ? 'text-amber-600 hover:bg-amber-50'
                    : 'text-slate-500 hover:bg-slate-200/70'
                }`}
              >
                <Cloud className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPhase('TITLE_MENU')}
                aria-label="Kembali ke menu"
                className="p-1.5 rounded-md text-slate-500 hover:bg-slate-200/70 active:scale-95 transition-all cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Compact Mobile Header: Full breathing room for Company Name + Game Month + Valuation */}
          <header className="bg-white border-b border-slate-200 px-3 py-1.5 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <BrandLogo size="sm" />
              <div className="min-w-0 flex-1">
                <h1 className="font-display font-bold text-sm text-slate-900 truncate leading-tight">
                  {company.companyName}
                </h1>
                <p className="text-[11px] text-slate-700 font-semibold tabular-nums truncate">
                  {formatGameMonth(company.month)} · {formatCompactIDR(projection.valuation)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <PWAInstallButton variant="compact" />
              <button
                type="button"
                onClick={() => setShowVoiceModal(true)}
                title={`Suara & Aspirasi Tim (${voiceCounts.total})`}
                aria-label={`Aspirasi Tim (${voiceCounts.total})`}
                className={`min-h-[34px] inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap active:scale-[0.98] transition-all cursor-pointer shrink-0 ${
                  voiceCounts.resign > 0
                    ? 'border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800'
                    : voiceCounts.issues > 0
                    ? 'border-indigo-300 bg-indigo-50 hover:bg-indigo-100 text-indigo-900'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                <span className="font-mono tabular-nums text-[11px]">{voiceCounts.total}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAgendaModal(true)}
                title={`Agenda Prioritas Bulan Ini (${agendaItems.length})`}
                aria-label={`Agenda (${agendaItems.length})`}
                className={`min-h-[34px] inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap active:scale-[0.98] transition-all cursor-pointer shrink-0 ${
                  agendaItems.length > 0
                    ? 'border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                }`}
              >
                <ClipboardList className="w-3.5 h-3.5 shrink-0" />
                <span className="font-mono tabular-nums text-[11px]">{agendaItems.length}</span>
              </button>
              <button
                type="button"
                onClick={handleCloseMonth}
                title="Tutup Buku Bulan Ini"
                aria-label="Tutup Buku Bulan Ini"
                className="min-h-[34px] min-w-[36px] inline-flex items-center justify-center px-2 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white shadow-xs transition-all cursor-pointer shrink-0"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Compact 2-Row Mobile HUD Strip: Row 1 (Kas - Level), Row 2 (Omzet - Laba) */}
          <div className="bg-white border-b border-slate-200 px-3 py-1.5 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] shrink-0">
            <button
              type="button"
              onClick={() => {
                setFinanceSubView('report');
                setActiveTab('finance');
              }}
              className="flex items-baseline justify-between gap-1.5 whitespace-nowrap rounded-md px-1.5 py-0.5 hover:bg-slate-50 active:bg-slate-100 transition-colors cursor-pointer min-w-0"
              title="Buka Laporan Keuangan"
            >
              <span className="text-slate-500 text-[10px]">Kas</span>
              <span
                className={`font-mono font-bold tabular-nums truncate ${
                  company.cash < 0 ? 'text-red-600' : 'text-slate-900'
                }`}
              >
                {formatCompactIDR(company.cash)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowLevelModal(true)}
              className="flex items-center justify-between gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 bg-slate-50 border border-slate-200 hover:bg-slate-100 active:bg-slate-100 transition-colors cursor-pointer min-w-0"
              title={`Progres Naik Level · Tim ${projection.headcount}/${effectiveMaxEmployees}`}
            >
              <span className="font-semibold text-slate-700 text-[10px]">
                Lv.{company.companyLevel}/{MAX_COMPANY_LEVEL}
              </span>
              <div className="flex-1 min-w-[20px] h-1.5 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    readyToLevelUp ? 'bg-emerald-600' : 'bg-sky-600'
                  }`}
                  style={{ width: `${levelProgressPct}%` }}
                />
              </div>
              <span className="font-mono font-semibold text-emerald-700 text-[10px]">
                {readyToLevelUp ? 'Siap!' : `${levelProgressPct}%`}
              </span>
              <span className="font-mono text-[10px] text-slate-600 tabular-nums">
                · {projection.headcount}/{effectiveMaxEmployees}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setFinanceSubView('report');
                setActiveTab('finance');
              }}
              className="flex items-baseline justify-between gap-1.5 whitespace-nowrap rounded-md px-1.5 py-0.5 hover:bg-slate-50 active:bg-slate-100 transition-colors cursor-pointer min-w-0"
              title="Buka Laporan Keuangan"
            >
              <span className="text-slate-500 text-[10px]">Omzet</span>
              <span className="font-mono font-semibold tabular-nums text-emerald-700 truncate">
                +{formatCompactIDR(projection.grossRevenue)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setFinanceSubView('report');
                setActiveTab('finance');
              }}
              className="flex items-baseline justify-between gap-1.5 whitespace-nowrap rounded-md px-1.5 py-0.5 hover:bg-slate-50 active:bg-slate-100 transition-colors cursor-pointer min-w-0"
              title="Buka Laporan Keuangan"
            >
              <span className="text-slate-500 text-[10px]">Laba</span>
              <span
                className={`font-mono font-bold tabular-nums truncate ${
                  projection.netProfit >= 0 ? 'text-emerald-700' : 'text-red-600'
                }`}
              >
                {projection.netProfit >= 0
                  ? `+${formatCompactIDR(projection.netProfit)}`
                  : formatCompactIDR(projection.netProfit)}
              </span>
            </button>
          </div>

          {/* Mobile Main Viewport */}
          <main className="flex-1 flex flex-col min-h-0 relative overflow-hidden">
            {mainViews}
          </main>

          {/* Fixed Bottom Thumb Navigation Bar (6 consolidated tabs) */}
          <nav
            aria-label="Navigasi Utama HP"
            className="absolute bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-6 h-16"
          >
            {(
              [
                { id: 'orgchart', label: 'Org', icon: Network, activeColor: 'text-emerald-700' },
                { id: 'expansion', label: 'Ekspansi', icon: GitBranch, activeColor: 'text-emerald-700' },
                { id: 'office', label: 'Kantor', icon: Building, activeColor: 'text-sky-700' },
                { id: 'talent', label: 'SDM', icon: Trophy, activeColor: 'text-amber-600' },
                { id: 'activities', label: 'Giat', icon: Sparkles, activeColor: 'text-indigo-700' },
                { id: 'finance', label: 'CEO/Lap', icon: BarChart3, activeColor: 'text-indigo-700' },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigateTab(item.id)}
                  className={`flex flex-col items-center justify-center gap-1 min-h-[44px] px-0.5 active:scale-95 transition-all cursor-pointer ${
                    active ? `${item.activeColor} font-semibold` : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Icon className="w-[17px] h-[17px]" />
                  <span className="text-[10px] whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {toast && (
            <div
              role="status"
              className={`fixed bottom-20 left-1/2 -translate-x-1/2 z-40 max-w-[390px] px-4 py-2.5 rounded-xl border shadow-lg text-xs font-medium text-center ${
                toast.tone === 'danger'
                  ? 'bg-red-900 text-white border-red-700'
                  : toast.tone === 'warning'
                  ? 'bg-amber-900 text-white border-amber-700'
                  : 'bg-slate-900 text-white border-slate-700'
              }`}
            >
              {toast.text}
            </div>
          )}
        </div>

        <CompanyLevelModal
          open={showLevelModal}
          state={company}
          headcount={projection.headcount}
          onClose={() => setShowLevelModal(false)}
          onUpgradeLevel={handleUpgradeCompanyLevel}
        />

        <ActionAgendaModal
          open={showAgendaModal}
          state={company}
          projection={projection}
          onClose={() => setShowAgendaModal(false)}
          onExecuteAction={handleExecuteAgendaAction}
        />

        <EmployeeVoiceModal
          open={showVoiceModal}
          state={company}
          onClose={() => setShowVoiceModal(false)}
          onAction={handleVoiceAction}
        />

        <GraduationModal
          items={graduationPopupItems}
          onClose={() => setGraduationPopupItems([])}
          onGoToPromotion={() => {
            setGraduationPopupItems([]);
            setTalentSubView('level');
            setActiveTab('talent');
          }}
        />

        <PromotionCelebrationModal
          report={promotionPopup}
          onClose={() => setPromotionPopup(null)}
        />

        <EmotionPopupModal
          report={promotionPopup ? null : emotionPopup}
          onClose={() => setEmotionPopup(null)}
        />

        <NewSlotUnlockModal
          slots={
            graduationPopupItems.length > 0 ||
            promotionPopup !== null ||
            emotionPopup !== null ||
            resolvedEventOutcome !== null
              ? []
              : newUnlockedSlots.filter((s) => !company.employees[s.slotId])
          }
          state={company}
          onPromoteSlot={handleNewSlotPromote}
          onRecruitSlot={handleNewSlotRecruit}
          onClose={() => setNewUnlockedSlots([])}
        />

        <EventModal
          event={
            (company.month === 1 && selectedSlotId === 'ceo') ||
            graduationPopupItems.length > 0 ||
            promotionPopup !== null ||
            emotionPopup !== null ||
            newUnlockedSlots.some((s) => !company.employees[s.slotId]) ||
            resolvedEventOutcome !== null
              ? null
              : company.activeEvent
          }
          outcome={
            graduationPopupItems.length > 0 ||
            promotionPopup !== null ||
            emotionPopup !== null ||
            newUnlockedSlots.some((s) => !company.employees[s.slotId])
              ? null
              : resolvedEventOutcome
          }
          month={company.month}
          companyLevel={company.companyLevel}
          onChoose={handleResolveEvent}
          onCloseOutcome={() => setResolvedEventOutcome(null)}
        />

        {phase === 'GAME_OVER' && (
          <GameOverModal
            companyName={company.companyName}
            month={company.month}
            peakValuation={peakValuation}
            onRestart={() => setPhase('TITLE_MENU')}
          />
        )}
        <CloudAuthModal
          open={showCloudModal}
          user={cloudUser}
          cloudMeta={cloudMeta}
          hasActiveGame={Boolean(company)}
          lastSyncedAt={cloudLastSyncedAt}
          syncing={cloudSyncing}
          onClose={() => setShowCloudModal(false)}
          onSaveNow={handleCloudSaveNow}
          onLoadCloud={handleCloudLoad}
          onRefreshCloudMeta={handleRefreshCloudMeta}
          onUserVerified={handleUserVerified}
        />
        <OfflineIndicator />
      </div>
    );
  }

  return (
    <div
      className={`${
        isMaximizedFallback ? 'fixed inset-0 z-[60]' : ''
      } h-screen w-screen flex flex-col overflow-hidden bg-[#F3F5F4]`}
    >
      {/* Unified Top Bar: Brand + 6 Consolidated Workspace Tabs + Close Month CTA */}
      <header className="bg-white border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-4 lg:gap-6 shrink-0">
        <div className="flex items-center gap-2.5 shrink-0">
          <BrandLogo size="sm" />
          <span className="font-display font-bold text-lg tracking-tight text-slate-900 whitespace-nowrap">
            Korpora CEO
          </span>
        </div>

        <nav className="flex items-center gap-3.5 lg:gap-5 overflow-x-auto">
          {(
            [
              {
                id: 'orgchart',
                label: 'Organisasi',
                icon: Network,
                iconColor: 'text-emerald-700',
              },
              {
                id: 'expansion',
                label: 'Ekspansi',
                icon: GitBranch,
                iconColor: 'text-emerald-700',
              },
              {
                id: 'office',
                label: 'Kantor & Benefit',
                icon: Building,
                iconColor: 'text-sky-700',
              },
              {
                id: 'talent',
                label: 'SDM & Promosi',
                icon: Trophy,
                iconColor: 'text-amber-600',
              },
              {
                id: 'activities',
                label: 'Giat & Lomba',
                icon: Sparkles,
                iconColor: 'text-indigo-700',
              },
              {
                id: 'finance',
                label: 'Laporan & CEO',
                icon: BarChart3,
                iconColor: 'text-indigo-700',
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigateTab(item.id)}
                className={`inline-flex items-center gap-1.5 py-5 text-xs lg:text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-emerald-700 text-slate-900 font-semibold'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? item.iconColor : 'text-slate-400'}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton />
          <button
            type="button"
            onClick={() => setShowVoiceModal(true)}
            title={`Suara & Aspirasi Tim (${voiceCounts.total})`}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              voiceCounts.resign > 0
                ? 'border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800'
                : voiceCounts.issues > 0
                ? 'border-indigo-300 bg-indigo-50 hover:bg-indigo-100 text-indigo-900'
                : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
            }`}
          >
            <MessageSquare className="w-4 h-4 shrink-0" />
            Aspirasi ({voiceCounts.total})
          </button>
          <button
            type="button"
            onClick={() => setShowAgendaModal(true)}
            title={`Agenda Prioritas Bulan Ini (${agendaItems.length})`}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              agendaItems.length > 0
                ? 'border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900'
                : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
            }`}
          >
            <ClipboardList className="w-4 h-4 shrink-0" />
            Agenda ({agendaItems.length})
          </button>
          <button
            type="button"
            onClick={handleCloseMonth}
            title="Tutup Buku Bulan Ini"
            aria-label="Tutup Buku Bulan Ini"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 shadow-xs transition-all cursor-pointer"
          >
            <SkipForward className="w-4 h-4 text-amber-300" />
            Tutup Buku
          </button>
        </div>
      </header>

      {/* Top Compact 2-Row Status & Financial HUD Strip: Row 1 (Kas - Level), Row 2 (Omzet - Laba) */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-1.5 flex items-center justify-between gap-4 overflow-x-auto shrink-0">
        <div className="flex items-center gap-4 lg:gap-5 text-xs shrink-0">
          <div className="whitespace-nowrap">
            <span className="font-display font-bold text-slate-900 block leading-tight">
              {company.companyName}
            </span>
            <span className="text-[11px] text-slate-500 tabular-nums">
              {formatGameMonth(company.month)}
            </span>
          </div>

          <div className="h-8 w-px bg-slate-200 shrink-0" />

          <div className="grid grid-cols-2 gap-x-5 gap-y-1 items-center">
            <button
              type="button"
              onClick={() => {
                setFinanceSubView('report');
                setActiveTab('finance');
              }}
              title="Lihat detail kas di Laporan Keuangan"
              className="inline-flex items-baseline justify-between gap-3 whitespace-nowrap rounded-md px-1.5 py-0.5 -mx-1.5 hover:bg-slate-100/80 active:scale-[0.98] transition-all cursor-pointer"
            >
              <span className="text-slate-500 text-[11px]">Kas</span>
              <span
                className={`font-mono font-bold tabular-nums text-[13px] ${
                  company.cash < 0 ? 'text-red-600' : 'text-slate-900'
                }`}
              >
                {formatCompactIDR(company.cash)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowLevelModal(true)}
              title={
                nextLevelSpec
                  ? `Progres naik level (Tim ${projection.headcount}/${effectiveMaxEmployees} · Target ${formatCompactIDR(nextLevelSpec.upgradeCost)})`
                  : `Level Perusahaan Maksimal · Tim ${projection.headcount}/${effectiveMaxEmployees}`
              }
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-md px-2 py-0.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 active:scale-[0.98] transition-all cursor-pointer"
            >
              <span className="font-semibold text-slate-700 text-[11px]">
                Lv.{company.companyLevel}/{MAX_COMPANY_LEVEL}
              </span>
              <div className="w-14 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    readyToLevelUp ? 'bg-emerald-600' : 'bg-sky-600'
                  }`}
                  style={{ width: `${levelProgressPct}%` }}
                />
              </div>
              <span
                className={`font-mono font-bold tabular-nums text-[11px] ${
                  readyToLevelUp ? 'text-emerald-700' : 'text-slate-600'
                }`}
              >
                {readyToLevelUp ? 'Siap!' : `${levelProgressPct}%`}
              </span>
              <span className="text-[11px] text-slate-600 font-mono tabular-nums">
                · {projection.headcount}/{effectiveMaxEmployees} Tim
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setFinanceSubView('report');
                setActiveTab('finance');
              }}
              title="Lihat proyeksi omzet di Laporan Keuangan"
              className="inline-flex items-baseline justify-between gap-3 whitespace-nowrap rounded-md px-1.5 py-0.5 -mx-1.5 hover:bg-slate-100/80 active:scale-[0.98] transition-all cursor-pointer"
            >
              <span className="text-slate-500 text-[11px]">Omzet</span>
              <span className="font-mono font-semibold tabular-nums text-[13px] text-emerald-700">
                +{formatCompactIDR(projection.grossRevenue)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setFinanceSubView('report');
                setActiveTab('finance');
              }}
              title="Lihat estimasi laba bersih di Laporan Keuangan"
              className="inline-flex items-baseline justify-between gap-3 whitespace-nowrap rounded-md px-1.5 py-0.5 -mx-1.5 hover:bg-slate-100/80 active:scale-[0.98] transition-all cursor-pointer"
            >
              <span className="text-slate-500 text-[11px]">Laba</span>
              <span
                className={`font-mono font-bold tabular-nums text-[13px] ${
                  projection.netProfit >= 0 ? 'text-emerald-700' : 'text-red-600'
                }`}
              >
                {projection.netProfit >= 0
                  ? `+${formatCompactIDR(projection.netProfit)}`
                  : formatCompactIDR(projection.netProfit)}
              </span>
            </button>
          </div>

          <div className="h-8 w-px bg-slate-200 shrink-0" />

          <button
            type="button"
            onClick={() => {
              setActivitiesSubTab('team');
              setActiveTab('activities');
              setRecruitFocusSlotId(null);
              setPromoFocusSlotId(null);
            }}
            title="Kelola moral & kegiatan tim"
            className="inline-flex items-baseline gap-1.5 whitespace-nowrap rounded-md px-1.5 py-0.5 -mx-1.5 hover:bg-slate-100/80 active:scale-[0.98] transition-all cursor-pointer"
          >
            <span className="text-slate-500 text-[11px]">Moral</span>
            <span className={`font-mono font-semibold tabular-nums text-[13px] ${moraleMeta.textClass}`}>
              {projection.avgMorale}%
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {readyToLevelUp && nextLevelSpec && (
            <button
              type="button"
              onClick={() => setShowLevelModal(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs active:scale-[0.98] transition-all cursor-pointer"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              Naik Lv.{nextLevelSpec.level}
            </button>
          )}
          {deviceSwitcher}
          <button
            type="button"
            onClick={() => setShowCloudModal(true)}
            title={
              cloudUser
                ? cloudUser.emailVerified
                  ? `Cloud Save aktif (${cloudUser.email})`
                  : 'Verifikasi email untuk Cloud Save'
                : 'Masuk Email / Cloud Save'
            }
            aria-label="Akun & Cloud Save"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold active:scale-95 transition-all whitespace-nowrap cursor-pointer ${
              cloudUser?.emailVerified
                ? 'border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800'
                : cloudUser
                ? 'border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900'
                : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
            }`}
          >
            <Cloud className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">
              {cloudUser ? (cloudUser.emailVerified ? 'Cloud' : 'Verifikasi') : 'Akun'}
            </span>
          </button>
          <button
            type="button"
            onClick={handleToggleFullscreen}
            title={isFullscreen ? 'Keluar layar penuh' : 'Perbesar layar penuh'}
            aria-label={isFullscreen ? 'Keluar layar penuh' : 'Layar penuh'}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 active:scale-95 transition-all whitespace-nowrap cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span className="hidden xl:inline">{isFullscreen ? 'Normal' : 'Layar Penuh'}</span>
          </button>
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? 'Aktifkan suara' : 'Bisukan suara'}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setPhase('TITLE_MENU')}
            aria-label="Kembali ke menu awal"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 active:scale-95 transition-all whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Menu
          </button>
        </div>
      </div>

      {/* Main Active Viewport (Maximized vertical space, no cramped bottom bar) */}
      <main className="flex-1 flex flex-col lg:flex-row min-h-0 relative overflow-hidden">
        {mainViews}

        {/* Non-blocking feedback toast */}
        {toast && (
          <div
            role="status"
            className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-40 px-4 py-2.5 rounded-xl border shadow-lg text-xs font-medium whitespace-nowrap ${
              toast.tone === 'danger'
                ? 'bg-red-900 text-white border-red-700'
                : toast.tone === 'warning'
                ? 'bg-amber-900 text-white border-amber-700'
                : 'bg-slate-900 text-white border-slate-700'
            }`}
          >
            {toast.text}
          </div>
        )}
      </main>

      <CompanyLevelModal
        open={showLevelModal}
        state={company}
        headcount={projection.headcount}
        onClose={() => setShowLevelModal(false)}
        onUpgradeLevel={handleUpgradeCompanyLevel}
      />

      <ActionAgendaModal
        open={showAgendaModal}
        state={company}
        projection={projection}
        onClose={() => setShowAgendaModal(false)}
        onExecuteAction={handleExecuteAgendaAction}
      />

      <EmployeeVoiceModal
        open={showVoiceModal}
        state={company}
        onClose={() => setShowVoiceModal(false)}
        onAction={handleVoiceAction}
      />

      <GraduationModal
        items={graduationPopupItems}
        onClose={() => setGraduationPopupItems([])}
        onGoToPromotion={() => {
          setGraduationPopupItems([]);
          setTalentSubView('level');
          setActiveTab('talent');
        }}
      />

      <PromotionCelebrationModal
        report={promotionPopup}
        onClose={() => setPromotionPopup(null)}
      />

      <EmotionPopupModal
        report={promotionPopup ? null : emotionPopup}
        onClose={() => setEmotionPopup(null)}
      />

      <NewSlotUnlockModal
        slots={
          graduationPopupItems.length > 0 ||
          promotionPopup !== null ||
          emotionPopup !== null ||
          resolvedEventOutcome !== null
            ? []
            : newUnlockedSlots.filter((s) => !company.employees[s.slotId])
        }
        state={company}
        onPromoteSlot={handleNewSlotPromote}
        onRecruitSlot={handleNewSlotRecruit}
        onClose={() => setNewUnlockedSlots([])}
      />

      <EventModal
        event={
          (company.month === 1 && selectedSlotId === 'ceo') ||
          graduationPopupItems.length > 0 ||
          promotionPopup !== null ||
          emotionPopup !== null ||
          newUnlockedSlots.some((s) => !company.employees[s.slotId]) ||
          resolvedEventOutcome !== null
            ? null
            : company.activeEvent
        }
        outcome={
          graduationPopupItems.length > 0 ||
          promotionPopup !== null ||
          emotionPopup !== null ||
          newUnlockedSlots.some((s) => !company.employees[s.slotId])
            ? null
            : resolvedEventOutcome
        }
        month={company.month}
        companyLevel={company.companyLevel}
        onChoose={handleResolveEvent}
        onCloseOutcome={() => setResolvedEventOutcome(null)}
      />

      {phase === 'GAME_OVER' && (
        <GameOverModal
          companyName={company.companyName}
          month={company.month}
          peakValuation={peakValuation}
          onRestart={() => setPhase('TITLE_MENU')}
        />
      )}
      <CloudAuthModal
        open={showCloudModal}
        user={cloudUser}
        cloudMeta={cloudMeta}
        hasActiveGame={Boolean(company)}
        lastSyncedAt={cloudLastSyncedAt}
        syncing={cloudSyncing}
        onClose={() => setShowCloudModal(false)}
        onSaveNow={handleCloudSaveNow}
        onLoadCloud={handleCloudLoad}
        onRefreshCloudMeta={handleRefreshCloudMeta}
        onUserVerified={handleUserVerified}
      />
      <OfflineIndicator />
    </div>
  );
}
