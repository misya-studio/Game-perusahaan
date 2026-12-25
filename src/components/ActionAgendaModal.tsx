import React from 'react';
import {
  ArrowUpRight,
  Award,
  CheckCircle2,
  ClipboardList,
  DoorOpen,
  HeartHandshake,
  Layers,
  MessageSquare,
  Sparkles,
  TrendingDown,
  Trophy,
  UserPlus,
  X,
} from 'lucide-react';
import { ActivitiesSubView, CompanyState, RankSubView } from '../types/game';
import { ORG_SLOTS, getCompanyLevelSpec, isSlotUnlockedAtLevel } from '../data/orgTemplates';
import { getFoundedPlantIds } from '../data/businessPlants';
import { countClaimableMilestones } from '../data/milestones';
import {
  MonthlyProjection,
  getDemotionAssessment,
  getLevelPromotionPreview,
  getMaxActivitiesPerMonth,
} from '../utils/simulation';
import { formatCompactIDR, formatGameMonth } from '../utils/formatters';

export interface AgendaActionTarget {
  type:
    | 'level_modal'
    | 'talent'
    | 'activities'
    | 'milestones'
    | 'inspect_employee'
    | 'voice';
  talentSubView?: RankSubView;
  activitiesSubTab?: ActivitiesSubView;
  slotId?: string;
}

interface ActionAgendaModalProps {
  open: boolean;
  state: CompanyState;
  projection: MonthlyProjection;
  onClose: () => void;
  onExecuteAction: (target: AgendaActionTarget) => void;
}

interface AgendaItem {
  id: string;
  priority: 'high' | 'medium' | 'normal';
  title: string;
  detail: string;
  actionLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  toneClass: string;
  target: AgendaActionTarget;
}

