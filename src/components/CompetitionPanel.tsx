import React, { useMemo, useState } from 'react';
import { Award, Check, Lock, Search, Sparkles, Trophy, Users } from 'lucide-react';
import {
  CompanyState,
  CompetitionResultRecord,
  DeviceMode,
  EmploymentClass,
} from '../types/game';
import { COMPETITION_CATALOG } from '../data/corporateUpgrades';
import {
  evaluateCompetitionEntry,
  getEmployeeEffectiveDeptSkills,
  getEmployeeEffectiveOverallSkill,
  getEmployeeEffectiveSkills,
} from '../utils/simulation';
import {
  DEPARTMENT_META,
  DEPT_SKILL_BY_KEY,
  SKILL_META,
  formatCompactIDR,
  formatTenureDuration,
} from '../utils/formatters';
import { AvatarBadge } from './AvatarBadge';

interface CompetitionPanelProps {
  state: CompanyState;
  deviceMode: DeviceMode;
  lastResult: CompetitionResultRecord | null;
  onRunCompetition: (competitionId: string, participantSlotIds: string[]) => void;
}

const COMPETITION_POSITION_FILTERS: { id: 'all' | EmploymentClass; label: string }[] = [
  { id: 'all', label: 'Semua Posisi' },
  { id: 'board_director', label: 'BOD / Direksi' },
  { id: 'general_manager', label: 'Plant Head / GM' },
  { id: 'division_head', label: 'Division Head' },
  { id: 'dept_head', label: 'Dept. Head' },
  { id: 'section_head', label: 'Section Head' },
  { id: 'staff', label: 'Staff' },
  { id: 'non_staff', label: 'Non-Staff' },
];

