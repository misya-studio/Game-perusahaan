import {
  DepartmentId,
  DeptSkillKey,
  EducationLevel,
  EmployeeDeptSkills,
  EmployeeSkills,
  EmploymentClass,
  PersonalPerk,
  SkillKey,
} from '../types/game';

export const EDUCATION_RANK: Record<EducationLevel, number> = {
  SMA_SMK: 1,
  D3: 2,
  S1: 3,
  S2: 4,
  S3: 5,
};

export const EDUCATION_LABELS: Record<EducationLevel, string> = {
  SMA_SMK: 'SMA/SMK',
  D3: 'D3',
  S1: 'S1',
  S2: 'S2',
  S3: 'S3',
};

export const EDUCATION_FULL_LABELS: Record<EducationLevel, string> = {
  SMA_SMK: 'SMA / SMK Sederajat',
  D3: 'D3 (Ahli Madya)',
  S1: 'S1 (Sarjana)',
  S2: 'S2 (Magister)',
  S3: 'S3 (Doktor)',
};

export const SKILL_META: {
  key: SkillKey;
  label: string;
  shortLabel: string;
  effectHint: string;
}[] = [
  {
    key: 'kecerdasan',
    label: 'Kecerdasan & Analitis',
    shortLabel: 'Kecerdasan',
    effectHint: 'Meningkatkan akurasi keputusan & nilai output bulanan.',
  },
  {
    key: 'manajerial',
    label: 'Manajerial & Kepemimpinan',
    shortLabel: 'Manajerial',
    effectHint: 'Memperkuat produktivitas tim bawahan di bawahnya.',
  },
  {
    key: 'komunikasi',
    label: 'Komunikasi & Negosiasi',
    shortLabel: 'Komunikasi',
    effectHint: 'Mendongkrak hasil penjualan, koordinasi, dan keharmonisan tim.',
  },
  {
    key: 'teknis',
    label: 'Keahlian Teknis',
    shortLabel: 'Teknis',
    effectHint: 'Mempercepat eksekusi pekerjaan operasional & produk.',
  },
  {
    key: 'disiplin',
    label: 'Disiplin & Etos Kerja',
    shortLabel: 'Disiplin',
    effectHint: 'Menjaga konsistensi kerja dan menahan kelelahan moral.',
  },
];

export interface DeptSkillMetaItem {
  key: DeptSkillKey;
  label: string;
  shortLabel: string;
  deptGroupLabel: string;
  description: string;
}

