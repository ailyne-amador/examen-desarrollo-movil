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

export type EventWriteInput = {
  name: string;
  description: string | null;
  address: string;
  latitude: number;
  longitude: number;
  osmType: string;
  osmId: string;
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

export async function getEvent(id: string): Promise<EventDetails> {
  const { data } = await apiClient.get<EventDetails>(`/events/${id}`);
  return data;
}

export async function deleteEvent(id: string): Promise<void> {
  await apiClient.delete(`/events/${id}`);
}

export async function createEvent(input: EventWriteInput): Promise<EventDetails> {
  const { data } = await apiClient.post<EventDetails>('/events', input);
  return data;
}

export async function updateEvent(
  id: string,
  input: EventWriteInput,
): Promise<EventDetails> {
  const { data } = await apiClient.put<EventDetails>(`/events/${id}`, input);
  return data;
}
