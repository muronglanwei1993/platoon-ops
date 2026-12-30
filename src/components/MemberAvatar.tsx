import React from 'react';
import type { SquadMember } from '../types';

interface Props {
  member?: Pick<SquadMember, 'name' | 'avatar_color' | 'avatar_url'> | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-6 h-6 text-[11px]',
  sm: 'w-7 h-7 text-xs',
  md: 'w-8 h-8 text-xs',
  lg: 'w-11 h-11 text-base',
  xl: 'w-16 h-16 text-2xl',
  '2xl': 'w-24 h-24 text-4xl',
};

export const MemberAvatar: React.FC<Props> = ({ member, size = 'sm', className = '' }) => {
  const sz = SIZE_MAP[size];
  const url = member?.avatar_url?.trim() || '';
  const color = member?.avatar_color || '#D8AE52';
  const name = member?.name || '?';

  if (url && (url.startsWith('data:image/') || url.startsWith('http://') || url.startsWith('https://'))) {
    return (
      <img
        src={url}
        alt={name}
        className={`${sz} rounded-full object-cover shrink-0 border border-[var(--border-strong)] ${className}`}
      />
    );
  }

  const emoji = url.startsWith('emoji:') ? url.slice(6) : '';

  return (
    <span
      className={`${sz} rounded-full flex items-center justify-center font-black shrink-0 select-none ${className}`}
      style={{
        background: color,
        color: '#0c120e',
      }}
    >
      {emoji || name.slice(0, 1)}
    </span>
  );
};
