export type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';

export type DeviceMode = 'pc' | 'hp';

export type ActiveTab =
  | 'orgchart'
  | 'expansion'
  | 'office'
  | 'talent'
  | 'activities'
  | 'finance'
  // legacy alias kept in union only if needed, mapped cleanly in App
  | 'acquisition'
  | 'legend';

export type ExpansionSubView = 'tree' | 'plants' | 'acquisition' | 'cooperation';
export type OfficeSubView = 'benefits' | 'equipment' | 'assets';
export type RankSubView =
  | 'ranking'
  | 'compare'
  | 'level'
  | 'structural'
  | 'special'
  | 'demotion'
  | 'recruit'
  | 'history';
export type ActivitiesSubView = 'team' | 'program' | 'competition';
export type FinanceSubView = 'report' | 'ceo_assets' | 'legend';

export type DepartmentId =
  | 'executive'
  | 'division'
  | 'tech'
  | 'marketing'
  | 'finance'
  | 'hr'
  | 'operations'
  | 'safety'
  | 'enviro'
  | 'supply_chain';

export type TierLevel = 1 | 2 | 3 | 4 | 5 | 6;

export type EmploymentClass =
  | 'executive'
  | 'board_director'
  | 'general_manager'
  | 'division_head'
  | 'dept_head'
  | 'section_head'
  | 'staff'
  | 'non_staff';

export type OrgSlotBranch = 'operational' | 'board' | 'exec_support';

export type EducationLevel = 'SMA_SMK' | 'D3' | 'S1' | 'S2' | 'S3';

export type SkillKey = 'kecerdasan' | 'manajerial' | 'komunikasi' | 'teknis' | 'disiplin';

export type EmployeeSkills = Record<SkillKey, number>;

export type DeptSkillKey =
  | 'teknologi_it'
  | 'produk_qa'
  | 'penjualan_sales'
  | 'pemasaran_digital'
  | 'keuangan_pajak'
  | 'operasional_ga'
  | 'sdm_hr'
  | 'hukum_kepatuhan'
  | 'hubungan_korporat'
  | 'strategi_eksekutif'
  | 'operasi_produksi'
  | 'keselamatan_k3'
  | 'lingkungan_esg'
  | 'logistik_rantai_pasok';

export type EmployeeDeptSkills = Record<DeptSkillKey, number>;

export type ScaleBracket = 'Puluhan Juta' | 'Ratusan Juta' | 'Milyaran' | 'Puluhan Miliar';

export interface CompanyLevelSpec {
  level: number;
  title: string;
  scaleBracket: ScaleBracket;
  maxEmployees: number;
  upgradeCost: number;
  marketMultiplier: number;
  valuationScale: number;
  baseOverhead: number;
  perHeadOverhead: number;
  unlockSummary: string;
}

export type StrategicFocus = 'growth' | 'efficiency' | 'culture';

export interface EmployeeTrait {
  label: string;
  description: string;
  productivityMod: number; // e.g., +0.12 or -0.05
  moraleDecayMod: number; // e.g., -1 (slower decay) or +1 (faster decay)
  salaryExpectationMod: number; // e.g., +0.15
}

export interface EmotionReactionItem {
  slotId: string;
  name: string;
  roleTitle: string;
  department: DepartmentId;
  avatarId?: string;
  avatarUrl?: string;
  initials: string;
  reactionTitle: string;
  reactionTone: 'positive' | 'warning' | 'negative';
  quote: string;
  moraleBefore: number;
  moraleAfter: number;
  happinessBefore: number;
  happinessAfter: number;
  ambitionBefore: number;
  ambitionAfter: number;
  qualityBefore: number;
  qualityAfter: number;
}

export interface EmotionPopupReport {
  id: string;
  title: string;
  subtitle: string;
  triggerKind:
    | 'external_hire_bypass'
    | 'special_promo_bypass'
    | 'sibling_bypass'
    | 'demotion';
  tone: 'positive' | 'warning' | 'negative';
  targetRoleTitle: string;
  actorName: string;
  reactions: EmotionReactionItem[];
}

export interface UnitMemberProfile {
  id: string;
  name: string;
  initials: string;
  gender: 'male' | 'female';
  avatarId?: string;
  avatarUrl?: string;
  education: EducationLevel;
  major: string;
  skills: EmployeeSkills;
  skill: number; // average of 5 skills (1 - 100)
  morale: number;
  happiness: number;
  ambition: number;
  workQuality: number;
  baseSalary: number;
  marketSalary: number;
  bonusPercent: number;
  tenureMonths: number;
  careerLevel?: number;
  trait?: EmployeeTrait;
  lastSpotBonusMonth?: number;
}

