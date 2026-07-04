import { z } from 'zod';

const roomId = z.string().trim().min(1).max(200);

export const chatMessagesSchema = z.object({
  params: z.object({ roomId }),
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  }),
});

export const sendMessageSchema = z.object({
  params: z.object({ roomId }),
  body: z.object({
    content: z.string().trim().min(1).max(2000),
  }),
});

export const createDirectMessageSchema = z.object({
  body: z.object({
    targetUserId: z.string().cuid(),
  }),
});
