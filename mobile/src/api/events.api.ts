import { apiClient } from './client';

export type EventSummary = {
  id: string;
  name: string;
  address: string;
  eventDate: string;
};

export type EventsPage = {
  events: EventSummary[];
  page: number;
  limit: number;
  total: number;
};

export async function listEvents(page: number): Promise<EventsPage> {
  const { data } = await apiClient.get<EventsPage>('/events', { params: { page } });
  return data;
}
