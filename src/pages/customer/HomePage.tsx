import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, CalendarClock, RefreshCw } from 'lucide-react';
import { servicesApi } from '@/src/api/servicesApi';
import { HERO_IMAGE_URL } from '@/src/data/mockDatabase';
import type { Service } from '@/src/types';
import { formatCurrency } from '@/src/utils/format';
import { ServiceImage } from '@/src/components/ui/ServiceImage';

const STEPS = [
  {
    number: '01',
    title: 'Choose a service',
    description:
      'Review transparent durations, pricing, and session focus areas across all active offerings.',
  },
  {
    number: '02',
    title: 'Pick an open date and time',
    description:
      'Select from live calendar availability with real-time slot locking to prevent double bookings.',
  },
  {
    number: '03',
    title: 'Receive instant confirmation',
    description:
      'Review your booking summary and lock in your slot with a unique reference ID you can manage anytime.',
  },
];

const REASONS = [
  {
    icon: CalendarClock,
    title: 'Zero double bookings',
    description:
      'Every time slot is verified directly against live availability before your reservation is finalized.',
  },
  {
    icon: RefreshCw,
    title: 'Flexible cancellations',
    description:
      'Cancel any upcoming confirmed appointment directly from your dashboard to immediately free the slot.',
  },
  {
    icon: ShieldCheck,
    title: 'Transparent scheduling',
    description:
      'Clear session lengths, upfront pricing, and consolidated booking history in a single workspace.',
  },
];

export function HomePage() {
  const [services, setServices] = useState<Service[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const list = await servicesApi.list({ activeOnly: true });
        if (active) setServices(list);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load services.');
      } finally {
        if (active) setIsLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-center">
              <p className="text-sm font-medium text-indigo-700 mb-3">
                Private Advisory &amp; Studio Booking
              </p>
              <h1
                className="font-display font-bold tracking-tight text-slate-900 leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
              >
                Book focused sessions on your schedule
              </h1>
              <p className="mt-5 text-base text-slate-600 leading-relaxed max-w-lg">
                Browse active services, check real-time calendar openings, and confirm your
                appointment in under a minute.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/services"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-700 px-5 py-3 text-sm font-medium text-white hover:bg-indigo-800 transition-colors whitespace-nowrap"
                >
                  Browse Services
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center justify-center px-3 py-3 text-sm font-medium text-slate-700 hover:text-slate-900 transition-colors whitespace-nowrap"
                >
                  How booking works
                </a>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="aspect-[16/10] lg:aspect-auto lg:h-full w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                <ServiceImage
                  src={HERO_IMAGE_URL}
                  alt="Modern consultation studio with pale oak table and daylight"
                  category="SlotGrid Studio"
                  className="lg:h-full w-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Grounded Studio Metrics Row */}
          <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-6 border-t border-slate-100 pt-8">
            <div>
              <p className="font-display text-2xl font-semibold text-slate-900 tabular-nums">
                {services.length || 6}
              </p>
              <p className="mt-1 text-xs text-slate-500">Active bookable services</p>
            </div>
            <div>
              <p className="font-display text-2xl font-semibold text-slate-900 tabular-nums">
                30–90 min
              </p>
              <p className="mt-1 text-xs text-slate-500">Flexible session durations</p>
            </div>
            <div>
              <p className="font-display text-2xl font-semibold text-slate-900 tabular-nums">
                10 AM – 7 PM
              </p>
              <p className="mt-1 text-xs text-slate-500">Weekday booking hours</p>
            </div>
            <div>
              <p className="font-display text-2xl font-semibold text-slate-900 tabular-nums">
                Instant
              </p>
              <p className="mt-1 text-xs text-slate-500">Confirmed slot reservation</p>
            </div>
          </div>
        </div>
      </section>

      {/* Active Services Section */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
              Available services
            </h2>
            <p className="mt-2 text-sm text-slate-600 max-w-xl">
              Select a service below to view open dates and reserve your preferred time slot.
            </p>
          </div>
          <Link
            to="/services"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-700 hover:text-indigo-800 whitespace-nowrap shrink-0"
          >
            View all services
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800">
            {error}
          </div>
        ) : isLoading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-white overflow-hidden"
              >
                <div className="aspect-[4/3] bg-slate-100 animate-pulse" />
                <div className="p-5 space-y-3">
                  <div className="h-3.5 w-24 rounded bg-slate-100 animate-pulse" />
                  <div className="h-5 w-44 rounded bg-slate-100 animate-pulse" />
                  <div className="h-10 w-full rounded bg-slate-100 animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {services.slice(0, 6).map((service) => (
              <article
                key={service.id}
                className="group flex flex-col rounded-xl border border-slate-200 bg-white overflow-hidden transition-shadow duration-200 hover:shadow-md"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                  <ServiceImage
                    src={service.imageUrl}
                    alt={service.name}
                    category={service.category}
                    accentVariant={service.accentVariant}
                    className="transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span>{service.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{service.durationMinutes} min</span>
                  </div>
                  <h3 className="mt-2 font-display text-lg font-semibold text-slate-900">
                    {service.name}
                  </h3>
                  <p className="mt-2 flex-1 text-sm text-slate-600 leading-relaxed line-clamp-2">
                    {service.description}
                  </p>
                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <span className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(service.price)}
                    </span>
                    <Link
                      to={`/book-service/${service.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-700 transition-colors whitespace-nowrap"
                    >
                      Book Now
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* How Booking Works */}
      <section
        id="how-it-works"
        className="border-y border-slate-200 bg-white"
      >
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-xl mb-12">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
              How booking works
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              A three-step scheduling workflow built to get you confirmed without back-and-forth emails.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            {STEPS.map((step) => (
              <div
                key={step.number}
                className="border-t border-slate-200 pt-5"
              >
                <span className="font-mono text-sm font-medium text-indigo-700 tabular-nums">
                  {step.number}.
                </span>
                <h3 className="mt-3 font-display text-lg font-semibold text-slate-900">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 items-start">
          <div className="lg:col-span-4">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
              Why teams book with SlotGrid
            </h2>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              Every detail of our scheduling flow prioritizes clarity, accuracy, and control for
              both customers and studio administrators.
            </p>
          </div>
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-6">
            {REASONS.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="text-base font-semibold text-slate-900">{title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
