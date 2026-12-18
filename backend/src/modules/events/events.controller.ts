import type { RequestHandler } from "express";
import type { EventResponse } from "./events.mapper";
import { type EventIdParams, type EventInput } from "./events.schemas";
import {
  createEvent,
  deleteEvent,
  getEvent,
  listEvents,
  updateEvent,
  type EventsPage,
} from "./events.service";

export const listEventsController: RequestHandler<
  Record<string, string>,
  EventsPage
> = async (_request, response) => {
  response
    .status(200)
    .json(
      await listEvents(response.locals.userId, response.locals.validatedQuery),
    );
};

export const createEventController: RequestHandler<
  Record<string, string>,
  EventResponse,
  EventInput
> = async (request, response) => {
  response
    .status(201)
    .json(await createEvent(response.locals.userId, request.body));
};

export const getEventController: RequestHandler<
  EventIdParams,
  EventResponse
> = async (request, response) => {
  response
    .status(200)
    .json(await getEvent(response.locals.userId, request.params.id));
};

export const updateEventController: RequestHandler<
  EventIdParams,
  EventResponse,
  EventInput
> = async (request, response) => {
  response
    .status(200)
    .json(
      await updateEvent(
        response.locals.userId,
        request.params.id,
        request.body,
      ),
    );
};

export const deleteEventController: RequestHandler<
  EventIdParams,
  void
> = async (request, response) => {
  await deleteEvent(response.locals.userId, request.params.id);
  response.status(204).end();
};
