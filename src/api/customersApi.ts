import { apiRequest } from '@/src/api/httpClient';
import type { CustomerSummary } from '@/src/types';

export const customersApi = {
  async list(search?: string): Promise<CustomerSummary[]> {
    const customers = await apiRequest<CustomerSummary[]>('/admin/customers');
    if (search?.trim()) {
      const q = search.trim().toLowerCase();
      return customers.filter(
        (c) =>
          c.fullName.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q)
      );
    }
    return customers;
  },
};
