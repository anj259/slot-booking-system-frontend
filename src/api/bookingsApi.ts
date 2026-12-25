import { apiRequest } from '@/src/api/httpClient';
import { ENV } from '@/src/config/env';
import { mockService } from '@/src/api/mockService';
import { supabase } from '@/src/services/supabase';
import type {
  AuthSession,
  Booking,
  BookingFilterParams,
  BookingStatus,
  CreateBookingPayload,
  DashboardStats,
  PaginatedResult,
} from '@/src/types';

interface BackendBooking {
  id: string;
  user_id: string;
  service_id: string;
  slot_id: string;
  status: BookingStatus;
  amount: number | string;
  created_at: string;
  updated_at?: string;
  profiles?: { id: string; full_name: string; email: string } | null;
  services?: { id: string; name: string; price: number | string; duration_minutes: number } | null;
  service_slots?: { id: string; slot_date: string; start_time: string; end_time: string } | null;
}

function formatTime(t?: string): string {
  if (!t) return '';
  return t.length >= 5 ? t.slice(0, 5) : t;
}

function mapBooking(row: BackendBooking): Booking {
  return {
    id: row.id,
    customerId: row.user_id,
    customerName: row.profiles?.full_name ?? 'Customer',
    customerEmail: row.profiles?.email ?? '',
    serviceId: row.service_id,
    serviceName: row.services?.name ?? 'Service',
    slotId: row.slot_id,
    date: row.service_slots?.slot_date ?? '',
    startTime: formatTime(row.service_slots?.start_time),
    endTime: formatTime(row.service_slots?.end_time),
    durationMinutes: row.services?.duration_minutes ?? 60,
    price: Number(row.amount ?? row.services?.price ?? 0),
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? row.created_at,
  };
}

async function getCurrentUserId(): Promise<string> {
  const { data } = await supabase.auth.getUser();
  if (data.user?.id) return data.user.id;
  const raw = localStorage.getItem(ENV.sessionStorageKey);
  if (raw) {
    const parsed = JSON.parse(raw) as AuthSession;
    if (parsed?.user?.id) return parsed.user.id;
  }
  throw new Error('Please sign in to book a slot.');
}

export const bookingsApi = {
  async create(payload: CreateBookingPayload): Promise<Booking> {
    const user_id = await getCurrentUserId();
    const service = await apiRequest<{ price: number | string }>(`/services/${payload.serviceId}`, {
      requiresAuth: false,
    });

    const row = await apiRequest<BackendBooking>('/bookings', {
      method: 'POST',
      body: {
        user_id,
        service_id: payload.serviceId,
        slot_id: payload.slotId,
        amount: Number(service.price),
      },
    });
    return mapBooking(row);
  },

  async list(
    filters: BookingFilterParams = {},
    page = 1,
    pageSize = 10
  ): Promise<PaginatedResult<Booking>> {
    const rows = await apiRequest<BackendBooking[]>('/bookings', {
      query: {
        user_id: filters.customerId,
        status: filters.status && filters.status !== 'all' ? filters.status : undefined,
      },
    });

    let items = rows.map(mapBooking);

    if (filters.serviceId && filters.serviceId !== 'all') {
      items = items.filter((b) => b.serviceId === filters.serviceId);
    }
    if (filters.date) {
      items = items.filter((b) => b.date === filters.date);
    }
    if (filters.dateFrom) {
      items = items.filter((b) => b.date >= filters.dateFrom!);
    }
    if (filters.dateTo) {
      items = items.filter((b) => b.date <= filters.dateTo!);
    }
    if (filters.search?.trim()) {
      const q = filters.search.trim().toLowerCase();
      items = items.filter(
        (b) =>
          b.customerName.toLowerCase().includes(q) ||
          b.customerEmail.toLowerCase().includes(q) ||
          b.serviceName.toLowerCase().includes(q)
      );
    }

    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const start = (page - 1) * pageSize;
    const paged = items.slice(start, start + pageSize);

    return { items: paged, total, page, pageSize, totalPages };
  },

  async updateStatus(bookingId: string, status: BookingStatus): Promise<Booking> {
    const row = await apiRequest<BackendBooking>(`/bookings/${bookingId}/status`, {
      method: 'PATCH',
      body: { status },
    });
    return mapBooking(row);
  },

  async getDashboardStats(dateFrom?: string, dateTo?: string): Promise<DashboardStats> {
    const [servicesRes, bookingsRes] = await Promise.all([
      apiRequest<Array<{ id: string; name: string; is_active: boolean }>>('/services', {
        requiresAuth: false,
      }),
      apiRequest<BackendBooking[]>('/bookings'),
    ]);

    let bookings = bookingsRes.map(mapBooking);
    if (dateFrom) {
      bookings = bookings.filter((b) => b.date >= dateFrom);
    }
    if (dateTo) {
      bookings = bookings.filter((b) => b.date <= dateTo);
    }

    const today = new Date().toISOString().slice(0, 10);
    const completed = bookings.filter((b) => b.status === 'completed');
    const cancelled = bookings.filter((b) => b.status === 'cancelled');
    const upcoming = bookings.filter((b) => b.status === 'confirmed' && b.date >= today);
    const todayCount = bookings.filter((b) => b.date === today).length;
    const totalRevenue = completed.reduce((sum, b) => sum + b.price, 0);

    const revenueMap = new Map<string, number>();
    for (const b of completed) {
      if (b.date) {
        revenueMap.set(b.date, (revenueMap.get(b.date) ?? 0) + b.price);
      }
    }
    const revenueSeries = Array.from(revenueMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, revenue]) => ({ date, revenue }));

    const serviceMap = new Map<string, number>();
    for (const b of bookings) {
      serviceMap.set(b.serviceName, (serviceMap.get(b.serviceName) ?? 0) + 1);
    }
    const serviceBreakdown = Array.from(serviceMap.entries()).map(([serviceName, count]) => ({
      serviceName,
      count,
    }));

    return {
      totalBookings: bookings.length,
      todayBookings: todayCount,
      upcomingBookings: upcoming.length,
      completedBookings: completed.length,
      cancelledBookings: cancelled.length,
      totalRevenue,
      activeServices: servicesRes.filter((s) => s.is_active).length,
      totalServices: servicesRes.length,
      recentBookings: bookings.slice(0, 5),
      revenueSeries,
      serviceBreakdown,
    } as DashboardStats;
  },
};
