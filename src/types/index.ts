export type UserRole = 'admin' | 'customer';

export type BookingStatus = 'confirmed' | 'completed' | 'cancelled';

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  phone?: string;
  company?: string;
  createdAt: string;
}

export interface AuthSession {
  user: User;
  token: string;
  expiresAt: string;
}

export interface Service {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  durationMinutes: number;
  isActive: boolean;
  imageUrl?: string;
  accentVariant?: 'indigo' | 'slate' | 'emerald' | 'amber';
  createdAt: string;
  updatedAt: string;
}

export interface TimeSlot {
  id: string;
  serviceId: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm (24h)
  endTime: string; // HH:mm (24h)
  isBooked: boolean;
  bookingId?: string | null;
  createdAt: string;
}

export interface Booking {
  id: string;
  bookingCode: string; // e.g., SG-2026-1042
  customerId: string;
  customerName: string;
  customerEmail: string;
  serviceId: string;
  serviceName: string;
  slotId: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm (24h)
  endTime: string; // HH:mm (24h)
  durationMinutes: number;
  price: number;
  status: BookingStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerSummary {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  company?: string;
  createdAt: string;
  totalBookings: number;
  upcomingBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  totalSpent: number; // Strictly from completed bookings
  lastBookingDate?: string;
}

export interface RevenuePoint {
  date: string;
  label: string;
  revenue: number;
  bookings: number;
}

export interface ServiceBreakdownPoint {
  serviceId: string;
  serviceName: string;
  bookings: number;
  revenue: number;
}

export interface StatusBreakdownPoint {
  status: BookingStatus;
  label: string;
  count: number;
}

export interface DashboardStats {
  totalBookings: number;
  upcomingBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  totalRevenue: number; // Strictly from completed bookings
  activeServicesCount: number;
  totalCustomersCount: number;
  revenueSeries: RevenuePoint[];
  serviceBreakdown: ServiceBreakdownPoint[];
  statusBreakdown: StatusBreakdownPoint[];
  recentBookings: Booking[];
}

export interface ApiErrorPayload {
  message: string;
  code?: string;
  status: number;
  details?: Record<string, string>;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface UpdateProfilePayload {
  fullName: string;
  phone?: string;
  company?: string;
}

export interface ServiceFormPayload {
  name: string;
  category: string;
  description: string;
  price: number;
  durationMinutes: number;
  isActive: boolean;
  imageUrl?: string;
}

export interface GenerateSlotsPayload {
  serviceId: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationMinutes: number;
}

export interface GenerateSlotsResult {
  created: TimeSlot[];
  skippedOverlaps: number;
}

export interface CreateBookingPayload {
  serviceId: string;
  slotId: string;
  notes?: string;
}

export interface BookingFilterParams {
  search?: string;
  date?: string;
  serviceId?: string;
  status?: BookingStatus | 'all';
  customerId?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface DeleteServiceResult {
  deleted: boolean;
  deactivated: boolean;
  message: string;
  service?: Service;
}
