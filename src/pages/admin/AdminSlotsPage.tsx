import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { addDays } from 'date-fns';
import { Trash2, Plus, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { servicesApi } from '@/src/api/servicesApi';
import { slotsApi } from '@/src/api/slotsApi';
import type { Service, TimeSlot } from '@/src/types';
import {
  cn,
  formatDateDisplay,
  formatTimeDisplay,
  formatTimeRange,
  minutesToTime,
  timeToMinutes,
  toIsoDate,
} from '@/src/utils/format';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { Select } from '@/src/components/ui/Select';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { ConfirmDialog } from '@/src/components/ui/ConfirmDialog';
import { EmptyState } from '@/src/components/ui/EmptyState';

const DURATION_OPTIONS = [
  { value: '15', label: '15 minutes' },
  { value: '30', label: '30 minutes' },
  { value: '45', label: '45 minutes' },
  { value: '60', label: '60 minutes' },
  { value: '90', label: '90 minutes' },
  { value: '120', label: '120 minutes' },
];

export function AdminSlotsPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [selectedServiceId, setSelectedServiceId] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>(() => toIsoDate(addDays(new Date(), 1)));
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('19:00');
  const [durationMinutes, setDurationMinutes] = useState('30');

  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [isLoadingServices, setIsLoadingServices] = useState(true);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [slotToDelete, setSlotToDelete] = useState<TimeSlot | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setIsLoadingServices(true);
      try {
        const list = await servicesApi.list();
        if (!active) return;
        setServices(list);
        if (list.length > 0) {
          setSelectedServiceId(list[0].id);
          setDurationMinutes(String(list[0].durationMinutes));
        }
      } catch (err) {
        if (active) toast.error(err instanceof Error ? err.message : 'Unable to load services.');
      } finally {
        if (active) setIsLoadingServices(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const fetchSlots = useCallback(async () => {
    if (!selectedServiceId || !selectedDate) return;
    setIsLoadingSlots(true);
    try {
      const list = await slotsApi.list({
        serviceId: selectedServiceId,
        date: selectedDate,
      });
      setSlots(list);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load slots.');
    } finally {
      setIsLoadingSlots(false);
    }
  }, [selectedServiceId, selectedDate]);

  useEffect(() => {
    fetchSlots();
  }, [fetchSlots]);

  // Preview of slots to be generated
  const preview = useMemo(() => {
    const startMin = timeToMinutes(startTime);
    const endMin = timeToMinutes(endTime);
    const dur = Number(durationMinutes);
    if (Number.isNaN(startMin) || Number.isNaN(endMin) || endMin <= startMin || dur < 15) {
      return { count: 0, sample: [] as string[] };
    }
    const items: string[] = [];
    let cursor = startMin;
    while (cursor + dur <= endMin) {
      items.push(
        `${formatTimeDisplay(minutesToTime(cursor))} – ${formatTimeDisplay(
          minutesToTime(cursor + dur)
        )}`
      );
      cursor += dur;
    }
    return { count: items.length, sample: items.slice(0, 4) };
  }, [startTime, endTime, durationMinutes]);

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedServiceId || !selectedDate) {
      toast.error('Please select a service and date.');
      return;
    }

    setIsGenerating(true);
    try {
      const result = await slotsApi.generate({
        serviceId: selectedServiceId,
        date: selectedDate,
        startTime,
        endTime,
        durationMinutes: Number(durationMinutes),
      });
      if (result.created.length === 0 && result.skippedOverlaps > 0) {
        toast.error('Slot is already added.');
      } else {
        const msg =
          result.skippedOverlaps > 0
            ? `Generated ${result.created.length} slot(s). Skipped ${result.skippedOverlaps} already added slot(s).`
            : `Generated ${result.created.length} slot(s) successfully.`;
        toast.success(msg);
      }
      await fetchSlots();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to generate slots.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!slotToDelete) return;
    setIsDeleting(true);
    try {
      await slotsApi.remove(slotToDelete.id);
      toast.success('Slot removed.');
      setSlotToDelete(null);
      await fetchSlots();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to delete slot.');
    } finally {
      setIsDeleting(false);
    }
  };

  const bookedCount = slots.filter((s) => s.isBooked).length;
  const availableCount = slots.length - bookedCount;
  const selectedService = services.find((s) => s.id === selectedServiceId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
          Time Slots
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Configure working hours and generate non-overlapping slots for any service and date.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Slot Generator Form */}
        <section className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Generate slots</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Existing slots that overlap the selected range are skipped automatically.
            </p>
          </div>

          <form onSubmit={handleGenerate} className="space-y-4">
            <Select
              label="Service"
              value={selectedServiceId}
              disabled={isLoadingServices}
              onChange={(e) => {
                const nextId = e.target.value;
                setSelectedServiceId(nextId);
                const svc = services.find((s) => s.id === nextId);
                if (svc) setDurationMinutes(String(svc.durationMinutes));
              }}
              options={services.map((s) => ({
                value: s.id,
                label: s.isActive ? s.name : `${s.name} (Inactive)`,
              }))}
              required
            />

            <Input
              label="Date"
              type="date"
              min={toIsoDate(new Date())}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              required
            />

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Start time"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
              <Input
                label="End time"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
              />
            </div>

            <Select
              label="Slot duration"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              options={DURATION_OPTIONS}
              required
            />

            {preview.count > 0 && (
              <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3 text-xs text-slate-600 space-y-1">
                <p className="font-medium text-slate-800 tabular-nums">
                  Batch preview: {preview.count} slot(s)
                </p>
                {preview.sample.map((line) => (
                  <p key={line} className="tabular-nums font-mono text-[11px] text-slate-500">
                    {line}
                  </p>
                ))}
                {preview.count > preview.sample.length && (
                  <p className="text-[11px] text-slate-400">
                    + {preview.count - preview.sample.length} more
                  </p>
                )}
              </div>
            )}

            <Button
              type="submit"
              className="w-full"
              isLoading={isGenerating}
              leftIcon={<Plus className="h-4 w-4" />}
            >
              Generate Slots
            </Button>
          </form>
        </section>

        {/* Generated Slots Grid */}
        <section className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {selectedService ? selectedService.name : 'Generated slots'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                {formatDateDisplay(selectedDate, 'EEEE, MMMM d, yyyy')} · {slots.length} total ·{' '}
                {availableCount} available · {bookedCount} booked
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchSlots}
              isLoading={isLoadingSlots}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Refresh
            </Button>
          </div>

          {isLoadingSlots ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {Array.from({ length: 9 }).map((_, idx) => (
                <div key={idx} className="h-20 rounded-lg bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : slots.length === 0 ? (
            <EmptyState
              title="No slots for this date"
              description="Use the generator on the left to create bookable time slots for this service and date."
              compact
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {slots.map((slot) => (
                <div
                  key={slot.id}
                  className={cn(
                    'rounded-lg border p-3.5 flex flex-col justify-between gap-3 transition-colors',
                    slot.isBooked
                      ? 'border-slate-200 bg-slate-50'
                      : 'border-emerald-200/80 bg-emerald-50/25'
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <StatusBadge status={slot.isBooked ? 'booked' : 'available'} />
                    {!slot.isBooked && (
                      <button
                        type="button"
                        title="Delete unused slot"
                        aria-label={`Delete slot ${formatTimeRange(slot.startTime, slot.endTime)}`}
                        onClick={() => setSlotToDelete(slot)}
                        className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="font-mono text-sm font-medium text-slate-900 tabular-nums">
                    {formatTimeRange(slot.startTime, slot.endTime)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        isOpen={Boolean(slotToDelete)}
        onClose={() => setSlotToDelete(null)}
        onConfirm={handleConfirmDelete}
        isLoading={isDeleting}
        title="Delete unused slot?"
        message={
          slotToDelete
            ? `Remove the ${formatTimeRange(slotToDelete.startTime, slotToDelete.endTime)} slot on ${formatDateDisplay(
                slotToDelete.date
              )}? Customers will no longer be able to book it.`
            : ''
        }
        confirmLabel="Delete Slot"
      />
    </div>
  );
}
