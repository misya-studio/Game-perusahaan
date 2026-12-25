import {
  Candidate,
  CompanyLevelSpec,
  CompanyState,
  CorporateEvent,
  DepartmentId,
  DeptSkillKey,
  EducationLevel,
  Employee,
  EmployeeDeptSkills,
  EmployeeSkills,
  EmployeeTrait,
  EmploymentClass,
  MonthlyActivity,
  OrgSlot,
  PersonalPerk,
  TrainingProgram,
} from '../types/game';
import {
  COLLEGE_MAJORS,
  DEPT_SKILL_META,
  computeOverallSkill,
  computeSkillAdjustedSalary,
  createEmptyDeptSkills,
  getCoreSkillRevenueMultiplier,
  getMajorSpec,
} from '../utils/formatters';
import {
  FEMALE_AVATARS,
  MALE_AVATARS,
  getAvatarStyleById,
} from './avatarCatalog';
import { normalizePersonName, pickUniqueEmployeeName } from './namePool';
import { PLANT_ORG_SLOTS, getPlantBonusEmployeeCap } from './businessPlants';

export const DEFAULT_CEO_AVATAR_ID = 'art_m_01';
export const MAX_COMPANY_LEVEL = 20;
export const MAX_EMPLOYEES_CAP = 500;

export const COMPANY_LEVELS: CompanyLevelSpec[] = [
  {
    level: 1,
    title: 'Rintisan Mikro',
    scaleBracket: 'Puluhan Juta',
    maxEmployees: 2,
    upgradeCost: 0,
    marketMultiplier: 1.0,
    valuationScale: 0.06,
    baseOverhead: 1_800_000,
    perHeadOverhead: 1_400_000,
    unlockSummary:
      'Posisi awal Staff & Non-Staff terbuka di bawah CEO (Software Engineer, Account Executive, IT Support, Operator · maks. 2 karyawan).',
  },
  {
    level: 2,
    title: 'Usaha Berkembang',
    scaleBracket: 'Puluhan Juta',
    maxEmployees: 4,
    upgradeCost: 15_000_000,
    marketMultiplier: 1.01,
    valuationScale: 0.09,
    baseOverhead: 2_800_000,
    perHeadOverhead: 1_450_000,
    unlockSummary:
      'Tambahan posisi Staff & Non-Staff (Finance Tax, UI/UX & QA, Content, Resepsionis, Patroli K3 · maks. 4 karyawan).',
  },
  {
    level: 3,
    title: 'Tim Fungsional',
    scaleBracket: 'Puluhan Juta',
    maxEmployees: 7,
    upgradeCost: 30_000_000,
    marketMultiplier: 1.02,
    valuationScale: 0.13,
    baseOverhead: 4_200_000,
    perHeadOverhead: 1_550_000,
    unlockSummary:
      'Seluruh posisi Staff & Non-Staff HO terbuka (Operasi, HR, K3, Enviro, Logistik · maks. 7 karyawan).',
  },
  {
    level: 4,
    title: 'Perusahaan Kecil',
    scaleBracket: 'Ratusan Juta',
    maxEmployees: 10,
    upgradeCost: 65_000_000,
    marketMultiplier: 1.03,
    valuationScale: 0.18,
    baseOverhead: 6_000_000,
    perHeadOverhead: 1_650_000,
    unlockSummary:
      'Section Head lini inti terbuka (Engineering, Sales, Accounting, Produksi, K3 · butuh 6+ SDM HO · maks. 10 karyawan).',
  },
  {
    level: 5,
    title: 'Menengah Awal',
    scaleBracket: 'Ratusan Juta',
    maxEmployees: 14,
    upgradeCost: 120_000_000,
    marketMultiplier: 1.04,
    valuationScale: 0.24,
    baseOverhead: 8_200_000,
    perHeadOverhead: 1_750_000,
    unlockSummary:
      'Seluruh Section Head HO terbuka (Product & QA, Digital Growth, Ops & GA, Talent, Enviro, Gudang · maks. 14 karyawan).',
  },
  {
    level: 6,
    title: 'Perusahaan Menengah',
    scaleBracket: 'Ratusan Juta',
    maxEmployees: 18,
    upgradeCost: 220_000_000,
    marketMultiplier: 1.05,
    valuationScale: 0.32,
    baseOverhead: 11_000_000,
    perHeadOverhead: 1_800_000,
    unlockSummary:
      'Dept. Head lini utama terbuka (Technology, Marketing & Sales, Operations, Safety K3 · butuh 13+ SDM HO · maks. 18 karyawan).',
  },
  {
    level: 7,
    title: 'Perusahaan Ekspansif',
    scaleBracket: 'Ratusan Juta',
    maxEmployees: 22,
    upgradeCost: 380_000_000,
    marketMultiplier: 1.06,
    valuationScale: 0.45,
    baseOverhead: 14_000_000,
    perHeadOverhead: 1_850_000,
    unlockSummary:
      'Dept. Head Finance, HR, Environment & ESG, serta Supply Chain terbuka (butuh 13+ SDM HO · maks. 22 karyawan).',
  },
  {
    level: 8,
    title: 'Korporasi Regional',
    scaleBracket: 'Milyaran',
    maxEmployees: 26,
    upgradeCost: 650_000_000,
    marketMultiplier: 1.07,
    valuationScale: 0.75,
    baseOverhead: 17_500_000,
    perHeadOverhead: 1_900_000,
    unlockSummary:
      'Division Head Bisnis & Teknologi terbuka membawahi para Dept. Head (butuh 20+ SDM HO · maks. 26 karyawan).',
  },
  {
    level: 9,
    title: 'Korporasi Nasional',
    scaleBracket: 'Milyaran',
    maxEmployees: 32,
    upgradeCost: 1_050_000_000,
    marketMultiplier: 1.08,
    valuationScale: 1.1,
    baseOverhead: 21_000_000,
    perHeadOverhead: 1_950_000,
    unlockSummary:
      'Division Head Keuangan/SDM & Operasi/K3/Enviro terbuka melengkapi jajaran divisi (butuh 20+ SDM HO · maks. 32 karyawan).',
  },
  {
    level: 10,
    title: 'Korporasi Terintegrasi',
    scaleBracket: 'Milyaran',
    maxEmployees: 42,
    upgradeCost: 1_650_000_000,
    marketMultiplier: 1.09,
    valuationScale: 1.45,
    baseOverhead: 24_000_000,
    perHeadOverhead: 2_000_000,
    unlockSummary:
      'Plant Head / General Manager HO (butuh 26+ SDM HO) & Plant Ekspansi #1 terbuka · maks. 42 karyawan.',
  },
  {
    level: 11,
    title: 'Grup Usaha Multi-Unit',
    scaleBracket: 'Milyaran',
    maxEmployees: 60,
    upgradeCost: 2_400_000_000,
    marketMultiplier: 1.1,
    valuationScale: 1.7,
    baseOverhead: 30_000_000,
    perHeadOverhead: 2_020_000,
    unlockSummary:
      'Divisi Pendukung Direksi (Division Head & Dept. Head Sekretaris) terbuka · kuota 60 karyawan.',
  },
  {
    level: 12,
    title: 'Perusahaan Skala Besar',
    scaleBracket: 'Milyaran',
    maxEmployees: 85,
    upgradeCost: 3_600_000_000,
    marketMultiplier: 1.11,
    valuationScale: 1.95,
    baseOverhead: 38_000_000,
    perHeadOverhead: 2_050_000,
    unlockSummary:
      'CEO resmi merangkap Ketua BOD (Board of Directors) & Dept. Head Legal Direksi terbuka · maks. 85 karyawan.',
  },
  {
    level: 13,
    title: 'Korporasi Lintas Wilayah',
    scaleBracket: 'Milyaran',
    maxEmployees: 115,
    upgradeCost: 5_400_000_000,
    marketMultiplier: 1.115,
    valuationScale: 2.2,
    baseOverhead: 46_000_000,
    perHeadOverhead: 2_080_000,
    unlockSummary: 'Pilar Bisnis Agroindustri & perluasan lini lintas wilayah terbuka + kuota 115 karyawan.',
  },
  {
    level: 14,
    title: 'Korporasi Utama',
    scaleBracket: 'Milyaran',
    maxEmployees: 150,
    upgradeCost: 8_000_000_000,
    marketMultiplier: 1.12,
    valuationScale: 2.45,
    baseOverhead: 56_000_000,
    perHeadOverhead: 2_100_000,
    unlockSummary: 'Direktur Strategi & Investasi (Board of Directors) terbuka · kuota maksimal 150 karyawan.',
  },
  {
    level: 15,
    title: 'Konglomerasi Nasional',
    scaleBracket: 'Milyaran',
    maxEmployees: 195,
    upgradeCost: 11_500_000_000,
    marketMultiplier: 1.13,
    valuationScale: 2.7,
    baseOverhead: 66_000_000,
    perHeadOverhead: 2_120_000,
    unlockSummary: 'Kepala Hubungan Investor & Korporat (non-ops) terbuka bersama kuota hingga 195 karyawan.',
  },
  {
    level: 16,
    title: 'Raksasa Industri',
    scaleBracket: 'Milyaran',
    maxEmployees: 245,
    upgradeCost: 16_000_000_000,
    marketMultiplier: 1.135,
    valuationScale: 2.95,
    baseOverhead: 76_000_000,
    perHeadOverhead: 2_140_000,
    unlockSummary: 'Direktur Audit & Tata Kelola (Board of Directors) melengkapi Dewan Direksi · maks. 245 karyawan.',
  },
  {
    level: 17,
    title: 'Grup Korporasi Elit',
    scaleBracket: 'Milyaran',
    maxEmployees: 300,
    upgradeCost: 22_000_000_000,
    marketMultiplier: 1.14,
    valuationScale: 3.2,
    baseOverhead: 86_000_000,
    perHeadOverhead: 2_160_000,
    unlockSummary: 'Memasuki jajaran korporasi elit berkapasitas 300 karyawan.',
  },
  {
    level: 18,
    title: 'Holding Multinasional',
    scaleBracket: 'Puluhan Miliar',
    maxEmployees: 360,
    upgradeCost: 30_000_000_000,
    marketMultiplier: 1.145,
    valuationScale: 3.45,
    baseOverhead: 98_000_000,
    perHeadOverhead: 2_180_000,
    unlockSummary: 'Ekspansi holding multinasional skala Puluhan Miliar · maks. 360 karyawan.',
  },
  {
    level: 19,
    title: 'Imperium Bisnis Global',
    scaleBracket: 'Puluhan Miliar',
    maxEmployees: 430,
    upgradeCost: 40_000_000_000,
    marketMultiplier: 1.15,
    valuationScale: 3.7,
    baseOverhead: 110_000_000,
    perHeadOverhead: 2_190_000,
    unlockSummary: 'Kapasitas organisasi diperluas menuju puncak dengan 430 karyawan.',
  },
  {
    level: 20,
    title: 'Konglomerasi Puncak',
    scaleBracket: 'Puluhan Miliar',
    maxEmployees: 500,
    upgradeCost: 55_000_000_000,
    marketMultiplier: 1.16,
    valuationScale: 4.0,
    baseOverhead: 120_000_000,
    perHeadOverhead: 2_200_000,
    unlockSummary: 'Level maksimal korporasi puncak dengan kapasitas penuh 500 karyawan!',
  },
];

export function getCompanyLevelSpec(level: number): CompanyLevelSpec {
  const clamped = Math.max(1, Math.min(MAX_COMPANY_LEVEL, Math.round(level)));
  return COMPANY_LEVELS[clamped - 1];
}

export function getEffectiveMaxEmployees(
  state: Pick<CompanyState, 'companyLevel' | 'foundedPlants'>
): number {
  return getCompanyLevelSpec(state.companyLevel).maxEmployees + getPlantBonusEmployeeCap(state);
}

/**
 * 6-Tier Downward Organizational Structure:
 * Tier 1: CEO (Anda)
 * Tier 2: Plant Head / General Manager
 * Tier 3: Division Head / Manager
 * Tier 4: Department Head
 * Tier 5: Section Head
 * Tier 6: Staff & Non-Staff
 */
