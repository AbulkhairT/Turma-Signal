export const STALE_AFTER_DAYS = 30;

export function formatDate(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function daysSince(iso: string, now: Date = new Date()): number {
  const then = Date.parse(`${iso}T00:00:00Z`);
  return Math.floor((now.getTime() - then) / 86_400_000);
}

export function hostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
