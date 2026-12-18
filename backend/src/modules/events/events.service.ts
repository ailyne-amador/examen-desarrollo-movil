import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/app-error";
import { mapEvent, type EventResponse } from "./events.mapper";
import type { EventInput, ListEventsQuery } from "./events.schemas";

export type EventsPage = {
  events: EventResponse[];
  page: number;
  limit: number;
  total: number;
};

function eventNotFound() {
  return new AppError(404, "NOT_FOUND", "Evento no encontrado");
}

export async function createEvent(
  userId: string,
  input: EventInput,
): Promise<EventResponse> {
  const event = await prisma.event.create({
    data: {
      userId,
      name: input.name,
      description: input.description ?? null,
      address: input.address,
      latitude: input.latitude,
      longitude: input.longitude,
      osmType: input.osmType ?? null,
      osmId: input.osmId ?? null,
      eventDate: new Date(input.eventDate),
    },
  });

  return mapEvent(event);
}

export async function listEvents(
  userId: string,
  query: ListEventsQuery,
): Promise<EventsPage> {
  const where = {
    userId,
    ...(query.from ? { eventDate: { gte: new Date(query.from) } } : {}),
  };
  const [events, total] = await Promise.all([
    prisma.event.findMany({
      where,
      orderBy: [{ eventDate: "asc" }, { id: "asc" }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.event.count({ where }),
  ]);

  return {
    events: events.map(mapEvent),
    page: query.page,
    limit: query.limit,
    total,
  };
}

export async function getEvent(
  userId: string,
  id: string,
): Promise<EventResponse> {
  const event = await prisma.event.findFirst({ where: { id, userId } });

  if (!event) throw eventNotFound();
  return mapEvent(event);
}

export async function updateEvent(
  userId: string,
  id: string,
  input: EventInput,
): Promise<EventResponse> {
  const [event] = await prisma.event.updateManyAndReturn({
    where: { id, userId },
    data: {
      name: input.name,
      description: input.description ?? null,
      address: input.address,
      latitude: input.latitude,
      longitude: input.longitude,
      osmType: input.osmType ?? null,
      osmId: input.osmId ?? null,
      eventDate: new Date(input.eventDate),
    },
  });

  if (!event) throw eventNotFound();
  return mapEvent(event);
}

export async function deleteEvent(userId: string, id: string): Promise<void> {
  const { count } = await prisma.event.deleteMany({ where: { id, userId } });

  if (!count) throw eventNotFound();
}
