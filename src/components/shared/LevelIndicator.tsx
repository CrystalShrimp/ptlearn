/**
 * LevelIndicator - Shared Level/Progress Indicator
 * Displays SRS level as a badge or progress ring.
 */

import React from 'react';

interface LevelIndicatorProps {
  level: number;
  maxLevel?: number;
  variant?: 'badge' | 'ring';
  size?: 'sm' | 'md' | 'lg';
}

const LevelIndicator: React.FC<LevelIndicatorProps> = ({ 
  level, 
  maxLevel = 6, 
  variant = 'badge',
  size = 'sm'
}) => {
  const isMastered = level >= maxLevel;

  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-1 text-sm',
    lg: 'px-3 py-1.5 text-base'
  };

  const colorClasses = isMastered 
    ? 'bg-green-100 text-green-700' 
    : level > 3 
      ? 'bg-blue-100 text-blue-700' 
      : 'bg-gray-200 text-gray-600';

  if (variant === 'ring') {
    const percentage = (level / maxLevel) * 100;
    const ringSize = size === 'sm' ? 24 : size === 'md' ? 32 : 40;
    const strokeWidth = size === 'sm' ? 3 : size === 'md' ? 4 : 5;
    const radius = (ringSize - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (percentage / 100) * circumference;

    return (
      <div className="relative inline-flex items-center justify-center">
        <svg width={ringSize} height={ringSize} className="-rotate-90">
          <circle
            cx={ringSize / 2}
            cy={ringSize / 2}
            r={radius}
            fill="none"
            stroke="#e5e7eb"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={ringSize / 2}
            cy={ringSize / 2}
            r={radius}
            fill="none"
            stroke={isMastered ? '#22c55e' : level > 3 ? '#3b82f6' : '#6b7280'}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        </svg>
        <span 
          className={`absolute text-[10px] font-bold ${isMastered ? 'text-green-600' : 'text-gray-600'}`}
        >
          {level}
        </span>
      </div>
    );
  }

  return (
    <span className={`rounded font-bold ${sizeClasses[size]} ${colorClasses}`}>
      L{level}
    </span>
  );
};

export default LevelIndicator;