export interface Employee {
  id: string;
  slotId: string;
  employeeNumber?: number; // sequential join order (1 = first employee hired/started)
  memberEmployeeNumbers?: number[]; // sequential numbers for extra unit members (index 0 => member #2)
  unitMembers?: UnitMemberProfile[]; // individual profiles for extra unit members (index 0 => member #2)
  name: string;
  roleTitle: string;
  department: DepartmentId;
  tier: TierLevel;
  employmentClass: EmploymentClass;
  education: EducationLevel;
  major: string;
  skills: EmployeeSkills;
  deptSkills: EmployeeDeptSkills;
  managerId: string | null; // slotId or employee id
  avatarId?: string;
  avatarUrl?: string;
  initials: string;
  skill: number; // average of 5 skills (1 - 100)
  morale: number; // 0 - 100
  happiness?: number; // 0 - 100 (Rasa Happy / Kebahagiaan kerja)
  ambition?: number; // 0 - 100 (Ambisi kerja & dorongan prestasi)
  workQuality?: number; // 0 - 100 (Kualitas hasil kerja; turun jika CEO salah ambil keputusan)
  baseSalary: number; // monthly IDR
  marketSalary: number; // expected monthly IDR
  bonusPercent: number; // 0 - 50 (% of baseSalary paid monthly)
  baseRevenueOutput: number; // monthly IDR base value added
  tenureMonths: number;
  roleMonths?: number; // months served in current role (resets to 1 upon promotion)
  unitCount?: number; // number of staff/non-staff members in this unit (Tier 5 scales > 1 up to 500 total)
  careerLevel?: number; // Non-Staff 1-5, Staff 6-10, Section Head 11-12, Dept. Head 13-14, Division Head 15-16, GM 17-18, Board 19-20
  levelPoints?: number; // accumulated points toward next careerLevel
  specialPerks?: PersonalPerk[]; // permanent personal Special Skills / Special Items adding over-cap value
  activeTraining?: ActiveTrainingAssignment | null; // multi-month assigned education/training program
  gradeLevel?: number; // legacy field retained for save compatibility
  lastPromotedMonth?: number;
  lastPromoComplaintResolvedMonth?: number;
  trait: EmployeeTrait;
  lastSpotBonusMonth?: number;
}

export interface PromotionRecord {
  id: string;
  month: number;
  type: 'level' | 'position' | 'structural' | 'special' | 'demotion' | 'grade';
  employeeName: string;
  fromTitle: string;
  toTitle: string;
  salaryDelta: number;
}

export interface OrgSlot {
  slotId: string;
  roleTitle: string;
  department: DepartmentId;
  tier: TierLevel;
  employmentClass: EmploymentClass;
  slotBranch?: OrgSlotBranch;
  minLevel: number;
  minHoHeadcount?: number;
  minPlantHeadcount?: number;
  parentSlotId: string | null;
  requiresPlantId?: string;
  defaultMarketSalary: number;
  defaultBaseRevenue: number;
  recruitmentCost: number;
  description: string;
}

export interface FoundedPlantRecord {
  plantId: string;
  customName: string;
  foundedMonth: number;
  buildCost: number;
  expansionLevel?: number;
}

export interface Candidate {
  id: string;
  slotId: string;
  name: string;
  roleTitle: string;
  department: DepartmentId;
  tier: TierLevel;
  employmentClass: EmploymentClass;
  education: EducationLevel;
  major: string;
  skills: EmployeeSkills;
  deptSkills: EmployeeDeptSkills;
  avatarId?: string;
  avatarUrl?: string;
  initials: string;
  skill: number;
  expectedSalary: number;
  marketSalary: number;
  recruitmentFee: number;
  estimatedRevenue: number;
  experienceYears: number;
  trait: EmployeeTrait;
}

export interface MonthRecord {
  month: number;
  label: string;
  revenue: number;
  payroll: number;
  bonusPaid: number;
  overhead: number;
  ceoDraw: number;
  netProfit: number;
  cashEnding: number;
  headcount: number;
  avgMorale: number;
  valuation: number;
}

export type EventChoiceImpactKind = 'profit' | 'loss' | 'balanced' | 'risky';

