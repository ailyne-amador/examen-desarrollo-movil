import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .min(1, "El correo es obligatorio")
  .max(255, "El correo no puede superar 255 caracteres")
  .email("Ingresa un correo válido")
  .transform((email) => email.toLowerCase());

const passwordSchema = z
  .string()
  .min(8, "La contraseña debe tener al menos 8 caracteres")
  .max(128, "La contraseña no puede superar 128 caracteres");

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "El nombre es obligatorio")
    .max(100, "El nombre no puede superar 100 caracteres"),
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, "El refresh token es obligatorio"),
});

export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
