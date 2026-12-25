import {
  CompanyState,
  DepartmentId,
  Employee,
  EmployeeVoiceIssueTag,
  EmployeeVoiceMessage,
  EmploymentClass,
} from '../types/game';
import {
  getDirectSubordinateEmployees,
  getEmployeeAmbition,
  getEmployeeCareerLevel,
  getEmployeeHappiness,
  getEmployeeLevelPoints,
  getEmployeePerPersonOutput,
  getEmployeeRoleDeptSkillScore,
  getEmployeeUnitCount,
  getEmployeeWorkQuality,
  getRequiredLevelPoints,
  isHeadLeadershipRole,
} from '../utils/simulation';
import { getTrainingProgramById, ORG_SLOTS } from './orgTemplates';
import {
  EDUCATION_LABELS,
  EDUCATION_RANK,
  formatCompactIDR,
  formatTenureDuration,
  getCareerLevelBand,
} from '../utils/formatters';
import {
  BURNOUT_TEMPLATES,
  CONFLICT_TEMPLATES,
  FORGOTTEN_LEVEL_TEMPLATES,
  LOW_PAY_TEMPLATES,
  MANAGER_FIRE_REQUEST_TEMPLATES,
  MANAGER_SP_REQUEST_TEMPLATES,
  MISSING_SUBORDINATE_TEMPLATES,
  NEEDS_EDUCATION_TEMPLATES,
  NEEDS_TRAINING_TEMPLATES,
  NO_PROMOTION_TEMPLATES,
  PRAISE_TEMPLATES,
  REPORT_INCOMPETENT_BOSS_TEMPLATES,
  UNAPPRECIATED_TEMPLATES,
  VoiceComplaintTemplate,
  VoicePraiseTemplate,
} from './employeeVoiceCatalog';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function roundTo100k(amount: number): number {
  return Math.max(100_000, Math.round(amount / 100_000) * 100_000);
}

function formatTemplateText(
  template: string,
  vars: {
    role?: string;
    duration?: string;
    missingCount?: number;
    rival?: string;
    education?: string;
    level?: string;
  }
): string {
  return template
    .replace(/\{role\}/g, vars.role ?? '')
    .replace(/\{duration\}/g, vars.duration ?? '')
    .replace(/\{missingCount\}/g, String(vars.missingCount ?? 1))
    .replace(/\{rival\}/g, vars.rival ?? '')
    .replace(/\{education\}/g, vars.education ?? '')
    .replace(/\{level\}/g, vars.level ?? '');
}

function getTargetVoiceCount(employeeSlotCount: number): number {
  if (employeeSlotCount <= 0) return 0;
  if (employeeSlotCount === 1) return 1;
  // Acak antara 2 s.d. 20 kasus (dibatasi jumlah slot karyawan aktif)
  const pool = [
    2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
    12, 13, 14, 15, 16, 17, 18, 19, 20,
  ];
  const rolled = pickRandom(pool);
  return Math.max(2, Math.min(employeeSlotCount, rolled));
}

function applyEmployeeDelta(
  emp: Employee,
  deltas: { morale?: number; happiness?: number; ambition?: number; quality?: number }
): Employee {
  return {
    ...emp,
    morale: clamp(emp.morale + (deltas.morale ?? 0), 5, 100),
    happiness: clamp(getEmployeeHappiness(emp) + (deltas.happiness ?? 0), 5, 100),
    ambition: clamp(getEmployeeAmbition(emp) + (deltas.ambition ?? 0), 5, 100),
    workQuality: clamp(getEmployeeWorkQuality(emp) + (deltas.quality ?? 0), 15, 100),
  };
}

export function getNoPromotionCooldownMonths(empClass: EmploymentClass): number {
  switch (empClass) {
    case 'non_staff':
    case 'staff':
      return 12; // 1 tahun
    case 'section_head':
      return 24; // 2 tahun
    case 'dept_head':
      return 36; // 3 tahun
    case 'division_head':
      return 48; // 4 tahun
    case 'general_manager': // Plant Head / GM
    case 'board_director':
    case 'executive':
    default:
      return 60; // 5 tahun
  }
}

export function canSpinOffAsSubsidiary(empClass: EmploymentClass): boolean {
  return (
    empClass === 'division_head' ||
    empClass === 'general_manager' ||
    empClass === 'board_director'
  );
}

const SPINOFF_SECTOR_LABEL: Record<string, string> = {
  executive: 'Holding & Konsultansi',
  division: 'Manajemen & Investasi',
  tech: 'Solusi Teknologi',
  marketing: 'Distribusi & Digital',
  finance: 'Layanan Finansial',
  hr: 'Talenta & Outsourcing',
  operations: 'Manufaktur & Produksi',
  safety: 'K3 & Inspeksi Industri',
  enviro: 'Lingkungan & ESG',
  supply_chain: 'Logistik & Rantai Pasok',
};

const SPINOFF_SHORT_TAG: Record<string, string> = {
  executive: 'Holdings',
  division: 'Ventura',
  tech: 'Tech',
  marketing: 'Niaga',
  finance: 'Capital',
  hr: 'Talenta',
  operations: 'Industri',
  safety: 'Safety',
  enviro: 'Green',
  supply_chain: 'Logistik',
};

export interface SpinOffTerms {
  companyName: string;
  sector: string;
  investmentCost: number;
  monthlyRevenue: number;
  monthlyOperatingCost: number;
  monthlyNetIncome: number;
}

