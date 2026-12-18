import { z } from 'zod';

const selectedAddressSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, 'Elige una dirección de los resultados')
    .max(500, 'La dirección no puede superar 500 caracteres'),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  osmType: z.string().min(1).max(20),
  osmId: z.string().min(1).max(20),
});

export const eventFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'El nombre del evento es obligatorio')
    .max(120, 'El nombre no puede superar 120 caracteres'),
  description: z.string().max(2000, 'La descripción no puede superar 2000 caracteres'),
  eventDate: z
    .date()
    .nullable()
    .refine((value) => value !== null, 'La fecha y hora son obligatorias'),
  location: selectedAddressSchema
    .nullable()
    .refine((value) => value !== null, 'Elige una dirección de los resultados'),
});

export type EventFormInput = z.input<typeof eventFormSchema>;
export type EventFormOutput = z.output<typeof eventFormSchema>;
