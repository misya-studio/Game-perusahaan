import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  DoorOpen,
  GraduationCap,
  MessageSquare,
  Scale,
  ShieldAlert,
  ThumbsUp,
  TrendingDown,
  TrendingUp,
  UserMinus,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react';
import { CompanyState, DepartmentId, EmployeeVoiceMessage } from '../types/game';
import {
  canSpinOffAsSubsidiary,
  computeEmployeeRoiMetrics,
  computeExecutiveSpinOffTerms,
  getDeptTrainingProposalTargets,
} from '../data/employeeVoice';
import { AvatarBadge } from './AvatarBadge';
import {
  DEPARTMENT_META,
  formatCompactIDR,
  formatEmployeeNumber,
  formatGameMonth,
  formatTenureDuration,
} from '../utils/formatters';
import { getEffectiveMaxEmployees, getTrainingProgramById } from '../data/orgTemplates';
import {
  evaluateCandidateDeptFit,
  getDirectVacantChildSlots,
  getEmployeeHappiness,
  getEmployeeWorkQuality,
  getStructuralPromotionPreview,
  getTotalHeadcount,
} from '../utils/simulation';

export type VoiceActionType =
  | 'thank_praise'
  | 'give_bonus'
  | 'ignore'
  | 'send_training'
  | 'send_training_related'
  | 'review_employee'
  | 'review_related'
  | 'counter_salary'
  | 'counter_bonus'
  | 'open_promotion'
  | 'open_level_review'
  | 'accept_resign'
  | 'approve_fire_sub'
  | 'issue_sp'
  | 'reject_escalation'
  | 'cut_bonus_roi'
  | 'cut_salary_roi'
  | 'open_demotion_roi'
  | 'fire_low_roi'
  | 'auto_recruit_vacant'
  | 'auto_promote_vacant'
  | 'open_recruit_vacant'
  | 'spin_off_subsidiary'
  | 'approve_hr_dept_training'
  | 'open_hr_dept_training';

interface EmployeeVoiceModalProps {
  open: boolean;
  state: CompanyState;
  onClose: () => void;
  onAction: (msg: EmployeeVoiceMessage, action: VoiceActionType) => void;
}

type VoiceFilterTab = 'all' | 'resignation' | 'issues' | 'praise' | 'resolved';

const KIND_META = {
  resignation: {
    label: 'Pengajuan Resign',
    icon: DoorOpen,
    iconBox: 'text-rose-700 bg-rose-50 border-rose-200',
    labelText: 'text-rose-700',
    cardBorder: 'border-rose-200',
  },
  conflict: {
    label: 'Konflik & Politik Kantor',
    icon: AlertTriangle,
    iconBox: 'text-amber-700 bg-amber-50 border-amber-200',
    labelText: 'text-amber-700',
    cardBorder: 'border-amber-200',
  },
  complaint: {
    label: 'Keluhan Karyawan',
    icon: MessageSquare,
    iconBox: 'text-orange-700 bg-orange-50 border-orange-200',
    labelText: 'text-orange-700',
    cardBorder: 'border-orange-200',
  },
  praise: {
    label: 'Pujian & Apresiasi',
    icon: ThumbsUp,
    iconBox: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    labelText: 'text-emerald-700',
    cardBorder: 'border-emerald-200/80',
  },
} as const;

