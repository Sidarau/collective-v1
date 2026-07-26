import { buildMockStream, groupByDay } from "./mock-stream";
import TimelineClient from "./TimelineClient";

export const dynamic = "force-dynamic";

export default function V2Home() {
  const now = new Date();
  const stream = buildMockStream(now);
  const groups = groupByDay(stream);

  // Split around "now": history (past, rendered above, newest last so the
  // closest past sits nearest the anchor) and upcoming (rendered below).
  const pastGroups = groups
    .map((g) => ({ ...g, rows: g.rows.filter((r) => new Date(r.at) <= now) }))
    .filter((g) => g.rows.length > 0);
  const futureGroups = groups
    .map((g) => ({ ...g, rows: g.rows.filter((r) => new Date(r.at) > now) }))
    .filter((g) => g.rows.length > 0);

  const counters = [
    { label: "applications", count: 4, display: "4", href: "/v2" },
    { label: "referrals", count: 3, display: "3", href: "/v2" },
    { label: "managed", count: 128, display: "€128k", href: "/v2" },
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
      pastGroups={pastGroups}
      futureGroups={futureGroups}
      counters={counters}
      nowISO={now.toISOString()}
      nowLabel={nowLabel}
      todayLabel={todayLabel}
      greeting={greeting}
      userName="Don"
    />
  );
}
