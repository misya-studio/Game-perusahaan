import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Flame,
  GraduationCap,
  HeartHandshake,
  Mic2,
  Search,
  Smile,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  ActivitiesSubView,
  ActivityCategory,
  ActiveTrainingAssignment,
  CompanyState,
  CompetitionResultRecord,
  DepartmentId,
  DeptSkillKey,
  DeviceMode,
  EducationLevel,
  EmployeeDeptSkills,
  EmploymentClass,
  MonthlyActivity,
  PersonalPerk,
  TrainingProgram,
} from '../types/game';
import { MONTHLY_ACTIVITIES, TRAINING_PROGRAMS } from '../data/orgTemplates';
import { AvatarBadge } from './AvatarBadge';
import { CompetitionPanel } from './CompetitionPanel';
import {
  DEPT_SKILL_BY_KEY,
  DEPT_SKILL_META,
  EDUCATION_LABELS,
  EDUCATION_RANK,
  SKILL_META,
  computeEffectiveDeptSkills,
  computeOverallEffectiveSkill,
  createEmptyDeptSkills,
  formatCompactIDR,
  formatEmployeeNumber,
  formatGameMonth,
  formatMajorDisplay,
  formatTenureDuration,
  getCareerLevelBand,
  getMoraleDescriptor,
  getQualityDescriptor,
} from '../utils/formatters';
import {
  MonthlyProjection,
  getActivityCost,
  getEmployeeCareerLevel,
  getEmployeeEffectiveDeptSkills,
  getEmployeeEffectiveOverallSkill,
  getEmployeeLevelPoints,
  getEmployeeUnitCount,
  getMaxActivitiesPerMonth,
  getRequiredLevelPoints,
} from '../utils/simulation';

interface MonthlyActivitiesPanelProps {
  state: CompanyState;
  projection: MonthlyProjection;
  deviceMode: DeviceMode;
  subTab: ActivitiesSubView;
  selectedAssigneeId: string;
  lastCompetitionResult: CompetitionResultRecord | null;
  onChangeSubTab: (tab: ActivitiesSubView) => void;
  onChangeAssignee: (slotId: string) => void;
  onRunActivity: (activity: MonthlyActivity, participantSlotIds: string[]) => void;
  onStartProgram: (assigneeSlotIds: string[], programId: string) => void;
  onRunCompetition: (competitionId: string, participantSlotIds: string[]) => void;
}

type ProgramFilterOption = 'all' | 'education' | 'training_dept' | 'training_head';

const CATEGORY_LABELS: Record<ActivityCategory, string> = {
  training: 'Pelatihan',
  gathering: 'Gathering',
  conference: 'Conference',
  wellbeing: 'Mentoring & Apresiasi',
};

const CATEGORY_TABS: { id: 'all' | ActivityCategory; label: string }[] = [
  { id: 'all', label: 'Semua Kegiatan' },
  { id: 'training', label: 'Pelatihan' },
  { id: 'gathering', label: 'Gathering' },
  { id: 'conference', label: 'Conference' },
  { id: 'wellbeing', label: 'Apresiasi' },
];

const DEPT_PROGRAM_COUNT = TRAINING_PROGRAMS.filter((p) => Boolean(p.targetDeptSkill)).length;
const HEAD_PROGRAM_COUNT = TRAINING_PROGRAMS.filter(
  (p) => p.category === 'training' && !p.targetDeptSkill
).length;

const PROGRAM_FILTER_TABS: { id: ProgramFilterOption; label: string }[] = [
  { id: 'all', label: 'Semua Program' },
  { id: 'training_dept', label: `Departemen (${DEPT_PROGRAM_COUNT})` },
  { id: 'training_head', label: `Persiapan Head (${HEAD_PROGRAM_COUNT})` },
  { id: 'education', label: 'Pendidikan Formal' },
];

