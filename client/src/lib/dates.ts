/** "YYYY-MM-DD" in the person's own time zone (what <input type="date"> uses). */
export function isoDate(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Limits for move-in / available-from dates: today up to a year ahead. */
export const dateLimits = () => {
  const today = new Date();
  const max = new Date();
  max.setFullYear(max.getFullYear() + 1);
  return { min: isoDate(today), max: isoDate(max) };
};

/** For zod: a YYYY-MM-DD string that isn't in the past or more than a year away. */
export function checkUpcoming(value: string): string | null {
  if (!value) return 'Pick a date';
  const { min, max } = dateLimits();
  if (value < min) return 'Pick today or a later date';
  if (value > max) return 'Pick a date within the next year';
  return null;
}

/** "Active today", "Active 3 days ago", "Active 2 weeks ago" */
export function activeLabel(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / (24 * 60 * 60 * 1000));
  if (days <= 0) return 'Active today';
  if (days === 1) return 'Active yesterday';
  if (days < 7) return `Active ${days} days ago`;
  const weeks = Math.floor(days / 7);
  return `Active ${weeks} week${weeks > 1 ? 's' : ''} ago`;
}
