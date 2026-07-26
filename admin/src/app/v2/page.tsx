import { buildMockStream, groupByDay, MOCK_COUNTERS } from "./mock-stream";
import TimelineClient, { type DayGroup } from "./TimelineClient";

export const dynamic = "force-dynamic";

export default function V2Home() {
  const now = new Date();
  const stream = buildMockStream(now);
  const groups = groupByDay(stream); // ascending by day, rows ascending within day

  const dateLabel = (d: Date) =>
    d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dayDiff = (dayKey: string) =>
    Math.round((startOfDay(new Date(dayKey)) - startOfDay(now)) / 86_400_000);

  // ONE chronological stream with the present in the middle of it:
  //   scroll up   -> settled work receding into history
  //   the marker  -> now
  //   scroll down -> scheduled work
  // Today's rows carry no day header — you are already in today; the NOW
  // marker is the divider. Other days get a header.
  const pastGroups: DayGroup[] = [];
  const futureGroups: DayGroup[] = [];

  for (const g of groups) {
    const diff = dayDiff(g.dayKey);
    const past = g.rows.filter((r) => new Date(r.at) <= now);
    const future = g.rows.filter((r) => new Date(r.at) > now);
    if (past.length > 0) {
      pastGroups.push({
        dayKey: `${g.dayKey}-past`,
        label: diff === 0 ? null : diff === -1 ? "Yesterday" : dateLabel(new Date(g.dayKey)),
        rows: past,
      });
    }
    if (future.length > 0) {
      futureGroups.push({
        dayKey: `${g.dayKey}-future`,
        label: diff === 0 ? null : diff === 1 ? "Tomorrow" : dateLabel(new Date(g.dayKey)),
        rows: future,
      });
    }
  }

  const counters = [
    { key: "applications", text: `${MOCK_COUNTERS.applicationsPending} applications`, href: "/v2" },
    { key: "referrals", text: `${MOCK_COUNTERS.referralsOpen} referrals`, href: "/v2" },
    { key: "managed", text: `€${Math.round(MOCK_COUNTERS.managedCents / 100_000)}k managed` },
  ];

  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <TimelineClient
      pastGroups={pastGroups}
      futureGroups={futureGroups}
      counters={counters}
      nowISO={now.toISOString()}
      nowLabel={now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
      todayLabel={`${now.toLocaleDateString("en-GB", { weekday: "long" })} · ${now.toLocaleDateString(
        "en-GB",
        { day: "numeric", month: "long" },
      )}`}
      greeting={greeting}
      userName="Don"
    />
  );
}
