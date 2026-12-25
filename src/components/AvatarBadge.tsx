import React, { useEffect, useState } from 'react';
import {
  getAvatarStyleById,
  resolveFallbackAvatarId,
} from '../data/avatarCatalog';
import { DEPARTMENT_META, formatCompactIDR } from '../utils/formatters';
import { CharacterArtSvg } from './CharacterArtSvg';

interface AvatarBadgeProps {
  name: string;
  initials: string;
  avatarId?: string;
  avatarUrl?: string;
  department: keyof typeof DEPARTMENT_META;
  size?: 'sm' | 'md' | 'lg';
}

export const AvatarBadge: React.FC<AvatarBadgeProps> = ({
  name,
  initials,
  avatarId,
  avatarUrl,
  size = 'md',
}) => {
  const effectiveId = avatarId || resolveFallbackAvatarId(name, avatarUrl);
  const styleSpec = getAvatarStyleById(effectiveId);
  const resolvedImageUrl = styleSpec?.imageUrl;

  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [effectiveId, resolvedImageUrl]);

  const sizeClass =
    size === 'lg'
      ? 'w-14 h-14'
      : size === 'sm'
      ? 'w-9 h-9'
      : 'w-11 h-11';

  const altText = styleSpec
    ? `Ilustrasi ${name} (${styleSpec.styleLabel})`
    : `Ilustrasi ${name} (${initials})`;

  if (resolvedImageUrl && !imgError) {
    return (
      <img
        src={resolvedImageUrl}
        alt={altText}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${sizeClass} rounded-xl object-cover border border-slate-200 shrink-0 bg-slate-100`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-xl overflow-hidden border border-slate-200 shrink-0 bg-slate-100 select-none`}
      aria-label={altText}
      title={styleSpec ? `${styleSpec.name} · ${styleSpec.styleLabel}` : name}
    >
      <CharacterArtSvg styleId={styleSpec?.id ?? effectiveId} />
    </div>
  );
};

interface EmptyMetricProps {
  label: string;
  value: number;
}

export const CompactMoney: React.FC<EmptyMetricProps> = ({ label, value }) => (
  <div className="flex flex-col">
    <span className="text-[11px] text-slate-500">{label}</span>
    <span className="font-mono text-xs font-semibold tabular-nums text-slate-900">
      {formatCompactIDR(value)}
    </span>
  </div>
);
