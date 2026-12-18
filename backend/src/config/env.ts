import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65_535),
  CORS_ORIGIN: z.string().url().default("http://localhost:8081"),
  DATABASE_URL: z.string().url(),
  TEST_DATABASE_URL: z.string().url().optional(),
  NOMINATIM_BASE_URL: z
    .string()
    .url()
    .refine((value) => {
      const url = new URL(value);
      return url.protocol === "https:" && !url.search && !url.hash;
    }, "Debe ser una URL HTTPS sin parámetros ni fragmento"),
  NOMINATIM_USER_AGENT: z.string().trim().min(1),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  const details = result.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
  throw new Error(`Variables de entorno inválidas: ${details}`);
}

export const env = result.data;
