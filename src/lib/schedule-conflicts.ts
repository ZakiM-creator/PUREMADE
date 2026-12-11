/** Weekly times are expressed in local wall time, without crossing midnight. */
export type WeeklyInterval = {
  day: number;
  start: string;
  end: string;
};

export function parseScheduleTime(value: string): number | null {
  const match = /^(\d{2})[.:](\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : null;
}

export function validWeeklyInterval(interval: WeeklyInterval): boolean {
  const start = parseScheduleTime(interval.start);
  const end = parseScheduleTime(interval.end);
  return Number.isInteger(interval.day) && interval.day >= 1 && interval.day <= 7 &&
    start !== null && end !== null && start < end;
}

/** Half-open intervals allow a duty to start exactly when class ends. */
export function schedulesOverlap(a: WeeklyInterval, b: WeeklyInterval): boolean {
  if (!validWeeklyInterval(a) || !validWeeklyInterval(b)) {
    throw new Error("Jadwal tidak valid.");
  }
  return a.day === b.day && parseScheduleTime(a.start)! < parseScheduleTime(b.end)! &&
    parseScheduleTime(b.start)! < parseScheduleTime(a.end)!;
}
