import { CompanyState } from '../types/game';
import { MAX_COMPANY_LEVEL } from './orgTemplates';
import { MonthlyProjection } from '../utils/simulation';

export interface CorporateMilestoneSpec {
  id: string;
  title: string;
  description: string;
  category: 'SDM' | 'Struktur' | 'Kinerja' | 'Ekspansi';
  rewardCash: number;
  rewardCeoCash?: number;
  rewardMomentumPct?: number;
  evaluateProgress: (
    state: CompanyState,
    projection: MonthlyProjection
  ) => {
    current: number;
    target: number;
    unitLabel: string;
    completed: boolean;
  };
}

export const CORPORATE_MILESTONES: CorporateMilestoneSpec[] = [
  {
    id: 'ms_team_5',
    title: 'Tim Inti Terbentuk',
    description: 'Rekrut minimal 5 karyawan aktif untuk membangun fondasi operasional perusahaan.',
    category: 'SDM',
    rewardCash: 25_000_000,
    evaluateProgress: (_state, projection) => {
      const current = projection.headcount;
      return { current, target: 5, unitLabel: 'karyawan', completed: current >= 5 };
    },
  },
  {
    id: 'ms_first_section_head',
    title: 'Lini Pertama Naik Jenjang',
    description:
      'Buka & isi minimal 1 kursi Section Head setelah memiliki cukup Staff/Non-Staff di bawahnya.',
    category: 'Struktur',
    rewardCash: 40_000_000,
    evaluateProgress: (state) => {
      const count = Object.values(state.employees).filter(
        (e) => e.employmentClass === 'section_head'
      ).length;
      return { current: count, target: 1, unitLabel: 'Section Head', completed: count >= 1 };
    },
  },
  {
    id: 'ms_all_core_heads',
    title: 'Empat Pilar Departemen',
    description:
      'Isi keempat kursi Dept. Head inti (Teknologi, Pemasaran, Keuangan, dan SDM/HR) secara penuh.',
    category: 'Struktur',
    rewardCash: 100_000_000,
    rewardMomentumPct: 2,
    evaluateProgress: (state) => {
      const filled = ['head_tech', 'head_marketing', 'head_finance', 'head_hr'].filter((id) =>
        Boolean(state.employees[id])
      ).length;
      return { current: filled, target: 4, unitLabel: 'Dept. Head', completed: filled >= 4 };
    },
  },
  {
    id: 'ms_morale_85',
    title: 'Budaya Kerja Prima',
    description:
      'Pertahankan rata-rata moral tim minimal 85% dengan jumlah tim aktif minimal 6 orang.',
    category: 'Kinerja',
    rewardCash: 35_000_000,
    rewardMomentumPct: 2,
    evaluateProgress: (_state, projection) => {
      const meetsHeadcount = projection.headcount >= 6;
      const current = meetsHeadcount ? Math.round(projection.avgMorale) : 0;
      return {
        current: meetsHeadcount ? projection.avgMorale : projection.headcount,
        target: meetsHeadcount ? 85 : 6,
        unitLabel: meetsHeadcount ? '% moral' : 'karyawan dulu',
        completed: meetsHeadcount && current >= 85,
      };
    },
  },
  {
    id: 'ms_competition_win_1',
    title: 'Juara Kompetisi Industri',
    description: 'Menangkan minimal 1 ajang Kompetisi Industri melalui menu Giat & Lomba.',
    category: 'Kinerja',
    rewardCash: 75_000_000,
    rewardCeoCash: 15_000_000,
    evaluateProgress: (state) => {
      const wins = (state.competitionHistory ?? []).filter((r) => r.won).length;
      return { current: wins, target: 1, unitLabel: 'juara', completed: wins >= 1 };
    },
  },
  {
    id: 'ms_coop_1',
    title: 'Mitra Strategis Pertama',
    description: 'Selesaikan minimal 1 kontrak kerja sama (Coop) untuk mengakselerasi skill tim.',
    category: 'Ekspansi',
    rewardCash: 90_000_000,
    evaluateProgress: (state) => {
      const done = (state.completedCooperationIds ?? []).length;
      return { current: done, target: 1, unitLabel: 'kontrak selesai', completed: done >= 1 };
    },
  },
  {
    id: 'ms_plant_1',
    title: 'Ekspansi Plant Mandiri',
    description: 'Dirikan minimal 1 Plant / Cabang Usaha baru melalui menu Ekspansi.',
    category: 'Ekspansi',
    rewardCash: 250_000_000,
    evaluateProgress: (state) => {
      const count = (state.foundedPlants ?? []).length;
      return { current: count, target: 1, unitLabel: 'Plant', completed: count >= 1 };
    },
  },
  {
    id: 'ms_valuation_3b',
    title: 'Valuasi Tembus Rp 3 Miliar',
    description: 'Kembangkan skala bisnis dan laba bersih hingga valuasi mencapai Rp 3 Miliar.',
    category: 'Kinerja',
    rewardCash: 150_000_000,
    rewardCeoCash: 35_000_000,
    evaluateProgress: (_state, projection) => {
      const target = 3_000_000_000;
      const pctVal = Math.min(3000, Math.round(projection.valuation / 1_000_000));
      return {
        current: pctVal,
        target: 3000,
        unitLabel: 'jt valuasi',
        completed: projection.valuation >= target,
      };
    },
  },
  {
    id: 'ms_team_50',
    title: 'Korporasi 50 Talenta',
    description: 'Kelola minimal 50 personel aktif sekaligus di seluruh divisi dan Plant.',
    category: 'SDM',
    rewardCash: 400_000_000,
    rewardMomentumPct: 2,
    evaluateProgress: (_state, projection) => {
      const current = projection.headcount;
      return { current, target: 50, unitLabel: 'karyawan', completed: current >= 50 };
    },
  },
  {
    id: 'ms_acq_1',
    title: 'Akuisisi Perdana',
    description: 'Akuisisi minimal 1 perusahaan target untuk menambah pendapatan pasif grup.',
    category: 'Ekspansi',
    rewardCash: 200_000_000,
    evaluateProgress: (state) => {
      const count = (state.acquiredCompanies ?? []).filter(
        (c) => !c.targetId.startsWith('spinoff_')
      ).length;
      return { current: count, target: 1, unitLabel: 'perusahaan', completed: count >= 1 };
    },
  },
  {
    id: 'ms_acq_10',
    title: 'Grup Konglomerasi 10 Usaha',
    description: 'Naungi minimal 10 perusahaan terakuisisi dalam portofolio grup Korpora.',
    category: 'Ekspansi',
    rewardCash: 1_500_000_000,
    rewardCeoCash: 250_000_000,
    evaluateProgress: (state) => {
      const count = (state.acquiredCompanies ?? []).filter(
        (c) => !c.targetId.startsWith('spinoff_')
      ).length;
      return { current: count, target: 10, unitLabel: 'perusahaan', completed: count >= 10 };
    },
  },
  {
    id: 'ms_level_20',
    title: 'Puncak Korpora Level 20',
    description: 'Bawa perusahaan menembus level maksimal (Lv. 20) dengan kapasitas skala penuh.',
    category: 'Struktur',
    rewardCash: 5_000_000_000,
    rewardCeoCash: 1_000_000_000,
    rewardMomentumPct: 3,
    evaluateProgress: (state) => {
      return {
        current: state.companyLevel,
        target: MAX_COMPANY_LEVEL,
        unitLabel: 'level',
        completed: state.companyLevel >= MAX_COMPANY_LEVEL,
      };
    },
  },
];

export function countClaimableMilestones(
  state: CompanyState,
  projection: MonthlyProjection
): number {
  const claimed = new Set(state.claimedMilestoneIds ?? []);
  return CORPORATE_MILESTONES.filter(
    (ms) => !claimed.has(ms.id) && ms.evaluateProgress(state, projection).completed
  ).length;
}