export const DEPT_SKILL_META: DeptSkillMetaItem[] = [
  {
    key: 'teknologi_it',
    label: 'Teknologi & Rekayasa IT',
    shortLabel: 'Teknologi IT',
    deptGroupLabel: 'Dept. Teknologi · Engineering',
    description: 'Pengembangan sistem, arsitektur perangkat lunak, infrastruktur & IT support.',
  },
  {
    key: 'produk_qa',
    label: 'Produk, UI/UX & QA',
    shortLabel: 'Produk & QA',
    deptGroupLabel: 'Dept. Teknologi · Produk & Mutu',
    description: 'Desain pengalaman pengguna, penjaminan mutu aplikasi, dan verifikasi data.',
  },
  {
    key: 'penjualan_sales',
    label: 'Penjualan & Kemitraan B2B',
    shortLabel: 'Penjualan B2B',
    deptGroupLabel: 'Dept. Pemasaran · Sales',
    description: 'Negosiasi kontrak korporat, akuisisi klien, dan penetrasi pasar lapangan.',
  },
  {
    key: 'pemasaran_digital',
    label: 'Pemasaran Digital & Konten',
    shortLabel: 'Digital Mkt',
    deptGroupLabel: 'Dept. Pemasaran · Growth',
    description: 'Kampanye iklan digital, analitik konversi, merek, dan komunikasi media sosial.',
  },
  {
    key: 'keuangan_pajak',
    label: 'Keuangan, Akuntansi & Pajak',
    shortLabel: 'Keuangan & Pajak',
    deptGroupLabel: 'Dept. Keuangan · Akuntansi',
    description: 'Pembukuan keuangan, manajemen kas, rekonsiliasi fiskal, dan kepatuhan pajak.',
  },
  {
    key: 'operasional_ga',
    label: 'Operasional & Fasilitas (GA)',
    shortLabel: 'Operasional & GA',
    deptGroupLabel: 'Dept. Keuangan · Ops & Umum',
    description: 'Koordinasi vendor, rantai pasok layanan, logistik kantor, dan fasilitas umum.',
  },
  {
    key: 'sdm_hr',
    label: 'SDM, Rekrutmen & Payroll',
    shortLabel: 'SDM & HR',
    deptGroupLabel: 'Dept. SDM / HR',
    description: 'Seleksi talenta, manajemen kompensasi, budaya kerja, dan retensi karyawan.',
  },
  {
    key: 'hukum_kepatuhan',
    label: 'Hukum, Audit & Kepatuhan',
    shortLabel: 'Hukum & Audit',
    deptGroupLabel: 'Legal & Dewan Audit',
    description: 'Perikatan kontrak korporat, audit tata kelola, mitigasi risiko, dan regulasi.',
  },
  {
    key: 'hubungan_korporat',
    label: 'Kesekretariatan & Humas Korporat',
    shortLabel: 'Korporat & Humas',
    deptGroupLabel: 'Pendukung Direksi · IR',
    description: 'Hubungan investor, protokol pimpinan, korespondensi strategis, dan relasi publik.',
  },
  {
    key: 'strategi_eksekutif',
    label: 'Strategi Korporat & Kepemimpinan',
    shortLabel: 'Strategi Eksekutif',
    deptGroupLabel: 'Pimpinan Divisi & Board',
    description: 'Pengarahan lintas divisi, investasi ekspansi bisnis, dan kepemimpinan eksekutif.',
  },
  {
    key: 'operasi_produksi',
    label: 'Operasional & Teknik Produksi',
    shortLabel: 'Operasi & Produksi',
    deptGroupLabel: 'Dept. Operasional & Plant',
    description: 'Manajemen lini produksi, efisiensi operasional lapangan, dan pengendalian mutu proses.',
  },
  {
    key: 'keselamatan_k3',
    label: 'Keselamatan & Kesehatan Kerja (Safety/K3)',
    shortLabel: 'Safety / K3',
    deptGroupLabel: 'Dept. Safety & HSE',
    description: 'Standar K3, inspeksi risiko kerja, mitigasi insiden, dan kesiapsiagaan darurat.',
  },
  {
    key: 'lingkungan_esg',
    label: 'Lingkungan, Limbah & ESG (Enviro)',
    shortLabel: 'Enviro / ESG',
    deptGroupLabel: 'Dept. Lingkungan & Enviro',
    description: 'Kepatuhan AMDAL, pengolahan limbah industri, emisi karbon, dan keberlanjutan lingkungan.',
  },
  {
    key: 'logistik_rantai_pasok',
    label: 'Logistik, Gudang & Rantai Pasok',
    shortLabel: 'Logistik',
    deptGroupLabel: 'Dept. Supply Chain',
    description: 'Pengadaan material, manajemen persediaan gudang, dan distribusi armada antar-plant.',
  },
];

export const DEPT_SKILL_BY_KEY: Record<DeptSkillKey, DeptSkillMetaItem> = DEPT_SKILL_META.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<DeptSkillKey, DeptSkillMetaItem>
);

export interface CollegeMajorSpec {
  id: string;
  label: string;
  fieldLabel: string;
  allowedEducation: EducationLevel[];
  primarySkills: DeptSkillKey[];
  secondarySkills: DeptSkillKey[];
}

