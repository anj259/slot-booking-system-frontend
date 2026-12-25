import { parseISO, isWithinInterval, startOfDay, endOfDay, format } from 'date-fns';
import { ApiError } from '@/src/api/httpClient';
import { loadMockDb, saveMockDb, type MockUserRecord } from '@/src/data/mockDatabase';
import type {
  AuthSession,
  Booking,
  BookingFilterParams,
  BookingStatus,
  CreateBookingPayload,
  CustomerSummary,
  DashboardStats,
  DeleteServiceResult,
  ForgotPasswordPayload,
  GenerateSlotsPayload,
  GenerateSlotsResult,
  LoginPayload,
  PaginatedResult,
  RegisterPayload,
  RevenuePoint,
  Service,
  ServiceFormPayload,
  TimeSlot,
  UpdateProfilePayload,
  User,
} from '@/src/types';
import {
  generateId,
  hasTimeOverlap,
  isPastDate,
  isUpcomingSlot,
  minutesToTime,
  timeToMinutes,
} from '@/src/utils/format';

function delay(ms = 240): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function stripPassword(record: MockUserRecord): User {
  const { passwordHash: _passwordHash, ...user } = record;
  return user;
}

function issueSession(user: User): AuthSession {
  const tokenPayload = {
    sub: user.id,
    role: user.role,
    iat: Date.now(),
  };
  return {
    user,
    token: `sg_mock_${btoa(JSON.stringify(tokenPayload))}`,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  };
}

function decodeMockUserId(token: string | null): string | null {
  if (!token || !token.startsWith('sg_mock_')) return null;
  try {
    const payload = JSON.parse(atob(token.replace('sg_mock_', ''))) as { sub?: string };
    return payload.sub ?? null;
  } catch {
    return null;
  }
}

