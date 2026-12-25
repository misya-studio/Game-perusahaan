import React, { useId } from 'react';

interface CharacterArtSvgProps {
  styleId: string;
  className?: string;
}

interface AnimeColors {
  bgTop: string;
  bgBottom: string;
  glow: string;
  skin: string;
  skinShadow: string;
  hair: string;
  hairHighlight: string;
  jacket: string;
  jacketShade: string;
  shirt: string;
  tie?: string;
}

function renderAnimeEyes(
  irisColor: string,
  eyelashFemale: boolean,
  glasses: 'none' | 'rect' | 'round' | 'cateye' | 'rimless' = 'none'
) {
  return (
    <>
      {/* Eyebrows */}
      <path
        d="M42,46 Q49,43.5 55,45.5"
        fill="none"
        stroke="#0F172A"
        strokeWidth={eyelashFemale ? '2' : '2.6'}
        strokeLinecap="round"
      />
      <path
        d="M65,45.5 Q71,43.5 78,46"
        fill="none"
        stroke="#0F172A"
        strokeWidth={eyelashFemale ? '2' : '2.6'}
        strokeLinecap="round"
      />

      {/* Sclera */}
      <ellipse cx="48.5" cy="53" rx="5.2" ry="3.8" fill="#FFFFFF" />
      <ellipse cx="71.5" cy="53" rx="5.2" ry="3.8" fill="#FFFFFF" />

      {/* Iris & Pupil */}
      <circle cx="48.8" cy="53.2" r="3.1" fill={irisColor} />
      <circle cx="71.2" cy="53.2" r="3.1" fill={irisColor} />
      <circle cx="48.8" cy="53.4" r="1.5" fill="#0F172A" />
      <circle cx="71.2" cy="53.4" r="1.5" fill="#0F172A" />

      {/* Anime Eye Highlights */}
      <circle cx="47.4" cy="51.9" r="1.15" fill="#FFFFFF" />
      <circle cx="69.8" cy="51.9" r="1.15" fill="#FFFFFF" />
      <circle cx="50.2" cy="54.4" r="0.6" fill="#FFFFFF" opacity="0.85" />
      <circle cx="72.6" cy="54.4" r="0.6" fill="#FFFFFF" opacity="0.85" />

      {/* Upper Eyelash Line */}
      <path
        d={eyelashFemale ? 'M42.2,52.2 Q48.5,48.2 54.4,52' : 'M43,51.6 Q48.5,48.8 54,51.6'}
        fill="none"
        stroke="#0F172A"
        strokeWidth={eyelashFemale ? '2.4' : '2.1'}
        strokeLinecap="round"
      />
      <path
        d={eyelashFemale ? 'M65.6,52 Q71.5,48.2 77.8,52.2' : 'M66,51.6 Q71.5,48.8 77,51.6'}
        fill="none"
        stroke="#0F172A"
        strokeWidth={eyelashFemale ? '2.4' : '2.1'}
        strokeLinecap="round"
      />

      {/* Nose & Anime Smile */}
      <path
        d="M59.2,57.5 L58.4,61.2 L60.8,61.6"
        fill="none"
        stroke="#9A5B3C"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={eyelashFemale ? 'M53.5,67.2 Q60,71.2 66.5,67.2' : 'M53,67.5 Q60,70.6 67,67.2'}
        fill="none"
        stroke={eyelashFemale ? '#9F1239' : '#7C3E24'}
        strokeWidth="1.9"
        strokeLinecap="round"
      />

      {/* Glasses */}
      {glasses === 'rect' && (
        <g stroke="#1E293B" strokeWidth="1.9" fill="#E0F2FE" fillOpacity="0.18">
          <rect x="41.5" y="48.5" width="14.5" height="9.5" rx="2.2" />
          <rect x="64" y="48.5" width="14.5" height="9.5" rx="2.2" />
          <line x1="56" y1="52.2" x2="64" y2="52.2" fill="none" />
        </g>
      )}
      {glasses === 'round' && (
        <g stroke="#334155" strokeWidth="1.8" fill="#E0F2FE" fillOpacity="0.16">
          <circle cx="48.8" cy="53" r="7.2" />
          <circle cx="71.2" cy="53" r="7.2" />
          <line x1="56" y1="52.5" x2="64" y2="52.5" fill="none" />
        </g>
      )}
      {glasses === 'cateye' && (
        <g stroke="#0F172A" strokeWidth="1.9" fill="#E0F2FE" fillOpacity="0.16">
          <path d="M40.5,48.5 L56,50.2 L54.5,57.5 Q47,58.5 41.5,55 Z" />
          <path d="M79.5,48.5 L64,50.2 L65.5,57.5 Q73,58.5 78.5,55 Z" />
          <line x1="56" y1="51.5" x2="64" y2="51.5" fill="none" />
        </g>
      )}
      {glasses === 'rimless' && (
        <g stroke="#64748B" strokeWidth="1.4" fill="#FFFFFF" fillOpacity="0.14">
          <rect x="42" y="49" width="14" height="8.5" rx="1.5" />
          <rect x="64" y="49" width="14" height="8.5" rx="1.5" />
          <line x1="56" y1="52.2" x2="64" y2="52.2" stroke="#475569" strokeWidth="1.6" fill="none" />
        </g>
      )}
    </>
  );
}

