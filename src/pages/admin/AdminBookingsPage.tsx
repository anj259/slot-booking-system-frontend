import { useCallback, useEffect, useState } from 'react';
import { Search, Eye, Check, Ban, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { bookingsApi } from '@/src/api/bookingsApi';
import { servicesApi } from '@/src/api/servicesApi';
import type { Booking, BookingStatus, Service } from '@/src/types';
import { formatCurrency, formatDateDisplay, formatTimeRange } from '@/src/utils/format';
import { Input } from '@/src/components/ui/Input';
import { Select } from '@/src/components/ui/Select';
import { Button } from '@/src/components/ui/Button';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { DataTable, type ColumnDef } from '@/src/components/ui/DataTable';
import { Modal } from '@/src/components/ui/Modal';
import { ConfirmDialog } from '@/src/components/ui/ConfirmDialog';

const PAGE_SIZE = 10;

export function AdminBookingsPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [serviceFilter, setServiceFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<BookingStatus | 'all'>('all');

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    booking: Booking;
    nextStatus: 'completed' | 'cancelled';
  } | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    servicesApi.list().then(setServices).catch(() => {});
  }, []);

  const fetchBookings = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await bookingsApi.list(
        {
          search: search.trim() || undefined,
          date: dateFilter || undefined,
          serviceId: serviceFilter,
          status: statusFilter,
        },
        page,
        PAGE_SIZE
      );
      setBookings(res.items);
      setTotal(res.total);
      setTotalPages(res.totalPages);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load bookings.');
    } finally {
      setIsLoading(false);
    }
  }, [search, dateFilter, serviceFilter, statusFilter, page]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleConfirmStatusChange = async () => {
    if (!pendingAction) return;
    setIsUpdating(true);
    try {
      await bookingsApi.updateStatus(pendingAction.booking.id, pendingAction.nextStatus);
      toast.success(
        pendingAction.nextStatus === 'completed'
          ? 'Booking marked as completed.'
          : 'Booking cancelled and slot released.'
      );
      setPendingAction(null);
      if (selectedBooking?.id === pendingAction.booking.id) {
        setSelectedBooking(null);
      }
      await fetchBookings();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update booking status.');
    } finally {
      setIsUpdating(false);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setDateFilter('');
    setServiceFilter('all');
    setStatusFilter('all');
    setPage(1);
  };

  const columns: ColumnDef<Booking>[] = [
    {
      key: 'id',
      header: 'Booking ID',
      render: (row) => (
        <span className="font-mono text-xs font-medium text-slate-700 tabular-nums whitespace-nowrap">
          {row.bookingCode}
        </span>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-slate-900 truncate">{row.customerName}</p>
          <p className="text-xs text-slate-500 truncate">{row.customerEmail}</p>
        </div>
      ),
    },
    {
      key: 'service',
      header: 'Service',
      render: (row) => <span className="text-slate-800">{row.serviceName}</span>,
    },
    {
      key: 'date',
      header: 'Date',
      render: (row) => (
        <span className="whitespace-nowrap">{formatDateDisplay(row.date)}</span>
      ),
    },
    {
      key: 'time',
      header: 'Time',
      render: (row) => (
        <span className="whitespace-nowrap tabular-nums text-xs">
          {formatTimeRange(row.startTime, row.endTime)}
        </span>
      ),
    },
    {
      key: 'price',
      header: 'Price',
      align: 'right',
      render: (row) => (
        <span className="font-mono font-medium text-slate-900 tabular-nums">
          {formatCurrency(row.price)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1">
          <button
            type="button"
            title="View details"
            aria-label={`View ${row.bookingCode}`}
            onClick={() => setSelectedBooking(row)}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <Eye className="h-4 w-4" />
          </button>
          {row.status === 'confirmed' && (
            <>
              <button
                type="button"
                title="Mark completed"
                aria-label={`Complete ${row.bookingCode}`}
                onClick={() =>
                  setPendingAction({ booking: row, nextStatus: 'completed' })
                }
                className="rounded-md p-1.5 text-emerald-700 hover:bg-emerald-50 cursor-pointer"
              >
                <Check className="h-4 w-4" />
              </button>
              <button
                type="button"
                title="Cancel booking"
                aria-label={`Cancel ${row.bookingCode}`}
                onClick={() =>
                  setPendingAction({ booking: row, nextStatus: 'cancelled' })
                }
                className="rounded-md p-1.5 text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <Ban className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Filter, inspect, complete, or cancel reservations across all services.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={fetchBookings}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
        >
          Refresh
        </Button>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <div className="lg:col-span-2">
          <Input
            label="Search"
            placeholder="Customer name, email, or booking ID..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            leftAddon={<Search className="h-4 w-4" />}
          />
        </div>
        <Input
          label="Date"
          type="date"
          value={dateFilter}
          onChange={(e) => {
            setDateFilter(e.target.value);
            setPage(1);
          }}
        />
        <Select
          label="Service"
          value={serviceFilter}
          onChange={(e) => {
            setServiceFilter(e.target.value);
            setPage(1);
          }}
          options={[
            { value: 'all', label: 'All Services' },
            ...services.map((s) => ({ value: s.id, label: s.name })),
          ]}
        />
        <Select
          label="Status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as BookingStatus | 'all');
            setPage(1);
          }}
          options={[
            { value: 'all', label: 'All Statuses' },
            { value: 'confirmed', label: 'Confirmed' },
            { value: 'completed', label: 'Completed' },
            { value: 'cancelled', label: 'Cancelled' },
          ]}
        />
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <DataTable
        columns={columns}
        rows={bookings}
        rowKey={(row) => row.id}
        isLoading={isLoading}
        emptyTitle="No matching bookings"
        emptyDescription="Try clearing or adjusting your active filters."
        emptyAction={
          <Button variant="outline" size="sm" onClick={resetFilters}>
            Reset Filters
          </Button>
        }
        pagination={{
          page,
          pageSize: PAGE_SIZE,
          total,
          totalPages,
          onPageChange: setPage,
        }}
      />

      {/* Booking Details Modal */}
      <Modal
        isOpen={Boolean(selectedBooking)}
        onClose={() => setSelectedBooking(null)}
        title={selectedBooking ? `Booking ${selectedBooking.bookingCode}` : 'Booking Details'}
        size="md"
        footer={
          selectedBooking?.status === 'confirmed' ? (
            <>
              <Button
                variant="outline"
                className="text-rose-700 border-rose-200 hover:bg-rose-50"
                onClick={() =>
                  setPendingAction({ booking: selectedBooking, nextStatus: 'cancelled' })
                }
              >
                Cancel Booking
              </Button>
              <Button
                onClick={() =>
                  setPendingAction({ booking: selectedBooking, nextStatus: 'completed' })
                }
              >
                Mark Completed
              </Button>
            </>
          ) : (
            <Button variant="outline" onClick={() => setSelectedBooking(null)}>
              Close
            </Button>
          )
        }
      >
        {selectedBooking && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Status</span>
              <StatusBadge status={selectedBooking.status} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-100 pt-4">
              <div>
                <p className="text-xs text-slate-500">Customer</p>
                <p className="font-medium text-slate-900 mt-0.5">{selectedBooking.customerName}</p>
                <p className="text-xs text-slate-500">{selectedBooking.customerEmail}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Service</p>
                <p className="font-medium text-slate-900 mt-0.5">{selectedBooking.serviceName}</p>
                <p className="text-xs text-slate-500 tabular-nums">
                  {selectedBooking.durationMinutes} min · {formatCurrency(selectedBooking.price)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Booking Date</p>
                <p className="font-medium text-slate-900 mt-0.5">
                  {formatDateDisplay(selectedBooking.date, 'EEEE, MMM d, yyyy')}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Slot Window</p>
                <p className="font-medium text-slate-900 mt-0.5 tabular-nums">
                  {formatTimeRange(selectedBooking.startTime, selectedBooking.endTime)}
                </p>
              </div>
            </div>
            {selectedBooking.notes && (
              <div className="border-t border-slate-100 pt-4">
                <p className="text-xs text-slate-500">Customer Notes</p>
                <p className="text-slate-700 mt-1">{selectedBooking.notes}</p>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Confirm Status Dialog */}
      <ConfirmDialog
        isOpen={Boolean(pendingAction)}
        onClose={() => setPendingAction(null)}
        onConfirm={handleConfirmStatusChange}
        isLoading={isUpdating}
        variant={pendingAction?.nextStatus === 'cancelled' ? 'danger' : 'primary'}
        title={
          pendingAction?.nextStatus === 'completed'
            ? 'Mark booking as completed?'
            : 'Cancel this booking?'
        }
        message={
          pendingAction?.nextStatus === 'completed'
            ? `Mark ${pendingAction.booking.bookingCode} (${pendingAction.booking.customerName}) as completed? Revenue of ${formatCurrency(
                pendingAction.booking.price
              )} will be added to dashboard totals.`
            : `Cancel ${pendingAction?.booking.bookingCode ?? ''}? Its time slot will immediately become available to other customers.`
        }
        confirmLabel={
          pendingAction?.nextStatus === 'completed' ? 'Mark Completed' : 'Cancel Booking'
        }
      />
    </div>
  );
}
