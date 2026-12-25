import {
  CompanyState,
  DepartmentId,
  Employee,
} from '../types/game';
import { getSlotById, isSlotUnlockedAtLevel } from './orgTemplates';
import {
  BUSINESS_PLANTS,
  BusinessPlantSpec,
  getFoundedPlantIds,
  getPlantSpecById,
} from './businessPlants';
import {
  MonthlyProjection,
  getCeoEffectiveSkills,
  getEmployeeCareerLevel,
  getEmployeePerPersonOutput,
  getEmployeeUnitCount,
} from '../utils/simulation';
import { computeOverallSkill, getCoreSkillRevenueMultiplier } from '../utils/formatters';

export type BusinessLocationType =
  | 'hq'
  | 'store'
  | 'branch'
  | 'hub'
  | 'warehouse'
  | 'office'
  | 'plant';

export type BusinessPillarId =
  | 'ho'
  | 'governance'
  | 'ho_core'
  | 'ho_ops'
  | 'plant_ops'
  | 'plant_hse';

export interface BusinessPillarSpec {
  id: BusinessPillarId;
  title: string;
  subtitle: string;
  headerBg: string;
  headerBorder: string;
  accentText: string;
}

export interface BusinessLocationSpec {
  id: string;
  name: string;
  shortLabel: string;
  district: string;
  categoryLabel: string;
  type: BusinessLocationType;
  pillar: BusinessPillarId;
  unlockLevel: number;
  department: DepartmentId;
  requiresPlantId?: string;
  picDeptHeadSlotId: string;
  picSlotPriority: string[];
  linkedSlotIds: string[];
  description: string;
  roleImpactNote: string;
}

export type LocationHealthStatus = 'thriving' | 'active' | 'needs_pic' | 'locked';

export interface BusinessLocationRuntime {
  spec: BusinessLocationSpec;
  isUnlocked: boolean;
  isLevelUnlocked: boolean;
  isPlantBuilt: boolean;
  healthStatus: LocationHealthStatus;
  statusLabel: string;
  picSlotId: string | null;
  picEmployee: Employee | null;
  picCareerLevel: number | null;
  isCeoPic: boolean;
  recommendedSlotId: string | null;
  recommendedSlotTitle: string | null;
  teamEmployees: Employee[];
  teamHeadcount: number;
  unlockedSlotCount: number;
  filledSlotCount: number;
  monthlyRevenueContribution: number;
  monthlyPayroll: number;
  deptKpiScore: number;
  districtScaleLabel: string;
  advisoryNote?: string;
}

export const BUSINESS_PILLARS: BusinessPillarSpec[] = [
  {
    id: 'governance',
    title: 'Pendukung Direksi (2)',
    subtitle: 'Sekretariat & Legal korporat (Dept. Head)',
    headerBg: 'bg-emerald-50/80',
    headerBorder: 'border-emerald-200',
    accentText: 'text-emerald-800',
  },
  {
    id: 'ho_core',
    title: 'Lini Bisnis & Korporat HO (4)',
    subtitle: 'Teknologi, Marketing, Finance & SDM',
    headerBg: 'bg-indigo-50/80',
    headerBorder: 'border-indigo-200',
    accentText: 'text-indigo-800',
  },
  {
    id: 'ho_ops',
    title: 'Operasi, K3 & Enviro HO (4)',
    subtitle: 'Produksi, Safety, ESG & Rantai Pasok',
    headerBg: 'bg-sky-50/80',
    headerBorder: 'border-sky-200',
    accentText: 'text-sky-800',
  },
  {
    id: 'plant_ops',
    title: 'Operasional 10 Plant (10)',
    subtitle: 'Lini produksi unit pabrik mandiri',
    headerBg: 'bg-amber-50/80',
    headerBorder: 'border-amber-200',
    accentText: 'text-amber-800',
  },
  {
    id: 'plant_hse',
    title: 'Safety & Enviro 10 Plant (10)',
    subtitle: 'Lini K3 & pengelolaan limbah pabrik',
    headerBg: 'bg-teal-50/80',
    headerBorder: 'border-teal-200',
    accentText: 'text-teal-800',
  },
];

