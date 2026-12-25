import { CompanyState, FoundedPlantRecord, OrgSlot } from '../types/game';

export const MAX_PLANT_EXPANSION_LEVEL = 3;

export interface BusinessPlantSpec {
  id: string;
  order: number;
  defaultName: string;
  shortLabel: string;
  sector: string;
  city: string;
  minLevel: number;
  buildCost: number;
  bonusEmployeeCap: number;
  plantHeadSlotId: string;
  slotIds: string[];
  description: string;
  synergySummary: string;
}

function makePlantSlotIds(plantId: string): string[] {
  return [
    `gm_${plantId}`,
    `div_${plantId}`,
    `head_ops_${plantId}`,
    `head_hse_${plantId}`,
    `sec_ops_${plantId}`,
    `sec_hse_${plantId}`,
    `staff_ops_${plantId}`,
    `nonstaff_env_${plantId}`,
  ];
}

export const BUSINESS_PLANTS: BusinessPlantSpec[] = [
  {
    id: 'plant_manu',
    order: 1,
    defaultName: 'Plant Manufaktur & Perakitan',
    shortLabel: 'Plant Manufaktur',
    sector: 'Manufaktur & Komponen Industri',
    city: 'Karawang / Cikarang',
    minLevel: 10,
    buildCost: 1_800_000_000,
    bonusEmployeeCap: 18,
    plantHeadSlotId: 'gm_plant_manu',
    slotIds: makePlantSlotIds('plant_manu'),
    description:
      'Pilar #1: Fasilitas pabrik perakitan modern dengan lini produksi terotomasi, unit pengawasan K3, dan tim pengendalian limbah terpisah dari Kantor Pusat.',
    synergySummary: '+18 kuota SDM dasar · Plant Head terpisah · bisa ekspansi hingga Tahap 3',
  },
  {
    id: 'plant_agro',
    order: 2,
    defaultName: 'Plant Agroindustri & Pangan',
    shortLabel: 'Plant Agroindustri',
    sector: 'Pengolahan Pangan & Rantai Dingin',
    city: 'Malang / Pasuruan',
    minLevel: 12,
    buildCost: 3_200_000_000,
    bonusEmployeeCap: 22,
    plantHeadSlotId: 'gm_plant_agro',
    slotIds: makePlantSlotIds('plant_agro'),
    description:
      'Pilar #2: Kompleks pengolahan hasil pangan dan cold-storage berstandar ekspor dengan tim Quality, Safety pangan, serta unit IPAL Enviro mandiri.',
    synergySummary: '+22 kuota SDM dasar · Plant Head terpisah · bisa ekspansi hingga Tahap 3',
  },
  {
    id: 'plant_fmcg',
    order: 3,
    defaultName: 'Plant Produk Konsumen & Kemasan',
    shortLabel: 'Plant FMCG & Kemasan',
    sector: 'FMCG & Kemasan Berkelanjutan',
    city: 'Sidoarjo / Mojokerto',
    minLevel: 13,
    buildCost: 4_500_000_000,
    bonusEmployeeCap: 24,
    plantHeadSlotId: 'gm_plant_fmcg',
    slotIds: makePlantSlotIds('plant_fmcg'),
    description:
      'Pilar #3: Lini produksi barang konsumsi harian dan kemasan daur ulang berkecepatan tinggi dengan standar higienitas dan keselamatan mesin penuh.',
    synergySummary: '+24 kuota SDM dasar · Plant Head terpisah · bisa ekspansi hingga Tahap 3',
  },
  {
    id: 'plant_energy',
    order: 4,
    defaultName: 'Plant Energi Hijau & Surya',
    shortLabel: 'Plant Energi Hijau',
    sector: 'Energi Terbarukan & Baterai Industri',
    city: 'Gresik / Surabaya',
    minLevel: 14,
    buildCost: 5_800_000_000,
    bonusEmployeeCap: 26,
    plantHeadSlotId: 'gm_plant_energy',
    slotIds: makePlantSlotIds('plant_energy'),
    description:
      'Pilar #4: Pabrik panel surya dan penyimpanan daya industri dengan protokol keselamatan tegangan tinggi serta standar nol-emisi Enviro.',
    synergySummary: '+26 kuota SDM dasar · Plant Head terpisah · bisa ekspansi hingga Tahap 3',
  },
  {
    id: 'plant_chem',
    order: 5,
    defaultName: 'Plant Material & Petrokimia',
    shortLabel: 'Plant Petrokimia',
    sector: 'Polimer, Material Konstruksi & Kimia',
    city: 'Cilegon / Serang',
    minLevel: 15,
    buildCost: 7_600_000_000,
    bonusEmployeeCap: 28,
    plantHeadSlotId: 'gm_plant_chem',
    slotIds: makePlantSlotIds('plant_chem'),
    description:
      'Pilar #5: Unit pengolahan material industri, resin polimer, dan bahan baku konstruksi berkapasitas besar dengan audit ketat K3 proses kimia & emisi.',
    synergySummary: '+28 kuota SDM dasar · Plant Head terpisah · bisa ekspansi hingga Tahap 3',
  },
  {
    id: 'plant_cloud',
    order: 6,
    defaultName: 'Pusat Data & Infrastruktur Cloud',
    shortLabel: 'Plant Data Center',
    sector: 'Data Center Tier-4 & Komputasi',
    city: 'Batam / Nongsa',
    minLevel: 16,
    buildCost: 9_500_000_000,
    bonusEmployeeCap: 32,
    plantHeadSlotId: 'gm_plant_cloud',
    slotIds: makePlantSlotIds('plant_cloud'),
    description:
      'Pilar #6: Fasilitas server Tier-4 berpendingin ramah lingkungan dengan sistem proteksi kebakaran otomatis dan tim operasional 24/7 terpisah.',
    synergySummary: '+32 kuota SDM dasar · Plant Head terpisah · bisa ekspansi hingga Tahap 3',
  },
  {
    id: 'plant_ev',
    order: 7,
    defaultName: 'Plant Kendaraan Listrik & Semikonduktor',
    shortLabel: 'Plant EV & Chip',
    sector: 'Otomotif Listrik & Komponen Presisi',
    city: 'Subang / Cikarang',
    minLevel: 17,
    buildCost: 12_500_000_000,
    bonusEmployeeCap: 36,
    plantHeadSlotId: 'gm_plant_ev',
    slotIds: makePlantSlotIds('plant_ev'),
    description:
      'Pilar #7: Kompleks perakitan kendaraan listrik, modul baterai, dan pengemasan semikonduktor ruang bersih dengan standar K3 kelistrikan tinggi.',
    synergySummary: '+36 kuota SDM dasar · Plant Head terpisah · bisa ekspansi hingga Tahap 3',
  },
  {
    id: 'plant_port',
    order: 8,
    defaultName: 'Terminal Logistik & Pelabuhan',
    shortLabel: 'Plant Terminal Logistik',
    sector: 'Logistik Maritim & Kontainer',
    city: 'Makassar / Tanjung Priok',
    minLevel: 18,
    buildCost: 16_000_000_000,
    bonusEmployeeCap: 40,
    plantHeadSlotId: 'gm_plant_port',
    slotIds: makePlantSlotIds('plant_port'),
    description:
      'Pilar #8: Hub terminal kargo ekspor-impor lengkap dengan inspektor keselamatan alat berat dan pemantau baku mutu pesisir Enviro.',
    synergySummary: '+40 kuota SDM dasar · Plant Head terpisah · bisa ekspansi hingga Tahap 3',
  },
  {
    id: 'plant_pharma',
    order: 9,
    defaultName: 'Plant Farmasi & Bioteknologi',
    shortLabel: 'Plant Farmasi',
    sector: 'Farmasi Steril & Riset Medis',
    city: 'Bandung / Cimahi',
    minLevel: 19,
    buildCost: 22_000_000_000,
    bonusEmployeeCap: 46,
    plantHeadSlotId: 'gm_plant_pharma',
    slotIds: makePlantSlotIds('plant_pharma'),
    description:
      'Pilar #9: Unit manufaktur farmasi bersih bersertifikat GMP internasional dengan pengawasan ketat K3 laboratorium dan pengolahan limbah B3.',
    synergySummary: '+46 kuota SDM dasar · Plant Head terpisah · bisa ekspansi hingga Tahap 3',
  },
  {
    id: 'plant_aero',
    order: 10,
    defaultName: 'Plant Dirgantara, Satelit & Robotika',
    shortLabel: 'Plant Dirgantara',
    sector: 'Avionik, Satelit Komersial & Otomasi',
    city: 'Jakarta / Balikpapan',
    minLevel: 20,
    buildCost: 32_000_000_000,
    bonusEmployeeCap: 55,
    plantHeadSlotId: 'gm_plant_aero',
    slotIds: makePlantSlotIds('plant_aero'),
    description:
      'Pilar #10: Puncak konglomerasi industri teknologi tinggi untuk perakitan robotika otonom, sistem avionik, dan manufaktur komponen satelit.',
    synergySummary: '+55 kuota SDM dasar · Plant Head terpisah · bisa ekspansi hingga Tahap 3',
  },
];