const PROGRAM_POSITION_FILTERS: { id: 'all' | EmploymentClass; label: string }[] = [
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

const EMPLOYEE_POSITION_FILTERS = PROGRAM_POSITION_FILTERS.filter(
  (opt) => opt.id !== 'executive'
);

interface AssigneeProfile {
  slotId: string;
  employeeNumber?: number;
  name: string;
  roleTitle: string;
  employmentClass: EmploymentClass;
  initials: string;
  avatarId?: string;
  avatarUrl?: string;
  department: DepartmentId;
  education: EducationLevel;
  major: string;
  effectiveSkill: number;
  deptSkills: EmployeeDeptSkills;
  perks: PersonalPerk[];
  activeTraining: ActiveTrainingAssignment | null;
  tenureMonths: number;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CE';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function formatRewardPerkEffects(
  perk: Omit<PersonalPerk, 'acquiredMonth' | 'sourceLabel'>
): string {
  const parts: string[] = [];
  for (const meta of SKILL_META) {
    const val = perk.skillBonuses[meta.key];
    if (val) parts.push(`+${val} ${meta.shortLabel}`);
  }
  if (perk.deptSkillBonuses) {
    for (const meta of DEPT_SKILL_META) {
      const val = perk.deptSkillBonuses[meta.key];
      if (val) parts.push(`+${val} ${meta.shortLabel}`);
    }
  }
  if (perk.qualityBonus) parts.push(`+${perk.qualityBonus}% Kualitas`);
  if (perk.ambitionBonus) parts.push(`+${perk.ambitionBonus}% Ambisi`);
  if (perk.productivityBonusPct) parts.push(`+${perk.productivityBonusPct}% Output`);
  return parts.join(' · ');
}

export const MonthlyActivitiesPanel: React.FC<MonthlyActivitiesPanelProps> = ({
  state,
  projection,
  deviceMode,
  subTab,
  selectedAssigneeId,
  lastCompetitionResult,
  onChangeSubTab,
  onChangeAssignee,
  onRunActivity,
  onStartProgram,
  onRunCompetition,
}) => {
  const [filter, setFilter] = useState<'all' | ActivityCategory>('all');
  const [programFilter, setProgramFilter] = useState<ProgramFilterOption>('all');
  const [expandedActivityId, setExpandedActivityId] = useState<string | null>(null);
  const [expandedProgramId, setExpandedProgramId] = useState<string | null>(null);

  // Pop-up modal state for Kegiatan Bulanan
  const [pendingActivity, setPendingActivity] = useState<MonthlyActivity | null>(null);
  const [modalParticipantIds, setModalParticipantIds] = useState<string[]>([]);
  const [modalSearch, setModalSearch] = useState('');
  const [modalRoleFilter, setModalRoleFilter] = useState<'all' | EmploymentClass>('all');

  // Pop-up modal state for Pendidikan & Training (Multi-select checklist)
  const [pendingProgram, setPendingProgram] = useState<TrainingProgram | null>(null);
  const [programParticipantIds, setProgramParticipantIds] = useState<string[]>([]);
  const [programModalSearch, setProgramModalSearch] = useState('');
  const [programRoleFilter, setProgramRoleFilter] = useState<'all' | EmploymentClass>('all');

  const doneIds = state.activitiesDoneThisMonth ?? [];
  const maxActivities = getMaxActivitiesPerMonth(state.companyLevel);
  const remainingSlots = Math.max(0, maxActivities - doneIds.length);

  const sortedEmployees = Object.values(state.employees).sort(
    (a, b) => (a.employeeNumber ?? 9999) - (b.employeeNumber ?? 9999)
  );

  const validModalParticipantIds = modalParticipantIds.filter((id) =>
    Boolean(state.employees[id])
  );
  const modalParticipantHeadcount = validModalParticipantIds.reduce(
    (sum, id) => sum + getEmployeeUnitCount(state.employees[id]),
    0
  );

  const openActivityModal = (act: MonthlyActivity) => {
    setPendingActivity(act);
    setModalParticipantIds([]);
    setModalSearch('');
    setModalRoleFilter('all');
  };

  const toggleModalParticipant = (slotId: string) => {
    setModalParticipantIds((prev) =>
      prev.includes(slotId) ? prev.filter((id) => id !== slotId) : [...prev, slotId]
    );
  };

  const openProgramModal = (program: TrainingProgram) => {
    setPendingProgram(program);
    setProgramModalSearch('');
    setProgramRoleFilter('all');
    setProgramParticipantIds([]);
  };

  const toggleProgramParticipant = (slotId: string) => {
    setProgramParticipantIds((prev) =>
      prev.includes(slotId) ? prev.filter((id) => id !== slotId) : [...prev, slotId]
    );
  };

  const visibleActivities = MONTHLY_ACTIVITIES.filter(
    (act) => filter === 'all' || act.category === filter
  );

  const qualityDesc = getQualityDescriptor(projection.avgQuality);
  const moraleDesc = getMoraleDescriptor(projection.avgMorale);

  const assignees: AssigneeProfile[] = [
    {
      slotId: 'ceo',
      name: state.ceoName,
      roleTitle: 'CEO / Direktur Utama',
      employmentClass: 'executive',
      initials: getInitials(state.ceoName),
      avatarId: state.ceoAvatarId,
      avatarUrl: state.ceoAvatar,
      department: 'executive',
      education: state.ceoEducation,
      major: state.ceoMajor ?? 'Manajemen Bisnis',
      effectiveSkill: computeOverallEffectiveSkill(state.ceoSkills, state.ceoSpecialPerks),
      deptSkills: computeEffectiveDeptSkills(
        state.ceoDeptSkills ?? createEmptyDeptSkills(60),
        state.ceoSpecialPerks
      ),
      perks: state.ceoSpecialPerks ?? [],
      activeTraining: state.ceoActiveTraining ?? null,
      tenureMonths: state.month,
    },
    ...sortedEmployees.map((emp) => ({
      slotId: emp.slotId,
      employeeNumber: emp.employeeNumber,
      name: emp.name,
      roleTitle: emp.roleTitle,
      employmentClass: emp.employmentClass,
      initials: emp.initials,
      avatarId: emp.avatarId,
      avatarUrl: emp.avatarUrl,
      department: emp.department,
      education: emp.education,
      major: emp.major ?? '',
      effectiveSkill: getEmployeeEffectiveOverallSkill(emp),
      deptSkills: getEmployeeEffectiveDeptSkills(emp),
      perks: emp.specialPerks ?? [],
      activeTraining: emp.activeTraining ?? null,
      tenureMonths: emp.tenureMonths,
    })),
  ];

  const activeEnrollments = assignees.filter((person) => person.activeTraining !== null);
  const selectedAssignee =
    assignees.find((person) => person.slotId === selectedAssigneeId) ?? assignees[0];

  const visiblePrograms = TRAINING_PROGRAMS.filter((prog) => {
    if (programFilter === 'all') return true;
    if (programFilter === 'education') return prog.category === 'education';
    if (programFilter === 'training_dept') return Boolean(prog.targetDeptSkill);
    return prog.category === 'training' && !prog.targetDeptSkill;
  });

  const renderCategoryIcon = (cat: ActivityCategory) => {
    if (cat === 'training') return <BookOpen className="w-4 h-4 text-sky-700" />;
    if (cat === 'gathering') return <Smile className="w-4 h-4 text-emerald-700" />;
    if (cat === 'conference') return <Mic2 className="w-4 h-4 text-indigo-700" />;
    return <HeartHandshake className="w-4 h-4 text-amber-700" />;
  };

  const getProgramPersonEligibility = (program: TrainingProgram, assignee: AssigneeProfile) => {
    if (assignee.activeTraining) {
      return {
        canSelect: false,
        statusLabel: 'Sedang Belajar',
        reason: `Masih menjalani ${assignee.activeTraining.programTitle} (sisa ${assignee.activeTraining.remainingMonths} bln).`,
      };
    }

    if (
      program.allowedCurrentEducation &&
      !program.allowedCurrentEducation.includes(assignee.education)
    ) {
      if (
        program.targetEducation &&
        EDUCATION_RANK[assignee.education] >= EDUCATION_RANK[program.targetEducation]
      ) {
        return {
          canSelect: false,
          statusLabel: `Sudah ${EDUCATION_LABELS[assignee.education]}`,
          reason: `Pendidikan sudah ${EDUCATION_LABELS[assignee.education]}.`,
        };
      }
      const reqList = program.allowedCurrentEducation.map((e) => EDUCATION_LABELS[e]).join(' / ');
      return {
        canSelect: false,
        statusLabel: `Khusus ${reqList}`,
        reason: `Butuh pendidikan ${reqList} (saat ini ${EDUCATION_LABELS[assignee.education]}).`,
      };
    }

    return {
      canSelect: true,
      statusLabel: 'Memenuhi',
      reason: null,
    };
  };

  const filteredModalEmployees = sortedEmployees.filter((emp) => {
    if (modalRoleFilter !== 'all' && emp.employmentClass !== modalRoleFilter) return false;
    if (!modalSearch.trim()) return true;
    const q = modalSearch.toLowerCase();
    return (
      emp.name.toLowerCase().includes(q) ||
      emp.roleTitle.toLowerCase().includes(q) ||
      formatEmployeeNumber(emp.employeeNumber).toLowerCase().includes(q)
    );
  });

  const filteredProgramAssignees = assignees.filter((person) => {
    if (programRoleFilter !== 'all' && person.employmentClass !== programRoleFilter) return false;
    if (!programModalSearch.trim()) return true;
    const q = programModalSearch.toLowerCase();
    const numStr = person.employeeNumber
      ? formatEmployeeNumber(person.employeeNumber).toLowerCase()
      : '';
    return (
      person.name.toLowerCase().includes(q) ||
      person.roleTitle.toLowerCase().includes(q) ||
      person.major.toLowerCase().includes(q) ||
      numStr.includes(q)
    );
  });

  const pendingActivityCost = pendingActivity
    ? validModalParticipantIds.length > 0
      ? getActivityCost(pendingActivity, modalParticipantHeadcount)
      : 0
    : 0;
  const canConfirmActivity =
    Boolean(pendingActivity) &&
    validModalParticipantIds.length > 0 &&
    state.cash >= pendingActivityCost;

  const eligibleProgramIds = pendingProgram
    ? assignees
        .filter((person) => getProgramPersonEligibility(pendingProgram, person).canSelect)
        .map((person) => person.slotId)
    : [];
  const filteredEligibleProgramIds = pendingProgram
    ? filteredProgramAssignees
        .filter((person) => getProgramPersonEligibility(pendingProgram, person).canSelect)
        .map((person) => person.slotId)
    : [];
  const validProgramParticipantIds = pendingProgram
    ? programParticipantIds.filter((id) => eligibleProgramIds.includes(id))
    : [];
  const totalProgramBatchCost = pendingProgram
    ? pendingProgram.cost * validProgramParticipantIds.length
    : 0;
  const canConfirmProgram =
    Boolean(pendingProgram) &&
    validProgramParticipantIds.length > 0 &&
    state.cash >= totalProgramBatchCost;

  void selectedAssignee;
  void onChangeAssignee;

  return (
    <div
      className={`flex-1 overflow-y-auto bg-[#F3F5F4] p-4 sm:p-6 ${
        deviceMode === 'hp' ? 'pb-20' : ''
      }`}
    >
      <div className="max-w-6xl mx-auto space-y-5">
        {/* Header + Mode Switcher */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${
                subTab === 'team'
                  ? 'bg-sky-50 border-sky-200 text-sky-700'
                  : subTab === 'program'
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                  : 'bg-amber-50 border-amber-200 text-amber-700'
              }`}
            >
              {subTab === 'team' ? (
                <Sparkles className="w-5 h-5" />
              ) : subTab === 'program' ? (
                <GraduationCap className="w-5 h-5" />
              ) : (
                <Trophy className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                {subTab === 'team'
                  ? `Kegiatan Bulanan Tim · ${formatGameMonth(state.month)}`
                  : subTab === 'program'
                  ? `Program Pendidikan & Training · ${formatGameMonth(state.month)}`
                  : `Kompetisi Industri (3 Wakil) · ${formatGameMonth(state.month)}`}
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                {subTab === 'team'
                  ? 'Pilih kegiatan bulanan lalu tentukan peserta yang ikut untuk menaikkan poin level, skill, rasa happy, ambisi, dan kualitas kerja.'
                  : subTab === 'program'
                  ? 'Pilih program pendidikan formal atau sertifikasi multi-bulan, lalu tugaskan ke CEO atau karyawan untuk menaikkan kompetensi, gelar, dan meraih Special Skill/Item.'
                  : 'Kirim 3 perwakilan karyawan terbaik untuk bersaing memperebutkan poin level, skill, hadiah kas, serta Special Skill permanen.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg shrink-0 w-full md:w-auto">
            <button
              type="button"
              onClick={() => onChangeSubTab('team')}
              className={`flex-1 md:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                subTab === 'team'
                  ? 'bg-sky-700 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Kegiatan Bulanan
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  subTab === 'team' ? 'text-sky-100' : 'text-slate-500'
                }`}
              >
                {remainingSlots}/{maxActivities}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onChangeSubTab('program')}
              className={`flex-1 md:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                subTab === 'program'
                  ? 'bg-indigo-700 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Pendidikan &amp; Training
              {activeEnrollments.length > 0 && (
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    subTab === 'program' ? 'text-indigo-100' : 'text-indigo-700'
                  }`}
                >
                  {activeEnrollments.length} aktif
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onChangeSubTab('competition')}
              className={`flex-1 md:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                subTab === 'competition'
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              Kompetisi (3 Wakil)
            </button>
          </div>
        </div>

        {/* Company Vitals Strip: Happy, Ambition, Quality, Morale */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 flex items-center gap-1">
                <Smile className="w-3.5 h-3.5 text-emerald-700" />
                Rasa Happy Tim
              </span>
              <span className="font-mono font-bold tabular-nums text-slate-900">
                {projection.avgHappiness}%
              </span>
            </div>
            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  projection.avgHappiness >= 70
                    ? 'bg-emerald-600'
                    : projection.avgHappiness >= 45
                    ? 'bg-amber-500'
                    : 'bg-red-600'
                }`}
                style={{ width: `${projection.avgHappiness}%` }}
              />
            </div>
            <span className="text-[11px] text-slate-500 block">
              {projection.avgHappiness >= 75
                ? 'Suasana kerja positif'
                : projection.avgHappiness >= 50
                ? 'Perlu sesi gathering'
                : 'Stres kerja tinggi'}
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-indigo-700" />
                Ambisi Kerja
              </span>
              <span className="font-mono font-bold tabular-nums text-slate-900">
                {projection.avgAmbition}%
              </span>
            </div>
            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  projection.avgAmbition >= 70
                    ? 'bg-indigo-600'
                    : projection.avgAmbition >= 45
                    ? 'bg-amber-500'
                    : 'bg-red-600'
                }`}
                style={{ width: `${projection.avgAmbition}%` }}
              />
            </div>
            <span className="text-[11px] text-slate-500 block">
              {projection.avgAmbition >= 75
                ? 'Berorientasi target'
                : projection.avgAmbition >= 50
                ? 'Dorongan standar'
                : 'Motivasi karier lesu'}
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-sky-700" />
                Kualitas Kerja
              </span>
              <span className={`font-mono font-bold tabular-nums ${qualityDesc.textClass}`}>
                {projection.avgQuality}%
              </span>
            </div>
            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${qualityDesc.barClass}`}
                style={{ width: `${projection.avgQuality}%` }}
              />
            </div>
            <span className={`text-[11px] block ${qualityDesc.textClass}`}>
              {qualityDesc.label} · Pengaruhi omzet
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">Moral Kerja</span>
              <span className={`font-mono font-bold tabular-nums ${moraleDesc.textClass}`}>
                {projection.avgMorale}%
              </span>
            </div>
            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${moraleDesc.barClass}`}
                style={{ width: `${projection.avgMorale}%` }}
              />
            </div>
            <span className={`text-[11px] block ${moraleDesc.textClass}`}>
              {moraleDesc.label} · {projection.headcount} karyawan
            </span>
          </div>
        </div>

        {subTab === 'competition' ? (
          <CompetitionPanel
            state={state}
            deviceMode={deviceMode}
            lastResult={lastCompetitionResult}
            onRunCompetition={onRunCompetition}
          />
        ) : subTab === 'team' ? (
          <>
            {/* Category Filters */}
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg overflow-x-auto w-full sm:w-fit">
                {CATEGORY_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                      filter === tab.id
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <span className="text-xs text-slate-600 font-medium tabular-nums">
                Kuota kegiatan bulan ini:{' '}
                <strong className={remainingSlots > 0 ? 'text-emerald-700' : 'text-slate-500'}>
                  {remainingSlots} dari {maxActivities} tersisa
                </strong>
              </span>
            </div>

            {/* Minimalist Click-to-Expand Activity List */}
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
              {visibleActivities.map((act) => {
                const alreadyDone = doneIds.includes(act.id);
                const minCost = getActivityCost(act, 1);
                const canOpen = !alreadyDone && remainingSlots > 0 && sortedEmployees.length > 0;
                const isExpanded = expandedActivityId === act.id;

                const skillBoostText = act.skillBoost
                  ? act.skillBoost.keys
                      .map(
                        (k) =>
                          `+${act.skillBoost!.amount} ${
                            SKILL_META.find((m) => m.key === k)?.shortLabel ?? k
                          }`
                      )
                      .join(' · ')
                  : null;

                return (
                  <div key={act.id}>
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() =>
                        setExpandedActivityId((prev) => (prev === act.id ? null : act.id))
                      }
                      className={`w-full text-left px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        isExpanded ? 'bg-slate-50/90' : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0">
                          {renderCategoryIcon(act.category)}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-display font-bold text-sm text-slate-900 truncate">
                            {act.title}
                          </h3>
                          <p className="text-[11px] text-slate-500 truncate tabular-nums">
                            {CATEGORY_LABELS[act.category]} · +{formatCompactIDR(act.perHeadCost)}/org
                            {alreadyDone ? ' · Selesai bulan ini' : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right tabular-nums">
                          <span className="font-mono text-xs sm:text-sm font-bold text-slate-900 block">
                            {formatCompactIDR(minCost)}
                          </span>
                          <span className="text-[10px] text-slate-400 block">
                            {alreadyDone ? 'Selesai' : 'Mulai dari'}
                          </span>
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
                      <div className="px-4 sm:px-5 py-4 bg-slate-50/60 border-t border-slate-100 space-y-3.5">
                        <p className="text-xs text-slate-600 leading-relaxed">{act.description}</p>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums pt-1">
                          <div>
                            <span className="text-[11px] text-slate-500 block">Rasa Happy</span>
                            <span
                              className={`font-mono font-semibold ${
                                act.happinessDelta >= 0 ? 'text-emerald-700' : 'text-amber-600'
                              }`}
                            >
                              {act.happinessDelta >= 0
                                ? `+${act.happinessDelta}`
                                : act.happinessDelta}
                            </span>
                          </div>
                          <div>
                            <span className="text-[11px] text-slate-500 block">Ambisi Kerja</span>
                            <span className="font-mono font-semibold text-indigo-700">
                              +{act.ambitionDelta}
                            </span>
                          </div>
                          <div>
                            <span className="text-[11px] text-slate-500 block">Kualitas Kerja</span>
                            <span className="font-mono font-semibold text-sky-700">
                              +{act.qualityDelta}
                            </span>
                          </div>
                          <div>
                            <span className="text-[11px] text-slate-500 block">Moral</span>
                            <span className="font-mono font-semibold text-slate-900">
                              +{act.moraleDelta}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/70">
                          <div className="text-[11px] text-slate-600 min-w-0 space-y-0.5">
                            {skillBoostText && (
                              <span className="font-medium text-emerald-700 block">
                                Skill peserta: {skillBoostText}
                              </span>
                            )}
                            {act.deptSkillBoost && (
                              <span className="font-medium text-sky-700 block">
                                Skill Departemen Posisi Aktif: +{act.deptSkillBoost}
                              </span>
                            )}
                            {act.levelPointsDelta && (
                              <span className="font-medium text-indigo-700 block">
                                Progres Level peserta: +{act.levelPointsDelta} poin
                              </span>
                            )}
                            {act.revenueBoostMultiplier && (
                              <span className="font-medium text-slate-700 block">
                                Bonus Omzet +{Math.round((act.revenueBoostMultiplier - 1) * 100)}%
                                {' '}bulan ini
                              </span>
                            )}
                            {!skillBoostText &&
                              !act.deptSkillBoost &&
                              !act.levelPointsDelta &&
                              !act.revenueBoostMultiplier && (
                                <span>
                                  Menjaga performa peserta stabil &amp; mencegah penurunan kualitas.
                                </span>
                              )}
                          </div>

                          <button
                            type="button"
                            disabled={!canOpen}
                            onClick={() => openActivityModal(act)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed"
                          >
                            {alreadyDone ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Selesai Bulan Ini
                              </>
                            ) : remainingSlots === 0 ? (
                              'Kuota Penuh'
                            ) : (
                              <>
                                <Users className="w-3.5 h-3.5" />
                                Pilih Peserta
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="space-y-4">
            {/* Compact Active Enrollments Tracker */}
            <section className="bg-white border border-slate-200 rounded-xl px-4 py-3.5 sm:px-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-emerald-700" />
                  Peserta Sedang Belajar ({activeEnrollments.length})
                </h3>
                <span className="text-[11px] text-slate-500">
                  {activeEnrollments.length === 0
                    ? 'Belum ada peserta aktif · Klik program di bawah untuk lihat detail'
                    : 'Otomatis berkurang 1 bulan saat Tutup Buku'}
                </span>
              </div>

              {activeEnrollments.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  {activeEnrollments.map((person) => {
                    const training = person.activeTraining!;
                    const completedMonths = Math.max(
                      0,
                      training.totalMonths - training.remainingMonths
                    );
                    const pct = Math.round(
                      (completedMonths / Math.max(1, training.totalMonths)) * 100
                    );
                    return (
                      <div
                        key={person.slotId}
                        className="p-3 rounded-lg border border-emerald-200 bg-emerald-50/40 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2.5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <AvatarBadge
                              name={person.name}
                              initials={person.initials}
                              avatarId={person.avatarId}
                              avatarUrl={person.avatarUrl}
                              department={person.department}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 truncate">
                                {person.name}
                              </p>
                              <p className="text-[11px] text-slate-600 leading-snug tabular-nums">
                                {training.programTitle.replace(/^(?:Training\s+(?:Intensif\s+)?|Pelatihan\s+)/i, '')}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono text-[11px] font-bold text-emerald-800 tabular-nums shrink-0">
                            Sisa {training.remainingMonths}/{training.totalMonths} bln
                          </span>
                        </div>

                        <div className="h-1.5 w-full bg-emerald-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-600 rounded-full transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Category Filter for Programs */}
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg overflow-x-auto w-full sm:w-fit">
                {PROGRAM_FILTER_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setProgramFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                      programFilter === tab.id
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <span className="text-xs text-slate-500">
                Klik program untuk melihat detail kenaikan skill, hadiah &amp; syaratnya.
              </span>
            </div>

            {/* Minimalist Click-to-Expand Training & Education Catalog */}
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
              {visiblePrograms.map((program) => {
                const isExpanded = expandedProgramId === program.id;
                const rewardPerk = program.rewardPerk;
                const skillGainSummary = SKILL_META.filter(
                  (meta) => (program.skillGains[meta.key] ?? 0) > 0
                )
                  .map((meta) => `+${program.skillGains[meta.key]} ${meta.shortLabel}`)
                  .join(' · ');
                const deptGainSummary = program.deptSkillGains
                  ? (Object.entries(program.deptSkillGains) as [DeptSkillKey, number][])
                      .filter(([, val]) => val > 0)
                      .map(([k, val]) => `+${val} ${DEPT_SKILL_BY_KEY[k].shortLabel}`)
                      .join(' · ')
                  : '';
                const targetDeptMeta = program.targetDeptSkill
                  ? DEPT_SKILL_BY_KEY[program.targetDeptSkill]
                  : null;

                return (
                  <div key={program.id}>
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() =>
                        setExpandedProgramId((prev) => (prev === program.id ? null : program.id))
                      }
                      className={`w-full text-left px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        isExpanded ? 'bg-slate-50/90' : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0">
                          {program.category === 'education' ? (
                            <GraduationCap className="w-4 h-4 text-indigo-700" />
                          ) : (
                            <BookOpen className="w-4 h-4 text-emerald-700" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-display font-bold text-sm text-slate-900 leading-snug">
                            {program.title}
                          </h4>
                          <p className="text-[11px] text-slate-500 truncate tabular-nums">
                            {program.category === 'education'
                              ? 'Pendidikan Formal'
                              : targetDeptMeta
                              ? `Dept. ${targetDeptMeta.shortLabel}`
                              : 'Persiapan Head'}{' '}
                            · {program.durationMonths} Bulan
                            {program.targetEducation
                              ? ` · Naik ${EDUCATION_LABELS[program.targetEducation]}`
                              : ''}
                            {rewardPerk ? ` · +${rewardPerk.name}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right tabular-nums">
                          <span className="font-mono text-xs sm:text-sm font-bold text-slate-900 block">
                            {formatCompactIDR(program.cost)}
                          </span>
                          <span className="text-[10px] text-slate-400 block">
                            {program.durationMonths} Bln
                          </span>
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
                      <div className="px-4 sm:px-5 py-4 bg-slate-50/60 border-t border-slate-100 space-y-3.5">
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {program.description}
                        </p>

                        {/* Expected Gains on Graduation */}
                        <div className="pt-2.5 border-t border-slate-200/70 space-y-1.5 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-slate-700">
                              Kenaikan Saat Lulus ({program.durationMonths} bln):
                            </span>
                            {program.targetEducation && (
                              <span className="font-mono text-[11px] font-bold text-indigo-700">
                                Naik Pendidikan → {EDUCATION_LABELS[program.targetEducation]}
                              </span>
                            )}
                          </div>
                          {skillGainSummary && (
                            <p className="font-mono text-[11px] font-semibold text-emerald-700 tabular-nums">
                              Skill Umum: {skillGainSummary}
                            </p>
                          )}
                          {deptGainSummary && (
                            <p className="font-mono text-[11px] font-semibold text-sky-700 tabular-nums">
                              Skill Departemen: {deptGainSummary}
                            </p>
                          )}
                          <p className="text-[11px] text-slate-600 font-mono tabular-nums">
                            +{program.levelPointsGain} Poin Level · Moral +{program.moraleGain} ·
                            Happy +{program.happinessGain} · Ambisi +{program.ambitionGain} ·
                            Kualitas +{program.qualityGain}
                          </p>
                        </div>

                        {/* Personal Special Skill / Special Item Reward */}
                        {rewardPerk && (
                          <div className="pt-2.5 border-t border-slate-200/70 space-y-1">
                            <span className="text-[11px] font-semibold text-indigo-800 flex items-center gap-1">
                              <Award className="w-3.5 h-3.5" />
                              {rewardPerk.kind === 'special_skill'
                                ? 'Hadiah Special Skill Pribadi'
                                : 'Hadiah Special Item Pribadi'}
                              : {rewardPerk.name}
                            </span>
                            <p className="text-[11px] text-slate-600 leading-snug">
                              {rewardPerk.description}
                            </p>
                            <p className="font-mono text-[11px] font-semibold text-indigo-700 tabular-nums">
                              Bonus Permanen (tembus batas 100): {formatRewardPerkEffects(rewardPerk)}
                            </p>
                          </div>
                        )}

                        <div className="pt-2.5 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-3">
                          <span className="text-[11px] text-slate-500">
                            {program.allowedCurrentEducation
                              ? `Syarat: ${program.allowedCurrentEducation
                                  .map((e) => EDUCATION_LABELS[e])
                                  .join(' / ')}`
                              : 'Terbuka untuk CEO & semua karyawan'}
                          </span>

                          <button
                            type="button"
                            onClick={() => openProgramModal(program)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                          >
                            <GraduationCap className="w-3.5 h-3.5" />
                            Pilih Peserta ({program.durationMonths} Bln)
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Pop-up Modal: Pilih Peserta Kegiatan Bulanan */}
      {pendingActivity && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPendingActivity(null);
          }}
        >
          <div className="w-full max-w-2xl max-h-[88vh] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <span className="text-[11px] font-medium text-slate-500 block">
                  {CATEGORY_LABELS[pendingActivity.category]} · Pilih Peserta
                </span>
                <h3 className="font-display font-bold text-base sm:text-lg text-slate-900 truncate">
                  {pendingActivity.title}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                  {pendingActivity.levelPointsDelta
                    ? `+${pendingActivity.levelPointsDelta} Poin Level`
                    : 'Peningkatan performa'}{' '}
                  · Moral +{pendingActivity.moraleDelta} · Happy{' '}
                  {pendingActivity.happinessDelta >= 0
                    ? `+${pendingActivity.happinessDelta}`
                    : pendingActivity.happinessDelta}{' '}
                  · Ambisi +{pendingActivity.ambitionDelta} · Kualitas +{pendingActivity.qualityDelta}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPendingActivity(null)}
                aria-label="Tutup pilihan peserta"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search, Position Filter & Quick Actions */}
            <div className="px-5 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 shrink-0 bg-slate-50/70">
              <div className="flex flex-1 min-w-[220px] items-center gap-2">
                <div className="relative flex-1 min-w-[140px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={modalSearch}
                    onChange={(e) => setModalSearch(e.target.value)}
                    placeholder="Cari nama atau jabatan..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <select
                  value={modalRoleFilter}
                  onChange={(e) =>
                    setModalRoleFilter(e.target.value as 'all' | EmploymentClass)
                  }
                  aria-label="Filter posisi peserta kegiatan"
                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none focus:border-emerald-600 cursor-pointer shrink-0"
                >
                  {EMPLOYEE_POSITION_FILTERS.map((opt) => {
                    const count =
                      opt.id === 'all'
                        ? sortedEmployees.length
                        : sortedEmployees.filter((e) => e.employmentClass === opt.id).length;
                    return (
                      <option key={opt.id} value={opt.id}>
                        {opt.label} ({count})
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={filteredModalEmployees.length === 0}
                  onClick={() =>
                    setModalParticipantIds((prev) =>
                      Array.from(
                        new Set([...prev, ...filteredModalEmployees.map((e) => e.slotId)])
                      )
                    )
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap"
                >
                  Pilih Semua ({filteredModalEmployees.length})
                </button>
                <button
                  type="button"
                  onClick={() => setModalParticipantIds([])}
                  disabled={validModalParticipantIds.length === 0}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap"
                >
                  Kosongkan
                </button>
              </div>
            </div>

            {/* Scrollable Participant Checklist */}
            <div className="flex-1 overflow-y-auto p-5 space-y-2">
              {filteredModalEmployees.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">
                  Tidak ada karyawan yang cocok dengan pencarian.
                </p>
              ) : (
                filteredModalEmployees.map((emp) => {
                  const checked = validModalParticipantIds.includes(emp.slotId);
                  const unitCount = getEmployeeUnitCount(emp);
                  const lvl = getEmployeeCareerLevel(emp);
                  const band = getCareerLevelBand(emp.employmentClass);
                  const pts = getEmployeeLevelPoints(emp);
                  const reqPts = getRequiredLevelPoints(lvl);

                  return (
                    <button
                      key={emp.slotId}
                      type="button"
                      onClick={() => toggleModalParticipant(emp.slotId)}
                      className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer flex items-center gap-3 ${
                        checked
                          ? 'border-emerald-700 bg-emerald-50/60'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          checked
                            ? 'bg-emerald-700 border-emerald-700 text-white'
                            : 'bg-white border-slate-300 text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                      <AvatarBadge
                        name={emp.name}
                        initials={emp.initials}
                        avatarId={emp.avatarId}
                        avatarUrl={emp.avatarUrl}
                        department={emp.department}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {emp.name}
                            {unitCount > 1 ? ` (${unitCount} org)` : ''}
                          </span>
                          <span className="font-mono text-[11px] font-semibold text-emerald-700 tabular-nums shrink-0">
                            Lv.{lvl}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate tabular-nums">
                          {formatEmployeeNumber(emp.employeeNumber)} · {emp.roleTitle} ·{' '}
                          {formatTenureDuration(emp.tenureMonths)} ·{' '}
                          {lvl >= band.max
                            ? 'Maks. Jabatan'
                            : `Poin ${pts.toLocaleString('id-ID')}/${reqPts.toLocaleString('id-ID')}`}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="text-xs tabular-nums">
                <span className="text-slate-500 block">
                  Peserta dipilih:{' '}
                  <strong className="text-slate-900">
                    {validModalParticipantIds.length} posisi ({modalParticipantHeadcount} org)
                  </strong>
                </span>
                <span className="font-mono font-bold text-slate-900">
                  Biaya:{' '}
                  {validModalParticipantIds.length > 0
                    ? formatCompactIDR(pendingActivityCost)
                    : 'Rp 0'}{' '}
                  <span className="font-normal text-slate-500">
                    (Kas {formatCompactIDR(state.cash)})
                  </span>
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setPendingActivity(null)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={!canConfirmActivity}
                  onClick={() => {
                    if (!pendingActivity) return;
                    onRunActivity(pendingActivity, validModalParticipantIds);
                    setPendingActivity(null);
                  }}
                  className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                >
                  {validModalParticipantIds.length === 0
                    ? 'Pilih Peserta Dulu'
                    : state.cash < pendingActivityCost
                    ? 'Kas Kurang'
                    : `Jalankan (${modalParticipantHeadcount} org)`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pop-up Modal: Pilih Banyak Peserta Pendidikan & Training (Checklist) */}
      {pendingProgram && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPendingProgram(null);
          }}
        >
          <div className="w-full max-w-2xl max-h-[88vh] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <span className="text-[11px] font-medium text-slate-500 block">
                  {pendingProgram.category === 'education'
                    ? 'Pendidikan Formal'
                    : 'Training & Sertifikasi'}{' '}
                  · {pendingProgram.durationMonths} Bulan · {formatCompactIDR(pendingProgram.cost)}/peserta
                </span>
                <h3 className="font-display font-bold text-base sm:text-lg text-slate-900 leading-snug">
                  {pendingProgram.title}
                </h3>
                {pendingProgram.rewardPerk && (
                  <p className="text-xs text-indigo-700 font-medium mt-0.5 truncate">
                    Hadiah Lulus: {pendingProgram.rewardPerk.name} (
                    {formatRewardPerkEffects(pendingProgram.rewardPerk)})
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPendingProgram(null)}
                aria-label="Tutup pilihan peserta"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search, Position Filter & Quick Multi-Select Actions */}
            <div className="px-5 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 shrink-0">
              <div className="flex flex-1 min-w-[220px] items-center gap-2">
                <div className="relative flex-1 min-w-[140px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={programModalSearch}
                    onChange={(e) => setProgramModalSearch(e.target.value)}
                    placeholder="Cari nama atau jabatan..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <select
                  value={programRoleFilter}
                  onChange={(e) =>
                    setProgramRoleFilter(e.target.value as 'all' | EmploymentClass)
                  }
                  aria-label="Filter posisi peserta training"
                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none focus:border-indigo-600 cursor-pointer shrink-0"
                >
                  {PROGRAM_POSITION_FILTERS.map((opt) => {
                    const count =
                      opt.id === 'all'
                        ? assignees.length
                        : assignees.filter((p) => p.employmentClass === opt.id).length;
                    return (
                      <option key={opt.id} value={opt.id}>
                        {opt.label} ({count})
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={filteredEligibleProgramIds.length === 0}
                  onClick={() =>
                    setProgramParticipantIds((prev) =>
                      Array.from(new Set([...prev, ...filteredEligibleProgramIds]))
                    )
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap"
                >
                  Pilih Semua Layak ({filteredEligibleProgramIds.length})
                </button>
                <button
                  type="button"
                  onClick={() => setProgramParticipantIds([])}
                  disabled={validProgramParticipantIds.length === 0}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap"
                >
                  Kosongkan
                </button>
              </div>
            </div>

            {/* Multi-select Checklist */}
            <div className="flex-1 overflow-y-auto p-5 space-y-2">
              {filteredProgramAssignees.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">
                  Tidak ada peserta yang cocok dengan pencarian.
                </p>
              ) : (
                filteredProgramAssignees.map((person) => {
                  const elig = getProgramPersonEligibility(pendingProgram, person);
                  const checked = elig.canSelect && validProgramParticipantIds.includes(person.slotId);
                  const alreadyHasPerk = pendingProgram.rewardPerk
                    ? person.perks.some((p) => p.id === pendingProgram.rewardPerk!.id)
                    : false;
                  const targetSkillKey = pendingProgram.targetDeptSkill;
                  const targetSkillMeta = targetSkillKey ? DEPT_SKILL_BY_KEY[targetSkillKey] : null;
                  const currentTargetScore = targetSkillKey ? person.deptSkills[targetSkillKey] : null;
                  const directGain = targetSkillKey
                    ? (pendingProgram.deptSkillGains?.[targetSkillKey] ?? 0) +
                      (pendingProgram.rewardPerk?.deptSkillBonuses?.[targetSkillKey] ?? 0)
                    : 0;
                  const projectedTargetScore =
                    currentTargetScore !== null ? currentTargetScore + directGain : null;

                  return (
                    <button
                      key={person.slotId}
                      type="button"
                      disabled={!elig.canSelect}
                      onClick={() => elig.canSelect && toggleProgramParticipant(person.slotId)}
                      className={`w-full text-left p-3 rounded-xl border transition-colors flex items-center gap-3 ${
                        !elig.canSelect
                          ? 'border-slate-200 bg-slate-50/70 opacity-65 cursor-not-allowed text-slate-600'
                          : checked
                          ? 'border-indigo-700 bg-indigo-50/60 cursor-pointer text-slate-900'
                          : 'border-slate-200 bg-white hover:bg-slate-50 cursor-pointer text-slate-900'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          !elig.canSelect
                            ? 'bg-slate-100 border-slate-200 text-transparent'
                            : checked
                            ? 'bg-indigo-700 border-indigo-700 text-white'
                            : 'bg-white border-slate-300 text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                      <AvatarBadge
                        name={person.name}
                        initials={person.initials}
                        avatarId={person.avatarId}
                        avatarUrl={person.avatarUrl}
                        department={person.department}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold truncate">{person.name}</span>
                          <span className="font-mono text-[11px] font-semibold tabular-nums shrink-0 text-indigo-700">
                            Skill {person.effectiveSkill}
                          </span>
                        </div>
                        <p className="text-[11px] truncate tabular-nums text-slate-500">
                          {person.employeeNumber ? `${formatEmployeeNumber(person.employeeNumber)} · ` : ''}
                          {person.roleTitle} · {formatTenureDuration(person.tenureMonths)} ·{' '}
                          {formatMajorDisplay(person.education, person.major)}
                          {alreadyHasPerk ? ' · Sudah punya hadiah ini' : ''}
                        </p>
                        {targetSkillMeta && currentTargetScore !== null && projectedTargetScore !== null && (
                          <p className="font-mono text-[10px] mt-0.5 tabular-nums text-sky-700 font-medium">
                            {targetSkillMeta.shortLabel}: {currentTargetScore} → {projectedTargetScore} (+
                            {directGain})
                          </p>
                        )}
                        {elig.reason && (
                          <p className="text-[10px] mt-0.5 text-amber-700 font-medium">
                            {elig.reason}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="text-xs tabular-nums">
                <span className="text-slate-500 block">
                  Peserta dipilih:{' '}
                  <strong className="text-slate-900">
                    {validProgramParticipantIds.length} orang
                  </strong>
                </span>
                <span className="font-mono font-bold text-slate-900">
                  Total Biaya:{' '}
                  {validProgramParticipantIds.length > 0
                    ? formatCompactIDR(totalProgramBatchCost)
                    : 'Rp 0'}{' '}
                  <span className="font-normal text-slate-500">
                    (Kas {formatCompactIDR(state.cash)})
                  </span>
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setPendingProgram(null)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={!canConfirmProgram}
                  onClick={() => {
                    if (!pendingProgram) return;
                    onStartProgram(validProgramParticipantIds, pendingProgram.id);
                    setPendingProgram(null);
                  }}
                  className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                >
                  {validProgramParticipantIds.length === 0
                    ? 'Pilih Peserta Dulu'
                    : state.cash < totalProgramBatchCost
                    ? 'Kas Kurang'
                    : `OK · Daftarkan (${validProgramParticipantIds.length} org)`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