export const LOCATION_TYPE_META: Record<
  BusinessLocationType,
  { label: string; headerBg: string; headerText: string; badgeTint: string }
> = {
  hq: {
    label: 'Head Office (HO) & Direksi',
    headerBg: 'bg-emerald-700',
    headerText: 'text-white',
    badgeTint: 'text-emerald-700',
  },
  store: {
    label: 'Lini Komersial & Penjualan',
    headerBg: 'bg-amber-600',
    headerText: 'text-white',
    badgeTint: 'text-amber-700',
  },
  branch: {
    label: 'Lini Operasi & Wilayah',
    headerBg: 'bg-sky-700',
    headerText: 'text-white',
    badgeTint: 'text-sky-700',
  },
  hub: {
    label: 'Lini Teknologi & Produk',
    headerBg: 'bg-indigo-700',
    headerText: 'text-white',
    badgeTint: 'text-indigo-700',
  },
  warehouse: {
    label: 'Lini Logistik & Rantai Pasok',
    headerBg: 'bg-slate-700',
    headerText: 'text-white',
    badgeTint: 'text-slate-700',
  },
  office: {
    label: 'Lini Dukungan & Tata Kelola',
    headerBg: 'bg-teal-700',
    headerText: 'text-white',
    badgeTint: 'text-teal-700',
  },
  plant: {
    label: 'Lini Unit Plant Industri',
    headerBg: 'bg-emerald-800',
    headerText: 'text-white',
    badgeTint: 'text-emerald-800',
  },
};

/**
 * Node akar Kantor Pusat (HO) — tidak dihitung sebagai lini bisnis Dept. Head,
 * menjadi induk komando CEO/Ketua BOD, Dewan Direksi, Plant Head HO, dan Division Head.
 */
export const HO_ROOT_LOCATION: BusinessLocationSpec = {
  id: 'hq_main',
  name: 'Kantor Pusat (HO) & Dewan Direksi',
  shortLabel: 'Kantor Pusat (HO)',
  district: 'Markas Induk Perusahaan',
  categoryLabel: 'Head Office & Komando Utama',
  type: 'hq',
  pillar: 'ho',
  unlockLevel: 1,
  department: 'executive',
  picDeptHeadSlotId: 'gm_main',
  picSlotPriority: ['gm_main', 'ceo'],
  linkedSlotIds: [
    'gm_main',
    'board_strategy',
    'board_audit',
    'exec_affairs',
    'div_biztech',
    'div_corp',
    'div_ops_hse',
  ],
  description:
    'Kantor induk (HO) tempat CEO selaku Ketua BOD bersama Dewan Direksi, Plant Head HO, dan para Division Manager mengoordinasikan seluruh 30 lini bisnis perusahaan.',
  roleImpactNote:
    'Poros kendali seluruh lini HO, Pendukung Direksi, dan 10 pilar Plant industri.',
};

function makePlantOpsLine(plant: BusinessPlantSpec): BusinessLocationSpec {
  const deptHeadId = `head_ops_${plant.id}`;
  const secHeadId = `sec_ops_${plant.id}`;
  const staffId = `staff_ops_${plant.id}`;
  return {
    id: `line_ops_${plant.id}`,
    name: `Lini Produksi · ${plant.shortLabel}`,
    shortLabel: `Produksi ${plant.shortLabel}`,
    district: plant.city,
    categoryLabel: `Pilar #${plant.order} · Operasional Plant`,
    type: 'plant',
    pillar: 'plant_ops',
    unlockLevel: plant.minLevel,
    department: 'operations',
    requiresPlantId: plant.id,
    picDeptHeadSlotId: deptHeadId,
    picSlotPriority: [deptHeadId],
    linkedSlotIds: [deptHeadId, secHeadId, staffId],
    description: `Lini operasional dan produksi pada ${plant.defaultName} (${plant.sector}). Wajib dipimpin minimal Dept. Head (Kepala Operasional Plant) sebagai PIC.`,
    roleImpactNote: `Aktif setelah perusahaan Lv.${plant.minLevel} dan ${plant.shortLabel} didirikan.`,
  };
}

