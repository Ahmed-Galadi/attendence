import { z } from 'zod';

export const loginSchema = z.object({
  body: z.object({
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(8),
  }),
});

export const refreshSchema = z.object({
  body: z.object({}).optional(),
  // refresh token comes from HTTP-only cookie, not body
});

export const updateProfileSchema = z.object({
  body: z.object({
    firstName: z.string().trim().min(1).max(50).optional(),
    lastName: z.string().trim().min(1).max(50).optional(),
    jobTitle: z.string().trim().max(100).nullable().optional(),
  }).refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field is required',
  }),
});

export const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters').max(72),
  }),
});