export const EmployeeVoiceModal: React.FC<EmployeeVoiceModalProps> = ({
  open,
  state,
  onClose,
  onAction,
}) => {
  const [filterTab, setFilterTab] = useState<VoiceFilterTab>('all');
  const [selectedDept, setSelectedDept] = useState<'all' | DepartmentId>('all');
  const [collapsedDepts, setCollapsedDepts] = useState<Record<string, boolean>>({});

  const allMessages = useMemo(
    () => state.employeeVoiceMessages ?? [],
    [state.employeeVoiceMessages]
  );

  const counts = useMemo(() => {
    const pending = allMessages.filter((m) => m.status === 'pending');
    return {
      pendingTotal: pending.length,
      resignation: pending.filter((m) => m.kind === 'resignation').length,
      issues: pending.filter((m) => m.kind === 'complaint' || m.kind === 'conflict').length,
      praise: pending.filter((m) => m.kind === 'praise').length,
      resolved: allMessages.filter((m) => m.status === 'resolved').length,
    };
  }, [allMessages]);

  const tabFilteredMessages = useMemo(() => {
    const kindOrder = { resignation: 0, conflict: 1, complaint: 2, praise: 3 };
    const list = allMessages.filter((m) => {
      if (filterTab === 'resolved') return m.status === 'resolved';
      if (m.status !== 'pending') return false;
      if (filterTab === 'resignation') return m.kind === 'resignation';
      if (filterTab === 'issues') return m.kind === 'complaint' || m.kind === 'conflict';
      if (filterTab === 'praise') return m.kind === 'praise';
      return true;
    });
    return [...list].sort((a, b) => {
      if (filterTab === 'resolved') return b.month - a.month;
      const kd = kindOrder[a.kind] - kindOrder[b.kind];
      if (kd !== 0) return kd;
      return b.month - a.month;
    });
  }, [allMessages, filterTab]);

  const deptBuckets = useMemo(() => {
    const map = new Map<DepartmentId, EmployeeVoiceMessage[]>();
    for (const msg of tabFilteredMessages) {
      const existing = map.get(msg.department) ?? [];
      existing.push(msg);
      map.set(msg.department, existing);
    }
    return Array.from(map.entries())
      .map(([dept, items]) => ({
        dept,
        items,
        resignCount: items.filter((i) => i.kind === 'resignation').length,
        issueCount: items.filter((i) => i.kind === 'complaint' || i.kind === 'conflict').length,
        praiseCount: items.filter((i) => i.kind === 'praise').length,
      }))
      .sort((a, b) => {
        if (b.resignCount !== a.resignCount) return b.resignCount - a.resignCount;
        if (b.items.length !== a.items.length) return b.items.length - a.items.length;
        return DEPARTMENT_META[a.dept].name.localeCompare(DEPARTMENT_META[b.dept].name);
      });
  }, [tabFilteredMessages]);

  const activeDeptFilter =
    selectedDept === 'all' || deptBuckets.some((b) => b.dept === selectedDept)
      ? selectedDept
      : 'all';

  const visibleGroups = useMemo(
    () =>
      activeDeptFilter === 'all'
        ? deptBuckets
        : deptBuckets.filter((b) => b.dept === activeDeptFilter),
    [deptBuckets, activeDeptFilter]
  );

  const filteredMessages = useMemo(
    () => visibleGroups.flatMap((g) => g.items),
    [visibleGroups]
  );

  const toggleDeptCollapse = (dept: DepartmentId) => {
    setCollapsedDepts((prev) => ({ ...prev, [dept]: !prev[dept] }));
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Suara dan Aspirasi Tim"
    >
      <div
        className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center justify-center shrink-0">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-sm sm:text-base text-slate-900 truncate">
                Suara &amp; Aspirasi Tim
              </h2>
              <p className="text-[11px] text-slate-500 tabular-nums truncate">
                {formatGameMonth(state.month)} · {counts.pendingTotal} menunggu tanggapan
                {counts.resignation > 0 ? ` · ${counts.resignation} resign` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup aspirasi"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-slate-100 bg-slate-50/70 flex items-center gap-1.5 overflow-x-auto shrink-0">
          {(
            [
              { id: 'all', label: `Semua (${counts.pendingTotal})` },
              { id: 'resignation', label: `Resign (${counts.resignation})` },
              { id: 'issues', label: `Keluhan & Konflik (${counts.issues})` },
              { id: 'praise', label: `Pujian (${counts.praise})` },
              { id: 'resolved', label: `Riwayat (${counts.resolved})` },
            ] as const
          ).map((tab) => {
            const active = filterTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? tab.id === 'resignation'
                      ? 'bg-rose-700 text-white'
                      : 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Division Filter Bar */}
        {deptBuckets.length > 1 && (
          <div className="px-4 sm:px-5 py-2 border-b border-slate-100 bg-white flex items-center gap-1.5 overflow-x-auto shrink-0">
            <button
              type="button"
              onClick={() => setSelectedDept('all')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeDeptFilter === 'all'
                  ? 'bg-slate-800 text-white'
                  : 'bg-slate-50 border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              Semua Divisi ({tabFilteredMessages.length})
            </button>
            {deptBuckets.map((bucket) => {
              const dMeta = DEPARTMENT_META[bucket.dept];
              const isSelected = activeDeptFilter === bucket.dept;
              return (
                <button
                  key={bucket.dept}
                  type="button"
                  onClick={() => setSelectedDept(bucket.dept)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer tabular-nums ${
                    isSelected
                      ? 'bg-slate-800 text-white'
                      : 'bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      isSelected ? 'bg-white' : dMeta.accentBg
                    }`}
                  />
                  {dMeta.shortName} ({bucket.items.length})
                </button>
              );
            })}
          </div>
        )}

        {/* Messages List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {counts.resignation > 0 && filterTab !== 'resolved' && (
            <div className="rounded-xl border border-rose-200 bg-rose-50/80 px-3.5 py-2.5 text-[11px] text-rose-800 leading-relaxed">
              <strong>Perhatian:</strong> Pengajuan resign yang tidak ditanggapi sebelum Tutup Buku akan diproses otomatis dan karyawan tersebut keluar bulan depan.
            </div>
          )}

          {filteredMessages.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-700 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <p className="font-display font-semibold text-sm text-slate-900">
                {filterTab === 'resolved'
                  ? 'Belum Ada Riwayat Tanggapan'
                  : 'Tidak Ada Aspirasi di Kategori Ini'}
              </p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Masukan baru (pujian, keluhan, dinamika antar karyawan, atau pengajuan resign) akan masuk setiap pergantian bulan sesuai kondisi tim.
              </p>
            </div>
          ) : (
            visibleGroups.map((group) => {
              const groupMeta = DEPARTMENT_META[group.dept];
              const isCollapsed = Boolean(collapsedDepts[group.dept]);
              return (
                <section key={group.dept} className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => toggleDeptCollapse(group.dept)}
                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl border ${groupMeta.accentBorder} bg-slate-50/80 hover:bg-slate-100/80 transition-colors cursor-pointer`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${groupMeta.accentBg}`} />
                      <span className={`font-display font-bold text-xs sm:text-sm truncate ${groupMeta.accentText}`}>
                        {groupMeta.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 text-[11px] tabular-nums">
                      <span className="font-semibold text-slate-700">
                        {group.items.length} aspirasi
                      </span>
                      {group.resignCount > 0 && (
                        <span className="text-rose-700 font-semibold hidden sm:inline">
                          · {group.resignCount} resign
                        </span>
                      )}
                      {group.issueCount > 0 && (
                        <span className="text-amber-700 font-medium hidden sm:inline">
                          · {group.issueCount} isu
                        </span>
                      )}
                      {group.praiseCount > 0 && (
                        <span className="text-emerald-700 font-medium hidden sm:inline">
                          · {group.praiseCount} pujian
                        </span>
                      )}
                      {isCollapsed ? (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      ) : (
                        <ChevronUp className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                  </button>

                  {!isCollapsed && (
                    <div className="space-y-2.5 pl-0 sm:pl-1">
                      {group.items.map((msg) => {
              const baseMeta = KIND_META[msg.kind];
              const meta =
                msg.issueTag === 'manager_fire_request'
                  ? {
                      ...baseMeta,
                      label: 'Usulan PHK Bawahan',
                      icon: UserMinus,
                      iconBox: 'text-rose-700 bg-rose-50 border-rose-200',
                      labelText: 'text-rose-700',
                      cardBorder: 'border-rose-200',
                    }
                  : msg.issueTag === 'manager_sp_request'
                  ? {
                      ...baseMeta,
                      label: 'Usulan SP Bawahan',
                      icon: ShieldAlert,
                      iconBox: 'text-amber-800 bg-amber-50 border-amber-300',
                      labelText: 'text-amber-800',
                      cardBorder: 'border-amber-200',
                    }
                  : msg.issueTag === 'report_incompetent_boss'
                  ? {
                      ...baseMeta,
                      label: 'Laporan Atasan Bermasalah',
                      icon: ShieldAlert,
                      iconBox: 'text-rose-700 bg-rose-50 border-rose-200',
                      labelText: 'text-rose-700',
                      cardBorder: 'border-rose-200',
                    }
                  : msg.issueTag === 'needs_education'
                  ? {
                      ...baseMeta,
                      label: 'Permohonan Pendidikan',
                      icon: GraduationCap,
                      iconBox: 'text-indigo-700 bg-indigo-50 border-indigo-200',
                      labelText: 'text-indigo-700',
                      cardBorder: 'border-indigo-200',
                    }
                  : msg.issueTag === 'needs_training'
                  ? {
                      ...baseMeta,
                      label: 'Permohonan Training',
                      icon: GraduationCap,
                      iconBox: 'text-sky-700 bg-sky-50 border-sky-200',
                      labelText: 'text-sky-700',
                      cardBorder: 'border-sky-200',
                    }
                  : msg.issueTag === 'forgotten_level'
                  ? {
                      ...baseMeta,
                      label: 'Pengingat Naik Level',
                      icon: TrendingUp,
                      iconBox: 'text-amber-800 bg-amber-50 border-amber-300',
                      labelText: 'text-amber-800',
                      cardBorder: 'border-amber-200',
                    }
                  : msg.issueTag === 'hr_dept_training_proposal'
                  ? {
                      ...baseMeta,
                      label: `Usulan Training Tahunan · ${msg.relatedName ?? msg.employeeName}`,
                      icon: GraduationCap,
                      iconBox: 'text-indigo-700 bg-indigo-50 border-indigo-200',
                      labelText: 'text-indigo-700',
                      cardBorder: 'border-indigo-300',
                    }
                  : msg.issueTag === 'low_roi_hr_report'
                  ? {
                      ...baseMeta,
                      label: 'Laporan Head HR · ROI < 1.2x',
                      icon: TrendingDown,
                      iconBox: 'text-rose-700 bg-rose-50 border-rose-200',
                      labelText: 'text-rose-700',
                      cardBorder: 'border-rose-300',
                    }
                  : msg.issueTag === 'missing_subordinate'
                  ? {
                      ...baseMeta,
                      label: 'Kekurangan Bawahan / Posisi Kosong',
                      icon: UserPlus,
                      iconBox: 'text-orange-700 bg-orange-50 border-orange-200',
                      labelText: 'text-orange-700',
                      cardBorder: 'border-orange-200',
                    }
                  : baseMeta;
              const Icon = meta.icon;
              const emp = state.employees[msg.slotId];
              const relatedEmp = msg.relatedSlotId ? state.employees[msg.relatedSlotId] : undefined;
              const deptMeta = DEPARTMENT_META[msg.department];
              const isResolved = msg.status === 'resolved';
              const bonusCost = Math.max(
                500_000,
                Math.round(((emp?.baseSalary ?? 3_000_000) * 0.5) / 100_000) * 100_000
              );
              const impactParts: string[] = [];
              if (msg.moraleImpact) impactParts.push(`Moral ${msg.moraleImpact}`);
              if (msg.happinessImpact) impactParts.push(`Happy ${msg.happinessImpact}`);
              if (msg.ambitionImpact) impactParts.push(`Ambisi ${msg.ambitionImpact}`);
              if (msg.qualityImpact) impactParts.push(`Kualitas ${msg.qualityImpact}`);

              const desiredSalary = msg.desiredSalary ?? Math.round((emp?.baseSalary ?? 3_000_000) * 1.18);
              const retentionBonusCost = msg.retentionBonusCost ?? Math.round((emp?.baseSalary ?? 3_000_000) * 1.2);
              const salaryRaiseDelta = emp ? Math.max(0, desiredSalary - emp.baseSalary) : 0;
              const relatedLabel =
                msg.issueTag === 'manager_fire_request'
                  ? 'Bawahan diusulkan PHK'
                  : msg.issueTag === 'manager_sp_request'
                  ? 'Bawahan diusulkan SP'
                  : msg.issueTag === 'report_incompetent_boss'
                  ? 'Atasan yang dilaporkan'
                  : msg.issueTag === 'low_roi_hr_report'
                  ? 'Dilaporkan oleh'
                  : msg.issueTag === 'hr_dept_training_proposal'
                  ? 'Diajukan oleh'
                  : 'Terkait rekan';
              const fireSeverance = relatedEmp
                ? Math.round((relatedEmp.baseSalary * 0.5) / 100_000) * 100_000
                : 0;
              const selfSeverance = emp
                ? Math.round((emp.baseSalary * 0.5) / 100_000) * 100_000
                : 0;
              const liveRoi =
                msg.issueTag === 'low_roi_hr_report' && emp
                  ? computeEmployeeRoiMetrics(emp, state)
                  : null;
              const proposalProgram =
                msg.issueTag === 'hr_dept_training_proposal' && msg.proposedProgramId
                  ? getTrainingProgramById(msg.proposedProgramId)
                  : undefined;
              const proposalTargets =
                msg.issueTag === 'hr_dept_training_proposal' && msg.proposedDepartment
                  ? getDeptTrainingProposalTargets(state, msg.proposedDepartment)
                  : [];
              const proposalTotalCost = proposalProgram
                ? proposalProgram.cost * proposalTargets.length
                : msg.proposedTotalCost ?? 0;
              const spinOffTerms =
                msg.kind === 'resignation' && emp && canSpinOffAsSubsidiary(emp.employmentClass)
                  ? computeExecutiveSpinOffTerms(emp)
                  : null;
              const vacantSlots =
                msg.issueTag === 'missing_subordinate' && emp
                  ? getDirectVacantChildSlots(emp.slotId, state)
                  : [];
              const firstVacantSlot = vacantSlots[0] ?? null;
              const headcountFull =
                msg.issueTag === 'missing_subordinate'
                  ? getTotalHeadcount(state.employees) >= getEffectiveMaxEmployees(state)
                  : false;
              const bestAutoRecruit = firstVacantSlot
                ? (state.candidatesBySlot[firstVacantSlot.slotId] ?? [])
                    .filter((c) => evaluateCandidateDeptFit(c, firstVacantSlot.slotId).isQualified)
                    .sort((a, b) => b.skill - a.skill)[0] ?? null
                : null;
              const bestAutoPromote = firstVacantSlot
                ? (() => {
                    const allEmps = Object.values(state.employees);
                    for (const mode of ['regular', 'special'] as const) {
                      const found = allEmps
                        .filter((e) => e.slotId !== emp?.slotId)
                        .map((e) => ({
                          emp: e,
                          preview: getStructuralPromotionPreview(e, firstVacantSlot.slotId, state, mode),
                        }))
                        .filter(
                          (item) =>
                            Boolean(item.preview?.eligible) &&
                            state.cash >= (item.preview?.internalFee ?? 0)
                        )
                        .sort(
                          (a, b) =>
                            (b.preview?.readinessScore ?? 0) - (a.preview?.readinessScore ?? 0)
                        )[0];
                      if (found) return found;
                    }
                    return null;
                  })()
                : null;

              return (
                <div
                  key={msg.id}
                  className={`rounded-xl border p-3.5 sm:p-4 space-y-3 bg-white ${
                    isResolved ? 'border-slate-200 opacity-90' : meta.cardBorder
                  }`}
                >
                  {/* Top Identity Row */}
                  <div className="flex items-start gap-3">
                    {emp ? (
                      <AvatarBadge
                        name={emp.name}
                        initials={emp.initials}
                        avatarId={emp.avatarId}
                        avatarUrl={emp.avatarUrl}
                        department={emp.department}
                        size="sm"
                      />
                    ) : (
                      <div
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${meta.iconBox}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                        <span className={`text-[11px] font-bold ${meta.labelText}`}>
                          {meta.label}
                        </span>
                        <span className="text-[11px] text-slate-400 tabular-nums">
                          {formatGameMonth(msg.month)}
                        </span>
                      </div>
                      <h3 className="font-display font-bold text-sm text-slate-900 mt-0.5">
                        {msg.title}
                      </h3>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {msg.employeeName} ·{' '}
                        {msg.employeeNumber ? `${formatEmployeeNumber(msg.employeeNumber)} · ` : ''}
                        {msg.roleTitle} ({deptMeta.shortName})
                        {emp ? ` · ${formatTenureDuration(emp.tenureMonths)}` : ''}
                      </p>
                      {msg.issueTag === 'hr_dept_training_proposal' && !isResolved && proposalProgram ? (
                        <p className="text-[11px] text-indigo-800 tabular-nums mt-0.5 font-medium">
                          Program: <strong>{proposalProgram.title}</strong> ({proposalProgram.durationMonths} bln) ·{' '}
                          <strong>{proposalTargets.length} peserta</strong> (Section Head ke bawah) · Total{' '}
                          <strong>{formatCompactIDR(proposalTotalCost)}</strong>
                        </p>
                      ) : (
                        emp && !isResolved && (
                        <p className="text-[11px] text-slate-600 tabular-nums mt-0.5">
                          Moral <strong>{emp.morale}%</strong> · Happy{' '}
                          <strong>{getEmployeeHappiness(emp)}%</strong> · Kualitas{' '}
                          <strong>{getEmployeeWorkQuality(emp)}%</strong> · Gaji{' '}
                          <strong>{formatCompactIDR(emp.baseSalary)}</strong>
                          {emp.bonusPercent > 0 ? ` (+${emp.bonusPercent}% bns)` : ''}
                          <span className="text-slate-400">
                            {' '}
                            (pasar {formatCompactIDR(emp.marketSalary)})
                          </span>
                          {liveRoi && (
                            <>
                              {' · '}
                              <span
                                className={
                                  liveRoi.roiRatio < 1.0
                                    ? 'text-rose-700 font-bold'
                                    : liveRoi.roiRatio < 1.2
                                    ? 'text-amber-700 font-bold'
                                    : 'text-emerald-700 font-bold'
                                }
                              >
                                ROI {liveRoi.roiRatio.toFixed(2)}x
                              </span>{' '}
                              <span className="text-slate-400">
                                ({formatCompactIDR(liveRoi.outputPerPerson)} /{' '}
                                {formatCompactIDR(liveRoi.totalCompPerPerson)})
                              </span>
                            </>
                          )}
                        </p>
                        )
                      )}
                    </div>
                  </div>

                  {/* Quote & Impact */}
                  <div className="rounded-lg bg-slate-50 border border-slate-100 px-3 py-2.5 space-y-1">
                    <p className="text-xs text-slate-700 leading-relaxed">“{msg.message}”</p>
                    {(msg.relatedName || impactParts.length > 0) && (
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {msg.relatedName ? `${relatedLabel}: ${msg.relatedName}` : ''}
                        {msg.relatedName && impactParts.length > 0 ? ' · ' : ''}
                        {impactParts.length > 0 ? (
                          <span className="text-rose-700 font-medium">
                            Dampak saat ini: {impactParts.join(' · ')}
                          </span>
                        ) : null}
                      </p>
                    )}
                  </div>

                  {/* Resolution OR Action Buttons */}
                  {isResolved ? (
                    <div className="text-[11px] text-emerald-700 font-medium flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Ditindaklanjuti: {msg.resolutionLabel ?? 'Selesai'}</span>
                    </div>
                  ) : msg.issueTag === 'hr_dept_training_proposal' ? (
                    <div className="space-y-2">
                      {proposalTargets.length > 0 && (
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          Peserta siap ikut:{' '}
                          <strong className="text-slate-800">
                            {proposalTargets
                              .slice(0, 6)
                              .map((t) => `${t.name} (${t.roleTitle})`)
                              .join(', ')}
                            {proposalTargets.length > 6
                              ? `, +${proposalTargets.length - 6} lainnya`
                              : ''}
                          </strong>
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onAction(msg, 'approve_hr_dept_training')}
                          disabled={
                            !proposalProgram ||
                            proposalTargets.length === 0 ||
                            state.cash < proposalTotalCost
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold cursor-pointer whitespace-nowrap disabled:cursor-not-allowed"
                        >
                          <GraduationCap className="w-3.5 h-3.5" />
                          {proposalTargets.length === 0
                            ? 'Semua Sudah Training'
                            : `Setujui (${proposalTargets.length} org · ${formatCompactIDR(
                                proposalTotalCost
                              )})`}
                        </button>
                        <button
                          type="button"
                          onClick={() => onAction(msg, 'open_hr_dept_training')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          <Scale className="w-3.5 h-3.5" />
                          Buka Menu Training
                        </button>
                        <button
                          type="button"
                          onClick={() => onAction(msg, 'ignore')}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 text-xs font-medium cursor-pointer whitespace-nowrap"
                        >
                          Tunda / Tolak
                        </button>
                      </div>
                    </div>
                  ) : !emp ? (
                    <div className="text-[11px] text-slate-500 italic">
                      Karyawan sudah tidak aktif di perusahaan.
                    </div>
                  ) : msg.kind === 'praise' ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'thank_praise')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        Apresiasi Balik (+Moral &amp; Happy)
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'review_employee')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <Scale className="w-3.5 h-3.5" />
                        Lihat Profil
                      </button>
                    </div>
                  ) : msg.kind === 'resignation' ? (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onAction(msg, 'counter_salary')}
                          disabled={state.cash < 0}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          <Wallet className="w-3.5 h-3.5" />
                          Counter Gaji {formatCompactIDR(desiredSalary)}
                          {salaryRaiseDelta > 0 ? ` (+${formatCompactIDR(salaryRaiseDelta)}/bln)` : ''}
                        </button>
                        <button
                          type="button"
                          onClick={() => onAction(msg, 'counter_bonus')}
                          disabled={state.cash < retentionBonusCost}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          <Award className="w-3.5 h-3.5" />
                          Bonus Retensi {formatCompactIDR(retentionBonusCost)}
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onAction(msg, 'open_promotion')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          <TrendingUp className="w-3.5 h-3.5" />
                          Tinjau Promosi
                        </button>
                        <button
                          type="button"
                          onClick={() => onAction(msg, 'accept_resign')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          <UserMinus className="w-3.5 h-3.5" />
                          Setujui Resign
                        </button>
                      </div>
                      {spinOffTerms && (
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => onAction(msg, 'spin_off_subsidiary')}
                            disabled={state.cash < spinOffTerms.investmentCost}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold cursor-pointer whitespace-nowrap disabled:cursor-not-allowed"
                          >
                            <Building2 className="w-3.5 h-3.5" />
                            Beri Anak Perusahaan ({formatCompactIDR(spinOffTerms.investmentCost)} · +
                            {formatCompactIDR(spinOffTerms.monthlyNetIncome)}/bln)
                          </button>
                          <p className="text-[10px] text-slate-500 mt-1 tabular-nums">
                            Spin-off di luar OrgChart: {spinOffTerms.companyName} ({spinOffTerms.sector}) — omzet{' '}
                            {formatCompactIDR(spinOffTerms.monthlyRevenue)}, biaya{' '}
                            {formatCompactIDR(spinOffTerms.monthlyOperatingCost)}, hasil bersih +
                            {formatCompactIDR(spinOffTerms.monthlyNetIncome)}/bln.
                          </p>
                        </div>
                      )}
                    </div>
                  ) : msg.issueTag === 'manager_fire_request' ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'approve_fire_sub')}
                        disabled={!relatedEmp}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <UserMinus className="w-3.5 h-3.5" />
                        Setujui PHK {msg.relatedName ?? 'Bawahan'}
                        {relatedEmp ? ` (${formatCompactIDR(fireSeverance)})` : ''}
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'reject_escalation')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Tolak / Beri Kesempatan
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'send_training_related')}
                        disabled={!relatedEmp}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 text-indigo-800 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <GraduationCap className="w-3.5 h-3.5" />
                        Training {msg.relatedName ?? 'Bawahan'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'review_related')}
                        disabled={!relatedEmp}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:text-slate-400 text-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <Scale className="w-3.5 h-3.5" />
                        Evaluasi
                      </button>
                    </div>
                  ) : msg.issueTag === 'manager_sp_request' ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'issue_sp')}
                        disabled={!relatedEmp}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                        Terbitkan SP ke {msg.relatedName ?? 'Bawahan'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'reject_escalation')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Tolak SP
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'send_training_related')}
                        disabled={!relatedEmp}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 text-indigo-800 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <GraduationCap className="w-3.5 h-3.5" />
                        Training {msg.relatedName ?? 'Bawahan'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'review_related')}
                        disabled={!relatedEmp}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:text-slate-400 text-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <Scale className="w-3.5 h-3.5" />
                        Evaluasi
                      </button>
                    </div>
                  ) : msg.issueTag === 'report_incompetent_boss' ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'send_training_related')}
                        disabled={!relatedEmp}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 text-indigo-800 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <GraduationCap className="w-3.5 h-3.5" />
                        Training Atasan
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'review_related')}
                        disabled={!relatedEmp}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 text-rose-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <Scale className="w-3.5 h-3.5" />
                        Evaluasi / Demosi Atasan
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'give_bonus')}
                        disabled={state.cash < bonusCost}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 text-amber-900 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <Award className="w-3.5 h-3.5" />
                        Bonus {msg.employeeName.split(' ')[0]}
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'ignore')}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 text-xs font-medium cursor-pointer whitespace-nowrap"
                      >
                        Abaikan
                      </button>
                    </div>
                  ) : msg.issueTag === 'forgotten_level' ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'open_level_review')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <TrendingUp className="w-3.5 h-3.5" />
                        Tinjau Naik Level
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'give_bonus')}
                        disabled={state.cash < bonusCost}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 text-amber-900 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <Award className="w-3.5 h-3.5" />
                        Bonus {formatCompactIDR(bonusCost)}
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'review_employee')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <Scale className="w-3.5 h-3.5" />
                        Evaluasi
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'ignore')}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 text-xs font-medium cursor-pointer whitespace-nowrap"
                      >
                        Abaikan
                      </button>
                    </div>
                  ) : msg.issueTag === 'needs_education' || msg.issueTag === 'needs_training' ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'send_training')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <GraduationCap className="w-3.5 h-3.5" />
                        {msg.issueTag === 'needs_education' ? 'Biayai Pendidikan' : 'Kirim Training'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'give_bonus')}
                        disabled={state.cash < bonusCost}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 text-amber-900 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <Award className="w-3.5 h-3.5" />
                        Bonus {formatCompactIDR(bonusCost)}
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'review_employee')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <Scale className="w-3.5 h-3.5" />
                        Evaluasi
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'ignore')}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 text-xs font-medium cursor-pointer whitespace-nowrap"
                      >
                        Abaikan
                      </button>
                    </div>
                  ) : msg.issueTag === 'low_roi_hr_report' ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'send_training')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <GraduationCap className="w-3.5 h-3.5" />
                        Training
                      </button>
                      {emp.bonusPercent > 0 && (
                        <button
                          type="button"
                          onClick={() => onAction(msg, 'cut_bonus_roi')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          <Wallet className="w-3.5 h-3.5" />
                          Pangkas Bonus ({emp.bonusPercent}%→0%)
                        </button>
                      )}
                      {emp.baseSalary > emp.marketSalary * 1.05 && (
                        <button
                          type="button"
                          onClick={() => onAction(msg, 'cut_salary_roi')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-orange-300 bg-orange-50 hover:bg-orange-100 text-orange-900 text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          <Wallet className="w-3.5 h-3.5" />
                          Gaji ke Pasar ({formatCompactIDR(emp.marketSalary)})
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'open_demotion_roi')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <TrendingDown className="w-3.5 h-3.5" />
                        Demosi
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'fire_low_roi')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <UserMinus className="w-3.5 h-3.5" />
                        PHK ({formatCompactIDR(selfSeverance)})
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'ignore')}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 text-xs font-medium cursor-pointer whitespace-nowrap"
                      >
                        Abaikan
                      </button>
                    </div>
                  ) : msg.issueTag === 'missing_subordinate' ? (
                    <div className="space-y-1.5">
                      {firstVacantSlot && (
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          Slot kosong prioritas:{' '}
                          <strong className="text-slate-700">{firstVacantSlot.roleTitle}</strong>
                          {vacantSlots.length > 1
                            ? ` (+${vacantSlots.length - 1} slot kosong lain)`
                            : ''}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-2">
                        {bestAutoPromote && firstVacantSlot && (
                          <button
                            type="button"
                            onClick={() => onAction(msg, 'auto_promote_vacant')}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            <TrendingUp className="w-3.5 h-3.5" />
                            Naikkan {bestAutoPromote.emp.name.split(' ')[0]} →{' '}
                            {firstVacantSlot.roleTitle}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onAction(msg, 'auto_recruit_vacant')}
                          disabled={
                            !firstVacantSlot ||
                            headcountFull ||
                            (bestAutoRecruit !== null &&
                              state.cash < bestAutoRecruit.recruitmentFee)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold cursor-pointer whitespace-nowrap disabled:cursor-not-allowed"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          {firstVacantSlot
                            ? `Rekrut Otomatis${
                                bestAutoRecruit
                                  ? ` (${formatCompactIDR(bestAutoRecruit.recruitmentFee)})`
                                  : ''
                              }`
                            : 'Slot Belum Terbuka'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onAction(msg, 'open_recruit_vacant')}
                          disabled={!firstVacantSlot}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:text-slate-400 text-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Pilih Kandidat
                        </button>
                        <button
                          type="button"
                          onClick={() => onAction(msg, 'ignore')}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 text-xs font-medium cursor-pointer whitespace-nowrap"
                        >
                          Abaikan
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'give_bonus')}
                        disabled={state.cash < bonusCost}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 text-amber-900 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <Award className="w-3.5 h-3.5" />
                        Bonus {formatCompactIDR(bonusCost)}
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'send_training')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <GraduationCap className="w-3.5 h-3.5" />
                        Training
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'review_employee')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <Scale className="w-3.5 h-3.5" />
                        Evaluasi / PHK
                      </button>
                      <button
                        type="button"
                        onClick={() => onAction(msg, 'ignore')}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 text-xs font-medium cursor-pointer whitespace-nowrap"
                      >
                        Abaikan
                      </button>
                    </div>
                  )}
                </div>
                      );
                      })}
                    </div>
                  )}
                </section>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