function makePlantHseLine(plant: BusinessPlantSpec): BusinessLocationSpec {
  const deptHeadId = `head_hse_${plant.id}`;
  const secHeadId = `sec_hse_${plant.id}`;
  const operatorId = `nonstaff_env_${plant.id}`;
  return {
    id: `line_hse_${plant.id}`,
    name: `Lini Safety & Enviro · ${plant.shortLabel}`,
    shortLabel: `HSE ${plant.shortLabel}`,
    district: plant.city,
    categoryLabel: `Pilar #${plant.order} · K3 & Enviro Plant`,
    type: 'office',
    pillar: 'plant_hse',
    unlockLevel: plant.minLevel,
    department: 'safety',
    requiresPlantId: plant.id,
    picDeptHeadSlotId: deptHeadId,
    picSlotPriority: [deptHeadId],
    linkedSlotIds: [deptHeadId, secHeadId, operatorId],
    description: `Lini pengawasan keselamatan kerja (K3), audit APD, dan pengolahan limbah Enviro pada ${plant.defaultName}. Wajib dipimpin minimal Dept. Head sebagai PIC.`,
    roleImpactNote: `Aktif setelah perusahaan Lv.${plant.minLevel} dan ${plant.shortLabel} didirikan.`,
  };
}

/**
 * 30 Lini & Bisnis = jumlah tepat seluruh posisi Dept. Head (dept_head) di dalam game:
 * - 2 Pendukung Direksi (exec_secretary, exec_legal)
 * - 4 Lini Bisnis & Korporat HO (head_tech, head_marketing, head_finance, head_hr)
 * - 4 Lini Operasi, K3, Enviro & Logistik HO (head_operations, head_safety, head_enviro, head_supply)
 * - 10 Lini Operasional Plant (head_ops_plant_*)
 * - 10 Lini Safety & Enviro Plant (head_hse_plant_*)
 * Total: 30 Lini & Bisnis (minimal PIC: Dept. Head)
 */