export const COLLEGE_MAJORS: CollegeMajorSpec[] = [
  {
    id: 'teknik_informatika',
    label: 'Teknik Informatika',
    fieldLabel: 'Teknologi & Komputer',
    allowedEducation: ['D3', 'S1', 'S2', 'S3'],
    primarySkills: ['teknologi_it', 'produk_qa'],
    secondarySkills: ['operasional_ga', 'strategi_eksekutif'],
  },
  {
    id: 'sistem_informasi',
    label: 'Sistem Informasi',
    fieldLabel: 'Teknologi & Sistem Bisnis',
    allowedEducation: ['D3', 'S1', 'S2', 'S3'],
    primarySkills: ['teknologi_it', 'produk_qa'],
    secondarySkills: ['operasional_ga', 'keuangan_pajak', 'pemasaran_digital'],
  },
  {
    id: 'dkv',
    label: 'Desain Komunikasi Visual',
    fieldLabel: 'Desain & Kreatif',
    allowedEducation: ['D3', 'S1', 'S2'],
    primarySkills: ['produk_qa', 'pemasaran_digital'],
    secondarySkills: ['penjualan_sales', 'hubungan_korporat'],
  },
  {
    id: 'manajemen_bisnis',
    label: 'Manajemen Bisnis',
    fieldLabel: 'Bisnis & Manajemen',
    allowedEducation: ['D3', 'S1', 'S2', 'S3'],
    primarySkills: ['penjualan_sales', 'strategi_eksekutif', 'operasional_ga'],
    secondarySkills: ['pemasaran_digital', 'keuangan_pajak', 'sdm_hr'],
  },
  {
    id: 'manajemen_pemasaran',
    label: 'Manajemen Pemasaran',
    fieldLabel: 'Pemasaran & Niaga',
    allowedEducation: ['D3', 'S1', 'S2'],
    primarySkills: ['pemasaran_digital', 'penjualan_sales'],
    secondarySkills: ['hubungan_korporat', 'produk_qa'],
  },
  {
    id: 'ilmu_komunikasi',
    label: 'Ilmu Komunikasi',
    fieldLabel: 'Komunikasi & Media',
    allowedEducation: ['D3', 'S1', 'S2', 'S3'],
    primarySkills: ['pemasaran_digital', 'hubungan_korporat', 'penjualan_sales'],
    secondarySkills: ['sdm_hr', 'produk_qa'],
  },
  {
    id: 'akuntansi',
    label: 'Akuntansi',
    fieldLabel: 'Akuntansi & Fiskal',
    allowedEducation: ['D3', 'S1', 'S2', 'S3'],
    primarySkills: ['keuangan_pajak', 'hukum_kepatuhan'],
    secondarySkills: ['operasional_ga', 'strategi_eksekutif'],
  },
  {
    id: 'manajemen_keuangan',
    label: 'Manajemen Keuangan',
    fieldLabel: 'Keuangan & Investasi',
    allowedEducation: ['D3', 'S1', 'S2', 'S3'],
    primarySkills: ['keuangan_pajak', 'strategi_eksekutif'],
    secondarySkills: ['hukum_kepatuhan', 'penjualan_sales'],
  },
  {
    id: 'teknik_industri',
    label: 'Teknik Industri',
    fieldLabel: 'Teknik & Operasi',
    allowedEducation: ['S1', 'S2', 'S3'],
    primarySkills: ['operasional_ga', 'strategi_eksekutif'],
    secondarySkills: ['produk_qa', 'teknologi_it', 'keuangan_pajak'],
  },
  {
    id: 'psikologi',
    label: 'Psikologi',
    fieldLabel: 'Psikologi & SDM',
    allowedEducation: ['S1', 'S2', 'S3'],
    primarySkills: ['sdm_hr'],
    secondarySkills: ['hubungan_korporat', 'penjualan_sales'],
  },
  {
    id: 'hukum_bisnis',
    label: 'Ilmu Hukum',
    fieldLabel: 'Hukum & Regulasi',
    allowedEducation: ['S1', 'S2', 'S3'],
    primarySkills: ['hukum_kepatuhan', 'hubungan_korporat'],
    secondarySkills: ['sdm_hr', 'keuangan_pajak'],
  },
  {
    id: 'administrasi_bisnis',
    label: 'Administrasi Bisnis',
    fieldLabel: 'Administrasi & Tata Usaha',
    allowedEducation: ['D3', 'S1', 'S2'],
    primarySkills: ['hubungan_korporat', 'operasional_ga', 'sdm_hr'],
    secondarySkills: ['penjualan_sales', 'keuangan_pajak'],
  },
  {
    id: 'ilmu_sosial',
    label: 'Ilmu Sosial & Politik',
    fieldLabel: 'Ilmu Sosial & Humaniora',
    allowedEducation: ['S1', 'S2', 'S3'],
    primarySkills: ['hubungan_korporat', 'sdm_hr'],
    secondarySkills: ['pemasaran_digital', 'hukum_kepatuhan'],
  },
  {
    id: 'sastra_bahasa',
    label: 'Sastra & Bahasa Asing',
    fieldLabel: 'Bahasa & Humaniora',
    allowedEducation: ['D3', 'S1', 'S2'],
    primarySkills: ['hubungan_korporat', 'pemasaran_digital'],
    secondarySkills: ['sdm_hr'],
  },
  {
    id: 'manajemen_strategis',
    label: 'Manajemen Strategis (MBA)',
    fieldLabel: 'Kepemimpinan Eksekutif',
    allowedEducation: ['S2', 'S3'],
    primarySkills: ['strategi_eksekutif', 'keuangan_pajak', 'penjualan_sales'],
    secondarySkills: ['operasional_ga', 'sdm_hr', 'hubungan_korporat'],
  },
  // Jalur SMA / SMK Sederajat
  {
    id: 'smk_tkj',
    label: 'SMK Teknik Komputer & Jaringan',
    fieldLabel: 'Vokasi Teknologi',
    allowedEducation: ['SMA_SMK'],
    primarySkills: ['teknologi_it', 'produk_qa'],
    secondarySkills: ['operasional_ga'],
  },
  {
    id: 'smk_akuntansi',
    label: 'SMK Akuntansi & Keuangan',
    fieldLabel: 'Vokasi Keuangan',
    allowedEducation: ['SMA_SMK'],
    primarySkills: ['keuangan_pajak'],
    secondarySkills: ['operasional_ga'],
  },
  {
    id: 'smk_pemasaran',
    label: 'SMK Bisnis & Pemasaran',
    fieldLabel: 'Vokasi Niaga',
    allowedEducation: ['SMA_SMK'],
    primarySkills: ['penjualan_sales', 'pemasaran_digital'],
    secondarySkills: ['hubungan_korporat'],
  },
  {
    id: 'smk_administrasi',
    label: 'SMK Administrasi Perkantoran',
    fieldLabel: 'Vokasi Administrasi',
    allowedEducation: ['SMA_SMK'],
    primarySkills: ['sdm_hr', 'hubungan_korporat', 'operasional_ga'],
    secondarySkills: ['keuangan_pajak'],
  },
  {
    id: 'sma_ips',
    label: 'SMA Jurusan IPS',
    fieldLabel: 'Menengah Sosial',
    allowedEducation: ['SMA_SMK'],
    primarySkills: ['penjualan_sales', 'hubungan_korporat'],
    secondarySkills: ['sdm_hr', 'operasional_ga'],
  },
  {
    id: 'sma_ipa',
    label: 'SMA Jurusan IPA',
    fieldLabel: 'Menengah Sains',
    allowedEducation: ['SMA_SMK'],
    primarySkills: ['operasional_ga', 'produk_qa'],
    secondarySkills: ['teknologi_it', 'keuangan_pajak'],
  },
  {
    id: 'teknik_mesin_manufaktur',
    label: 'Teknik Mesin & Manufaktur',
    fieldLabel: 'Rekayasa Operasi & Plant',
    allowedEducation: ['D3', 'S1', 'S2', 'S3'],
    primarySkills: ['operasi_produksi', 'logistik_rantai_pasok'],
    secondarySkills: ['keselamatan_k3', 'operasional_ga'],
  },
  {
    id: 'keselamatan_k3',
    label: 'Keselamatan & Kesehatan Kerja (K3)',
    fieldLabel: 'Keselamatan Kerja & HSE',
    allowedEducation: ['D3', 'S1', 'S2'],
    primarySkills: ['keselamatan_k3', 'lingkungan_esg'],
    secondarySkills: ['operasi_produksi', 'hukum_kepatuhan'],
  },
  {
    id: 'teknik_lingkungan',
    label: 'Teknik Lingkungan',
    fieldLabel: 'Lingkungan & Keberlanjutan',
    allowedEducation: ['S1', 'S2', 'S3'],
    primarySkills: ['lingkungan_esg', 'keselamatan_k3'],
    secondarySkills: ['operasi_produksi', 'hukum_kepatuhan'],
  },
  {
    id: 'manajemen_logistik',
    label: 'Manajemen Logistik & Rantai Pasok',
    fieldLabel: 'Logistik & Distribusi',
    allowedEducation: ['D3', 'S1', 'S2'],
    primarySkills: ['logistik_rantai_pasok', 'operasi_produksi'],
    secondarySkills: ['operasional_ga', 'keuangan_pajak'],
  },
  {
    id: 'smk_teknik_k3',
    label: 'SMK Teknik Industri & K3',
    fieldLabel: 'Vokasi Operasi & Safety',
    allowedEducation: ['SMA_SMK'],
    primarySkills: ['operasi_produksi', 'keselamatan_k3', 'lingkungan_esg'],
    secondarySkills: ['logistik_rantai_pasok'],
  },
];

