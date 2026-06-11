interface ProgressBarProps {
  percentage: number;
  showLabel?: boolean;
  className?: string;
}

export function ProgressBar({ percentage, showLabel = true, className = '' }: ProgressBarProps) {
  // Clamp percentage between 0 and 100
  const clampedPercentage = Math.max(0, Math.min(100, percentage));

  let bgColor = 'bg-red-600';
  if (clampedPercentage > 70) {
    bgColor = 'bg-green-600';
  } else if (clampedPercentage > 30) {
    bgColor = 'bg-yellow-600';
  }

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <div className="w-full bg-slate-700 rounded-full h-2 overflow-hidden">
        <div
          className={`h-full ${bgColor} transition-all duration-300 ease-out`}
          style={{ width: `${clampedPercentage}%` }}
        />
      </div>
      {showLabel && (
        <span className="text-xs text-slate-400">
          {Math.round(clampedPercentage)}%
        </span>
      )}
    </div>
  );
}
