import { useCallback, useEffect, useState } from 'react';
import { Search, History } from 'lucide-react';
import { customersApi } from '@/src/api/customersApi';
import { bookingsApi } from '@/src/api/bookingsApi';
import type { Booking, CustomerSummary } from '@/src/types';
import {
  formatCurrency,
  formatDateDisplay,
  formatTimeRange,
  getInitials,
} from '@/src/utils/format';
import { Input } from '@/src/components/ui/Input';
import { Button } from '@/src/components/ui/Button';
import { DataTable, type ColumnDef } from '@/src/components/ui/DataTable';
import { Modal } from '@/src/components/ui/Modal';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { LoadingSpinner } from '@/src/components/ui/LoadingSpinner';

export function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeCustomer, setActiveCustomer] = useState<CustomerSummary | null>(null);
  const [history, setHistory] = useState<Booking[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  const loadCustomers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await customersApi.list(search.trim() || undefined);
      setCustomers(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load customers.');
    } finally {
      setIsLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const openHistory = async (customer: CustomerSummary) => {
    setActiveCustomer(customer);
    setIsLoadingHistory(true);
    try {
      const res = await bookingsApi.list({ customerId: customer.id }, 1, 50);
      setHistory(res.items);
    } catch {
      setHistory([]);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const columns: ColumnDef<CustomerSummary>[] = [
    {
      key: 'customer',
      header: 'Customer',
      render: (c) => (
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-700 shrink-0">
            {getInitials(c.fullName)}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-slate-900 truncate">{c.fullName}</p>
            <p className="text-xs text-slate-500 truncate">{c.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'company',
      header: 'Organization',
      render: (c) => <span className="text-slate-600">{c.company ?? '—'}</span>,
    },
    {
      key: 'total',
      header: 'Bookings',
      align: 'right',
      render: (c) => <span className="tabular-nums font-medium">{c.totalBookings}</span>,
    },
    {
      key: 'upcoming',
      header: 'Upcoming',
      align: 'right',
      render: (c) => <span className="tabular-nums text-indigo-700">{c.upcomingBookings}</span>,
    },
    {
      key: 'completed',
      header: 'Completed',
      align: 'right',
      render: (c) => <span className="tabular-nums text-emerald-700">{c.completedBookings}</span>,
    },
    {
      key: 'spent',
      header: 'Completed Spend',
      align: 'right',
      render: (c) => (
        <span className="font-mono font-medium text-slate-900 tabular-nums">
          {formatCurrency(c.totalSpent)}
        </span>
      ),
    },
    {
      key: 'last',
      header: 'Last Booking',
      render: (c) => (
        <span className="whitespace-nowrap text-slate-600">
          {c.lastBookingDate ? formatDateDisplay(c.lastBookingDate) : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (c) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => openHistory(c)}
          leftIcon={<History className="h-3.5 w-3.5" />}
        >
          History
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Customers
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Customer directory with booking counts and spend calculated from completed sessions.
          </p>
        </div>
        <div className="w-full sm:w-80">
          <Input
            placeholder="Search by name, email, or company..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftAddon={<Search className="h-4 w-4" />}
            aria-label="Search customers"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <DataTable
        columns={columns}
        rows={customers}
        rowKey={(c) => c.id}
        isLoading={isLoading}
        emptyTitle="No customers found"
        emptyDescription="Registered customers will appear here once accounts are created."
      />

      <Modal
        isOpen={Boolean(activeCustomer)}
        onClose={() => setActiveCustomer(null)}
        title={activeCustomer ? `${activeCustomer.fullName} — Booking History` : 'History'}
        description={activeCustomer?.email}
        size="lg"
        footer={
          <Button variant="outline" onClick={() => setActiveCustomer(null)}>
            Close
          </Button>
        }
      >
        {isLoadingHistory ? (
          <div className="py-10">
            <LoadingSpinner label="Loading booking history..." />
          </div>
        ) : history.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            No bookings recorded for this customer yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {history.map((b) => (
              <div
                key={b.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                      {b.bookingCode}
                    </span>
                    <StatusBadge status={b.status} />
                  </div>
                  <p className="font-medium text-slate-900 mt-1">{b.serviceName}</p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {formatDateDisplay(b.date)} · {formatTimeRange(b.startTime, b.endTime)}
                  </p>
                </div>
                <span className="font-mono font-medium text-slate-900 tabular-nums">
                  {formatCurrency(b.price)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
