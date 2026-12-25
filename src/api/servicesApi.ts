import { apiRequest } from '@/src/api/httpClient';
import type { DeleteServiceResult, Service, ServiceFormPayload } from '@/src/types';

interface BackendService {
  id: string;
  name: string;
  description: string | null;
  category?: string | null;
  price: number | string;
  duration_minutes: number;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

function mapService(row: BackendService): Service {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? '',
    category: row.category ?? 'General',
    price: Number(row.price),
    durationMinutes: row.duration_minutes,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? row.created_at,
  };
}

function toBackendPayload(payload: Partial<ServiceFormPayload>) {
  const body: Record<string, unknown> = {};
  if (payload.name !== undefined) body.name = payload.name;
  if (payload.description !== undefined) body.description = payload.description;
  if (payload.price !== undefined) body.price = payload.price;
  if (payload.durationMinutes !== undefined) body.duration_minutes = payload.durationMinutes;
  if (payload.isActive !== undefined) body.is_active = payload.isActive;
  return body;
}

export const servicesApi = {
  async list(options?: { activeOnly?: boolean; search?: string }): Promise<Service[]> {
    const rows = await apiRequest<BackendService[]>('/services', {
      query: {
        active: options?.activeOnly ? 'true' : undefined,
      },
      requiresAuth: false,
    });
    let services = rows.map(mapService);
    if (options?.search?.trim()) {
      const term = options.search.trim().toLowerCase();
      services = services.filter(
        (s) =>
          s.name.toLowerCase().includes(term) ||
          s.description.toLowerCase().includes(term)
      );
    }
    return services;
  },

  async getById(serviceId: string): Promise<Service> {
    const row = await apiRequest<BackendService>(`/services/${serviceId}`, {
      requiresAuth: false,
    });
    return mapService(row);
  },

  async create(payload: ServiceFormPayload): Promise<Service> {
    const row = await apiRequest<BackendService>('/services', {
      method: 'POST',
      body: toBackendPayload(payload),
    });
    return mapService(row);
  },

  async update(serviceId: string, payload: Partial<ServiceFormPayload>): Promise<Service> {
    const row = await apiRequest<BackendService>(`/services/${serviceId}`, {
      method: 'PUT',
      body: toBackendPayload(payload),
    });
    return mapService(row);
  },

  async toggleStatus(serviceId: string, isActive?: boolean): Promise<Service> {
    const row = await apiRequest<BackendService>(`/services/${serviceId}/status`, {
      method: 'PATCH',
      body: isActive !== undefined ? { is_active: isActive } : {},
    });
    return mapService(row);
  },

  async remove(serviceId: string): Promise<DeleteServiceResult> {
    return apiRequest<DeleteServiceResult>(`/services/${serviceId}`, {
      method: 'DELETE',
    });
  },
};
