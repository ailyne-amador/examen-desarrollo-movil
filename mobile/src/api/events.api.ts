import { apiClient } from './client';

export type EventSummary = {
  id: string;
  name: string;
  address: string;
  eventDate: string;
};

export type EventDetails = EventSummary & {
  description: string | null;
  latitude: number;
  longitude: number;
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

export async function getEvent(id: string): Promise<EventDetails> {
  const { data } = await apiClient.get<EventDetails>(`/events/${id}`);
  return data;
}
