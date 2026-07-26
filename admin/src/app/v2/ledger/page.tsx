import LedgerClient, { type LedgerEntry } from "./LedgerClient";

export const dynamic = "force-dynamic";

/* Mock only — swap for the real ledger query when the data layer lands.
   The screen takes formatted strings, never cents, so the money format lives
   here in one place. */
const entries: LedgerEntry[] = [
  {
    id: "e1",
    date: "28 Jul",
    title: "Foundation grant",
    state: "Expected",
    tone: "ok",
    amount: "+€8,500",
  },
  {
    id: "e2",
    date: "30 Jul",
    title: "Civic Tech Summit",
    state: "Approval",
    tone: "block",
    amount: "−€4,800",
  },
  {
    id: "e3",
    date: "2 Aug",
    title: "Community town hall",
    state: "18:00 · Scheduled",
    tone: "ok",
  },
  { id: "e4", date: "5 Aug", title: "Publish July update", tone: "muted", muted: true },
];

export default function V2Ledger() {
  const now = new Date();
  return (
    <LedgerClient
      account="Open Source Collective Europe"
      initials="AS"
      balance="€128,420"
      balanceLabel="Available"
      delta="+€5,640 this month"
      trend={[104, 106, 105, 112, 118, 116, 121, 124, 123, 127, 128]}
      trendSplit={9}
      projection="€136,920 · 28 Jul"
      todayLabel={`Today · ${now.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`}
      entries={entries}
    />
  );
}
