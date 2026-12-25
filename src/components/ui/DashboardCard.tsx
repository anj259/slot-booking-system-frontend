import type { ReactNode } from 'react';
import { cn } from '@/src/utils/format';

export interface DashboardCardProps {
  label: string;
  value: string | number;
  helper?: string;
  icon?: ReactNode;
  isLoading?: boolean;
  className?: string;
}

export function DashboardCard({
  label,
  value,
  helper,
  icon,
  isLoading = false,
  className,
}: DashboardCardProps) {
  return (
    <div
      className={cn(
        'rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-3',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-600">{label}</p>
        {icon && (
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-50 text-slate-600 border border-slate-200/70 shrink-0">
            {icon}
          </div>
        )}
      </div>
      {isLoading ? (
        <div className="space-y-2">
          <div className="h-8 w-24 rounded bg-slate-100 animate-pulse" />
          <div className="h-3.5 w-32 rounded bg-slate-100 animate-pulse" />
        </div>
      ) : (
        <div>
          <p className="text-2xl font-semibold tracking-tight text-slate-900 tabular-nums font-display">
            {value}
          </p>
          {helper && <p className="mt-1 text-xs text-slate-500">{helper}</p>}
        </div>
      )}
    </div>
  );
}
