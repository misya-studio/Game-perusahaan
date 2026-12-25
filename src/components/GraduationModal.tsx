import React from 'react';
import { ArrowRight, Award, CheckCircle2, GraduationCap, Sparkles, TrendingUp, X } from 'lucide-react';
import { GraduationEventItem } from '../types/game';
import { EDUCATION_LABELS, formatEmployeeNumber } from '../utils/formatters';
import { AvatarBadge } from './AvatarBadge';

interface GraduationModalProps {
  items: GraduationEventItem[];
  onClose: () => void;
  onGoToPromotion: () => void;
}

export const GraduationModal: React.FC<GraduationModalProps> = ({
  items,
  onClose,
  onGoToPromotion,
}) => {
  if (items.length === 0) return null;

  const hasEducationGrad = items.some((it) => it.programCategory === 'education');
  const anyReadyToLevelUp = items.some((it) => it.readyToLevelUp);
  const single = items.length === 1 ? items[0] : null;

  return (
    <div
      className="fixed inset-0 z-[60] bg-slate-900/60 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="graduation-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        {/* Celebratory Header */}
        <div
          className={`px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-3 shrink-0 ${
            hasEducationGrad
              ? 'bg-gradient-to-r from-indigo-50/90 via-emerald-50/70 to-white'
              : 'bg-gradient-to-r from-emerald-50/90 via-sky-50/60 to-white'
          }`}
        >
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${
                hasEducationGrad
                  ? 'bg-indigo-100 border-indigo-200 text-indigo-800'
                  : 'bg-emerald-100 border-emerald-200 text-emerald-800'
              }`}
            >
              {hasEducationGrad ? (
                <GraduationCap className="w-6 h-6" />
              ) : (
                <Award className="w-6 h-6" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {single
                    ? single.programCategory === 'education'
                      ? 'Selamat Atas Kelulusan Pendidikan!'
                      : 'Selamat Menuntaskan Program Training!'
                    : `Selamat! ${items.length} Personel Telah Lulus Program`}
                </span>
              </p>
              <h2
                id="graduation-modal-title"
                className="font-display text-lg sm:text-xl font-bold text-slate-900 mt-0.5 leading-snug text-balance"
              >
                {single
                  ? `${single.personName} Resmi Lulus ${single.programTitle}`
                  : 'Laporan Kelulusan Pendidikan & Training Bulan Ini'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup ucapan selamat"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white/80 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Graduate Cards */}
        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
          {items.map((item) => {
            const pointPct = item.isAtClassMax
              ? 100
              : Math.min(100, Math.round((item.pointsAfter / Math.max(1, item.requiredPoints)) * 100));
            const totalPointsAdded = item.programPointsGain + item.monthlyPointsGain;

            return (
              <article
                key={item.id}
                className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3.5"
              >
                {/* Person + Program summary */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarBadge
                      name={item.personName}
                      initials={item.initials}
                      avatarId={item.avatarId}
                      avatarUrl={item.avatarUrl}
                      department={item.department}
                      size="md"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <h3 className="font-display font-bold text-base text-slate-900 truncate">
                          {item.personName}
                        </h3>
                        <span className="text-xs text-slate-500 tabular-nums">
                          {item.isCeo
                            ? 'CEO · Puncak Direksi'
                            : `${formatEmployeeNumber(item.employeeNumber)} · ${item.roleTitle}`}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-indigo-800 mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span>
                          {item.programCategory === 'education' ? 'Pendidikan' : 'Training'}:{' '}
                          <strong>{item.programTitle}</strong>
                        </span>
                        {item.educationChanged && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-700 font-semibold">
                              Gelar {EDUCATION_LABELS[item.educationChanged.from]} →{' '}
                              {EDUCATION_LABELS[item.educationChanged.to]}
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="text-left sm:text-right shrink-0 tabular-nums">
                    <span className="text-[11px] text-slate-500 block">Rata-rata Skill</span>
                    <span className="font-mono font-bold text-sm text-emerald-700">
                      {item.overallSkillBefore} → {item.overallSkillAfter}
                    </span>
                  </div>
                </div>

                {/* Status Kenaikan Poin & Level */}
                <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5 text-emerald-700" />
                      Status Kenaikan Poin &amp; Level
                    </span>

                    {item.isCeo ? (
                      <span className="font-mono text-xs font-bold text-emerald-700 tabular-nums">
                        Lv. 20 (Puncak CEO)
                      </span>
                    ) : (
                      <span className="font-mono text-xs font-bold text-slate-900 tabular-nums">
                        Lv.{item.careerLevel}{' '}
                        {!item.isAtClassMax && (
                          <span className="text-emerald-700">
                            · +{totalPointsAdded.toLocaleString('id-ID')} poin
                          </span>
                        )}
                      </span>
                    )}
                  </div>

                  {!item.isCeo && !item.isAtClassMax && (
                    <>
                      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            item.readyToLevelUp ? 'bg-emerald-600' : 'bg-indigo-600'
                          }`}
                          style={{ width: `${pointPct}%` }}
                        />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 tabular-nums">
                        <span>
                          Poin Program{' '}
                          <strong className="text-indigo-700">
                            +{item.programPointsGain.toLocaleString('id-ID')}
                          </strong>
                          {item.monthlyPointsGain > 0 && (
                            <>
                              {' '}
                              · Kinerja Bulanan{' '}
                              <strong className="text-slate-900">
                                +{item.monthlyPointsGain.toLocaleString('id-ID')}
                              </strong>
                            </>
                          )}
                        </span>
                        <span className="font-mono font-semibold text-slate-900">
                          {item.pointsBefore.toLocaleString('id-ID')} →{' '}
                          {item.pointsAfter.toLocaleString('id-ID')} /{' '}
                          {item.requiredPoints.toLocaleString('id-ID')} ({pointPct}%)
                        </span>
                      </div>

                      {item.readyToLevelUp && (
                        <div className="pt-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>
                            Poin penuh! {item.personName} siap naik ke Level {item.careerLevel + 1}.
                          </span>
                        </div>
                      )}
                    </>
                  )}

                  {!item.isCeo && item.isAtClassMax && (
                    <p className="text-xs text-emerald-700 font-medium">
                      Sudah di batas poin maksimal jenjang Lv.{item.careerLevel} — siap diangkat ke posisi jabatan lebih tinggi!
                    </p>
                  )}

                  {item.isCeo && (
                    <p className="text-xs text-slate-600">
                      Kapasitas kepemimpinan CEO meningkat dan langsung memperkuat performa organisasi.
                    </p>
                  )}
                </div>

                {/* Kenaikan Skill & Vital */}
                {(item.skillGains.length > 0 ||
                  (item.deptSkillGains && item.deptSkillGains.length > 0) ||
                  item.vitalGains.morale > 0 ||
                  item.vitalGains.happiness > 0 ||
                  item.vitalGains.ambition > 0 ||
                  item.vitalGains.quality > 0) && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {item.skillGains.map((sk) => (
                      <div
                        key={sk.key}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs tabular-nums"
                      >
                        <span className="text-[11px] text-slate-500 block truncate">{sk.label}</span>
                        <span className="font-mono font-bold text-slate-900">
                          {sk.before} → {sk.after}{' '}
                          <span className="text-emerald-700">(+{sk.gain})</span>
                        </span>
                      </div>
                    ))}
                    {item.deptSkillGains?.map((ds) => (
                      <div
                        key={ds.key}
                        className="rounded-lg border border-sky-200 bg-sky-50/40 px-2.5 py-2 text-xs tabular-nums"
                      >
                        <span className="text-[11px] text-sky-800 font-medium block truncate">
                          Dept: {ds.label}
                        </span>
                        <span className="font-mono font-bold text-slate-900">
                          {ds.before} → {ds.after}{' '}
                          <span className="text-sky-700">(+{ds.gain})</span>
                        </span>
                      </div>
                    ))}
                    {item.vitalGains.morale > 0 && (
                      <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs tabular-nums">
                        <span className="text-[11px] text-slate-500 block">Moral</span>
                        <span className="font-mono font-bold text-emerald-700">
                          +{item.vitalGains.morale}%
                        </span>
                      </div>
                    )}
                    {item.vitalGains.happiness > 0 && (
                      <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs tabular-nums">
                        <span className="text-[11px] text-slate-500 block">Rasa Happy</span>
                        <span className="font-mono font-bold text-emerald-700">
                          +{item.vitalGains.happiness}%
                        </span>
                      </div>
                    )}
                    {item.vitalGains.quality > 0 && (
                      <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs tabular-nums">
                        <span className="text-[11px] text-slate-500 block">Kualitas Kerja</span>
                        <span className="font-mono font-bold text-emerald-700">
                          +{item.vitalGains.quality}%
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Special Perk / Certificate Reward */}
                {item.rewardPerk && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs space-y-0.5">
                    <p className="font-semibold text-amber-900">
                      Hadiah Lulus:{' '}
                      {item.rewardPerk.kind === 'special_skill'
                        ? 'Special Skill'
                        : 'Special Item'}{' '}
                      — {item.rewardPerk.name}
                    </p>
                    <p className="text-amber-800">
                      {item.rewardPerk.description} ({item.rewardPerk.effectsLabel})
                    </p>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-end gap-2.5 shrink-0">
          {anyReadyToLevelUp && (
            <button
              type="button"
              onClick={onGoToPromotion}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-emerald-600 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <TrendingUp className="w-4 h-4" />
              Evaluasi Naik Level
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
          >
            Lanjutkan
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
