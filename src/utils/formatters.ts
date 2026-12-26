/**
 * Formats a numeric INR paid-up capital value using Indian digit grouping.
 * Returns a clean fallback when the value is null or non-finite.
 */
export function formatInrCapital(
  amount: number | null,
  rawFallback?: string | null,
): string {
  if (amount !== null && Number.isFinite(amount)) {
    return `₹${amount.toLocaleString('en-IN')}`;
  }
  if (rawFallback && rawFallback.trim().length > 0) {
    return rawFallback.trim();
  }
  return 'Not Available';
}

/**
 * Formats a validated ISO date (YYYY-MM-DD) for readable display,
 * falling back to the preserved raw string or "Not Available".
 */
export function formatIncorporationDate(
  isoDate: string | null,
  rawFallback?: string | null,
): string {
  if (isoDate) {
    const [year, month, day] = isoDate.split('-').map(Number);
    if (year && month && day) {
      const date = new Date(Date.UTC(year, month - 1, day));
      return new Intl.DateTimeFormat('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(date);
    }
    return isoDate;
  }
  if (rawFallback && rawFallback.trim().length > 0) {
    return rawFallback.trim();
  }
  return 'Not Available';
}
