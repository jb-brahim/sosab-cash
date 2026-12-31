import { z } from 'zod';

export const loginSchema = z.object({
  body: z.object({
    username: z.string().min(3, 'Username must be at least 3 characters').trim(),
    password: z.string().min(6, 'Password must be at least 6 characters'),
  }),
});

export const createUserSchema = z.object({
  body: z.object({
    fullName: z.string().min(2, 'Full name must be at least 2 characters').max(100),
    username: z.string().min(3, 'Username must be at least 3 characters').max(30).trim().toLowerCase(),
    email: z.string().email('Invalid email address').optional().or(z.literal('')),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    role: z.enum(['admin', 'viewer']).default('viewer'),
  }),
});

export const updateUserSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format'),
  }),
  body: z.object({
    fullName: z.string().min(2).max(100).optional(),
    email: z.string().email().optional().or(z.literal('')),
    password: z.string().min(8).optional(),
    role: z.enum(['admin', 'viewer']).optional(),
    isActive: z.boolean().optional(),
  }),
});
