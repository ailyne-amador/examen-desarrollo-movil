import type { Event } from "../../generated/prisma/client";

export type EventResponse = {
  id: string;
  name: string;
  description: string | null;
  address: string;
  latitude: number;
  longitude: number;
  eventDate: Date;
  createdAt: Date;
  updatedAt: Date;
};

export function mapEvent(event: Event): EventResponse {
  return {
    id: event.id,
    name: event.name,
    description: event.description,
    address: event.address,
    latitude: event.latitude.toNumber(),
    longitude: event.longitude.toNumber(),
    eventDate: event.eventDate,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
}