export const ORG_SLOTS: OrgSlot[] = [
  // ==========================================
  // BOARD OF DIRECTORS / DEWAN DIREKSI (Ketua BOD dirangkap CEO, Anggota Lv. 14+)
  // ==========================================
  {
    slotId: 'board_strategy',
    roleTitle: 'Direktur Strategi & Investasi (Board)',
    department: 'executive',
    tier: 1,
    employmentClass: 'board_director',
    slotBranch: 'board',
    minLevel: 14,
    parentSlotId: null,
    defaultMarketSalary: 72_000_000,
    defaultBaseRevenue: 100_000_000,
    recruitmentCost: 36_000_000,
    description:
      'Anggota Board of Directors yang mengawal ekspansi modal, kemitraan korporat, dan nilai perusahaan jangka panjang.',
  },
  {
    slotId: 'board_audit',
    roleTitle: 'Direktur Audit & Tata Kelola (Board)',
    department: 'executive',
    tier: 1,
    employmentClass: 'board_director',
    slotBranch: 'board',
    minLevel: 16,
    parentSlotId: null,
    defaultMarketSalary: 68_000_000,
    defaultBaseRevenue: 92_000_000,
    recruitmentCost: 34_000_000,
    description:
      'Anggota Board of Directors yang menjaga tata kelola korporasi, manajemen risiko, dan keandalan laporan bisnis.',
  },

  // ==========================================
  // PENDUKUNG DIREKSI · JALUR NON-OPERASIONAL (Division Head -> Dept. Head saja, Lv. 11+)
  // ==========================================
  {
    slotId: 'exec_affairs',
    roleTitle: 'Division Manager · Hubungan Korporat & Direksi',
    department: 'executive',
    tier: 3,
    employmentClass: 'division_head',
    slotBranch: 'exec_support',
    minLevel: 11,
    parentSlotId: 'ceo',
    defaultMarketSalary: 40_000_000,
    defaultBaseRevenue: 52_000_000,
    recruitmentCost: 19_000_000,
    description:
      'Pimpinan non-operasional (Division Head) di bawah CEO yang mengoordinasikan sekretariat direksi, legal korporat, dan hubungan investor.',
  },
  {
    slotId: 'exec_secretary',
    roleTitle: 'Dept. Head · Sekretaris & Protokol Direksi',
    department: 'executive',
    tier: 4,
    employmentClass: 'dept_head',
    slotBranch: 'exec_support',
    minLevel: 11,
    parentSlotId: 'exec_affairs',
    defaultMarketSalary: 26_000_000,
    defaultBaseRevenue: 32_000_000,
    recruitmentCost: 11_500_000,
    description:
      'Kepala departemen non-operasional untuk agenda rapat direksi, keprotokolan VIP, dan efisiensi tata kelola eksekutif.',
  },
  {
    slotId: 'exec_legal',
    roleTitle: 'Dept. Head · Corporate Legal & Compliance',
    department: 'executive',
    tier: 4,
    employmentClass: 'dept_head',
    slotBranch: 'exec_support',
    minLevel: 12,
    parentSlotId: 'exec_affairs',
    defaultMarketSalary: 32_000_000,
    defaultBaseRevenue: 38_000_000,
    recruitmentCost: 15_000_000,
    description:
      'Kepala departemen non-operasional yang menangani kepatuhan hukum, kontrak korporat, dan menekan risiko biaya tak terduga.',
  },

  // ==========================================
  // TIER 2: PLANT HEAD / GENERAL MANAGER (di bawah CEO)
  // ==========================================
  {
    slotId: 'gm_main',
    roleTitle: 'Plant Head / General Manager',
    department: 'division',
    tier: 2,
    employmentClass: 'general_manager',
    minLevel: 10,
    minHoHeadcount: 26,
    parentSlotId: 'ceo',
    defaultMarketSalary: 56_000_000,
    defaultBaseRevenue: 76_000_000,
    recruitmentCost: 26_000_000,
    description:
      'Memimpin seluruh operasi bisnis di bawah CEO dan mengoordinasikan para Division Head / Manager.',
  },

  // ==========================================
  // TIER 3: DIVISION HEAD / MANAGER (di bawah Plant Head / GM)
  // ==========================================
  {
    slotId: 'div_biztech',
    roleTitle: 'Division Manager · Bisnis & Teknologi',
    department: 'division',
    tier: 3,
    employmentClass: 'division_head',
    minLevel: 8,
    minHoHeadcount: 20,
    parentSlotId: 'gm_main',
    defaultMarketSalary: 38_000_000,
    defaultBaseRevenue: 52_000_000,
    recruitmentCost: 18_000_000,
    description:
      'Memimpin Divisi Bisnis & Teknologi. Membawahi Dept. Head Teknologi dan Dept. Head Pemasaran.',
  },
  {
    slotId: 'div_corp',
    roleTitle: 'Division Manager · Keuangan, Ops & SDM',
    department: 'division',
    tier: 3,
    employmentClass: 'division_head',
    minLevel: 9,
    minHoHeadcount: 20,
    parentSlotId: 'gm_main',
    defaultMarketSalary: 36_000_000,
    defaultBaseRevenue: 44_000_000,
    recruitmentCost: 16_000_000,
    description:
      'Memimpin Divisi Korporat. Membawahi Dept. Head Keuangan & Ops serta Dept. Head SDM.',
  },

  // ==========================================
  // TIER 4: DEPARTMENT HEAD (di bawah Division Head)
  // ==========================================
  {
    slotId: 'head_tech',
    roleTitle: 'Dept. Head of Technology',
    department: 'tech',
    tier: 4,
    employmentClass: 'dept_head',
    minLevel: 6,
    minHoHeadcount: 13,
    parentSlotId: 'div_biztech',
    defaultMarketSalary: 28_000_000,
    defaultBaseRevenue: 42_000_000,
    recruitmentCost: 13_000_000,
    description:
      'Memimpin departemen Teknologi & Produk. Mendongkrak produktivitas Section Head dan tim IT.',
  },
  {
    slotId: 'head_marketing',
    roleTitle: 'Dept. Head of Marketing & Sales',
    department: 'marketing',
    tier: 4,
    employmentClass: 'dept_head',
    minLevel: 6,
    minHoHeadcount: 13,
    parentSlotId: 'div_biztech',
    defaultMarketSalary: 27_000_000,
    defaultBaseRevenue: 44_000_000,
    recruitmentCost: 12_500_000,
    description:
      'Mengatur strategi penjualan & kampanye. Meningkatkan omzet seluruh tim Pemasaran.',
  },
  {
    slotId: 'head_finance',
    roleTitle: 'Dept. Head of Finance & Ops',
    department: 'finance',
    tier: 4,
    employmentClass: 'dept_head',
    minLevel: 7,
    minHoHeadcount: 13,
    parentSlotId: 'div_corp',
    defaultMarketSalary: 26_000_000,
    defaultBaseRevenue: 32_000_000,
    recruitmentCost: 12_000_000,
    description:
      'Menjaga arus kas dan memangkas pemborosan biaya operasional kantor hingga 26%.',
  },
  {
    slotId: 'head_hr',
    roleTitle: 'Dept. Head of People & HR',
    department: 'hr',
    tier: 4,
    employmentClass: 'dept_head',
    minLevel: 7,
    minHoHeadcount: 13,
    parentSlotId: 'div_corp',
    defaultMarketSalary: 24_000_000,
    defaultBaseRevenue: 28_000_000,
    recruitmentCost: 10_500_000,
    description:
      'Menjaga moral seluruh karyawan perusahaan tetap stabil dan memangkas biaya rekrutmen.',
  },

  // ==========================================
  // TIER 5: SECTION HEAD (di bawah Dept. Head)
  // ==========================================
  {
    slotId: 'sec_eng',
    roleTitle: 'Section Head Engineering',
    department: 'tech',
    tier: 5,
    employmentClass: 'section_head',
    minLevel: 4,
    minHoHeadcount: 6,
    parentSlotId: 'head_tech',
    defaultMarketSalary: 18_000_000,
    defaultBaseRevenue: 27_000_000,
    recruitmentCost: 6_500_000,
    description: 'Mengawasi pengembangan sistem inti serta membawahi Staff & Non-Staff IT.',
  },
  {
    slotId: 'sec_product',
    roleTitle: 'Section Head Product & QA',
    department: 'tech',
    tier: 5,
    employmentClass: 'section_head',
    minLevel: 5,
    minHoHeadcount: 6,
    parentSlotId: 'head_tech',
    defaultMarketSalary: 16_500_000,
    defaultBaseRevenue: 24_500_000,
    recruitmentCost: 6_000_000,
    description: 'Mengelola kualitas produk, desain antarmuka, dan tim penguji.',
  },
  {
    slotId: 'sec_sales',
    roleTitle: 'Section Head Enterprise Sales',
    department: 'marketing',
    tier: 5,
    employmentClass: 'section_head',
    minLevel: 4,
    minHoHeadcount: 6,
    parentSlotId: 'head_marketing',
    defaultMarketSalary: 17_500_000,
    defaultBaseRevenue: 28_000_000,
    recruitmentCost: 6_500_000,
    description: 'Memimpin eksekusi penjualan B2B dan tim sales lapangan.',
  },
  {
    slotId: 'sec_growth',
    roleTitle: 'Section Head Digital Growth',
    department: 'marketing',
    tier: 5,
    employmentClass: 'section_head',
    minLevel: 5,
    minHoHeadcount: 6,
    parentSlotId: 'head_marketing',
    defaultMarketSalary: 15_500_000,
    defaultBaseRevenue: 24_000_000,
    recruitmentCost: 5_500_000,
    description: 'Mengatur iklan digital, konten merek, dan admin media sosial.',
  },
  {
    slotId: 'sec_acc',
    roleTitle: 'Section Head Accounting & Tax',
    department: 'finance',
    tier: 5,
    employmentClass: 'section_head',
    minLevel: 4,
    minHoHeadcount: 6,
    parentSlotId: 'head_finance',
    defaultMarketSalary: 16_000_000,
    defaultBaseRevenue: 20_500_000,
    recruitmentCost: 5_500_000,
    description: 'Mengawasi laporan pajak, pembukuan, dan transaksi harian.',
  },
  {
    slotId: 'sec_ops',
    roleTitle: 'Section Head Operations & GA',
    department: 'finance',
    tier: 5,
    employmentClass: 'section_head',
    minLevel: 5,
    minHoHeadcount: 6,
    parentSlotId: 'head_finance',
    defaultMarketSalary: 15_000_000,
    defaultBaseRevenue: 20_000_000,
    recruitmentCost: 5_000_000,
    description: 'Mengatur operasional layanan dan fasilitas kantor sehari-hari.',
  },
  {
    slotId: 'sec_talent',
    roleTitle: 'Section Head Talent & Payroll',
    department: 'hr',
    tier: 5,
    employmentClass: 'section_head',
    minLevel: 5,
    minHoHeadcount: 6,
    parentSlotId: 'head_hr',
    defaultMarketSalary: 14_500_000,
    defaultBaseRevenue: 18_500_000,
    recruitmentCost: 4_800_000,
    description: 'Mengawasi proses rekrutmen, penggajian, dan resepsionis kantor.',
  },

  // ==========================================
  // TIER 6: STAFF & NON-STAFF (di bawah Section Head · terbuka sejak awal Lv.1-3)
  // ==========================================
  // Di bawah Section Head Engineering
  {
    slotId: 'staff_swe',
    roleTitle: 'Software Engineer',
    department: 'tech',
    tier: 6,
    employmentClass: 'staff',
    minLevel: 1,
    minHoHeadcount: 0,
    parentSlotId: 'sec_eng',
    defaultMarketSalary: 11_500_000,
    defaultBaseRevenue: 18_000_000,
    recruitmentCost: 3_000_000,
    description: 'Staf teknis yang mengembangkan fitur aplikasi dan API perusahaan.',
  },
  {
    slotId: 'nonstaff_itsupp',
    roleTitle: 'Teknisi & IT Support',
    department: 'tech',
    tier: 6,
    employmentClass: 'non_staff',
    minLevel: 1,
    minHoHeadcount: 0,
    parentSlotId: 'sec_eng',
    defaultMarketSalary: 6_000_000,
    defaultBaseRevenue: 9_500_000,
    recruitmentCost: 1_500_000,
    description: 'Tenaga non-staf yang menangani instalasi perangkat keras dan jaringan kantor.',
  },

  // Di bawah Section Head Product & QA
  {
    slotId: 'staff_qa',
    roleTitle: 'UI/UX & QA Analyst',
    department: 'tech',
    tier: 6,
    employmentClass: 'staff',
    minLevel: 2,
    minHoHeadcount: 0,
    parentSlotId: 'sec_product',
    defaultMarketSalary: 10_500_000,
    defaultBaseRevenue: 16_500_000,
    recruitmentCost: 2_800_000,
    description: 'Staf perancang antarmuka dan pengujian kualitas fitur sebelum rilis.',
  },
  {
    slotId: 'nonstaff_data',
    roleTitle: 'Operator Entri & Uji Data',
    department: 'tech',
    tier: 6,
    employmentClass: 'non_staff',
    minLevel: 3,
    minHoHeadcount: 0,
    parentSlotId: 'sec_product',
    defaultMarketSalary: 5_500_000,
    defaultBaseRevenue: 8_600_000,
    recruitmentCost: 1_400_000,
    description: 'Tenaga non-staf untuk input data katalog dan pengujian manual rutin.',
  },

  // Di bawah Section Head Enterprise Sales
  {
    slotId: 'staff_ae',
    roleTitle: 'Account Executive',
    department: 'marketing',
    tier: 6,
    employmentClass: 'staff',
    minLevel: 1,
    minHoHeadcount: 0,
    parentSlotId: 'sec_sales',
    defaultMarketSalary: 10_500_000,
    defaultBaseRevenue: 17_500_000,
    recruitmentCost: 2_800_000,
    description: 'Staf penjualan korporat yang melakukan presentasi dan penutupan kontrak.',
  },
  {
    slotId: 'nonstaff_field',
    roleTitle: 'Sales Lapangan & Canvasser',
    department: 'marketing',
    tier: 6,
    employmentClass: 'non_staff',
    minLevel: 3,
    minHoHeadcount: 0,
    parentSlotId: 'sec_sales',
    defaultMarketSalary: 5_800_000,
    defaultBaseRevenue: 9_600_000,
    recruitmentCost: 1_500_000,
    description: 'Tenaga non-staf untuk kunjungan langsung ke gerai dan mitra lapangan.',
  },

  // Di bawah Section Head Digital Growth
  {
    slotId: 'staff_content',
    roleTitle: 'Digital Ads & Content Staff',
    department: 'marketing',
    tier: 6,
    employmentClass: 'staff',
    minLevel: 2,
    minHoHeadcount: 0,
    parentSlotId: 'sec_growth',
    defaultMarketSalary: 9_500_000,
    defaultBaseRevenue: 15_500_000,
    recruitmentCost: 2_500_000,
    description: 'Staf pengelola kampanye berbayar dan strategi konten digital.',
  },
  {
    slotId: 'nonstaff_admin_mkt',
    roleTitle: 'Admin Media Sosial',
    department: 'marketing',
    tier: 6,
    employmentClass: 'non_staff',
    minLevel: 2,
    minHoHeadcount: 0,
    parentSlotId: 'sec_growth',
    defaultMarketSalary: 5_200_000,
    defaultBaseRevenue: 8_500_000,
    recruitmentCost: 1_200_000,
    description: 'Tenaga non-staf yang melayani pesan pelanggan dan jadwal unggahan harian.',
  },

  // Di bawah Section Head Accounting & Tax
  {
    slotId: 'staff_tax',
    roleTitle: 'Finance & Tax Analyst',
    department: 'finance',
    tier: 6,
    employmentClass: 'staff',
    minLevel: 2,
    minHoHeadcount: 0,
    parentSlotId: 'sec_acc',
    defaultMarketSalary: 9_500_000,
    defaultBaseRevenue: 14_000_000,
    recruitmentCost: 2_400_000,
    description: 'Staf akuntansi yang menyiapkan rekonsiliasi bank dan pelaporan pajak.',
  },
  {
    slotId: 'nonstaff_courier',
    roleTitle: 'Kasir & Kurir Dokumen',
    department: 'finance',
    tier: 6,
    employmentClass: 'non_staff',
    minLevel: 3,
    minHoHeadcount: 0,
    parentSlotId: 'sec_acc',
    defaultMarketSalary: 5_000_000,
    defaultBaseRevenue: 7_800_000,
    recruitmentCost: 1_200_000,
    description: 'Tenaga non-staf untuk pengantaran faktur fisik dan administrasi kas kecil.',
  },

  // Di bawah Section Head Operations & GA
  {
    slotId: 'staff_ops',
    roleTitle: 'Operations Coordinator',
    department: 'finance',
    tier: 6,
    employmentClass: 'staff',
    minLevel: 3,
    minHoHeadcount: 0,
    parentSlotId: 'sec_ops',
    defaultMarketSalary: 9_000_000,
    defaultBaseRevenue: 13_800_000,
    recruitmentCost: 2_300_000,
    description: 'Staf koordinator pemenuhan layanan dan jadwal vendor operasional.',
  },
  {
    slotId: 'nonstaff_ga',
    roleTitle: 'Driver & Keamanan Kantor',
    department: 'finance',
    tier: 6,
    employmentClass: 'non_staff',
    minLevel: 3,
    minHoHeadcount: 0,
    parentSlotId: 'sec_ops',
    defaultMarketSalary: 5_000_000,
    defaultBaseRevenue: 7_600_000,
    recruitmentCost: 1_100_000,
    description: 'Tenaga non-staf yang menjaga kelancaran mobilitas dan keamanan gedung.',
  },

  // Di bawah Section Head Talent & Payroll
  {
    slotId: 'staff_hr',
    roleTitle: 'HR Recruitment Staff',
    department: 'hr',
    tier: 6,
    employmentClass: 'staff',
    minLevel: 3,
    minHoHeadcount: 0,
    parentSlotId: 'sec_talent',
    defaultMarketSalary: 8_800_000,
    defaultBaseRevenue: 13_000_000,
    recruitmentCost: 2_200_000,
    description: 'Staf HR yang menyaring kandidat dan mengurus administrasi karyawan.',
  },
  {
    slotId: 'nonstaff_front',
    roleTitle: 'Resepsionis & Office Helper',
    department: 'hr',
    tier: 6,
    employmentClass: 'non_staff',
    minLevel: 2,
    minHoHeadcount: 0,
    parentSlotId: 'sec_talent',
    defaultMarketSalary: 4_800_000,
    defaultBaseRevenue: 7_300_000,
    recruitmentCost: 1_000_000,
    description: 'Tenaga non-staf yang menyambut tamu dan menjaga kenyamanan ruang kerja.',
  },

  // ==========================================
  // DIVISI BARU: OPERASIONAL, SAFETY / K3, ENVIRO & LOGISTIK (HO)
  // ==========================================
  {
    slotId: 'div_ops_hse',
    roleTitle: 'Division Manager · Operasi, Safety & Enviro',
    department: 'division',
    tier: 3,
    employmentClass: 'division_head',
    minLevel: 9,
    minHoHeadcount: 20,
    parentSlotId: 'gm_main',
    defaultMarketSalary: 37_000_000,
    defaultBaseRevenue: 48_000_000,
    recruitmentCost: 17_000_000,
    description:
      'Memimpin Divisi Operasional, Safety (K3), Enviro (ESG), dan Logistik Rantai Pasok di bawah Plant Head / GM.',
  },
  {
    slotId: 'head_operations',
    roleTitle: 'Dept. Head of Operations & Production',
    department: 'operations',
    tier: 4,
    employmentClass: 'dept_head',
    minLevel: 6,
    minHoHeadcount: 13,
    parentSlotId: 'div_ops_hse',
    defaultMarketSalary: 26_500_000,
    defaultBaseRevenue: 39_000_000,
    recruitmentCost: 12_000_000,
    description:
      'Mengatur standar eksekusi operasional, kelancaran produksi, dan efisiensi kapasitas kerja harian.',
  },
  {
    slotId: 'head_safety',
    roleTitle: 'Dept. Head of Safety & K3 (HSE)',
    department: 'safety',
    tier: 4,
    employmentClass: 'dept_head',
    minLevel: 6,
    minHoHeadcount: 13,
    parentSlotId: 'div_ops_hse',
    defaultMarketSalary: 25_000_000,
    defaultBaseRevenue: 34_000_000,
    recruitmentCost: 11_000_000,
    description:
      'Menjaga nol kecelakaan kerja (Zero Accident), kepatuhan K3, serta menekan risiko biaya insiden operasional.',
  },
  {
    slotId: 'head_enviro',
    roleTitle: 'Dept. Head of Environment & ESG',
    department: 'enviro',
    tier: 4,
    employmentClass: 'dept_head',
    minLevel: 7,
    minHoHeadcount: 13,
    parentSlotId: 'div_ops_hse',
    defaultMarketSalary: 24_500_000,
    defaultBaseRevenue: 33_000_000,
    recruitmentCost: 11_000_000,
    description:
      'Mengawal kepatuhan AMDAL, pengolahan limbah, efisiensi energi hijau, dan reputasi ESG di mata investor.',
  },
  {
    slotId: 'head_supply',
    roleTitle: 'Dept. Head of Supply Chain & Logistics',
    department: 'supply_chain',
    tier: 4,
    employmentClass: 'dept_head',
    minLevel: 7,
    minHoHeadcount: 13,
    parentSlotId: 'div_ops_hse',
    defaultMarketSalary: 25_500_000,
    defaultBaseRevenue: 36_000_000,
    recruitmentCost: 11_500_000,
    description:
      'Mengelola pengadaan bahan baku, distribusi barang antar unit, dan keandalan stok gudang.',
  },
  {
    slotId: 'sec_ops_plant',
    roleTitle: 'Section Head Produksi & Operasi',
    department: 'operations',
    tier: 5,
    employmentClass: 'section_head',
    minLevel: 4,
    minHoHeadcount: 6,
    parentSlotId: 'head_operations',
    defaultMarketSalary: 15_500_000,
    defaultBaseRevenue: 23_000_000,
    recruitmentCost: 5_200_000,
    description: 'Mengawasi jadwal operasional, pengendalian mutu proses, dan tim operator lapangan.',
  },
  {
    slotId: 'sec_safety',
    roleTitle: 'Section Head K3 & Tanggap Darurat',
    department: 'safety',
    tier: 5,
    employmentClass: 'section_head',
    minLevel: 4,
    minHoHeadcount: 6,
    parentSlotId: 'head_safety',
    defaultMarketSalary: 15_000_000,
    defaultBaseRevenue: 21_500_000,
    recruitmentCost: 5_000_000,
    description: 'Mengelola inspeksi keselamatan harian, izin kerja berisiko, dan kesiapan tanggap darurat.',
  },
  {
    slotId: 'sec_enviro',
    roleTitle: 'Section Head Limbah & AMDAL (Enviro)',
    department: 'enviro',
    tier: 5,
    employmentClass: 'section_head',
    minLevel: 5,
    minHoHeadcount: 6,
    parentSlotId: 'head_enviro',
    defaultMarketSalary: 14_800_000,
    defaultBaseRevenue: 21_000_000,
    recruitmentCost: 5_000_000,
    description: 'Memantau pengolahan limbah cair/padat, kualitas udara, dan pelaporan lingkungan berkala.',
  },
  {
    slotId: 'sec_supply',
    roleTitle: 'Section Head Gudang & Distribusi',
    department: 'supply_chain',
    tier: 5,
    employmentClass: 'section_head',
    minLevel: 5,
    minHoHeadcount: 6,
    parentSlotId: 'head_supply',
    defaultMarketSalary: 15_200_000,
    defaultBaseRevenue: 22_000_000,
    recruitmentCost: 5_200_000,
    description: 'Mengatur alur keluar-masuk gudang, vendor pengiriman, dan efisiensi rantai pasok.',
  },
  {
    slotId: 'staff_ops_ctrl',
    roleTitle: 'Operations & Production Planner',
    department: 'operations',
    tier: 6,
    employmentClass: 'staff',
    minLevel: 3,
    minHoHeadcount: 0,
    parentSlotId: 'sec_ops_plant',
    defaultMarketSalary: 9_800_000,
    defaultBaseRevenue: 15_200_000,
    recruitmentCost: 2_600_000,
    description: 'Staf perencana target produksi, jadwal shift operasional, dan efisiensi alur kerja.',
  },
  {
    slotId: 'nonstaff_operator',
    roleTitle: 'Operator Produksi & Lapangan',
    department: 'operations',
    tier: 6,
    employmentClass: 'non_staff',
    minLevel: 1,
    minHoHeadcount: 0,
    parentSlotId: 'sec_ops_plant',
    defaultMarketSalary: 6_200_000,
    defaultBaseRevenue: 9_600_000,
    recruitmentCost: 1_400_000,
    description: 'Pelaksana teknis di lini operasional dan produksi harian perusahaan.',
  },
  {
    slotId: 'staff_safety',
    roleTitle: 'Safety & HSE Officer',
    department: 'safety',
    tier: 6,
    employmentClass: 'staff',
    minLevel: 3,
    minHoHeadcount: 0,
    parentSlotId: 'sec_safety',
    defaultMarketSalary: 9_400_000,
    defaultBaseRevenue: 14_200_000,
    recruitmentCost: 2_500_000,
    description: 'Petugas K3 bersertifikat yang mengaudit SOP keselamatan dan mencegah insiden kerja.',
  },
  {
    slotId: 'nonstaff_safety',
    roleTitle: 'Petugas Patroli K3 & P3K',
    department: 'safety',
    tier: 6,
    employmentClass: 'non_staff',
    minLevel: 2,
    minHoHeadcount: 0,
    parentSlotId: 'sec_safety',
    defaultMarketSalary: 5_800_000,
    defaultBaseRevenue: 8_800_000,
    recruitmentCost: 1_300_000,
    description: 'Tim lapangan pemeriksa APD, APAR, dan kesiapsiagaan P3K di area kerja.',
  },
  {
    slotId: 'staff_enviro',
    roleTitle: 'Environmental & ESG Analyst',
    department: 'enviro',
    tier: 6,
    employmentClass: 'staff',
    minLevel: 3,
    minHoHeadcount: 0,
    parentSlotId: 'sec_enviro',
    defaultMarketSalary: 9_200_000,
    defaultBaseRevenue: 13_800_000,
    recruitmentCost: 2_500_000,
    description: 'Analis kepatuhan lingkungan, audit energi hijau, dan penyusun laporan ESG perusahaan.',
  },
  {
    slotId: 'nonstaff_enviro',
    roleTitle: 'Teknisi Sampling & IPAL Enviro',
    department: 'enviro',
    tier: 6,
    employmentClass: 'non_staff',
    minLevel: 3,
    minHoHeadcount: 0,
    parentSlotId: 'sec_enviro',
    defaultMarketSalary: 5_700_000,
    defaultBaseRevenue: 8_600_000,
    recruitmentCost: 1_300_000,
    description: 'Teknisi pengambil sampel air/udara dan operator instalasi pengolahan limbah (IPAL).',
  },
  {
    slotId: 'staff_supply',
    roleTitle: 'Procurement & Inventory Analyst',
    department: 'supply_chain',
    tier: 6,
    employmentClass: 'staff',
    minLevel: 3,
    minHoHeadcount: 0,
    parentSlotId: 'sec_supply',
    defaultMarketSalary: 9_600_000,
    defaultBaseRevenue: 14_800_000,
    recruitmentCost: 2_600_000,
    description: 'Staf pengadaan pemasok dan pengendalian stok material perusahaan.',
  },
  {
    slotId: 'nonstaff_warehouse',
    roleTitle: 'Operator Gudang & Armada',
    department: 'supply_chain',
    tier: 6,
    employmentClass: 'non_staff',
    minLevel: 3,
    minHoHeadcount: 0,
    parentSlotId: 'sec_supply',
    defaultMarketSalary: 5_900_000,
    defaultBaseRevenue: 9_100_000,
    recruitmentCost: 1_350_000,
    description: 'Tenaga bongkar muat, tata kelola gudang, dan pengiriman logistik operasional.',
  },

  // ==========================================
  // UNIT BISNIS & PLANT TERPISAH (DENGAN PLANT HEAD MASING-MASING)
  // ==========================================
  ...PLANT_ORG_SLOTS,
];


