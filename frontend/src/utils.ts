/**
 * Formats a date string (ISO 8601 format) to "MMM 'YY" format
 * Example: "2025-01-30" -> "Jan '25"
 * @param dateString - ISO 8601 date string (e.g., "2025-01-30")
 * @returns Formatted date string in "MMM 'YY" format
 */
export const formatDate = (dateString: string | null | undefined): string => {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString; // Return original if invalid date
  const month = date.toLocaleDateString('en-US', { month: 'short' });
  const year = date.getFullYear().toString().slice(-2);
  return `${month} '${year}`;
};

export const DEFAULT_MOBILE_PROJECT_BACKGROUND = '#FFFFFF';

export const getReadableTextColor = (hex: string): string => {
  const raw = hex.replace('#', '');
  const full =
    raw.length === 3
      ? raw
          .split('')
          .map((c) => c + c)
          .join('')
      : raw;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 140 ? '#000000' : '#FFFFFF';
};
