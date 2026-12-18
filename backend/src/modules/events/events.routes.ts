import { Router } from "express";
import { requireAuth } from "../../middlewares/require-auth";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../../middlewares/validate";
import {
  createEventController,
  deleteEventController,
  getEventController,
  listEventsController,
  updateEventController,
} from "./events.controller";
import {
  eventIdParamsSchema,
  eventSchema,
  listEventsQuerySchema,
} from "./events.schemas";

export const eventsRouter = Router();

eventsRouter.use("/events", requireAuth);
eventsRouter.get(
  "/events",
  validateQuery(listEventsQuerySchema),
  listEventsController,
);
eventsRouter.post("/events", validateBody(eventSchema), createEventController);
eventsRouter.get(
  "/events/:id",
  validateParams(eventIdParamsSchema),
  getEventController,
);
eventsRouter.put(
  "/events/:id",
  validateParams(eventIdParamsSchema),
  validateBody(eventSchema),
  updateEventController,
);
eventsRouter.delete(
  "/events/:id",
  validateParams(eventIdParamsSchema),
  deleteEventController,
);
