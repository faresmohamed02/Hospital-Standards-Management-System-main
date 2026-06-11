import { PRIORITY_LABELS, type Priority } from '../types';

interface PriorityBadgeProps {
  priority: Priority;
  className?: string;
}

const priorityColorMap = {
  high: {
    bg: 'bg-red-600/20',
    text: 'text-red-400',
  },
  medium: {
    bg: 'bg-yellow-600/20',
    text: 'text-yellow-400',
  },
  low: {
    bg: 'bg-green-600/20',
    text: 'text-green-400',
  },
};

export function PriorityBadge({ priority, className = '' }: PriorityBadgeProps) {
  const colors = priorityColorMap[priority];

  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${colors.bg} ${colors.text} ${className}`}>
      {PRIORITY_LABELS[priority]}
    </span>
  );
}