export const CEO_SELECTABLE_MAJORS: string[] = [
  'Manajemen Strategis (MBA)',
  'Manajemen Bisnis',
  'Teknik Informatika',
  'Sistem Informasi',
  'Manajemen Keuangan',
  'Akuntansi',
  'Teknik Industri',
  'Ilmu Komunikasi',
  'Ilmu Hukum',
  'Psikologi',
  'Ilmu Sosial & Politik',
];

export function getMajorSpec(majorLabel?: string): CollegeMajorSpec | undefined {
  if (!majorLabel) return undefined;
  return COLLEGE_MAJORS.find((m) => m.label.toLowerCase() === majorLabel.trim().toLowerCase());
}

export function isMajorAlignedWithDeptSkill(
  majorLabel: string | undefined,
  deptSkill: DeptSkillKey
): 'primary' | 'secondary' | 'mismatch' {
  const spec = getMajorSpec(majorLabel);
  if (!spec) return 'mismatch';
  if (spec.primarySkills.includes(deptSkill)) return 'primary';
  if (spec.secondarySkills.includes(deptSkill)) return 'secondary';
  return 'mismatch';
}

export function formatMajorDisplay(education: EducationLevel, major?: string): string {
  const edu = EDUCATION_LABELS[education];
  if (!major || !major.trim()) return edu;
  if (education === 'SMA_SMK') return major;
  return `${edu} ${major}`;
}

