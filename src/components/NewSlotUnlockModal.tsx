import React, { useMemo, useState } from 'react';
import { ArrowDownUp, UserCheck, UserPlus, X } from 'lucide-react';
import { CompanyState, OrgSlot } from '../types/game';
import { DEPARTMENT_META, getEmploymentClassLabel } from '../utils/formatters';
import { getStructuralPromotionPreview } from '../utils/simulation';

interface NewSlotUnlockModalProps {
  slots: OrgSlot[];
  state: CompanyState;
  onPromoteSlot: (slotId: string, mode: 'regular' | 'special') => void;
  onRecruitSlot: (slotId: string) => void;
  onClose: () => void;
}

export const NewSlotUnlockModal: React.FC<NewSlotUnlockModalProps> = ({
  slots,
  state,
  onPromoteSlot,
  onRecruitSlot,
  onClose,
}) => {
  const [selectedIdx, setSelectedIdx] = useState(0);

  const safeIdx = Math.min(selectedIdx, Math.max(0, slots.length - 1));
  const activeSlot = slots[safeIdx];

  const promoInfo = useMemo(() => {
    if (!activeSlot || activeSlot.employmentClass === 'non_staff') {
      return { canPromote: false, directCount: 0, specialCount: 0 };
    }
    let directCount = 0;
    let specialCount = 0;
    for (const emp of Object.values(state.employees)) {
      const reg = getStructuralPromotionPreview(emp, activeSlot.slotId, state, 'regular');
      if (reg && reg.isDirectSubordinate) {
        directCount += 1;
      } else {
        const sp = getStructuralPromotionPreview(emp, activeSlot.slotId, state, 'special');
        if (sp && !sp.isDirectSubordinate) {
          specialCount += 1;
        }
      }
    }
    return {
      canPromote: directCount + specialCount > 0,
      directCount,
      specialCount,
    };
  }, [activeSlot, state]);

  if (slots.length === 0 || !activeSlot) return null;

  const deptMeta = DEPARTMENT_META[activeSlot.department];
  const hasDirectSub = promoInfo.directCount > 0;
  const allowPromoteButton = activeSlot.employmentClass !== 'non_staff' && promoInfo.canPromote;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-slot-unlock-title"
    >
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
              <UserPlus className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-semibold text-emerald-700 block">
                {slots.length > 1
                  ? `${slots.length} Posisi Baru Terbuka`
                  : 'Posisi Struktur Baru Terbuka'}
              </span>
              <h3
                id="new-slot-unlock-title"
                className="font-display font-bold text-base sm:text-lg text-slate-900 leading-snug"
              >
                {activeSlot.roleTitle}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {getEmploymentClassLabel(activeSlot.employmentClass)} · {deptMeta.shortName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pemberitahuan posisi baru"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Multi-slot selector if multiple unlocked simultaneously */}
        {slots.length > 1 && (
          <div className="px-5 pt-3 flex items-center gap-1.5 overflow-x-auto">
            {slots.map((s, idx) => (
              <button
                key={s.slotId}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  idx === safeIdx
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                {s.roleTitle}
              </button>
            ))}
          </div>
        )}

        {/* Body */}
        <div className="p-5 space-y-3">
          <p className="text-xs text-slate-600 leading-relaxed">{activeSlot.description}</p>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-700 space-y-1 tabular-nums">
            <p className="font-semibold text-slate-900">
              Syarat jenjang sudah terpenuhi — segera isi agar tidak kosong terlalu lama.
            </p>
            {activeSlot.employmentClass !== 'non_staff' && (
              <p className="text-[11px] text-slate-600">
                {hasDirectSub
                  ? `${promoInfo.directCount} bawahan 1 garis siap dipromosikan, atau rekrut kandidat baru dari luar.`
                  : promoInfo.specialCount > 0
                  ? `Belum ada bawahan 1 garis; tersedia ${promoInfo.specialCount} kandidat lintas departemen/jalur atau rekrut dari luar.`
                  : 'Anda dapat langsung merekrut kandidat baru untuk mengisi kursi ini.'}
              </p>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer"
          >
            Nanti Saja
          </button>
          <button
            type="button"
            onClick={() => onRecruitSlot(activeSlot.slotId)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Rekrut Baru
          </button>
          {allowPromoteButton && (
            <button
              type="button"
              onClick={() => onPromoteSlot(activeSlot.slotId, hasDirectSub ? 'regular' : 'special')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-white text-xs font-semibold cursor-pointer whitespace-nowrap ${
                hasDirectSub
                  ? 'bg-emerald-700 hover:bg-emerald-800'
                  : 'bg-purple-700 hover:bg-purple-800'
              }`}
            >
              {hasDirectSub ? (
                <UserCheck className="w-3.5 h-3.5" />
              ) : (
                <ArrowDownUp className="w-3.5 h-3.5" />
              )}
              {hasDirectSub ? 'Promosikan' : 'Promosikan (Lintas)'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
