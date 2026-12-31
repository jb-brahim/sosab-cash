import { z } from 'zod';

export const createAccountSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Account name must be at least 2 characters').trim(),
    bankName: z.string().optional(),
    accountNumber: z.string().optional(),
    currency: z.string().default('TND'),
    initialBalance: z.number().int('Initial balance must be integer millimes').default(0),
    initialBalanceDate: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).optional(),
  }),
});

export const updateAccountSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid account ID'),
  }),
  body: z.object({
    name: z.string().min(2).optional(),
    bankName: z.string().optional(),
    accountNumber: z.string().optional(),
    currency: z.string().optional(),
    initialBalance: z.number().int().optional(),
    initialBalanceDate: z.string().optional(),
    isActive: z.boolean().optional(),
  }),
});

export const createCategorySchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Category name must be at least 2 characters').trim(),
    type: z.enum(['income', 'expense'], { required_error: 'Type must be income or expense' }),
    description: z.string().optional(),
  }),
});

export const updateCategorySchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid category ID'),
  }),
  body: z.object({
    name: z.string().min(2).optional(),
    description: z.string().optional(),
    isActive: z.boolean().optional(),
  }),
});

export const createTransactionSchema = z.object({
  body: z.object({
    accountId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid bank account ID'),
    type: z.enum(['income', 'expense'], { required_error: 'Transaction type must be income or expense' }),
    amount: z.number().int('Amount must be integer millimes').positive('Amount must be strictly greater than 0'),
    date: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
    category: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid category ID'),
    description: z.string().min(2, 'Description must be at least 2 characters').trim(),
    reference: z.string().optional(),
    notes: z.string().optional(),
  }),
});

export const updateTransactionSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid transaction ID'),
  }),
  body: z.object({
    amount: z.number().int().positive().optional(),
    date: z.string().optional(),
    category: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid category ID').optional(),
    description: z.string().min(2).optional(),
    reference: z.string().optional(),
    notes: z.string().optional(),
  }),
});

export const voidTransactionSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid transaction ID'),
  }),
  body: z.object({
    voidReason: z.string().min(3, 'Void reason must be at least 3 characters').trim(),
  }),
});
