import { z } from 'zod';

export const scoreSchema = z.object({
  score: z.number().int().min(1).max(45),
  played_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
});

export const signupSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  full_name: z.string().min(2, 'Name must be at least 2 characters'),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const charitySchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  description: z.string().optional(),
  short_description: z.string().max(200).optional(),
  website_url: z.string().url().optional().or(z.literal('')),
  is_featured: z.boolean().default(false),
  is_active: z.boolean().default(true),
});

export const drawConfigSchema = z.object({
  draw_month: z.string().regex(/^\d{4}-\d{2}-01$/, 'Must be first day of month'),
  draw_logic: z.enum(['random', 'algorithmic']),
});

export const charityPercentageSchema = z.object({
  charity_percentage: z.number().int().min(10).max(100),
});
