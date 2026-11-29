/**
 * Same rules as server/src/utils/validation.ts, so people get instant feedback.
 * (The server checks again: the browser can always be bypassed.)
 */
const PHONE = /(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/;
const UPI = /[\w.-]{2,}@[a-z]{2,}(?![\w.])/i;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.]+/;

export function findContactInfo(text: string): 'phone' | 'upi' | 'email' | null {
  if (PHONE.test(text)) return 'phone';
  if (EMAIL.test(text)) return 'email';
  if (UPI.test(text)) return 'upi';
  return null;
}

export const CONTACT_INFO_MESSAGE =
  'Remove phone numbers, emails and UPI IDs. Share them in a chat once you match.';

/** Words that often show up in rental scams ("pay a token amount to block the room"). */
const MONEY_WORDS =
  /\b(advance|token|deposit|booking amount|pay(ment)?|upi|gpay|phonepe|paytm|transfer)\b/i;

/** True when a chat message deserves a "don't pay before visiting" reminder. */
export function needsPaymentWarning(text: string) {
  return MONEY_WORDS.test(text) || findContactInfo(text) === 'upi';
}
