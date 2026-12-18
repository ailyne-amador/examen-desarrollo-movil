import { z } from "zod";

export const eventSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "El nombre del evento es obligatorio")
    .max(120, "El nombre no puede superar 120 caracteres"),
  description: z
    .string()
    .max(2000, "La descripción no puede superar 2000 caracteres")
    .nullable()
    .optional(),
  address: z
    .string()
    .trim()
    .min(1, "La dirección es obligatoria")
    .max(500, "La dirección no puede superar 500 caracteres"),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  osmType: z.string().max(20).nullable().optional(),
  osmId: z.string().max(20).nullable().optional(),
  eventDate: z.string().datetime({ offset: true }),
});

export type EventInput = z.infer<typeof eventSchema>;

export const eventIdParamsSchema = z.object({
  id: z.string().uuid("El ID del evento no es válido"),
});

export type EventIdParams = z.infer<typeof eventIdParamsSchema>;

export const listEventsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  from: z.string().datetime({ offset: true }).optional(),
});

export type ListEventsQuery = z.infer<typeof listEventsQuerySchema>;