export const TRAITS: EmployeeTrait[] = [
  {
    label: 'Eksekutor Cepat',
    description: 'Produktivitas tim +12% dengan ritme kerja gesit.',
    productivityMod: 0.12,
    moraleDecayMod: 0,
    salaryExpectationMod: 0.06,
  },
  {
    label: 'Loyal & Stabil',
    description: 'Penurunan moral jauh lebih lambat saat perusahaan berhemat.',
    productivityMod: 0.03,
    moraleDecayMod: -2,
    salaryExpectationMod: -0.04,
  },
  {
    label: 'Negosiator Andal',
    description: 'Memberi hasil ekstra besar namun menuntut gaji kompetitif.',
    productivityMod: 0.16,
    moraleDecayMod: 1,
    salaryExpectationMod: 0.14,
  },
  {
    label: 'Mentor Tim',
    description: 'Membantu kestabilan suasana kerja dan konsistensi output.',
    productivityMod: 0.08,
    moraleDecayMod: -1,
    salaryExpectationMod: 0.03,
  },
  {
    label: 'Efisien Anggaran',
    description: 'Bersedia mulai di bawah rata-rata pasar dengan kinerja solid.',
    productivityMod: 0.02,
    moraleDecayMod: -1,
    salaryExpectationMod: -0.1,
  },
];

