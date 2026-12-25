import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-8 h-8 rounded-lg',
  md: 'w-9 h-9 rounded-xl',
  lg: 'w-11 h-11 rounded-xl',
};

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'sm', className = '' }) => {
  return (
    <div
      className={`${SIZE_CLASSES[size]} bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-900 border border-emerald-500/40 shadow-xs flex items-center justify-center shrink-0 ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-[68%] h-[68%]"
      >
        {/* Architectural twin corporate towers */}
        <path
          d="M6.5 25V13.5L12.5 10.5V25H6.5Z"
          fill="white"
          fillOpacity="0.88"
        />
        <path
          d="M14.5 25V7.5L21.5 10.5V25H14.5Z"
          fill="white"
        />
        {/* Rising executive chevron & gold apex */}
        <path
          d="M19.5 19.5L25.5 13.5M25.5 13.5H21.2M25.5 13.5V17.8"
          stroke="#FCD34D"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="6" y="25" width="20" height="2" rx="1" fill="#FDE68A" fillOpacity="0.85" />
      </svg>
    </div>
  );
};
