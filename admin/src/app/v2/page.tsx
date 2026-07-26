import { buildMockStream, groupByDay, MOCK_COUNTERS } from "./mock-stream";
import TimelineClient from "./TimelineClient";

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

  // Robinhood-style single feed flowing away from the present:
  //   1) near-future rows, soonest first (later today → tomorrow → beyond)
  //   2) today's already-happened rows, newest first
  //   3) yesterday, then older days, newest day first
  // Each day is split into its future part and its past part so today's past
  // rows land AFTER tomorrow's scheduled rows.
  type FeedGroup = { dayKey: string; label: string; rows: typeof stream };
  const futureGroups: FeedGroup[] = [];
  const pastGroups: FeedGroup[] = [];

  for (const g of groups) {
    const diff = dayDiff(g.dayKey);
    const future = g.rows.filter((r) => new Date(r.at) > now); // asc = soonest first
    const past = g.rows.filter((r) => new Date(r.at) <= now).reverse(); // desc = newest first
    if (future.length > 0) {
      const label =
        diff === 0 ? "Later today" : diff === 1 ? "Tomorrow" : dateLabel(new Date(g.dayKey));
      futureGroups.push({ dayKey: `${g.dayKey}-future`, label, rows: future });
    }
    if (past.length > 0) {
      const label =
        diff === 0 ? "Today" : diff === -1 ? "Yesterday" : dateLabel(new Date(g.dayKey));
      pastGroups.push({ dayKey: `${g.dayKey}-past`, label, rows: past });
    }
  }

  // groups arrive ascending — future soonest-day first (already correct),
  // past newest-day first (reverse).
  const feedGroups = [...futureGroups, ...pastGroups.reverse()];

  const counters = [
    {
      label: "applications",
      count: MOCK_COUNTERS.applicationsPending,
      display: String(MOCK_COUNTERS.applicationsPending),
      href: "/v2",
    },
    {
      label: "referrals",
      count: MOCK_COUNTERS.referralsOpen,
      display: String(MOCK_COUNTERS.referralsOpen),
      href: "/v2",
    },
    {
      label: "managed",
      count: Math.round(MOCK_COUNTERS.managedCents / 100_000),
      display: `€${Math.round(MOCK_COUNTERS.managedCents / 100_000)}k`,
      href: "/v2",
    },
  ];

  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const nowLabel = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const todayLabel = now.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <TimelineClient
      feedGroups={feedGroups}
      counters={counters}
      nowISO={now.toISOString()}
      nowLabel={nowLabel}
      todayLabel={todayLabel}
      greeting={greeting}
      userName="Don"
    />
  );
}
