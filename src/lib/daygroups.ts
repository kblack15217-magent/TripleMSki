import { verticalFeet } from "@/data/resorts";

type Log = { day: string; runs: number; resort_slug: string };
export type DayGroup<T> = { day: string; runs: number; verticalFt: number; logs: T[] };

/** Groups logs that are already sorted by day, so each day shows once with everything skied that day. */
export function groupByDay<T extends Log>(logs: T[]): DayGroup<T>[] {
  const groups: DayGroup<T>[] = [];
  for (const log of logs) {
    let group = groups.at(-1);
    if (group?.day !== log.day) {
      group = { day: log.day, runs: 0, verticalFt: 0, logs: [] };
      groups.push(group);
    }
    group.logs.push(log);
    group.runs += log.runs;
    group.verticalFt += verticalFeet(log.resort_slug, log.runs);
  }
  return groups;
}
