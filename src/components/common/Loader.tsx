import React from 'react';

interface LoaderProps {
  fullScreen?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const Loader: React.FC<LoaderProps> = ({ fullScreen = false, size = 'md' }) => {
  const spinnerSizes = {
    sm: 'h-6 w-6 border-2',
    md: 'h-10 w-10 border-3',
    lg: 'h-16 w-16 border-4',
  };

  const containerStyle = fullScreen
    ? 'fixed inset-0 z-50 flex items-center justify-center bg-slate-50/80 backdrop-blur-xs'
    : 'flex items-center justify-center p-8 w-full h-full';

  return (
    <div className={containerStyle}>
      <div className="flex flex-col items-center gap-3">
        <div className={`animate-spin rounded-full border-indigo-200 border-t-indigo-600 ${spinnerSizes[size]}`} />
        {fullScreen && <p className="text-sm font-medium text-slate-500 animate-pulse">Falco Connect Loading...</p>}
      </div>
    </div>
  );
};