export function createEmptyDeptSkills(defaultValue = 40): EmployeeDeptSkills {
  return {
    teknologi_it: defaultValue,
    produk_qa: defaultValue,
    penjualan_sales: defaultValue,
    pemasaran_digital: defaultValue,
    keuangan_pajak: defaultValue,
    operasional_ga: defaultValue,
    sdm_hr: defaultValue,
    hukum_kepatuhan: defaultValue,
    hubungan_korporat: defaultValue,
    strategi_eksekutif: defaultValue,
    operasi_produksi: defaultValue,
    keselamatan_k3: defaultValue,
    lingkungan_esg: defaultValue,
    logistik_rantai_pasok: defaultValue,
  };
}

export const MAX_CORE_SKILL = 300;

export function computeOverallSkill(skills: EmployeeSkills): number {
  const sum =
    skills.kecerdasan +
    skills.manajerial +
    skills.komunikasi +
    skills.teknis +
    skills.disiplin;
  return Math.round(sum / 5);
}

export function getCoreSkillRevenueMultiplier(coreSkill: number): number {
  return Number(Math.max(0.75, 0.8 + (Math.max(0, coreSkill) / MAX_CORE_SKILL) * 0.48).toFixed(4));
}

export function computeSpecialSkillBonuses(perks?: PersonalPerk[]): EmployeeSkills {
  const bonuses: EmployeeSkills = {
    kecerdasan: 0,
    manajerial: 0,
    komunikasi: 0,
    teknis: 0,
    disiplin: 0,
  };
  if (!perks || perks.length === 0) return bonuses;
  for (const perk of perks) {
    bonuses.kecerdasan += perk.skillBonuses.kecerdasan ?? 0;
    bonuses.manajerial += perk.skillBonuses.manajerial ?? 0;
    bonuses.komunikasi += perk.skillBonuses.komunikasi ?? 0;
    bonuses.teknis += perk.skillBonuses.teknis ?? 0;
    bonuses.disiplin += perk.skillBonuses.disiplin ?? 0;
  }
  return bonuses;
}

export function computeSpecialDeptSkillBonuses(perks?: PersonalPerk[]): EmployeeDeptSkills {
  const bonuses = createEmptyDeptSkills(0);
  if (!perks || perks.length === 0) return bonuses;
  for (const perk of perks) {
    if (!perk.deptSkillBonuses) continue;
    for (const meta of DEPT_SKILL_META) {
      bonuses[meta.key] += perk.deptSkillBonuses[meta.key] ?? 0;
    }
  }
  return bonuses;
}

export function computeEffectiveSkills(
  baseSkills: EmployeeSkills,
  perks?: PersonalPerk[]
): EmployeeSkills {
  const bonus = computeSpecialSkillBonuses(perks);
  return {
    kecerdasan: baseSkills.kecerdasan + bonus.kecerdasan,
    manajerial: baseSkills.manajerial + bonus.manajerial,
    komunikasi: baseSkills.komunikasi + bonus.komunikasi,
    teknis: baseSkills.teknis + bonus.teknis,
    disiplin: baseSkills.disiplin + bonus.disiplin,
  };
}

export function computeEffectiveDeptSkills(
  baseDeptSkills: EmployeeDeptSkills,
  perks?: PersonalPerk[]
): EmployeeDeptSkills {
  const bonus = computeSpecialDeptSkillBonuses(perks);
  const effective = createEmptyDeptSkills(0);
  for (const meta of DEPT_SKILL_META) {
    effective[meta.key] = (baseDeptSkills[meta.key] ?? 40) + bonus[meta.key];
  }
  return effective;
}

export function computeOverallEffectiveSkill(
  baseSkills: EmployeeSkills,
  perks?: PersonalPerk[]
): number {
  return computeOverallSkill(computeEffectiveSkills(baseSkills, perks));
}

export function getSpecialProductivityBonusPct(perks?: PersonalPerk[]): number {
  if (!perks || perks.length === 0) return 0;
  return perks.reduce((sum, p) => sum + (p.productivityBonusPct ?? 0), 0);
}

export function getSpecialQualityBonus(perks?: PersonalPerk[]): number {
  if (!perks || perks.length === 0) return 0;
  return perks.reduce((sum, p) => sum + (p.qualityBonus ?? 0), 0);
}

