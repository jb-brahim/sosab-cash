import { z } from 'zod';

export const createTransferSchema = z.object({
  body: z
    .object({
      fromAccountId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid source bank account ID'),
      toAccountId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid destination bank account ID'),
      amount: z.number().int('Amount must be integer millimes').positive('Amount must be strictly greater than 0'),
      date: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
      description: z.string().min(2, 'Description must be at least 2 characters').trim(),
      reference: z.string().optional(),
    })
    .refine((data) => data.fromAccountId !== data.toAccountId, {
      message: 'Source and destination accounts must be different',
      path: ['toAccountId'],
    }),
});

export const updateTransferSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid transfer ID'),
  }),
  body: z.object({
    amount: z.number().int().positive().optional(),
    date: z.string().optional(),
    description: z.string().min(2).optional(),
    reference: z.string().optional(),
  }),
});

export const voidTransferSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid transfer ID'),
  }),
  body: z.object({
    voidReason: z.string().min(3, 'Void reason must be at least 3 characters').trim(),
  }),
});