export function computeExecutiveSpinOffTerms(emp: Employee): SpinOffTerms {
  const firstWord = (emp.name.trim().split(/\s+/)[0] || 'Mitra').replace(/[^a-zA-Z0-9]/g, '');
  const shortTag = SPINOFF_SHORT_TAG[emp.department] ?? 'Mandiri';
  const sector = SPINOFF_SECTOR_LABEL[emp.department] ?? 'Anak Usaha Mandiri';
  const baseModal =
    emp.employmentClass === 'board_director'
      ? 1_100_000_000
      : emp.employmentClass === 'general_manager'
      ? 700_000_000
      : 400_000_000;
  const salaryMult =
    emp.employmentClass === 'board_director'
      ? 10
      : emp.employmentClass === 'general_manager'
      ? 9
      : 8;
  const investmentCost = Math.round((baseModal + emp.baseSalary * salaryMult) / 5_000_000) * 5_000_000;
  // Imbal hasil bersih ~3.2%–5.2% per bulan sesuai skill eksekutif
  const skillFactor = Math.max(0.75, Math.min(1.28, emp.skill / 80));
  const netYieldRate = 0.032 + Math.min(0.02, Math.max(0, (skillFactor - 0.75) * 0.038));
  const monthlyNetRaw = investmentCost * netYieldRate;
  const monthlyRevenue = Math.max(
    10_000_000,
    Math.round((monthlyNetRaw / 0.55) / 500_000) * 500_000
  );
  const monthlyOperatingCost = Math.round((monthlyRevenue * 0.45) / 500_000) * 500_000;
  const monthlyNetIncome = monthlyRevenue - monthlyOperatingCost;

  return {
    companyName: `PT ${firstWord} ${shortTag} Nusantara`,
    sector,
    investmentCost,
    monthlyRevenue,
    monthlyOperatingCost,
    monthlyNetIncome,
  };
}

function canRaiseNoPromotionIssue(
  emp: Employee,
  newMonth: number,
  previousMessages: EmployeeVoiceMessage[]
): boolean {
  const cooldown = getNoPromotionCooldownMonths(emp.employmentClass);
  const roleM = emp.roleMonths ?? emp.tenureMonths;
  if (roleM < cooldown) return false;

  if (
    typeof emp.lastPromotedMonth === 'number' &&
    newMonth - emp.lastPromotedMonth < cooldown
  ) {
    return false;
  }

  if (
    typeof emp.lastPromoComplaintResolvedMonth === 'number' &&
    newMonth - emp.lastPromoComplaintResolvedMonth < cooldown
  ) {
    return false;
  }

  const hasRecentCounteredOrPending = previousMessages.some((m) => {
    if (m.slotId !== emp.slotId || m.issueTag !== 'no_promotion') return false;
    if (m.status === 'pending') return true;
    const wasIgnored = (m.resolutionLabel ?? '').toLowerCase().startsWith('diabaikan');
    if (wasIgnored) return false;
    return newMonth - m.month < cooldown;
  });

  return !hasRecentCounteredOrPending;
}

function getMissingSubordinateInfo(
  emp: Employee,
  state: CompanyState,
  employees: Record<string, Employee>
): { isShortStaffed: boolean; directCount: number; emptyChildSlots: number } {
  if (!isHeadLeadershipRole(emp.employmentClass)) {
    return { isShortStaffed: false, directCount: 0, emptyChildSlots: 0 };
  }
  const directCount = getDirectSubordinateEmployees(emp.slotId, {
    ...state,
    employees,
  }).length;
  const emptyChildSlots = ORG_SLOTS.filter(
    (s) => s.parentSlotId === emp.slotId && !employees[s.slotId]
  ).length;
  return {
    isShortStaffed: directCount === 0 || emptyChildSlots > 0,
    directCount,
    emptyChildSlots: Math.max(directCount === 0 ? 1 : 0, emptyChildSlots),
  };
}

function pickUnusedTemplate<T extends { title: string }>(
  pool: T[],
  usedTitles: Set<string>
): T {
  const fresh = pool.filter((t) => !usedTitles.has(t.title));
  const chosen = fresh.length > 0 ? pickRandom(fresh) : pickRandom(pool);
  usedTitles.add(chosen.title);
  return chosen;
}

export const LOW_ROI_THRESHOLD = 1.2;

export interface EmployeeRoiMetrics {
  outputPerPerson: number;
  totalCompPerPerson: number;
  roiRatio: number;
  causes: string[];
  recommendations: string[];
}

export function computeEmployeeRoiMetrics(
  emp: Employee,
  state: CompanyState
): EmployeeRoiMetrics {
  const totalCompPerPerson = Math.round(emp.baseSalary * (1 + emp.bonusPercent / 100));
  const outputPerPerson = getEmployeePerPersonOutput(emp, state);
  const roiRatio = totalCompPerPerson > 0 ? outputPerPerson / totalCompPerPerson : 0;
  const happy = getEmployeeHappiness(emp);
  const quality = getEmployeeWorkQuality(emp);
  const roleDept = getEmployeeRoleDeptSkillScore(emp);
  const causes: string[] = [];
  const recommendations: string[] = [];

  if (roleDept.score < roleDept.minRequired) {
    causes.push(
      `Skill ${roleDept.skillMeta.shortLabel} (${roleDept.score}) di bawah standar (${roleDept.minRequired})`
    );
    recommendations.push(`Training ${roleDept.skillMeta.shortLabel}`);
  }
  if (emp.morale < 65 || happy < 65) {
    causes.push(`Moral/Happy rendah (${emp.morale}% / ${happy}%)`);
    recommendations.push('Pulihkan moral (Kegiatan Tim / Evaluasi beban)');
  }
  if (quality < 68) {
    causes.push(`Kualitas kerja rendah (${quality}%)`);
    recommendations.push('Training teknis / pengawasan ketat');
  }
  if (emp.bonusPercent > 0) {
    causes.push(`Bonus ${emp.bonusPercent}% memperbesar biaya gaji`);
    recommendations.push('Pangkas bonus ke 0%');
  }
  if (emp.baseSalary > emp.marketSalary * 1.05) {
    causes.push(
      `Gaji ${formatCompactIDR(emp.baseSalary)} di atas standar pasar (${formatCompactIDR(emp.marketSalary)})`
    );
    recommendations.push('Sesuaikan gaji ke pasar');
  }
  if (causes.length === 0) {
    causes.push('Biaya kompensasi belum sebanding dengan output posisi ini');
    recommendations.push('Tingkatkan level/skill via Training, atau pertimbangkan Demosi/PHK');
  }
  if (roiRatio < 1.0) {
    recommendations.push('Rugi bersih tiap bulan — pertimbangkan Demosi atau PHK');
  } else {
    recommendations.push('Evaluasi / Demosi jika tidak membaik');
  }

  return {
    outputPerPerson,
    totalCompPerPerson,
    roiRatio,
    causes,
    recommendations,
  };
}

