export type AvatarGender = 'male' | 'female';

export interface AvatarStyleSpec {
  id: string;
  gender: AvatarGender;
  name: string;
  styleLabel: string;
  imageUrl: string;
}

const ASSET_BASE = `${import.meta.env.BASE_URL}src/assets/images/`;

export const AVATAR_CATALOG: AvatarStyleSpec[] = [
  // 7 Karakter Anime Profesional Cowo
  {
    id: 'art_m_01',
    gender: 'male',
    name: 'Arjuna',
    styleLabel: 'Jas Navy Eksekutif',
    imageUrl: `${ASSET_BASE}art_ceo_anime_male_1797096577461.jpg`,
  },
  {
    id: 'art_m_02',
    gender: 'male',
    name: 'Raka',
    styleLabel: 'Kacamata Tech Blazer',
    imageUrl: `${ASSET_BASE}anime_pro_male_02_1797113166273.jpg`,
  },
  {
    id: 'art_m_03',
    gender: 'male',
    name: 'Darma',
    styleLabel: 'Kemeja Putih & Dasi Emerald',
    imageUrl: `${ASSET_BASE}anime_pro_male_03_1797113166335.jpg`,
  },
  {
    id: 'art_m_04',
    gender: 'male',
    name: 'Wibowo',
    styleLabel: 'Direktur Senior Charcoal',
    imageUrl: `${ASSET_BASE}anime_pro_male_04_1797113166468.jpg`,
  },
  {
    id: 'art_m_05',
    gender: 'male',
    name: 'Bima',
    styleLabel: 'Blazer & Turtleneck Navy',
    imageUrl: `${ASSET_BASE}anime_pro_male_05_1797163945139.jpg`,
  },
  {
    id: 'art_m_06',
    gender: 'male',
    name: 'Gibran',
    styleLabel: 'Jas Charcoal & Dasi Marun',
    imageUrl: `${ASSET_BASE}anime_pro_male_06_1797163944820.jpg`,
  },
  {
    id: 'art_m_07',
    gender: 'male',
    name: 'Tama',
    styleLabel: 'Rompi Kantor & Kemeja Biru',
    imageUrl: `${ASSET_BASE}anime_pro_male_07_1797163944559.jpg`,
  },

  // 6 Karakter Anime Profesional Cewe
  {
    id: 'art_f_01',
    gender: 'female',
    name: 'Sinta',
    styleLabel: 'Blazer Charcoal Eksekutif',
    imageUrl: `${ASSET_BASE}anime_pro_female_01_1797113163314.jpg`,
  },
  {
    id: 'art_f_02',
    gender: 'female',
    name: 'Hana',
    styleLabel: 'Hijab Mauve & Blazer Navy',
    imageUrl: `${ASSET_BASE}anime_pro_female_02_1797113165650.jpg`,
  },
  {
    id: 'art_f_03',
    gender: 'female',
    name: 'Kirana',
    styleLabel: 'Kacamata Bulat & Blazer Marun',
    imageUrl: `${ASSET_BASE}anime_pro_female_03_1797113166692.jpg`,
  },
  {
    id: 'art_f_04',
    gender: 'female',
    name: 'Nadia',
    styleLabel: 'Ponytail & Blazer Emerald',
    imageUrl: `${ASSET_BASE}anime_pro_female_04_1797163945535.jpg`,
  },
  {
    id: 'art_f_05',
    gender: 'female',
    name: 'Alya',
    styleLabel: 'Hijab Sage & Blazer Krem',
    imageUrl: `${ASSET_BASE}anime_pro_female_05_1797163946479.jpg`,
  },
  {
    id: 'art_f_06',
    gender: 'female',
    name: 'Mika',
    styleLabel: 'Bob Pendek & Kacamata Cat-Eye',
    imageUrl: `${ASSET_BASE}anime_pro_female_06_1797163946587.jpg`,
  },
];

const LEGACY_AVATAR_ALIAS: Record<string, string> = {
  art_m_08: 'art_m_05',
  art_m_09: 'art_m_06',
  art_m_10: 'art_m_07',
  art_f_07: 'art_f_03',
  art_f_08: 'art_f_04',
  art_f_09: 'art_f_05',
  art_f_10: 'art_f_06',
};

export const MALE_AVATARS = AVATAR_CATALOG.filter((a) => a.gender === 'male');
export const FEMALE_AVATARS = AVATAR_CATALOG.filter((a) => a.gender === 'female');

export function getAvatarStyleById(id?: string): AvatarStyleSpec | undefined {
  if (!id) return undefined;
  const resolvedId = LEGACY_AVATAR_ALIAS[id] ?? id;
  return AVATAR_CATALOG.find((a) => a.id === resolvedId);
}

export function pickRandomAvatarByGender(gender: AvatarGender): AvatarStyleSpec {
  const pool = gender === 'male' ? MALE_AVATARS : FEMALE_AVATARS;
  return pool[Math.floor(Math.random() * pool.length)];
}

const FEMALE_NAME_HINTS = [
  'nadia', 'citra', 'putri', 'sari', 'laras', 'maya', 'intan', 'aulia', 'dina', 'tari',
  'rina', 'vina', 'alya', 'bella', 'clara', 'devi', 'elsa', 'farah', 'gita', 'hana',
  'indah', 'jasmine', 'kartika', 'laila', 'melati', 'nabila', 'olivia', 'puspita',
  'qisya', 'ratna', 'sinta', 'tiara', 'utari', 'vania', 'wulan', 'yuni', 'zahra',
  'anisa', 'bulan', 'dinda', 'fitria', 'gresia', 'helena', 'kirana', 'marsha',
  'nayla', 'priska', 'raisa', 'sekar', 'tania',
];

export function resolveFallbackAvatarId(name: string, avatarUrl?: string): string {
  if (avatarUrl) {
    const fileName = avatarUrl.split('/').pop();
    const matched = AVATAR_CATALOG.find(
      (a) => a.imageUrl === avatarUrl || (fileName && a.imageUrl.endsWith(`/${fileName}`))
    );
    if (matched) return matched.id;
  }
  const lower = name.trim().toLowerCase();
  const isLikelyFemale = FEMALE_NAME_HINTS.some(
    (hint) => lower === hint || lower.startsWith(`${hint} `)
  );
  const pool = isLikelyFemale ? FEMALE_AVATARS : MALE_AVATARS;
  let hash = 0;
  for (let i = 0; i < lower.length; i++) {
    hash = (hash * 31 + lower.charCodeAt(i)) >>> 0;
  }
  return pool[hash % pool.length].id;
}
