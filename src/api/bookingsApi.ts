import { ENV } from '@/src/config/env';
import { apiRequest, getStoredToken } from '@/src/api/httpClient';
import { mockService } from '@/src/api/mockService';
import type {
  Booking,
  BookingFilterParams,
  BookingStatus,
  CreateBookingPayload,
  DashboardStats,
  PaginatedResult,
} from '@/src/types';

export const bookingsApi = {
  create(payload: CreateBookingPayload): Promise<Booking> {
    if (ENV.useMockApi) {
      return mockService.createBooking(getStoredToken(), payload);
    }
    return apiRequest<Booking>('/bookings', {
      method: 'POST',
      body: payload,
    });
  },

  list(
    filters: BookingFilterParams = {},
    page = 1,
    pageSize = 10
  ): Promise<PaginatedResult<Booking>> {
    if (ENV.useMockApi) {
      return mockService.listBookings(filters, page, pageSize);
    }
    return apiRequest<PaginatedResult<Booking>>('/bookings', {
      query: {
        search: filters.search,
        date: filters.date,
        serviceId: filters.serviceId,
        status: filters.status,
        customerId: filters.customerId,
        dateFrom: filters.dateFrom,
        dateTo: filters.dateTo,
        page,
        pageSize,
      },
    });
  },

  updateStatus(bookingId: string, status: BookingStatus): Promise<Booking> {
    if (ENV.useMockApi) {
      return mockService.updateBookingStatus(bookingId, status, getStoredToken());
    }
    return apiRequest<Booking>(`/bookings/${bookingId}/status`, {
      method: 'PATCH',
      body: { status },
    });
  },

  getDashboardStats(dateFrom?: string, dateTo?: string): Promise<DashboardStats> {
    if (ENV.useMockApi) {
      return mockService.getDashboardStats(dateFrom, dateTo);
    }
    return apiRequest<DashboardStats>('/admin/dashboard/stats', {
      query: { dateFrom, dateTo },
    });
  },
};
