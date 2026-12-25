import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  Briefcase,
  CheckCircle2,
  Compass,
  Scale,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  CorporateEvent,
  EventChoice,
  EventOutcomeReport,
  StrategicFocus,
} from '../types/game';
import { DEPARTMENT_META, formatCompactIDR } from '../utils/formatters';

interface EventModalProps {
  event: CorporateEvent | null;
  outcome?: EventOutcomeReport | null;
  month: number;
  companyLevel: number;
  onChoose: (choice: EventChoice) => void;
  onCloseOutcome?: () => void;
}

const FOCUS_LABELS: Record<StrategicFocus, string> = {
  growth: 'Ekspansi Cepat',
  efficiency: 'Efisiensi Margin',
  culture: 'Budaya & Retensi',
};

const OPTION_LETTERS = ['A', 'B', 'C'] as const;

export const EventModal: React.FC<EventModalProps> = ({
  event,
  outcome,
  month,
  companyLevel,
  onChoose,
  onCloseOutcome,
}) => {
  if (outcome) {
    const meta = DEPARTMENT_META[outcome.department];
    const isLevelStudyCase = outcome.kind === 'level_study_case';
    const upCount = outcome.metrics.filter((m) => m.direction === 'up').length;
    const downCount = outcome.metrics.filter((m) => m.direction === 'down').length;

    const headerBgClass =
      outcome.overallTone === 'positive'
        ? 'bg-emerald-50/80'
        : outcome.overallTone === 'negative'
        ? 'bg-rose-50/80'
        : 'bg-sky-50/80';

    const iconBoxClass =
      outcome.overallTone === 'positive'
        ? 'bg-emerald-100 border-emerald-200 text-emerald-800'
        : outcome.overallTone === 'negative'
        ? 'bg-rose-100 border-rose-200 text-rose-800'
        : 'bg-sky-100 border-sky-200 text-sky-800';

    const toneLabelClass =
      outcome.overallTone === 'positive'
        ? 'text-emerald-800'
        : outcome.overallTone === 'negative'
        ? 'text-rose-800'
        : 'text-sky-800';

    return (
      <div className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4">
        <div className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full max-h-[92vh] overflow-y-auto shadow-xl">
          {/* Outcome Header */}
          <div className={`px-6 py-4 border-b border-slate-200 flex items-start gap-3 ${headerBgClass}`}>
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${iconBoxClass}`}
            >
              {outcome.overallTone === 'positive' ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : outcome.overallTone === 'negative' ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <Scale className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600 tabular-nums">
                <span className={`font-semibold ${toneLabelClass}`}>
                  {isLevelStudyCase ? 'Respon Study Case' : `Respon Quest Bulan ke-${outcome.month}`}
                </span>
                {outcome.caseNumber && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">
                      Kasus #{String(outcome.caseNumber).padStart(3, '0')}
                    </span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>Divisi {meta.shortName}</span>
                {outcome.categoryLabel && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{outcome.categoryLabel}</span>
                  </>
                )}
              </div>
              <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 mt-1 leading-snug text-balance">
                {outcome.headline}
              </h3>
            </div>
          </div>

          <div className="p-6 space-y-5">
            {/* Selected Choice & Organizational Reaction */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span className="font-semibold text-slate-700">{outcome.eventTitle}</span>
                <span className="font-medium text-slate-600">
                  {outcome.impactKind === 'profit'
                    ? 'Strategi Progresif'
                    : outcome.impactKind === 'balanced'
                    ? 'Strategi Berimbang'
                    : outcome.impactKind === 'risky'
                    ? 'Strategi Berisiko'
                    : 'Beban & Koreksi'}
                </span>
              </div>
              <p className="font-display text-sm font-bold text-slate-900">
                Keputusan Dipilih: {outcome.choiceLabel}
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">{outcome.choiceSummary}</p>
              <div className="pt-2 border-t border-slate-200/80">
                <p className="text-xs font-medium text-slate-800 leading-relaxed">
                  {outcome.narrative}
                </p>
              </div>
            </div>

            {/* Study Case Archive Feedback */}
            {outcome.isFromStudyCases200 && (
              <div
                className={`rounded-xl border px-4 py-3 flex items-start gap-2.5 text-xs ${
                  outcome.isCorrectAnswer
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                {outcome.isCorrectAnswer ? (
                  <BookOpenCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                )}
                <div className="space-y-0.5 leading-relaxed">
                  <p className="font-semibold">
                    {outcome.isCorrectAnswer
                      ? outcome.newlyUnlockedInArchive
                        ? `Study Case #${String(outcome.caseNumber ?? 0).padStart(3, '0')} Terbuka di Arsip Legenda`
                        : `Study Case #${String(outcome.caseNumber ?? 0).padStart(3, '0')} Terselesaikan Akurat`
                      : 'Kasus Belum Tercatat Akurat di Arsip'}
                  </p>
                  <p className="opacity-90">
                    {outcome.isCorrectAnswer
                      ? 'Keputusan Anda menjaga kualitas kerja serta laju bisnis tetap sehat dan tercatat di tab Legenda & Study Case.'
                      : 'Pilihan ini memicu penurunan kualitas kerja, laju bisnis, atau risiko negatif. Evaluasi ulang strategi bila kasus serupa muncul kembali.'}
                  </p>
                </div>
              </div>
            )}

            {/* Complete Impact Breakdown */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-700">
                  Rincian Dampak Bisnis &amp; Vital Tim
                </p>
                <div className="flex items-center gap-2 text-[11px] font-medium tabular-nums">
                  {upCount > 0 && (
                    <span className="text-emerald-700">{upCount} Kenaikan</span>
                  )}
                  {upCount > 0 && downCount > 0 && (
                    <span className="text-slate-300" aria-hidden="true">·</span>
                  )}
                  {downCount > 0 && (
                    <span className="text-rose-700">{downCount} Penurunan</span>
                  )}
                </div>
              </div>

              {outcome.metrics.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                  Tidak ada perubahan langsung pada indikator kas, moral, maupun kualitas tim.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white overflow-hidden">
                  {outcome.metrics.map((item) => {
                    const isUp = item.direction === 'up';
                    const isDown = item.direction === 'down';

                    return (
                      <div
                        key={item.id}
                        className="px-4 py-3 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border mt-0.5 ${
                              isUp
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                : isDown
                                ? 'bg-rose-50 border-rose-200 text-rose-700'
                                : 'bg-sky-50 border-sky-200 text-sky-700'
                            }`}
                          >
                            {isUp ? (
                              <TrendingUp className="w-3.5 h-3.5" />
                            ) : isDown ? (
                              <TrendingDown className="w-3.5 h-3.5" />
                            ) : (
                              <ArrowRight className="w-3.5 h-3.5" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900 truncate">
                              {item.label}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              <span>{isUp ? 'Naik' : isDown ? 'Turun' : 'Berubah'}</span>
                              {item.scopeLabel && (
                                <>
                                  <span aria-hidden="true"> · </span>
                                  <span>{item.scopeLabel}</span>
                                </>
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0 tabular-nums">
                          <p
                            className={`font-mono text-xs font-bold ${
                              isUp
                                ? 'text-emerald-700'
                                : isDown
                                ? 'text-rose-700'
                                : 'text-sky-700'
                            }`}
                          >
                            {item.deltaText}
                          </p>
                          {item.beforeAfterText && (
                            <p className="font-mono text-[11px] text-slate-500 mt-0.5">
                              {item.beforeAfterText}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onCloseOutcome}
              className="w-full py-3 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Konfirmasi &amp; Lanjutkan
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!event) return null;

  const meta = DEPARTMENT_META[event.department];
  const isLevelStudyCase = event.kind === 'level_study_case';
  const displayLevel = event.targetLevel ?? companyLevel;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full max-h-[92vh] overflow-y-auto shadow-xl">
        {/* Header strip */}
        <div
          className={`px-6 py-4 border-b border-slate-200 flex items-start gap-3 ${
            isLevelStudyCase ? 'bg-amber-50/70' : 'bg-emerald-50/60'
          }`}
        >
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
              isLevelStudyCase
                ? 'bg-amber-100 border-amber-200 text-amber-800'
                : 'bg-emerald-100 border-emerald-200 text-emerald-800'
            }`}
          >
            {isLevelStudyCase ? (
              <Compass className="w-5 h-5" />
            ) : (
              <Briefcase className="w-5 h-5" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600 tabular-nums">
              <span
                className={`font-semibold ${
                  isLevelStudyCase ? 'text-amber-800' : 'text-emerald-800'
                }`}
              >
                {isLevelStudyCase
                  ? `Study Case Spesial · Naik ke Level ${displayLevel}`
                  : `Quest Awal Bulan ke-${month}`}
              </span>
              {event.caseNumber && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">Kasus #{String(event.caseNumber).padStart(3, '0')}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>Divisi {meta.shortName}</span>
              {event.categoryLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{event.categoryLabel}</span>
                </>
              )}
            </div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 mt-1 leading-snug text-balance">
              {event.title}
            </h3>
          </div>
        </div>

        {/* Body & 3 Decision Options */}
        <div className="p-6 space-y-5">
          <p className="text-sm text-slate-700 leading-relaxed">{event.description}</p>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-slate-500">
              Pilih 1 Keputusan Strategis CEO ({event.choices.length} Opsi)
            </p>

            {event.choices.map((choice, idx) => {
              const letter = OPTION_LETTERS[idx] ?? String(idx + 1);
              const cashVal = choice.cashDelta ?? 0;
              const momentum = choice.momentumDeltaPct ?? 0;

              return (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => onChoose(choice)}
                  className="w-full text-left p-4 rounded-xl border border-slate-200 hover:border-emerald-600 hover:bg-emerald-50/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-display font-semibold text-sm text-slate-900 leading-snug">
                      {letter}. {choice.label}
                    </span>
                    {momentum !== 0 && (
                      <span
                        className={`inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums shrink-0 ${
                          momentum > 0 ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {momentum > 0 ? (
                          <TrendingUp className="w-3.5 h-3.5" />
                        ) : (
                          <TrendingDown className="w-3.5 h-3.5" />
                        )}
                        Laju {momentum > 0 ? `+${momentum}%` : `${momentum}%`}
                      </span>
                    )}
                  </div>

                  <span className="block text-xs text-slate-600 mt-1.5 leading-relaxed">
                    {choice.summary}
                  </span>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-2 text-[11px] font-medium text-slate-500 tabular-nums">
                    {cashVal !== 0 && (
                      <span className={cashVal > 0 ? 'text-emerald-700' : 'text-rose-700'}>
                        Kas {cashVal > 0 ? `+${formatCompactIDR(cashVal)}` : `-${formatCompactIDR(Math.abs(cashVal))}`}
                      </span>
                    )}
                    {choice.revenueBoostMonths && (
                      <>
                        {cashVal !== 0 && <span aria-hidden="true">·</span>}
                        <span className="text-sky-700">
                          Omzet +{Math.round((choice.revenueBoostMonths.multiplier - 1) * 100)}% ({choice.revenueBoostMonths.months} bln)
                        </span>
                      </>
                    )}
                    {choice.strategicFocusChange && (
                      <>
                        {(cashVal !== 0 || choice.revenueBoostMonths) && (
                          <span aria-hidden="true">·</span>
                        )}
                        <span className="text-amber-800">
                          Arah: {FOCUS_LABELS[choice.strategicFocusChange]}
                        </span>
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  companyName: string;
  month: number;
  peakValuation: number;
  onRestart: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  companyName,
  month,
  peakValuation,
  onRestart,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-7 shadow-xl text-center space-y-5">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-red-600">Likuidasi Perusahaan</p>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            {companyName} Mengalami Pailit
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Kas perusahaan mengalami defisit selama dua bulan berturut-turut sehingga operasional
            tidak dapat dilanjutkan pada bulan ke-{month}.
          </p>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 grid grid-cols-2 gap-4 text-left">
          <div>
            <span className="text-xs text-slate-500 block">Bertahan Selama</span>
            <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
              {month} Bulan
            </span>
          </div>
          <div>
            <span className="text-xs text-slate-500 block">Valuasi Tertinggi</span>
            <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
              Rp {(peakValuation / 1_000_000_000).toFixed(2).replace('.', ',')} M
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onRestart}
          className="w-full py-3 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          Mulai Perusahaan Baru
        </button>
      </div>
    </div>
  );
};
