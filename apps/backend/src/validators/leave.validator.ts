import { z } from 'zod';
import { LeaveType, LeaveStatus } from '@prisma/client';

export const createLeaveSchema = z.object({
  body: z.object({
    type: z.nativeEnum(LeaveType),
    startDate: z.string().datetime(),
    endDate: z.string().datetime(),
    reason: z.string().min(10).max(1000),
  }),
});

export const reviewLeaveSchema = z.object({
  params: z.object({ id: z.string().cuid() }),
  body: z.object({
    status: z.enum([LeaveStatus.APPROVED, LeaveStatus.REJECTED]),
    reviewNote: z.string().max(500).optional(),
  }),
});

export const leaveQuerySchema = z.object({
  query: z.object({
    status: z.nativeEnum(LeaveStatus).optional(),
  }),
});
