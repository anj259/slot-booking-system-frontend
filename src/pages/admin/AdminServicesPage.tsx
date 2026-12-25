import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Plus, Search, Pencil, Trash2, LayoutGrid, List } from 'lucide-react';
import toast from 'react-hot-toast';
import { servicesApi } from '@/src/api/servicesApi';
import type { Service, ServiceFormPayload } from '@/src/types';
import { cn, formatCurrency } from '@/src/utils/format';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { Textarea } from '@/src/components/ui/Textarea';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { Modal } from '@/src/components/ui/Modal';
import { ConfirmDialog } from '@/src/components/ui/ConfirmDialog';
import { DataTable, type ColumnDef } from '@/src/components/ui/DataTable';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { ServiceImage } from '@/src/components/ui/ServiceImage';

const EMPTY_FORM: ServiceFormPayload = {
  name: '',
  category: 'Advisory',
  description: '',
  price: 150,
  durationMinutes: 60,
  isActive: true,
  imageUrl: '',
};

export function AdminServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [form, setForm] = useState<ServiceFormPayload>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);

  const [serviceToDelete, setServiceToDelete] = useState<Service | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadServices = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await servicesApi.list({ search: search.trim() || undefined });
      setServices(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load services.');
    } finally {
      setIsLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  const openCreateModal = () => {
    setEditingService(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (svc: Service) => {
    setEditingService(svc);
    setForm({
      name: svc.name,
      category: svc.category,
      description: svc.description,
      price: svc.price,
      durationMinutes: svc.durationMinutes,
      isActive: svc.isActive,
      imageUrl: svc.imageUrl ?? '',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const validateForm = () => {
    const next: Record<string, string> = {};
    if (form.name.trim().length < 2) next.name = 'Service name is required.';
    if (form.description.trim().length < 10)
      next.description = 'Add a short description (at least 10 characters).';
    if (Number(form.price) < 0 || Number.isNaN(Number(form.price)))
      next.price = 'Enter a valid non-negative price.';
    if (Number(form.durationMinutes) < 15 || Number(form.durationMinutes) > 240)
      next.durationMinutes = 'Duration must be between 15 and 240 minutes.';
    setFormErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSaving(true);
    try {
      if (editingService) {
        await servicesApi.update(editingService.id, form);
        toast.success('Service updated.');
      } else {
        await servicesApi.create(form);
        toast.success('Service added.');
      }
      setModalOpen(false);
      await loadServices();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save service.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async (svc: Service) => {
    try {
      await servicesApi.update(svc.id, { isActive: !svc.isActive });
      toast.success(svc.isActive ? 'Service deactivated.' : 'Service activated.');
      await loadServices();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!serviceToDelete) return;
    setIsDeleting(true);
    try {
      const result = await servicesApi.remove(serviceToDelete.id);
      if (result.deactivated) {
        toast.success(result.message, { duration: 5000 });
      } else {
        toast.success(result.message);
      }
      setServiceToDelete(null);
      await loadServices();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to remove service.');
    } finally {
      setIsDeleting(false);
    }
  };

  const columns: ColumnDef<Service>[] = [
    {
      key: 'name',
      header: 'Service',
      render: (svc) => (
        <div className="min-w-0">
          <p className="font-medium text-slate-900">{svc.name}</p>
          <p className="text-xs text-slate-500">{svc.category}</p>
        </div>
      ),
    },
    {
      key: 'duration',
      header: 'Duration',
      render: (svc) => <span className="tabular-nums">{svc.durationMinutes} min</span>,
    },
    {
      key: 'price',
      header: 'Price',
      align: 'right',
      render: (svc) => (
        <span className="font-mono font-medium text-slate-900 tabular-nums">
          {formatCurrency(svc.price)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (svc) => <StatusBadge status={svc.isActive ? 'active' : 'inactive'} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (svc) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleToggleActive(svc)}
          >
            {svc.isActive ? 'Deactivate' : 'Activate'}
          </Button>
          <button
            type="button"
            title="Edit service"
            aria-label={`Edit ${svc.name}`}
            onClick={() => openEditModal(svc)}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Delete or deactivate service"
            aria-label={`Delete ${svc.name}`}
            onClick={() => setServiceToDelete(svc)}
            className="rounded-md p-1.5 text-rose-600 hover:bg-rose-50 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Services
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Add, edit, activate, or safely deactivate offerings available to customers.
          </p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
          Add Service
        </Button>
      </div>

      {/* Search & View Switch */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="w-full sm:w-80">
          <Input
            placeholder="Search services..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftAddon={<Search className="h-4 w-4" />}
            aria-label="Search services"
          />
        </div>
        <div className="inline-flex items-center self-start rounded-lg border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            aria-pressed={viewMode === 'cards'}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer',
              viewMode === 'cards' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
            )}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Cards
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            aria-pressed={viewMode === 'table'}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer',
              viewMode === 'table' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
            )}
          >
            <List className="h-3.5 w-3.5" />
            Table
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {viewMode === 'table' ? (
        <DataTable
          columns={columns}
          rows={services}
          rowKey={(svc) => svc.id}
          isLoading={isLoading}
          emptyTitle="No services found"
          emptyDescription="Create a service to start generating bookable time slots."
          emptyAction={
            <Button onClick={openCreateModal} leftIcon={<Plus className="h-4 w-4" />}>
              Add Service
            </Button>
          }
        />
      ) : isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-72 rounded-xl border border-slate-200 bg-white animate-pulse" />
          ))}
        </div>
      ) : services.length === 0 ? (
        <EmptyState
          title="No services found"
          description="Try a different search query or create your first service."
          action={
            <Button onClick={openCreateModal} leftIcon={<Plus className="h-4 w-4" />}>
              Add Service
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {services.map((svc) => (
            <article
              key={svc.id}
              className="flex flex-col rounded-xl border border-slate-200 bg-white overflow-hidden"
            >
              <div className="aspect-[16/9] w-full bg-slate-100">
                <ServiceImage
                  src={svc.imageUrl}
                  alt={svc.name}
                  category={svc.category}
                  accentVariant={svc.accentVariant}
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500">
                    {svc.category} · <span className="tabular-nums">{svc.durationMinutes} min</span>
                  </span>
                  <StatusBadge status={svc.isActive ? 'active' : 'inactive'} />
                </div>
                <h2 className="mt-2 font-display text-lg font-semibold text-slate-900">
                  {svc.name}
                </h2>
                <p className="mt-1.5 flex-1 text-sm text-slate-600 line-clamp-2">
                  {svc.description}
                </p>
                <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <span className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(svc.price)}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleActive(svc)}
                    >
                      {svc.isActive ? 'Deactivate' : 'Activate'}
                    </Button>
                    <button
                      type="button"
                      title="Edit service"
                      aria-label={`Edit ${svc.name}`}
                      onClick={() => openEditModal(svc)}
                      className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      title="Delete service"
                      aria-label={`Delete ${svc.name}`}
                      onClick={() => setServiceToDelete(svc)}
                      className="rounded-lg p-2 text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => !isSaving && setModalOpen(false)}
        title={editingService ? 'Edit service' : 'Add new service'}
        description="Configure pricing, session duration, and customer visibility."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={isSaving}>
              Cancel
            </Button>
            <Button type="submit" form="service-form" isLoading={isSaving}>
              {editingService ? 'Save Changes' : 'Create Service'}
            </Button>
          </>
        }
      >
        <form id="service-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Service name"
              placeholder="e.g., Executive Strategy Session"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              error={formErrors.name}
              required
            />
            <Input
              label="Category"
              placeholder="e.g., Strategy, Finance, Design"
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
            />
          </div>

          <Textarea
            label="Description"
            placeholder="Describe what customers receive during this session..."
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            error={formErrors.description}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Price (USD)"
              type="number"
              min="0"
              step="1"
              value={String(form.price)}
              onChange={(e) => setForm((f) => ({ ...f, price: Number(e.target.value) }))}
              error={formErrors.price}
              required
            />
            <Input
              label="Duration (minutes)"
              type="number"
              min="15"
              max="240"
              step="15"
              value={String(form.durationMinutes)}
              onChange={(e) =>
                setForm((f) => ({ ...f, durationMinutes: Number(e.target.value) }))
              }
              error={formErrors.durationMinutes}
              required
            />
          </div>

          <Input
            label="Image URL (optional)"
            placeholder="Leave empty to use default studio cover"
            value={form.imageUrl ?? ''}
            onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
          />

          <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
              className="h-4 w-4 rounded border-slate-300 text-indigo-700 focus:ring-indigo-500"
            />
            Active and visible for customer booking
          </label>
        </form>
      </Modal>

      {/* Safe Delete Confirm Dialog */}
      <ConfirmDialog
        isOpen={Boolean(serviceToDelete)}
        onClose={() => setServiceToDelete(null)}
        onConfirm={handleConfirmDelete}
        isLoading={isDeleting}
        title="Delete service?"
        message={
          serviceToDelete
            ? `If "${serviceToDelete.name}" has existing booking records, it will be safely deactivated instead of permanently deleted to preserve history.`
            : ''
        }
        confirmLabel="Continue"
      />
    </div>
  );
}
