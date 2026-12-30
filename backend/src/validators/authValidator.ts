import { z } from "zod";

const passwordRule = z
  .string()
  .min(8, "password must be at least 8 characters long")
  .regex(/[A-Za-z]/, "password must contain at least one letter")
  .regex(/\d/, "password must contain at least one digit");

export const registerSchema = z.object({
  name: z.string().trim().min(3).max(30),
  email: z.string().trim().email().toLowerCase(),
  password: passwordRule,
});

export const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: passwordRule,
});

export const updateMeSchema = z
  .object({
    name: z.string().trim().min(3).max(30).optional(),
    email: z.string().trim().email().toLowerCase().optional(),
  })
  .refine((data) => data.name || data.email, {
    message: "At least one field (name or email) is required",
  });