export const BUSINESS_LOCATIONS: BusinessLocationSpec[] = [
  // 1-2: Pendukung Direksi (2 Dept. Head)
  {
    id: 'line_exec_secretary',
    name: 'Lini Kesekretariatan & Protokol Direksi',
    shortLabel: 'Sekretariat Direksi',
    district: 'Pendukung Direksi · HO',
    categoryLabel: 'Tata Kelola Eksekutif',
    type: 'office',
    pillar: 'governance',
    unlockLevel: 11,
    department: 'executive',
    picDeptHeadSlotId: 'exec_secretary',
    picSlotPriority: ['exec_secretary'],
    linkedSlotIds: ['exec_secretary'],
    description:
      'Lini non-operasional di bawah Division Manager Hubungan Korporat untuk agenda rapat Dewan Direksi, protokol VIP, dan tata kelola eksekutif.',
    roleImpactNote: 'Terbuka di Lv.11 · PIC minimal Dept. Head Sekretaris & Protokol Direksi.',
  },
  {
    id: 'line_exec_legal',
    name: 'Lini Hukum Korporat & Kepatuhan',
    shortLabel: 'Legal & Compliance',
    district: 'Pendukung Direksi · HO',
    categoryLabel: 'Kepatuhan & Kontrak Grup',
    type: 'office',
    pillar: 'governance',
    unlockLevel: 12,
    department: 'executive',
    picDeptHeadSlotId: 'exec_legal',
    picSlotPriority: ['exec_legal'],
    linkedSlotIds: ['exec_legal'],
    description:
      'Lini non-operasional untuk kepatuhan hukum lintas anak usaha, peninjauan kontrak korporat, dan perlindungan risiko regulasi.',
    roleImpactNote: 'Terbuka di Lv.12 · PIC minimal Dept. Head Corporate Legal & Compliance.',
  },

  // 3-6: Lini Bisnis & Korporat HO (4 Dept. Head)
  {
    id: 'line_ho_tech',
    name: 'Lini Teknologi, Produk & Data',
    shortLabel: 'Teknologi & Produk',
    district: 'Kantor Pusat (HO)',
    categoryLabel: 'Software, UI/UX, QA & IT',
    type: 'hub',
    pillar: 'ho_core',
    unlockLevel: 6,
    department: 'tech',
    picDeptHeadSlotId: 'head_tech',
    picSlotPriority: ['head_tech'],
    linkedSlotIds: [
      'head_tech',
      'sec_eng',
      'sec_product',
      'staff_swe',
      'nonstaff_itsupp',
      'staff_qa',
      'nonstaff_data',
    ],
    description:
      'Pusat pengembangan sistem inti, produk digital, desain UI/UX, jaminan mutu (QA), dan infrastruktur IT perusahaan.',
    roleImpactNote: 'Terbuka di Lv.6 · PIC minimal Dept. Head of Technology.',
  },
  {
    id: 'line_ho_marketing',
    name: 'Lini Pemasaran, Ritel & Penjualan',
    shortLabel: 'Pemasaran & Sales',
    district: 'Kantor Pusat & Cabang',
    categoryLabel: 'Penjualan B2B & Digital Growth',
    type: 'store',
    pillar: 'ho_core',
    unlockLevel: 6,
    department: 'marketing',
    picDeptHeadSlotId: 'head_marketing',
    picSlotPriority: ['head_marketing'],
    linkedSlotIds: [
      'head_marketing',
      'sec_sales',
      'sec_growth',
      'staff_ae',
      'nonstaff_field',
      'staff_content',
      'nonstaff_admin_mkt',
    ],
    description:
      'Lini komersial yang memadukan penjualan korporat B2B, tim lapangan, kampanye iklan berbayar, serta pengelolaan kanal digital.',
    roleImpactNote: 'Terbuka di Lv.6 · PIC minimal Dept. Head of Marketing & Sales.',
  },
  {
    id: 'line_ho_finance',
    name: 'Lini Keuangan, Pajak & Fasilitas',
    shortLabel: 'Keuangan & GA',
    district: 'Kantor Pusat (HO)',
    categoryLabel: 'Treasury, Pajak & Umum',
    type: 'office',
    pillar: 'ho_core',
    unlockLevel: 7,
    department: 'finance',
    picDeptHeadSlotId: 'head_finance',
    picSlotPriority: ['head_finance'],
    linkedSlotIds: [
      'head_finance',
      'sec_acc',
      'sec_ops',
      'staff_tax',
      'nonstaff_courier',
      'staff_ops',
      'nonstaff_ga',
    ],
    description:
      'Unit kendali arus kas, akuntansi, pelaporan pajak, pengendalian biaya overhead, serta layanan operasional gedung HO.',
    roleImpactNote: 'Terbuka di Lv.7 · PIC minimal Dept. Head of Finance & Ops.',
  },
  {
    id: 'line_ho_hr',
    name: 'Lini SDM, Rekrutmen & Akademi Talenta',
    shortLabel: 'SDM & Talenta',
    district: 'Kantor Pusat (HO)',
    categoryLabel: 'Human Capital & Payroll',
    type: 'office',
    pillar: 'ho_core',
    unlockLevel: 7,
    department: 'hr',
    picDeptHeadSlotId: 'head_hr',
    picSlotPriority: ['head_hr'],
    linkedSlotIds: ['head_hr', 'sec_talent', 'staff_hr', 'nonstaff_front'],
    description:
      'Sentra rekrutmen talenta, manajemen moral karyawan, sistem penggajian, dan pengembangan kompetensi di seluruh lini.',
    roleImpactNote: 'Terbuka di Lv.7 · PIC minimal Dept. Head of People & HR.',
  },

  // 7-10: Lini Operasi, K3, Enviro & Logistik HO (4 Dept. Head)
  {
    id: 'line_ho_operations',
    name: 'Lini Operasional & Produksi Induk',
    shortLabel: 'Operasi Induk',
    district: 'Kantor Pusat & Lapangan',
    categoryLabel: 'Manajemen Produksi HO',
    type: 'branch',
    pillar: 'ho_ops',
    unlockLevel: 6,
    department: 'operations',
    picDeptHeadSlotId: 'head_operations',
    picSlotPriority: ['head_operations'],
    linkedSlotIds: ['head_operations', 'sec_ops_plant', 'staff_ops_ctrl', 'nonstaff_operator'],
    description:
      'Lini standar eksekusi operasi pusat, perencanaan kapasitas kerja, dan koordinasi tim produksi induk sebelum ekspansi Plant.',
    roleImpactNote: 'Terbuka di Lv.6 · PIC minimal Dept. Head of Operations & Production.',
  },
  {
    id: 'line_ho_safety',
    name: 'Lini Keselamatan Kerja & K3 (HSE)',
    shortLabel: 'Safety & K3 HO',
    district: 'Kantor Pusat & Proyek',
    categoryLabel: 'Zero Accident & Tanggap Darurat',
    type: 'office',
    pillar: 'ho_ops',
    unlockLevel: 6,
    department: 'safety',
    picDeptHeadSlotId: 'head_safety',
    picSlotPriority: ['head_safety'],
    linkedSlotIds: ['head_safety', 'sec_safety', 'staff_safety', 'nonstaff_safety'],
    description:
      'Pusat pengawasan keselamatan kerja (K3), inspeksi APD, kepatuhan izin kerja berisiko, dan mitigasi insiden operasional.',
    roleImpactNote: 'Terbuka di Lv.6 · PIC minimal Dept. Head of Safety & K3 (HSE).',
  },
  {
    id: 'line_ho_enviro',
    name: 'Lini Lingkungan Hidup & ESG (Enviro)',
    shortLabel: 'Enviro & ESG HO',
    district: 'Kantor Pusat & Proyek',
    categoryLabel: 'AMDAL, Limbah & ESG',
    type: 'office',
    pillar: 'ho_ops',
    unlockLevel: 7,
    department: 'enviro',
    picDeptHeadSlotId: 'head_enviro',
    picSlotPriority: ['head_enviro'],
    linkedSlotIds: ['head_enviro', 'sec_enviro', 'staff_enviro', 'nonstaff_enviro'],
    description:
      'Lini pengendalian baku mutu lingkungan, pengelolaan IPAL, kepatuhan AMDAL, dan penyusunan standar keberlanjutan ESG.',
    roleImpactNote: 'Terbuka di Lv.7 · PIC minimal Dept. Head of Environment & ESG.',
  },
  {
    id: 'line_ho_supply',
    name: 'Lini Rantai Pasok, Gudang & Logistik',
    shortLabel: 'Supply Chain & Gudang',
    district: 'Jaringan Distribusi Nasional',
    categoryLabel: 'Pengadaan & Distribusi',
    type: 'warehouse',
    pillar: 'ho_ops',
    unlockLevel: 7,
    department: 'supply_chain',
    picDeptHeadSlotId: 'head_supply',
    picSlotPriority: ['head_supply'],
    linkedSlotIds: ['head_supply', 'sec_supply', 'staff_supply', 'nonstaff_warehouse'],
    description:
      'Hub pengadaan bahan baku, pengendalian inventaris gudang pusat, serta orkestrasi armada distribusi lintas wilayah.',
    roleImpactNote: 'Terbuka di Lv.7 · PIC minimal Dept. Head of Supply Chain & Logistics.',
  },

  // 11-20: 10 Lini Operasional Plant (10 Dept. Head)
  ...BUSINESS_PLANTS.map(makePlantOpsLine),

  // 21-30: 10 Lini Safety & Enviro Plant (10 Dept. Head)
  ...BUSINESS_PLANTS.map(makePlantHseLine),
];