export interface MonthlyVoiceBatchResult {
  messages: EmployeeVoiceMessage[];
  updatedEmployees: Record<string, Employee>;
  autoResignedMessages: string[];
  summaryNote: string;
}

/**
 * Generates realistic monthly workplace dynamics from 188 distinct templates
 * (70 complaints, 58 conflicts, 20 hierarchy escalations, and 40 praise/thank-you),
 * plus automatic Head HR audit reports when employees fall below 1.2x ROI.
 */
export const HR_DEPT_TRAINING_ROTATION: Record<
  number,
  { department: DepartmentId; programId: string; label: string }
> = {
  1: { department: 'tech', programId: 'prog_dept_teknologi_it', label: 'Tech & Product' },
  2: { department: 'marketing', programId: 'prog_dept_pemasaran_digital', label: 'Marketing & Sales' },
  4: { department: 'finance', programId: 'prog_dept_keuangan_pajak', label: 'Finance & Ops' },
  5: { department: 'hr', programId: 'prog_dept_sdm_hr', label: 'HR & Legal' },
  7: { department: 'operations', programId: 'prog_dept_operasi_produksi', label: 'Operasional & Produksi' },
  8: { department: 'safety', programId: 'prog_dept_keselamatan_k3', label: 'Safety / K3' },
  9: { department: 'enviro', programId: 'prog_dept_lingkungan_esg', label: 'Lingkungan & ESG' },
  10: { department: 'supply_chain', programId: 'prog_dept_logistik_rantai_pasok', label: 'Logistik & Rantai Pasok' },
};

const TRAINING_PROPOSAL_ELIGIBLE_CLASSES = new Set<EmploymentClass>([
  'section_head',
  'staff',
  'non_staff',
]);

export function getDeptTrainingProposalTargets(
  state: Pick<CompanyState, 'employees'>,
  department: DepartmentId
): Employee[] {
  return Object.values(state.employees).filter(
    (e) =>
      e.department === department &&
      TRAINING_PROPOSAL_ELIGIBLE_CLASSES.has(e.employmentClass) &&
      !e.activeTraining
  );
}

