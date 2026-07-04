import { z } from 'zod';

export const checkInSchema = z.object({
  body: z.object({
    note: z.string().max(500).optional(),
  }),
});

export const checkOutSchema = z.object({
  body: z.object({
    note: z.string().max(500).optional(),
  }),
});

export const attendanceQuerySchema = z.object({
  query: z.object({
    userId: z.string().cuid().optional(),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(30),
  }),
});

export const targetAttendanceSchema = z.object({
  params: z.object({
    userId: z.string().cuid(),
  }),
  body: z.object({
    note: z.string().max(500).optional(),
  }),
});