export function getSpecialAmbitionBonus(perks?: PersonalPerk[]): number {
  if (!perks || perks.length === 0) return 0;
  return perks.reduce((sum, p) => sum + (p.ambitionBonus ?? 0), 0);
}

export function formatEmployeeNumber(employeeNumber?: number): string {
  const num = Math.max(1, Math.round(employeeNumber ?? 1));
  return `No. ${String(num).padStart(3, '0')}`;
}

export function formatTenureDuration(months?: number): string {
  const m = Math.max(1, Math.round(months ?? 1));
  if (m >= 12) {
    const years = Math.floor(m / 12);
    const rem = m % 12;
    return rem > 0 ? `${years}y ${rem}m` : `${years}y`;
  }
  return `${m}m`;
}

export function formatIDR(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  const formatted = new Intl.NumberFormat('id-ID').format(abs);
  return amount < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

export function formatCompactIDR(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);

  if (abs >= 1_000_000_000_000) {
    const val = (abs / 1_000_000_000_000).toFixed(2).replace(/\.00$/, '').replace('.', ',');
    return `${sign}Rp ${val} T`;
  }
  if (abs >= 1_000_000_000) {
    const val = (abs / 1_000_000_000).toFixed(2).replace(/\.00$/, '').replace('.', ',');
    return `${sign}Rp ${val} M`;
  }
  if (abs >= 1_000_000) {
    const val = (abs / 1_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',');
    return `${sign}Rp ${val} jt`;
  }
  if (abs >= 1_000) {
    const val = Math.round(abs / 1_000);
    return `${sign}Rp ${val} rb`;
  }
  return `${sign}Rp ${Math.round(abs)}`;
}

const MONTH_NAMES_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function formatGameMonth(monthNumber: number): string {
  const zeroBased = Math.max(0, monthNumber - 1);
  const year = 2026 + Math.floor(zeroBased / 12);
  const monthIdx = zeroBased % 12;
  return `${MONTH_NAMES_ID[monthIdx]} ${year}`;
}

export function getMoraleDescriptor(morale: number): {
  label: string;
  textClass: string;
  barClass: string;
} {
  if (morale >= 80) {
    return {
      label: 'Optimal',
      textClass: 'text-emerald-700',
      barClass: 'bg-emerald-600',
    };
  }
  if (morale >= 55) {
    return {
      label: 'Stabil',
      textClass: 'text-slate-700',
      barClass: 'bg-slate-600',
    };
  }
  if (morale >= 35) {
    return {
      label: 'Menurun',
      textClass: 'text-amber-700',
      barClass: 'bg-amber-500',
    };
  }
  return {
    label: 'Rawan Resign',
    textClass: 'text-red-700',
    barClass: 'bg-red-600',
  };
}

export function getQualityDescriptor(quality: number): {
  label: string;
  textClass: string;
  barClass: string;
} {
  if (quality >= 85) {
    return { label: 'Sangat Prima', textClass: 'text-emerald-700', barClass: 'bg-emerald-600' };
  }
  if (quality >= 70) {
    return { label: 'Baik', textClass: 'text-slate-800', barClass: 'bg-sky-600' };
  }
  if (quality >= 50) {
    return { label: 'Menurun', textClass: 'text-amber-700', barClass: 'bg-amber-500' };
  }
  return { label: 'Kualitas Kritis', textClass: 'text-red-700', barClass: 'bg-red-600' };
}

export function getEmploymentClassLabel(empClass: EmploymentClass): string {
  switch (empClass) {
    case 'executive':
      return 'CEO';
    case 'board_director':
      return 'Board of Directors';
    case 'general_manager':
      return 'Plant Head / GM';
    case 'division_head':
      return 'Division Head';
    case 'dept_head':
      return 'Dept. Head';
    case 'section_head':
      return 'Section Head';
    case 'staff':
      return 'Staff';
    case 'non_staff':
      return 'Non-Staff';
  }
}

export interface EmploymentClassStyle {
  label: string;
  shortLabel: string;
  headerBg: string;
  headerText: string;
  headerBorder: string;
  cardBorder: string;
  cardBg: string;
  swatchClass: string;
  levelColor: string;
}

