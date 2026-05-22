import { z } from "zod";

export const registerSchema = z.object({
  fullName: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(100),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(100),
});

export const campaignSchema = z.object({
  name: z.string().min(2).max(120),
  brand: z.string().max(120).optional().nullable(),
  objective: z.string().max(500).optional().nullable(),
  budgetMin: z.number().nonnegative().optional().nullable(),
  budgetMax: z.number().nonnegative().optional().nullable(),
  location: z.string().max(120).optional().nullable(),
});

export const creatorSearchSchema = z.object({
  q: z.string().min(1).max(200),
});