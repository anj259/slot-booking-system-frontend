import { addDays, subDays, format } from 'date-fns';
import { ENV } from '@/src/config/env';
import type { Booking, Service, TimeSlot, User } from '@/src/types';
import { minutesToTime } from '@/src/utils/format';

export const HERO_IMAGE_URL = '/src/assets/images/hero_booking_studio_1798189501861.jpg';

export interface MockUserRecord extends User {
  passwordHash: string;
}

export interface MockDatabaseSchema {
  users: MockUserRecord[];
  services: Service[];
  slots: TimeSlot[];
  bookings: Booking[];
  bookingSequence: number;
}

// Note: Demo credentials are only for the isolated client-side mock adapter.
// When VITE_API_BASE_URL is configured and VITE_USE_MOCK_API is false,
// authentication is handled entirely by your Node.js + Supabase backend.
export const DEMO_ACCOUNTS = {
  admin: { email: 'admin@slotgrid.io', password: 'Password123!' },
  customer: { email: 'maya.chen@northstar.co', password: 'Password123!' },
} as const;

function dateOffset(days: number): string {
  const base = days >= 0 ? addDays(new Date(), days) : subDays(new Date(), Math.abs(days));
  return format(base, 'yyyy-MM-dd');
}

function generateSeedSlots(
  serviceId: string,
  date: string,
  startHour: number,
  endHour: number,
  durationMinutes: number,
  bookedStartTimes: string[] = []
): TimeSlot[] {
  const result: TimeSlot[] = [];
  let cursor = startHour * 60;
  const end = endHour * 60;
  let index = 1;

  while (cursor + durationMinutes <= end) {
    const startTime = minutesToTime(cursor);
    const endTime = minutesToTime(cursor + durationMinutes);
    const isBooked = bookedStartTimes.includes(startTime);
    result.push({
      id: `slot_${serviceId}_${date}_${index}`,
      serviceId,
      date,
      startTime,
      endTime,
      isBooked,
      bookingId: null,
      createdAt: new Date().toISOString(),
    });
    cursor += durationMinutes;
    index += 1;
  }

  return result;
}

