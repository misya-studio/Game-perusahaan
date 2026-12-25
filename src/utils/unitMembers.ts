import {
  EducationLevel,
  Employee,
  EmployeeSkills,
  EmployeeTrait,
  UnitMemberProfile,
} from '../types/game';
import {
  TRAITS,
  getSlotById,
  pickDefaultMajorForSlot,
} from '../data/orgTemplates';
import {
  FEMALE_AVATARS,
  MALE_AVATARS,
} from '../data/avatarCatalog';
import {
  EMPLOYEE_NAME_POOL,
  NamePoolEntry,
  normalizePersonName,
} from '../data/namePool';
import {
  computeOverallSkill,
  computeSkillAdjustedSalary,
} from './formatters';

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function seededUnitRandom(seed: number): () => number {
  let s = (seed || 123456789) >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function clampSkill(val: number): number {
  return Math.max(32, Math.min(96, Math.round(val)));
}

function clampStat(val: number, min = 20, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

function pickUniqueMemberName(
  usedNames: Set<string>,
  seed: number,
  fallbackLabel: string
): NamePoolEntry {
  const poolLen = EMPLOYEE_NAME_POOL.length;
  if (poolLen > 0) {
    const startIdx = Math.abs(seed) % poolLen;
    for (let offset = 0; offset < poolLen; offset++) {
      const candidate = EMPLOYEE_NAME_POOL[(startIdx + offset) % poolLen];
      const key = normalizePersonName(candidate.name);
      if (!usedNames.has(key)) {
        usedNames.add(key);
        return candidate;
      }
    }
  }
  let suffix = 2;
  while (true) {
    const fallbackName = `${fallbackLabel} (${suffix})`;
    const key = normalizePersonName(fallbackName);
    if (!usedNames.has(key)) {
      usedNames.add(key);
      return { name: fallbackName, gender: suffix % 2 === 0 ? 'female' : 'male' };
    }
    suffix += 1;
  }
}

function pickMemberEducation(
  emp: Employee,
  rng: () => number
): EducationLevel {
  const r = rng();
  if (emp.employmentClass === 'non_staff') {
    if (r < 0.62) return 'SMA_SMK';
    if (r < 0.92) return 'D3';
    return 'S1';
  }
  if (r < 0.12) return 'D3';
  if (r < 0.86) return 'S1';
  return 'S2';
}

export function generateUnitMemberProfile(
  emp: Employee,
  memberIdx: number, // 1-based index of extra member (1 => member #2)
  usedNames: Set<string>,
  options?: {
    deterministic?: boolean;
    tenureMonths?: number;
    seedSalt?: number;
  }
): UnitMemberProfile {
  const slot = getSlotById(emp.slotId);
  const slotDefaultMarket = slot?.defaultMarketSalary ?? emp.marketSalary;
  const seed = hashString(
    `${emp.slotId}_m_${memberIdx}_${options?.seedSalt ?? (options?.deterministic ? 0 : Date.now())}`
  );
  const rng = options?.deterministic ? seededUnitRandom(seed) : Math.random;

  const entry = pickUniqueMemberName(usedNames, seed + memberIdx * 37, emp.name);
  const avatarPool = entry.gender === 'female' ? FEMALE_AVATARS : MALE_AVATARS;
  const chosenAvatar = avatarPool[(seed + memberIdx * 13) % avatarPool.length];
  const education = pickMemberEducation(emp, rng);
  const major = pickDefaultMajorForSlot(emp.slotId, education, rng() < 0.72 ? 'matching' : 'mismatch');
  const trait = TRAITS[Math.floor(rng() * TRAITS.length) % TRAITS.length];

  // Spread member skill noticeably around a realistic range so pay & output differ clearly
  const skillSpread = Math.round((rng() - 0.48) * 26); // roughly -12 to +13
  const baseTarget = emp.employmentClass === 'non_staff' ? 60 : 72;
  const centerSkill = Math.round(emp.skill * 0.4 + baseTarget * 0.6);

  const skills: EmployeeSkills = {
    kecerdasan: clampSkill(centerSkill + skillSpread + Math.round((rng() - 0.5) * 12)),
    manajerial: clampSkill(centerSkill + skillSpread - 6 + Math.round((rng() - 0.5) * 12)),
    komunikasi: clampSkill(centerSkill + skillSpread + Math.round((rng() - 0.5) * 14)),
    teknis: clampSkill(centerSkill + skillSpread + 2 + Math.round((rng() - 0.5) * 12)),
    disiplin: clampSkill(centerSkill + skillSpread + 2 + Math.round((rng() - 0.5) * 10)),
  };
  const skill = computeOverallSkill(skills);

  const marketSalary = computeSkillAdjustedSalary(slotDefaultMarket, skill, education, 0);
  const baseSalary = computeSkillAdjustedSalary(
    marketSalary,
    skill,
    'S1',
    trait.salaryExpectationMod
  );

  const baseLvl = emp.employmentClass === 'non_staff' ? 1 : 6;
  const maxLvl = emp.employmentClass === 'non_staff' ? 5 : 10;
  const careerLevel = Math.min(
    maxLvl,
    Math.max(baseLvl, baseLvl + Math.floor(Math.max(0, skill - (emp.employmentClass === 'non_staff' ? 52 : 66)) / 8))
  );

  const morale = clampStat(emp.morale + Math.round((rng() - 0.5) * 16), 45, 96);
  const happiness = clampStat((emp.happiness ?? emp.morale) + Math.round((rng() - 0.5) * 16), 45, 96);
  const ambition = clampStat((emp.ambition ?? 76) + Math.round((rng() - 0.5) * 18), 40, 96);
  const workQuality = clampStat(skill * 0.45 + morale * 0.4 + 12 + Math.round((rng() - 0.5) * 10), 45, 98);
  const tenureMonths =
    options?.tenureMonths ??
    Math.max(1, options?.deterministic ? emp.tenureMonths : 1);

  return {
    id: `um_${emp.slotId}_${memberIdx}_${seed.toString(36)}`,
    name: entry.name,
    initials: getInitials(entry.name),
    gender: entry.gender,
    avatarId: chosenAvatar.id,
    avatarUrl: chosenAvatar.imageUrl,
    education,
    major,
    skills,
    skill,
    morale,
    happiness,
    ambition,
    workQuality,
    baseSalary,
    marketSalary,
    bonusPercent: emp.bonusPercent,
    tenureMonths,
    careerLevel,
    trait,
  };
}

/**
 * Ensures emp.unitMembers has length === Math.max(0, unitCount - 1).
 * Preserves existing member profiles and generates deterministic skill-varied profiles for legacy saves.
 */
export function ensureUnitMembers(
  emp: Employee,
  usedNames: Set<string>,
  options?: { deterministic?: boolean }
): UnitMemberProfile[] | undefined {
  const unitCount = Math.max(1, emp.unitCount ?? 1);
  if (unitCount <= 1) return undefined;
  const needed = unitCount - 1;
  const existing = Array.isArray(emp.unitMembers) ? [...emp.unitMembers] : [];
  const next: UnitMemberProfile[] = [];

  for (let i = 0; i < Math.min(needed, existing.length); i++) {
    const m = existing[i];
    if (m && m.name && m.skills && typeof m.baseSalary === 'number') {
      usedNames.add(normalizePersonName(m.name));
      next.push(m);
    } else {
      next.push(
        generateUnitMemberProfile(emp, i + 1, usedNames, {
          deterministic: true,
          tenureMonths: emp.tenureMonths,
          seedSalt: i + 1,
        })
      );
    }
  }

  for (let i = next.length; i < needed; i++) {
    next.push(
      generateUnitMemberProfile(emp, i + 1, usedNames, {
        deterministic: options?.deterministic ?? true,
        tenureMonths: emp.tenureMonths,
        seedSalt: i + 1,
      })
    );
  }

  return next;
}

export interface ResolvedUnitMemberView {
  memberIdx: number;
  isPrimary: boolean;
  id: string;
  employeeNumber: number | undefined;
  name: string;
  initials: string;
  avatarId?: string;
  avatarUrl?: string;
  education: EducationLevel;
  major: string;
  skills: EmployeeSkills;
  skill: number;
  morale: number;
  happiness: number;
  ambition: number;
  workQuality: number;
  baseSalary: number;
  marketSalary: number;
  bonusPercent: number;
  tenureMonths: number;
  careerLevel: number;
  trait: EmployeeTrait;
  lastSpotBonusMonth?: number;
  outputScale: number; // ratio of this member's skill/trait output vs primary employee
}

/**
 * Resolves the exact data to render for memberIdx (0 = primary emp, >= 1 = extra member).
 */
export function resolveUnitMemberView(
  emp: Employee,
  memberIdx: number,
  fallbackUsedNames?: Set<string>
): ResolvedUnitMemberView {
  const unitCount = Math.max(1, emp.unitCount ?? 1);
  const safeIdx = memberIdx >= 0 && memberIdx < unitCount ? memberIdx : 0;

  if (safeIdx === 0) {
    return {
      memberIdx: 0,
      isPrimary: true,
      id: emp.id,
      employeeNumber: emp.employeeNumber,
      name: emp.name,
      initials: emp.initials,
      avatarId: emp.avatarId,
      avatarUrl: emp.avatarUrl,
      education: emp.education,
      major: emp.major,
      skills: emp.skills,
      skill: emp.skill,
      morale: emp.morale,
      happiness: emp.happiness ?? emp.morale,
      ambition: emp.ambition ?? 78,
      workQuality: emp.workQuality ?? 80,
      baseSalary: emp.baseSalary,
      marketSalary: emp.marketSalary,
      bonusPercent: emp.bonusPercent,
      tenureMonths: emp.tenureMonths,
      careerLevel: emp.careerLevel ?? (emp.employmentClass === 'non_staff' ? 1 : 6),
      trait: emp.trait,
      lastSpotBonusMonth: emp.lastSpotBonusMonth,
      outputScale: 1,
    };
  }

  let member: UnitMemberProfile | undefined = emp.unitMembers?.[safeIdx - 1];
  if (!member) {
    const names = fallbackUsedNames ? new Set(fallbackUsedNames) : new Set<string>();
    names.add(normalizePersonName(emp.name));
    member = generateUnitMemberProfile(emp, safeIdx, names, {
      deterministic: true,
      tenureMonths: emp.tenureMonths,
      seedSalt: safeIdx,
    });
  }

  const primarySkill = Math.max(35, emp.skill);
  const skillRatio = Math.max(0.7, Math.min(1.4, member.skill / primarySkill));
  const traitFactor =
    (1 + (member.trait?.productivityMod ?? 0)) /
    Math.max(0.7, 1 + (emp.trait?.productivityMod ?? 0));
  const moraleFactor = (0.55 + (member.morale / 100) * 0.45) / Math.max(0.45, 0.55 + (emp.morale / 100) * 0.45);
  const outputScale = Math.max(0.6, Math.min(1.5, skillRatio * traitFactor * moraleFactor));

  const memberNum =
    emp.memberEmployeeNumbers?.[safeIdx - 1] ??
    (emp.employeeNumber ?? 1) + safeIdx;

  return {
    memberIdx: safeIdx,
    isPrimary: false,
    id: member.id,
    employeeNumber: memberNum,
    name: member.name,
    initials: member.initials,
    avatarId: member.avatarId,
    avatarUrl: member.avatarUrl,
    education: member.education,
    major: member.major,
    skills: member.skills,
    skill: member.skill,
    morale: member.morale,
    happiness: member.happiness,
    ambition: member.ambition,
    workQuality: member.workQuality,
    baseSalary: member.baseSalary,
    marketSalary: member.marketSalary,
    bonusPercent: member.bonusPercent,
    tenureMonths: member.tenureMonths,
    careerLevel: member.careerLevel ?? (emp.employmentClass === 'non_staff' ? 1 : 6),
    trait: member.trait ?? emp.trait,
    lastSpotBonusMonth: member.lastSpotBonusMonth,
    outputScale,
  };
}