export const mockService = {
  // ---------------- AUTH ----------------
  async login(payload: LoginPayload): Promise<AuthSession> {
    await delay(380);
    const db = loadMockDb();
    const email = payload.email.trim().toLowerCase();
    const userRecord = db.users.find((u) => u.email.toLowerCase() === email);

    if (!userRecord || userRecord.passwordHash !== btoa(payload.password)) {
      throw new ApiError({
        status: 401,
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password. Please check your credentials and try again.',
      });
    }

    return issueSession(stripPassword(userRecord));
  },

  async register(payload: RegisterPayload): Promise<AuthSession> {
    await delay(420);
    const db = loadMockDb();
    const email = payload.email.trim().toLowerCase();

    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      throw new ApiError({
        status: 409,
        code: 'EMAIL_EXISTS',
        message: 'An account with this email address already exists.',
      });
    }

    const newUser: MockUserRecord = {
      id: generateId('usr'),
      fullName: payload.fullName.trim(),
      email,
      role: 'customer', // Public registration always creates customer accounts
      createdAt: new Date().toISOString(),
      passwordHash: btoa(payload.password),
    };

    db.users.push(newUser);
    saveMockDb(db);
    return issueSession(stripPassword(newUser));
  },

  async forgotPassword(payload: ForgotPasswordPayload): Promise<{ message: string }> {
    await delay(360);
    const email = payload.email.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      throw new ApiError({
        status: 400,
        code: 'INVALID_EMAIL',
        message: 'Please provide a valid email address.',
      });
    }
    return {
      message: 'If an account matches that email address, password reset instructions have been sent.',
    };
  },

  async getCurrentUser(token: string | null): Promise<User> {
    await delay(140);
    const userId = decodeMockUserId(token);
    if (!userId) {
      throw new ApiError({
        status: 401,
        code: 'UNAUTHORIZED',
        message: 'Session expired. Please sign in again.',
      });
    }
    const db = loadMockDb();
    const userRecord = db.users.find((u) => u.id === userId);
    if (!userRecord) {
      throw new ApiError({
        status: 401,
        code: 'UNAUTHORIZED',
        message: 'Account not found. Please sign in again.',
      });
    }
    return stripPassword(userRecord);
  },

  async updateProfile(token: string | null, payload: UpdateProfilePayload): Promise<User> {
    await delay(300);
    const userId = decodeMockUserId(token);
    const db = loadMockDb();
    const userRecord = db.users.find((u) => u.id === userId);
    if (!userRecord) {
      throw new ApiError({ status: 401, message: 'Please sign in to update your profile.' });
    }
    userRecord.fullName = payload.fullName.trim();
    userRecord.phone = payload.phone?.trim() || undefined;
    userRecord.company = payload.company?.trim() || undefined;

    // Keep customerName synchronized on existing bookings
    db.bookings.forEach((b) => {
      if (b.customerId === userRecord.id) {
        b.customerName = userRecord.fullName;
      }
    });

    saveMockDb(db);
    return stripPassword(userRecord);
  },

  // ---------------- SERVICES ----------------
  async listServices(options?: { activeOnly?: boolean; search?: string }): Promise<Service[]> {
    await delay(180);
    const db = loadMockDb();
    let list = [...db.services];
    if (options?.activeOnly) {
      list = list.filter((s) => s.isActive);
    }
    if (options?.search?.trim()) {
      const q = options.search.trim().toLowerCase();
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q)
      );
    }
    return list.sort((a, b) => a.name.localeCompare(b.name));
  },

  async getServiceById(serviceId: string): Promise<Service> {
    await delay(140);
    const db = loadMockDb();
    const found = db.services.find((s) => s.id === serviceId);
    if (!found) {
      throw new ApiError({ status: 404, code: 'NOT_FOUND', message: 'Service not found.' });
    }
    return found;
  },

  async createService(payload: ServiceFormPayload): Promise<Service> {
    await delay(280);
    const db = loadMockDb();
    const now = new Date().toISOString();
    const service: Service = {
      id: generateId('srv'),
      name: payload.name.trim(),
      category: payload.category.trim() || 'Advisory',
      description: payload.description.trim(),
      price: Number(payload.price),
      durationMinutes: Number(payload.durationMinutes),
      isActive: payload.isActive,
      imageUrl: payload.imageUrl?.trim() || undefined,
      accentVariant: 'indigo',
      createdAt: now,
      updatedAt: now,
    };
    db.services.push(service);
    saveMockDb(db);
    return service;
  },

  async updateService(serviceId: string, payload: Partial<ServiceFormPayload>): Promise<Service> {
    await delay(260);
    const db = loadMockDb();
    const service = db.services.find((s) => s.id === serviceId);
    if (!service) {
      throw new ApiError({ status: 404, message: 'Service not found.' });
    }
    if (payload.name !== undefined) service.name = payload.name.trim();
    if (payload.category !== undefined) service.category = payload.category.trim();
    if (payload.description !== undefined) service.description = payload.description.trim();
    if (payload.price !== undefined) service.price = Number(payload.price);
    if (payload.durationMinutes !== undefined) service.durationMinutes = Number(payload.durationMinutes);
    if (payload.isActive !== undefined) service.isActive = payload.isActive;
    if (payload.imageUrl !== undefined) service.imageUrl = payload.imageUrl.trim() || undefined;
    service.updatedAt = new Date().toISOString();

    saveMockDb(db);
    return service;
  },

  async deleteService(serviceId: string): Promise<DeleteServiceResult> {
    await delay(280);
    const db = loadMockDb();
    const idx = db.services.findIndex((s) => s.id === serviceId);
    if (idx === -1) {
      throw new ApiError({ status: 404, message: 'Service not found.' });
    }
    const referencedCount = db.bookings.filter((b) => b.serviceId === serviceId).length;
    if (referencedCount > 0) {
      db.services[idx].isActive = false;
      db.services[idx].updatedAt = new Date().toISOString();
      saveMockDb(db);
      return {
        deleted: false,
        deactivated: true,
        service: db.services[idx],
        message: `Service has ${referencedCount} booking record(s), so it was deactivated instead of deleted to preserve booking history.`,
      };
    }

    // Remove unused slots for this service too
    db.slots = db.slots.filter((slot) => slot.serviceId !== serviceId);
    db.services.splice(idx, 1);
    saveMockDb(db);
    return {
      deleted: true,
      deactivated: false,
      message: 'Service deleted successfully.',
    };
  },

  // ---------------- SLOTS ----------------
  async listSlots(params: { serviceId?: string; date?: string }): Promise<TimeSlot[]> {
    await delay(180);
    const db = loadMockDb();
    let list = [...db.slots];
    if (params.serviceId) {
      list = list.filter((s) => s.serviceId === params.serviceId);
    }
    if (params.date) {
      list = list.filter((s) => s.date === params.date);
    }
    return list.sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
    });
  },

  async generateSlots(payload: GenerateSlotsPayload): Promise<GenerateSlotsResult> {
    await delay(320);
    const db = loadMockDb();
    const service = db.services.find((s) => s.id === payload.serviceId);
    if (!service) {
      throw new ApiError({ status: 404, message: 'Selected service was not found.' });
    }
    if (isPastDate(payload.date)) {
      throw new ApiError({ status: 400, message: 'Slots cannot be generated for past dates.' });
    }

    const startMin = timeToMinutes(payload.startTime);
    const endMin = timeToMinutes(payload.endTime);
    const duration = Number(payload.durationMinutes);

    if (Number.isNaN(startMin) || Number.isNaN(endMin) || endMin <= startMin) {
      throw new ApiError({ status: 400, message: 'End time must be after start time.' });
    }
    if (duration < 15 || duration > 240) {
      throw new ApiError({ status: 400, message: 'Slot duration must be between 15 and 240 minutes.' });
    }
    if (endMin - startMin < duration) {
      throw new ApiError({
        status: 400,
        message: 'Working hours range must fit at least one slot of the selected duration.',
      });
    }

    const existingForDay = db.slots.filter(
      (s) => s.serviceId === payload.serviceId && s.date === payload.date
    );

    const created: TimeSlot[] = [];
    let skippedOverlaps = 0;
    let cursor = startMin;

    while (cursor + duration <= endMin) {
      const startTime = minutesToTime(cursor);
      const endTime = minutesToTime(cursor + duration);

      const overlaps =
        existingForDay.some((existing) =>
          hasTimeOverlap(startTime, endTime, existing.startTime, existing.endTime)
        ) ||
        created.some((newSlot) =>
          hasTimeOverlap(startTime, endTime, newSlot.startTime, newSlot.endTime)
        );

      if (overlaps) {
        skippedOverlaps += 1;
      } else {
        const slot: TimeSlot = {
          id: generateId('slot'),
          serviceId: payload.serviceId,
          date: payload.date,
          startTime,
          endTime,
          isBooked: false,
          bookingId: null,
          createdAt: new Date().toISOString(),
        };
        db.slots.push(slot);
        created.push(slot);
      }

      cursor += duration;
    }

    if (created.length === 0 && skippedOverlaps > 0) {
      throw new ApiError({
        status: 409,
        code: 'OVERLAPPING_SLOTS',
        message: 'All generated time slots overlap with existing slots for this service and date.',
      });
    }

    saveMockDb(db);
    return { created, skippedOverlaps };
  },

  async deleteSlot(slotId: string): Promise<void> {
    await delay(220);
    const db = loadMockDb();
    const idx = db.slots.findIndex((s) => s.id === slotId);
    if (idx === -1) {
      throw new ApiError({ status: 404, message: 'Slot not found.' });
    }
    if (db.slots[idx].isBooked) {
      throw new ApiError({
        status: 409,
        code: 'SLOT_BOOKED',
        message: 'Booked slots cannot be deleted. Cancel the associated booking first.',
      });
    }
    db.slots.splice(idx, 1);
    saveMockDb(db);
  },

  // ---------------- BOOKINGS ----------------
  async createBooking(token: string | null, payload: CreateBookingPayload): Promise<Booking> {
    await delay(420);
    const userId = decodeMockUserId(token);
    const db = loadMockDb();
    const customer = db.users.find((u) => u.id === userId);
    if (!customer) {
      throw new ApiError({ status: 401, message: 'Please sign in to confirm your booking.' });
    }

    const service = db.services.find((s) => s.id === payload.serviceId);
    if (!service || !service.isActive) {
      throw new ApiError({ status: 400, message: 'This service is no longer available for booking.' });
    }

    const slot = db.slots.find((s) => s.id === payload.slotId && s.serviceId === payload.serviceId);
    if (!slot) {
      throw new ApiError({
        status: 404,
        code: 'SLOT_NOT_FOUND',
        message: 'Selected time slot is no longer available. Please pick another time.',
      });
    }
    if (isPastDate(slot.date) || !isUpcomingSlot(slot.date, slot.startTime)) {
      throw new ApiError({
        status: 400,
        code: 'SLOT_EXPIRED',
        message: 'This time slot has already passed. Please select a future slot.',
      });
    }
    if (slot.isBooked) {
      throw new ApiError({
        status: 409,
        code: 'SLOT_UNAVAILABLE',
        message: 'This time slot was just booked by someone else. Please select a different slot.',
      });
    }

    db.bookingSequence += 1;
    const now = new Date().toISOString();
    const booking: Booking = {
      id: generateId('bkg'),
      bookingCode: `SG-2026-${db.bookingSequence}`,
      customerId: customer.id,
      customerName: customer.fullName,
      customerEmail: customer.email,
      serviceId: service.id,
      serviceName: service.name,
      slotId: slot.id,
      date: slot.date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      durationMinutes: service.durationMinutes,
      price: service.price,
      status: 'confirmed',
      notes: payload.notes?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    };

    slot.isBooked = true;
    slot.bookingId = booking.id;
    db.bookings.unshift(booking);
    saveMockDb(db);
    return booking;
  },

  async listBookings(
    filters: BookingFilterParams = {},
    page = 1,
    pageSize = 10
  ): Promise<PaginatedResult<Booking>> {
    await delay(200);
    const db = loadMockDb();
    let list = [...db.bookings];

    if (filters.customerId) {
      list = list.filter((b) => b.customerId === filters.customerId);
    }
    if (filters.serviceId && filters.serviceId !== 'all') {
      list = list.filter((b) => b.serviceId === filters.serviceId);
    }
    if (filters.status && filters.status !== 'all') {
      list = list.filter((b) => b.status === filters.status);
    }
    if (filters.date) {
      list = list.filter((b) => b.date === filters.date);
    }
    if (filters.dateFrom || filters.dateTo) {
      list = list.filter((b) => {
        const d = parseISO(b.date);
        const start = filters.dateFrom ? startOfDay(parseISO(filters.dateFrom)) : new Date(0);
        const end = filters.dateTo ? endOfDay(parseISO(filters.dateTo)) : new Date(8640000000000000);
        return isWithinInterval(d, { start, end });
      });
    }
    if (filters.search?.trim()) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (b) =>
          b.customerName.toLowerCase().includes(q) ||
          b.customerEmail.toLowerCase().includes(q) ||
          b.bookingCode.toLowerCase().includes(q) ||
          b.serviceName.toLowerCase().includes(q)
      );
    }

    list.sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return timeToMinutes(b.startTime) - timeToMinutes(a.startTime);
    });

    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const startIdx = (safePage - 1) * pageSize;

    return {
      items: list.slice(startIdx, startIdx + pageSize),
      total,
      page: safePage,
      pageSize,
      totalPages,
    };
  },

  async updateBookingStatus(
    bookingId: string,
    status: BookingStatus,
    actingUserToken: string | null
  ): Promise<Booking> {
    await delay(280);
    const userId = decodeMockUserId(actingUserToken);
    const db = loadMockDb();
    const actingUser = db.users.find((u) => u.id === userId);
    if (!actingUser) {
      throw new ApiError({ status: 401, message: 'Authentication required.' });
    }

    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) {
      throw new ApiError({ status: 404, message: 'Booking not found.' });
    }

    // Customers can only cancel their own upcoming confirmed bookings
    if (actingUser.role !== 'admin') {
      if (booking.customerId !== actingUser.id) {
        throw new ApiError({ status: 403, message: 'You are not permitted to modify this booking.' });
      }
      if (status !== 'cancelled') {
        throw new ApiError({ status: 403, message: 'Only administrators can complete bookings.' });
      }
      if (booking.status !== 'confirmed') {
        throw new ApiError({ status: 400, message: 'Only confirmed bookings can be cancelled.' });
      }
    } else if (booking.status !== 'confirmed' && status === 'completed') {
      throw new ApiError({ status: 400, message: 'Only confirmed bookings can be marked as completed.' });
    }

    booking.status = status;
    booking.updatedAt = new Date().toISOString();

    // Free up slot availability when a booking is cancelled
    if (status === 'cancelled') {
      const slot = db.slots.find((s) => s.id === booking.slotId);
      if (slot) {
        slot.isBooked = false;
        slot.bookingId = null;
      }
    }

    saveMockDb(db);
    return booking;
  },

  // ---------------- DASHBOARD ----------------
  async getDashboardStats(dateFrom?: string, dateTo?: string): Promise<DashboardStats> {
    await delay(220);
    const db = loadMockDb();

    let filtered = [...db.bookings];
    if (dateFrom || dateTo) {
      filtered = filtered.filter((b) => {
        const d = parseISO(b.date);
        const start = dateFrom ? startOfDay(parseISO(dateFrom)) : new Date(0);
        const end = dateTo ? endOfDay(parseISO(dateTo)) : new Date(8640000000000000);
        return isWithinInterval(d, { start, end });
      });
    }

    const totalBookings = filtered.length;
    const upcomingBookings = filtered.filter((b) => b.status === 'confirmed').length;
    const completedBookings = filtered.filter((b) => b.status === 'completed').length;
    const cancelledBookings = filtered.filter((b) => b.status === 'cancelled').length;

    // Revenue calculated strictly from completed bookings
    const totalRevenue = filtered
      .filter((b) => b.status === 'completed')
      .reduce((sum, b) => sum + b.price, 0);

    // Revenue & bookings time series by date
    const byDate = new Map<string, { revenue: number; bookings: number }>();
    filtered.forEach((b) => {
      const prev = byDate.get(b.date) ?? { revenue: 0, bookings: 0 };
      byDate.set(b.date, {
        revenue: prev.revenue + (b.status === 'completed' ? b.price : 0),
        bookings: prev.bookings + 1,
      });
    });

    const revenueSeries: RevenuePoint[] = Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, vals]) => ({
        date,
        label: format(parseISO(date), 'MMM d'),
        revenue: vals.revenue,
        bookings: vals.bookings,
      }));

    // Service breakdown
    const byService = new Map<string, { serviceName: string; bookings: number; revenue: number }>();
    filtered.forEach((b) => {
      const prev = byService.get(b.serviceId) ?? {
        serviceName: b.serviceName,
        bookings: 0,
        revenue: 0,
      };
      byService.set(b.serviceId, {
        serviceName: b.serviceName,
        bookings: prev.bookings + 1,
        revenue: prev.revenue + (b.status === 'completed' ? b.price : 0),
      });
    });

    const serviceBreakdown = Array.from(byService.entries())
      .map(([serviceId, vals]) => ({
        serviceId,
        serviceName: vals.serviceName,
        bookings: vals.bookings,
        revenue: vals.revenue,
      }))
      .sort((a, b) => b.bookings - a.bookings);

    const statusBreakdown = [
      { status: 'confirmed' as const, label: 'Upcoming', count: upcomingBookings },
      { status: 'completed' as const, label: 'Completed', count: completedBookings },
      { status: 'cancelled' as const, label: 'Cancelled', count: cancelledBookings },
    ];

    const recentBookings = [...filtered]
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.createdAt.localeCompare(a.createdAt);
      })
      .slice(0, 6);

    return {
      totalBookings,
      upcomingBookings,
      completedBookings,
      cancelledBookings,
      totalRevenue,
      activeServicesCount: db.services.filter((s) => s.isActive).length,
      totalCustomersCount: db.users.filter((u) => u.role === 'customer').length,
      revenueSeries,
      serviceBreakdown,
      statusBreakdown,
      recentBookings,
    };
  },

  // ---------------- CUSTOMERS ----------------
  async listCustomers(search?: string): Promise<CustomerSummary[]> {
    await delay(200);
    const db = loadMockDb();
    let customers = db.users.filter((u) => u.role === 'customer');

    if (search?.trim()) {
      const q = search.trim().toLowerCase();
      customers = customers.filter(
        (c) =>
          c.fullName.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          (c.company ?? '').toLowerCase().includes(q)
      );
    }

    return customers
      .map((c) => {
        const customerBookings = db.bookings.filter((b) => b.customerId === c.id);
        const completed = customerBookings.filter((b) => b.status === 'completed');
        const sortedDates = [...customerBookings].sort((a, b) => b.date.localeCompare(a.date));
        return {
          id: c.id,
          fullName: c.fullName,
          email: c.email,
          phone: c.phone,
          company: c.company,
          createdAt: c.createdAt,
          totalBookings: customerBookings.length,
          upcomingBookings: customerBookings.filter((b) => b.status === 'confirmed').length,
          completedBookings: completed.length,
          cancelledBookings: customerBookings.filter((b) => b.status === 'cancelled').length,
          totalSpent: completed.reduce((sum, b) => sum + b.price, 0),
          lastBookingDate: sortedDates[0]?.date,
        };
      })
      .sort((a, b) => b.totalSpent - a.totalSpent);
  },
};
