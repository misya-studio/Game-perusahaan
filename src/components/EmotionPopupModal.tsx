import React from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Flame,
  Frown,
  MessageSquareWarning,
  TrendingDown,
  X,
} from 'lucide-react';
import { EmotionPopupReport } from '../types/game';
import { AvatarBadge } from './AvatarBadge';
import { DEPARTMENT_META } from '../utils/formatters';

interface EmotionPopupModalProps {
  report: EmotionPopupReport | null;
  onClose: () => void;
}

const renderVitalDelta = (label: string, before: number, after: number) => {
  const delta = after - before;
  const isUp = delta > 0;
  const isDown = delta < 0;
  return (
    <div key={label} className="bg-slate-50 border border-slate-200/80 rounded-lg px-2.5 py-2">
      <span className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wide">
        {label}
      </span>
      <div className="flex items-baseline justify-between gap-1 mt-0.5 tabular-nums">
        <span className="font-mono text-xs font-semibold text-slate-800">
          {before}% → {after}%
        </span>
        <span
          className={`inline-flex items-center gap-0.5 font-mono text-[11px] font-bold ${
            isUp ? 'text-emerald-700' : isDown ? 'text-red-600' : 'text-slate-500'
          }`}
        >
          {isUp ? (
            <ArrowUpRight className="w-3 h-3" />
          ) : isDown ? (
            <ArrowDownRight className="w-3 h-3" />
          ) : null}
          {delta > 0 ? `+${delta}` : delta}
        </span>
      </div>
    </div>
  );
};

export const EmotionPopupModal: React.FC<EmotionPopupModalProps> = ({ report, onClose }) => {
  if (!report) return null;

  const isNegative = report.tone === 'negative';
  const isWarning = report.tone === 'warning';

  const HeaderIcon =
    report.triggerKind === 'demotion'
      ? TrendingDown
      : isNegative
      ? Frown
      : isWarning
      ? MessageSquareWarning
      : CheckCircle2;

  const headerIconWrapClass = isNegative
    ? 'bg-red-50 border-red-200 text-red-600'
    : isWarning
    ? 'bg-amber-50 border-amber-200 text-amber-700'
    : 'bg-emerald-50 border-emerald-200 text-emerald-700';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="emotion-popup-title"
    >
      <div className="w-full max-w-xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${headerIconWrapClass}`}
            >
              <HeaderIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Reaksi Kondisi Tim · {report.targetRoleTitle}
              </p>
              <h2
                id="emotion-popup-title"
                className="font-display font-bold text-base sm:text-lg text-slate-900 leading-snug mt-0.5"
              >
                {report.title}
              </h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{report.subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pop-up reaksi tim"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Affected Characters List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3.5 bg-[#F8FAF9]">
          {report.reactions.map((item) => {
            const deptMeta = DEPARTMENT_META[item.department];
            const ToneIcon =
              item.reactionTone === 'positive'
                ? Flame
                : item.reactionTone === 'warning'
                ? AlertTriangle
                : Frown;
            const toneTextClass =
              item.reactionTone === 'positive'
                ? 'text-emerald-700'
                : item.reactionTone === 'warning'
                ? 'text-amber-700'
                : 'text-red-700';

            return (
              <div
                key={`${item.slotId}_${item.name}`}
                className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarBadge
                      name={item.name}
                      initials={item.initials}
                      avatarId={item.avatarId}
                      avatarUrl={item.avatarUrl}
                      department={item.department}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm text-slate-900 truncate">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {item.roleTitle} · {deptMeta.shortName}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${toneTextClass}`}
                  >
                    <ToneIcon className="w-3.5 h-3.5" />
                    {item.reactionTitle}
                  </span>
                </div>

                <p className="text-xs text-slate-700 italic leading-relaxed">
                  &ldquo;{item.quote}&rdquo;
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {renderVitalDelta('Moral', item.moraleBefore, item.moraleAfter)}
                  {renderVitalDelta('Happy', item.happinessBefore, item.happinessAfter)}
                  {renderVitalDelta('Ambisi', item.ambitionBefore, item.ambitionAfter)}
                  {renderVitalDelta('Kualitas', item.qualityBefore, item.qualityAfter)}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-white border-t border-slate-200 flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-500">
            Perubahan tercatat langsung pada Moral, Happy, Ambisi &amp; Kualitas tim.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
          >
            Pahami &amp; Lanjutkan
          </button>
        </div>
      </div>
    </div>
  );
};