function makeSlotsForPlant(plant: BusinessPlantSpec, scaleIndex: number): OrgSlot[] {
  const gmId = `gm_${plant.id}`;
  const divId = `div_${plant.id}`;
  const opsHeadId = `head_ops_${plant.id}`;
  const hseHeadId = `head_hse_${plant.id}`;
  const secOpsId = `sec_ops_${plant.id}`;
  const secHseId = `sec_hse_${plant.id}`;
  const staffOpsId = `staff_ops_${plant.id}`;
  const nonStaffEnvId = `nonstaff_env_${plant.id}`;
  const mult = 1 + scaleIndex * 0.12;

  return [
    {
      slotId: gmId,
      roleTitle: `Plant Head · ${plant.shortLabel}`,
      department: 'division',
      tier: 2,
      employmentClass: 'general_manager',
      minLevel: plant.minLevel,
      minPlantHeadcount: 0,
      parentSlotId: 'ceo',
      requiresPlantId: plant.id,
      defaultMarketSalary: Math.round(52_000_000 * mult),
      defaultBaseRevenue: Math.round(74_000_000 * mult),
      recruitmentCost: Math.round(24_000_000 * mult),
      description: `Kepala tertinggi di ${plant.defaultName} yang langsung terbuka saat plant berdiri di bawah CEO.`,
    },
    {
      slotId: divId,
      roleTitle: `Division Manager · ${plant.shortLabel}`,
      department: 'division',
      tier: 3,
      employmentClass: 'division_head',
      minLevel: plant.minLevel,
      minPlantHeadcount: 18,
      parentSlotId: gmId,
      requiresPlantId: plant.id,
      defaultMarketSalary: Math.round(36_000_000 * mult),
      defaultBaseRevenue: Math.round(50_000_000 * mult),
      recruitmentCost: Math.round(17_000_000 * mult),
      description: `Division Head di ${plant.shortLabel} (terbuka saat SDM plant >= 18 orang) membawahi para Dept. Head Plant.`,
    },
    {
      slotId: opsHeadId,
      roleTitle: `Kepala Operasional · ${plant.shortLabel}`,
      department: 'operations',
      tier: 4,
      employmentClass: 'dept_head',
      minLevel: plant.minLevel,
      minPlantHeadcount: 12,
      parentSlotId: divId,
      requiresPlantId: plant.id,
      defaultMarketSalary: Math.round(27_000_000 * mult),
      defaultBaseRevenue: Math.round(42_000_000 * mult),
      recruitmentCost: Math.round(12_000_000 * mult),
      description: `Dept. Head Operasional ${plant.shortLabel} (terbuka saat SDM plant >= 12 orang) mengatur target produksi & efisiensi mesin.`,
    },
    {
      slotId: hseHeadId,
      roleTitle: `Kepala Safety & Enviro · ${plant.shortLabel}`,
      department: 'safety',
      tier: 4,
      employmentClass: 'dept_head',
      minLevel: plant.minLevel,
      minPlantHeadcount: 12,
      parentSlotId: divId,
      requiresPlantId: plant.id,
      defaultMarketSalary: Math.round(25_000_000 * mult),
      defaultBaseRevenue: Math.round(36_000_000 * mult),
      recruitmentCost: Math.round(11_000_000 * mult),
      description: `Dept. Head K3 & Enviro ${plant.shortLabel} (terbuka saat SDM plant >= 12 orang) menjaga Zero Accident & IPAL.`,
    },
    {
      slotId: secOpsId,
      roleTitle: `Section Head Produksi · ${plant.shortLabel}`,
      department: 'operations',
      tier: 5,
      employmentClass: 'section_head',
      minLevel: plant.minLevel,
      minPlantHeadcount: 6,
      parentSlotId: opsHeadId,
      requiresPlantId: plant.id,
      defaultMarketSalary: Math.round(16_000_000 * mult),
      defaultBaseRevenue: Math.round(25_000_000 * mult),
      recruitmentCost: Math.round(5_500_000 * mult),
      description: `Section Head Produksi ${plant.shortLabel} (terbuka saat SDM plant >= 6 orang) mengoordinasikan shift dan tim produksi.`,
    },
    {
      slotId: secHseId,
      roleTitle: `Section Head K3 & Enviro · ${plant.shortLabel}`,
      department: 'safety',
      tier: 5,
      employmentClass: 'section_head',
      minLevel: plant.minLevel,
      minPlantHeadcount: 6,
      parentSlotId: hseHeadId,
      requiresPlantId: plant.id,
      defaultMarketSalary: Math.round(15_000_000 * mult),
      defaultBaseRevenue: Math.round(22_000_000 * mult),
      recruitmentCost: Math.round(5_200_000 * mult),
      description: `Section Head K3 & Limbah ${plant.shortLabel} (terbuka saat SDM plant >= 6 orang) mengawasi inspeksi keselamatan dan lingkungan.`,
    },
    {
      slotId: staffOpsId,
      roleTitle: `Engineer & Staff Produksi · ${plant.shortLabel}`,
      department: 'operations',
      tier: 6,
      employmentClass: 'staff',
      minLevel: plant.minLevel,
      minPlantHeadcount: 0,
      parentSlotId: secOpsId,
      requiresPlantId: plant.id,
      defaultMarketSalary: Math.round(12_000_000 * mult),
      defaultBaseRevenue: Math.round(20_000_000 * mult),
      recruitmentCost: Math.round(3_800_000 * mult),
      description: `Tim inti Staff produksi yang langsung terbuka saat ${plant.shortLabel} berdiri di bawah Plant Head.`,
    },
    {
      slotId: nonStaffEnvId,
      roleTitle: `Operator Safety & Enviro · ${plant.shortLabel}`,
      department: 'enviro',
      tier: 6,
      employmentClass: 'non_staff',
      minLevel: plant.minLevel,
      minPlantHeadcount: 0,
      parentSlotId: secHseId,
      requiresPlantId: plant.id,
      defaultMarketSalary: Math.round(8_200_000 * mult),
      defaultBaseRevenue: Math.round(13_000_000 * mult),
      recruitmentCost: Math.round(2_400_000 * mult),
      description: `Tim Non-Staff K3 & IPAL yang langsung terbuka saat ${plant.shortLabel} berdiri di bawah Plant Head.`,
    },
  ];
}

