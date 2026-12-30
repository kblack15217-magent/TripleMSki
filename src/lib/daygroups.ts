/** Groups logs that are already sorted by day, so each day shows once with everything skied that day. */
export function groupByDay<T extends { day: string; runs: number }>(logs: T[]): { day: string; runs: number; logs: T[] }[] {
  const groups: { day: string; runs: number; logs: T[] }[] = [];
  for (const log of logs) {
    const last = groups.at(-1);
    if (last?.day === log.day) {
      last.logs.push(log);
      last.runs += log.runs;
    } else {
      groups.push({ day: log.day, runs: log.runs, logs: [log] });
    }
  }
  return groups;
}