export const EMPLOYMENT_CLASS_STYLE: Record<EmploymentClass, EmploymentClassStyle> = {
  executive: {
    label: 'CEO',
    shortLabel: 'CEO',
    headerBg: 'bg-slate-900',
    headerText: 'text-amber-300',
    headerBorder: 'border-slate-800',
    cardBorder: 'border-slate-800',
    cardBg: 'bg-slate-900',
    swatchClass: 'bg-slate-900',
    levelColor: 'text-amber-300',
  },
  board_director: {
    label: 'Board of Directors',
    shortLabel: 'Board Direksi',
    headerBg: 'bg-purple-50',
    headerText: 'text-purple-900',
    headerBorder: 'border-purple-200',
    cardBorder: 'border-purple-300',
    cardBg: 'bg-white',
    swatchClass: 'bg-purple-700',
    levelColor: 'text-purple-800',
  },
  general_manager: {
    label: 'Plant Head / GM',
    shortLabel: 'Plant Head / GM',
    headerBg: 'bg-rose-50',
    headerText: 'text-rose-900',
    headerBorder: 'border-rose-200',
    cardBorder: 'border-rose-300',
    cardBg: 'bg-white',
    swatchClass: 'bg-rose-700',
    levelColor: 'text-rose-800',
  },
  division_head: {
    label: 'Division Head',
    shortLabel: 'Div. Head',
    headerBg: 'bg-indigo-50',
    headerText: 'text-indigo-900',
    headerBorder: 'border-indigo-200',
    cardBorder: 'border-indigo-300',
    cardBg: 'bg-white',
    swatchClass: 'bg-indigo-700',
    levelColor: 'text-indigo-800',
  },
  dept_head: {
    label: 'Dept. Head',
    shortLabel: 'Dept. Head',
    headerBg: 'bg-blue-50',
    headerText: 'text-blue-900',
    headerBorder: 'border-blue-200',
    cardBorder: 'border-blue-300',
    cardBg: 'bg-white',
    swatchClass: 'bg-blue-700',
    levelColor: 'text-blue-800',
  },
  section_head: {
    label: 'Section Head',
    shortLabel: 'Sec. Head',
    headerBg: 'bg-amber-50',
    headerText: 'text-amber-900',
    headerBorder: 'border-amber-200',
    cardBorder: 'border-amber-300',
    cardBg: 'bg-white',
    swatchClass: 'bg-amber-600',
    levelColor: 'text-amber-800',
  },
  staff: {
    label: 'Staff',
    shortLabel: 'Staff',
    headerBg: 'bg-emerald-50',
    headerText: 'text-emerald-900',
    headerBorder: 'border-emerald-200',
    cardBorder: 'border-emerald-300',
    cardBg: 'bg-white',
    swatchClass: 'bg-emerald-700',
    levelColor: 'text-emerald-800',
  },
  non_staff: {
    label: 'Non-Staff',
    shortLabel: 'Non-Staff',
    headerBg: 'bg-slate-100',
    headerText: 'text-slate-800',
    headerBorder: 'border-slate-200',
    cardBorder: 'border-slate-300',
    cardBg: 'bg-white',
    swatchClass: 'bg-slate-600',
    levelColor: 'text-slate-700',
  },
};

export interface CareerLevelBand {
  min: number;
  max: number;
  label: string;
  nextClass?: EmploymentClass;
  nextClassLabel?: string;
}

export const CAREER_LEVEL_BANDS: Record<EmploymentClass, CareerLevelBand> = {
  non_staff: {
    min: 1,
    max: 5,
    label: 'Non-Staff (Lv. 1–5)',
    nextClass: 'staff',
    nextClassLabel: 'Staff',
  },
  staff: {
    min: 6,
    max: 10,
    label: 'Staff (Lv. 6–10)',
    nextClass: 'section_head',
    nextClassLabel: 'Section Head',
  },
  section_head: {
    min: 11,
    max: 12,
    label: 'Section Head (Lv. 11–12)',
    nextClass: 'dept_head',
    nextClassLabel: 'Dept. Head',
  },
  dept_head: {
    min: 13,
    max: 14,
    label: 'Dept. Head (Lv. 13–14)',
    nextClass: 'division_head',
    nextClassLabel: 'Division Head',
  },
  division_head: {
    min: 15,
    max: 16,
    label: 'Division Head (Lv. 15–16)',
    nextClass: 'general_manager',
    nextClassLabel: 'Plant Head / GM',
  },
  general_manager: {
    min: 17,
    max: 18,
    label: 'Plant Head / GM (Lv. 17–18)',
    nextClass: 'board_director',
    nextClassLabel: 'Board of Directors',
  },
  board_director: {
    min: 19,
    max: 20,
    label: 'Board of Directors (Lv. 19–20)',
  },
  executive: {
    min: 19,
    max: 20,
    label: 'CEO (Lv. 20)',
  },
};

export function getCareerLevelBand(empClass: EmploymentClass): CareerLevelBand {
  return CAREER_LEVEL_BANDS[empClass];
}

export const GRADE_LABELS: Record<number, string> = {
  1: 'Reguler',
  2: 'Madya',
  3: 'Senior',
  4: 'Utama',
  5: 'Lead',
  6: 'Eksekutif',
};

