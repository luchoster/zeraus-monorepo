import "server-only";
import { createClient, type SanityClient } from "next-sanity";
import { sanityConfig } from "@zeraus/sanity-config";

/**
 * Server-only write client for contact form submissions. Uses SANITY_API_WRITE_TOKEN
 * and never falls back to a public or test token.
 */
export function getWriteClient(): SanityClient | null {
  const token = process.env.SANITY_API_WRITE_TOKEN?.trim();
  if (!token) return null;
  return createClient({
    projectId: sanityConfig.projectId,
    dataset: sanityConfig.dataset,
    apiVersion: sanityConfig.apiVersion,
    token,
    useCdn: false,
  });
}

/** The Leads / contactForm shape used by the current site and the Studio dashboard. */
export type ContactFormData = {
  name: string;
  email: string;
  message: string;
  company?: string;
  phone?: string;
};

export async function saveContactSubmission(data: ContactFormData) {
  const client = getWriteClient();
  if (!client) {
    throw new Error("SANITY_API_WRITE_TOKEN is not set");
  }
  const contactFormData: ContactFormData = {
    name: data.name,
    email: data.email,
    message: data.message,
  };
  if (data.company) contactFormData.company = data.company;
  if (data.phone) contactFormData.phone = data.phone;
  return client.create({
    _type: "contactForm",
    contactFormData,
  });
}
