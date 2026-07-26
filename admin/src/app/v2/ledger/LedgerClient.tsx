"use client";

/* The ledger screen — the second worked example of the design kit.
   It shares the timeline's rail, tones, motion and rail-nav; only the row
   primitive and the hero differ. Copy this file as the starting point for any
   money-shaped screen (payouts, invoices, budget). */

import { useCallback, useRef, useState } from "react";
import { BookOpen, CircleCheck, Plus, User, Grip } from "lucide-react";
import {
  AnchorPill,
  Avatar,
  CollectaOrb,
  Fab,
  LedgerRow,
  MoneyHero,
  Rail,
  ScreenHeader,
  ScreenScroll,
  Screen,
  ScrollTail,
  Segmented,
  Sparkline,
  TopBar,
  type Tone,
} from "../kit";

export type LedgerEntry = {
  id: string;
  date: string;
  title: string;
  state?: string;
  tone: Tone;
  amount?: string;
  muted?: boolean;
};

const MODES = ["Past", "Today", "Future"] as const;
type Mode = (typeof MODES)[number];

const RAIL = [
  { label: "Ledger", icon: BookOpen, href: "/v2/ledger", active: true },
  { label: "Approvals", icon: CircleCheck, href: "/v2/ledger" },
  { label: "People", icon: User, href: "/v2/ledger" },
  { label: "More", icon: Grip, href: "/v2/ledger" },
];

export default function LedgerClient({
  account,
  initials,
  balance,
  balanceLabel,
  delta,
  trend,
  trendSplit,
  projection,
  todayLabel,
  entries,
}: {
  account: string;
  initials: string;
  balance: string;
  balanceLabel: string;
  delta: string;
  trend: number[];
  trendSplit: number;
  projection: string;
  todayLabel: string;
  entries: LedgerEntry[];
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>("Future");
  const [moving, setMoving] = useState(false);

  const restTimer = useRef<number | undefined>(undefined);
  const onScroll = useCallback(() => {
    setMoving(true);
    window.clearTimeout(restTimer.current);
    restTimer.current = window.setTimeout(() => setMoving(false), 300);
  }, []);

  return (
    <Screen className="v2-wide-time">
      <ScreenHeader>
        <TopBar title={account} right={<Avatar initials={initials} />} />
        <MoneyHero amount={balance} label={balanceLabel} delta={delta} />
        <Sparkline values={trend} splitIndex={trendSplit} endLabel={projection} />
      </ScreenHeader>

      <Segmented items={MODES} value={mode} onSelect={setMode} />

      <ScreenScroll ref={scrollRef} rail onScroll={onScroll}>
        <ul className="relative">
          <AnchorPill label={todayLabel} />
          {entries.map((e, i) => (
            <LedgerRow
              key={e.id}
              date={e.date}
              title={e.title}
              state={e.state}
              tone={e.tone}
              amount={e.amount}
              muted={e.muted}
              stagger={i}
              onEdit={e.muted ? undefined : () => {}}
            />
          ))}
        </ul>
        <ScrollTail />
      </ScreenScroll>

      <Fab icon={Plus} label="Add to future" side="right" />
      <CollectaOrb size={72} />
      <Rail items={RAIL} moving={moving} />
    </Screen>
  );
}
