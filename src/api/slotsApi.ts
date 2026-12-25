import { apiRequest } from '@/src/api/httpClient';
import type { GenerateSlotsPayload, GenerateSlotsResult, TimeSlot } from '@/src/types';

interface BackendSlot {
  id: string;
  service_id: string;
  slot_date: string;
  start_time: string;
  end_time: string;
  is_booked?: boolean;
  created_at: string;
}

function formatTime(t: string): string {
  return t.length >= 5 ? t.slice(0, 5) : t;
}

function mapSlot(row: BackendSlot): TimeSlot {
  return {
    id: row.id,
    serviceId: row.service_id,
    date: row.slot_date,
    startTime: formatTime(row.start_time),
    endTime: formatTime(row.end_time),
    isBooked: Boolean(row.is_booked),
    createdAt: row.created_at,
  };
}

function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + (m || 0);
}

function toTimeString(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export const slotsApi = {
  async list(params: { serviceId?: string; date?: string }): Promise<TimeSlot[]> {
    const rows = await apiRequest<BackendSlot[]>('/slots', {
      query: {
        service_id: params.serviceId,
        slot_date: params.date,
      },
      requiresAuth: false,
    });
    return rows.map(mapSlot);
  },

  async generate(payload: GenerateSlotsPayload): Promise<GenerateSlotsResult> {
    const startMins = toMinutes(payload.startTime || '10:00');
    const endMins = toMinutes(payload.endTime || '19:00');
    const step = payload.durationMinutes || 60;

    const created: TimeSlot[] = [];
    let skippedOverlaps = 0;

    for (let t = startMins; t + step <= endMins; t += step) {
      const start_time = toTimeString(t);
      const end_time = toTimeString(t + step);
      try {
        const row = await apiRequest<BackendSlot>('/slots', {
          method: 'POST',
          body: {
            service_id: payload.serviceId,
            slot_date: payload.date,
            start_time,
            end_time,
          },
        });
        created.push(mapSlot(row));
      } catch {
        skippedOverlaps += 1;
      }
    }

    return { created, skippedOverlaps };
  },

  async remove(slotId: string): Promise<void> {
    await apiRequest<void>(`/slots/${slotId}`, {
      method: 'DELETE',
    });
  },
};