function createInitialSeed(): MockDatabaseSchema {
  const nowIso = new Date().toISOString();

  const users: MockUserRecord[] = [
    {
      id: 'usr_admin_1',
      fullName: 'Daniel Park',
      email: 'admin@slotgrid.io',
      role: 'admin',
      phone: '+1 (415) 555-0102',
      company: 'SlotGrid Studio',
      createdAt: subDays(new Date(), 180).toISOString(),
      passwordHash: btoa('Password123!'),
    },
    {
      id: 'usr_cust_1',
      fullName: 'Maya Chen',
      email: 'maya.chen@northstar.co',
      role: 'customer',
      phone: '+1 (415) 555-0148',
      company: 'Northstar Labs',
      createdAt: subDays(new Date(), 92).toISOString(),
      passwordHash: btoa('Password123!'),
    },
    {
      id: 'usr_cust_2',
      fullName: 'Liam O’Connor',
      email: 'liam.oconnor@harborfield.com',
      role: 'customer',
      phone: '+1 (212) 555-0194',
      company: 'Harborfield Advisory',
      createdAt: subDays(new Date(), 78).toISOString(),
      passwordHash: btoa('Password123!'),
    },
    {
      id: 'usr_cust_3',
      fullName: 'Priya Nair',
      email: 'priya.nair@vergeworks.io',
      role: 'customer',
      phone: '+1 (312) 555-0167',
      company: 'VergeWorks',
      createdAt: subDays(new Date(), 64).toISOString(),
      passwordHash: btoa('Password123!'),
    },
    {
      id: 'usr_cust_4',
      fullName: 'Ethan Brooks',
      email: 'ethan.brooks@kestrel.design',
      role: 'customer',
      phone: '+1 (646) 555-0131',
      company: 'Kestrel Design',
      createdAt: subDays(new Date(), 50).toISOString(),
      passwordHash: btoa('Password123!'),
    },
    {
      id: 'usr_cust_5',
      fullName: 'Sofia Martinez',
      email: 'sofia.martinez@clarohealth.org',
      role: 'customer',
      phone: '+1 (617) 555-0178',
      company: 'Claro Health',
      createdAt: subDays(new Date(), 41).toISOString(),
      passwordHash: btoa('Password123!'),
    },
    {
      id: 'usr_cust_6',
      fullName: 'Noah Alvarez',
      email: 'noah.alvarez@peakline.co',
      role: 'customer',
      phone: '+1 (206) 555-0183',
      company: 'Peakline Ventures',
      createdAt: subDays(new Date(), 28).toISOString(),
      passwordHash: btoa('Password123!'),
    },
  ];

  const services: Service[] = [
    {
      id: 'srv_strategy',
      name: 'Executive Strategy Session',
      category: 'Strategy',
      description:
        'Focused one-on-one planning session covering quarterly priorities, operational bottlenecks, and market positioning.',
      price: 240,
      durationMinutes: 60,
      isActive: true,
      imageUrl: '/src/assets/images/service_strategy_session_1798189501419.jpg',
      accentVariant: 'indigo',
      createdAt: subDays(new Date(), 120).toISOString(),
      updatedAt: nowIso,
    },
    {
      id: 'srv_ux_audit',
      name: 'UX & Product Audit',
      category: 'Product Design',
      description:
        'Structured walkthrough of your key user flows, onboarding friction, and accessibility findings with prioritized notes.',
      price: 185,
      durationMinutes: 45,
      isActive: true,
      imageUrl: '/src/assets/images/service_design_audit_1798189502129.jpg',
      accentVariant: 'slate',
      createdAt: subDays(new Date(), 110).toISOString(),
      updatedAt: nowIso,
    },
    {
      id: 'srv_financial',
      name: 'Financial Planning Review',
      category: 'Finance',
      description:
        'Comprehensive review of cash flow forecasts, unit economics, and capital allocation tailored to growing teams.',
      price: 290,
      durationMinutes: 60,
      isActive: true,
      imageUrl: '/src/assets/images/service_financial_planning_1798189502023.jpg',
      accentVariant: 'indigo',
      createdAt: subDays(new Date(), 95).toISOString(),
      updatedAt: nowIso,
    },
    {
      id: 'srv_coaching',
      name: 'Leadership & Career Coaching',
      category: 'Coaching',
      description:
        'Private coaching session focused on executive communication, team delegation, and career progression milestones.',
      price: 150,
      durationMinutes: 30,
      isActive: true,
      imageUrl: '/src/assets/images/service_career_coaching_1798189501457.jpg',
      accentVariant: 'emerald',
      createdAt: subDays(new Date(), 80).toISOString(),
      updatedAt: nowIso,
    },
    {
      id: 'srv_brand',
      name: 'Brand Identity Workshop',
      category: 'Brand',
      description:
        'Collaborative working session aligning visual direction, voice guidelines, and messaging hierarchy for launches.',
      price: 360,
      durationMinutes: 90,
      isActive: true,
      imageUrl: '/src/assets/images/service_brand_workshop_1798189503843.jpg',
      accentVariant: 'slate',
      createdAt: subDays(new Date(), 60).toISOString(),
      updatedAt: nowIso,
    },
    {
      id: 'srv_legal',
      name: 'Contract & Compliance Review',
      category: 'Advisory',
      description:
        'Detailed consultation reviewing vendor agreements, client MSAs, and standard commercial terms before signing.',
      price: 210,
      durationMinutes: 30,
      isActive: true,
      accentVariant: 'amber',
      createdAt: subDays(new Date(), 45).toISOString(),
      updatedAt: nowIso,
    },
  ];

  // Generate available slots across the next 10 days for all active services
  const slots: TimeSlot[] = [];
  for (let d = 0; d <= 10; d += 1) {
    const dayStr = dateOffset(d);
    slots.push(
      ...generateSeedSlots('srv_strategy', dayStr, 10, 18, 60),
      ...generateSeedSlots('srv_ux_audit', dayStr, 10, 19, 45),
      ...generateSeedSlots('srv_financial', dayStr, 9, 17, 60),
      ...generateSeedSlots('srv_coaching', dayStr, 10, 19, 30),
      ...generateSeedSlots('srv_brand', dayStr, 10, 16, 90),
      ...generateSeedSlots('srv_legal', dayStr, 10, 17, 30)
    );
  }

  // Helper to claim a slot for upcoming seed bookings
  const bookings: Booking[] = [];
  let bookingSeq = 1041;

  const addUpcomingBooking = (
    customerId: string,
    serviceId: string,
    dayDelta: number,
    startTime: string,
    notes?: string
  ) => {
    const customer = users.find((u) => u.id === customerId)!;
    const service = services.find((s) => s.id === serviceId)!;
    const date = dateOffset(dayDelta);
    const slot = slots.find(
      (s) => s.serviceId === serviceId && s.date === date && s.startTime === startTime && !s.isBooked
    );
    if (!slot) return;
    bookingSeq += 1;
    const bookingId = `bkg_${bookingSeq}`;
    slot.isBooked = true;
    slot.bookingId = bookingId;
    bookings.push({
      id: bookingId,
      bookingCode: `SG-2026-${bookingSeq}`,
      customerId: customer.id,
      customerName: customer.fullName,
      customerEmail: customer.email,
      serviceId: service.id,
      serviceName: service.name,
      slotId: slot.id,
      date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      durationMinutes: service.durationMinutes,
      price: service.price,
      status: 'confirmed',
      notes,
      createdAt: subDays(new Date(), Math.max(1, 5 - dayDelta)).toISOString(),
      updatedAt: nowIso,
    });
  };

  const addHistoricalBooking = (
    customerId: string,
    serviceId: string,
    daysAgo: number,
    startTime: string,
    status: 'completed' | 'cancelled',
    notes?: string
  ) => {
    const customer = users.find((u) => u.id === customerId)!;
    const service = services.find((s) => s.id === serviceId)!;
    const date = dateOffset(-daysAgo);
    const [h, m] = startTime.split(':').map(Number);
    const endTime = minutesToTime(h * 60 + m + service.durationMinutes);
    bookingSeq += 1;
    const bookingId = `bkg_${bookingSeq}`;
    const slotId = `slot_hist_${bookingSeq}`;
    bookings.push({
      id: bookingId,
      bookingCode: `SG-2026-${bookingSeq}`,
      customerId: customer.id,
      customerName: customer.fullName,
      customerEmail: customer.email,
      serviceId: service.id,
      serviceName: service.name,
      slotId,
      date,
      startTime,
      endTime,
      durationMinutes: service.durationMinutes,
      price: service.price,
      status,
      notes,
      createdAt: subDays(new Date(), daysAgo + 3).toISOString(),
      updatedAt: subDays(new Date(), Math.max(0, daysAgo - 1)).toISOString(),
    });
  };

  // Historical completed & cancelled bookings (spread across last 28 days for rich charts)
  addHistoricalBooking('usr_cust_1', 'srv_strategy', 26, '10:00', 'completed', 'Q4 planning roadmap');
  addHistoricalBooking('usr_cust_2', 'srv_financial', 24, '11:00', 'completed', 'Annual budget review');
  addHistoricalBooking('usr_cust_3', 'srv_ux_audit', 22, '14:30', 'completed', 'Checkout funnel audit');
  addHistoricalBooking('usr_cust_4', 'srv_brand', 19, '10:00', 'completed', 'Series A brand refresh');
  addHistoricalBooking('usr_cust_5', 'srv_coaching', 17, '15:00', 'cancelled', 'Rescheduled for travel');
  addHistoricalBooking('usr_cust_6', 'srv_legal', 15, '11:30', 'completed', 'Master services agreement');
  addHistoricalBooking('usr_cust_1', 'srv_ux_audit', 13, '13:00', 'completed', 'Mobile onboarding screens');
  addHistoricalBooking('usr_cust_2', 'srv_strategy', 11, '16:00', 'completed', 'Pricing tier alignment');
  addHistoricalBooking('usr_cust_3', 'srv_coaching', 9, '10:30', 'completed', 'Engineering leadership transition');
  addHistoricalBooking('usr_cust_4', 'srv_financial', 8, '14:00', 'cancelled', 'Conflict with board meeting');
  addHistoricalBooking('usr_cust_5', 'srv_brand', 6, '13:00', 'completed', 'Visual identity kit review');
  addHistoricalBooking('usr_cust_6', 'srv_strategy', 4, '10:00', 'completed', 'Go-to-market sequencing');
  addHistoricalBooking('usr_cust_1', 'srv_coaching', 3, '11:00', 'completed', 'Executive presentation prep');
  addHistoricalBooking('usr_cust_2', 'srv_legal', 2, '15:00', 'completed', 'Partner referral agreement');
  addHistoricalBooking('usr_cust_3', 'srv_financial', 1, '10:00', 'completed', 'Headcount forecast');

  // Upcoming confirmed bookings (using real slots from the active schedule)
  addUpcomingBooking('usr_cust_1', 'srv_strategy', 1, '11:00', 'Annual strategy alignment');
  addUpcomingBooking('usr_cust_2', 'srv_ux_audit', 1, '13:00', 'Dashboard usability review');
  addUpcomingBooking('usr_cust_3', 'srv_financial', 2, '10:00', '2027 operating plan');
  addUpcomingBooking('usr_cust_4', 'srv_coaching', 2, '14:30', 'Design team scaling');
  addUpcomingBooking('usr_cust_5', 'srv_brand', 3, '10:00', 'Rebrand milestone check-in');
  addUpcomingBooking('usr_cust_6', 'srv_legal', 4, '11:30', 'Enterprise SaaS contract');
  addUpcomingBooking('usr_cust_1', 'srv_financial', 5, '14:00', 'Quarterly runway review');

  return {
    users,
    services,
    slots,
    bookings,
    bookingSequence: bookingSeq,
  };
}

export function loadMockDb(): MockDatabaseSchema {
  try {
    const raw = localStorage.getItem(ENV.mockDbStorageKey);
    if (raw) {
      const parsed = JSON.parse(raw) as MockDatabaseSchema;
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.services)) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage read errors and re-seed
  }
  const seeded = createInitialSeed();
  saveMockDb(seeded);
  return seeded;
}

export function saveMockDb(db: MockDatabaseSchema): void {
  try {
    localStorage.setItem(ENV.mockDbStorageKey, JSON.stringify(db));
  } catch {
    // Ignore quota errors
  }
}

export function resetMockDb(): MockDatabaseSchema {
  const seeded = createInitialSeed();
  saveMockDb(seeded);
  return seeded;
}
