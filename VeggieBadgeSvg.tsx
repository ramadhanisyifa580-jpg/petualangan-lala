import React from 'react';
import { VeggieId } from '../types/game';

export const VeggieIconSvg: React.FC<{ id: VeggieId; className?: string }> = ({
  id,
  className = 'w-10 h-10',
}) => {
  switch (id) {
    case 'wortel':
      return (
        <svg viewBox="0 0 64 64" className={className}>
          <path d="M32 18 C22 6, 16 10, 24 20 Z" fill="#22C55E" />
          <path d="M32 18 C32 4, 42 4, 36 20 Z" fill="#4ADE80" />
          <path d="M33 18 C42 6, 48 12, 38 20 Z" fill="#16A34A" />
          <path d="M18 22 C18 16, 46 16, 46 22 C44 40, 36 56, 32 60 C28 56, 20 40, 18 22 Z" fill="#FF7A18" />
          <circle cx="27" cy="30" r="2.3" fill="#1E1B2E" />
          <circle cx="37" cy="30" r="2.3" fill="#1E1B2E" />
          <path d="M28 36 Q32 40 36 36" stroke="#7C2D12" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'bayam':
      return (
        <svg viewBox="0 0 64 64" className={className}>
          <path d="M20 44 C8 34, 10 14, 24 16 C28 20, 26 36, 24 44 Z" fill="#16A34A" />
          <path d="M44 44 C56 34, 54 14, 40 16 C36 20, 38 36, 40 44 Z" fill="#16A34A" />
          <path d="M32 52 C16 50, 14 22, 24 10 C29 5, 35 5, 40 10 C50 22, 48 50, 32 52 Z" fill="#22C55E" />
          <path d="M32 51 L32 60" stroke="#15803D" strokeWidth="4" strokeLinecap="round" />
          <circle cx="27" cy="29" r="2.2" fill="#14331E" />
          <circle cx="37" cy="29" r="2.2" fill="#14331E" />
          <path d="M28 35 Q32 39 36 35" stroke="#14331E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'tomat':
      return (
        <svg viewBox="0 0 64 64" className={className}>
          <ellipse cx="32" cy="36" rx="22" ry="19" fill="#EF2D2D" />
          <ellipse cx="23" cy="27" rx="5" ry="3" transform="rotate(-25 23 27)" fill="#FFFFFF" opacity="0.45" />
          <path d="M32 18 L23 12 L27 19 L19 21 L29 22 L32 27 L35 22 L45 21 L37 19 L41 12 Z" fill="#22C55E" />
          <circle cx="26" cy="35" r="2.3" fill="#2A0B0B" />
          <circle cx="38" cy="35" r="2.3" fill="#2A0B0B" />
          <path d="M28 41 Q32 45 36 41" stroke="#450A0A" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'brokoli':
      return (
        <svg viewBox="0 0 64 64" className={className}>
          <path d="M24 34 L40 34 L38 56 C37 59, 27 59, 26 56 Z" fill="#84CC16" />
          <circle cx="20" cy="26" r="10" fill="#15803D" />
          <circle cx="44" cy="26" r="10" fill="#15803D" />
          <circle cx="32" cy="18" r="12" fill="#22C55E" />
          <circle cx="32" cy="28" r="10" fill="#22C55E" />
          <circle cx="28" cy="43" r="2.1" fill="#14331E" />
          <circle cx="36" cy="43" r="2.1" fill="#14331E" />
          <path d="M29 48 Q32 51 35 48" stroke="#14331E" strokeWidth="2.1" fill="none" strokeLinecap="round" />
        </svg>
      );
  }
};
