import { buildMockStream, groupByDay, MOCK_COUNTERS } from "./mock-stream";
import TimelineClient from "./TimelineClient";

export const dynamic = "force-dynamic";

export default function V2Home() {
  const now = new Date();
  const stream = buildMockStream(now);
  const groups = groupByDay(stream);

  // Robinhood-style: newest at the top, anchored to NOW, scroll down into
  // history. Split around "now", then order every slice newest-first.
  const desc = <T extends { at: string }>(rows: T[]) =>
    [...rows].sort((a, b) => b.at.localeCompare(a.at));

  // Up next — the forward strip pinned just under the Now anchor: upcoming
  // today first, then the next few days, soonest first.
  const upcomingGroups = groups
    .map((g) => ({ ...g, rows: g.rows.filter((r) => new Date(r.at) > now) }))
    .filter((g) => g.rows.length > 0);

  // History — below the strip, newest first: today (already happened), then
  // yesterday, then older days. Scroll DOWN moves into the past.
  const historyGroups = groups
    .map((g) => ({ ...g, rows: desc(g.rows.filter((r) => new Date(r.at) <= now)) }))
    .filter((g) => g.rows.length > 0)
    .reverse();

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
      historyGroups={historyGroups}
      upcomingGroups={upcomingGroups}
      counters={counters}
      nowISO={now.toISOString()}
      nowLabel={nowLabel}
      todayLabel={todayLabel}
      greeting={greeting}
      userName="Don"
    />
  );
}
