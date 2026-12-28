export const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] as const;
export const PROGRAMME_WEEKS = 12;

const DAY = 24 * 60 * 60 * 1000;

/** Today's date where the person is (the server's clock runs on UTC), and the Monday of that week. */
export function today(timeZone: string, now = new Date()) {
  const date = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const utc = new Date(`${date}T00:00:00Z`);
  const weekday = utc.getUTCDay() || 7; // 1 is Monday, 7 is Sunday
  const weekStart = new Date(utc.getTime() - (weekday - 1) * DAY).toISOString().slice(0, 10);
  return { date, weekday, weekStart };
}

/** Which week of the 12 this is, counting from the week they started. */
export function weekNumber(startWeek: string, thisWeek: string) {
  return Math.max(1, Math.round((Date.parse(thisWeek) - Date.parse(startWeek)) / (7 * DAY)) + 1);
}
