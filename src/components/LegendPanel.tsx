import React, { useEffect, useMemo, useState } from 'react';
import { Award, BookOpen, CheckCircle2, Compass, Lock, Network, Search, Target } from 'lucide-react';
import { ActiveTab, CompanyState, DeviceMode, EmploymentClass } from '../types/game';
import {
  DEPARTMENT_META,
  EMPLOYMENT_CLASS_STYLE,
  formatCompactIDR,
  getCareerLevelBand,
  getEmploymentClassLabel,
} from '../utils/formatters';
import {
  EVALUATION_POINT_BOOST,
  HEAD_SKILL_MATRIX,
  LEADERSHIP_AURA_CAPS,
  LEVEL_POINT_GAPS,
  MonthlyProjection,
  calculateMonthlyProjection,
  getEmployeeUnitCount,
} from '../utils/simulation';
import { STUDY_CASES_200 } from '../data/studyCases';
import { CORPORATE_MILESTONES } from '../data/milestones';

export type LegendSectionTab = 'ranks' | 'milestones' | 'study_cases';

interface LegendPanelProps {
  state: CompanyState;
  projection?: MonthlyProjection;
  deviceMode: DeviceMode;
  initialSectionTab?: LegendSectionTab;
  onNavigateTab: (tab: ActiveTab) => void;
  onClaimMilestone?: (milestoneId: string) => void;
}

type StudyCaseBracket = 'all' | '1-5' | '6-10' | '11-15' | '16-20';

interface RankLegendSpec {
  empClass: EmploymentClass;
  levelRange: string;
  promotionRule: string;
  roleSummary: string;
}

const RANK_LEGEND_SPECS: RankLegendSpec[] = [
  {
    empClass: 'executive',
    levelRange: 'Lv. 20',
    promotionRule: 'Puncak direksi · Dipegang langsung oleh Anda (CEO)',
    roleSummary: 'Menentukan arah strategis, ekspansi perusahaan, dan kebijakan utama.',
  },
  {
    empClass: 'board_director',
    levelRange: 'Lv. 19–20',
    promotionRule: 'Dewan Direksi · Acuan standar Lv. 18–19 (bisa diisi lebih awal, gaji menyusul)',
    roleSummary: 'Board of Directors mengawal tata kelola korporasi, investasi, valuasi, dan audit risiko.',
  },
  {
    empClass: 'general_manager',
    levelRange: 'Lv. 17–18',
    promotionRule: 'Acuan standar Lv. 17–18 untuk jalur promosi ke Board of Directors',
    roleSummary: 'Plant Head / General Manager memimpin operasional seluruh divisi di bawah CEO.',
  },
  {
    empClass: 'division_head',
    levelRange: 'Lv. 15–16',
    promotionRule: 'Acuan standar Lv. 15–16 untuk promosi menuju Plant Head / GM',
    roleSummary: 'Membawahi beberapa departemen strategis dan memperkuat sinergi lintas unit.',
  },
  {
    empClass: 'dept_head',
    levelRange: 'Lv. 13–14',
    promotionRule: 'Acuan standar Lv. 13–14 untuk promosi menuju Division Head',
    roleSummary: 'Memimpin departemen (Teknologi, Pemasaran, Keuangan, SDM) dan membina Section Head.',
  },
  {
    empClass: 'section_head',
    levelRange: 'Lv. 11–12',
    promotionRule: 'Acuan standar Lv. 11–12 untuk promosi menuju Dept. Head',
    roleSummary: 'Koordinator tim lapangan yang mengawasi langsung Staff dan Non-Staff.',
  },
  {
    empClass: 'staff',
    levelRange: 'Lv. 6–10',
    promotionRule: 'Acuan standar Lv. 6–10 untuk promosi menuju Section Head',
    roleSummary: 'Tenaga pelaksana terampil dan spesialis operasional di tiap bagian.',
  },
  {
    empClass: 'non_staff',
    levelRange: 'Lv. 1–5',
    promotionRule: 'Acuan standar Lv. 1–5 · Dapat langsung mengisi kursi di atasnya jika kosong',
    roleSummary: 'Personel operasional pemula dan pendukung harian unit kerja.',
  },
];

function getEmploymentClassForLevel(level: number): EmploymentClass {
  if (level >= 19) return 'board_director';
  if (level >= 17) return 'general_manager';
  if (level >= 15) return 'division_head';
  if (level >= 13) return 'dept_head';
  if (level >= 11) return 'section_head';
  if (level >= 6) return 'staff';
  return 'non_staff';
}

