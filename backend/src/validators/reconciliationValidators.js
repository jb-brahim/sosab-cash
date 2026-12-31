import { z } from 'zod';

export const checkReconciliationSchema = z.object({
  query: z.object({
    accountId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid bank account ID'),
    month: z.string().regex(/^(0?[1-9]|1[0-2])$/, 'Month must be between 1 and 12'),
    year: z.string().regex(/^\d{4}$/, 'Year must be 4 digits'),
    closingStatementBalance: z.string().regex(/^-?\d+$/, 'Closing statement balance must be integer millimes'),
    openingStatementBalance: z.string().regex(/^-?\d+$/).optional(),
  }),
});

export const createReconciliationSchema = z.object({
  body: z.object({
    accountId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid bank account ID'),
    month: z.number().int().min(1).max(12),
    year: z.number().int().min(2000),
    openingStatementBalance: z.number().int().optional().default(0),
    closingStatementBalance: z.number().int(),
    notes: z.string().optional(),
  }),
});

export const updateReconciliationSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid reconciliation ID'),
  }),
  body: z.object({
    openingStatementBalance: z.number().int().optional(),
    closingStatementBalance: z.number().int().optional(),
    notes: z.string().optional(),
  }),
});