export function resolveLocationRuntime(
  loc: BusinessLocationSpec,
  state: CompanyState,
  projection: MonthlyProjection
): BusinessLocationRuntime {
  const foundedPlantIds = getFoundedPlantIds(state);
  const isLevelUnlocked = state.companyLevel >= loc.unlockLevel;
  const isPlantBuilt = !loc.requiresPlantId || foundedPlantIds.includes(loc.requiresPlantId);
  const isUnlocked = isLevelUnlocked && isPlantBuilt;

  const districtScaleLabel =
    state.companyLevel >= 18
      ? 'Konglomerasi Puncak'
      : state.companyLevel >= 12
      ? 'Konglomerasi'
      : state.companyLevel >= 8
      ? 'Korporasi'
      : state.companyLevel >= 4
      ? 'Ekspansi'
      : 'Rintisan';

  const deptEntry = projection.departmentBreakdown[loc.department];
  const deptKpiScore = deptEntry?.kpiScore ?? 0;

  if (!isUnlocked) {
    const plantSpec = loc.requiresPlantId ? getPlantSpecById(loc.requiresPlantId) : undefined;
    const lockedLabel = !isLevelUnlocked
      ? `Terbuka Lv. ${loc.unlockLevel}`
      : `Bangun ${plantSpec?.shortLabel ?? 'Plant'}`;
    const lockedAdvisory =
      isLevelUnlocked && !isPlantBuilt && plantSpec
        ? `Perusahaan sudah Lv.${state.companyLevel}. Dirikan ${plantSpec.defaultName} di tab Ekspansi → Bisnis & Plant untuk mengaktifkan lini ini.`
        : undefined;

    return {
      spec: loc,
      isUnlocked: false,
      isLevelUnlocked,
      isPlantBuilt,
      healthStatus: 'locked',
      statusLabel: lockedLabel,
      picSlotId: null,
      picEmployee: null,
      picCareerLevel: null,
      isCeoPic: false,
      recommendedSlotId: null,
      recommendedSlotTitle: null,
      teamEmployees: [],
      teamHeadcount: 0,
      unlockedSlotCount: 0,
      filledSlotCount: 0,
      monthlyRevenueContribution: 0,
      monthlyPayroll: 0,
      deptKpiScore: 0,
      districtScaleLabel,
      advisoryNote: lockedAdvisory,
    };
  }

  let picSlotId: string | null = null;
  let picEmployee: Employee | null = null;
  let isCeoPic = false;

  for (const candidateSlotId of loc.picSlotPriority) {
    if (candidateSlotId === 'ceo') {
      picSlotId = 'ceo';
      isCeoPic = true;
      break;
    }
    const emp = state.employees[candidateSlotId];
    if (emp) {
      picSlotId = candidateSlotId;
      picEmployee = emp;
      break;
    }
  }

  let recommendedSlotId: string | null = null;
  let recommendedSlotTitle: string | null = null;
  for (const candidateSlotId of loc.picSlotPriority) {
    if (candidateSlotId === 'ceo') continue;
    const slot = getSlotById(candidateSlotId);
    if (
      slot &&
      isSlotUnlockedAtLevel(slot, state.companyLevel, foundedPlantIds, state.employees) &&
      !state.employees[candidateSlotId]
    ) {
      recommendedSlotId = slot.slotId;
      recommendedSlotTitle = slot.roleTitle;
      break;
    }
  }
  if (!recommendedSlotId) {
    for (const linkedId of loc.linkedSlotIds) {
      const slot = getSlotById(linkedId);
      if (
        slot &&
        isSlotUnlockedAtLevel(slot, state.companyLevel, foundedPlantIds, state.employees) &&
        !state.employees[linkedId]
      ) {
        recommendedSlotId = slot.slotId;
        recommendedSlotTitle = slot.roleTitle;
        break;
      }
    }
  }

  const teamEmployees: Employee[] = [];
  const seenIds = new Set<string>();
  let unlockedSlotCount = loc.id === 'hq_main' ? 1 : 0;
  let filledSlotCount = loc.id === 'hq_main' ? 1 : 0;

  for (const linkedId of loc.linkedSlotIds) {
    const slot = getSlotById(linkedId);
    if (slot && isSlotUnlockedAtLevel(slot, state.companyLevel, foundedPlantIds, state.employees)) {
      unlockedSlotCount += 1;
    }
    const emp = state.employees[linkedId];
    if (emp && !seenIds.has(emp.id)) {
      seenIds.add(emp.id);
      teamEmployees.push(emp);
      filledSlotCount += 1;
    }
  }

  let teamHeadcount =
    (loc.id === 'hq_main' ? 1 : 0) +
    teamEmployees.reduce((sum, emp) => sum + getEmployeeUnitCount(emp), 0);

  let monthlyRevenueContribution = 0;
  let monthlyPayroll = 0;

  for (const emp of teamEmployees) {
    const units = getEmployeeUnitCount(emp);
    const deptMult = projection.departmentBreakdown[emp.department]?.performanceMultiplier ?? 1;
    monthlyRevenueContribution += Math.round(
      getEmployeePerPersonOutput(emp, state) * units * deptMult
    );
    monthlyPayroll += Math.round(emp.baseSalary * (1 + emp.bonusPercent / 100)) * units;
  }

  if (loc.id === 'hq_main') {
    const ceoSkill = computeOverallSkill(getCeoEffectiveSkills(state));
    const execMult = projection.departmentBreakdown.executive?.performanceMultiplier ?? 1;
    const ceoDirect = Math.round(
      10_000_000 * getCoreSkillRevenueMultiplier(ceoSkill) * execMult
    );
    monthlyRevenueContribution += ceoDirect;
    monthlyPayroll += projection.ceoDraw;
    teamHeadcount = Math.max(1, teamHeadcount);
  }

  const requiredDeptHeadSlot = getSlotById(loc.picDeptHeadSlotId);
  let advisoryNote: string | undefined;
  if (loc.id === 'hq_main' && state.companyLevel >= 10 && !state.employees['gm_main']) {
    advisoryNote =
      'Kursi Plant Head / GM HO sudah terbuka dan kosong — Anda (CEO & Ketua BOD) sementara merangkap kendali HO.';
  } else if (!picSlotId) {
    advisoryNote = `Lini ini mewajibkan PIC minimal Dept. Head. Segera isi posisi ${
      recommendedSlotTitle ?? requiredDeptHeadSlot?.roleTitle ?? 'Dept. Head'
    }.`;
  } else if (picEmployee && deptKpiScore > 0 && deptKpiScore < 65) {
    advisoryNote = `Skor KPI unit ${deptKpiScore} perlu perhatian agar output lini bisnis maksimal.`;
  }

  let healthStatus: LocationHealthStatus = 'active';
  let statusLabel = 'Aktif Beroperasi';

  if (!picSlotId) {
    healthStatus = 'needs_pic';
    statusLabel = 'Butuh PIC · Min. Dept. Head';
  } else if (deptKpiScore >= 80 && teamEmployees.length > 0) {
    healthStatus = 'thriving';
    statusLabel = 'Performa Prima';
  } else if (isCeoPic) {
    healthStatus = 'active';
    statusLabel = state.employees['gm_main'] ? 'Dipimpin GM' : 'Dikawal CEO';
  }

  return {
    spec: loc,
    isUnlocked: true,
    isLevelUnlocked,
    isPlantBuilt,
    healthStatus,
    statusLabel,
    picSlotId,
    picEmployee,
    picCareerLevel: picEmployee ? getEmployeeCareerLevel(picEmployee) : isCeoPic ? 20 : null,
    isCeoPic,
    recommendedSlotId,
    recommendedSlotTitle,
    teamEmployees,
    teamHeadcount,
    unlockedSlotCount,
    filledSlotCount,
    monthlyRevenueContribution,
    monthlyPayroll,
    deptKpiScore,
    districtScaleLabel,
    advisoryNote,
  };
}
