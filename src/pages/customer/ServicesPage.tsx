import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ArrowRight, RefreshCw } from 'lucide-react';
import { servicesApi } from '@/src/api/servicesApi';
import type { Service } from '@/src/types';
import { cn, formatCurrency } from '@/src/utils/format';
import { Input } from '@/src/components/ui/Input';
import { Button } from '@/src/components/ui/Button';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { ServiceImage } from '@/src/components/ui/ServiceImage';

export function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadServices = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await servicesApi.list({ activeOnly: true });
      setServices(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load services.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(services.map((s) => s.category)));
    return ['all', ...unique.sort()];
  }, [services]);

  const filtered = useMemo(() => {
    return services.filter((service) => {
      const matchesCategory =
        selectedCategory === 'all' || service.category === selectedCategory;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        service.name.toLowerCase().includes(q) ||
        service.description.toLowerCase().includes(q) ||
        service.category.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [services, search, selectedCategory]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">
            Services
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Choose an active session to explore upcoming time slots and book instantly.
          </p>
        </div>
        <div className="w-full md:w-72">
          <Input
            placeholder="Search services..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftAddon={<Search className="h-4 w-4" />}
            aria-label="Search services"
          />
        </div>
      </div>

      {/* Category Filter Tabs */}
      {categories.length > 2 && (
        <div className="mb-8 flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-4">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                'rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                selectedCategory === cat
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 hover:text-slate-900'
              )}
            >
              {cat === 'all' ? 'All Categories' : cat}
            </button>
          ))}
        </div>
      )}

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-rose-800">{error}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={loadServices}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Try Again
          </Button>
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
                <div className="h-5 w-48 rounded bg-slate-100 animate-pulse" />
                <div className="h-10 w-full rounded bg-slate-100 animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No matching services"
          description="We could not find any active services matching your search criteria."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setSearch('');
                setSelectedCategory('all');
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((service) => (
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
                <h2 className="mt-2 font-display text-lg font-semibold text-slate-900">
                  {service.name}
                </h2>
                <p className="mt-2 flex-1 text-sm text-slate-600 leading-relaxed">
                  {service.description}
                </p>
                <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <span className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(service.price)}
                  </span>
                  <Link
                    to={`/book-service/${service.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-800 transition-colors whitespace-nowrap"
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
    </div>
  );
}
