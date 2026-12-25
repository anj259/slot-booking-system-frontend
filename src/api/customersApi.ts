import { ENV } from '@/src/config/env';
import { apiRequest } from '@/src/api/httpClient';
import { mockService } from '@/src/api/mockService';
import type { CustomerSummary } from '@/src/types';

export const customersApi = {
  list(search?: string): Promise<CustomerSummary[]> {
    if (ENV.useMockApi) {
      return mockService.listCustomers(search);
    }
    return apiRequest<CustomerSummary[]>('/admin/customers', {
      query: { search },
    });
  },
};