export const CompetitionPanel: React.FC<CompetitionPanelProps> = ({
  state,
  deviceMode,
  lastResult,
  onRunCompetition,
}) => {
  const [selectedCompId, setSelectedCompId] = useState<string>(COMPETITION_CATALOG[0].id);
  const [selectedSlotIds, setSelectedSlotIds] = useState<string[]>([]);
  const [roleFilter, setRoleFilter] = useState<'all' | EmploymentClass>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const selectedComp = useMemo(
    () => COMPETITION_CATALOG.find((c) => c.id === selectedCompId) ?? COMPETITION_CATALOG[0],
    [selectedCompId]
  );

  const employeeList = useMemo(
    () =>
      Object.values(state.employees).sort(
        (a, b) => getEmployeeEffectiveOverallSkill(b) - getEmployeeEffectiveOverallSkill(a)
      ),
    [state.employees]
  );

  const visibleEmployees = useMemo(
    () =>
      employeeList.filter((emp) => {
        if (roleFilter !== 'all' && emp.employmentClass !== roleFilter) return false;
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          emp.name.toLowerCase().includes(q) ||
          emp.roleTitle.toLowerCase().includes(q) ||
          DEPARTMENT_META[emp.department].shortName.toLowerCase().includes(q)
        );
      }),
    [employeeList, roleFilter, searchQuery]
  );

  const alreadyCompetedThisMonth = state.lastCompetitionMonth === state.month;
  const hasEnoughStaff = employeeList.length >= 3;

  const validSelectedIds = useMemo(
    () => selectedSlotIds.filter((id) => Boolean(state.employees[id])).slice(0, 3),
    [selectedSlotIds, state.employees]
  );

  const preview = useMemo(
    () => evaluateCompetitionEntry(selectedComp.id, validSelectedIds, state),
    [selectedComp.id, validSelectedIds, state]
  );

  const toggleParticipant = (slotId: string) => {
    setSelectedSlotIds((prev) => {
      if (prev.includes(slotId)) {
        return prev.filter((id) => id !== slotId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), slotId];
      }
      return [...prev, slotId];
    });
  };

  const canEnter =
    !alreadyCompetedThisMonth &&
    hasEnoughStaff &&
    state.companyLevel >= selectedComp.minCompanyLevel &&
    validSelectedIds.length === 3 &&
    state.cash >= selectedComp.entryFee;

  const history = state.competitionHistory ?? [];

  return (
    <div className="space-y-5">
      {/* Banner status */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display font-bold text-base sm:text-lg text-slate-900">
              Kompetisi Industri (Kirim 3 Perwakilan)
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Pilih 3 karyawan terbaik Anda untuk bertanding. Kemenangan memberi poin level besar, peningkatan skill, hadiah kas, dan Special Skill permanen bagi ketiga perwakilan.
            </p>
          </div>
        </div>
        <div className="text-left sm:text-right shrink-0 tabular-nums">
          <span className="text-[11px] text-slate-500 block">Status Bulan Ke-{state.month}</span>
          <span
            className={`font-mono text-xs font-bold ${
              alreadyCompetedThisMonth ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {alreadyCompetedThisMonth ? 'Sudah Lomba Bulan Ini' : '1 Slot Lomba Tersedia'}
          </span>
        </div>
      </div>

      {/* Latest outcome summary if available */}
      {lastResult && (
        <div
          className={`rounded-xl border p-4 space-y-1.5 ${
            lastResult.won
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : 'bg-amber-50 border-amber-200 text-amber-950'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <span>
              {lastResult.won ? 'JUARA KOMPETISI:' : 'BELUM BERUNTUNG:'} {lastResult.title}
            </span>
            <span className="font-mono tabular-nums">
              Skor Tim {lastResult.teamScore} vs Target {lastResult.targetScore} ({lastResult.winChancePct}%)
            </span>
          </div>
          <p className="text-xs">
            Perwakilan: <strong>{lastResult.participantNames.join(', ')}</strong>. {lastResult.rewardSummary}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Competition Selector */}
        <div className="lg:col-span-5 space-y-2.5">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Pilih Ajang Kompetisi ({COMPETITION_CATALOG.length})
          </h4>
          <div className="space-y-2">
            {COMPETITION_CATALOG.map((comp) => {
              const selected = comp.id === selectedComp.id;
              const locked = state.companyLevel < comp.minCompanyLevel;
              const recSkills = comp.recommendedSkillKeys
                .map((k) => SKILL_META.find((s) => s.key === k)?.shortLabel ?? k)
                .join(' + ');
              const recDepts = comp.recommendedDeptSkills
                .map((k) => DEPT_SKILL_BY_KEY[k]?.shortLabel ?? k)
                .join(' + ');

              return (
                <button
                  key={comp.id}
                  type="button"
                  onClick={() => setSelectedCompId(comp.id)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                    selected
                      ? 'bg-white border-amber-600 ring-1 ring-amber-600/30 shadow-xs'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[11px] font-medium text-amber-700 block">
                        {comp.category}
                      </span>
                      <span className="font-display font-bold text-sm text-slate-900 block">
                        {comp.title}
                      </span>
                    </div>
                    {locked ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 shrink-0">
                        <Lock className="w-3 h-3" />
                        Lv.{comp.minCompanyLevel}
                      </span>
                    ) : (
                      <span className="font-mono text-xs font-bold text-emerald-700 shrink-0 tabular-nums">
                        +{formatCompactIDR(comp.cashPrize)}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                    {comp.description}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 mt-2 pt-2 border-t border-slate-100 text-[11px] tabular-nums">
                    <span className="text-slate-500">
                      Fokus: <strong className="text-slate-800">{recSkills}</strong> · {recDepts}
                    </span>
                    <span className="font-mono font-semibold text-slate-700">
                      Biaya {formatCompactIDR(comp.entryFee)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3 Representative Picker & Submit */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-display font-bold text-base text-slate-900">
                Pilih 3 Karyawan Perwakilan ({validSelectedIds.length}/3)
              </h4>
              <p className="text-xs text-slate-500">
                Hadiah Juara: <strong>+{selectedComp.rewards.levelPoints} poin level</strong>, skill naik,{' '}
                <strong>{selectedComp.rewards.perk.name}</strong> ({selectedComp.rewards.perk.kind === 'special_skill' ? 'Special Skill' : 'Special Item'}) untuk semua 3 wakil!
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                // Auto pick top 3 best fit
                const scored = employeeList
                  .map((emp) => {
                    const sk = getEmployeeEffectiveSkills(emp);
                    const dsk = getEmployeeEffectiveDeptSkills(emp);
                    const score =
                      selectedComp.recommendedSkillKeys.reduce((s, k) => s + sk[k], 0) +
                      selectedComp.recommendedDeptSkills.reduce((s, k) => s + (dsk[k] ?? 40), 0);
                    return { slotId: emp.slotId, score };
                  })
                  .sort((a, b) => b.score - a.score)
                  .slice(0, 3)
                  .map((x) => x.slotId);
                setSelectedSlotIds(scored);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              Pilih Otomatis Terbaik
            </button>
          </div>

          {!hasEnoughStaff ? (
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center gap-2">
              <Users className="w-4 h-4 text-slate-500 shrink-0" />
              Minimal butuh 3 karyawan aktif di struktur organisasi untuk mengirim perwakilan tim lomba.
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[160px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama atau jabatan..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-amber-600"
                  />
                </div>
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value as 'all' | EmploymentClass)}
                  aria-label="Filter posisi wakil lomba"
                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none focus:border-amber-600 cursor-pointer shrink-0"
                >
                  {COMPETITION_POSITION_FILTERS.map((opt) => {
                    const count =
                      opt.id === 'all'
                        ? employeeList.length
                        : employeeList.filter((e) => e.employmentClass === opt.id).length;
                    return (
                      <option key={opt.id} value={opt.id}>
                        {opt.label} ({count})
                      </option>
                    );
                  })}
                </select>
              </div>

              {visibleEmployees.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6 border border-slate-100 rounded-lg bg-slate-50/50">
                  Tidak ada karyawan pada posisi atau pencarian ini.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-80 overflow-y-auto pr-1">
                  {visibleEmployees.map((emp) => {
                    const isSelected = validSelectedIds.includes(emp.slotId);
                const effSk = getEmployeeEffectiveSkills(emp);
                const effDept = getEmployeeEffectiveDeptSkills(emp);
                const recSkillSummary = selectedComp.recommendedSkillKeys
                  .map(
                    (k) =>
                      `${SKILL_META.find((s) => s.key === k)?.shortLabel ?? k} ${effSk[k]}`
                  )
                  .join(' · ');
                const recDeptVal = Math.round(
                  selectedComp.recommendedDeptSkills.reduce(
                    (s, k) => s + (effDept[k] ?? 40),
                    0
                  ) / Math.max(1, selectedComp.recommendedDeptSkills.length)
                );

                return (
                  <button
                    key={emp.slotId}
                    type="button"
                    onClick={() => toggleParticipant(emp.slotId)}
                    className={`flex items-center justify-between gap-2.5 p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-amber-600 bg-amber-50/70'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AvatarBadge
                        name={emp.name}
                        initials={emp.initials}
                        avatarId={emp.avatarId}
                        avatarUrl={emp.avatarUrl}
                        department={emp.department}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">{emp.name}</p>
                        <p className="text-[10px] text-slate-500 truncate tabular-nums">
                          {emp.roleTitle} · {DEPARTMENT_META[emp.department].shortName} ·{' '}
                          {formatTenureDuration(emp.tenureMonths)}
                        </p>
                        <p className="font-mono text-[10px] text-slate-600 tabular-nums truncate">
                          {recSkillSummary} · Dept {recDeptVal}
                        </p>
                      </div>
                    </div>

                    <div
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-amber-600 border-amber-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Simulation & Action Footer */}
          <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5 text-xs tabular-nums">
              <div className="flex items-center gap-3">
                <span className="text-slate-500">
                  Skor Tim:{' '}
                  <strong className="font-mono text-slate-900">{preview.teamScore}</strong>
                </span>
                <span className="text-slate-500">
                  Target:{' '}
                  <strong className="font-mono text-slate-900">{preview.targetScore}</strong>
                </span>
                <span
                  className={`font-mono font-bold ${
                    preview.winChancePct >= 65
                      ? 'text-emerald-700'
                      : preview.winChancePct >= 45
                      ? 'text-amber-700'
                      : 'text-red-600'
                  }`}
                >
                  Peluang Menang {validSelectedIds.length === 3 ? `${preview.winChancePct}%` : '—'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Biaya daftar {formatCompactIDR(selectedComp.entryFee)} · Hadiah juara +{formatCompactIDR(selectedComp.cashPrize)}
              </p>
            </div>

            <button
              type="button"
              disabled={!canEnter}
              onClick={() => onRunCompetition(selectedComp.id, validSelectedIds)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
            >
              <Award className="w-4 h-4" />
              {alreadyCompetedThisMonth
                ? 'Sudah Lomba Bulan Ini'
                : validSelectedIds.length < 3
                ? `Pilih ${3 - validSelectedIds.length} Wakil Lagi`
                : 'Berangkatkan 3 Perwakilan'}
            </button>
          </div>
        </div>
      </div>

      {/* History */}
      {history.length > 0 && (
        <div
          className={`bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-2.5 ${
            deviceMode === 'hp' ? 'mb-4' : ''
          }`}
        >
          <h4 className="font-display font-bold text-sm text-slate-900">
            Riwayat Kompetisi ({history.length})
          </h4>
          <div className="divide-y divide-slate-100">
            {history.slice(0, 6).map((rec) => (
              <div
                key={rec.id}
                className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
              >
                <div className="min-w-0">
                  <span
                    className={`font-bold ${
                      rec.won ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {rec.won ? 'Menang' : 'Partisipan'}
                  </span>{' '}
                  · <strong className="text-slate-900">{rec.title}</strong> (Bln ke-{rec.month})
                  <p className="text-[11px] text-slate-500 truncate">
                    Wakil: {rec.participantNames.join(', ')} · {rec.rewardSummary}
                  </p>
                </div>
                <span className="font-mono font-semibold text-slate-700 shrink-0 tabular-nums">
                  {rec.won ? `+${formatCompactIDR(rec.prizeCash)}` : 'Pengalaman'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
