import { useMemo, useState } from 'react';
import {
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isSameMonth,
  isSameDay,
  isBefore,
  startOfDay,
  parseISO,
  isValid,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn, toIsoDate } from '@/src/utils/format';

export interface DatePickerProps {
  value: string; // YYYY-MM-DD
  onChange: (dateStr: string) => void;
  disablePast?: boolean;
  label?: string;
  className?: string;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function DatePicker({
  value,
  onChange,
  disablePast = true,
  label,
  className,
}: DatePickerProps) {
  const selectedDate = useMemo(() => {
    if (!value) return new Date();
    const parsed = parseISO(value);
    return isValid(parsed) ? parsed : new Date();
  }, [value]);

  const [viewMonth, setViewMonth] = useState<Date>(() => startOfMonth(selectedDate));
  const today = startOfDay(new Date());

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(viewMonth));
    const end = endOfWeek(endOfMonth(viewMonth));
    return eachDayOfInterval({ start, end });
  }, [viewMonth]);

  const canGoPrevMonth =
    !disablePast || isBefore(startOfMonth(today), startOfMonth(viewMonth));

  return (
    <div className={cn('w-full', className)}>
      {label && (
        <p className="mb-2 text-sm font-medium text-slate-700">{label}</p>
      )}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">
            {format(viewMonth, 'MMMM yyyy')}
          </h3>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={!canGoPrevMonth}
              onClick={() => setViewMonth((prev) => subMonths(prev, 1))}
              aria-label="Previous month"
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMonth((prev) => addMonths(prev, 1))}
              aria-label="Next month"
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 mb-1">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="py-1 text-center text-xs font-medium text-slate-500"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((day) => {
            const iso = toIsoDate(day);
            const inCurrentMonth = isSameMonth(day, viewMonth);
            const isPast = disablePast && isBefore(startOfDay(day), today);
            const isSelected = Boolean(value) && isSameDay(day, selectedDate);
            const isToday = isSameDay(day, today);

            return (
              <button
                key={iso}
                type="button"
                disabled={isPast}
                onClick={() => {
                  if (!inCurrentMonth) {
                    setViewMonth(startOfMonth(day));
                  }
                  onChange(iso);
                }}
                aria-label={format(day, 'EEEE, MMMM d, yyyy')}
                aria-pressed={isSelected}
                className={cn(
                  'relative h-10 w-full rounded-lg text-sm tabular-nums transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                  isSelected
                    ? 'bg-indigo-700 text-white font-semibold shadow-xs cursor-pointer'
                    : isPast
                    ? 'text-slate-300 cursor-not-allowed'
                    : inCurrentMonth
                    ? 'text-slate-800 hover:bg-indigo-50 hover:text-indigo-800 cursor-pointer'
                    : 'text-slate-400 hover:bg-slate-50 cursor-pointer',
                  !isSelected && isToday && 'ring-1 ring-inset ring-indigo-300 font-semibold text-indigo-700'
                )}
              >
                {format(day, 'd')}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
