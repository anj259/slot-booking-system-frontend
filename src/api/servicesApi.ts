import { ENV } from '@/src/config/env';
import { apiRequest } from '@/src/api/httpClient';
import { mockService } from '@/src/api/mockService';
import type { DeleteServiceResult, Service, ServiceFormPayload } from '@/src/types';

export const servicesApi = {
  list(options?: { activeOnly?: boolean; search?: string }): Promise<Service[]> {
    if (ENV.useMockApi) {
      return mockService.listServices(options);
    }
    return apiRequest<Service[]>('/services', {
      query: {
        activeOnly: options?.activeOnly,
        search: options?.search,
      },
      requiresAuth: false,
    });
  },

  getById(serviceId: string): Promise<Service> {
    if (ENV.useMockApi) {
      return mockService.getServiceById(serviceId);
    }
    return apiRequest<Service>(`/services/${serviceId}`, { requiresAuth: false });
  },

  create(payload: ServiceFormPayload): Promise<Service> {
    if (ENV.useMockApi) {
      return mockService.createService(payload);
    }
    return apiRequest<Service>('/admin/services', {
      method: 'POST',
      body: payload,
    });
  },

  update(serviceId: string, payload: Partial<ServiceFormPayload>): Promise<Service> {
    if (ENV.useMockApi) {
      return mockService.updateService(serviceId, payload);
    }
    return apiRequest<Service>(`/admin/services/${serviceId}`, {
      method: 'PATCH',
      body: payload,
    });
  },

  remove(serviceId: string): Promise<DeleteServiceResult> {
    if (ENV.useMockApi) {
      return mockService.deleteService(serviceId);
    }
    return apiRequest<DeleteServiceResult>(`/admin/services/${serviceId}`, {
      method: 'DELETE',
    });
  },
};
