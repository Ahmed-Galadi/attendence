import { z } from 'zod';
import { Role } from '@prisma/client';

export const createUserSchema = z.object({
  body: z.object({
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(8).max(72),
    firstName: z.string().trim().min(1).max(50),
    lastName: z.string().trim().min(1).max(50),
    role: z.nativeEnum(Role).default(Role.TIER3_EMPLOYEE),
    jobTitle: z.string().trim().max(100).optional(),
    brandId: z.string().cuid().optional(),
  }),
});

export const updateUserSchema = z.object({
  params: z.object({ id: z.string().cuid() }),
  body: z.object({
    firstName: z.string().trim().min(1).max(50).optional(),
    lastName: z.string().trim().min(1).max(50).optional(),
    jobTitle: z.string().trim().max(100).nullable().optional(),
    brandId: z.string().cuid().nullable().optional(),
    role: z.nativeEnum(Role).optional(),
    isActive: z.boolean().optional(),
  }).refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field is required',
  }),
});

export const userProfileSchema = z.object({
  params: z.object({ id: z.string().cuid() }),
  query: z.object({
    days: z.coerce.number().int().min(1).max(90).default(30),
  }),
});

export const transferUserSchema = z.object({
  params: z.object({ id: z.string().cuid() }),
  body: z.object({ targetBrandId: z.string().cuid() }),
});