export function buildMonthlyAgendaItems(
  state: CompanyState,
  projection: MonthlyProjection
): AgendaItem[] {
  const items: AgendaItem[] = [];
  const foundedPlantIds = getFoundedPlantIds(state);
  const empsList = Object.values(state.employees);

  // 0. Pengajuan resign & keluhan/konflik tim
  const pendingVoices = (state.employeeVoiceMessages ?? []).filter((m) => m.status === 'pending');
  const pendingResigns = pendingVoices.filter((m) => m.kind === 'resignation');
  if (pendingResigns.length > 0) {
    items.push({
      id: 'pending_resignations',
      priority: 'high',
      title: `${pendingResigns.length} Pengajuan Resign Menunggu Jawaban`,
      detail: `${pendingResigns[0].employeeName} (${pendingResigns[0].roleTitle}) siap keluar bulan depan bila tidak di-counter gaji, bonus, atau ditanggapi.`,
      actionLabel: 'Tanggapi Resign',
      icon: DoorOpen,
      toneClass: 'text-rose-700 bg-rose-50 border-rose-200',
      target: { type: 'voice' },
    });
  }
  const pendingIssues = pendingVoices.filter(
    (m) => m.kind === 'complaint' || m.kind === 'conflict'
  );
  if (pendingIssues.length > 0) {
    items.push({
      id: 'pending_voice_issues',
      priority: 'medium',
      title: `${pendingIssues.length} Keluhan / Konflik Kantor`,
      detail: `${pendingIssues[0].title} — dari ${pendingIssues[0].employeeName}. Segera mediasi, beri bonus, training, atau evaluasi.`,
      actionLabel: 'Buka Aspirasi',
      icon: MessageSquare,
      toneClass: 'text-amber-700 bg-amber-50 border-amber-200',
      target: { type: 'voice' },
    });
  }

  // 1. Perusahaan siap naik level
  if (state.companyLevel < 20) {
    const spec = getCompanyLevelSpec(state.companyLevel);
    const nextSpec = getCompanyLevelSpec(state.companyLevel + 1);
    if (projection.headcount >= spec.maxEmployees && state.cash >= nextSpec.upgradeCost) {
      items.push({
        id: 'company_level_up',
        priority: 'high',
        title: `Naikkan Perusahaan ke Level ${nextSpec.level}`,
        detail: `Syarat tim (${projection.headcount}/${spec.maxEmployees}) dan kas (${formatCompactIDR(nextSpec.upgradeCost)}) sudah terpenuhi.`,
        actionLabel: `Buka Lv.${nextSpec.level}`,
        icon: Layers,
        toneClass: 'text-emerald-700 bg-emerald-50 border-emerald-200',
        target: { type: 'level_modal' },
      });
    }
  }

  // 2. Hadiah Misi & Target Korporasi siap diklaim
  const claimableCount = countClaimableMilestones(state, projection);
  if (claimableCount > 0) {
    items.push({
      id: 'claim_milestones',
      priority: 'high',
      title: `${claimableCount} Target Korporasi Siap Diklaim`,
      detail: 'Target pencapaian perusahaan sudah selesai — klaim bonus kas dan laju bisnisnya.',
      actionLabel: 'Klaim Hadiah',
      icon: Award,
      toneClass: 'text-amber-700 bg-amber-50 border-amber-200',
      target: { type: 'milestones' },
    });
  }

  // 3. Kursi struktur terbuka yang masih kosong
  const vacantUnlockedSlots = ORG_SLOTS.filter(
    (s) =>
      !state.employees[s.slotId] &&
      isSlotUnlockedAtLevel(s, state.companyLevel, foundedPlantIds, state.employees)
  );
  if (vacantUnlockedSlots.length > 0) {
    const topSlot = [...vacantUnlockedSlots].sort((a, b) => a.tier - b.tier)[0];
    items.push({
      id: 'vacant_slots',
      priority: 'high',
      title: `${vacantUnlockedSlots.length} Posisi Struktur Terbuka Masih Kosong`,
      detail: `Prioritas tertinggi: ${topSlot.roleTitle}. Segera isi lewat promosi internal atau rekrutmen baru.`,
      actionLabel: 'Isi Posisi',
      icon: UserPlus,
      toneClass: 'text-sky-700 bg-sky-50 border-sky-200',
      target: { type: 'talent', talentSubView: 'recruit', slotId: topSlot.slotId },
    });
  }

  // 4. Karyawan siap naik level karier
  const readyLevelEmps = empsList.filter((e) => getLevelPromotionPreview(e, state).pointsReady);
  if (readyLevelEmps.length > 0) {
    items.push({
      id: 'ready_level_up',
      priority: 'medium',
      title: `${readyLevelEmps.length} Karyawan Siap Naik Level`,
      detail: `Poin level penuh (antara lain ${readyLevelEmps
        .slice(0, 2)
        .map((e) => e.name)
        .join(', ')}). Bisa naikkan sekaligus di menu Naik Level.`,
      actionLabel: 'Naikkan Level',
      icon: ArrowUpRight,
      toneClass: 'text-emerald-700 bg-emerald-50 border-emerald-200',
      target: { type: 'talent', talentSubView: 'level' },
    });
  }

  // 5. Evaluasi demosi pimpinan kinerja kritis / menurun
  const flaggedLeaders = empsList
    .map((emp) => ({ emp, assess: getDemotionAssessment(emp, state) }))
    .filter(({ assess }) => assess.canDemote && assess.status !== 'sehat')
    .sort((a, b) => {
      if (a.assess.status !== b.assess.status) {
        return a.assess.status === 'kritis' ? -1 : 1;
      }
      return a.assess.performanceScore - b.assess.performanceScore;
    });
  if (flaggedLeaders.length > 0) {
    const top = flaggedLeaders[0];
    const hasCritical = top.assess.status === 'kritis';
    const criticalCount = flaggedLeaders.filter((f) => f.assess.status === 'kritis').length;
    const reasonText =
      top.assess.poorReasons.length > 0
        ? top.assess.poorReasons.join(', ')
        : `Skor kinerja ${top.assess.performanceScore}/100`;
    items.push({
      id: 'demotion_review',
      priority: hasCritical ? 'high' : 'medium',
      title: hasCritical
        ? `${criticalCount} Pimpinan Berkinerja Kritis`
        : `${flaggedLeaders.length} Pimpinan Perlu Evaluasi Kinerja`,
      detail: `${top.emp.name} (${top.emp.roleTitle} · Skor ${top.assess.performanceScore}/100): ${reasonText}.`,
      actionLabel: 'Tinjau Demosi',
      icon: TrendingDown,
      toneClass: hasCritical
        ? 'text-rose-700 bg-rose-50 border-rose-200'
        : 'text-amber-700 bg-amber-50 border-amber-200',
      target: { type: 'talent', talentSubView: 'demotion', slotId: top.emp.slotId },
    });
  }

  // 6. Karyawan bermoral kritis (< 55%)
  const lowMoraleEmps = [...empsList]
    .filter((e) => e.morale < 55)
    .sort((a, b) => a.morale - b.morale);
  if (lowMoraleEmps.length > 0) {
    items.push({
      id: 'low_morale',
      priority: 'high',
      title: `${lowMoraleEmps.length} Karyawan Bermoral Rendah (< 55%)`,
      detail: `${lowMoraleEmps[0].name} (Moral ${lowMoraleEmps[0].morale}%) berisiko mengundurkan diri jika moral terus turun.`,
      actionLabel: 'Kelola / Bonus',
      icon: HeartHandshake,
      toneClass: 'text-red-700 bg-red-50 border-red-200',
      target: { type: 'inspect_employee', slotId: lowMoraleEmps[0].slotId },
    });
  }

  // 7. Kuota Giat Tim bulan ini
  const doneActivities = (state.activitiesDoneThisMonth ?? []).length;
  const maxActivities = getMaxActivitiesPerMonth(state.companyLevel);
  if (doneActivities < maxActivities && empsList.length > 0) {
    const remaining = maxActivities - doneActivities;
    items.push({
      id: 'monthly_activities',
      priority: 'normal',
      title: `${remaining} Slot Giat Tim Tersedia Bulan Ini`,
      detail: 'Tingkatkan moral, kualitas kerja, skill, dan poin level tim sebelum tutup buku.',
      actionLabel: 'Buka Giat Tim',
      icon: Sparkles,
      toneClass: 'text-indigo-700 bg-indigo-50 border-indigo-200',
      target: { type: 'activities', activitiesSubTab: 'team' },
    });
  }

  // 8. Kompetisi Industri bulan ini
  if (state.lastCompetitionMonth !== state.month && empsList.length >= 3) {
    items.push({
      id: 'monthly_competition',
      priority: 'normal',
      title: 'Slot Lomba Industri Bulan Ini Masih Kosong',
      detail: 'Kirim 3 perwakilan terbaik untuk memperebutkan hadiah kas dan Special Skill permanen.',
      actionLabel: 'Ikut Lomba',
      icon: Trophy,
      toneClass: 'text-amber-700 bg-amber-50 border-amber-200',
      target: { type: 'activities', activitiesSubTab: 'competition' },
    });
  }

  return items;
}