export const PLANT_ORG_SLOTS: OrgSlot[] = BUSINESS_PLANTS.flatMap((plant, idx) =>
  makeSlotsForPlant(plant, idx)
);

const SLOT_TO_PLANT_ID: Record<string, string> = {};
for (const plant of BUSINESS_PLANTS) {
  for (const slotId of plant.slotIds) {
    SLOT_TO_PLANT_ID[slotId] = plant.id;
  }
}

export function getPlantSpecById(plantId: string): BusinessPlantSpec | undefined {
  return BUSINESS_PLANTS.find((p) => p.id === plantId);
}

export function getPlantExpansionLevel(
  record?: Pick<FoundedPlantRecord, 'expansionLevel'> | null
): number {
  const raw = record?.expansionLevel ?? 1;
  return Math.max(1, Math.min(MAX_PLANT_EXPANSION_LEVEL, Math.round(raw)));
}

export function getPlantNextExpansionCost(
  spec: BusinessPlantSpec,
  currentLevel: number
): number {
  if (currentLevel >= MAX_PLANT_EXPANSION_LEVEL) return 0;
  return currentLevel <= 1 ? Math.round(spec.buildCost * 0.65) : Math.round(spec.buildCost * 1.15);
}

export function getPlantBonusCapForRecord(
  spec: BusinessPlantSpec,
  record?: Pick<FoundedPlantRecord, 'expansionLevel'> | null
): number {
  const lvl = getPlantExpansionLevel(record);
  return Math.round(spec.bonusEmployeeCap * (1 + (lvl - 1) * 0.5));
}

export function getPlantOutputMultiplierForSlot(
  slotId: string,
  state: Pick<CompanyState, 'foundedPlants'>
): number {
  const plantId = SLOT_TO_PLANT_ID[slotId];
  if (!plantId) return 1;
  const record = (state.foundedPlants ?? []).find((p) => p.plantId === plantId);
  if (!record) return 1;
  const lvl = getPlantExpansionLevel(record);
  return 1 + (lvl - 1) * 0.15;
}

export function getFoundedPlantIds(state: Pick<CompanyState, 'foundedPlants'>): string[] {
  return (state.foundedPlants ?? []).map((p) => p.plantId);
}

export function getPlantBonusEmployeeCap(state: Pick<CompanyState, 'foundedPlants'>): number {
  const founded = state.foundedPlants ?? [];
  return founded.reduce((sum, item) => {
    const spec = getPlantSpecById(item.plantId);
    if (!spec) return sum;
    return sum + getPlantBonusCapForRecord(spec, item);
  }, 0);
}
