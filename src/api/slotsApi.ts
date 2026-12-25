import { ENV } from '@/src/config/env';
import { apiRequest } from '@/src/api/httpClient';
import { mockService } from '@/src/api/mockService';
import type { GenerateSlotsPayload, GenerateSlotsResult, TimeSlot } from '@/src/types';

export const slotsApi = {
  list(params: { serviceId?: string; date?: string }): Promise<TimeSlot[]> {
    if (ENV.useMockApi) {
      return mockService.listSlots(params);
    }
    return apiRequest<TimeSlot[]>('/slots', {
      query: {
        serviceId: params.serviceId,
        date: params.date,
      },
      requiresAuth: false,
    });
  },

  generate(payload: GenerateSlotsPayload): Promise<GenerateSlotsResult> {
    if (ENV.useMockApi) {
      return mockService.generateSlots(payload);
    }
    return apiRequest<GenerateSlotsResult>('/admin/slots/generate', {
      method: 'POST',
      body: payload,
    });
  },

  remove(slotId: string): Promise<void> {
    if (ENV.useMockApi) {
      return mockService.deleteSlot(slotId);
    }
    return apiRequest<void>(`/admin/slots/${slotId}`, {
      method: 'DELETE',
    });
  },
};
