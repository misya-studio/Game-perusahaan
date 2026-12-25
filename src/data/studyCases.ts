import { CorporateEvent, EventChoice } from '../types/game';
import { buildStudyCaseEvent } from './studyCaseBuilder';
import { STUDY_CASES_TIER1 } from './studyCasesTier1';
import { STUDY_CASES_TIER2 } from './studyCasesTier2';

export const STUDY_CASES_200: CorporateEvent[] = [
  ...STUDY_CASES_TIER1,
  ...STUDY_CASES_TIER2,
]
  .sort((a, b) => a.num - b.num)
  .map(buildStudyCaseEvent);

const STUDY_CASE_ID_SET = new Set(STUDY_CASES_200.map((sc) => sc.id));

export function isStudyCaseId(eventId: string): boolean {
  return STUDY_CASE_ID_SET.has(eventId);
}

/**
 * Menentukan apakah pilihan CEO pada Study Case / Quest merupakan keputusan yang tepat/benar
 * (bukan pilihan merugi atau berisiko negatif terhadap laju bisnis & kualitas kerja).
 */
export function isCorrectStudyCaseChoice(choice: EventChoice): boolean {
  if (choice.impactKind === 'loss' || choice.impactKind === 'risky') return false;
  if ((choice.momentumDeltaPct ?? 0) < 0) return false;
  if ((choice.qualityDeltaAll ?? 0) < 0) return false;
  if ((choice.qualityDeltaDept?.delta ?? 0) < 0) return false;
  return (
    choice.impactKind === 'profit' ||
    choice.impactKind === 'balanced' ||
    (choice.momentumDeltaPct ?? 0) > 0
  );
}

export function getStudyCasesByLevel(level: number): CorporateEvent[] {
  return STUDY_CASES_200.filter((sc) => sc.targetLevel === level);
}

/**
 * Memilih Study Case spesial saat perusahaan baru naik ke `targetLevel` (Level 2..20).
 * Mengutamakan kasus pada level tersebut yang belum pernah dilihat atau belum terjawab benar.
 */
export function pickLevelUpStudyCase(
  targetLevel: number,
  attemptedIds: string[] = [],
  solvedIds: string[] = []
): CorporateEvent {
  const attemptedSet = new Set(attemptedIds);
  const solvedSet = new Set(solvedIds);
  const exactPool = STUDY_CASES_200.filter((sc) => sc.targetLevel === targetLevel);
  const unseenExact = exactPool.filter((sc) => !attemptedSet.has(sc.id));
  const unsolvedExact = exactPool.filter((sc) => !solvedSet.has(sc.id));
  const pool =
    unseenExact.length > 0
      ? unseenExact
      : unsolvedExact.length > 0
      ? unsolvedExact
      : exactPool.length > 0
      ? exactPool
      : STUDY_CASES_200;

  const picked = pool[Math.floor(Math.random() * pool.length)];
  return {
    ...picked,
    kind: 'level_study_case',
  };
}

/**
 * Memilih Quest Keputusan Awal Bulan (selalu memiliki 3 opsi jawaban)
 * yang disesuaikan dengan skala level perusahaan saat ini.
 */
export function pickMonthlyQuest(
  companyLevel: number,
  attemptedIds: string[] = [],
  baseQuests: CorporateEvent[] = [],
  solvedIds: string[] = []
): CorporateEvent {
  const attemptedSet = new Set(attemptedIds);
  const solvedSet = new Set(solvedIds);

  const minLvl = Math.max(1, companyLevel - 1);
  const maxLvl = Math.min(20, companyLevel + 1);
  const levelCases = STUDY_CASES_200.filter(
    (sc) => (sc.targetLevel ?? 1) >= minLvl && (sc.targetLevel ?? 1) <= maxLvl
  );

  const combinedPool: CorporateEvent[] = [
    ...levelCases,
    ...(companyLevel >= 3 ? baseQuests.filter((q) => q.choices.length >= 3) : []),
  ];

  const unseen = combinedPool.filter((q) => !attemptedSet.has(q.id));
  const unsolved = combinedPool.filter((q) => !solvedSet.has(q.id));
  const finalPool =
    unseen.length > 0
      ? unseen
      : unsolved.length > 0
      ? unsolved
      : combinedPool.length > 0
      ? combinedPool
      : STUDY_CASES_200;

  const picked = finalPool[Math.floor(Math.random() * finalPool.length)];
  return {
    ...picked,
    kind: 'monthly_quest',
  };
}