export const LegendPanel: React.FC<LegendPanelProps> = ({
  state,
  projection: propProjection,
  deviceMode,
  initialSectionTab,
  onNavigateTab,
  onClaimMilestone,
}) => {
  const [sectionTab, setSectionTab] = useState<LegendSectionTab>(initialSectionTab ?? 'ranks');
  const [bracketFilter, setBracketFilter] = useState<StudyCaseBracket>('all');
  const [selectedLevelFilter, setSelectedLevelFilter] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (initialSectionTab) {
      setSectionTab(initialSectionTab);
    }
  }, [initialSectionTab]);

  const effectiveProjection = useMemo(
    () => propProjection ?? calculateMonthlyProjection(state),
    [propProjection, state]
  );

  const milestoneRows = useMemo(() => {
    const claimedSet = new Set(state.claimedMilestoneIds ?? []);
    return CORPORATE_MILESTONES.map((ms) => {
      const progress = ms.evaluateProgress(state, effectiveProjection);
      const claimed = claimedSet.has(ms.id);
      const pct = Math.min(100, Math.round((progress.current / Math.max(1, progress.target)) * 100));
      return {
        ms,
        progress,
        claimed,
        canClaim: progress.completed && !claimed,
        pct,
      };
    });
  }, [state, effectiveProjection]);

  const claimedMilestoneCount = milestoneRows.filter((r) => r.claimed).length;
  const claimableMilestoneCount = milestoneRows.filter((r) => r.canClaim).length;

  const headcountByClass = useMemo(() => {
    const counts: Record<EmploymentClass, number> = {
      executive: 1,
      board_director: 0,
      general_manager: 0,
      division_head: 0,
      dept_head: 0,
      section_head: 0,
      staff: 0,
      non_staff: 0,
    };

    for (const emp of Object.values(state.employees)) {
      counts[emp.employmentClass] += getEmployeeUnitCount(emp);
    }
    return counts;
  }, [state.employees]);

  const pointProgressionRows = useMemo(() => {
    return Object.entries(LEVEL_POINT_GAPS)
      .map(([lvlStr, points]) => {
        const fromLevel = Number(lvlStr);
        const toLevel = fromLevel + 1;
        const empClass = getEmploymentClassForLevel(fromLevel);
        const band = getCareerLevelBand(empClass);
        const isJobPromotionStep = fromLevel === band.max && Boolean(band.nextClassLabel);
        return {
          fromLevel,
          toLevel,
          points,
          empClass,
          classLabel: getEmploymentClassLabel(empClass),
          isJobPromotionStep,
          nextClassLabel: band.nextClassLabel,
        };
      })
      .filter((row) => row.fromLevel <= 19);
  }, []);

  const solvedMap = state.solvedStudyCases ?? {};

  // Only reveal study cases that have been completed AND answered correctly
  const unlockedStudyCases = useMemo(() => {
    return STUDY_CASES_200.filter((sc) => Boolean(solvedMap[sc.id]));
  }, [solvedMap]);

  const unlockedLevels = useMemo(() => {
    const set = new Set<number>();
    for (const sc of unlockedStudyCases) {
      if (sc.targetLevel) set.add(sc.targetLevel);
    }
    return Array.from(set).sort((a, b) => a - b);
  }, [unlockedStudyCases]);

  const filteredSolvedCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return unlockedStudyCases.filter((sc) => {
      const lvl = sc.targetLevel ?? 1;
      if (selectedLevelFilter > 0 && lvl !== selectedLevelFilter) return false;
      if (bracketFilter === '1-5' && (lvl < 1 || lvl > 5)) return false;
      if (bracketFilter === '6-10' && (lvl < 6 || lvl > 10)) return false;
      if (bracketFilter === '11-15' && (lvl < 11 || lvl > 15)) return false;
      if (bracketFilter === '16-20' && (lvl < 16 || lvl > 20)) return false;

      if (!q) return true;
      const record = solvedMap[sc.id];
      const haystack = [
        `#${sc.caseNumber ?? ''}`,
        `level ${lvl}`,
        sc.title,
        sc.description,
        sc.categoryLabel ?? '',
        DEPARTMENT_META[sc.department].shortName,
        record?.choiceLabel ?? '',
        ...sc.choices.map((c) => `${c.label} ${c.summary}`),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [unlockedStudyCases, solvedMap, bracketFilter, selectedLevelFilter, searchQuery]);

  const solvedCount = unlockedStudyCases.length;
  const totalHiddenCases = STUDY_CASES_200.length;
  const unlockProgressPct = Math.round((solvedCount / totalHiddenCases) * 100);

  return (
    <div
      className={`flex-1 overflow-y-auto bg-[#F3F5F4] p-4 sm:p-6 ${
        deviceMode === 'hp' ? 'pb-20' : ''
      }`}
    >
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
              {sectionTab === 'ranks' ? (
                <BookOpen className="w-5 h-5" />
              ) : sectionTab === 'milestones' ? (
                <Target className="w-5 h-5 text-emerald-700" />
              ) : (
                <Compass className="w-5 h-5 text-amber-700" />
              )}
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                {sectionTab === 'ranks'
                  ? 'Legenda Warna Jabatan & Syarat Level'
                  : sectionTab === 'milestones'
                  ? 'Target & Misi Korporasi'
                  : 'Arsip Study Case Terpecahkan'}
              </h2>
              <p className="text-sm text-slate-600 mt-0.5 max-w-2xl">
                {sectionTab === 'ranks'
                  ? 'Referensi kode warna kartu jabatan (termasuk Board of Directors & Non-Operasional), acuan standar level tiap jenjang, dan kebutuhan poin level.'
                  : sectionTab === 'milestones'
                  ? 'Selesaikan pencapaian strategis perusahaan dari skala tim pemula hingga puncak korporasi Lv.20 dan klaim bonus kas serta laju bisnis.'
                  : 'Study case berjalan tersembunyi di latar belakang pada setiap awal bulan dan kenaikan level. Hanya kasus yang selesai dan dijawab dengan keputusan tepat yang terbuka di sini.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateTab('orgchart')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-sky-200 bg-sky-50/70 hover:bg-sky-100 text-xs font-semibold text-sky-900 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Network className="w-3.5 h-3.5 text-sky-700" />
              Struktur Organisasi
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('talent')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Award className="w-3.5 h-3.5" />
              Rank &amp; Promosi
            </button>
          </div>
        </div>

        {/* Sub-tab Segmented Switcher */}
        <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setSectionTab('ranks')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              sectionTab === 'ranks'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Warna Jabatan &amp; Syarat
          </button>
          <button
            type="button"
            onClick={() => setSectionTab('milestones')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              sectionTab === 'milestones'
                ? 'bg-emerald-700 text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Target className="w-3.5 h-3.5" />
            Target &amp; Misi (
            {claimableMilestoneCount > 0
              ? `${claimableMilestoneCount} siap klaim`
              : `${claimedMilestoneCount}/${CORPORATE_MILESTONES.length}`}
            )
          </button>
          <button
            type="button"
            onClick={() => setSectionTab('study_cases')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              sectionTab === 'study_cases'
                ? 'bg-amber-700 text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            Study Case Terbuka ({solvedCount})
          </button>
        </div>

        {sectionTab === 'ranks' ? (
          <>
            {/* Section 1: Warna Jabatan & Syarat Level Minimal */}
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 bg-gradient-to-r from-white to-emerald-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <h3 className="font-display font-bold text-sm sm:text-base text-slate-900">
                  Warna Jabatan &amp; Rentang Level Karier
                </h3>
                <span className="text-xs text-slate-500 tabular-nums">
                  8 jenjang jabatan · Posisi saat ini di perusahaan Anda
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {RANK_LEGEND_SPECS.map((item) => {
                  const style = EMPLOYMENT_CLASS_STYLE[item.empClass];
                  const count = headcountByClass[item.empClass];
                  const isCeo = item.empClass === 'executive';

                  return (
                    <div
                      key={item.empClass}
                      className="px-4 sm:px-5 py-3.5 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 items-center hover:bg-slate-50/70 transition-colors"
                    >
                      <div className="md:col-span-4 flex items-center gap-3 min-w-0">
                        <div
                          className={`w-36 shrink-0 rounded-lg border overflow-hidden ${style.cardBorder}`}
                        >
                          <div
                            className={`px-2.5 py-1.5 flex items-center justify-between gap-1.5 ${style.headerBg} ${style.headerText}`}
                          >
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold truncate">
                              <span className={`w-2 h-2 rounded-xs shrink-0 ${style.swatchClass}`} />
                              <span className="truncate">{style.shortLabel}</span>
                            </span>
                            <span
                              className={`font-mono text-[10px] font-bold tabular-nums shrink-0 ${style.levelColor}`}
                            >
                              {item.levelRange.replace('Lv. ', 'Lv.')}
                            </span>
                          </div>
                        </div>

                        <div className="min-w-0">
                          <p className="font-display font-bold text-sm text-slate-900 truncate">
                            {style.label}
                          </p>
                          <p className="font-mono text-xs text-slate-500 tabular-nums">
                            {item.levelRange}
                          </p>
                        </div>
                      </div>

                      <div className="md:col-span-6 min-w-0 space-y-0.5">
                        <p className="text-xs font-semibold text-slate-800">{item.promotionRule}</p>
                        <p className="text-xs text-slate-500">{item.roleSummary}</p>
                      </div>

                      <div className="md:col-span-2 md:text-right shrink-0">
                        <span className="text-[11px] text-slate-500 block">Tim Anda</span>
                        <span className="font-mono text-sm font-bold tabular-nums text-slate-900">
                          {isCeo ? '1 (Anda)' : `${count} orang`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Section 2: Level Point Gaps & How Points Work */}
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="font-display font-bold text-sm sm:text-base text-slate-900">
                    Kebutuhan Poin Tiap Kenaikan Level (Lv. 1 → Lv. 20)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Semakin tinggi level karyawan, semakin besar jarak poin yang dibutuhkan untuk naik ke level berikutnya.
                  </p>
                </div>
                <div className="text-xs text-slate-600 tabular-nums shrink-0">
                  Promosi bulanan:{' '}
                  <strong className="font-mono text-emerald-700">Tanpa Batas</strong> · Evaluasi{' '}
                  <strong className="font-mono text-emerald-700">+{EVALUATION_POINT_BOOST} poin</strong>
                </div>
              </div>

              <div className="p-4 sm:p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {pointProgressionRows.map((row) => {
                    const style = EMPLOYMENT_CLASS_STYLE[row.empClass];
                    const isPromotionBoundary = row.isJobPromotionStep;

                    return (
                      <div
                        key={row.fromLevel}
                        className={`rounded-lg border px-3.5 py-2.5 flex items-center justify-between gap-3 ${
                          isPromotionBoundary
                            ? 'border-emerald-200 bg-emerald-50/40'
                            : 'border-slate-200 bg-slate-50/50'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 tabular-nums">
                            <span className={`w-2 h-2 rounded-xs shrink-0 ${style.swatchClass}`} />
                            <span>
                              {isPromotionBoundary
                                ? `Lv. ${row.fromLevel} → Jabatan ${row.nextClassLabel} (Lv. ${row.toLevel})`
                                : `Lv. ${row.fromLevel} → Lv. ${row.toLevel}`}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 pl-3.5 truncate">
                            {isPromotionBoundary
                              ? `Batas akhir ${row.classLabel} · syarat naik jabatan`
                              : row.classLabel}
                          </p>
                        </div>
                        <span className="font-mono text-xs font-bold tabular-nums text-slate-900 shrink-0">
                          {isPromotionBoundary
                            ? 'Syarat Jabatan'
                            : `${row.points.toLocaleString('id-ID')} poin`}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-600">
                  <div>
                    <span className="font-semibold text-slate-900 block">1. Otomatis Tutup Buku</span>
                    <span>
                      Setiap bulan ditutup, poin seluruh karyawan bertambah otomatis berdasarkan kualitas kerja, ambisi, disiplin, dan moral.
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-900 block">2. Kegiatan &amp; Training</span>
                    <span>
                      Ikutkan karyawan tertentu pada Kegiatan Bulanan atau program Pendidikan &amp; Training untuk akselerasi poin level dan skill.
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-900 block">3. Pelantikan &amp; Naik Jabatan</span>
                    <span>
                      Posisi kosong di atas bisa langsung diisi oleh bawahan walau levelnya masih rendah; status level &amp; gaji mengikuti bertahap hingga menyentuh acuan standar posisi.
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 3: Matriks Aura Skill Pimpinan (Head -> Bawahan) */}
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 bg-gradient-to-r from-white to-indigo-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="font-display font-bold text-sm sm:text-base text-slate-900">
                    Matriks Aura Skill Pimpinan (Head → Bawahan)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Berlaku otomatis untuk Section Head, Dept. Head, Division Head, General Manager, dan CEO terhadap seluruh posisi di bawah struktur kendalinya.
                  </p>
                </div>
                <span className="font-mono text-[11px] font-semibold text-indigo-800 tabular-nums shrink-0">
                  Batas akumulasi: Moral +{LEADERSHIP_AURA_CAPS.moraleBonusPct}% · Output +{LEADERSHIP_AURA_CAPS.outputBonusPct}%
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-2.5 px-4 font-semibold">Kompetensi Pimpinan</th>
                      <th className="py-2.5 px-3 font-semibold">Cakap (Dasar 105 · Dept 65)</th>
                      <th className="py-2.5 px-3 font-semibold">Unggul (Dasar 165 · Dept 75)</th>
                      <th className="py-2.5 px-4 font-semibold">Elit (Dasar 230 · Dept 85)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {HEAD_SKILL_MATRIX.map((row) => (
                      <tr key={row.key} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 align-top">
                          <span className="font-semibold text-slate-900 block">{row.label}</span>
                          <span className="text-[11px] text-slate-500">{row.targetSubordinateStat}</span>
                        </td>
                        {row.tiers.map((tier) => (
                          <td key={tier.tierName} className="py-3 px-3 align-top font-mono text-[11px] text-emerald-800 tabular-nums">
                            <span className="block font-semibold text-slate-700 mb-0.5">
                              Min. {tier.minScore}
                            </span>
                            {tier.effectText}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        ) : sectionTab === 'milestones' ? (
          <section className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs tabular-nums">
              <span className="text-slate-600">
                Pencapaian Diklaim:{' '}
                <strong className="font-mono text-slate-900">
                  {claimedMilestoneCount} / {CORPORATE_MILESTONES.length}
                </strong>
              </span>
              <span className="text-emerald-700 font-semibold">
                {claimableMilestoneCount > 0
                  ? `${claimableMilestoneCount} target siap diklaim sekarang`
                  : 'Terus kembangkan perusahaan untuk membuka target berikutnya'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {milestoneRows.map(({ ms, progress, claimed, canClaim, pct }) => (
                <div
                  key={ms.id}
                  className={`bg-white border rounded-xl p-4 flex flex-col justify-between gap-3 ${
                    canClaim
                      ? 'border-emerald-400'
                      : claimed
                      ? 'border-slate-200 bg-slate-50/40'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[11px] font-medium text-slate-500 block">
                          {ms.category}
                        </span>
                        <h3 className="font-display font-bold text-sm text-slate-900">{ms.title}</h3>
                      </div>
                      <span
                        className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                          claimed
                            ? 'text-emerald-700'
                            : canClaim
                            ? 'text-emerald-700'
                            : 'text-slate-500'
                        }`}
                      >
                        {claimed ? 'Diklaim' : canClaim ? 'Selesai!' : `${pct}%`}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">{ms.description}</p>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                        <span>
                          Progres: {progress.current.toLocaleString('id-ID')} /{' '}
                          {progress.target.toLocaleString('id-ID')} {progress.unitLabel}
                        </span>
                        <span className="font-mono">{pct}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            progress.completed ? 'bg-emerald-600' : 'bg-slate-700'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="text-[11px] text-emerald-800 font-mono font-semibold tabular-nums">
                      +{formatCompactIDR(ms.rewardCash)} Kas
                      {ms.rewardCeoCash ? ` · +${formatCompactIDR(ms.rewardCeoCash)} CEO` : ''}
                      {ms.rewardMomentumPct ? ` · +${ms.rewardMomentumPct}% Laju` : ''}
                    </div>
                    {claimed ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Selesai
                      </span>
                    ) : canClaim && onClaimMilestone ? (
                      <button
                        type="button"
                        onClick={() => onClaimMilestone(ms.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Award className="w-3.5 h-3.5" />
                        Klaim Hadiah
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400 font-medium shrink-0">
                        Belum Tercapai
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : (
          /* Section: Hidden-until-solved Study Case Archive */
          <section className="space-y-4">
            {/* Progress Summary Strip (never spoils locked study cases) */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 tabular-nums">
                <span>
                  Terbuka &amp; Terjawab Benar:{' '}
                  <strong className="font-mono text-slate-900">
                    {solvedCount} / {totalHiddenCases}
                  </strong>{' '}
                  kasus ({unlockProgressPct}%)
                </span>
                <span>
                  Level perusahaan: <strong className="text-emerald-700">Level {state.companyLevel}</strong> · Laju Bisnis{' '}
                  <strong className="text-slate-900">
                    {Math.round((state.businessMomentumMod ?? 1) * 100)}%
                  </strong>
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${Math.max(solvedCount > 0 ? 2 : 0, unlockProgressPct)}%` }}
                />
              </div>
            </div>

            {solvedCount === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
                <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 text-slate-500 flex items-center justify-center mx-auto">
                  <Lock className="w-5 h-5" />
                </div>
                <div className="space-y-1 max-w-md mx-auto">
                  <h3 className="font-display font-bold text-base text-slate-900">
                    Study Case Disembunyikan di Latar Belakang
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Belum ada study case yang terbuka. Jawab quest awal bulan atau study case saat naik level perusahaan dengan keputusan yang benar agar kasus tersebut muncul dan tersimpan di sini.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab('orgchart')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Network className="w-3.5 h-3.5" />
                  Kembali ke Struktur Organisasi
                </button>
              </div>
            ) : (
              <>
                {/* Filter Controls over unlocked solved cases only */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
                      {(
                        [
                          { id: 'all', label: `Semua Terbuka (${solvedCount})` },
                          { id: '1-5', label: 'Lv. 1–5' },
                          { id: '6-10', label: 'Lv. 6–10' },
                          { id: '11-15', label: 'Lv. 11–15' },
                          { id: '16-20', label: 'Lv. 16–20' },
                        ] as const
                      ).map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => {
                            setBracketFilter(b.id);
                            setSelectedLevelFilter(0);
                          }}
                          className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                            bracketFilter === b.id && selectedLevelFilter === 0
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {b.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      {unlockedLevels.length > 1 && (
                        <select
                          value={selectedLevelFilter}
                          onChange={(e) => {
                            setSelectedLevelFilter(Number(e.target.value));
                            setBracketFilter('all');
                          }}
                          aria-label="Filter Level Study Case Terbuka"
                          className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-600"
                        >
                          <option value={0}>Semua Level Terbuka</option>
                          {unlockedLevels.map((lvl) => (
                            <option key={lvl} value={lvl}>
                              Level {lvl}
                            </option>
                          ))}
                        </select>
                      )}

                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Cari study case terbuka..."
                          className="w-full sm:w-64 pl-8 pr-3 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {filteredSolvedCases.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2">
                    <p className="text-sm font-semibold text-slate-900">
                      Tidak ada study case terbuka yang cocok dengan filter pencarian.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setBracketFilter('all');
                        setSelectedLevelFilter(0);
                      }}
                      className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                    >
                      Reset Filter
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredSolvedCases.map((sc) => {
                      const deptMeta = DEPARTMENT_META[sc.department];
                      const record = solvedMap[sc.id];

                      return (
                        <article
                          key={sc.id}
                          className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 tabular-nums">
                              <span className="font-mono font-bold text-slate-900">
                                #{String(sc.caseNumber ?? 0).padStart(3, '0')}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-slate-700">
                                Level {sc.targetLevel}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>Divisi {deptMeta.shortName}</span>
                              {sc.categoryLabel && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{sc.categoryLabel}</span>
                                </>
                              )}
                            </div>

                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 tabular-nums">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Terjawab Benar{record ? ` · Bulan ke-${record.solvedMonth}` : ''}
                            </span>
                          </div>

                          <div>
                            <h3 className="font-display font-bold text-sm sm:text-base text-slate-900">
                              {sc.title}
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                              {sc.description}
                            </p>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
                            {sc.choices.map((ch, idx) => {
                              const letter = idx === 0 ? 'A' : idx === 1 ? 'B' : 'C';
                              const isChosen = record?.choiceId === ch.id;
                              return (
                                <div
                                  key={ch.id}
                                  className={`rounded-lg border px-3 py-2.5 text-xs space-y-1 ${
                                    isChosen
                                      ? 'border-emerald-500 bg-emerald-50/70'
                                      : 'border-slate-200 bg-slate-50/60'
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <p className="font-semibold text-slate-900 leading-snug">
                                      {letter}. {ch.label}
                                    </p>
                                    {isChosen && (
                                      <span className="text-[10px] font-bold text-emerald-700 shrink-0">
                                        Pilihan Anda
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-slate-600 leading-relaxed">
                                    {ch.summary}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </section>
        )}
      </div>
    </div>
  );
};