export const CharacterArtSvg: React.FC<CharacterArtSvgProps> = ({ styleId, className = '' }) => {
  const uid = useId().replace(/:/g, '');

  const renderCharacter = () => {
    // Shared Anime Bust Helper
    const renderMaleBase = (
      c: AnimeColors,
      hairVariant: 'swept' | 'parted' | 'crew' | 'slick' | 'tousled' | 'senior',
      glasses: 'none' | 'rect' | 'round' | 'rimless' = 'none',
      outfit: 'blazer_turtleneck' | 'cardigan_tie' | 'vest_shirt' | 'suit_tie' = 'suit_tie',
      lightBeard = false
    ) => (
      <>
        <defs>
          <linearGradient id={`bg_${uid}`} x1="0" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor={c.bgTop} />
            <stop offset="100%" stopColor={c.bgBottom} />
          </linearGradient>
        </defs>
        <rect width="120" height="120" fill={`url(#bg_${uid})`} />
        <circle cx="60" cy="52" r="42" fill={c.glow} opacity="0.22" />

        {/* Jacket / Torso */}
        <path
          d="M18,120 C21,90 38,83 60,83 C82,83 99,90 102,120 Z"
          fill={c.jacket}
          stroke="#0F172A"
          strokeWidth="2.3"
        />

        {outfit === 'blazer_turtleneck' && (
          <>
            <path d="M46,83 L60,115 L74,83 Z" fill={c.shirt} stroke="#0F172A" strokeWidth="1.8" />
            <rect x="50" y="76" width="20" height="12" rx="4" fill={c.shirt} stroke="#0F172A" strokeWidth="1.8" />
          </>
        )}

        {outfit === 'cardigan_tie' && (
          <>
            <polygon points="46,83 60,115 74,83" fill={c.shirt} stroke="#0F172A" strokeWidth="1.8" />
            <polygon points="57,88 60,117 63,88" fill={c.tie ?? '#0F766E'} />
          </>
        )}

        {outfit === 'vest_shirt' && (
          <>
            <path d="M44,83 L60,114 L76,83 Z" fill={c.shirt} stroke="#0F172A" strokeWidth="1.8" />
            <path d="M46,83 L55,92 L60,86 L65,92 L74,83" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.6" />
          </>
        )}

        {outfit === 'suit_tie' && (
          <>
            <polygon points="46,83 60,116 74,83" fill={c.shirt} stroke="#0F172A" strokeWidth="1.8" />
            <polygon points="56.5,87 60,118 63.5,87" fill={c.tie ?? '#047857'} stroke="#0F172A" strokeWidth="1.2" />
            <path d="M35,88 L46,112 L50,86" fill="none" stroke={c.jacketShade} strokeWidth="2.2" />
            <path d="M85,88 L74,112 L70,86" fill="none" stroke={c.jacketShade} strokeWidth="2.2" />
          </>
        )}

        {/* Neck & Chin Shadow */}
        {outfit !== 'blazer_turtleneck' && (
          <>
            <rect x="52" y="71" width="16" height="15" rx="5" fill={c.skin} stroke="#0F172A" strokeWidth="2" />
            <path d="M52,74 Q60,80 68,74 L68,79 Q60,82 52,79 Z" fill={c.skinShadow} />
          </>
        )}

        {/* Ears */}
        <ellipse cx="37.5" cy="54" rx="3.8" ry="6" fill={c.skin} stroke="#0F172A" strokeWidth="2" />
        <ellipse cx="82.5" cy="54" rx="3.8" ry="6" fill={c.skin} stroke="#0F172A" strokeWidth="2" />

        {/* Anime Head & Jawline */}
        <path
          d="M39,49 C39,30 81,30 81,49 C81,64 73,74 60,77 C47,74 39,64 39,49 Z"
          fill={c.skin}
          stroke="#0F172A"
          strokeWidth="2.2"
        />

        {lightBeard && (
          <path
            d="M42,63 C44,72 52,77 60,77 C68,77 76,72 78,63 C74,69 68,72 60,72 C52,72 46,69 42,63 Z"
            fill="#334155"
            opacity="0.32"
          />
        )}

        {renderAnimeEyes('#3F2312', false, glasses)}

        {/* Anime Hair Variations */}
        {hairVariant === 'swept' && (
          <>
            <path
              d="M36,50 C34,27 50,17 65,19 C78,20 87,30 84,50 C81,40 74,34 65,36 L58,42 L54,35 C46,36 40,41 36,50 Z"
              fill={c.hair}
              stroke="#0F172A"
              strokeWidth="2.2"
            />
            <path d="M46,27 Q60,23 73,29" fill="none" stroke={c.hairHighlight} strokeWidth="2.2" strokeLinecap="round" opacity="0.55" />
          </>
        )}
        {hairVariant === 'parted' && (
          <>
            <path
              d="M36,50 C35,27 52,18 68,20 C81,22 86,33 83,50 C79,38 69,34 59,36 L51,43 L49,36 C43,38 39,43 36,50 Z"
              fill={c.hair}
              stroke="#0F172A"
              strokeWidth="2.2"
            />
            <path d="M44,28 Q56,23 68,27" fill="none" stroke={c.hairHighlight} strokeWidth="2" strokeLinecap="round" opacity="0.5" />
          </>
        )}
        {hairVariant === 'crew' && (
          <>
            <path
              d="M37,48 C37,25 50,20 60,20 C70,20 83,25 83,48 C79,37 71,33 60,33 C49,33 41,37 37,48 Z"
              fill={c.hair}
              stroke="#0F172A"
              strokeWidth="2.2"
            />
            <path d="M46,26 Q60,23 74,26" fill="none" stroke={c.hairHighlight} strokeWidth="2" strokeLinecap="round" opacity="0.45" />
          </>
        )}
        {hairVariant === 'slick' && (
          <>
            <path
              d="M37,49 C35,25 50,18 62,19 C76,19 85,28 83,49 C79,36 69,31 58,32 C47,33 40,38 37,49 Z"
              fill={c.hair}
              stroke="#0F172A"
              strokeWidth="2.2"
            />
            <path d="M43,28 Q59,22 76,28" fill="none" stroke={c.hairHighlight} strokeWidth="2.4" strokeLinecap="round" opacity="0.6" />
          </>
        )}
        {hairVariant === 'tousled' && (
          <>
            <path
              d="M35,51 C33,27 47,17 62,18 C77,18 87,29 85,51 C80,41 75,36 69,38 L64,44 L60,36 L52,43 L48,36 C42,38 38,43 35,51 Z"
              fill={c.hair}
              stroke="#0F172A"
              strokeWidth="2.2"
            />
            <path d="M45,27 Q60,22 75,27" fill="none" stroke={c.hairHighlight} strokeWidth="2" strokeLinecap="round" opacity="0.5" />
          </>
        )}
        {hairVariant === 'senior' && (
          <>
            <path
              d="M37,49 C36,26 49,19 60,19 C72,19 84,26 83,49 C78,36 68,32 58,33 C47,34 41,39 37,49 Z"
              fill={c.hair}
              stroke="#0F172A"
              strokeWidth="2.2"
            />
            <path d="M44,27 Q60,22 76,27" fill="none" stroke="#E2E8F0" strokeWidth="2.3" strokeLinecap="round" opacity="0.7" />
          </>
        )}
      </>
    );

    const renderFemaleBase = (
      c: AnimeColors,
      hairVariant: 'ponytail' | 'hijab' | 'bob' | 'bun' | 'long_wavy' | 'straight_clip',
      glasses: 'none' | 'rect' | 'round' | 'cateye' = 'none',
      hijabColor?: string
    ) => (
      <>
        <defs>
          <linearGradient id={`bg_${uid}`} x1="0" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor={c.bgTop} />
            <stop offset="100%" stopColor={c.bgBottom} />
          </linearGradient>
        </defs>
        <rect width="120" height="120" fill={`url(#bg_${uid})`} />
        <circle cx="60" cy="52" r="42" fill={c.glow} opacity="0.22" />

        {/* Back Hair Layers */}
        {hairVariant === 'ponytail' && (
          <path
            d="M74,24 C89,26 95,46 89,68 C83,56 79,44 74,34 Z"
            fill={c.hair}
            stroke="#0F172A"
            strokeWidth="2.2"
          />
        )}
        {hairVariant === 'bun' && (
          <circle cx="60" cy="21" r="10.5" fill={c.hair} stroke="#0F172A" strokeWidth="2.2" />
        )}
        {hairVariant === 'long_wavy' && (
          <path
            d="M32,46 C31,20 89,20 88,46 C91,68 92,86 84,96 L36,96 C28,86 29,68 32,46 Z"
            fill={c.hair}
            stroke="#0F172A"
            strokeWidth="2.2"
          />
        )}
        {hairVariant === 'straight_clip' && (
          <path
            d="M33,46 C32,21 88,21 87,46 L89,90 L31,90 Z"
            fill={c.hair}
            stroke="#0F172A"
            strokeWidth="2.2"
          />
        )}
        {hairVariant === 'bob' && (
          <path
            d="M33,47 C32,22 88,22 87,47 L86,74 L34,74 Z"
            fill={c.hair}
            stroke="#0F172A"
            strokeWidth="2.2"
          />
        )}
        {hairVariant === 'hijab' && (
          <path
            d="M30,52 C30,19 90,19 90,52 C91,72 86,88 78,94 L42,94 C34,88 29,72 30,52 Z"
            fill={hijabColor ?? '#64748B'}
            stroke="#0F172A"
            strokeWidth="2.3"
          />
        )}

        {/* Executive Blazer & Blouse */}
        <path
          d="M21,120 C24,91 40,84 60,84 C80,84 96,91 99,120 Z"
          fill={c.jacket}
          stroke="#0F172A"
          strokeWidth="2.3"
        />
        <polygon points="48,84 60,115 72,84" fill={c.shirt} stroke="#0F172A" strokeWidth="1.8" />
        {/* Lapel Pin */}
        <circle cx="77" cy="98" r="2.1" fill="#FDE047" stroke="#0F172A" strokeWidth="1" />

        {/* Neck */}
        {hairVariant !== 'hijab' && (
          <>
            <rect x="53" y="71" width="14" height="15" rx="5" fill={c.skin} stroke="#0F172A" strokeWidth="2" />
            <path d="M53,74 Q60,79 67,74 L67,78 Q60,81 53,78 Z" fill={c.skinShadow} />
          </>
        )}

        {/* Ears / Pearl Studs */}
        {hairVariant !== 'hijab' && (
          <>
            <ellipse cx="38.5" cy="54" rx="3.4" ry="5.5" fill={c.skin} stroke="#0F172A" strokeWidth="1.9" />
            <ellipse cx="81.5" cy="54" rx="3.4" ry="5.5" fill={c.skin} stroke="#0F172A" strokeWidth="1.9" />
            <circle cx="38.5" cy="58.5" r="2" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1" />
            <circle cx="81.5" cy="58.5" r="2" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1" />
          </>
        )}

        {/* Anime Face */}
        <path
          d="M40,49 C40,31 80,31 80,49 C80,64 72,74 60,76 C48,74 40,64 40,49 Z"
          fill={c.skin}
          stroke="#0F172A"
          strokeWidth="2.2"
        />

        {/* Subtle Cheek Blush */}
        <ellipse cx="46" cy="59.5" rx="3.6" ry="1.8" fill="#FB7185" opacity="0.28" />
        <ellipse cx="74" cy="59.5" rx="3.6" ry="1.8" fill="#FB7185" opacity="0.28" />

        {renderAnimeEyes('#3A2318', true, glasses)}

        {/* Front Hair / Hijab Framing */}
        {hairVariant === 'hijab' ? (
          <>
            <path
              d="M36,49 C36,27 84,27 84,49 C81,37 72,33 60,33 C48,33 39,37 36,49 Z"
              fill={hijabColor ?? '#64748B'}
              stroke="#0F172A"
              strokeWidth="2.1"
            />
            <path
              d="M39,77 Q60,89 81,77"
              fill="none"
              stroke="#0F172A"
              strokeWidth="1.8"
              opacity="0.7"
            />
          </>
        ) : (
          <>
            <path
              d="M37,48 C37,25 83,25 83,48 C77,37 69,34 62,38 L57,43 L54,36 C47,36 41,40 37,48 Z"
              fill={c.hair}
              stroke="#0F172A"
              strokeWidth="2.1"
            />
            <path d="M46,29 Q60,24 74,29" fill="none" stroke={c.hairHighlight} strokeWidth="2" strokeLinecap="round" opacity="0.55" />
            {hairVariant === 'straight_clip' && (
              <rect x="70" y="38" width="8" height="2.6" rx="1.2" fill="#FBBF24" stroke="#0F172A" strokeWidth="0.9" transform="rotate(-16 74 39)" />
            )}
          </>
        )}
      </>
    );

    switch (styleId) {
      case 'art_m_01':
      case 'art_m_05': // Bima — Blazer & Turtleneck Navy
        return renderMaleBase(
          {
            bgTop: '#1E293B',
            bgBottom: '#0F766E',
            glow: '#34D399',
            skin: '#F3C19D',
            skinShadow: '#DCA27B',
            hair: '#3B2314',
            hairHighlight: '#7C5338',
            jacket: '#334155',
            jacketShade: '#1E293B',
            shirt: '#0F172A',
          },
          'swept',
          'none',
          'blazer_turtleneck'
        );

      case 'art_m_02':
      case 'art_m_06': // Kael — Kardigan Produk & Kacamata
        return renderMaleBase(
          {
            bgTop: '#334155',
            bgBottom: '#1D4ED8',
            glow: '#60A5FA',
            skin: '#F5C7A5',
            skinShadow: '#DFAA84',
            hair: '#1E293B',
            hairHighlight: '#64748B',
            jacket: '#475569',
            jacketShade: '#1E293B',
            shirt: '#F8FAFC',
            tie: '#0284C7',
          },
          'parted',
          'rect',
          'cardigan_tie'
        );

      case 'art_m_03':
      case 'art_m_07': // Tama — Rompi Kantor & Kemeja Biru
        return renderMaleBase(
          {
            bgTop: '#475569',
            bgBottom: '#1E293B',
            glow: '#94A3B8',
            skin: '#EAA882',
            skinShadow: '#CE8963',
            hair: '#171717',
            hairHighlight: '#52525B',
            jacket: '#1E293B',
            jacketShade: '#0F172A',
            shirt: '#E0F2FE',
          },
          'crew',
          'none',
          'vest_shirt',
          true
        );

      case 'art_m_04':
      case 'art_m_08': // Gibran — Jas Strategi & Dasi Marun
        return renderMaleBase(
          {
            bgTop: '#0F172A',
            bgBottom: '#1E3A5F',
            glow: '#38BDF8',
            skin: '#F4C4A2',
            skinShadow: '#D9A17D',
            hair: '#0F172A',
            hairHighlight: '#475569',
            jacket: '#1E293B',
            jacketShade: '#0F172A',
            shirt: '#FFFFFF',
            tie: '#9F1239',
          },
          'slick',
          'none',
          'suit_tie'
        );

      case 'art_m_09': // Sena — Smart Casual Blazer
        return renderMaleBase(
          {
            bgTop: '#3F6212',
            bgBottom: '#1E293B',
            glow: '#A3E635',
            skin: '#F2BF99',
            skinShadow: '#D99E76',
            hair: '#451A03',
            hairHighlight: '#92400E',
            jacket: '#334155',
            jacketShade: '#0F172A',
            shirt: '#FEF3C7',
            tie: '#059669',
          },
          'tousled',
          'round',
          'cardigan_tie'
        );

      case 'art_m_10': // Hendra — Penasihat Senior Rimless
        return renderMaleBase(
          {
            bgTop: '#1E1B4B',
            bgBottom: '#0F172A',
            glow: '#818CF8',
            skin: '#ECC19E',
            skinShadow: '#D09F7B',
            hair: '#334155',
            hairHighlight: '#CBD5E1',
            jacket: '#1E293B',
            jacketShade: '#0F172A',
            shirt: '#F8FAFC',
            tie: '#475569',
          },
          'senior',
          'rimless',
          'suit_tie'
        );

      case 'art_f_01':
      case 'art_f_04': // Nadia — Ponytail & Blazer Emerald
        return renderFemaleBase(
          {
            bgTop: '#0F766E',
            bgBottom: '#1E293B',
            glow: '#5EEAD4',
            skin: '#F7C9A7',
            skinShadow: '#E0A782',
            hair: '#1E1B4B',
            hairHighlight: '#6366F1',
            jacket: '#047857',
            jacketShade: '#064E3B',
            shirt: '#FFFFFF',
          },
          'ponytail',
          'none'
        );

      case 'art_f_02':
      case 'art_f_05': // Alya — Hijab Sage & Blazer Krem
        return renderFemaleBase(
          {
            bgTop: '#334155',
            bgBottom: '#0F766E',
            glow: '#6EE7B7',
            skin: '#F5C4A1',
            skinShadow: '#DCA27C',
            hair: '#1E293B',
            hairHighlight: '#475569',
            jacket: '#475569',
            jacketShade: '#334155',
            shirt: '#FFFBEB',
          },
          'hijab',
          'none',
          '#6B9080'
        );

      case 'art_f_03':
      case 'art_f_06': // Mika — Bob Pendek & Kacamata Cat-Eye
        return renderFemaleBase(
          {
            bgTop: '#312E81',
            bgBottom: '#1E293B',
            glow: '#A5B4FC',
            skin: '#F8CCB0',
            skinShadow: '#E1AB88',
            hair: '#3B1D1A',
            hairHighlight: '#7F3D36',
            jacket: '#1E3A5F',
            jacketShade: '#0F172A',
            shirt: '#F8FAFC',
          },
          'bob',
          'cateye'
        );

      case 'art_f_07': // Sekar — Sanggul Rapi & Blazer Marun
        return renderFemaleBase(
          {
            bgTop: '#334155',
            bgBottom: '#0F172A',
            glow: '#94A3B8',
            skin: '#F2C09A',
            skinShadow: '#D79E78',
            hair: '#0F172A',
            hairHighlight: '#475569',
            jacket: '#881337',
            jacketShade: '#4C0519',
            shirt: '#FFFFFF',
          },
          'bun',
          'none'
        );

      case 'art_f_08': // Laras — Blazer Modern & Turtleneck
        return renderFemaleBase(
          {
            bgTop: '#475569',
            bgBottom: '#0F766E',
            glow: '#99F6E4',
            skin: '#F6C6A3',
            skinShadow: '#DFAA84',
            hair: '#451A03',
            hairHighlight: '#92400E',
            jacket: '#1E293B',
            jacketShade: '#0F172A',
            shirt: '#FEF3C7',
          },
          'long_wavy',
          'none'
        );

      case 'art_f_09': // Dina — Hijab Navy & Blazer Abu
        return renderFemaleBase(
          {
            bgTop: '#1E3A8A',
            bgBottom: '#1E293B',
            glow: '#93C5FD',
            skin: '#F4C3A0',
            skinShadow: '#DA9F79',
            hair: '#1E293B',
            hairHighlight: '#475569',
            jacket: '#64748B',
            jacketShade: '#334155',
            shirt: '#FFFFFF',
          },
          'hijab',
          'round',
          '#1E3A5F'
        );

      case 'art_f_10': // Tara — Kardigan Indigo & Kacamata
      default:
        return renderFemaleBase(
          {
            bgTop: '#0F172A',
            bgBottom: '#1E1B4B',
            glow: '#818CF8',
            skin: '#F6C8A8',
            skinShadow: '#DDA580',
            hair: '#171717',
            hairHighlight: '#52525B',
            jacket: '#3730A3',
            jacketShade: '#1E1B4B',
            shirt: '#FFFFFF',
          },
          'straight_clip',
          'rect'
        );
    }
  };

  return (
    <svg
      viewBox="0 0 120 120"
      className={`block w-full h-full ${className}`}
      aria-hidden="true"
    >
      {renderCharacter()}
    </svg>
  );
};
