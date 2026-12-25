import React, { useEffect, useState } from 'react';
import {
  X,
  AlertTriangle,
  Check,
  GraduationCap,
  ChevronRight,
  TrendingDown,
} from 'lucide-react';
import {
  ActiveTrainingAssignment,
  CompanyState,
  DeptSkillKey,
  DeviceMode,
  Employee,
  EmployeeDeptSkills,
  EmployeeSkills,
  PersonalPerk,
  StrategicFocus,
} from '../types/game';
import { AvatarBadge } from './AvatarBadge';
import {
  DEPARTMENT_META,
  DEPT_SKILL_BY_KEY,
  DEPT_SKILL_META,
  MAX_CORE_SKILL,
  SKILL_META,
  computeEffectiveDeptSkills,
  computeEffectiveSkills,
  computeOverallEffectiveSkill,
  computeSpecialDeptSkillBonuses,
  computeSpecialSkillBonuses,
  createEmptyDeptSkills,
  formatCompactIDR,
  formatEmployeeNumber,
  formatIDR,
  formatMajorDisplay,
  formatTenureDuration,
  getCareerLevelBand,
  getEmploymentClassLabel,
  getMoraleDescriptor,
  getQualityDescriptor,
} from '../utils/formatters';
import {
  evaluateLeaderSkillMatrix,
  getCeoEffectiveDeptSkills,
  getCeoEffectiveSkills,
  getCorporateUpgradeEffects,
  getDemotionAssessment,
  getEffectiveRecruitmentFee,
  getEmployeeCareerLevel,
  getEmployeeEffectiveAmbition,
  getEmployeeEffectiveWorkQuality,
  getEmployeeEffectiveness,
  getEmployeeHappiness,
  getEmployeeLeadershipAura,
  getEmployeeLevelPoints,
  getEmployeeUnitCount,
  getMonthlyLevelPointsGain,
  getRequiredLevelPoints,
  getSubordinateEmployeesForHead,
  getTotalHeadcount,
  isHeadLeadershipRole,
} from '../utils/simulation';
import {
  getCompanyLevelSpec,
  getEffectiveMaxEmployees,
  getSlotDeptRequirement,
  isExpandableUnitClass,
} from '../data/orgTemplates';
import {
  AVATAR_CATALOG,
  FEMALE_AVATARS,
  MALE_AVATARS,
  getAvatarStyleById,
} from '../data/avatarCatalog';
import { resolveUnitMemberView } from '../utils/unitMembers';

interface EmployeeInspectorProps {
  selectedSlotId: string | null;
  selectedMemberIdx?: number;
  state: CompanyState;
  deviceMode: DeviceMode;
  onClose: () => void;
  onUpdateSalary: (slotId: string, newSalary: number, memberIdx?: number) => void;
  onUpdateBonus: (slotId: string, bonusPercent: number, memberIdx?: number) => void;
  onGiveSpotBonus: (slotId: string, amount: number, memberIdx?: number) => void;
  onOpenTrainingProgram: (slotId: string) => void;
  onExpandUnit: (slotId: string, addCount: number) => void;
  onReduceUnit: (slotId: string, removeCount: number) => void;
  onTerminate: (slotId: string, memberIdx?: number) => void;
  onUpdateCeoSalary: (newSalary: number) => void;
  onUpdateCeoName: (newName: string) => void;
  onUpdateCeoAvatar: (avatarId: string) => void;
  onUpdateFocus: (focus: StrategicFocus) => void;
  onConfirmCeo: () => void;
  onOpenDemotion?: (slotId: string) => void;
}

type InspectorTab = 'overview' | 'skills' | 'manage';

const FOCUS_OPTIONS: { id: StrategicFocus; label: string; desc: string }[] = [
  {
    id: 'growth',
    label: 'Ekspansi & Pertumbuhan',
    desc: 'Output Teknologi & Pemasaran +10%.',
  },
  {
    id: 'efficiency',
    label: 'Efisiensi Anggaran',
    desc: 'Overhead hemat 12%, Keuangan +12%.',
  },
  {
    id: 'culture',
    label: 'Budaya & Retensi Tim',
    desc: 'Moral seluruh tim pulih +3/bulan.',
  },
];

