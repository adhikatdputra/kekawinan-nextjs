/**
 * Counts one use of `key` today and says whether it is still within `max`.
 * Stored per browser, so another device starts its own count.
 */
export function withinDailyLimit(key: string, max: number, today = new Date().toDateString()): boolean {
  try {
    const [day, count] = (localStorage.getItem(key) ?? "").split("|");
    const used = day === today ? Number(count) || 0 : 0;
    if (used >= max) return false;
    localStorage.setItem(key, `${today}|${used + 1}`);
    return true;
  } catch {
    // Without storage there is no way to keep to the limit
    return false;
  }
}