export const ActionAgendaModal: React.FC<ActionAgendaModalProps> = ({
  open,
  state,
  projection,
  onClose,
  onExecuteAction,
}) => {
  if (!open) return null;

  const items = buildMonthlyAgendaItems(state, projection);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="agenda-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl max-h-[86vh] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-semibold text-emerald-700 block tabular-nums">
                {formatGameMonth(state.month)} · Ringkasan Tugas
              </span>
              <h3
                id="agenda-modal-title"
                className="font-display font-bold text-base sm:text-lg text-slate-900"
              >
                Agenda Prioritas CEO ({items.length})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Tindak lanjuti peluang dan risiko penting sebelum menutup buku bulan ini.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup agenda"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Agenda List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2.5">
          {items.length === 0 ? (
            <div className="p-6 text-center space-y-2">
              <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-700 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <p className="font-display font-semibold text-sm text-slate-900">
                Semua Agenda Bulan Ini Sudah Tertangani
              </p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Tidak ada kursi kosong mendesak, moral kritis, atau kuota giat tersisa. Anda siap menekan Tutup Buku.
              </p>
            </div>
          ) : (
            items.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${item.toneClass}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display font-bold text-xs sm:text-sm text-slate-900">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onExecuteAction(item.target);
                    }}
                    className="inline-flex items-center justify-center gap-1 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {item.actionLabel}
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
