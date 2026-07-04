import { z } from 'zod';

const minuteOfDay = z.coerce.number().int().min(0).max(1439);

export const workPolicyQuerySchema = z.object({
  query: z.object({
    brandId: z.string().cuid().optional(),
  }),
});

export const updateWorkPolicySchema = z.object({
  query: z.object({
    brandId: z.string().cuid().optional(),
  }),
  body: z.object({
    workdayStartMin: minuteOfDay.optional(),
    lateAfterMin: minuteOfDay.optional(),
    workdayEndMin: minuteOfDay.optional(),
    standardMinutes: z.coerce.number().int().min(1).max(1440).optional(),
    workdays: z.array(z.number().int().min(0).max(6)).min(1).max(7).optional(),
    annualLeaveDays: z.coerce.number().int().min(0).max(365).optional(),
    sickDays: z.coerce.number().int().min(0).max(365).optional(),
  }).refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field is required',
  }),
});
