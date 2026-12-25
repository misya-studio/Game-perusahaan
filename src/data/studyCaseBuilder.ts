import {
  CorporateEvent,
  DepartmentId,
  EventChoice,
  EventChoiceImpactKind,
  StrategicFocus,
} from '../types/game';

export interface RawStudyChoiceSpec {
  id: string;
  label: string;
  summary: string;
  cashDelta?: number;
  revenueBoostPct?: number;
  revenueBoostMonths?: number;
  momentumDeltaPct?: number;
  moraleDeltaAll?: number;
  happinessDeltaAll?: number;
  ambitionDeltaAll?: number;
  qualityDeltaAll?: number;
  salaryRaisePct?: number;
  focus?: StrategicFocus;
  impactKind: EventChoiceImpactKind;
}

export interface RawStudyCaseSpec {
  num: number; // 1..200
  level: number; // 1..20
  dept: DepartmentId;
  category: string;
  title: string;
  desc: string;
  choices: [RawStudyChoiceSpec, RawStudyChoiceSpec, RawStudyChoiceSpec];
}

function toEventChoice(raw: RawStudyChoiceSpec): EventChoice {
  return {
    id: raw.id,
    label: raw.label,
    summary: raw.summary,
    cashDelta: raw.cashDelta,
    revenueBoostMonths:
      raw.revenueBoostPct && raw.revenueBoostMonths
        ? {
            multiplier: Number((1 + raw.revenueBoostPct / 100).toFixed(2)),
            months: raw.revenueBoostMonths,
          }
        : undefined,
    momentumDeltaPct: raw.momentumDeltaPct,
    moraleDeltaAll: raw.moraleDeltaAll,
    happinessDeltaAll: raw.happinessDeltaAll,
    ambitionDeltaAll: raw.ambitionDeltaAll,
    qualityDeltaAll: raw.qualityDeltaAll,
    salaryRaisePercentAll: raw.salaryRaisePct,
    strategicFocusChange: raw.focus,
    impactKind: raw.impactKind,
  };
}

export function buildStudyCaseEvent(spec: RawStudyCaseSpec): CorporateEvent {
  const padded = String(spec.num).padStart(3, '0');
  return {
    id: `sc_${padded}`,
    kind: 'level_study_case',
    caseNumber: spec.num,
    targetLevel: spec.level,
    categoryLabel: spec.category,
    title: spec.title,
    description: spec.desc,
    department: spec.dept,
    choices: spec.choices.map(toEventChoice),
  };
}
