import React from 'react';
import { getInitials } from '../../utils/helpers';

interface AvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({ name, src, size = 'md', className = '' }) => {
  const sizes = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm font-medium',
    lg: 'h-12 w-12 text-base font-semibold',
    xl: 'h-20 w-20 text-2xl font-bold',
  };

  // Generate deterministic color based on name
  const getAvatarBg = (nameStr: string) => {
    const code = nameStr.charCodeAt(0) || 0;
    const colors = [
      'bg-indigo-100 text-indigo-700 border-indigo-200',
      'bg-emerald-100 text-emerald-700 border-emerald-200',
      'bg-amber-100 text-amber-700 border-amber-200',
      'bg-rose-100 text-rose-700 border-rose-200',
      'bg-sky-100 text-sky-700 border-sky-200',
      'bg-violet-100 text-violet-700 border-violet-200',
    ];
    return colors[code % colors.length];
  };

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        className={`rounded-full object-cover border border-slate-100 shadow-xs ${sizes[size]} ${className}`}
      />
    );
  }

  return (
    <div className={`rounded-full flex items-center justify-center border font-sans select-none shadow-xs ${getAvatarBg(name)} ${sizes[size]} ${className}`}>
      {getInitials(name)}
    </div>
  );
};
