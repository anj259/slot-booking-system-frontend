import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { bookingsApi } from '@/src/api/bookingsApi';
import { useAppSelector } from '@/src/store/hooks';
import type { Booking, BookingStatus } from '@/src/types';
import {
  cn,
  formatCurrency,
  formatDateDisplay,
  formatTimeRange,
  isUpcomingSlot,
} from '@/src/utils/format';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { Button } from '@/src/components/ui/Button';
import { ConfirmDialog } from '@/src/components/ui/ConfirmDialog';
import { EmptyState } from '@/src/components/ui/EmptyState';

type TabKey = 'all' | BookingStatus;

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'all', label: 'All Bookings' },
  { key: 'confirmed', label: 'Upcoming' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

export function MyBookingsPage() {
  const { user } = useAppSelector((state) => state.auth);
  const [activeTab, setActiveTab] = useState<TabKey>('all');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const fetchBookings = useCallback(async () => {
    if (!user) return;
    setIsLoading(true);
    setError(null);
    try {
      const result = await bookingsApi.list(
        {
          customerId: user.id,
          status: activeTab === 'all' ? undefined : activeTab,
        },
        page,
        8
      );
      setBookings(result.items);
      setTotal(result.total);
      setTotalPages(result.totalPages);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your bookings.');
    } finally {
      setIsLoading(false);
    }
  }, [user, activeTab, page]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleConfirmCancel = async () => {
    if (!bookingToCancel) return;
    setIsCancelling(true);
    try {
      await bookingsApi.updateStatus(bookingToCancel.id, 'cancelled');
      toast.success('Booking cancelled and slot availability updated.');
      setBookingToCancel(null);
      await fetchBookings();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to cancel booking.');
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">
            My Bookings
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            View your appointment history and manage upcoming confirmed bookings.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchBookings}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Refresh
          </Button>
          <Link
            to="/services"
            className="inline-flex items-center justify-center rounded-lg bg-indigo-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-800 transition-colors whitespace-nowrap"
          >
            Book New Session
          </Link>
        </div>
      </div>

      {/* Segmented Tabs */}
      <div
        role="tablist"
        aria-label="Filter bookings by status"
        className="mb-6 flex items-center gap-1 overflow-x-auto border-b border-slate-200 pb-px"
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setActiveTab(tab.key);
                setPage(1);
              }}
              className={cn(
                'px-4 py-2.5 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer',
                isActive
                  ? 'border-indigo-700 text-indigo-800'
                  : 'border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300'
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800">
          {error}
        </div>
      ) : isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 rounded-xl border border-slate-200 bg-white animate-pulse"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No bookings found"
          description={
            activeTab === 'all'
              ? 'You have not scheduled any sessions yet. Browse active services to reserve a time slot.'
              : `You currently have no ${activeTab === 'confirmed' ? 'upcoming' : activeTab} bookings.`
          }
          action={
            <Link
              to="/services"
              className="inline-flex items-center justify-center rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800"
            >
              Browse Services
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const canCancel =
              booking.status === 'confirmed' &&
              isUpcomingSlot(booking.date, booking.startTime);

            return (
              <article
                key={booking.id}
                className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-xs font-medium text-slate-500 tabular-nums">
                      {booking.bookingCode}
                    </span>
                    <StatusBadge status={booking.status} />
                  </div>
                  <h2 className="font-display text-base font-semibold text-slate-900">
                    {booking.serviceName}
                  </h2>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      {formatDateDisplay(booking.date, 'EEE, MMM d, yyyy')}
                    </span>
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {formatTimeRange(booking.startTime, booking.endTime)}
                    </span>
                  </div>
                  {booking.notes && (
                    <p className="text-xs text-slate-500 pt-1">Note: {booking.notes}</p>
                  )}
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0 border-t sm:border-t-0 border-slate-100 pt-3 sm:pt-0">
                  <span className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(booking.price)}
                  </span>
                  {canCancel && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setBookingToCancel(booking)}
                      className="text-rose-700 border-rose-200 hover:bg-rose-50 hover:text-rose-800"
                    >
                      Cancel Booking
                    </Button>
                  )}
                </div>
              </article>
            );
          })}

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-4 text-xs text-slate-600">
              <span className="tabular-nums">Total: {total} booking(s)</span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <span className="tabular-nums font-medium">
                  Page {page} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(bookingToCancel)}
        onClose={() => setBookingToCancel(null)}
        onConfirm={handleConfirmCancel}
        isLoading={isCancelling}
        title="Cancel booking?"
        message={
          bookingToCancel
            ? `Are you sure you want to cancel your ${bookingToCancel.serviceName} session on ${formatDateDisplay(
                bookingToCancel.date
              )} at ${formatTimeRange(
                bookingToCancel.startTime,
                bookingToCancel.endTime
              )}? The time slot will be released immediately.`
            : ''
        }
        confirmLabel="Yes, Cancel Booking"
        cancelLabel="Keep Booking"
        variant="danger"
      />
    </div>
  );
}
