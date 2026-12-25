import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { subDays } from 'date-fns';
import {
  CalendarCheck,
  Clock,
  CheckCircle2,
  XCircle,
  DollarSign,
  Eye,
  Check,
  Ban,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import toast from 'react-hot-toast';
import { bookingsApi } from '@/src/api/bookingsApi';
import type { Booking, DashboardStats } from '@/src/types';
import {
  cn,
  formatCurrency,
  formatDateDisplay,
  formatTimeRange,
  toIsoDate,
} from '@/src/utils/format';
import { DashboardCard } from '@/src/components/ui/DashboardCard';
import { DataTable, type ColumnDef } from '@/src/components/ui/DataTable';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { Modal } from '@/src/components/ui/Modal';
import { ConfirmDialog } from '@/src/components/ui/ConfirmDialog';
import { Button } from '@/src/components/ui/Button';

type DatePreset = 'all' | '30d' | '7d' | 'custom';

export function AdminDashboardPage() {
  const [preset, setPreset] = useState<DatePreset>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    booking: Booking;
    nextStatus: 'completed' | 'cancelled';
  } | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  const fetchStats = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const from = preset === 'all' ? undefined : dateFrom || undefined;
      const to = preset === 'all' ? undefined : dateTo || undefined;
      const data = await bookingsApi.getDashboardStats(from, to);
      setStats(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard analytics.');
    } finally {
      setIsLoading(false);
    }
  }, [preset, dateFrom, dateTo]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const applyPreset = (next: DatePreset) => {
    setPreset(next);
    const today = new Date();
    if (next === 'all') {
      setDateFrom('');
      setDateTo('');
    } else if (next === '30d') {
      setDateFrom(toIsoDate(subDays(today, 30)));
      setDateTo(toIsoDate(today));
    } else if (next === '7d') {
      setDateFrom(toIsoDate(subDays(today, 7)));
      setDateTo(toIsoDate(today));
    }
  };

  const handleConfirmAction = async () => {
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
      await fetchStats();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setIsUpdating(false);
    }
  };

  const recentColumns: ColumnDef<Booking>[] = [
    {
      key: 'customer',
      header: 'Customer',
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-slate-900 truncate">{row.customerName}</p>
          <p className="text-xs text-slate-500 truncate">{row.bookingCode}</p>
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
      key: 'amount',
      header: 'Amount',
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
            aria-label={`View booking ${row.bookingCode}`}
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
                aria-label={`Complete booking ${row.bookingCode}`}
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
                aria-label={`Cancel booking ${row.bookingCode}`}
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
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Real-time booking metrics and completed revenue across your studio.
          </p>
        </div>

        {/* Date Filter Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1">
            {(
              [
                { key: 'all', label: 'All Time' },
                { key: '30d', label: '30 Days' },
                { key: '7d', label: '7 Days' },
                { key: 'custom', label: 'Custom' },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => applyPreset(item.key)}
                className={cn(
                  'rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer',
                  preset === item.key
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
          {preset === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                aria-label="Start date"
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                aria-label="End date"
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 flex items-center justify-between gap-3">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={fetchStats}>
            Retry
          </Button>
        </div>
      )}

      {/* 5 Dynamic KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <DashboardCard
          label="Total Bookings"
          value={stats?.totalBookings ?? 0}
          helper="All statuses in range"
          isLoading={isLoading}
          icon={<CalendarCheck className="h-4 w-4" />}
        />
        <DashboardCard
          label="Upcoming"
          value={stats?.upcomingBookings ?? 0}
          helper="Confirmed sessions"
          isLoading={isLoading}
          icon={<Clock className="h-4 w-4 text-indigo-700" />}
        />
        <DashboardCard
          label="Completed"
          value={stats?.completedBookings ?? 0}
          helper="Fulfilled appointments"
          isLoading={isLoading}
          icon={<CheckCircle2 className="h-4 w-4 text-emerald-700" />}
        />
        <DashboardCard
          label="Cancelled"
          value={stats?.cancelledBookings ?? 0}
          helper="Slots freed"
          isLoading={isLoading}
          icon={<XCircle className="h-4 w-4 text-rose-600" />}
        />
        <DashboardCard
          label="Total Revenue"
          value={formatCurrency(stats?.totalRevenue ?? 0)}
          helper="Completed bookings only"
          isLoading={isLoading}
          icon={<DollarSign className="h-4 w-4 text-indigo-700" />}
        />
      </div>

      {/* Responsive Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Revenue trend (completed bookings)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Confirmed and cancelled appointments are excluded from revenue totals.
            </p>
          </div>
          <div className="h-[280px] w-full">
            {isLoading ? (
              <div className="h-full w-full rounded-lg bg-slate-100 animate-pulse" />
            ) : !stats || stats.revenueSeries.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No revenue data in the selected date range.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.revenueSeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="sgRevGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4338ca" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#4338ca" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => `$${v}`}
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    width={52}
                  />
                  <Tooltip
                    formatter={(value: unknown) => [formatCurrency(Number(value)), 'Revenue']}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#3730a3"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#sgRevGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">Bookings by service</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Total reservations per offering in the active range.
            </p>
          </div>
          <div className="h-[280px] w-full">
            {isLoading ? (
              <div className="h-full w-full rounded-lg bg-slate-100 animate-pulse" />
            ) : !stats || stats.serviceBreakdown.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No service bookings in the selected range.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stats.serviceBreakdown.map((item) => ({
                    ...item,
                    shortName:
                      item.serviceName.length > 16
                        ? `${item.serviceName.slice(0, 15)}…`
                        : item.serviceName,
                  }))}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="shortName"
                    width={116}
                    tick={{ fontSize: 11, fill: '#475569' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value: unknown) => [String(value), 'Bookings']}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="bookings" fill="#3730a3" radius={[0, 6, 6, 0]} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>

      {/* Recent Bookings Table */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-slate-900">Recent bookings</h2>
          <Link
            to="/admin/bookings"
            className="text-sm font-medium text-indigo-700 hover:text-indigo-800 whitespace-nowrap"
          >
            View all bookings
          </Link>
        </div>
        <DataTable
          columns={recentColumns}
          rows={stats?.recentBookings ?? []}
          rowKey={(row) => row.id}
          isLoading={isLoading}
          skeletonRows={5}
          emptyTitle="No bookings in this range"
          emptyDescription="Adjust the date filter above to see bookings from other periods."
        />
      </section>

      {/* Booking Details Modal */}
      <Modal
        isOpen={Boolean(selectedBooking)}
        onClose={() => setSelectedBooking(null)}
        title={selectedBooking ? `Booking ${selectedBooking.bookingCode}` : 'Booking Details'}
        size="md"
        footer={
          <Button variant="outline" onClick={() => setSelectedBooking(null)}>
            Close
          </Button>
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
                <p className="text-xs text-slate-500">Date</p>
                <p className="font-medium text-slate-900 mt-0.5">
                  {formatDateDisplay(selectedBooking.date, 'EEEE, MMM d, yyyy')}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Time</p>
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

      {/* Confirm Status Change */}
      <ConfirmDialog
        isOpen={Boolean(pendingAction)}
        onClose={() => setPendingAction(null)}
        onConfirm={handleConfirmAction}
        isLoading={isUpdating}
        variant={pendingAction?.nextStatus === 'cancelled' ? 'danger' : 'primary'}
        title={
          pendingAction?.nextStatus === 'completed'
            ? 'Mark booking as completed?'
            : 'Cancel this booking?'
        }
        message={
          pendingAction?.nextStatus === 'completed'
            ? `Confirming completion will include ${formatCurrency(
                pendingAction.booking.price
              )} in total revenue.`
            : `Cancelling ${pendingAction?.booking.bookingCode ?? ''} will release its time slot for other customers.`
        }
        confirmLabel={
          pendingAction?.nextStatus === 'completed' ? 'Mark Completed' : 'Cancel Booking'
        }
      />
    </div>
  );
}
