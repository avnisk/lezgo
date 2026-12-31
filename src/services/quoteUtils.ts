import type { QuoteTemplate } from '../types/tracker';

/**
 * Returns the 1-based day of the year (1..366) for a given Date.
 */
export function getDayOfYear(date: Date = new Date()): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff =
    date.getTime() -
    start.getTime() +
    (start.getTimezoneOffset() - date.getTimezoneOffset()) * 60 * 1000;
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

const FALLBACK_QUOTE: QuoteTemplate = {
  id: 'fallback',
  text: 'Small daily improvements over time lead to stunning results.',
  author: 'Robin Sharma',
  category: 'consistency',
  active: true,
};

/**
 * Deterministically picks one quote for the given date from active quotes
 * so all users see the same quote without a cron job.
 */
export function selectDailyQuote(
  quotes: QuoteTemplate[],
  date: Date = new Date()
): QuoteTemplate {
  const activeQuotes = quotes.filter((q) => q.active);
  if (activeQuotes.length === 0) {
    return FALLBACK_QUOTE;
  }
  const dayOfYear = getDayOfYear(date);
  return activeQuotes[dayOfYear % activeQuotes.length];
}

/**
 * Formats a Date as YYYY-MM-DD in local time.
 */
export function formatDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
