import { STATUS_LABELS, type Status } from '../types';

interface StatusBadgeProps {
  status: Status;
  className?: string;
}

const statusColorMap = {
  not_started: {
    bg: 'bg-slate-500/20',
    text: 'text-slate-300',
  },
  in_progress: {
    bg: 'bg-blue-600/20',
    text: 'text-blue-400',
  },
  completed: {
    bg: 'bg-green-600/20',
    text: 'text-green-400',
  },
  overdue: {
    bg: 'bg-red-600/20',
    text: 'text-red-400',
  },
  needs_review: {
    bg: 'bg-yellow-600/20',
    text: 'text-yellow-400',
  },
};

export function StatusBadge({ status, className = '' }: StatusBadgeProps) {
  const colors = statusColorMap[status];

  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${colors.bg} ${colors.text} ${className}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}