export interface EventChoice {
  id: string;
  label: string;
  summary: string;
  cashDelta?: number;
  moraleDeltaAll?: number;
  moraleDeltaDept?: { department: DepartmentId; delta: number };
  happinessDeltaAll?: number;
  ambitionDeltaAll?: number;
  qualityDeltaAll?: number;
  happinessDeltaDept?: { department: DepartmentId; delta: number };
  ambitionDeltaDept?: { department: DepartmentId; delta: number };
  qualityDeltaDept?: { department: DepartmentId; delta: number };
  revenueBoostMonths?: { multiplier: number; months: number };
  salaryRaisePercentAll?: number;
  momentumDeltaPct?: number; // permanent shift to businessMomentumMod (e.g. +5 or -4)
  strategicFocusChange?: StrategicFocus; // steers company direction on study cases
  impactKind?: EventChoiceImpactKind;
}

export type ActivityCategory = 'training' | 'gathering' | 'conference' | 'wellbeing';

export interface MonthlyActivity {
  id: string;
  category: ActivityCategory;
  title: string;
  subtitle: string;
  description: string;
  baseCost: number;
  perHeadCost: number;
  skillBoost?: { keys: SkillKey[]; amount: number };
  deptSkillBoost?: number; // boosts participant's current role department skill
  happinessDelta: number;
  ambitionDelta: number;
  qualityDelta: number;
  moraleDelta: number;
  levelPointsDelta?: number;
  revenueBoostMultiplier?: number;
}

export type PersonalPerkKind = 'special_skill' | 'special_item';

export interface PersonalPerk {
  id: string;
  kind: PersonalPerkKind;
  name: string;
  description: string;
  skillBonuses: Partial<Record<SkillKey, number>>;
  deptSkillBonuses?: Partial<Record<DeptSkillKey, number>>;
  qualityBonus?: number;
  ambitionBonus?: number;
  productivityBonusPct?: number;
  sourceLabel: string;
  acquiredMonth: number;
}

export type TrainingProgramCategory = 'education' | 'training';

export interface TrainingProgram {
  id: string;
  category: TrainingProgramCategory;
  title: string;
  subtitle: string;
  description: string;
  durationMonths: number;
  cost: number;
  skillGains: Partial<Record<SkillKey, number>>;
  deptSkillGains?: Partial<Record<DeptSkillKey, number>>;
  targetDeptSkill?: DeptSkillKey;
  targetEducation?: EducationLevel;
  allowedCurrentEducation?: EducationLevel[];
  levelPointsGain: number;
  moraleGain: number;
  happinessGain: number;
  ambitionGain: number;
  qualityGain: number;
  rewardPerk?: Omit<PersonalPerk, 'acquiredMonth' | 'sourceLabel'>;
}

export interface ActiveTrainingAssignment {
  programId: string;
  programTitle: string;
  category: TrainingProgramCategory;
  startedMonth: number;
  totalMonths: number;
  remainingMonths: number;
}

export type CorporateEventKind = 'monthly_quest' | 'level_study_case';

export interface CorporateEvent {
  id: string;
  kind?: CorporateEventKind;
  caseNumber?: number; // 1..200 for study case catalog
  targetLevel?: number; // 1..20 company level
  categoryLabel?: string;
  title: string;
  description: string;
  department: DepartmentId;
  choices: EventChoice[];
}

export interface ActivityLog {
  id: string;
  month: number;
  message: string;
  tone: 'positive' | 'neutral' | 'warning' | 'danger';
}

export interface GraduationEventItem {
  id: string;
  slotId: string;
  isCeo: boolean;
  personName: string;
  employeeNumber?: number;
  roleTitle: string;
  department: DepartmentId;
  avatarId?: string;
  avatarUrl?: string;
  initials: string;
  programCategory: 'education' | 'training';
  programTitle: string;
  educationChanged?: {
    from: EducationLevel;
    to: EducationLevel;
  };
  skillGains: Array<{
    key: SkillKey;
    label: string;
    before: number;
    after: number;
    gain: number;
  }>;
  deptSkillGains?: Array<{
    key: DeptSkillKey;
    label: string;
    before: number;
    after: number;
    gain: number;
  }>;
  overallSkillBefore: number;
  overallSkillAfter: number;
  careerLevel: number;
  isAtClassMax: boolean;
  pointsBefore: number;
  pointsAfter: number;
  requiredPoints: number;
  programPointsGain: number;
  monthlyPointsGain: number;
  readyToLevelUp: boolean;
  vitalGains: {
    morale: number;
    happiness: number;
    ambition: number;
    quality: number;
  };
  rewardPerk?: {
    name: string;
    kind: 'special_item' | 'special_skill';
    description: string;
    effectsLabel: string;
  };
}

export interface SolvedStudyCaseRecord {
  caseId: string;
  choiceId: string;
  choiceLabel: string;
  solvedMonth: number;
  kind: CorporateEventKind;
}

