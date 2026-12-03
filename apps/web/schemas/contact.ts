import { z } from "zod";

/** Fields the visitor fills in. Shared by the form (client) and the API route (server). */
export const contactSchema = z.object({
  Name: z.string().trim().min(2, "Name is required").max(120, "Name is too long"),
  Company: z.string().trim().max(160, "Company name is too long").optional(),
  "E-mail": z.string().trim().email("Invalid email address").max(254, "Invalid email address"),
  Phone: z.string().trim().max(40, "Phone number is too long").optional(),
  Message: z.string().trim().min(5, "Message is too short").max(5000, "Message is too long"),
});

export type ContactForm = z.infer<typeof contactSchema>;

/** What the browser posts: the visitor's fields, the Turnstile token and the honeypot. */
export const contactRequestSchema = contactSchema.extend({
  turnstileToken: z.string().max(2048).optional(),
  /** Honeypot: hidden from people, so any value means a bot filled it in. */
  website: z.string().max(500).optional(),
});

export type ContactRequest = z.infer<typeof contactRequestSchema>;
