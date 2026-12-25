import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Calendar,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { servicesApi } from '@/src/api/servicesApi';
import { slotsApi } from '@/src/api/slotsApi';
import { bookingsApi } from '@/src/api/bookingsApi';
import { ApiError } from '@/src/api/httpClient';
import { useAppSelector } from '@/src/store/hooks';
import type { Booking, Service, TimeSlot } from '@/src/types';
import {
  cn,
  formatCurrency,
  formatDateDisplay,
  formatTimeDisplay,
  formatTimeRange,
  isPastDate,
  isUpcomingSlot,
  toIsoDate,
} from '@/src/utils/format';
import { DatePicker } from '@/src/components/ui/DatePicker';
import { Button } from '@/src/components/ui/Button';
import { Textarea } from '@/src/components/ui/Textarea';
import { LoadingSpinner } from '@/src/components/ui/LoadingSpinner';

const STEP_LABELS = ['Service', 'Date', 'Time Slot', 'Confirm'];

export function BookServicePage() {
  const { serviceId } = useParams<{ serviceId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);

  const [allServices, setAllServices] = useState<Service[]>([]);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(() => toIsoDate(new Date()));
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [notes, setNotes] = useState('');

  const [currentStep, setCurrentStep] = useState<number>(2); // 1=service, 2=date, 3=slot, 4=summary/confirm
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  const [isLoadingService, setIsLoadingService] = useState(true);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serviceError, setServiceError] = useState<string | null>(null);
  const [slotError, setSlotError] = useState<string | null>(null);

  // Step 1: Load active services and resolve target serviceId
  useEffect(() => {
    let active = true;
    const init = async () => {
      setIsLoadingService(true);
      setServiceError(null);
      try {
        const list = await servicesApi.list({ activeOnly: true });
        if (!active) return;
        setAllServices(list);
        const match = list.find((s) => s.id === serviceId);
        if (!match) {
          setServiceError('The selected service is unavailable or no longer active.');
          setSelectedService(null);
        } else {
          setSelectedService(match);
          setCurrentStep(2);
        }
      } catch (err) {
        if (active) {
          setServiceError(err instanceof Error ? err.message : 'Failed to load service details.');
        }
      } finally {
        if (active) setIsLoadingService(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [serviceId]);

  // Step 3: Fetch slots whenever service or date changes
  const fetchSlots = useCallback(
    async (svcId: string, date: string) => {
      setIsLoadingSlots(true);
      setSlotError(null);
      try {
        const fetched = await slotsApi.list({ serviceId: svcId, date });
        setSlots(fetched);
        // Clear selection if selected slot disappeared or became booked
        setSelectedSlotId((prev) => {
          if (!prev) return null;
          const stillOpen = fetched.find(
            (s) => s.id === prev && !s.isBooked && isUpcomingSlot(s.date, s.startTime)
          );
          return stillOpen ? prev : null;
        });
      } catch (err) {
        setSlotError(err instanceof Error ? err.message : 'Unable to load slot availability.');
      } finally {
        setIsLoadingSlots(false);
      }
    },
    []
  );

  useEffect(() => {
    if (selectedService && selectedDate && !confirmedBooking) {
      fetchSlots(selectedService.id, selectedDate);
    }
  }, [selectedService, selectedDate, confirmedBooking, fetchSlots]);

  const selectedSlot = useMemo(
    () => slots.find((s) => s.id === selectedSlotId) ?? null,
    [slots, selectedSlotId]
  );

  const openSlotsCount = useMemo(
    () => slots.filter((s) => !s.isBooked && isUpcomingSlot(s.date, s.startTime)).length,
    [slots]
  );

  const handleDateChange = (nextDate: string) => {
    if (isPastDate(nextDate)) return;
    setSelectedDate(nextDate);
    setSelectedSlotId(null);
    setSlotError(null);
  };

  const handleSelectService = (svc: Service) => {
    setSelectedService(svc);
    setSelectedSlotId(null);
    navigate(`/book-service/${svc.id}`, { replace: true });
    setCurrentStep(2);
  };

  const handleConfirmBooking = async () => {
    if (!selectedService || !selectedSlot) return;

    if (!isAuthenticated || !user) {
      toast.error('Please sign in to confirm your booking.');
      navigate('/login', { state: { from: location } });
      return;
    }

    setIsSubmitting(true);
    setSlotError(null);
    try {
      const booking = await bookingsApi.create({
        serviceId: selectedService.id,
        slotId: selectedSlot.id,
        notes: notes.trim() || undefined,
      });
      setConfirmedBooking(booking);
      toast.success('Booking confirmed.');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Could not complete booking. Please try again.';
      toast.error(message);

      // Handle race condition: slot became unavailable while booking
      if (
        err instanceof ApiError &&
        (err.code === 'SLOT_UNAVAILABLE' ||
          err.code === 'SLOT_NOT_FOUND' ||
          err.code === 'SLOT_EXPIRED' ||
          err.status === 409)
      ) {
        setSelectedSlotId(null);
        setCurrentStep(3);
        await fetchSlots(selectedService.id, selectedDate);
      }
      setSlotError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingService) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-20">
        <LoadingSpinner label="Loading booking details..." />
      </div>
    );
  }

  if (serviceError || !selectedService) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="rounded-xl border border-slate-200 bg-white p-8 space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="font-display text-xl font-semibold text-slate-900">
            Service unavailable
          </h1>
          <p className="text-sm text-slate-600">
            {serviceError ?? 'This service could not be found.'}
          </p>
          <Link
            to="/services"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Browse Active Services
          </Link>
        </div>
      </div>
    );
  }

  // Confirmed Screen
  if (confirmedBooking) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h1 className="mt-5 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Booking confirmed
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Your appointment has been locked in and added to your schedule.
          </p>

          <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50/70 p-5 text-left space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="text-xs font-medium text-slate-500">Booking Reference</span>
              <span className="font-mono text-sm font-semibold text-indigo-700 tabular-nums">
                {confirmedBooking.bookingCode}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm pt-1">
              <div>
                <p className="text-xs text-slate-500">Service</p>
                <p className="font-medium text-slate-900 mt-0.5">{confirmedBooking.serviceName}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Date</p>
                <p className="font-medium text-slate-900 mt-0.5">
                  {formatDateDisplay(confirmedBooking.date, 'EEEE, MMM d, yyyy')}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Time</p>
                <p className="font-medium text-slate-900 mt-0.5 tabular-nums">
                  {formatTimeRange(confirmedBooking.startTime, confirmedBooking.endTime)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Duration &amp; Price</p>
                <p className="font-medium text-slate-900 mt-0.5 tabular-nums">
                  {confirmedBooking.durationMinutes} min · {formatCurrency(confirmedBooking.price)}
                </p>
              </div>
            </div>
            {confirmedBooking.notes && (
              <div className="border-t border-slate-200 pt-3">
                <p className="text-xs text-slate-500">Notes</p>
                <p className="text-sm text-slate-700 mt-0.5">{confirmedBooking.notes}</p>
              </div>
            )}
          </div>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/my-bookings"
              className="w-full sm:w-auto inline-flex items-center justify-center rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-800 transition-colors"
            >
              View My Bookings
            </Link>
            <Link
              to="/services"
              className="w-full sm:w-auto inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Book Another Service
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6">
        <Link
          to="/services"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Services
        </Link>
        <h1 className="mt-3 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
          Book {selectedService.name}
        </h1>
      </div>

      {/* Multi-step Progress Bar */}
      <ol className="mb-8 grid grid-cols-4 gap-2 sm:gap-4" aria-label="Booking progress">
        {STEP_LABELS.map((label, idx) => {
          const stepNum = idx + 1;
          const isActive = currentStep === stepNum;
          const isComplete = currentStep > stepNum;
          const canClick =
            stepNum === 1 ||
            stepNum === 2 ||
            (stepNum === 3 && Boolean(selectedDate)) ||
            (stepNum === 4 && Boolean(selectedSlot));

          return (
            <li key={label}>
              <button
                type="button"
                disabled={!canClick}
                onClick={() => canClick && setCurrentStep(stepNum)}
                className={cn(
                  'w-full text-left pt-2.5 border-t-2 transition-colors',
                  isActive
                    ? 'border-indigo-700 text-indigo-800 cursor-pointer'
                    : isComplete
                    ? 'border-emerald-600 text-slate-900 cursor-pointer'
                    : 'border-slate-200 text-slate-400 cursor-not-allowed'
                )}
              >
                <span className="font-mono text-xs tabular-nums">0{stepNum}</span>
                <span className="block text-xs sm:text-sm font-medium truncate mt-0.5">
                  {label}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Main Step Area */}
        <div className="lg:col-span-8 space-y-6">
          {/* Step 1: Service Selection */}
          {currentStep === 1 && (
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-semibold text-slate-900">Select a service</h2>
              <p className="mt-1 text-sm text-slate-500">
                Choose the session you would like to reserve.
              </p>
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {allServices.map((svc) => {
                  const active = svc.id === selectedService.id;
                  return (
                    <button
                      key={svc.id}
                      type="button"
                      onClick={() => handleSelectService(svc)}
                      className={cn(
                        'text-left rounded-xl border p-4 transition-colors cursor-pointer',
                        active
                          ? 'border-indigo-600 bg-indigo-50/40 ring-1 ring-indigo-600'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-slate-500">{svc.category}</span>
                        <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(svc.price)}
                        </span>
                      </div>
                      <p className="mt-1.5 font-semibold text-slate-900">{svc.name}</p>
                      <p className="mt-1 text-xs text-slate-500 tabular-nums">
                        {svc.durationMinutes} minutes
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Step 2: Date Picker */}
          {currentStep === 2 && (
            <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">Select a booking date</h2>
                  <p className="mt-0.5 text-sm text-slate-500">
                    Past dates are disabled. Availability updates automatically.
                  </p>
                </div>
                <span
                  className={cn(
                    'text-xs font-medium tabular-nums',
                    !isLoadingSlots && openSlotsCount === 0
                      ? 'text-slate-400'
                      : 'text-indigo-700'
                  )}
                >
                  {isLoadingSlots
                    ? 'Checking...'
                    : openSlotsCount === 0
                      ? 'No slots on this date'
                      : `${openSlotsCount} open slot(s)`}
                </span>
              </div>

              <div
                className={cn(
                  'transition-all',
                  !isLoadingSlots && openSlotsCount === 0 && 'opacity-70'
                )}
              >
                <DatePicker
                  value={selectedDate}
                  onChange={handleDateChange}
                  disablePast
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <Button variant="outline" onClick={() => setCurrentStep(1)}>
                  Change Service
                </Button>
                <Button
                  onClick={() => setCurrentStep(3)}
                  disabled={isLoadingSlots || openSlotsCount === 0}
                  className={cn(
                    !isLoadingSlots && openSlotsCount === 0 && 'opacity-50 blur-[0.5px]'
                  )}
                >
                  Continue to Time Slots
                </Button>
              </div>
            </section>
          )}

          {/* Step 3 & 4: Time Slot Picker */}
          {currentStep === 3 && (
            <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">Choose an available time</h2>
                  <p className="mt-0.5 text-sm text-slate-500">
                    Showing live slots for{' '}
                    <span className="font-medium text-slate-800">
                      {formatDateDisplay(selectedDate, 'EEEE, MMMM d, yyyy')}
                    </span>
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fetchSlots(selectedService.id, selectedDate)}
                  isLoading={isLoadingSlots}
                  leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                >
                  Refresh
                </Button>
              </div>

              {slotError && (
                <div
                  className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                  role="alert"
                >
                  {slotError}
                </div>
              )}

              {isLoadingSlots ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {Array.from({ length: 8 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="h-14 rounded-lg bg-slate-100 animate-pulse"
                    />
                  ))}
                </div>
              ) : slots.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 py-10 px-4 text-center">
                  <Calendar className="mx-auto h-6 w-6 text-slate-400" />
                  <p className="mt-2 text-sm font-medium text-slate-900">
                    No slots scheduled for this date
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Please pick another date on the calendar to view open appointments.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-4"
                    onClick={() => setCurrentStep(2)}
                  >
                    Choose Another Date
                  </Button>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span>Available: selectable</span>
                    <span aria-hidden="true">·</span>
                    <span>Booked / Passed: disabled</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {slots.map((slot) => {
                      const expired = !isUpcomingSlot(slot.date, slot.startTime);
                      const disabled = slot.isBooked || expired;
                      const isSelected = selectedSlotId === slot.id;

                      return (
                        <button
                          key={slot.id}
                          type="button"
                          disabled={disabled}
                          aria-pressed={isSelected}
                          onClick={() => setSelectedSlotId(slot.id)}
                          className={cn(
                            'rounded-lg border px-3 py-2.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                            isSelected
                              ? 'border-indigo-700 bg-indigo-700 text-white shadow-xs cursor-pointer'
                              : disabled
                              ? 'border-slate-200 bg-slate-100/90 text-slate-400 cursor-not-allowed'
                              : 'border-slate-200 bg-white text-slate-900 hover:border-indigo-400 hover:bg-indigo-50/40 cursor-pointer'
                          )}
                        >
                          <span className="block text-sm font-medium tabular-nums">
                            {formatTimeDisplay(slot.startTime)}
                          </span>
                          <span
                            className={cn(
                              'block text-xs mt-0.5 tabular-nums',
                              isSelected ? 'text-indigo-100' : 'text-slate-500'
                            )}
                          >
                            {slot.isBooked
                              ? 'Booked'
                              : expired
                              ? 'Passed'
                              : `to ${formatTimeDisplay(slot.endTime)}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <Button variant="outline" onClick={() => setCurrentStep(2)}>
                  Back to Date
                </Button>
                <Button
                  disabled={!selectedSlot}
                  onClick={() => setCurrentStep(4)}
                >
                  Review Booking Summary
                </Button>
              </div>
            </section>
          )}

          {/* Step 6 & 7: Summary & Confirm */}
          {currentStep === 4 && selectedSlot && (
            <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-6">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Review &amp; confirm</h2>
                <p className="mt-0.5 text-sm text-slate-500">
                  Double-check your session details before submitting your booking.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-500">Service</span>
                  <span className="font-semibold text-slate-900">{selectedService.name}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-500">Date</span>
                  <span className="font-medium text-slate-900">
                    {formatDateDisplay(selectedSlot.date, 'EEEE, MMMM d, yyyy')}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-500">Time</span>
                  <span className="font-medium text-slate-900 tabular-nums">
                    {formatTimeRange(selectedSlot.startTime, selectedSlot.endTime)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-500">Duration</span>
                  <span className="font-medium text-slate-900 tabular-nums">
                    {selectedService.durationMinutes} minutes
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4 border-t border-slate-200 pt-3">
                  <span className="font-medium text-slate-700">Total Price</span>
                  <span className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(selectedService.price)}
                  </span>
                </div>
              </div>

              <Textarea
                label="Session notes (optional)"
                placeholder="Share any context, goals, or topics you would like to cover..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />

              {slotError && (
                <div
                  className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                  role="alert"
                >
                  {slotError}
                </div>
              )}

              {!isAuthenticated && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  You will be asked to sign in before finalizing this reservation.
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <Button
                  variant="outline"
                  onClick={() => setCurrentStep(3)}
                  disabled={isSubmitting}
                >
                  Change Time
                </Button>
                <Button
                  size="lg"
                  isLoading={isSubmitting}
                  onClick={handleConfirmBooking}
                >
                  {isAuthenticated ? 'Confirm Booking' : 'Sign In & Confirm'}
                </Button>
              </div>
            </section>
          )}
        </div>

        {/* Sticky Booking Summary Sidebar */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="p-5 space-y-4">
            <div>
              <p className="text-xs text-slate-500">{selectedService.category}</p>
              <h3 className="mt-1 font-display text-lg font-semibold text-slate-900">
                {selectedService.name}
              </h3>
            </div>

            <div className="space-y-2.5 border-t border-slate-100 pt-4 text-sm">
              <div className="flex items-center justify-between gap-2 text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-slate-400" />
                  Duration
                </span>
                <span className="font-medium text-slate-900 tabular-nums">
                  {selectedService.durationMinutes} min
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  Date
                </span>
                <span className="font-medium text-slate-900">
                  {formatDateDisplay(selectedDate, 'MMM d, yyyy')}
                </span>
              </div>
              {selectedSlot && (
                <div className="flex items-center justify-between gap-2 text-slate-600">
                  <span>Time</span>
                  <span className="font-medium text-indigo-700 tabular-nums">
                    {formatTimeRange(selectedSlot.startTime, selectedSlot.endTime)}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 pt-4">
              <span className="text-sm font-medium text-slate-700">Price</span>
              <span className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                {formatCurrency(selectedService.price)}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