export interface EventOutcomeMetricItem {
  id: string;
  label: string;
  category: 'vital' | 'finance' | 'strategy';
  direction: 'up' | 'down' | 'neutral';
  deltaText: string;
  beforeAfterText?: string;
  scopeLabel?: string;
}

export interface EventOutcomeReport {
  eventId: string;
  eventTitle: string;
  kind: CorporateEventKind;
  caseNumber?: number;
  targetLevel?: number;
  categoryLabel?: string;
  department: DepartmentId;
  month: number;
  choiceLabel: string;
  choiceSummary: string;
  impactKind: EventChoiceImpactKind;
  overallTone: 'positive' | 'balanced' | 'negative';
  headline: string;
  narrative: string;
  isFromStudyCases200: boolean;
  isCorrectAnswer: boolean;
  newlyUnlockedInArchive: boolean;
  metrics: EventOutcomeMetricItem[];
}

export type AcquisitionTierId = 'tier1' | 'tier2' | 'tier3' | 'tier4' | 'tier5';

export interface AcquisitionExecutiveMember {
  role: string;
  name: string;
}

export interface AcquisitionLeadership {
  ceoName: string;
  ceoBackground: string;
  establishedYear: number;
  keyExecutives: AcquisitionExecutiveMember[];
}

export interface AcquisitionTarget {
  id: string;
  order: number; // 1 .. 50
  name: string;
  sector: string;
  city: string;
  tier: AcquisitionTierId;
  description: string;
  synergyBenefit: string;
  leadership: AcquisitionLeadership;
  acquisitionCost: number;
  minCashRequired: number;
  minCompanyLevel: number;
  minHeadcount: number;
  minAvgKpi: number;
  minAvgMorale: number;
  minPriorAcquisitions?: number;
  requiredSlotIds?: string[];
  monthlyRevenue: number;
  monthlyOperatingCost: number;
  valuationBonus: number;
  employeeCountNote: number;
}

export interface AcquiredCompanyRecord {
  targetId: string;
  name: string;
  sector: string;
  ceoName?: string;
  acquiredMonth: number;
  purchasePrice: number;
  monthlyRevenue: number;
  monthlyOperatingCost: number;
}

export interface CompanyBenefitSpec {
  id: string;
  name: string;
  category: string;
  description: string;
  maxLevel: number;
  baseUpgradeCost: number;
  monthlyPerHeadCost: number;
  perLevelEffects: {
    moraleDelta?: number;
    happinessDelta?: number;
    ambitionDelta?: number;
    qualityBonus?: number;
    productivityPct?: number;
    levelPointsDelta?: number;
    skillGainMonthly?: { key: SkillKey; amount: number };
    deptSkillGainMonthly?: number;
    summaryText: string;
  };
}

export interface DivisionEquipmentSpec {
  department: DepartmentId;
  name: string;
  description: string;
  maxLevel: number;
  baseUpgradeCost: number;
  monthlyUpkeepPerLevel: number;
  outputPctPerLevel: number;
  qualityBonusPerLevel: number;
  kpiBonusPerLevel: number;
  tierNames: string[];
}

export interface CompanyAssetSpec {
  id: string;
  name: string;
  category: string;
  description: string;
  maxLevel: number;
  upgradeCosts: number[];
  monthlyUpkeepPerLevel: number;
  effectsPerLevel: {
    outputPct?: number;
    moraleDelta?: number;
    happinessDelta?: number;
    ambitionDelta?: number;
    qualityBonus?: number;
    levelPointsDelta?: number;
    kpiBonus?: number;
    summaryText: string;
  };
}

export interface CompetitionSpec {
  id: string;
  title: string;
  category: string;
  description: string;
  entryFee: number;
  cashPrize: number;
  minCompanyLevel: number;
  difficultyScore: number;
  recommendedSkillKeys: SkillKey[];
  recommendedDeptSkills: DeptSkillKey[];
  rewards: {
    levelPoints: number;
    skillGains: Partial<Record<SkillKey, number>>;
    deptSkillBoost: number;
    moraleGain: number;
    ambitionGain: number;
    perk: Omit<PersonalPerk, 'acquiredMonth' | 'sourceLabel'>;
  };
}

export interface CompetitionResultRecord {
  id: string;
  competitionId: string;
  title: string;
  month: number;
  won: boolean;
  participantSlotIds: string[];
  participantNames: string[];
  teamScore: number;
  targetScore: number;
  winChancePct: number;
  prizeCash: number;
  rewardSummary: string;
}