export const MAX_GRADE_LEVEL = 6;

export function getEmployeeGradeLabel(gradeLevel = 1): string {
  const clamped = Math.max(1, Math.min(MAX_GRADE_LEVEL, Math.round(gradeLevel)));
  return GRADE_LABELS[clamped] ?? 'Reguler';
}

export const DEPARTMENT_META: Record<
  DepartmentId,
  {
    name: string;
    shortName: string;
    accentText: string;
    accentBg: string;
    accentBorder: string;
    avatarBg: string;
  }
> = {
  executive: {
    name: 'Direksi, Board & Non-Ops',
    shortName: 'Board & Non-Ops',
    accentText: 'text-purple-800',
    accentBg: 'bg-purple-600',
    accentBorder: 'border-purple-200',
    avatarBg: 'bg-purple-900 text-white',
  },
  division: {
    name: 'Pimpinan Divisi',
    shortName: 'Divisi',
    accentText: 'text-slate-800',
    accentBg: 'bg-slate-100',
    accentBorder: 'border-slate-300',
    avatarBg: 'bg-slate-800 text-white',
  },
  tech: {
    name: 'Teknologi & Produk',
    shortName: 'Teknologi',
    accentText: 'text-sky-800',
    accentBg: 'bg-sky-50',
    accentBorder: 'border-sky-200',
    avatarBg: 'bg-sky-900 text-white',
  },
  marketing: {
    name: 'Pemasaran & Penjualan',
    shortName: 'Pemasaran',
    accentText: 'text-emerald-800',
    accentBg: 'bg-emerald-50',
    accentBorder: 'border-emerald-200',
    avatarBg: 'bg-emerald-800 text-white',
  },
  finance: {
    name: 'Keuangan & Operasional',
    shortName: 'Keuangan',
    accentText: 'text-amber-800',
    accentBg: 'bg-amber-50',
    accentBorder: 'border-amber-200',
    avatarBg: 'bg-amber-800 text-white',
  },
  hr: {
    name: 'Sumber Daya Manusia',
    shortName: 'SDM / HR',
    accentText: 'text-indigo-800',
    accentBg: 'bg-indigo-50',
    accentBorder: 'border-indigo-200',
    avatarBg: 'bg-indigo-900 text-white',
  },
  operations: {
    name: 'Operasional & Produksi',
    shortName: 'Operasional',
    accentText: 'text-cyan-800',
    accentBg: 'bg-cyan-50',
    accentBorder: 'border-cyan-200',
    avatarBg: 'bg-cyan-900 text-white',
  },
  safety: {
    name: 'Keselamatan Kerja (Safety / K3)',
    shortName: 'Safety / K3',
    accentText: 'text-orange-800',
    accentBg: 'bg-orange-50',
    accentBorder: 'border-orange-200',
    avatarBg: 'bg-orange-800 text-white',
  },
  enviro: {
    name: 'Lingkungan & ESG (Enviro)',
    shortName: 'Enviro / ESG',
    accentText: 'text-lime-800',
    accentBg: 'bg-lime-50',
    accentBorder: 'border-lime-200',
    avatarBg: 'bg-lime-900 text-white',
  },
  supply_chain: {
    name: 'Logistik & Rantai Pasok',
    shortName: 'Logistik',
    accentText: 'text-teal-800',
    accentBg: 'bg-teal-50',
    accentBorder: 'border-teal-200',
    avatarBg: 'bg-teal-900 text-white',
  },
};

const EDUCATION_SALARY_FACTOR: Record<EducationLevel, number> = {
  SMA_SMK: 0.94,
  D3: 0.98,
  S1: 1.0,
  S2: 1.08,
  S3: 1.15,
};

/**
 * Menghitung gaji sesuai skill, pendidikan, dan ekspektasi trait.
 * Dibulatkan ke kelipatan Rp 250 rb agar perbedaan skill pada baris Staff/Non-Staff terlihat jelas.
 */
export function computeSkillAdjustedSalary(
  referenceSalary: number,
  skill: number,
  education: EducationLevel = 'S1',
  traitSalaryMod = 0
): number {
  const skillFactor = Math.max(0.72, Math.min(1.38, 1 + (skill - 70) * 0.009));
  const eduFactor = EDUCATION_SALARY_FACTOR[education] ?? 1.0;
  const traitFactor = Math.max(0.85, Math.min(1.25, 1 + traitSalaryMod));
  const raw = referenceSalary * skillFactor * eduFactor * traitFactor;
  return Math.max(3_000_000, Math.round(raw / 250_000) * 250_000);
}

