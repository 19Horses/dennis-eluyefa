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

/** Fixed-duration vertical scroll so farther jumps move slightly faster. */
export const SCROLL_TO_TOP_MS = 420;

export type ScrollToTopHandle = {
  promise: Promise<void>;
  cancel: () => void;
};

export function animateScrollTo(
  element: HTMLElement,
  targetTop: number,
  durationMs = SCROLL_TO_TOP_MS
): ScrollToTopHandle {
  const max = Math.max(0, element.scrollHeight - element.clientHeight);
  const target = Math.min(Math.max(0, targetTop), max);
  const start = element.scrollTop;
  if (Math.abs(start - target) <= 1) {
    element.scrollTop = target;
    return { promise: Promise.resolve(), cancel: () => undefined };
  }

  let frame = 0;
  let cancelled = false;
  const previousBehavior = element.style.scrollBehavior;
  element.style.scrollBehavior = 'auto';
  const startTime = performance.now();
  const delta = target - start;

  const promise = new Promise<void>((resolve) => {
    const step = (now: number) => {
      if (cancelled) {
        resolve();
        return;
      }

      const t = Math.min(1, (now - startTime) / durationMs);
      // easeInOutCubic — same duration at any depth
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      element.scrollTop = start + delta * eased;

      if (t < 1) {
        frame = window.requestAnimationFrame(step);
        return;
      }

      element.scrollTop = target;
      element.style.scrollBehavior = previousBehavior;
      resolve();
    };

    frame = window.requestAnimationFrame(step);
  });

  return {
    promise,
    cancel: () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
      element.style.scrollBehavior = previousBehavior;
    },
  };
}

export function animateScrollToTop(
  element: HTMLElement,
  durationMs = SCROLL_TO_TOP_MS
): ScrollToTopHandle {
  return animateScrollTo(element, 0, durationMs);
}

/** Scroll offset that vertically centers `card` inside `scroller`. */
export function getScrollTopToCenterCard(
  card: HTMLElement,
  scroller: HTMLElement
): number {
  const scrollerRect = scroller.getBoundingClientRect();
  const cardRect = card.getBoundingClientRect();
  const cardCenter =
    cardRect.top - scrollerRect.top + scroller.scrollTop + cardRect.height / 2;
  return cardCenter - scroller.clientHeight / 2;
}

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