export interface CooperationPartnerSpec {
  id: string;
  partnerName: string;
  sector: string;
  description: string;
  cost: number;
  durationMonths: number;
  minCompanyLevel: number;
  targetDepartments: DepartmentId[];
  monthlySkillGain: { key: SkillKey; amount: number };
  monthlyDeptSkillGain: { key: DeptSkillKey; amount: number };
  completionDeptSkillBonus: { key: DeptSkillKey; amount: number };
  monthlyLevelPointsGain: number;
  monthlyRevenueBonusPct: number;
}

export interface ActiveCooperation {
  partnerId: string;
  partnerName: string;
  sector: string;
  startedMonth: number;
  totalMonths: number;
  remainingMonths: number;
}

export interface CeoPersonalAssetSpec {
  id: string;
  name: string;
  category: 'Kendaraan' | 'Properti' | 'Koleksi' | 'Gaya Hidup' | 'Maritim & Udara';
  tierLabel: string;
  price: number;
  description: string;
}

export type EmployeeVoiceKind = 'praise' | 'complaint' | 'conflict' | 'resignation';

export type EmployeeVoiceIssueTag =
  | 'rivalry'
  | 'hostility'
  | 'no_promotion'
  | 'forgotten_level'
  | 'needs_education'
  | 'needs_training'
  | 'low_pay'
  | 'burnout'
  | 'unappreciated'
  | 'missing_subordinate'
  | 'manager_fire_request'
  | 'manager_sp_request'
  | 'report_incompetent_boss'
  | 'low_roi_hr_report'
  | 'hr_dept_training_proposal'
  | 'gossip'
  | 'leadership'
  | 'growth'
  | 'compensation'
  | 'teamwork';

export interface EmployeeVoiceMessage {
  id: string;
  month: number;
  kind: EmployeeVoiceKind;
  issueTag: EmployeeVoiceIssueTag;
  slotId: string;
  employeeName: string;
  employeeNumber?: number;
  roleTitle: string;
  department: DepartmentId;
  relatedSlotId?: string;
  relatedName?: string;
  title: string;
  message: string;
  status: 'pending' | 'resolved';
  resolutionLabel?: string;
  moraleImpact?: number;
  happinessImpact?: number;
  ambitionImpact?: number;
  qualityImpact?: number;
  desiredSalary?: number;
  retentionBonusCost?: number;
  proposedProgramId?: string;
  proposedDepartment?: DepartmentId;
  proposedSlotIds?: string[];
  proposedTotalCost?: number;
}

export interface CompanyState {
  companyName: string;
  ceoName: string;
  ceoAvatarId?: string;
  ceoAvatar: string;
  ceoEducation: EducationLevel;
  ceoMajor: string;
  ceoSkills: EmployeeSkills;
  ceoDeptSkills: EmployeeDeptSkills;
  ceoSpecialPerks?: PersonalPerk[];
  ceoActiveTraining?: ActiveTrainingAssignment | null;
  ceoSalary: number;
  ceoPersonalCash?: number;
  ceoOwnedAssets?: string[];
  companyLevel: number; // 1 - 20
  strategicFocus: StrategicFocus;
  businessMomentumMod?: number; // cumulative multiplier from quests & study cases (default 1.0)
  completedStudyCaseIds?: string[];
  solvedStudyCases?: Record<string, SolvedStudyCaseRecord>;
  month: number;
  cash: number;
  consecutiveDeficitMonths: number;
  nextEmployeeNumber?: number;
  employees: Record<string, Employee>; // keyed by slotId
  candidatesBySlot: Record<string, Candidate[]>;
  history: MonthRecord[];
  logs: ActivityLog[];
  activeEvent: CorporateEvent | null;
  activeRevenueBoost: { multiplier: number; remainingMonths: number } | null;
  milestonesReached: string[];
  claimedMilestoneIds?: string[];
  promotionsUsedThisMonth?: number;
  promotionHistory?: PromotionRecord[];
  activitiesDoneThisMonth?: string[];
  acquiredCompanies?: AcquiredCompanyRecord[];
  companyBenefits?: Record<string, number>;
  divisionEquipment?: Partial<Record<DepartmentId, number>>;
  companyAssets?: Record<string, number>;
  activeCooperations?: ActiveCooperation[];
  completedCooperationIds?: string[];
  competitionHistory?: CompetitionResultRecord[];
  lastCompetitionMonth?: number;
  foundedPlants?: FoundedPlantRecord[];
  employeeVoiceMessages?: EmployeeVoiceMessage[];
}
