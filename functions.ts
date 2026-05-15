import type types = require("./types");

export function timeToMinutes(time: string): number {
  const [hh, mm] = time.split(":").map(Number) as [number, number];
  return hh * 60 + mm;
}

export function minutesToTime(minutes: number): string {
    const hh = Math.floor(minutes / 60).toString().padStart(2, '0');
    const mm = (minutes % 60).toString().padStart(2, '0');
    return `${hh}:${mm}`;
}

export function parseTimeRange(range: string): types.Interval {
  const [start, end] = range.split("-") as [string, string];
  return { start: timeToMinutes(start), end: timeToMinutes(end) };
}