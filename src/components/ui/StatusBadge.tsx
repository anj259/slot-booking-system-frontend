import type { BookingStatus } from '@/src/types';
import { cn } from '@/src/utils/format';

export type BadgeStatus = BookingStatus | 'active' | 'inactive' | 'available' | 'booked';

const styleMap: Record<BadgeStatus, { label: string; className: string }> = {
  confirmed: {
    label: 'Confirmed',
    className: 'bg-indigo-50 text-indigo-800 border-indigo-200/80',
  },
  completed: {
    label: 'Completed',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-rose-50 text-rose-800 border-rose-200/80',
  },
  active: {
    label: 'Active',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
  },
  inactive: {
    label: 'Inactive',
    className: 'bg-slate-100 text-slate-600 border-slate-200',
  },
  available: {
    label: 'Available',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
  },
  booked: {
    label: 'Booked',
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  },
};

export interface StatusBadgeProps {
  status: BadgeStatus;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = styleMap[status];
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap shrink-0',
        config.className,
        className
      )}
    >
      {config.label}
    </span>
  );
}