export const EmployeeInspector: React.FC<EmployeeInspectorProps> = ({
  selectedSlotId,
  selectedMemberIdx = 0,
  state,
  deviceMode,
  onClose,
  onUpdateSalary,
  onUpdateBonus,
  onGiveSpotBonus,
  onOpenTrainingProgram,
  onExpandUnit,
  onReduceUnit,
  onTerminate,
  onUpdateCeoSalary,
  onUpdateCeoName,
  onUpdateCeoAvatar,
  onUpdateFocus,
  onConfirmCeo,
  onOpenDemotion,
}) => {
  const [activeTab, setActiveTab] = useState<InspectorTab>('overview');
  const [confirmFire, setConfirmFire] = useState(false);
  const [ceoAvatarFilter, setCeoAvatarFilter] = useState<'all' | 'male' | 'female'>('all');
  const [ceoNameInput, setCeoNameInput] = useState(state.ceoName);

  useEffect(() => {
    setConfirmFire(false);
    setCeoNameInput(state.ceoName);
    if (selectedSlotId === 'ceo') {
      setActiveTab('overview');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSlotId]);

  if (!selectedSlotId) return null;

  const isMobile = deviceMode === 'hp';

  const formatPerkEffects = (perk: PersonalPerk): string => {
    const parts: string[] = [];
    for (const meta of SKILL_META) {
      const val = perk.skillBonuses[meta.key];
      if (val) parts.push(`+${val} ${meta.shortLabel}`);
    }
    if (perk.deptSkillBonuses) {
      for (const dMeta of DEPT_SKILL_META) {
        const val = perk.deptSkillBonuses[dMeta.key];
        if (val) parts.push(`+${val} ${dMeta.shortLabel}`);
      }
    }
    if (perk.qualityBonus) parts.push(`+${perk.qualityBonus}% Kualitas`);
    if (perk.ambitionBonus) parts.push(`+${perk.ambitionBonus}% Ambisi`);
    if (perk.productivityBonusPct) parts.push(`+${perk.productivityBonusPct}% Output`);
    return parts.join(' · ');
  };

  const renderTrainingStatusRow = (
    slotId: string,
    activeTraining?: ActiveTrainingAssignment | null
  ) => {
    if (activeTraining) {
      const pct = Math.round(
        ((activeTraining.totalMonths - activeTraining.remainingMonths) /
          Math.max(1, activeTraining.totalMonths)) *
          100
      );
      return (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-slate-800 leading-snug">
              {activeTraining.programTitle.replace(/^(?:Training\s+(?:Intensif\s+)?|Pelatihan\s+)/i, '')}
            </span>
            <span className="font-mono text-[11px] font-semibold text-emerald-700 tabular-nums shrink-0">
              {activeTraining.remainingMonths}/{activeTraining.totalMonths} bln
            </span>
          </div>
          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 rounded-full transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={() => onOpenTrainingProgram(slotId)}
        className="w-full flex items-center justify-between gap-2 py-2.5 px-3 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-800 transition-colors cursor-pointer"
      >
        <span className="inline-flex items-center gap-2 truncate">
          <GraduationCap className="w-4 h-4 text-slate-600 shrink-0" />
          <span className="truncate">Tugaskan Pendidikan / Training</span>
        </span>
        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
      </button>
    );
  };

  const renderSkillsTab = (
    slotId: string,
    baseSkills: EmployeeSkills,
    baseDeptSkills: EmployeeDeptSkills,
    activeDeptSkillKey: DeptSkillKey,
    perks: PersonalPerk[] = [],
    activeTraining?: ActiveTrainingAssignment | null,
    isHeadLeader = false
  ) => {
    const bonusSkills = computeSpecialSkillBonuses(perks);
    const effectiveSkills = computeEffectiveSkills(baseSkills, perks);
    const effectiveAvg = computeOverallEffectiveSkill(baseSkills, perks);
    const bonusDeptSkills = computeSpecialDeptSkillBonuses(perks);
    const effectiveDeptSkills = computeEffectiveDeptSkills(baseDeptSkills, perks);
    const activeDeptMeta = DEPT_SKILL_BY_KEY[activeDeptSkillKey];
    const leaderAuraSummary = isHeadLeader
      ? evaluateLeaderSkillMatrix(
          effectiveSkills,
          effectiveDeptSkills[activeDeptSkillKey] ?? 50,
          activeDeptMeta?.shortLabel
        )
      : null;
    const subordinates = isHeadLeader
      ? getSubordinateEmployeesForHead(slotId, state.employees)
      : [];
    const subordinateHeadcount = subordinates.reduce(
      (sum, item) => sum + getEmployeeUnitCount(item),
      0
    );
    const subordinateAura =
      slotId !== 'ceo' ? getEmployeeLeadershipAura(slotId, state) : null;
    const activeAuraEffects: string[] = [];
    if (subordinateAura) {
      if (subordinateAura.moraleBonusPct > 0)
        activeAuraEffects.push(`Semangat +${subordinateAura.moraleBonusPct}%/bln`);
      if (subordinateAura.happinessBonusPct > 0)
        activeAuraEffects.push(`Happy +${subordinateAura.happinessBonusPct}%/bln`);
      if (subordinateAura.ambitionBonusPct > 0)
        activeAuraEffects.push(`Ambisi +${subordinateAura.ambitionBonusPct}%/bln`);
      if (subordinateAura.qualityBonusPct > 0)
        activeAuraEffects.push(`Kualitas +${subordinateAura.qualityBonusPct}%`);
      if (subordinateAura.outputBonusPct > 0)
        activeAuraEffects.push(`Output +${subordinateAura.outputBonusPct}%`);
      if (subordinateAura.levelPointsBonus > 0)
        activeAuraEffects.push(`Poin Level +${subordinateAura.levelPointsBonus}/bln`);
      if (subordinateAura.moraleDecayShield > 0)
        activeAuraEffects.push(`Tahan Lelah ${subordinateAura.moraleDecayShield}%`);
      if (subordinateAura.deptEfficiencyPct > 0)
        activeAuraEffects.push(`Komp. Dept +${subordinateAura.deptEfficiencyPct}%`);
      if (subordinateAura.deptKpiBonus > 0)
        activeAuraEffects.push(`KPI +${subordinateAura.deptKpiBonus}`);
    }

    return (
      <div className="space-y-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-900">5 Kompetensi Dasar</span>
            <span className="font-mono text-xs font-semibold tabular-nums text-slate-600">
              Rata-rata {effectiveAvg}/{MAX_CORE_SKILL}
            </span>
          </div>

          <div className="space-y-2.5">
            {SKILL_META.map((meta) => {
              const baseVal = baseSkills[meta.key];
              const bonusVal = bonusSkills[meta.key];
              const effectiveVal = effectiveSkills[meta.key];
              const barPct = Math.min(100, (baseVal / MAX_CORE_SKILL) * 100);
              const bonusBarPct = Math.min(100 - barPct, (bonusVal / MAX_CORE_SKILL) * 100);

              return (
                <div key={meta.key} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-700 truncate">{meta.shortLabel}</span>
                    <span className="font-mono tabular-nums shrink-0">
                      {bonusVal > 0 ? (
                        <>
                          <span className="text-slate-400">{baseVal}</span>
                          <span className="text-indigo-700 font-medium"> +{bonusVal}</span>
                          <span className="text-slate-900 font-semibold">
                            {' '}
                            = {effectiveVal}/{MAX_CORE_SKILL}
                          </span>
                        </>
                      ) : (
                        <span className="text-slate-900 font-semibold">
                          {baseVal}
                          <span className="text-slate-400 font-normal">/{MAX_CORE_SKILL}</span>
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden flex">
                    <div className="h-full bg-emerald-600" style={{ width: `${barPct}%` }} />
                    {bonusVal > 0 && bonusBarPct > 0 && (
                      <div
                        className="h-full bg-indigo-500"
                        style={{ width: `${bonusBarPct}%` }}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 10 Skill Spesifik Departemen */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-900">14 Skill Spesifik Departemen</span>
            <span className="text-[11px] text-slate-500">Naik lewat training</span>
          </div>

          <div className="space-y-2">
            {DEPT_SKILL_META.map((meta) => {
              const baseVal = baseDeptSkills[meta.key] ?? 40;
              const bonusVal = bonusDeptSkills[meta.key] ?? 0;
              const effectiveVal = effectiveDeptSkills[meta.key];
              const isFocus = meta.key === activeDeptSkillKey;
              const barPct = Math.min(100, baseVal);

              return (
                <div key={meta.key} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span
                      className={`truncate ${
                        isFocus ? 'font-semibold text-emerald-800' : 'text-slate-700'
                      }`}
                    >
                      {meta.shortLabel}
                      {isFocus ? ' · Fokus Posisi' : ''}
                    </span>
                    <span className="font-mono tabular-nums shrink-0">
                      {bonusVal > 0 ? (
                        <>
                          <span className="text-slate-400">{baseVal}</span>
                          <span className="text-indigo-700 font-medium"> +{bonusVal}</span>
                          <span className="text-slate-900 font-semibold"> = {effectiveVal}</span>
                        </>
                      ) : (
                        <span
                          className={`font-semibold ${
                            isFocus ? 'text-emerald-700' : 'text-slate-800'
                          }`}
                        >
                          {baseVal}
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden flex">
                    <div
                      className={`h-full ${isFocus ? 'bg-emerald-600' : 'bg-sky-600'}`}
                      style={{ width: `${barPct}%` }}
                    />
                    {bonusVal > 0 && baseVal < 100 && (
                      <div
                        className="h-full bg-indigo-500"
                        style={{ width: `${Math.min(100 - barPct, bonusVal)}%` }}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 space-y-2">
          <span className="text-xs font-semibold text-slate-900 block">Program Belajar</span>
          {renderTrainingStatusRow(slotId, activeTraining)}
        </div>

        <div className="pt-4 border-t border-slate-100 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-900">Special Skill & Item</span>
            <span className="font-mono text-slate-500 tabular-nums">{perks.length}</span>
          </div>

          {perks.length === 0 ? (
            <p className="text-xs text-slate-500">
              Belum ada bonus spesial. Diperoleh dari lulus training, promosi jabatan, atau juara kompetisi.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {perks.map((perk) => (
                <div key={perk.id} className="py-2 first:pt-0 last:pb-0 space-y-0.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-900 truncate">{perk.name}</span>
                    <span className="text-[11px] text-slate-500 shrink-0">
                      {perk.kind === 'special_skill' ? 'Skill' : 'Item'}
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-indigo-700 tabular-nums">
                    {formatPerkEffects(perk)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Aura Kepemimpinan ke Bawahan (untuk CEO & Head) */}
        {leaderAuraSummary && (
          <div className="pt-4 border-t border-slate-100 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-900">Aura Kepemimpinan ke Bawahan</span>
              <span className="font-mono text-[11px] text-emerald-700 font-semibold tabular-nums shrink-0">
                {subordinates.length} posisi · {subordinateHeadcount} org
              </span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Skill dasar minimal 105 (Cakap), 165 (Unggul), 230 (Elit) — serta 65/75/85 untuk Skill Dept. — otomatis memberi bonus ke bawahan.
            </p>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg bg-slate-50/50">
              {leaderAuraSummary.items.map((item) => {
                const firstMin = item.nextTier?.minScore ?? (item.key === 'dept_skill' ? 65 : 105);
                return (
                  <div key={item.key} className="px-3 py-2 space-y-0.5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-medium text-slate-800 truncate">{item.shortLabel}</span>
                      <span className="font-mono tabular-nums shrink-0">
                        <strong className="text-slate-900">{item.score}</strong>{' '}
                        <span
                          className={
                            item.activeTier ? 'text-emerald-700 font-semibold' : 'text-slate-400'
                          }
                        >
                          · {item.activeTier ? `${item.activeTier.tierName} (${item.activeTier.minScore}+)` : `Min ${firstMin}`}
                        </span>
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500">
                      <span className={item.activeTier ? 'text-emerald-700 font-medium' : 'text-slate-400'}>
                        {item.activeTier ? item.activeTier.effectText : `Belum aktif — tingkatkan skill ke ${firstMin}`}
                      </span>
                      {item.nextTier && (
                        <span className="font-mono text-slate-400 tabular-nums shrink-0">
                          Next {item.nextTier.minScore}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Bonus yang diterima dari Atasan (Head -> Bawahan) */}
        {subordinateAura && subordinateAura.contributors.length > 0 && (
          <div className="pt-4 border-t border-slate-100 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-900">Bonus dari Atasan (Head)</span>
              <span className="font-mono text-[11px] text-indigo-700 font-semibold tabular-nums">
                {subordinateAura.contributors.length} pimpinan
              </span>
            </div>

            {activeAuraEffects.length === 0 ? (
              <p className="text-[11px] text-slate-500">
                Atasan aktif belum menyentuh ambang skill minimal (105 skill dasar / 65 skill dept.) untuk memancarkan aura bonus.
              </p>
            ) : (
              <div className="p-2.5 rounded-lg bg-indigo-50/70 border border-indigo-200/80 text-[11px] font-mono font-semibold text-indigo-800 tabular-nums">
                {activeAuraEffects.join(' · ')}
              </div>
            )}

            <div className="divide-y divide-slate-100">
              {subordinateAura.contributors.map((c) => (
                <div key={c.slotId} className="py-1.5 first:pt-0 last:pb-0 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-800 truncate">{c.name}</span>
                    <span className="text-slate-500 truncate shrink-0">{c.roleTitle}</span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-0.5 tabular-nums">
                    {c.summary.effectTags.length > 0
                      ? c.summary.effectTags.join(' · ')
                      : 'Belum ada bonus aktif (belum memenuhi ambang Cakap)'}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const wrapPanel = (content: React.ReactNode) => {
    if (!isMobile) {
      return (
        <aside className="w-full lg:w-[340px] shrink-0 bg-white border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col h-full overflow-hidden">
          {content}
        </aside>
      );
    }

    return (
      <div
        className="fixed inset-0 z-50 bg-slate-900/45 flex items-end justify-center"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <aside className="w-full max-w-[430px] max-h-[84vh] bg-white rounded-t-3xl shadow-2xl border-t border-slate-200 flex flex-col overflow-hidden">
          <div className="pt-2.5 pb-1 flex justify-center shrink-0">
            <div className="w-10 h-1.5 rounded-full bg-slate-300" />
          </div>
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">{content}</div>
        </aside>
      </div>
    );
  };

  const renderTabBar = (manageLabel: string) => (
    <div className="px-5 py-2.5 border-b border-slate-100 shrink-0">
      <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
        {(
          [
            { id: 'overview', label: 'Ringkas' },
            { id: 'skills', label: 'Skill & Item' },
            { id: 'manage', label: manageLabel },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`py-1.5 px-2 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </div>
  );

  // CEO Inspector
  if (selectedSlotId === 'ceo') {
    const activeCeoAvatar = getAvatarStyleById(state.ceoAvatarId) ?? AVATAR_CATALOG[0];
    const ceoAvgSkill = computeOverallEffectiveSkill(state.ceoSkills, state.ceoSpecialPerks);
    const filteredAvatars =
      ceoAvatarFilter === 'male'
        ? MALE_AVATARS
        : ceoAvatarFilter === 'female'
        ? FEMALE_AVATARS
        : AVATAR_CATALOG;

    return wrapPanel(
      <>
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <AvatarBadge
              name={state.ceoName}
              initials="CEO"
              avatarId={state.ceoAvatarId}
              avatarUrl={state.ceoAvatar}
              department="executive"
              size="md"
            />
            <div className="min-w-0">
              <h3 className="font-display font-bold text-base text-slate-900 truncate">
                {state.ceoName}
              </h3>
              <p className="text-xs text-slate-500 truncate tabular-nums">
                CEO &amp; Ketua BOD · {formatMajorDisplay(state.ceoEducation, state.ceoMajor)} · Skill{' '}
                {ceoAvgSkill}/{MAX_CORE_SKILL} · {formatTenureDuration(state.month)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {renderTabBar('Karakter')}

        <div className="flex-1 overflow-y-auto p-5">
          {activeTab === 'overview' && (
            <div className="space-y-5">
              {/* Editable CEO Identity & Character Quick Preview */}
              <div className="space-y-3">
                <label className="block">
                  <span className="text-xs font-semibold text-slate-900 block mb-1.5">
                    Nama CEO
                  </span>
                  <input
                    type="text"
                    value={ceoNameInput}
                    maxLength={32}
                    onChange={(e) => setCeoNameInput(e.target.value)}
                    onBlur={() => {
                      const trimmed = ceoNameInput.trim();
                      if (trimmed && trimmed !== state.ceoName) {
                        onUpdateCeoName(trimmed);
                      } else if (!trimmed) {
                        setCeoNameInput(state.ceoName);
                      }
                    }}
                    placeholder="Masukkan nama CEO"
                    className="w-full px-3 py-2 text-sm font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-emerald-600 focus:bg-white"
                  />
                </label>

                <div className="flex items-center justify-between gap-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AvatarBadge
                      name={ceoNameInput || state.ceoName}
                      initials="CEO"
                      avatarId={state.ceoAvatarId}
                      avatarUrl={state.ceoAvatar}
                      department="executive"
                      size="sm"
                    />
                    <div className="min-w-0">
                      <span className="text-[11px] text-slate-500 block">Karakter CEO</span>
                      <span className="text-xs font-semibold text-slate-900 truncate block">
                        {activeCeoAvatar.name} · {activeCeoAvatar.styleLabel}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('manage')}
                    className="px-2.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Ubah Karakter
                  </button>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-slate-900">Gaji / Dividen CEO</span>
                  <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                    {formatCompactIDR(state.ceoSalary)}
                  </span>
                </div>
                <input
                  type="range"
                  min={2_000_000}
                  max={500_000_000}
                  step={1_000_000}
                  value={state.ceoSalary}
                  onChange={(e) => onUpdateCeoSalary(Number(e.target.value))}
                  className="w-full accent-slate-900 cursor-pointer"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-2.5">
                <span className="text-xs font-semibold text-slate-900 block">
                  Arah Strategis
                </span>
                <div className="space-y-2">
                  {FOCUS_OPTIONS.map((opt) => {
                    const active = state.strategicFocus === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateFocus(opt.id)}
                        className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                          active
                            ? 'border-emerald-600 bg-emerald-50/60'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900">{opt.label}</span>
                          {active && <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />}
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-2">
                <span className="text-xs font-semibold text-slate-900 block">Pengembangan CEO</span>
                {renderTrainingStatusRow('ceo', state.ceoActiveTraining)}
              </div>
            </div>
          )}

          {activeTab === 'skills' &&
            renderSkillsTab(
              'ceo',
              state.ceoSkills,
              state.ceoDeptSkills ?? createEmptyDeptSkills(60),
              'strategi_eksekutif',
              state.ceoSpecialPerks,
              state.ceoActiveTraining,
              true
            )}

          {activeTab === 'manage' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-700 truncate">
                  {activeCeoAvatar.name}
                </span>
                <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg shrink-0">
                  {(
                    [
                      { id: 'all', label: 'Semua' },
                      { id: 'male', label: 'Cowo' },
                      { id: 'female', label: 'Cewe' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setCeoAvatarFilter(f.id)}
                      className={`px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                        ceoAvatarFilter === f.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {filteredAvatars.map((av) => {
                  const selected = (state.ceoAvatarId ?? activeCeoAvatar.id) === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => onUpdateCeoAvatar(av.id)}
                      title={`${av.name} · ${av.styleLabel}`}
                      className={`flex items-center justify-center p-1 rounded-xl transition-all cursor-pointer ${
                        selected ? 'bg-emerald-50 ring-2 ring-emerald-600' : 'hover:bg-slate-50'
                      }`}
                    >
                      <AvatarBadge
                        name={av.name}
                        initials="CEO"
                        avatarId={av.id}
                        department="executive"
                        size="sm"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50/80 shrink-0">
          <button
            type="button"
            onClick={() => {
              const finalName = ceoNameInput.trim() || state.ceoName;
              if (finalName !== state.ceoName) {
                onUpdateCeoName(finalName);
              }
              onConfirmCeo();
            }}
            className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Check className="w-4 h-4" />
            OK · Konfirmasi
          </button>
        </div>
      </>
    );
  }

  // Employee Inspector
  const emp: Employee | undefined = state.employees[selectedSlotId];
  if (!emp) return null;

  const deptMeta = DEPARTMENT_META[emp.department];
  const levelSpec = getCompanyLevelSpec(state.companyLevel);
  const unitCount = getEmployeeUnitCount(emp);
  const isExpandable = isExpandableUnitClass(emp.employmentClass);
  const memberView = resolveUnitMemberView(emp, isExpandable ? selectedMemberIdx : 0);
  const isViewingSubMember = !memberView.isPrimary && unitCount > 1;
  const activeMemberIdx = memberView.memberIdx;
  const moraleInfo = getMoraleDescriptor(memberView.morale);
  const totalHeadcount = getTotalHeadcount(state.employees);
  const effectiveMaxEmployees = getEffectiveMaxEmployees(state);
  const remainingQuota = Math.max(0, effectiveMaxEmployees - totalHeadcount);
  const recruitFeePerPerson = getEffectiveRecruitmentFee(emp.slotId, state);

  const ceoEffectiveSkills = getCeoEffectiveSkills(state);
  const ceoEffectiveDeptSkills = getCeoEffectiveDeptSkills(state);
  const eff = getEmployeeEffectiveness(
    emp,
    state.employees,
    state.strategicFocus,
    ceoEffectiveSkills.manajerial,
    state.companyLevel,
    ceoEffectiveSkills,
    ceoEffectiveDeptSkills
  );
  const corpEffects = getCorporateUpgradeEffects(state);
  const deptEquipMult =
    1 + Math.min(20, corpEffects.equipmentByDept[emp.department]?.outputPct ?? 0) / 100;
  const basePerPersonRevenue = Math.round(
    emp.baseRevenueOutput * eff * deptEquipMult * levelSpec.marketMultiplier
  );
  const perPersonRevenue = Math.round(basePerPersonRevenue * memberView.outputScale);
  const revenueGenerated = perPersonRevenue;
  const monthlyBonusPerPerson = Math.round(
    memberView.baseSalary * (memberView.bonusPercent / 100)
  );
  const totalCompensation = memberView.baseSalary + monthlyBonusPerPerson;
  const salaryDiffPct = Math.round(
    ((memberView.baseSalary - memberView.marketSalary) / Math.max(1, memberView.marketSalary)) * 100
  );
  const spotBonusGivenThisMonth = memberView.lastSpotBonusMonth === state.month;

  const minSalary = Math.max(3_000_000, Math.round(memberView.marketSalary * 0.65));
  const maxSalary = Math.round(memberView.marketSalary * 1.65);

  const band = getCareerLevelBand(emp.employmentClass);
  const currentLvl = memberView.careerLevel;
  const isMaxLvl = currentLvl >= band.max;
  const reqPts = getRequiredLevelPoints(currentLvl);
  const currPts = isViewingSubMember ? 0 : getEmployeeLevelPoints(emp);
  const levelPct = isMaxLvl
    ? 100
    : Math.min(100, Math.round((currPts / Math.max(1, reqPts)) * 100));
  const monthlyGain = isMaxLvl || isViewingSubMember ? 0 : getMonthlyLevelPointsGain(emp, state);
  const ptsReady = !isMaxLvl && !isViewingSubMember && currPts >= reqPts;

  const happy = isViewingSubMember ? memberView.happiness : getEmployeeHappiness(emp);
  const effectiveAmbition = isViewingSubMember
    ? memberView.ambition
    : getEmployeeEffectiveAmbition(emp);
  const effectiveQuality = isViewingSubMember
    ? memberView.workQuality
    : getEmployeeEffectiveWorkQuality(emp, state);
  const qualityMeta = getQualityDescriptor(effectiveQuality);
  const demotionAssessment = getDemotionAssessment(emp, state);

  return wrapPanel(
    <>
      {/* Minimalist Identity Header */}
      <div className="px-5 py-4 border-b border-slate-200 shrink-0 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <AvatarBadge
              name={memberView.name}
              initials={memberView.initials}
              avatarId={memberView.avatarId}
              avatarUrl={memberView.avatarUrl}
              department={emp.department}
              size="md"
            />
            <div className="min-w-0">
              <h3 className="font-display font-bold text-base text-slate-900 truncate">
                {memberView.name}
              </h3>
              <p className="text-xs text-slate-600 truncate">
                {emp.roleTitle}
                {unitCount > 1 ? ` · #${activeMemberIdx + 1}/${unitCount}` : ''}
              </p>
              <p className="text-[11px] text-slate-500 truncate mt-0.5 tabular-nums">
                {formatEmployeeNumber(memberView.employeeNumber)} ·{' '}
                {getEmploymentClassLabel(emp.employmentClass)} · Lv.{currentLvl}
                {currentLvl < band.min ? ` (Acuan ${band.min}–${band.max})` : ''} ·{' '}
                {deptMeta.shortName} · {formatTenureDuration(memberView.tenureMonths)}
              </p>
              <p className="text-[11px] text-slate-600 font-medium truncate">
                Jurusan: {formatMajorDisplay(memberView.education, memberView.major)} · Skill{' '}
                {memberView.skill}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Unboxed 3-Metric Summary Strip */}
        <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-slate-100 text-xs">
          <div>
            <span className="text-[11px] text-slate-500 block">Gaji/Bln</span>
            <span className="font-mono font-semibold tabular-nums text-slate-900">
              {formatCompactIDR(totalCompensation)}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-slate-500 block">Output/Bln</span>
            <span className="font-mono font-semibold tabular-nums text-emerald-700">
              +{formatCompactIDR(revenueGenerated)}
            </span>
          </div>
          <div className="text-right">
            <span className="text-[11px] text-slate-500 block">Moral</span>
            <span className={`font-mono font-semibold tabular-nums ${moraleInfo.textClass}`}>
              {memberView.morale}%
            </span>
          </div>
        </div>
      </div>

      {renderTabBar('Gaji & Aksi')}

      {/* Focused Tab Body */}
      <div className="flex-1 overflow-y-auto p-5">
        {activeTab === 'overview' && (
          <div className="space-y-5">
            {/* Level Progress */}
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900">
                  {isMaxLvl ? `Level Maks. (${currentLvl}/${band.max})` : `Level ${currentLvl} → ${currentLvl + 1}`}
                </span>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    ptsReady || isMaxLvl ? 'text-emerald-700' : 'text-slate-700'
                  }`}
                >
                  {isMaxLvl
                    ? band.nextClassLabel
                      ? `Siap ke ${band.nextClassLabel}`
                      : 'Puncak'
                    : `${currPts}/${reqPts}`}
                </span>
              </div>
              <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    ptsReady || isMaxLvl ? 'bg-emerald-600' : 'bg-slate-800'
                  }`}
                  style={{ width: `${levelPct}%` }}
                />
              </div>
              {!isMaxLvl && (
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {currentLvl < band.min
                    ? `Mengisi jabatan di atas acuan standar (Lv.${band.min}). Gaji menyesuaikan saat mencapai Lv.${band.min}.`
                    : ptsReady
                    ? 'Siap dilantik di menu Promosi.'
                    : `+${monthlyGain} poin/bulan saat tutup buku.`}
                </p>
              )}
            </div>

            {/* Clean 2x2 Condition Bars */}
            <div className="pt-4 border-t border-slate-100 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Moral</span>
                  <span className={`font-mono font-semibold tabular-nums ${moraleInfo.textClass}`}>
                    {memberView.morale}%
                  </span>
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${moraleInfo.barClass}`}
                    style={{ width: `${memberView.morale}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Happy</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {happy}%
                  </span>
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      happy >= 70 ? 'bg-emerald-600' : happy >= 45 ? 'bg-amber-500' : 'bg-red-600'
                    }`}
                    style={{ width: `${happy}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Ambisi</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {effectiveAmbition}%
                  </span>
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-indigo-600"
                    style={{ width: `${Math.min(100, effectiveAmbition)}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Kualitas</span>
                  <span className={`font-mono font-semibold tabular-nums ${qualityMeta.textClass}`}>
                    {effectiveQuality}%
                  </span>
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${qualityMeta.barClass}`}
                    style={{ width: `${Math.min(100, effectiveQuality)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Trait Summary */}
            <div className="pt-4 border-t border-slate-100 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900">{memberView.trait.label}</span>
                <span className="text-slate-500 tabular-nums">
                  {formatTenureDuration(memberView.tenureMonths)}
                  {!isViewingSubMember && emp.roleMonths && emp.roleMonths !== emp.tenureMonths
                    ? ` · Posisi ${formatTenureDuration(emp.roleMonths)}`
                    : ''}
                </span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                {memberView.trait.description}
              </p>
            </div>

            {/* Active Program Shortcut */}
            {!isViewingSubMember && (
              <div className="pt-4 border-t border-slate-100">
                {renderTrainingStatusRow(emp.slotId, emp.activeTraining)}
              </div>
            )}

            {/* Unit Scaling (Staff & Non-Staff only) */}
            {isExpandableUnitClass(emp.employmentClass) && (
              <div className="pt-4 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">Jumlah Anggota Unit</span>
                  <span className="font-mono text-slate-600 tabular-nums">
                    {unitCount} org · sisa kuota {remainingQuota}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 5, 10].map((qty) => {
                    const effectiveQty = Math.min(qty, remainingQuota);
                    const cost = recruitFeePerPerson * effectiveQty;
                    const disabled = remainingQuota <= 0 || state.cash < cost;
                    return (
                      <button
                        key={qty}
                        type="button"
                        disabled={disabled}
                        onClick={() => onExpandUnit(emp.slotId, qty)}
                        className="py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-emerald-700 disabled:bg-slate-100 disabled:text-slate-400 text-white font-mono text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed"
                      >
                        +{qty}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    disabled={unitCount <= 1}
                    onClick={() => onReduceUnit(emp.slotId, 1)}
                    className="py-1.5 px-2 rounded-lg border border-slate-200 hover:bg-red-50 hover:border-red-200 hover:text-red-700 disabled:opacity-40 text-slate-700 font-mono text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    -1
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'skills' &&
          renderSkillsTab(
            emp.slotId,
            memberView.skills,
            emp.deptSkills ?? createEmptyDeptSkills(55),
            getSlotDeptRequirement(emp.slotId).requiredDeptSkill,
            isViewingSubMember ? [] : emp.specialPerks,
            isViewingSubMember ? null : emp.activeTraining,
            isHeadLeadershipRole(emp.employmentClass)
          )}

        {activeTab === 'manage' && (
          <div className="space-y-5">
            {/* Base Salary */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900">
                  {isViewingSubMember ? `Gaji Pokok · ${memberView.name}` : 'Gaji Pokok / Orang'}
                </span>
                <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                  {formatIDR(memberView.baseSalary)}
                </span>
              </div>

              <input
                type="range"
                min={minSalary}
                max={maxSalary}
                step={250_000}
                value={memberView.baseSalary}
                onChange={(e) =>
                  onUpdateSalary(emp.slotId, Number(e.target.value), activeMemberIdx)
                }
                className="w-full accent-emerald-700 cursor-pointer"
              />

              <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                <span>Pasar (Skill {memberView.skill}): {formatCompactIDR(memberView.marketSalary)}</span>
                <span
                  className={`font-medium ${
                    salaryDiffPct >= 5
                      ? 'text-emerald-700'
                      : salaryDiffPct <= -8
                      ? 'text-red-600'
                      : 'text-slate-600'
                  }`}
                >
                  {salaryDiffPct > 0 ? `+${salaryDiffPct}%` : `${salaryDiffPct}%`} vs pasar
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSalary(
                      emp.slotId,
                      Math.max(minSalary, memberView.baseSalary - 500_000),
                      activeMemberIdx
                    )
                  }
                  className="py-1.5 px-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  -500 rb
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSalary(emp.slotId, memberView.marketSalary, activeMemberIdx)
                  }
                  className="py-1.5 px-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  Pasar
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSalary(
                      emp.slotId,
                      Math.min(maxSalary, memberView.baseSalary + 500_000),
                      activeMemberIdx
                    )
                  }
                  className="py-1.5 px-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  +500 rb
                </button>
              </div>
            </div>

            {/* Monthly Bonus % */}
            <div className="pt-4 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900">Bonus Bulanan</span>
                <span className="font-mono font-semibold tabular-nums text-emerald-700">
                  {memberView.bonusPercent}% ({formatCompactIDR(monthlyBonusPerPerson)})
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {[0, 5, 10, 20, 30].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => onUpdateBonus(emp.slotId, pct, activeMemberIdx)}
                    className={`py-1.5 rounded-lg text-xs font-mono font-medium transition-colors cursor-pointer ${
                      memberView.bonusPercent === pct
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>

            {/* Spot Bonus */}
            <div className="pt-4 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900">Bonus Apresiasi</span>
                <span className="text-[11px] text-slate-500">
                  {spotBonusGivenThisMonth ? 'Sudah bulan ini' : 'Naikkan moral'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { amount: 3_000_000, morale: '+8' },
                  { amount: 6_000_000, morale: '+15' },
                  { amount: 12_000_000, morale: '+25' },
                ].map((b) => {
                  const totalBonusCost = b.amount;
                  const disabled = spotBonusGivenThisMonth || state.cash < totalBonusCost;
                  return (
                    <button
                      key={b.amount}
                      type="button"
                      disabled={disabled}
                      onClick={() => onGiveSpotBonus(emp.slotId, b.amount, activeMemberIdx)}
                      className="py-2 px-1.5 rounded-lg border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 disabled:opacity-40 disabled:cursor-not-allowed text-center transition-colors cursor-pointer"
                    >
                      <span className="block font-mono text-xs font-semibold text-slate-900">
                        {formatCompactIDR(totalBonusCost)}
                      </span>
                      <span className="block text-[10px] text-emerald-700">Moral {b.morale}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Demotion Assessment Shortcut */}
            {!isViewingSubMember && demotionAssessment.canDemote && onOpenDemotion && (
              <div className="pt-4 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">Evaluasi Posisi (Demosi)</span>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      demotionAssessment.status === 'kritis'
                        ? 'text-red-600'
                        : demotionAssessment.status === 'peringatan'
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    Skor {demotionAssessment.performanceScore}/100
                  </span>
                </div>
                {demotionAssessment.poorReasons.length > 0 && (
                  <p className="text-[11px] text-amber-700 leading-relaxed">
                    {demotionAssessment.poorReasons.join(' · ')}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => onOpenDemotion(emp.slotId)}
                  className={`w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    demotionAssessment.status !== 'sehat'
                      ? 'border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <TrendingDown className="w-3.5 h-3.5" />
                  Buka Menu Demosi &amp; Pengganti
                </button>
              </div>
            )}

            {/* Termination */}
            <div className="pt-4 border-t border-slate-100">
              {!confirmFire ? (
                <button
                  type="button"
                  onClick={() => setConfirmFire(true)}
                  className="w-full py-2 px-3 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-medium transition-colors cursor-pointer"
                >
                  {isViewingSubMember
                    ? `Berhentikan ${memberView.name}`
                    : unitCount > 1
                    ? `Berhentikan Unit (${unitCount} org)`
                    : 'Berhentikan Karyawan'}
                </button>
              ) : (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 space-y-2.5">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <p className="text-xs text-red-900">
                      Pesangon{' '}
                      {formatCompactIDR(
                        isViewingSubMember
                          ? memberView.baseSalary * 0.5
                          : emp.baseSalary * 0.5 * unitCount
                      )}{' '}
                      akan dibayar dari kas.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmFire(false)}
                      className="flex-1 py-1.5 px-3 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onTerminate(emp.slotId, isViewingSubMember ? activeMemberIdx : 0);
                        setConfirmFire(false);
                      }}
                      className="flex-1 py-1.5 px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-medium cursor-pointer"
                    >
                      Konfirmasi PHK
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
};
