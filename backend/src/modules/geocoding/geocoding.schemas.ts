import { z } from "zod";

export const geocodingSearchQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .min(3, "La búsqueda debe tener al menos 3 caracteres")
    .max(200, "La búsqueda no puede superar 200 caracteres"),
});

export type GeocodingSearchQuery = z.infer<typeof geocodingSearchQuerySchema>;
