import React from 'react';

interface GaugeProps {
  value: number; // 0-100
  color: string;
  label: string;
}

const Gauge: React.FC<GaugeProps> = ({ value, color, label }) => {
  const radius = 28;
  const strokeWidth = 6;
  const normalizedRadius = radius - strokeWidth / 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (value / 100) * circumference;

  return (
    <div className="relative flex flex-col items-center justify-center w-36">
        <svg
            height={radius * 2}
            width={radius * 2}
            className="-rotate-90"
        >
            <circle
                stroke="#e5e7eb"
                className="dark:stroke-gray-600"
                fill="transparent"
                strokeWidth={strokeWidth}
                r={normalizedRadius}
                cx={radius}
                cy={radius}
            />
            <circle
                stroke={color}
                fill="transparent"
                strokeWidth={strokeWidth}
                strokeDasharray={`${circumference} ${circumference}`}
                style={{ strokeDashoffset, transition: 'stroke-dashoffset 0.5s ease-out' }}
                strokeLinecap="round"
                r={normalizedRadius}
                cx={radius}
                cy={radius}
            />
        </svg>
        <div className="absolute flex flex-col items-center justify-center">
             <span className="text-lg font-bold text-gray-800 dark:text-white" style={{ color }}>
                {Math.round(value)}%
             </span>
        </div>
         <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mt-1">{label}</span>
    </div>
  );
};

export default Gauge;