export function generateMonthlyEmployeeVoices(
  state: CompanyState,
  newMonth: number,
  currentEmployees: Record<string, Employee>,
  options?: { isInitialSeed?: boolean }
): MonthlyVoiceBatchResult {
  const updatedEmployees: Record<string, Employee> = { ...currentEmployees };
  const autoResignedMessages: string[] = [];
  const previousMessages = state.employeeVoiceMessages ?? [];
  const isNewYear = !options?.isInitialSeed && newMonth > 1 && (newMonth - 1) % 12 === 0;
  const keptPending: EmployeeVoiceMessage[] = [];
  const unresolvedLastMonthSlots = new Set<string>();

  // 1. Handle previous pending items
  for (const msg of previousMessages) {
    if (msg.status === 'pending' && msg.kind === 'resignation' && !options?.isInitialSeed) {
      const emp = updatedEmployees[msg.slotId];
      if (emp) {
        const unitCount = getEmployeeUnitCount(emp);
        if (unitCount > 1) {
          const extras = Array.isArray(emp.memberEmployeeNumbers)
            ? [...emp.memberEmployeeNumbers]
            : [];
          const members = Array.isArray(emp.unitMembers) ? [...emp.unitMembers] : [];
          const nextPrimary = members[0];
          updatedEmployees[msg.slotId] = nextPrimary
            ? {
                ...emp,
                employeeNumber: extras.length > 0 ? extras[0] : emp.employeeNumber,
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
                careerLevel: nextPrimary.careerLevel ?? emp.careerLevel,
                trait: nextPrimary.trait ?? emp.trait,
                unitCount: unitCount - 1,
              }
            : {
                ...emp,
                employeeNumber: extras.length > 0 ? extras[0] : emp.employeeNumber,
                memberEmployeeNumbers: extras.length > 1 ? extras.slice(1) : undefined,
                unitCount: unitCount - 1,
              };
          autoResignedMessages.push(
            `Resignasi tidak ditanggapi: 1 anggota unit ${emp.roleTitle} resmi mengundurkan diri (sisa ${unitCount - 1} orang).`
          );
        } else {
          delete updatedEmployees[msg.slotId];
          autoResignedMessages.push(
            `Resignasi tidak ditanggapi: ${emp.name} (${emp.roleTitle}) resmi keluar dari perusahaan.`
          );
        }
      }
      continue;
    }

    if (msg.status === 'pending') {
      if (
        (msg.kind === 'complaint' || msg.kind === 'conflict') &&
        msg.issueTag !== 'hr_dept_training_proposal'
      ) {
        unresolvedLastMonthSlots.add(msg.slotId);
      }
      // Bersihkan aspirasi lama setiap awal tahun; di bulan lain tahan maks. 2 bulan
      if (
        !isNewYear &&
        newMonth - msg.month <= 1 &&
        (updatedEmployees[msg.slotId] || msg.issueTag === 'hr_dept_training_proposal')
      ) {
        keptPending.push(msg);
      }
    }
  }

  // Slight team shock if someone actually walked out due to unanswered resignation
  if (autoResignedMessages.length > 0) {
    for (const slotId of Object.keys(updatedEmployees)) {
      updatedEmployees[slotId] = applyEmployeeDelta(updatedEmployees[slotId], {
        morale: -2,
        happiness: -3,
        quality: -2,
      });
    }
  }

  const slotIds = Object.keys(updatedEmployees);
  const targetCount = getTargetVoiceCount(slotIds.length);
  if (targetCount === 0) {
    return {
      messages: isNewYear
        ? []
        : [...keptPending, ...previousMessages.filter((m) => m.status === 'resolved').slice(0, 12)],
      updatedEmployees,
      autoResignedMessages,
      summaryNote: isNewYear
        ? 'Awal tahun baru: riwayat & aspirasi tim tahun lalu dibersihkan.'
        : '',
    };
  }

  // Track recent appearances so voices are distributed evenly across ALL employees
  const recentSlotCount: Record<string, number> = {};
  const recentTagCount: Record<string, number> = {};
  const usedTitles = new Set<string>();
  for (const m of previousMessages) {
    recentSlotCount[m.slotId] = (recentSlotCount[m.slotId] ?? 0) + 1;
    recentTagCount[m.issueTag] = (recentTagCount[m.issueTag] ?? 0) + 1;
    usedTitles.add(m.title);
  }

  const sortFairly = (list: Employee[]): Employee[] =>
    shuffle(list).sort((a, b) => (recentSlotCount[a.slotId] ?? 0) - (recentSlotCount[b.slotId] ?? 0));

  const usedSlots = new Set<string>();
  const newMessages: EmployeeVoiceMessage[] = [];
  const makeId = (tag: string, slotId: string, idx: number) =>
    `voice_${newMonth}_${tag}_${slotId}_${Date.now()}_${idx}`;

  const activePendingResignCount = keptPending.filter((m) => m.kind === 'resignation').length;

  // 2. Check for a realistic Resignation Notice (max 1 new per month)
  if (!options?.isInitialSeed && activePendingResignCount < 2 && newMonth >= 2) {
    const resignCandidates = slotIds
      .map((id) => updatedEmployees[id])
      .filter((emp) => {
        const happy = getEmployeeHappiness(emp);
        const amb = getEmployeeAmbition(emp);
        const payRatio = emp.baseSalary / Math.max(1, emp.marketSalary);
        const canNoPromoResign = canRaiseNoPromotionIssue(emp, newMonth, previousMessages);
        return (
          emp.morale < 56 ||
          happy < 54 ||
          (payRatio < 0.87 && emp.tenureMonths >= 2) ||
          (canNoPromoResign && amb >= 70) ||
          unresolvedLastMonthSlots.has(emp.slotId)
        );
      })
      .sort((a, b) => {
        const scoreA =
          a.morale +
          getEmployeeHappiness(a) -
          (unresolvedLastMonthSlots.has(a.slotId) ? 25 : 0);
        const scoreB =
          b.morale +
          getEmployeeHappiness(b) -
          (unresolvedLastMonthSlots.has(b.slotId) ? 25 : 0);
        return scoreA - scoreB;
      });

    if (resignCandidates.length > 0) {
      const emp = resignCandidates[0];
      const payRatio = emp.baseSalary / Math.max(1, emp.marketSalary);
      const roleM = emp.roleMonths ?? emp.tenureMonths;
      const canNoPromoResign = canRaiseNoPromotionIssue(emp, newMonth, previousMessages);
      let issueTag: EmployeeVoiceIssueTag = 'unappreciated';
      let reasonLine =
        'Belakangan saya merasa kontribusi saya kurang mendapat perhatian yang sepadan. Saya mempertimbangkan untuk resign akhir bulan ini.';
      if (payRatio < 0.87) {
        issueTag = 'low_pay';
        reasonLine = `Gaji saya saat ini masih cukup jauh di bawah standar pasar untuk ${emp.roleTitle}. Saya menerima tawaran lain dan berencana resign akhir bulan ini.`;
      } else if (canNoPromoResign) {
        issueTag = 'no_promotion';
        reasonLine = `Sudah ${formatTenureDuration(roleM)} di posisi ${emp.roleTitle} tanpa kejelasan jenjang karier, sehingga saya memutuskan mengajukan resign.`;
      } else if (emp.morale < 54 || getEmployeeHappiness(emp) < 52) {
        issueTag = 'hostility';
        reasonLine =
          'Suasana kerja belakangan sangat menguras energi dan moral saya turun drastis. Saya mengajukan surat resign kecuali ada perbaikan nyata.';
      } else if (unresolvedLastMonthSlots.has(emp.slotId)) {
        issueTag = 'unappreciated';
        reasonLine =
          'Keluhan saya bulan lalu belum mendapat tindak lanjut yang berarti. Saya merasa kurang didengar dan memutuskan mengajukan resign.';
      }

      const desiredSalary = roundTo100k(
        Math.max(emp.marketSalary * 1.05, emp.baseSalary * 1.18)
      );
      const retentionBonusCost = roundTo100k(Math.max(1_500_000, emp.baseSalary * 1.2));

      usedSlots.add(emp.slotId);
      recentTagCount[issueTag] = (recentTagCount[issueTag] ?? 0) + 1;
      updatedEmployees[emp.slotId] = applyEmployeeDelta(emp, {
        morale: -5,
        happiness: -6,
        quality: -4,
      });

      newMessages.push({
        id: makeId('resign', emp.slotId, newMessages.length),
        month: newMonth,
        kind: 'resignation',
        issueTag,
        slotId: emp.slotId,
        employeeName: emp.name,
        employeeNumber: emp.employeeNumber,
        roleTitle: emp.roleTitle,
        department: emp.department,
        title: `Pengajuan Resign: ${emp.name}`,
        message: reasonLine,
        status: 'pending',
        moraleImpact: -5,
        happinessImpact: -6,
        qualityImpact: -4,
        desiredSalary,
        retentionBonusCost,
      });
    }
  }

  // Hitung kuota seimbang antara Pujian/Terima Kasih dan Keluhan/Konflik
  const remainingSlots = Math.max(0, targetCount - newMessages.length);
  const desiredPraise =
    remainingSlots <= 1
      ? remainingSlots
      : Math.max(1, Math.round(remainingSlots * 0.45)); // ~45% pujian, ~55% keluhan/konflik
  const maxIssuesQuota = Math.max(0, remainingSlots - desiredPraise);

  // 3. Workplace Conflicts & Hierarchy Escalations
  // (saling sikut, permusuhan, gosip, usulan PHK/SP bawahan, laporan atasan tidak kompeten)
  const desiredConflicts =
    slotIds.length >= 12 && targetCount >= 15 && maxIssuesQuota >= 6
      ? 4
      : slotIds.length >= 9 && targetCount >= 11 && maxIssuesQuota >= 5
      ? 3
      : slotIds.length >= 6 && targetCount >= 7 && maxIssuesQuota >= 3
      ? 2
      : slotIds.length >= 2 && maxIssuesQuota >= 2 && (options?.isInitialSeed || Math.random() < 0.78)
      ? 1
      : 0;

  let actualConflictsAdded = 0;

  for (let cIdx = 0; cIdx < desiredConflicts; cIdx++) {
    if (newMessages.length >= targetCount) break;
    const available = sortFairly(
      slotIds.filter((id) => !usedSlots.has(id)).map((id) => updatedEmployees[id])
    );
    if (available.length < 2) break;

    type EscalationOption = {
      tag: 'manager_fire_request' | 'manager_sp_request' | 'report_incompetent_boss';
      actor: Employee;
      target: Employee;
    };
    const escalationOptions: EscalationOption[] = [];

    for (const candidate of available) {
      if (isHeadLeadershipRole(candidate.employmentClass)) {
        const subs = getDirectSubordinateEmployees(candidate.slotId, {
          ...state,
          employees: updatedEmployees,
        }).filter((sub) => sub.slotId !== candidate.slotId && !!updatedEmployees[sub.slotId]);
        if (subs.length > 0) {
          const sortedSubs = [...subs].sort(
            (a, b) =>
              a.morale + getEmployeeWorkQuality(a) - (b.morale + getEmployeeWorkQuality(b))
          );
          const targetSub = sortedSubs[0];
          escalationOptions.push({
            tag: 'manager_fire_request',
            actor: candidate,
            target: targetSub,
          });
          escalationOptions.push({
            tag: 'manager_sp_request',
            actor: candidate,
            target: targetSub,
          });
        }
      }
      if (
        candidate.managerId &&
        candidate.managerId !== 'ceo' &&
        updatedEmployees[candidate.managerId]
      ) {
        escalationOptions.push({
          tag: 'report_incompetent_boss',
          actor: candidate,
          target: updatedEmployees[candidate.managerId],
        });
      }
    }

    const useEscalation =
      escalationOptions.length > 0 && (cIdx === 0 || Math.random() < 0.55) && Math.random() < 0.65;

    if (useEscalation) {
      escalationOptions.sort((a, b) => {
        const tagDiff = (recentTagCount[a.tag] ?? 0) - (recentTagCount[b.tag] ?? 0);
        if (tagDiff !== 0) return tagDiff;
        const actorDiff =
          (recentSlotCount[a.actor.slotId] ?? 0) - (recentSlotCount[b.actor.slotId] ?? 0);
        if (actorDiff !== 0) return actorDiff;
        return Math.random() - 0.5;
      });

      const pickEsc = escalationOptions[0];
      const actor = pickEsc.actor;
      const target = pickEsc.target;

      if (pickEsc.tag === 'manager_fire_request') {
        const chosen = pickUnusedTemplate(MANAGER_FIRE_REQUEST_TEMPLATES, usedTitles);
        usedSlots.add(actor.slotId);
        recentTagCount[chosen.tag] = (recentTagCount[chosen.tag] ?? 0) + 1;
        updatedEmployees[actor.slotId] = applyEmployeeDelta(actor, {
          morale: chosen.morale,
          happiness: chosen.happy,
          quality: chosen.quality,
        });
        updatedEmployees[target.slotId] = applyEmployeeDelta(target, {
          morale: -4,
          happiness: -4,
          quality: -2,
        });
        newMessages.push({
          id: makeId(chosen.tag, actor.slotId, newMessages.length),
          month: newMonth,
          kind: 'conflict',
          issueTag: chosen.tag,
          slotId: actor.slotId,
          employeeName: actor.name,
          employeeNumber: actor.employeeNumber,
          roleTitle: actor.roleTitle,
          department: actor.department,
          relatedSlotId: target.slotId,
          relatedName: target.name,
          title: chosen.title,
          message: formatTemplateText(chosen.message, {
            rival: target.name,
            role: actor.roleTitle,
          }),
          status: 'pending',
          moraleImpact: chosen.morale,
          happinessImpact: chosen.happy,
          qualityImpact: chosen.quality,
        });
      } else if (pickEsc.tag === 'manager_sp_request') {
        const chosen = pickUnusedTemplate(MANAGER_SP_REQUEST_TEMPLATES, usedTitles);
        usedSlots.add(actor.slotId);
        recentTagCount[chosen.tag] = (recentTagCount[chosen.tag] ?? 0) + 1;
        updatedEmployees[actor.slotId] = applyEmployeeDelta(actor, {
          morale: chosen.morale,
          happiness: chosen.happy,
          quality: chosen.quality,
        });
        updatedEmployees[target.slotId] = applyEmployeeDelta(target, {
          morale: -3,
          happiness: -3,
          quality: -1,
        });
        newMessages.push({
          id: makeId(chosen.tag, actor.slotId, newMessages.length),
          month: newMonth,
          kind: 'conflict',
          issueTag: chosen.tag,
          slotId: actor.slotId,
          employeeName: actor.name,
          employeeNumber: actor.employeeNumber,
          roleTitle: actor.roleTitle,
          department: actor.department,
          relatedSlotId: target.slotId,
          relatedName: target.name,
          title: chosen.title,
          message: formatTemplateText(chosen.message, {
            rival: target.name,
            role: actor.roleTitle,
          }),
          status: 'pending',
          moraleImpact: chosen.morale,
          happinessImpact: chosen.happy,
          qualityImpact: chosen.quality,
        });
      } else {
        const chosen = pickUnusedTemplate(REPORT_INCOMPETENT_BOSS_TEMPLATES, usedTitles);
        usedSlots.add(actor.slotId);
        recentTagCount[chosen.tag] = (recentTagCount[chosen.tag] ?? 0) + 1;
        updatedEmployees[actor.slotId] = applyEmployeeDelta(actor, {
          morale: chosen.morale,
          happiness: chosen.happy,
          quality: chosen.quality,
        });
        updatedEmployees[target.slotId] = applyEmployeeDelta(target, {
          morale: chosen.rivalMorale,
          happiness: chosen.rivalHappy,
          quality: chosen.rivalQuality,
        });
        newMessages.push({
          id: makeId(chosen.tag, actor.slotId, newMessages.length),
          month: newMonth,
          kind: 'conflict',
          issueTag: chosen.tag,
          slotId: actor.slotId,
          employeeName: actor.name,
          employeeNumber: actor.employeeNumber,
          roleTitle: actor.roleTitle,
          department: actor.department,
          relatedSlotId: target.slotId,
          relatedName: target.name,
          title: chosen.title,
          message: formatTemplateText(chosen.message, {
            rival: target.name,
            role: actor.roleTitle,
          }),
          status: 'pending',
          moraleImpact: chosen.morale,
          happinessImpact: chosen.happy,
          qualityImpact: chosen.quality,
        });
      }
      actualConflictsAdded += 1;
      continue;
    }

    const actor = available[0];
    const rivalPool = available.filter((e) => e.slotId !== actor.slotId);
    const sameDeptRival = rivalPool.find((e) => e.department === actor.department);
    const sameTierRival = rivalPool.find((e) => Math.abs(e.tier - actor.tier) <= 1);
    const rival = sameDeptRival ?? sameTierRival ?? pickRandom(rivalPool);

    const chosen = pickUnusedTemplate(CONFLICT_TEMPLATES, usedTitles);
    usedSlots.add(actor.slotId);
    recentTagCount[chosen.tag] = (recentTagCount[chosen.tag] ?? 0) + 1;
    updatedEmployees[actor.slotId] = applyEmployeeDelta(actor, {
      morale: chosen.morale,
      happiness: chosen.happy,
      quality: chosen.quality,
    });
    updatedEmployees[rival.slotId] = applyEmployeeDelta(rival, {
      morale: chosen.rivalMorale,
      happiness: chosen.rivalHappy,
      quality: chosen.rivalQuality,
    });

    newMessages.push({
      id: makeId(chosen.tag, actor.slotId, newMessages.length),
      month: newMonth,
      kind: 'conflict',
      issueTag: chosen.tag,
      slotId: actor.slotId,
      employeeName: actor.name,
      employeeNumber: actor.employeeNumber,
      roleTitle: actor.roleTitle,
      department: actor.department,
      relatedSlotId: rival.slotId,
      relatedName: rival.name,
      title: chosen.title,
      message: formatTemplateText(chosen.message, { rival: rival.name }),
      status: 'pending',
      moraleImpact: chosen.morale,
      happinessImpact: chosen.happy,
      qualityImpact: chosen.quality,
    });
    actualConflictsAdded += 1;
  }

  // 4. Complaints (distribusi merata antar kategori & antar karyawan)
  const desiredComplaints = Math.max(0, maxIssuesQuota - actualConflictsAdded);
  let addedComplaints = 0;

  const complaintPool = sortFairly(
    slotIds.filter((id) => !usedSlots.has(id)).map((id) => updatedEmployees[id])
  );

  for (const emp of complaintPool) {
    if (addedComplaints >= desiredComplaints || newMessages.length >= targetCount) break;
    const roleM = emp.roleMonths ?? emp.tenureMonths;
    const payRatio = emp.baseSalary / Math.max(1, emp.marketSalary);
    const subInfo = getMissingSubordinateInfo(emp, state, updatedEmployees);
    const currLevel = getEmployeeCareerLevel(emp);
    const levelBand = getCareerLevelBand(emp.employmentClass);
    const currPoints = getEmployeeLevelPoints(emp);
    const reqPoints = getRequiredLevelPoints(currLevel);
    const isLevelReadyOrForgotten =
      currLevel < levelBand.max &&
      (currPoints >= reqPoints ||
        (roleM >= 4 && currPoints >= reqPoints * 0.55) ||
        (emp.tenureMonths >= 6 && currLevel === levelBand.min));
    const canRequestEducation =
      !emp.activeTraining && EDUCATION_RANK[emp.education] < EDUCATION_RANK.S3;
    const canRequestTraining = !emp.activeTraining && emp.tenureMonths >= 1;

    const eligibleTagPools: Array<{
      tag: VoiceComplaintTemplate['tag'];
      pool: VoiceComplaintTemplate[];
    }> = [];

    if (subInfo.isShortStaffed) {
      eligibleTagPools.push({
        tag: 'missing_subordinate',
        pool: MISSING_SUBORDINATE_TEMPLATES,
      });
    }
    if (isLevelReadyOrForgotten) {
      eligibleTagPools.push({
        tag: 'forgotten_level',
        pool: FORGOTTEN_LEVEL_TEMPLATES,
      });
    }
    if (canRequestEducation) {
      eligibleTagPools.push({
        tag: 'needs_education',
        pool: NEEDS_EDUCATION_TEMPLATES,
      });
    }
    if (canRequestTraining) {
      eligibleTagPools.push({
        tag: 'needs_training',
        pool: NEEDS_TRAINING_TEMPLATES,
      });
    }
    if (canRaiseNoPromotionIssue(emp, newMonth, previousMessages)) {
      eligibleTagPools.push({
        tag: 'no_promotion',
        pool: NO_PROMOTION_TEMPLATES,
      });
    }
    if (payRatio < 0.98) {
      eligibleTagPools.push({
        tag: 'low_pay',
        pool: LOW_PAY_TEMPLATES,
      });
    }
    // Beban kerja & kurang dihargai selalu relevan sebagai variasi keluhan realistis
    eligibleTagPools.push({
      tag: 'burnout',
      pool: BURNOUT_TEMPLATES,
    });
    eligibleTagPools.push({
      tag: 'unappreciated',
      pool: UNAPPRECIATED_TEMPLATES,
    });

    // Pilih kategori yang paling jarang muncul agar distribusi merata
    eligibleTagPools.sort((a, b) => {
      const diff = (recentTagCount[a.tag] ?? 0) - (recentTagCount[b.tag] ?? 0);
      if (diff !== 0) return diff;
      return Math.random() - 0.5;
    });

    const chosenGroup = eligibleTagPools[0];
    if (!chosenGroup) continue;
    const picked = pickUnusedTemplate(chosenGroup.pool, usedTitles);

    usedSlots.add(emp.slotId);
    recentTagCount[picked.tag] = (recentTagCount[picked.tag] ?? 0) + 1;
    updatedEmployees[emp.slotId] = applyEmployeeDelta(emp, {
      morale: picked.morale,
      happiness: picked.happy,
      ambition: picked.ambition,
      quality: picked.quality,
    });

    newMessages.push({
      id: makeId(picked.tag, emp.slotId, newMessages.length),
      month: newMonth,
      kind: 'complaint',
      issueTag: picked.tag,
      slotId: emp.slotId,
      employeeName: emp.name,
      employeeNumber: emp.employeeNumber,
      roleTitle: emp.roleTitle,
      department: emp.department,
      title: picked.title,
      message: formatTemplateText(picked.message, {
        role: emp.roleTitle,
        duration: formatTenureDuration(roleM),
        missingCount: subInfo.emptyChildSlots,
        education: EDUCATION_LABELS[emp.education] ?? emp.education,
        level: `Lv. ${currLevel}`,
      }),
      status: 'pending',
      moraleImpact: picked.morale,
      happinessImpact: picked.happy,
      ambitionImpact: picked.ambition,
      qualityImpact: picked.quality,
    });
    addedComplaints += 1;
  }

  // 5. Praise / Terima Kasih (distribusi merata antar kategori & karyawan yang belum dapat giliran)
  const praisePool = sortFairly(
    slotIds.filter((id) => !usedSlots.has(id)).map((id) => updatedEmployees[id])
  );

  for (const emp of praisePool) {
    if (newMessages.length >= targetCount) break;
    const payRatio = emp.baseSalary / Math.max(1, emp.marketSalary);
    const recentPromo = Boolean(emp.lastPromotedMonth && newMonth - emp.lastPromotedMonth <= 2);

    const praiseCandidates: Array<{
      tag: VoicePraiseTemplate['tag'];
      pool: VoicePraiseTemplate[];
    }> = [
      {
        tag: 'leadership',
        pool: PRAISE_TEMPLATES.filter((t) => t.tag === 'leadership'),
      },
      {
        tag: 'teamwork',
        pool: PRAISE_TEMPLATES.filter((t) => t.tag === 'teamwork'),
      },
    ];
    if (recentPromo || emp.activeTraining || emp.tenureMonths >= 2) {
      praiseCandidates.push({
        tag: 'growth',
        pool: PRAISE_TEMPLATES.filter((t) => t.tag === 'growth'),
      });
    }
    if (payRatio >= 0.96) {
      praiseCandidates.push({
        tag: 'compensation',
        pool: PRAISE_TEMPLATES.filter((t) => t.tag === 'compensation'),
      });
    }

    praiseCandidates.sort((a, b) => {
      const diff = (recentTagCount[a.tag] ?? 0) - (recentTagCount[b.tag] ?? 0);
      if (diff !== 0) return diff;
      return Math.random() - 0.5;
    });

    const chosenGroup = praiseCandidates[0];
    const picked = pickUnusedTemplate(chosenGroup.pool, usedTitles);

    usedSlots.add(emp.slotId);
    recentTagCount[picked.tag] = (recentTagCount[picked.tag] ?? 0) + 1;
    newMessages.push({
      id: makeId(picked.tag, emp.slotId, newMessages.length),
      month: newMonth,
      kind: 'praise',
      issueTag: picked.tag,
      slotId: emp.slotId,
      employeeName: emp.name,
      employeeNumber: emp.employeeNumber,
      roleTitle: emp.roleTitle,
      department: emp.department,
      title: picked.title,
      message: formatTemplateText(picked.message, {
        role: emp.roleTitle,
        duration: formatTenureDuration(emp.tenureMonths),
      }),
      status: 'pending',
    });
  }

  // 6. Laporan Head HR untuk karyawan dengan ROI di bawah 1.2x (maks 3 terendah per bulan)
  const hrHeadEmp =
    updatedEmployees['head_hr'] ??
    Object.values(updatedEmployees).find((e) => e.department === 'hr');
  const roiAuditState: CompanyState = { ...state, employees: updatedEmployees };
  const lowRoiEntries = Object.values(updatedEmployees)
    .filter((emp) => emp.slotId !== hrHeadEmp?.slotId || Object.keys(updatedEmployees).length === 1)
    .map((emp) => ({
      emp,
      metrics: computeEmployeeRoiMetrics(emp, roiAuditState),
    }))
    .filter((entry) => entry.metrics.roiRatio < LOW_ROI_THRESHOLD)
    .sort((a, b) => a.metrics.roiRatio - b.metrics.roiRatio);

  const alreadyReportedLowRoi = new Set(
    keptPending.filter((m) => m.issueTag === 'low_roi_hr_report').map((m) => m.slotId)
  );
  let hrReportsAdded = 0;
  for (const { emp, metrics } of lowRoiEntries) {
    if (hrReportsAdded >= 3) break;
    if (alreadyReportedLowRoi.has(emp.slotId)) continue;
    const severityText =
      metrics.roiRatio < 1.0
        ? 'Kritis (Output di bawah biaya gaji)'
        : 'Di bawah target sehat (< 1.2x)';
    const reporterLabel = hrHeadEmp
      ? `Head HR (${hrHeadEmp.name})`
      : 'Audit SDM (Belum ada Head HR)';
    newMessages.push({
      id: makeId('low_roi_hr', emp.slotId, newMessages.length),
      month: newMonth,
      kind: 'complaint',
      issueTag: 'low_roi_hr_report',
      slotId: emp.slotId,
      employeeName: emp.name,
      employeeNumber: emp.employeeNumber,
      roleTitle: emp.roleTitle,
      department: emp.department,
      relatedSlotId: hrHeadEmp?.slotId,
      relatedName: reporterLabel,
      title: `Laporan HR: ROI ${emp.name} ${metrics.roiRatio.toFixed(2)}x (${severityText})`,
      message: `Output ${formatCompactIDR(metrics.outputPerPerson)}/bln vs biaya total ${formatCompactIDR(
        metrics.totalCompPerPerson
      )}/bln. Penyebab: ${metrics.causes.join('; ')}. Opsi: ${metrics.recommendations.join(' · ')}.`,
      status: 'pending',
    });
    hrReportsAdded += 1;
  }

  // 7. Pengajuan training tahunan per departemen oleh HR Dept. Head (bergiliran setiap bulan, 1x/tahun per departemen)
  if (!options?.isInitialSeed) {
    const monthRotation = HR_DEPT_TRAINING_ROTATION[(newMonth - 1) % 12];
    if (monthRotation) {
      const hasPendingSameDept = keptPending.some(
        (m) =>
          m.issueTag === 'hr_dept_training_proposal' &&
          m.proposedDepartment === monthRotation.department
      );
      const program = getTrainingProgramById(monthRotation.programId);
      const eligibleTargets = getDeptTrainingProposalTargets(
        roiAuditState,
        monthRotation.department
      );
      if (!hasPendingSameDept && program && eligibleTargets.length > 0) {
        const hrName = hrHeadEmp ? hrHeadEmp.name : 'Plt. HR Dept. Head';
        const totalCost = program.cost * eligibleTargets.length;
        newMessages.push({
          id: makeId('hr_dept_training', monthRotation.department, newMessages.length),
          month: newMonth,
          kind: 'complaint',
          issueTag: 'hr_dept_training_proposal',
          slotId: hrHeadEmp?.slotId ?? 'hr_dept_head_system',
          employeeName: hrName,
          employeeNumber: hrHeadEmp?.employeeNumber,
          roleTitle: hrHeadEmp?.roleTitle ?? 'HR Dept. Head',
          department: monthRotation.department,
          relatedSlotId: hrHeadEmp?.slotId,
          relatedName: hrHeadEmp
            ? `HR Dept. Head (${hrHeadEmp.name})`
            : 'Plt. HR Dept. Head (Posisi Kosong)',
          proposedProgramId: program.id,
          proposedDepartment: monthRotation.department,
          proposedSlotIds: eligibleTargets.map((t) => t.slotId),
          proposedTotalCost: totalCost,
          title: `Usulan Training Tahunan ${monthRotation.label} · ${hrName}`,
          message: `Sebagai ${
            hrHeadEmp ? `HR Dept. Head (${hrHeadEmp.name})` : 'Plt. HR Dept. Head'
          }, saya mengajukan ${program.title} (${program.durationMonths} bulan) untuk seluruh ${
            eligibleTargets.length
          } karyawan Section Head ke bawah di departemen ${
            monthRotation.label
          } sesuai jadwal rotasi tahunan. Estimasi biaya ${formatCompactIDR(
            totalCost
          )} (${formatCompactIDR(program.cost)}/orang).`,
          status: 'pending',
        });
      }
    }
  }

  const resolvedHistory = isNewYear
    ? []
    : previousMessages.filter((m) => m.status === 'resolved').slice(0, 20);

  const summaryParts: string[] = [];
  const cResign = newMessages.filter((m) => m.kind === 'resignation').length;
  const cHrRoi = newMessages.filter((m) => m.issueTag === 'low_roi_hr_report').length;
  const cHrTrain = newMessages.filter((m) => m.issueTag === 'hr_dept_training_proposal').length;
  const cIssue = newMessages.filter(
    (m) =>
      (m.kind === 'complaint' || m.kind === 'conflict') &&
      m.issueTag !== 'low_roi_hr_report' &&
      m.issueTag !== 'hr_dept_training_proposal'
  ).length;
  const cPraise = newMessages.filter((m) => m.kind === 'praise').length;
  if (cResign > 0) summaryParts.push(`${cResign} pengajuan resign`);
  if (cHrTrain > 0) summaryParts.push(`${cHrTrain} usulan training HR`);
  if (cHrRoi > 0) summaryParts.push(`${cHrRoi} laporan HR (ROI < 1.2x)`);
  if (cIssue > 0) summaryParts.push(`${cIssue} keluhan/konflik`);
  if (cPraise > 0) summaryParts.push(`${cPraise} pujian`);

  const yearResetPrefix = isNewYear
    ? 'Awal tahun baru: riwayat & aspirasi tim tahun lalu dibersihkan. '
    : '';

  return {
    messages: [...newMessages, ...keptPending, ...resolvedHistory].slice(0, 60),
    updatedEmployees,
    autoResignedMessages,
    summaryNote:
      summaryParts.length > 0
        ? `${yearResetPrefix}Aspirasi tim baru: ${summaryParts.join(', ')}.`
        : yearResetPrefix.trim(),
  };
}
