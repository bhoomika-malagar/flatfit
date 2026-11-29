import { z } from 'zod';
import cities from '../data/indian-cities.json' with { type: 'json' };

/**
 * Shared validation rules used by several modules.
 */

const DAY = 24 * 60 * 60 * 1000;

/**
 * A date from today up to about a year ahead.
 * One day of slack, so someone in India picking "today" just after midnight isn't
 * rejected by a server running on UTC.
 */
export const upcomingDate = z.coerce
  .date()
  .refine((d) => d.getTime() >= Date.now() - DAY, 'Pick today or a later date')
  .refine((d) => d.getTime() <= Date.now() + 400 * DAY, 'Pick a date within the next year');

/** One of the 4,242 Indian cities, written exactly as in the list ("Mysuru, Karnataka"). */
const CITY_SET = new Set(cities as string[]);
export const indianCity = z
  .string()
  .trim()
  .refine((c) => CITY_SET.has(c), 'Pick a city from the list');

/**
 * Contact details in public text (bio, room description).
 * Scammers move people off the platform ("WhatsApp me", "pay ₹2,000 token to my UPI"),
 * and we promise nobody sees your number unless you choose to share it in a chat.
 */
const PHONE = /(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/;
const UPI = /[\w.-]{2,}@[a-z]{2,}(?![\w.])/i; // name@okaxis, 98765@ybl (an email has a dot after @)
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.]+/;

export function findContactInfo(text: string): 'phone' | 'upi' | 'email' | null {
  if (PHONE.test(text)) return 'phone';
  if (EMAIL.test(text)) return 'email';
  if (UPI.test(text)) return 'upi';
  return null;
}

export const noContactInfo = (s: z.ZodString) =>
  s.refine(
    (text) => !findContactInfo(text),
    'Remove phone numbers, emails and UPI IDs. Share them in a chat once you match.',
  );