function getInitials(name: string): string {
  const parts = name.trim().split(' ');
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export interface SlotDeptRequirement {
  requiredDeptSkill: DeptSkillKey;
  minDeptSkill: number;
}

const SLOT_REQUIRED_DEPT_SKILL: Record<string, DeptSkillKey> = {
  board_chair: 'strategi_eksekutif',
  board_strategy: 'strategi_eksekutif',
  board_audit: 'hukum_kepatuhan',
  exec_secretary: 'hubungan_korporat',
  exec_legal: 'hukum_kepatuhan',
  exec_affairs: 'hubungan_korporat',
  gm_main: 'strategi_eksekutif',
  div_biztech: 'strategi_eksekutif',
  div_corp: 'strategi_eksekutif',
  head_tech: 'teknologi_it',
  head_marketing: 'penjualan_sales',
  head_finance: 'keuangan_pajak',
  head_hr: 'sdm_hr',
  sec_eng: 'teknologi_it',
  sec_product: 'produk_qa',
  sec_sales: 'penjualan_sales',
  sec_growth: 'pemasaran_digital',
  sec_acc: 'keuangan_pajak',
  sec_ops: 'operasional_ga',
  sec_talent: 'sdm_hr',
  staff_swe: 'teknologi_it',
  nonstaff_itsupp: 'teknologi_it',
  staff_qa: 'produk_qa',
  nonstaff_data: 'produk_qa',
  staff_ae: 'penjualan_sales',
  nonstaff_field: 'penjualan_sales',
  staff_content: 'pemasaran_digital',
  nonstaff_admin_mkt: 'pemasaran_digital',
  staff_tax: 'keuangan_pajak',
  nonstaff_courier: 'keuangan_pajak',
  staff_ops: 'operasional_ga',
  nonstaff_ga: 'operasional_ga',
  staff_hr: 'sdm_hr',
  nonstaff_front: 'sdm_hr',
  div_ops_hse: 'strategi_eksekutif',
  head_operations: 'operasi_produksi',
  head_safety: 'keselamatan_k3',
  head_enviro: 'lingkungan_esg',
  head_supply: 'logistik_rantai_pasok',
  sec_ops_plant: 'operasi_produksi',
  sec_safety: 'keselamatan_k3',
  sec_enviro: 'lingkungan_esg',
  sec_supply: 'logistik_rantai_pasok',
  staff_ops_ctrl: 'operasi_produksi',
  nonstaff_operator: 'operasi_produksi',
  staff_safety: 'keselamatan_k3',
  nonstaff_safety: 'keselamatan_k3',
  staff_enviro: 'lingkungan_esg',
  nonstaff_enviro: 'lingkungan_esg',
  staff_supply: 'logistik_rantai_pasok',
  nonstaff_warehouse: 'logistik_rantai_pasok',
};

const MIN_DEPT_SKILL_BY_CLASS: Record<EmploymentClass, number> = {
  executive: 72,
  board_director: 80,
  general_manager: 76,
  division_head: 73,
  dept_head: 68,
  section_head: 64,
  staff: 58,
  non_staff: 52,
};

export function getSlotDeptRequirement(slotId: string): SlotDeptRequirement {
  const slot = ORG_SLOTS.find((s) => s.slotId === slotId);
  const requiredDeptSkill: DeptSkillKey =
    SLOT_REQUIRED_DEPT_SKILL[slotId] ??
    (slot?.department === 'tech'
      ? 'teknologi_it'
      : slot?.department === 'marketing'
      ? 'penjualan_sales'
      : slot?.department === 'finance'
      ? 'keuangan_pajak'
      : slot?.department === 'hr'
      ? 'sdm_hr'
      : slot?.department === 'operations'
      ? 'operasi_produksi'
      : slot?.department === 'safety'
      ? 'keselamatan_k3'
      : slot?.department === 'enviro'
      ? 'lingkungan_esg'
      : slot?.department === 'supply_chain'
      ? 'logistik_rantai_pasok'
      : 'strategi_eksekutif');
  const minDeptSkill = slot ? MIN_DEPT_SKILL_BY_CLASS[slot.employmentClass] : 58;
  return { requiredDeptSkill, minDeptSkill };
}

function pickEducationForSlot(slot: OrgSlot): EducationLevel {
  if (slot.employmentClass === 'board_director') return pickRandom(['S3', 'S2', 'S3']);
  if (slot.employmentClass === 'general_manager') return pickRandom(['S2', 'S3', 'S2']);
  if (slot.employmentClass === 'division_head') return pickRandom(['S2', 'S2', 'S3', 'S1']);
  if (slot.employmentClass === 'dept_head') return pickRandom(['S2', 'S1', 'S2', 'S3']);
  if (slot.employmentClass === 'section_head') return pickRandom(['S1', 'S1', 'S2', 'D3']);
  if (slot.employmentClass === 'staff') return pickRandom(['S1', 'D3', 'S1']);
  return pickRandom(['SMA_SMK', 'SMA_SMK', 'D3']);
}

export function pickDefaultMajorForSlot(
  slotId: string,
  education: EducationLevel,
  mode: 'matching' | 'mismatch' = 'matching'
): string {
  const { requiredDeptSkill } = getSlotDeptRequirement(slotId);
  const eduPool = COLLEGE_MAJORS.filter((m) => m.allowedEducation.includes(education));
  const fallbackPool = eduPool.length > 0 ? eduPool : COLLEGE_MAJORS;

  if (mode === 'matching') {
    const primaryMatches = fallbackPool.filter((m) => m.primarySkills.includes(requiredDeptSkill));
    if (primaryMatches.length > 0) return pickRandom(primaryMatches).label;
    const secondaryMatches = fallbackPool.filter((m) =>
      m.secondarySkills.includes(requiredDeptSkill)
    );
    if (secondaryMatches.length > 0) return pickRandom(secondaryMatches).label;
    return fallbackPool[0].label;
  }

  // Mismatch major: unrelated field (e.g., S1 Ilmu Sosial / Sastra / Hukum for Tech, etc.)
  const unrelated = fallbackPool.filter(
    (m) =>
      !m.primarySkills.includes(requiredDeptSkill) && !m.secondarySkills.includes(requiredDeptSkill)
  );
  if (unrelated.length > 0) return pickRandom(unrelated).label;
  const nonPrimary = fallbackPool.filter((m) => !m.primarySkills.includes(requiredDeptSkill));
  return pickRandom(nonPrimary.length > 0 ? nonPrimary : fallbackPool).label;
}

function clampDeptSkill(val: number): number {
  return Math.max(20, Math.min(98, Math.round(val)));
}

export function buildDeptSkillsForProfile(params: {
  major: string;
  education: EducationLevel;
  baseLevel: number;
  boostedDeptSkill?: { key: DeptSkillKey; minTarget: number };
  cappedLowDeptSkill?: { key: DeptSkillKey; maxTarget: number };
}): EmployeeDeptSkills {
  const eduMod = educationSkillOffset(params.education);
  const majorSpec = getMajorSpec(params.major);
  const result = createEmptyDeptSkills(38);

  for (const meta of DEPT_SKILL_META) {
    const jitter = Math.floor(Math.random() * 9) - 4;
    let score: number;
    if (majorSpec?.primarySkills.includes(meta.key)) {
      score = params.baseLevel + eduMod + 8 + jitter;
    } else if (majorSpec?.secondarySkills.includes(meta.key)) {
      score = Math.round(params.baseLevel * 0.78) + eduMod + jitter;
    } else {
      score = 30 + Math.max(0, eduMod) + Math.floor(Math.random() * 14);
    }
    result[meta.key] = clampDeptSkill(score);
  }

  if (params.boostedDeptSkill) {
    result[params.boostedDeptSkill.key] = clampDeptSkill(
      Math.max(
        result[params.boostedDeptSkill.key],
        params.boostedDeptSkill.minTarget + Math.floor(Math.random() * 9)
      )
    );
  }

  if (params.cappedLowDeptSkill) {
    result[params.cappedLowDeptSkill.key] = clampDeptSkill(
      Math.min(
        result[params.cappedLowDeptSkill.key],
        params.cappedLowDeptSkill.maxTarget - Math.floor(Math.random() * 10)
      )
    );
  }

  return result;
}

function educationSkillOffset(edu: EducationLevel): number {
  switch (edu) {
    case 'S3':
      return 6;
    case 'S2':
      return 3;
    case 'S1':
      return 1;
    case 'D3':
      return 0;
    case 'SMA_SMK':
      return -2;
  }
}

function clampSkill(val: number): number {
  return Math.max(30, Math.min(282, Math.round(val)));
}

function buildSkillsForSlot(
  slot: OrgSlot,
  education: EducationLevel,
  baseLevel: number
): EmployeeSkills {
  const eduMod = educationSkillOffset(education) * 3;
  const jitter = () => Math.floor(Math.random() * 21) - 10;

  const isLeader = slot.tier <= 5;
  const isTech = slot.department === 'tech';
  const isMktOrHr = slot.department === 'marketing' || slot.department === 'hr';
  const isFin = slot.department === 'finance';
  const isExecDept = slot.department === 'executive';
  const mgrBonus =
    slot.employmentClass === 'board_director'
      ? 24
      : slot.employmentClass === 'general_manager'
      ? 20
      : slot.employmentClass === 'division_head'
      ? 16
      : slot.employmentClass === 'dept_head'
      ? 10
      : isLeader
      ? 5
      : -12;

  return {
    kecerdasan: clampSkill(baseLevel + eduMod + (isTech || isFin || isExecDept ? 9 : 0) + jitter()),
    manajerial: clampSkill(baseLevel + mgrBonus + jitter()),
    komunikasi: clampSkill(baseLevel + (isMktOrHr || isExecDept ? 12 : 0) + jitter()),
    teknis: clampSkill(baseLevel + (isTech ? 14 : slot.employmentClass === 'staff' ? 6 : 0) + jitter()),
    disiplin: clampSkill(baseLevel + (isFin || isExecDept ? 10 : 4) + jitter()),
  };
}

export function createStarterCeoSkills(education: EducationLevel): EmployeeSkills {
  const mod = educationSkillOffset(education) * 4;
  return {
    kecerdasan: clampSkill(118 + mod),
    manajerial: clampSkill(124 + mod),
    komunikasi: clampSkill(116 + mod),
    teknis: clampSkill(102 + mod),
    disiplin: clampSkill(120 + mod),
  };
}

export function createStarterCeoDeptSkills(
  education: EducationLevel,
  major: string
): EmployeeDeptSkills {
  const mod = educationSkillOffset(education);
  const spec = getMajorSpec(major);
  const result = createEmptyDeptSkills(48 + mod);

  for (const meta of DEPT_SKILL_META) {
    if (meta.key === 'strategi_eksekutif') {
      result[meta.key] = clampDeptSkill(76 + mod);
    } else if (spec?.primarySkills.includes(meta.key)) {
      result[meta.key] = clampDeptSkill(78 + mod);
    } else if (spec?.secondarySkills.includes(meta.key)) {
      result[meta.key] = clampDeptSkill(64 + mod);
    } else {
      result[meta.key] = clampDeptSkill(46 + mod);
    }
  }
  return result;
}

export function collectUsedCompanyNames(params: {
  ceoName?: string;
  employees?: Record<string, Employee>;
  candidatesBySlot?: Record<string, Candidate[]>;
  excludeSlotId?: string;
}): Set<string> {
  const used = new Set<string>();
  if (params.ceoName) {
    const key = normalizePersonName(params.ceoName);
    if (key) used.add(key);
  }
  if (params.employees) {
    for (const emp of Object.values(params.employees)) {
      const key = normalizePersonName(emp.name);
      if (key) used.add(key);
    }
  }
  if (params.candidatesBySlot) {
    for (const [slotId, list] of Object.entries(params.candidatesBySlot)) {
      if (params.excludeSlotId && slotId === params.excludeSlotId) continue;
      for (const cand of list ?? []) {
        const key = normalizePersonName(cand.name);
        if (key) used.add(key);
      }
    }
  }
  return used;
}

export function generateCandidatesForSlot(
  slot: OrgSlot,
  count = 3,
  blockedNames?: Set<string>
): Candidate[] {
  const usedNames = blockedNames ?? new Set<string>();
  const usedAvatarIds = new Set<string>();
  const results: Candidate[] = [];
  const deptReq = getSlotDeptRequirement(slot.slotId);

  for (let i = 0; i < count; i++) {
    const picked = pickUniqueEmployeeName(usedNames);
    const fullName = picked.name;

    const genderPool = picked.gender === 'male' ? MALE_AVATARS : FEMALE_AVATARS;
    const availableAvatars = genderPool.filter((a) => !usedAvatarIds.has(a.id));
    const chosenAvatar = pickRandom(availableAvatars.length > 0 ? availableAvatars : genderPool);
    usedAvatarIds.add(chosenAvatar.id);

    const trait = TRAITS[(Math.floor(Math.random() * TRAITS.length) + i) % TRAITS.length];
    const education = pickEducationForSlot(slot);
    const minBase =
      slot.employmentClass === 'board_director'
        ? 84
        : slot.employmentClass === 'general_manager'
        ? 78
        : slot.employmentClass === 'division_head'
        ? 73
        : slot.employmentClass === 'dept_head'
        ? 67
        : slot.employmentClass === 'section_head'
        ? 60
        : slot.employmentClass === 'staff'
        ? 54
        : 48;

    // Candidate 0: always matching major + meets department skill requirement
    // Candidate 1: high general work skills ("kerja bagus") BUT mismatched major & low dept skill ("gk masuk")
    // Candidate 2: mix of matching specialist, trained cross-major, or another mismatched major
    const profileMode: 'matching' | 'mismatch_good' | 'cross_trained' =
      i === 0
        ? 'matching'
        : i === 1
        ? 'mismatch_good'
        : Math.random() < 0.45
        ? 'matching'
        : Math.random() < 0.55
        ? 'cross_trained'
        : 'mismatch_good';

    const coreSkillMinBase =
      slot.employmentClass === 'board_director'
        ? 228
        : slot.employmentClass === 'general_manager'
        ? 194
        : slot.employmentClass === 'division_head'
        ? 162
        : slot.employmentClass === 'dept_head'
        ? 126
        : slot.employmentClass === 'section_head'
        ? 92
        : slot.employmentClass === 'staff'
        ? 64
        : 48;

    const major = pickDefaultMajorForSlot(
      slot.slotId,
      education,
      profileMode === 'matching' ? 'matching' : 'mismatch'
    );

    const baseLevel =
      profileMode === 'mismatch_good'
        ? minBase + 10 + Math.floor(Math.random() * 10)
        : minBase + Math.floor(Math.random() * 14);
    const coreBaseLevel =
      profileMode === 'mismatch_good'
        ? coreSkillMinBase + 16 + Math.floor(Math.random() * 20)
        : coreSkillMinBase + Math.floor(Math.random() * 24);
    const skills = buildSkillsForSlot(slot, education, coreBaseLevel);
    const skill = computeOverallSkill(skills);
    const skillRatio = getCoreSkillRevenueMultiplier(skill);

    const deptSkills =
      profileMode === 'matching'
        ? buildDeptSkillsForProfile({
            major,
            education,
            baseLevel: Math.max(baseLevel, deptReq.minDeptSkill),
            boostedDeptSkill: {
              key: deptReq.requiredDeptSkill,
              minTarget: deptReq.minDeptSkill + 5,
            },
          })
        : profileMode === 'cross_trained'
        ? buildDeptSkillsForProfile({
            major,
            education,
            baseLevel,
            boostedDeptSkill: {
              key: deptReq.requiredDeptSkill,
              minTarget: deptReq.minDeptSkill + 2,
            },
          })
        : buildDeptSkillsForProfile({
            major,
            education,
            baseLevel,
            cappedLowDeptSkill: {
              key: deptReq.requiredDeptSkill,
              maxTarget: Math.max(28, deptReq.minDeptSkill - 9),
            },
          });

    const marketSalary = computeSkillAdjustedSalary(
      slot.defaultMarketSalary * (0.96 + Math.random() * 0.08),
      skill,
      education,
      0
    );
    const expectedSalary = computeSkillAdjustedSalary(
      marketSalary,
      skill,
      'S1',
      trait.salaryExpectationMod
    );

    const estimatedRevenue = Math.round(
      slot.defaultBaseRevenue * skillRatio * (1 + trait.productivityMod)
    );

    const experienceYears =
      slot.employmentClass === 'board_director'
        ? 16 + Math.floor(Math.random() * 7)
        : slot.employmentClass === 'general_manager'
        ? 12 + Math.floor(Math.random() * 6)
        : slot.employmentClass === 'division_head'
        ? 9 + Math.floor(Math.random() * 6)
        : slot.employmentClass === 'dept_head'
        ? 6 + Math.floor(Math.random() * 5)
        : slot.employmentClass === 'section_head'
        ? 3 + Math.floor(Math.random() * 4)
        : slot.employmentClass === 'staff'
        ? 1 + Math.floor(Math.random() * 3)
        : Math.floor(Math.random() * 3);

    results.push({
      id: `cand_${slot.slotId}_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
      slotId: slot.slotId,
      name: fullName,
      roleTitle: slot.roleTitle,
      department: slot.department,
      tier: slot.tier,
      employmentClass: slot.employmentClass,
      education,
      major,
      skills,
      deptSkills,
      avatarId: chosenAvatar.id,
      avatarUrl: chosenAvatar.imageUrl,
      initials: getInitials(fullName),
      skill,
      expectedSalary,
      marketSalary,
      recruitmentFee: slot.recruitmentCost,
      estimatedRevenue,
      experienceYears,
      trait,
    });
  }

  return results;
}

export function createStarterEmployees(ceoName?: string): Record<string, Employee> {
  const employees: Record<string, Employee> = {};

  const slot = ORG_SLOTS.find((s) => s.slotId === 'staff_ae')!;
  const defaultStarterName = 'Aulia Lestari';
  const conflictsWithCeo =
    ceoName && normalizePersonName(ceoName) === normalizePersonName(defaultStarterName);

  const starterEntry = conflictsWithCeo
    ? pickUniqueEmployeeName(new Set([normalizePersonName(ceoName)]))
    : { name: defaultStarterName, gender: 'female' as const };

  const starterAvatar =
    starterEntry.gender === 'female'
      ? getAvatarStyleById('art_f_01')
      : MALE_AVATARS[0];

  const skills: EmployeeSkills = {
    kecerdasan: 74,
    manajerial: 62,
    komunikasi: 82,
    teknis: 68,
    disiplin: 76,
  };
  const starterMajor = 'Manajemen Bisnis';
  const starterDeptSkills: EmployeeDeptSkills = {
    teknologi_it: 42,
    produk_qa: 48,
    penjualan_sales: 76,
    pemasaran_digital: 64,
    keuangan_pajak: 52,
    operasional_ga: 58,
    operasi_produksi: 54,
    keselamatan_k3: 44,
    lingkungan_esg: 42,
    logistik_rantai_pasok: 48,
    sdm_hr: 50,
    hukum_kepatuhan: 44,
    hubungan_korporat: 62,
    strategi_eksekutif: 58,
  };
  const avgSkill = computeOverallSkill(skills);
  employees['staff_ae'] = {
    id: 'emp_staff_ae',
    slotId: 'staff_ae',
    employeeNumber: 1,
    name: starterEntry.name,
    roleTitle: slot.roleTitle,
    department: slot.department,
    tier: slot.tier,
    employmentClass: slot.employmentClass,
    education: 'S1',
    major: starterMajor,
    skills,
    deptSkills: starterDeptSkills,
    managerId: slot.parentSlotId,
    avatarId: starterAvatar?.id ?? 'art_f_01',
    avatarUrl: starterAvatar?.imageUrl,
    initials: getInitials(starterEntry.name),
    skill: avgSkill,
    morale: 84,
    happiness: 84,
    ambition: 80,
    workQuality: 84,
    baseSalary: computeSkillAdjustedSalary(slot.defaultMarketSalary, avgSkill, 'S1', TRAITS[1].salaryExpectationMod),
    marketSalary: computeSkillAdjustedSalary(slot.defaultMarketSalary, avgSkill, 'S1', 0),
    bonusPercent: 5,
    baseRevenueOutput: slot.defaultBaseRevenue,
    tenureMonths: 1,
    careerLevel: 6,
    levelPoints: 0,
    specialPerks: [],
    activeTraining: null,
    trait: TRAITS[1],
  };

  return employees;
}

export const TRAINING_PROGRAMS: TrainingProgram[] = [
  {
    id: 'prog_edu_d3',
    category: 'education',
    title: 'Program Diploma Vokasi (D3)',
    subtitle: 'Pendidikan terapan untuk meningkatkan keahlian dasar & kedisiplinan',
    description:
      'Program pendidikan vokasi intensif selama 2 bulan untuk karyawan lulusan SMA/SMK agar meraih gelar D3 sekaligus keahlian operasional.',
    durationMonths: 2,
    cost: 4_000_000,
    skillGains: { teknis: 5, disiplin: 4, komunikasi: 2 },
    deptSkillGains: { operasional_ga: 5, produk_qa: 4 },
    targetEducation: 'D3',
    allowedCurrentEducation: ['SMA_SMK'],
    levelPointsGain: 45,
    moraleGain: 8,
    happinessGain: 6,
    ambitionGain: 8,
    qualityGain: 5,
    rewardPerk: {
      id: 'perk_edu_d3_cert',
      kind: 'special_item',
      name: 'Sertifikat Vokasi Terapan',
      description: 'Sertifikat praktik industri yang menambah akurasi teknis di atas batas maksimal.',
      skillBonuses: { teknis: 4, disiplin: 4 },
      deptSkillBonuses: { operasional_ga: 3 },
      qualityBonus: 2,
    },
  },
  {
    id: 'prog_edu_s1',
    category: 'education',
    title: 'Beasiswa Sarjana Ekstensi (S1)',
    subtitle: 'Kuliah ekstensi untuk menaikkan jenjang pendidikan menuju Sarjana S1',
    description:
      'Program kuliah eksekutif 3 bulan untuk membekali peserta landasan analitis, komunikasi profesional, dan gelar Sarjana (S1).',
    durationMonths: 3,
    cost: 8_500_000,
    skillGains: { kecerdasan: 6, komunikasi: 5, teknis: 4 },
    deptSkillGains: { strategi_eksekutif: 5, operasional_ga: 5, hubungan_korporat: 4 },
    targetEducation: 'S1',
    allowedCurrentEducation: ['SMA_SMK', 'D3'],
    levelPointsGain: 70,
    moraleGain: 10,
    happinessGain: 7,
    ambitionGain: 10,
    qualityGain: 6,
    rewardPerk: {
      id: 'perk_edu_s1_method',
      kind: 'special_skill',
      name: 'Metodologi Analisis Sarjana',
      description: 'Pola pikir terstruktur yang permanen menaikkan kecerdasan & komunikasi melampaui batas dasar.',
      skillBonuses: { kecerdasan: 6, komunikasi: 4 },
      deptSkillBonuses: { strategi_eksekutif: 4 },
    },
  },
  {
    id: 'prog_edu_s2',
    category: 'education',
    title: 'Program Magister Manajemen (S2 MBA)',
    subtitle: 'Pendidikan pascasarjana kepemimpinan korporat & strategi bisnis',
    description:
      'Program MBA selama 4 bulan untuk lulusan S1 guna membangun kemampuan manajerial tingkat pimpinan dan mempercepat kesiapan promosi.',
    durationMonths: 4,
    cost: 18_000_000,
    skillGains: { manajerial: 7, kecerdasan: 6, komunikasi: 5 },
    deptSkillGains: { strategi_eksekutif: 10, keuangan_pajak: 6, penjualan_sales: 5 },
    targetEducation: 'S2',
    allowedCurrentEducation: ['S1'],
    levelPointsGain: 110,
    moraleGain: 12,
    happinessGain: 8,
    ambitionGain: 14,
    qualityGain: 8,
    rewardPerk: {
      id: 'perk_edu_s2_mba',
      kind: 'special_skill',
      name: 'Visi Strategis MBA',
      description: 'Keahlian khusus manajemen bisnis yang menambah daya kepemimpinan & produktivitas personal.',
      skillBonuses: { manajerial: 8, kecerdasan: 6 },
      deptSkillBonuses: { strategi_eksekutif: 6 },
      productivityBonusPct: 4,
    },
  },
  {
    id: 'prog_edu_s3',
    category: 'education',
    title: 'Program Doktoral Riset Strategis (S3)',
    subtitle: 'Jenjang akademik tertinggi untuk inovasi mendalam & reputasi ahli',
    description:
      'Program doktoral 6 bulan bagi lulusan S2 guna menghasilkan terobosan strategi jangka panjang serta otoritas keilmuan puncak.',
    durationMonths: 6,
    cost: 35_000_000,
    skillGains: { kecerdasan: 10, manajerial: 6, teknis: 5 },
    deptSkillGains: { strategi_eksekutif: 12, hukum_kepatuhan: 6, keuangan_pajak: 6 },
    targetEducation: 'S3',
    allowedCurrentEducation: ['S2'],
    levelPointsGain: 160,
    moraleGain: 14,
    happinessGain: 6,
    ambitionGain: 16,
    qualityGain: 12,
    rewardPerk: {
      id: 'perk_edu_s3_monograph',
      kind: 'special_item',
      name: 'Monograf Riset & Gelar Doktor',
      description: 'Karya ilmiah eksklusif yang mendongkrak kecerdasan dan kualitas kerja melewati batas normal.',
      skillBonuses: { kecerdasan: 12, manajerial: 6 },
      deptSkillBonuses: { strategi_eksekutif: 8 },
      qualityBonus: 6,
      productivityBonusPct: 5,
    },
  },
  {
    id: 'prog_trn_tech',
    category: 'training',
    title: 'Calon Section Head (Supervisi Tim)',
    subtitle: 'Persiapan Staff naik ke Section Head: delegasi, kontrol harian & coaching tim',
    description:
      'Program pembekalan 2 bulan bagi calon pemimpin lini pertama agar siap mengatur jadwal, membagi tugas, dan menjaga performa tim.',
    durationMonths: 2,
    cost: 5_500_000,
    skillGains: { manajerial: 7, komunikasi: 5, disiplin: 4 },
    deptSkillGains: { strategi_eksekutif: 6, operasional_ga: 5, sdm_hr: 4 },
    levelPointsGain: 75,
    moraleGain: 6,
    happinessGain: 4,
    ambitionGain: 10,
    qualityGain: 6,
    rewardPerk: {
      id: 'perk_trn_workstation',
      kind: 'special_skill',
      name: 'Kesiapan Supervisi Tim',
      description: 'Bekal kepemimpinan lini pertama yang membantu percepatan naik ke Section Head.',
      skillBonuses: { manajerial: 6, komunikasi: 3 },
      deptSkillBonuses: { strategi_eksekutif: 5 },
      qualityBonus: 3,
    },
  },
  {
    id: 'prog_trn_mgmt',
    category: 'training',
    title: 'Calon Dept. Head (Manajemen Departemen)',
    subtitle: 'Persiapan Section Head naik ke Dept. Head: target KPI, anggaran & komando tim',
    description:
      'Simulasi kepemimpinan departemen selama 3 bulan guna menajamkan delegasi antar seksi, eksekusi anggaran, dan ketegasan target.',
    durationMonths: 3,
    cost: 7_500_000,
    skillGains: { manajerial: 9, disiplin: 5, komunikasi: 4 },
    deptSkillGains: { strategi_eksekutif: 9, sdm_hr: 5, operasional_ga: 4 },
    levelPointsGain: 90,
    moraleGain: 7,
    happinessGain: 4,
    ambitionGain: 11,
    qualityGain: 6,
    rewardPerk: {
      id: 'perk_trn_command',
      kind: 'special_skill',
      name: 'Otoritas Komando Tim',
      description: 'Special skill kepemimpinan yang memperkuat kesiapan naik ke Dept. Head.',
      skillBonuses: { manajerial: 8, disiplin: 5 },
      deptSkillBonuses: { strategi_eksekutif: 6 },
      ambitionBonus: 4,
    },
  },
  {
    id: 'prog_trn_comm',
    category: 'training',
    title: 'Calon Division Head (Lintas Divisi)',
    subtitle: 'Persiapan Dept. Head naik ke Division Head: sinergi divisi & negosiasi strategis',
    description:
      'Program 2 bulan untuk menyelaraskan beberapa departemen, menyelesaikan konflik lintas unit, dan mempresentasikan strategi ke direksi.',
    durationMonths: 2,
    cost: 8_500_000,
    skillGains: { manajerial: 8, komunikasi: 7, kecerdasan: 4 },
    deptSkillGains: { strategi_eksekutif: 10, hubungan_korporat: 6, penjualan_sales: 4 },
    levelPointsGain: 95,
    moraleGain: 7,
    happinessGain: 6,
    ambitionGain: 10,
    qualityGain: 6,
    rewardPerk: {
      id: 'perk_trn_diplomacy',
      kind: 'special_skill',
      name: 'Diplomasi & Sinergi Divisi',
      description: 'Keahlian koordinasi tingkat tinggi untuk calon Division Head.',
      skillBonuses: { komunikasi: 7, manajerial: 5 },
      deptSkillBonuses: { strategi_eksekutif: 6, hubungan_korporat: 4 },
      productivityBonusPct: 4,
    },
  },
  {
    id: 'prog_trn_intel',
    category: 'training',
    title: 'Calon Plant Head / GM (Strategi Unit)',
    subtitle: 'Persiapan Division Head naik ke Plant Head / GM: analitik P&L & ekspansi unit',
    description:
      'Program intensif 3 bulan untuk menguasai pengelolaan laba rugi unit, keputusan operasional skala besar, dan ketajaman baca peluang pasar.',
    durationMonths: 3,
    cost: 10_500_000,
    skillGains: { kecerdasan: 8, manajerial: 7, disiplin: 5 },
    deptSkillGains: { strategi_eksekutif: 12, keuangan_pajak: 6, operasi_produksi: 6 },
    levelPointsGain: 110,
    moraleGain: 7,
    happinessGain: 4,
    ambitionGain: 12,
    qualityGain: 8,
    rewardPerk: {
      id: 'perk_trn_analytics_tab',
      kind: 'special_item',
      name: 'Kerangka Keputusan Eksekutif GM',
      description: 'Panduan analitik strategis untuk memimpin unit bisnis atau plant penuh.',
      skillBonuses: { kecerdasan: 8, manajerial: 5 },
      deptSkillBonuses: { strategi_eksekutif: 7, keuangan_pajak: 4 },
    },
  },
  {
    id: 'prog_trn_disc',
    category: 'training',
    title: 'Calon Board / Direktur (Tata Kelola)',
    subtitle: 'Persiapan GM naik ke Board of Directors: tata kelola puncak & visi korporat',
    description:
      'Program eksekutif puncak selama 3 bulan untuk membangun disiplin tata kelola, manajemen risiko korporat, dan arah jangka panjang perusahaan.',
    durationMonths: 3,
    cost: 12_500_000,
    skillGains: { manajerial: 9, kecerdasan: 7, disiplin: 7 },
    deptSkillGains: { strategi_eksekutif: 14, hukum_kepatuhan: 6, hubungan_korporat: 5 },
    levelPointsGain: 130,
    moraleGain: 8,
    happinessGain: 4,
    ambitionGain: 14,
    qualityGain: 9,
    rewardPerk: {
      id: 'perk_trn_chronometer',
      kind: 'special_skill',
      name: 'Tata Kelola Eksekutif Puncak',
      description: 'Kapabilitas direksi tingkat atas yang memperkuat kesiapan naik ke Board.',
      skillBonuses: { disiplin: 8, manajerial: 6 },
      deptSkillBonuses: { strategi_eksekutif: 8 },
      qualityBonus: 5,
    },
  },
  // ==========================================
  // 14 PROGRAM TRAINING SPESIFIK PER DEPARTEMEN
  // ==========================================
  {
    id: 'prog_dept_teknologi_it',
    category: 'training',
    targetDeptSkill: 'teknologi_it',
    title: 'Teknologi & Rekayasa IT',
    subtitle: 'Cocok untuk alih bidang (misal S1 Sosial) atau mendalami sistem IT perusahaan',
    description:
      'Bootcamp rekayasa perangkat lunak, cloud & infrastruktur IT selama 2 bulan agar karyawan non-IT sekalipun mampu menguasai kompetensi Teknologi & Rekayasa IT.',
    durationMonths: 2,
    cost: 6_500_000,
    skillGains: { teknis: 7, kecerdasan: 4 },
    deptSkillGains: { teknologi_it: 18, produk_qa: 6 },
    levelPointsGain: 65,
    moraleGain: 6,
    happinessGain: 4,
    ambitionGain: 9,
    qualityGain: 7,
    rewardPerk: {
      id: 'perk_dept_teknologi_it',
      kind: 'special_skill',
      name: 'Sertifikasi Rekayasa Teknologi IT',
      description: 'Kompetensi terapan pengembangan sistem & cloud yang melampaui latar belakang jurusan awal.',
      skillBonuses: { teknis: 4 },
      deptSkillBonuses: { teknologi_it: 8 },
    },
  },
  {
    id: 'prog_dept_produk_qa',
    category: 'training',
    targetDeptSkill: 'produk_qa',
    title: 'Produk Digital, UI/UX & QA',
    subtitle: 'Tingkatkan skill perancangan antarmuka, riset produk, dan penjaminan mutu',
    description:
      'Pelatihan 2 bulan merancang alur produk digital, prototipe UI/UX, dan pengujian kualitas otomatis untuk menyokong tim Produk & QA.',
    durationMonths: 2,
    cost: 5_800_000,
    skillGains: { teknis: 5, komunikasi: 4 },
    deptSkillGains: { produk_qa: 18, teknologi_it: 5, pemasaran_digital: 4 },
    levelPointsGain: 60,
    moraleGain: 6,
    happinessGain: 5,
    ambitionGain: 8,
    qualityGain: 9,
    rewardPerk: {
      id: 'perk_dept_produk_qa',
      kind: 'special_skill',
      name: 'Standar Mutu Produk & UX',
      description: 'Keahlian desain dan pengujian mutu yang mendongkrak skor Produk & QA secara permanen.',
      skillBonuses: {},
      deptSkillBonuses: { produk_qa: 8 },
      qualityBonus: 3,
    },
  },
  {
    id: 'prog_dept_penjualan_sales',
    category: 'training',
    targetDeptSkill: 'penjualan_sales',
    title: 'Penjualan & Kemitraan B2B',
    subtitle: 'Asah teknik penutupan kontrak korporat, pipeline klien, dan negosiasi harga',
    description:
      'Pelatihan 2 bulan khusus strategi penjualan B2B dan pembinaan akun korporat agar karyawan dari jurusan mana pun mahir mengejar target penjualan.',
    durationMonths: 2,
    cost: 5_500_000,
    skillGains: { komunikasi: 7, manajerial: 3 },
    deptSkillGains: { penjualan_sales: 18, pemasaran_digital: 6 },
    levelPointsGain: 60,
    moraleGain: 7,
    happinessGain: 6,
    ambitionGain: 10,
    qualityGain: 5,
    rewardPerk: {
      id: 'perk_dept_penjualan_sales',
      kind: 'special_skill',
      name: 'Lisensi Negosiator Korporat B2B',
      description: 'Menambah skor Penjualan & Kemitraan B2B serta konversi pendapatan klien.',
      skillBonuses: { komunikasi: 3 },
      deptSkillBonuses: { penjualan_sales: 8 },
      productivityBonusPct: 3,
    },
  },
  {
    id: 'prog_dept_pemasaran_digital',
    category: 'training',
    targetDeptSkill: 'pemasaran_digital',
    title: 'Pemasaran Digital & Konten',
    subtitle: 'Kuasai performance ads, SEO, branding konten, dan pertumbuhan organik',
    description:
      'Workshop intensif 2 bulan membangun kampanye iklan terukur, funnel akuisisi digital, dan narasi merek di media sosial.',
    durationMonths: 2,
    cost: 5_200_000,
    skillGains: { komunikasi: 6, kecerdasan: 4 },
    deptSkillGains: { pemasaran_digital: 18, penjualan_sales: 5, hubungan_korporat: 4 },
    levelPointsGain: 58,
    moraleGain: 7,
    happinessGain: 7,
    ambitionGain: 8,
    qualityGain: 6,
    rewardPerk: {
      id: 'perk_dept_pemasaran_digital',
      kind: 'special_skill',
      name: 'Strategi Growth & Digital Ads',
      description: 'Meningkatkan penguasaan Pemasaran Digital & Konten melampaui batas dasar.',
      skillBonuses: {},
      deptSkillBonuses: { pemasaran_digital: 8 },
    },
  },
  {
    id: 'prog_dept_keuangan_pajak',
    category: 'training',
    targetDeptSkill: 'keuangan_pajak',
    title: 'Keuangan, Akuntansi & Pajak',
    subtitle: 'Pembekalan pembukuan korporat, arus kas, dan kepatuhan perpajakan',
    description:
      'Pelatihan 2 bulan untuk menguasai penyusunan neraca, analisis anggaran, rekonsiliasi bank, dan pelaporan pajak meski bukan lulusan Akuntansi.',
    durationMonths: 2,
    cost: 6_200_000,
    skillGains: { kecerdasan: 6, disiplin: 5 },
    deptSkillGains: { keuangan_pajak: 18, hukum_kepatuhan: 6 },
    levelPointsGain: 62,
    moraleGain: 5,
    happinessGain: 3,
    ambitionGain: 8,
    qualityGain: 8,
    rewardPerk: {
      id: 'perk_dept_keuangan_pajak',
      kind: 'special_item',
      name: 'Brevet & Sistem Akuntansi Terapan',
      description: 'Sertifikasi fiskal dan akuntansi yang mendongkrak skor Keuangan & Pajak.',
      skillBonuses: { disiplin: 3 },
      deptSkillBonuses: { keuangan_pajak: 8 },
    },
  },
  {
    id: 'prog_dept_operasional_ga',
    category: 'training',
    targetDeptSkill: 'operasional_ga',
    title: 'Operasional, Vendor & Fasilitas (GA)',
    subtitle: 'Optimalisasi rantai pasok, pengadaan vendor, dan standar layanan kantor',
    description:
      'Pelatihan manajemen operasional selama 2 bulan untuk meningkatkan efisiensi logistik, kontrak vendor, serta tata kelola fasilitas umum.',
    durationMonths: 2,
    cost: 4_800_000,
    skillGains: { disiplin: 6, manajerial: 4 },
    deptSkillGains: { operasional_ga: 18, keuangan_pajak: 4 },
    levelPointsGain: 55,
    moraleGain: 6,
    happinessGain: 4,
    ambitionGain: 7,
    qualityGain: 7,
    rewardPerk: {
      id: 'perk_dept_operasional_ga',
      kind: 'special_item',
      name: 'Sertifikasi Rantai Pasok & GA',
      description: 'Menambah skor Operasional & Fasilitas (GA) secara permanen.',
      skillBonuses: {},
      deptSkillBonuses: { operasional_ga: 8 },
    },
  },
  {
    id: 'prog_dept_sdm_hr',
    category: 'training',
    targetDeptSkill: 'sdm_hr',
    title: 'SDM, Rekrutmen & Payroll',
    subtitle: 'Kuasai asesmen kandidat, sistem penggajian, dan pembinaan moral karyawan',
    description:
      'Program 2 bulan pengembangan kompetensi Human Resources agar peserta mampu mengelola rekrutmen, evaluasi kinerja, dan retensi talenta.',
    durationMonths: 2,
    cost: 5_000_000,
    skillGains: { komunikasi: 6, manajerial: 4 },
    deptSkillGains: { sdm_hr: 18, hubungan_korporat: 5 },
    levelPointsGain: 58,
    moraleGain: 8,
    happinessGain: 7,
    ambitionGain: 7,
    qualityGain: 6,
    rewardPerk: {
      id: 'perk_dept_sdm_hr',
      kind: 'special_skill',
      name: 'Praktisi HR & Talent Assessment',
      description: 'Keahlian khusus manajemen SDM yang meningkatkan skor SDM & HR secara permanen.',
      skillBonuses: { komunikasi: 3 },
      deptSkillBonuses: { sdm_hr: 8 },
    },
  },
  {
    id: 'prog_dept_hukum_kepatuhan',
    category: 'training',
    targetDeptSkill: 'hukum_kepatuhan',
    title: 'Hukum Bisnis, Audit & Kepatuhan',
    subtitle: 'Pelajari kontrak komersial, audit tata kelola, dan mitigasi risiko regulasi',
    description:
      'Program sertifikasi kepatuhan dan hukum korporat selama 3 bulan guna menyiapkan personel menangani kontrak, audit internal, dan manajemen risiko.',
    durationMonths: 3,
    cost: 7_800_000,
    skillGains: { kecerdasan: 6, disiplin: 6 },
    deptSkillGains: { hukum_kepatuhan: 18, keuangan_pajak: 5 },
    levelPointsGain: 72,
    moraleGain: 5,
    happinessGain: 3,
    ambitionGain: 9,
    qualityGain: 8,
    rewardPerk: {
      id: 'perk_dept_hukum_kepatuhan',
      kind: 'special_item',
      name: 'Sertifikasi Audit & Kepatuhan Korporat',
      description: 'Menambah skor Hukum, Audit & Kepatuhan secara permanen.',
      skillBonuses: { kecerdasan: 3 },
      deptSkillBonuses: { hukum_kepatuhan: 8 },
    },
  },
  {
    id: 'prog_dept_hubungan_korporat',
    category: 'training',
    targetDeptSkill: 'hubungan_korporat',
    title: 'Kesekretariatan & Humas Korporat',
    subtitle: 'Tingkatkan protokol eksekutif, komunikasi investor, dan relasi publik',
    description:
      'Pelatihan 2 bulan protokol pimpinan, penyusunan materi rapat direksi, hubungan media, dan tata kelola komunikasi pemegang saham.',
    durationMonths: 2,
    cost: 5_500_000,
    skillGains: { komunikasi: 7, disiplin: 4 },
    deptSkillGains: { hubungan_korporat: 18, strategi_eksekutif: 5 },
    levelPointsGain: 60,
    moraleGain: 7,
    happinessGain: 6,
    ambitionGain: 8,
    qualityGain: 6,
    rewardPerk: {
      id: 'perk_dept_hubungan_korporat',
      kind: 'special_skill',
      name: 'Protokoler & Investor Relations Pro',
      description: 'Menambah keahlian Kesekretariatan & Humas Korporat secara permanen.',
      skillBonuses: {},
      deptSkillBonuses: { hubungan_korporat: 8 },
    },
  },
  {
    id: 'prog_dept_strategi_eksekutif',
    category: 'training',
    targetDeptSkill: 'strategi_eksekutif',
    title: 'Strategi Korporat & Kepemimpinan Divisi',
    subtitle: 'Bekal kepemimpinan lintas departemen menuju GM, Divisi & Board of Directors',
    description:
      'Program eksekutif 3 bulan merancang peta ekspansi bisnis, pengelolaan portofolio anak usaha, dan koordinasi pimpinan tingkat atas.',
    durationMonths: 3,
    cost: 9_500_000,
    skillGains: { manajerial: 7, kecerdasan: 5 },
    deptSkillGains: { strategi_eksekutif: 18, operasional_ga: 5, keuangan_pajak: 4 },
    levelPointsGain: 85,
    moraleGain: 8,
    happinessGain: 5,
    ambitionGain: 12,
    qualityGain: 8,
    rewardPerk: {
      id: 'perk_dept_strategi_eksekutif',
      kind: 'special_skill',
      name: 'Kapabilitas Manajemen Eksekutif',
      description: 'Meningkatkan penguasaan Strategi Korporat & Kepemimpinan melewati batas dasar.',
      skillBonuses: { manajerial: 4 },
      deptSkillBonuses: { strategi_eksekutif: 9 },
      productivityBonusPct: 3,
    },
  },
  {
    id: 'prog_dept_operasi_produksi',
    category: 'training',
    targetDeptSkill: 'operasi_produksi',
    title: 'Operasional & Teknik Produksi',
    subtitle: 'Optimalkan lini produksi, efisiensi proses lapangan, dan mutu hasil pabrik',
    description:
      'Pelatihan praktik 2 bulan mengenai perencanaan produksi, pengendalian proses industri, dan efisiensi operasional plant.',
    durationMonths: 2,
    cost: 6_200_000,
    skillGains: { teknis: 6, disiplin: 5 },
    deptSkillGains: { operasi_produksi: 18, operasional_ga: 6, keselamatan_k3: 4 },
    levelPointsGain: 64,
    moraleGain: 6,
    happinessGain: 4,
    ambitionGain: 8,
    qualityGain: 8,
    rewardPerk: {
      id: 'perk_dept_operasi_produksi',
      kind: 'special_skill',
      name: 'Sertifikasi Manajemen Produksi & Plant',
      description: 'Meningkatkan penguasaan Operasional & Teknik Produksi secara permanen.',
      skillBonuses: { teknis: 3 },
      deptSkillBonuses: { operasi_produksi: 8 },
      qualityBonus: 3,
    },
  },
  {
    id: 'prog_dept_keselamatan_k3',
    category: 'training',
    targetDeptSkill: 'keselamatan_k3',
    title: 'Keselamatan & Kesehatan Kerja (Safety/K3)',
    subtitle: 'Standar inspeksi risiko kerja, mitigasi insiden, dan kesiapsiagaan darurat',
    description:
      'Pelatihan sertifikasi Ahli K3 selama 2 bulan untuk memastikan prosedur keselamatan lapangan dan audit risiko berjalan disiplin.',
    durationMonths: 2,
    cost: 5_800_000,
    skillGains: { disiplin: 7, kecerdasan: 4 },
    deptSkillGains: { keselamatan_k3: 18, lingkungan_esg: 6, operasi_produksi: 4 },
    levelPointsGain: 62,
    moraleGain: 6,
    happinessGain: 5,
    ambitionGain: 7,
    qualityGain: 8,
    rewardPerk: {
      id: 'perk_dept_keselamatan_k3',
      kind: 'special_item',
      name: 'Lisensi Ahli K3 & Tanggap Darurat',
      description: 'Menambah skor Keselamatan & Kesehatan Kerja (Safety/K3) secara permanen.',
      skillBonuses: { disiplin: 3 },
      deptSkillBonuses: { keselamatan_k3: 8 },
    },
  },
  {
    id: 'prog_dept_lingkungan_esg',
    category: 'training',
    targetDeptSkill: 'lingkungan_esg',
    title: 'Lingkungan, Limbah & ESG (Enviro)',
    subtitle: 'Kepatuhan AMDAL, pengolahan limbah industri, dan keberlanjutan emisi',
    description:
      'Workshop 2 bulan terkait regulasi lingkungan, pengelolaan limbah operasional, serta pelaporan standar ESG perusahaan.',
    durationMonths: 2,
    cost: 6_000_000,
    skillGains: { kecerdasan: 6, disiplin: 5 },
    deptSkillGains: { lingkungan_esg: 18, hukum_kepatuhan: 6, keselamatan_k3: 4 },
    levelPointsGain: 62,
    moraleGain: 6,
    happinessGain: 5,
    ambitionGain: 8,
    qualityGain: 7,
    rewardPerk: {
      id: 'perk_dept_lingkungan_esg',
      kind: 'special_skill',
      name: 'Sertifikasi Kepatuhan Enviro & ESG',
      description: 'Menambah skor Lingkungan, Limbah & ESG (Enviro) secara permanen.',
      skillBonuses: { kecerdasan: 3 },
      deptSkillBonuses: { lingkungan_esg: 8 },
    },
  },
  {
    id: 'prog_dept_logistik_rantai_pasok',
    category: 'training',
    targetDeptSkill: 'logistik_rantai_pasok',
    title: 'Logistik, Gudang & Rantai Pasok',
    subtitle: 'Manajemen persediaan, pengadaan material, dan distribusi antar-plant',
    description:
      'Pelatihan 2 bulan menguasai tata kelola gudang, penjadwalan armada distribusi, dan efisiensi rantai pasok perusahaan.',
    durationMonths: 2,
    cost: 5_600_000,
    skillGains: { disiplin: 6, manajerial: 4 },
    deptSkillGains: { logistik_rantai_pasok: 18, operasional_ga: 6, operasi_produksi: 5 },
    levelPointsGain: 60,
    moraleGain: 6,
    happinessGain: 4,
    ambitionGain: 8,
    qualityGain: 7,
    rewardPerk: {
      id: 'perk_dept_logistik_rantai_pasok',
      kind: 'special_item',
      name: 'Sertifikasi Supply Chain & Distribusi',
      description: 'Menambah skor Logistik, Gudang & Rantai Pasok secara permanen.',
      skillBonuses: { disiplin: 2 },
      deptSkillBonuses: { logistik_rantai_pasok: 8 },
      productivityBonusPct: 2,
    },
  },
];

export function getTrainingProgramById(programId: string): TrainingProgram | undefined {
  return TRAINING_PROGRAMS.find((p) => p.id === programId);
}

export const PROMOTION_SPECIAL_ITEMS: Partial<
  Record<EmploymentClass, Omit<PersonalPerk, 'acquiredMonth' | 'sourceLabel'>>
> = {
  staff: {
    id: 'perk_rank_staff_badge',
    kind: 'special_item',
    name: 'Lencana Profesional Staff',
    description: 'Penghargaan pengangkatan dari Non-Staff yang menambah produktivitas & disiplin kerja.',
    skillBonuses: { disiplin: 3, teknis: 3 },
  },
  section_head: {
    id: 'perk_rank_sec_pin',
    kind: 'special_item',
    name: 'Pin Koordinasi Section Head',
    description: 'Tanda kehormatan pemimpin lini pertama yang memperkuat manajerial & komunikasi.',
    skillBonuses: { manajerial: 4, komunikasi: 3 },
  },
  dept_head: {
    id: 'perk_rank_dept_watch',
    kind: 'special_item',
    name: 'Arloji Eksekutif Dept. Head',
    description: 'Simbol amanah kepala departemen yang menambah ketajaman strategi & kualitas tim.',
    skillBonuses: { manajerial: 5, kecerdasan: 4 },
    qualityBonus: 3,
  },
  division_head: {
    id: 'perk_rank_div_seal',
    kind: 'special_item',
    name: 'Mandat Strategis Division Head',
    description: 'Mandat eksekutif lintas departemen dengan bonus output & manajerial melampaui batas.',
    skillBonuses: { manajerial: 7, kecerdasan: 5 },
    productivityBonusPct: 4,
  },
  general_manager: {
    id: 'perk_rank_gm_baton',
    kind: 'special_item',
    name: 'Tongkat Komando Plant Head / GM',
    description: 'Atribut puncak operasional perusahaan yang mendongkrak seluruh kendali manajerial.',
    skillBonuses: { manajerial: 10, kecerdasan: 6, disiplin: 5 },
    productivityBonusPct: 6,
  },
  board_director: {
    id: 'perk_rank_board_charter',
    kind: 'special_item',
    name: 'Piagam Dewan Direksi (Board Charter)',
    description: 'Mandat kehormatan Dewan Direksi yang memperkuat tata kelola strategis & nilai korporat.',
    skillBonuses: { manajerial: 12, kecerdasan: 10, komunikasi: 8 },
    productivityBonusPct: 8,
    qualityBonus: 5,
  },
};

export const MONTHLY_ACTIVITIES: MonthlyActivity[] = [
  {
    id: 'act_tech_workshop',
    category: 'training',
    title: 'Pelatihan & Workshop Keahlian',
    subtitle: 'Tingkatkan keahlian teknis, ketajaman analisis & skill departemen peserta',
    description:
      'Sesi pelatihan intensif bersama praktisi industri untuk mengasah eksekusi kerja, menekan kesalahan, serta menaikkan skill departemen posisi aktif peserta.',
    baseCost: 2_500_000,
    perHeadCost: 350_000,
    skillBoost: { keys: ['teknis', 'kecerdasan'], amount: 3 },
    deptSkillBoost: 3,
    happinessDelta: 2,
    ambitionDelta: 6,
    qualityDelta: 9,
    moraleDelta: 3,
    levelPointsDelta: 35,
  },
  {
    id: 'act_leadership_bootcamp',
    category: 'training',
    title: 'Bootcamp Kepemimpinan & Disiplin',
    subtitle: 'Perkuat manajerial, koordinasi target, dan kedisiplinan kerja',
    description:
      'Program pembekalan kepemimpinan agar staf dan pimpinan mampu memikul tanggung jawab lebih tinggi serta menjaga standar mutu.',
    baseCost: 3_000_000,
    perHeadCost: 400_000,
    skillBoost: { keys: ['manajerial', 'disiplin'], amount: 3 },
    deptSkillBoost: 2,
    happinessDelta: 1,
    ambitionDelta: 9,
    qualityDelta: 8,
    moraleDelta: 2,
    levelPointsDelta: 45,
  },
  {
    id: 'act_company_gathering',
    category: 'gathering',
    title: 'Gathering & Outing Perusahaan',
    subtitle: 'Pulihkan rasa happy, keakraban tim, dan cegah kejenuhan kerja',
    description:
      'Kegiatan kebersamaan di luar kantor untuk meredakan stres, membangun kekompakan lintas divisi, dan memulihkan semangat karyawan.',
    baseCost: 2_000_000,
    perHeadCost: 450_000,
    happinessDelta: 16,
    ambitionDelta: 4,
    qualityDelta: 5,
    moraleDelta: 12,
    levelPointsDelta: 15,
  },
  {
    id: 'act_industry_conference',
    category: 'conference',
    title: 'Conference & Forum Industri',
    subtitle: 'Dongkrak ambisi kerja, wawasan pasar, dan jejaring bisnis',
    description:
      'Mengirim tim mengikuti konferensi nasional guna menyerap tren terbaru, membakar ambisi berkarier, dan membuka peluang omzet +8%.',
    baseCost: 3_500_000,
    perHeadCost: 450_000,
    skillBoost: { keys: ['komunikasi', 'kecerdasan'], amount: 2 },
    deptSkillBoost: 2,
    happinessDelta: 4,
    ambitionDelta: 15,
    qualityDelta: 6,
    moraleDelta: 5,
    levelPointsDelta: 40,
    revenueBoostMultiplier: 1.08,
  },
  {
    id: 'act_hackathon_sprint',
    category: 'conference',
    title: 'Inovasi Sprint & Lomba Ide Internal',
    subtitle: 'Lonjakan tajam kualitas kerja, teknis, dan ambisi prestasi',
    description:
      'Kompetisi pemecahan masalah bisnis internal yang memicu inovasi produk dan kualitas kerja, meski jadwal padat sedikit melelahkan.',
    baseCost: 2_200_000,
    perHeadCost: 300_000,
    skillBoost: { keys: ['teknis', 'komunikasi'], amount: 3 },
    deptSkillBoost: 3,
    happinessDelta: -2,
    ambitionDelta: 13,
    qualityDelta: 11,
    moraleDelta: 2,
    levelPointsDelta: 35,
    revenueBoostMultiplier: 1.06,
  },
  {
    id: 'act_wellness_mentoring',
    category: 'wellbeing',
    title: 'Sesi Mentoring & Apresiasi Tim',
    subtitle: 'Menyeimbangkan kebahagiaan, kualitas kerja, dan retensi',
    description:
      'Dialog terbuka CEO bersama tim, konseling beban kerja, serta penghargaan kinerja untuk memulihkan rasa dihargai di kantor.',
    baseCost: 1_500_000,
    perHeadCost: 250_000,
    skillBoost: { keys: ['disiplin'], amount: 2 },
    happinessDelta: 12,
    ambitionDelta: 6,
    qualityDelta: 7,
    moraleDelta: 9,
    levelPointsDelta: 30,
  },
];

export const CORPORATE_EVENTS: CorporateEvent[] = [
  {
    id: 'evt_enterprise_client',
    kind: 'monthly_quest',
    categoryLabel: 'Kontrak & Pendapatan',
    title: 'Penawaran Kontrak Klien Korporat',
    description:
      'Sebuah grup ritel nasional tertarik berlangganan sistem Anda selama 3 bulan ke depan jika tim bersedia menyelesaikan integrasi.',
    department: 'marketing',
    choices: [
      {
        id: 'accept_push',
        label: 'Ambil Kontrak & Beri Bonus Tim',
        summary: 'Kas -Rp 15 jt, omzet +25% (3 bln), laju bisnis +3%, Happy +6, Ambisi +8, Kualitas +3.',
        cashDelta: -15_000_000,
        revenueBoostMonths: { multiplier: 1.25, months: 3 },
        momentumDeltaPct: 3,
        moraleDeltaAll: 4,
        happinessDeltaAll: 6,
        ambitionDeltaAll: 8,
        qualityDeltaAll: 3,
        impactKind: 'profit',
      },
      {
        id: 'accept_lean',
        label: 'Paksa Lembur Tanpa Insentif Tambahan',
        summary: 'Omzet +20% (3 bln), laju bisnis +1%, namun Tim Teknis Happy -12, Kualitas -12, Moral -8.',
        revenueBoostMonths: { multiplier: 1.2, months: 3 },
        momentumDeltaPct: 1,
        moraleDeltaDept: { department: 'tech', delta: -8 },
        happinessDeltaDept: { department: 'tech', delta: -12 },
        ambitionDeltaDept: { department: 'tech', delta: -6 },
        qualityDeltaDept: { department: 'tech', delta: -12 },
        impactKind: 'risky',
      },
      {
        id: 'decline',
        label: 'Tolak Halus & Fokus Roadmap Internal',
        summary: 'Omzet stabil tanpa kontrak baru, laju bisnis -1%, Tim Teknis Happy +5, Kualitas Kerja +4.',
        momentumDeltaPct: -1,
        moraleDeltaDept: { department: 'tech', delta: 5 },
        happinessDeltaDept: { department: 'tech', delta: 5 },
        qualityDeltaDept: { department: 'tech', delta: 4 },
        impactKind: 'balanced',
      },
    ],
  },
  {
    id: 'evt_talent_poach',
    kind: 'monthly_quest',
    categoryLabel: 'Talenta & Retensi',
    title: 'Kompetitor Mengincar Tim Anda',
    description:
      'Perusahaan pesaing menawarkan paket kompensasi lebih tinggi untuk membajak talenta kunci di perusahaan Anda.',
    department: 'hr',
    choices: [
      {
        id: 'raise_all',
        label: 'Naikkan Gaji Pokok Semua Karyawan +5%',
        summary: 'Semua gaji +5%, laju bisnis +4%, Moral +10, Happy +10, Ambisi +8.',
        salaryRaisePercentAll: 5,
        momentumDeltaPct: 4,
        moraleDeltaAll: 10,
        happinessDeltaAll: 10,
        ambitionDeltaAll: 8,
        impactKind: 'profit',
      },
      {
        id: 'townhall_bonus',
        label: 'Bagikan Tunjangan Retensi Rp 20 jt',
        summary: 'Kas -Rp 20 jt, laju bisnis +2%, Moral +6, Happy +8, Kualitas +3.',
        cashDelta: -20_000_000,
        momentumDeltaPct: 2,
        moraleDeltaAll: 6,
        happinessDeltaAll: 8,
        qualityDeltaAll: 3,
        impactKind: 'balanced',
      },
      {
        id: 'hold_firm',
        label: 'Abaikan Keluhan & Tolak Penyesuaian',
        summary: 'Tanpa biaya kas, namun laju bisnis -3%, Moral -7, Happy -10, Ambisi -10, Kualitas -8.',
        momentumDeltaPct: -3,
        moraleDeltaAll: -7,
        happinessDeltaAll: -10,
        ambitionDeltaAll: -10,
        qualityDeltaAll: -8,
        impactKind: 'loss',
      },
    ],
  },
  {
    id: 'evt_rush_release',
    kind: 'monthly_quest',
    categoryLabel: 'Produk & Kualitas',
    title: 'Desakan Rilis Produk Lebih Cepat',
    description:
      'Investor meminta fitur utama diluncurkan minggu ini meskipun tim QA menyatakan pengujian kualitas belum selesai sepenuhnya.',
    department: 'tech',
    choices: [
      {
        id: 'proper_qa',
        label: 'Tunda Rilis & Selesaikan Uji Kualitas (Rp 6 jt)',
        summary: 'Kas -Rp 6 jt, laju bisnis +3%, Kualitas Kerja +7, Happy +4, Ambisi +4.',
        cashDelta: -6_000_000,
        momentumDeltaPct: 3,
        qualityDeltaAll: 7,
        happinessDeltaAll: 4,
        ambitionDeltaAll: 4,
        impactKind: 'profit',
      },
      {
        id: 'staged_beta',
        label: 'Rilis Beta Terbatas ke 10% Pelanggan (Rp 2 jt)',
        summary: 'Kas -Rp 2 jt, omzet +6% (2 bln), laju bisnis +1%, Kualitas Kerja +2.',
        cashDelta: -2_000_000,
        revenueBoostMonths: { multiplier: 1.06, months: 2 },
        momentumDeltaPct: 1,
        qualityDeltaAll: 2,
        ambitionDeltaAll: 2,
        impactKind: 'balanced',
      },
      {
        id: 'rush_no_qa',
        label: 'Paksa Rilis Penuh Tanpa Uji QA',
        summary: 'Omzet naik sesaat +10% (2 bln), namun laju bisnis -3%, Kualitas -14, Happy -8, Moral -5.',
        revenueBoostMonths: { multiplier: 1.1, months: 2 },
        momentumDeltaPct: -3,
        qualityDeltaAll: -14,
        happinessDeltaAll: -8,
        ambitionDeltaAll: -6,
        moraleDeltaAll: -5,
        impactKind: 'risky',
      },
    ],
  },
  {
    id: 'evt_budget_cut',
    kind: 'monthly_quest',
    categoryLabel: 'Efisiensi & Operasional',
    title: 'Usulan Pemangkasan Fasilitas & Pelatihan',
    description:
      'Konsultan eksternal menyarankan menghapus anggaran pelatihan serta fasilitas makan/kopi kantor demi memangkas biaya.',
    department: 'finance',
    choices: [
      {
        id: 'keep_perks',
        label: 'Pertahankan Fasilitas & Program Pengembangan',
        summary: 'Kas -Rp 8 jt, laju bisnis +3%, Happy +7, Ambisi +6, Kualitas Kerja +5.',
        cashDelta: -8_000_000,
        momentumDeltaPct: 3,
        happinessDeltaAll: 7,
        ambitionDeltaAll: 6,
        qualityDeltaAll: 5,
        impactKind: 'profit',
      },
      {
        id: 'optimize_vendor',
        label: 'Negosiasi Ulang Vendor Fasilitas Tanpa Potong Hak',
        summary: 'Kas hemat +Rp 3 jt, laju bisnis +1%, Kualitas Kerja +2, Happy +2.',
        cashDelta: 3_000_000,
        momentumDeltaPct: 1,
        qualityDeltaAll: 2,
        happinessDeltaAll: 2,
        impactKind: 'balanced',
      },
      {
        id: 'cut_perks',
        label: 'Hapus Semua Fasilitas & Pelatihan',
        summary: 'Kas hemat +Rp 10 jt, namun laju bisnis -4%, Happy -12, Ambisi -11, Kualitas -10.',
        cashDelta: 10_000_000,
        momentumDeltaPct: -4,
        happinessDeltaAll: -12,
        ambitionDeltaAll: -11,
        qualityDeltaAll: -10,
        moraleDeltaAll: -8,
        impactKind: 'loss',
      },
    ],
  },
  {
    id: 'evt_cloud_optimization',
    kind: 'monthly_quest',
    categoryLabel: 'Infrastruktur & Pajak',
    title: 'Audit Efisiensi Infrastruktur & Pajak',
    description:
      'Tim operasional menemukan peluang migrasi server serta perapihan pembukuan yang dapat menghemat biaya tahunan.',
    department: 'finance',
    choices: [
      {
        id: 'invest_audit',
        label: 'Setujui Investasi Migrasi Rp 12 jt',
        summary: 'Kas -Rp 12 jt, omzet bersih +15% (2 bln), laju bisnis +4%, Kualitas +5, Ambisi +5.',
        cashDelta: -12_000_000,
        revenueBoostMonths: { multiplier: 1.15, months: 2 },
        momentumDeltaPct: 4,
        qualityDeltaAll: 5,
        ambitionDeltaAll: 5,
        impactKind: 'profit',
      },
      {
        id: 'partial_cleanup',
        label: 'Audit Pembukuan Internal Dulu (Rp 4 jt)',
        summary: 'Kas -Rp 4 jt, omzet bersih +6% (2 bln), laju bisnis +2%, Kualitas +3.',
        cashDelta: -4_000_000,
        revenueBoostMonths: { multiplier: 1.06, months: 2 },
        momentumDeltaPct: 2,
        qualityDeltaAll: 3,
        impactKind: 'balanced',
      },
      {
        id: 'skip_audit',
        label: 'Tunda Hingga Kuartal Berikutnya',
        summary: 'Kas aman bulan ini, namun laju bisnis -2%, Ambisi tim Keuangan -4.',
        momentumDeltaPct: -2,
        ambitionDeltaDept: { department: 'finance', delta: -4 },
        impactKind: 'loss',
      },
    ],
  },
  {
    id: 'evt_company_retreat',
    kind: 'monthly_quest',
    categoryLabel: 'Budaya & Penyelarasan',
    title: 'Usulan Raker & Gathering Perusahaan',
    description:
      'Para pimpinan divisi dan kepala departemen mengusulkan rapat kerja tahunan untuk menyelaraskan target.',
    department: 'hr',
    choices: [
      {
        id: 'full_retreat',
        label: 'Selenggarakan Raker Penuh (Rp 18 jt)',
        summary: 'Kas -Rp 18 jt, laju bisnis +3%, Moral +12, Happy +14, Ambisi +9, Kualitas +5.',
        cashDelta: -18_000_000,
        momentumDeltaPct: 3,
        moraleDeltaAll: 12,
        happinessDeltaAll: 14,
        ambitionDeltaAll: 9,
        qualityDeltaAll: 5,
        impactKind: 'profit',
      },
      {
        id: 'office_townhall',
        label: 'Townhall Sederhana di Kantor (Rp 3 jt)',
        summary: 'Kas -Rp 3 jt, laju bisnis +1%, Moral +4, Happy +5, Ambisi +3.',
        cashDelta: -3_000_000,
        momentumDeltaPct: 1,
        moraleDeltaAll: 4,
        happinessDeltaAll: 5,
        ambitionDeltaAll: 3,
        impactKind: 'balanced',
      },
      {
        id: 'cancel_retreat',
        label: 'Batalkan Raker & Tambah Jam Kerja',
        summary: 'Hemat biaya, tetapi laju bisnis -3%, Happy -9, Ambisi -7, Kualitas Kerja -6.',
        momentumDeltaPct: -3,
        happinessDeltaAll: -9,
        ambitionDeltaAll: -7,
        qualityDeltaAll: -6,
        moraleDeltaAll: -6,
        impactKind: 'loss',
      },
    ],
  },
];

export function getSlotById(slotId: string): OrgSlot | undefined {
  return ORG_SLOTS.find((s) => s.slotId === slotId);
}

export function getChildSlots(parentSlotId: string): OrgSlot[] {
  return ORG_SLOTS.filter((s) => s.parentSlotId === parentSlotId);
}

export function getHoHeadcount(employees: Record<string, Employee>): number {
  let total = 0;
  for (const emp of Object.values(employees)) {
    const slot = getSlotById(emp.slotId);
    if (!slot?.requiresPlantId) {
      total += Math.max(1, emp.unitCount ?? 1);
    }
  }
  return total;
}

export function getPlantHeadcount(
  employees: Record<string, Employee>,
  plantId: string
): number {
  let total = 0;
  for (const emp of Object.values(employees)) {
    const slot = getSlotById(emp.slotId);
    if (slot?.requiresPlantId === plantId) {
      total += Math.max(1, emp.unitCount ?? 1);
    }
  }
  return total;
}

function getEmpRoleMonths(emp: Employee): number {
  return emp.roleMonths ?? emp.tenureMonths ?? 1;
}

export function isSlotUnlockedAtLevel(
  slot: OrgSlot,
  companyLevel: number,
  foundedPlantIds: string[] = [],
  employees?: Record<string, Employee>
): boolean {
  if (slot.requiresPlantId && !foundedPlantIds.includes(slot.requiresPlantId)) {
    return false;
  }
  if (slot.minLevel > companyLevel) {
    return false;
  }
  if (employees) {
    if (employees[slot.slotId]) return true;

    // Non-operational board & executive support unlock directly by level
    if (slot.slotBranch === 'board' || slot.slotBranch === 'exec_support') {
      return true;
    }

    // Tier 6 (Staff & Non-Staff) unlock directly by minLevel (or plant founding)
    if (slot.employmentClass === 'staff' || slot.employmentClass === 'non_staff') {
      return true;
    }

    // Expansion Plant Head (GM) unlocks immediately on plant founding
    if (slot.requiresPlantId && slot.employmentClass === 'general_manager') {
      return true;
    }

    // Tier 5 (Section Head): minimal 3 SDM (Staff & Non-Staff) di bawah section ini
    if (slot.employmentClass === 'section_head') {
      const directChildren = getChildSlots(slot.slotId);
      const childTeamHeadcount = directChildren.reduce((sum, child) => {
        const childEmp = employees[child.slotId];
        return sum + (childEmp ? Math.max(1, childEmp.unitCount ?? 1) : 0);
      }, 0);
      return childTeamHeadcount >= 3;
    }

    // Tier 4 (Dept. Head): minimal 1 Section Head di bawahnya sudah terisi >= 2 bulan
    if (slot.employmentClass === 'dept_head') {
      const directSections = getChildSlots(slot.slotId);
      return directSections.some((secSlot) => {
        const secEmp = employees[secSlot.slotId];
        return Boolean(secEmp && getEmpRoleMonths(secEmp) >= 2);
      });
    }

    // Tier 3 (Division Head): minimal 2 Dept. Head di bawahnya terisi dan min. 1 sudah >= 2 bulan
    if (slot.employmentClass === 'division_head') {
      const directDepts = getChildSlots(slot.slotId);
      const filledDepts = directDepts
        .map((d) => employees[d.slotId])
        .filter((e): e is Employee => Boolean(e));
      const requiredFilledDepts = Math.min(2, directDepts.length);
      return (
        filledDepts.length >= requiredFilledDepts &&
        filledDepts.some((e) => getEmpRoleMonths(e) >= 2)
      );
    }

    // Tier 2 HO (Plant Head / GM Utama): min. 2 Division Head (min. 1 sudah >= 2 bulan) & kuota HO
    if (!slot.requiresPlantId && slot.employmentClass === 'general_manager') {
      const directDivs = getChildSlots(slot.slotId).filter(
        (d) => d.employmentClass === 'division_head'
      );
      const filledDivs = directDivs
        .map((d) => employees[d.slotId])
        .filter((e): e is Employee => Boolean(e));
      const meetsDiv =
        filledDivs.length >= Math.min(2, directDivs.length) &&
        filledDivs.some((e) => getEmpRoleMonths(e) >= 2);
      if (!meetsDiv) return false;
      if (slot.minHoHeadcount && slot.minHoHeadcount > 0) {
        return getHoHeadcount(employees) >= slot.minHoHeadcount;
      }
    }
  }
  return true;
}

export function getSlotsUnlockedAtLevel(
  level: number,
  foundedPlantIds: string[] = []
): OrgSlot[] {
  return ORG_SLOTS.filter(
    (s) =>
      s.minLevel === level &&
      (!s.requiresPlantId || foundedPlantIds.includes(s.requiresPlantId))
  );
}

export function isSlotVisibleInOrg(
  slot: OrgSlot,
  companyLevel: number,
  employees: Record<string, Employee>,
  _isAtCapacity: boolean,
  foundedPlantIds: string[] = []
): boolean {
  if (employees[slot.slotId]) return true;
  return isSlotUnlockedAtLevel(slot, companyLevel, foundedPlantIds, employees);
}

export function getVisibleParentSlotId(
  slot: OrgSlot,
  companyLevel: number,
  employees: Record<string, Employee>,
  isAtCapacity: boolean,
  foundedPlantIds: string[] = []
): string {
  let currParentId = slot.parentSlotId;
  while (currParentId && currParentId !== 'ceo') {
    const parentSlot = getSlotById(currParentId);
    if (!parentSlot) break;
    if (isSlotVisibleInOrg(parentSlot, companyLevel, employees, isAtCapacity, foundedPlantIds)) {
      return parentSlot.slotId;
    }
    currParentId = parentSlot.parentSlotId;
  }
  return 'ceo';
}

export function getVisibleBoardSlots(
  companyLevel: number,
  employees: Record<string, Employee>,
  isAtCapacity: boolean,
  foundedPlantIds: string[] = []
): OrgSlot[] {
  return ORG_SLOTS.filter(
    (s) =>
      s.slotBranch === 'board' &&
      isSlotVisibleInOrg(s, companyLevel, employees, isAtCapacity, foundedPlantIds)
  );
}

export function getVisibleExecSupportSlots(
  companyLevel: number,
  employees: Record<string, Employee>,
  isAtCapacity: boolean,
  foundedPlantIds: string[] = []
): OrgSlot[] {
  return ORG_SLOTS.filter(
    (s) =>
      s.slotBranch === 'exec_support' &&
      isSlotVisibleInOrg(s, companyLevel, employees, isAtCapacity, foundedPlantIds)
  );
}

export function getVisibleExecSupportChildren(
  parentSlotId: string,
  companyLevel: number,
  employees: Record<string, Employee>,
  isAtCapacity: boolean,
  foundedPlantIds: string[] = []
): OrgSlot[] {
  return ORG_SLOTS.filter(
    (s) =>
      s.slotBranch === 'exec_support' &&
      isSlotVisibleInOrg(s, companyLevel, employees, isAtCapacity, foundedPlantIds) &&
      getVisibleParentSlotId(s, companyLevel, employees, isAtCapacity, foundedPlantIds) ===
        parentSlotId
  );
}

export function getVisibleDirectChildren(
  parentSlotId: string,
  companyLevel: number,
  employees: Record<string, Employee>,
  isAtCapacity: boolean,
  foundedPlantIds: string[] = []
): OrgSlot[] {
  return ORG_SLOTS.filter(
    (s) =>
      s.slotBranch !== 'board' &&
      s.slotBranch !== 'exec_support' &&
      isSlotVisibleInOrg(s, companyLevel, employees, isAtCapacity, foundedPlantIds) &&
      getVisibleParentSlotId(s, companyLevel, employees, isAtCapacity, foundedPlantIds) ===
        parentSlotId
  );
}

export function getEffectiveParentSlotId(
  slot: OrgSlot,
  companyLevel: number,
  foundedPlantIds: string[] = []
): string {
  let currParentId = slot.parentSlotId;
  while (currParentId && currParentId !== 'ceo') {
    const parentSlot = getSlotById(currParentId);
    if (!parentSlot) break;
    if (isSlotUnlockedAtLevel(parentSlot, companyLevel, foundedPlantIds)) {
      return parentSlot.slotId;
    }
    currParentId = parentSlot.parentSlotId;
  }
  return 'ceo';
}

export function getUnlockedDirectChildren(
  parentSlotId: string,
  companyLevel: number,
  foundedPlantIds: string[] = []
): OrgSlot[] {
  return ORG_SLOTS.filter(
    (s) =>
      s.slotBranch !== 'board' &&
      s.slotBranch !== 'exec_support' &&
      isSlotUnlockedAtLevel(s, companyLevel, foundedPlantIds) &&
      getEffectiveParentSlotId(s, companyLevel, foundedPlantIds) === parentSlotId
  );
}

export function getDepartmentLeadSlotId(department: DepartmentId): string | null {
  if (department === 'tech') return 'head_tech';
  if (department === 'marketing') return 'head_marketing';
  if (department === 'finance') return 'head_finance';
  if (department === 'hr') return 'head_hr';
  if (department === 'operations') return 'head_operations';
  if (department === 'safety') return 'head_safety';
  if (department === 'enviro') return 'head_enviro';
  if (department === 'supply_chain') return 'head_supply';
  return null;
}

export function isExpandableUnitClass(empClass: EmploymentClass): boolean {
  return empClass === 'staff' || empClass === 'non_staff';
}

export function getDivisionSlotIdForDept(department: DepartmentId): string | null {
  if (department === 'tech' || department === 'marketing') return 'div_biztech';
  if (department === 'finance' || department === 'hr') return 'div_corp';
  if (
    department === 'operations' ||
    department === 'safety' ||
    department === 'enviro' ||
    department === 'supply_chain'
  ) {
    return 'div_ops_hse';
  }
  return null;
}
