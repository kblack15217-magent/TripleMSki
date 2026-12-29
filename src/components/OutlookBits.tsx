import Link from "next/link";
import { dayName, describeWeather, forecastConfidence, shortDate } from "@/lib/conditions";
import { FAR_AWAY, type ResortOutlook, type ScoredDay, type WeekOutlook } from "@/lib/outlook";

export const MEDALS = ["🥇", "🥈", "🥉"];

/** The biggest weather problem that day, to show why it's a worst day. */
function worstReason(day: ScoredDay): { icon: string; text: string } {
  // Factors come biggest first. Tiny effects, and being far away, aren't real reasons.
  const problem = day.factors.find((f) => f.points <= -2 && f.text !== FAR_AWAY);
  return problem ?? { icon: "😐", text: "Nothing special" };
}

/** One small day square in a mountain's tile. */
function DayTile({ day, icon, label, className }: { day: ScoredDay; icon: string; label: string; className: string }) {
  const w = describeWeather(day.weatherCode);
  const confidence = forecastConfidence(day.daysAhead);
  return (
    <li className={`flex flex-col rounded-2xl px-1 py-2 ring-2 ${className}`}>
      <p className="text-2xl" role="img" aria-label={label} title={label}>
        {icon}
      </p>
      <p className="font-black">{dayName(day.date)}</p>
      <p className="text-xs font-semibold text-slate-600">{shortDate(day.date)}</p>
      <p className="font-bold">
        <span role="img" aria-label={w.label}>
          {w.icon}
        </span>{" "}
        {day.highF}°
      </p>
      <p className={`mx-auto mt-auto rounded-full px-2 py-0.5 text-[11px] font-bold ${confidence.className}`}>
        {confidence.label}
      </p>
    </li>
  );
}

/** Short 2-week summary for a mountain's tile on the home page. */
export function OutlookBrief({ outlook, slug, name }: { outlook: ResortOutlook; slug: string; name: string }) {
  return (
    <section aria-label={`${name}: next 2 weeks`}>
      <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Next 2 weeks</p>
      <ul className="mt-1 space-y-1">
        {outlook.weeks.map((week, i) => (
          <li key={i} className="font-bold">
            {week.icon} {i === 0 ? "This week" : "Then maybe"}:{" "}
            <span className="font-semibold text-slate-700">{week.summary.toLowerCase()}</span>
          </li>
        ))}
      </ul>

      <p className="mb-2 mt-3 font-black">🏆 Best days to ski</p>
      <ol className="grid grid-cols-3 gap-2 text-center">
        {outlook.best.map((d, i) => (
          <DayTile key={d.date} day={d} icon={MEDALS[i]} label={`Number ${i + 1}`} className="bg-sky-50 ring-sky-200" />
        ))}
      </ol>

      <p className="mb-2 mt-3 font-black">👎 Worst days to ski</p>
      <ol className="grid grid-cols-3 gap-2 text-center">
        {outlook.worst.map((d) => {
          const reason = worstReason(d);
          return (
            <DayTile key={d.date} day={d} icon={reason.icon} label={reason.text} className="bg-rose-50 ring-rose-200" />
          );
        })}
      </ol>
      <Link
        href={`/resorts/${slug}/forecast`}
        className="mt-3 block rounded-2xl bg-sky-100 px-3 py-3 text-center font-bold text-sky-800 hover:bg-sky-200"
      >
        🔍 See why
      </Link>
    </section>
  );
}

/** The three best days in full, for the forecast page. */
export function BestDays({ best }: { best: ScoredDay[] }) {
  return (
    <section className="rounded-3xl bg-white p-5 shadow-md ring-1 ring-slate-200">
      <h2 className="mb-3 text-2xl font-black">🏆 Top 3 days to ski</h2>
      <ol className="grid gap-3 md:grid-cols-3">
        {best.map((d, i) => {
          const w = describeWeather(d.weatherCode);
          const confidence = forecastConfidence(d.daysAhead);
          return (
            <li key={d.date} className="rounded-2xl bg-sky-50 p-4 ring-2 ring-sky-200">
              <div className="flex items-center gap-3">
                <span className="text-4xl" role="img" aria-label={`Number ${i + 1}`}>
                  {MEDALS[i]}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xl font-black">{dayName(d.date, "long")}</p>
                  <p className="text-sm font-bold text-slate-600">{shortDate(d.date)}</p>
                </div>
                <div className="text-right">
                  <p className="text-3xl" role="img" aria-label={w.label}>
                    {w.icon}
                  </p>
                  <p className="font-bold">{d.highF}°</p>
                </div>
              </div>
              <p className="mt-2 text-lg font-black text-sky-800">
                {d.verdict === "Tough day" ? "Best of a tough bunch" : d.verdict}
              </p>
              <p className="text-sm font-bold text-slate-600">Ski score: {d.score} out of 100</p>
              <div className="mt-2">
                <Factors day={d} />
              </div>
              <span className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-bold ${confidence.className}`}>
                {confidence.label}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function WeekSummaries({ weeks }: { weeks: WeekOutlook[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {weeks.map((week, i) => (
        <div key={i} className="flex items-center gap-3 rounded-3xl bg-white p-5 shadow-md ring-1 ring-slate-200">
          <span className="text-4xl">{week.icon}</span>
          <div>
            <p className="text-sm font-bold text-slate-600">
              {i === 0 ? "Next 7 days" : "The week after (just a maybe)"}
            </p>
            <p className="text-lg font-black">{week.summary}</p>
            <p className="text-sm font-semibold text-slate-600">
              Highs near {week.highF}° · {week.snowIn >= 0.1 ? `about ${week.snowIn}″ of snow` : "no new snow"}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

/** What pushed a day's score up (green) or down (red). Tiny effects are left out. */
export function Factors({ day }: { day: ScoredDay }) {
  const shown = day.factors.filter((f) => Math.abs(f.points) >= 2);
  if (shown.length === 0) return <p className="text-xs font-semibold text-slate-600">🙂 Just a normal day</p>;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {shown.map((f) => (
        <li
          key={f.text}
          className={`rounded-full px-2 py-1 text-xs font-bold ${
            f.points > 0 ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
          }`}
        >
          {f.icon} {f.text} {f.points > 0 ? "+" : "−"}
          {Math.round(Math.abs(f.points))}
        </li>
      ))}
    </ul>
  );
}
