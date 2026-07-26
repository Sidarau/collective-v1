"use client";

/* The operator's Today screen. Reference: docs/mobile-v2-design-kit.md.
   This file is deliberately thin — it arranges kit components and holds the
   scroll/anchor behaviour. All styling lives in v2.css, all primitives in
   kit.tsx. If you find yourself writing a class list here longer than a few
   layout utilities, the primitive is missing. */

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Building2,
  CalendarDays,
  Check,
  ClipboardList,
  Grip,
  KeyRound,
  Mail,
  NotebookPen,
  Sparkles,
  Truck,
  UserRound,
  UserRoundPlus,
  UsersRound,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import {
  statusLabel,
  type OperationEvent,
  type OperationEventType,
  type OperationStatus,
} from "./mock-stream";
import {
  CollectaOrb,
  CollectaPanel,
  CounterLine,
  DayHeader,
  EarlierCue,
  Greeting,
  NowMarker,
  Rail,
  ScreenHeader,
  ScreenScroll,
  Screen,
  ScrollTail,
  Segmented,
  StreamRow,
  TopBar,
  UserChip,
  temporalOpacity,
  type Tone,
} from "./kit";

export type DayGroup = { dayKey: string; label: string | null; rows: OperationEvent[] };

/** Status → the product's five-tone vocabulary. */
const STATUS_TONE: Record<OperationStatus, Tone> = {
  complete: "muted",
  ready: "ok",
  confirm: "block",
  prepare: "warn",
  review: "warn",
  blocked: "block",
};

/** One lucide glyph per stream row type, riding the rail in a gold ring. */
const TYPE_ICON: Record<OperationEventType, LucideIcon> = {
  application: ClipboardList,
  referral: UserRoundPlus,
  booking: KeyRound,
  payment: Wallet,
  event: Sparkles,
  rsvp: UsersRound,
  follow_up: Mail,
  upkeep: Wrench,
  vendor_work: Truck,
  communication: Mail,
  note: NotebookPen,
  screening: UserRound,
};

const MODES = ["History", "Today", "Planning"] as const;
type Mode = (typeof MODES)[number];

const RAIL = [
  { label: "Today", icon: CalendarDays, href: "/v2", active: true },
  { label: "People", icon: UsersRound, href: "/v2" },
  { label: "Spaces", icon: Building2, href: "/v2" },
  { label: "More", icon: Grip, href: "/v2" },
];

export default function TimelineClient({
  pastGroups,
  futureGroups,
  counters,
  nowISO,
  nowLabel,
  todayLabel,
  greeting,
  userName,
}: {
  /** Settled work, oldest first. */
  pastGroups: DayGroup[];
  /** Scheduled work, soonest first. */
  futureGroups: DayGroup[];
  counters: { key: string; text: string; href?: string }[];
  nowISO: string;
  nowLabel: string;
  todayLabel: string;
  greeting: string;
  userName: string;
}) {
  const nowMs = new Date(nowISO).getTime();
  const scrollRef = useRef<HTMLDivElement>(null);
  const nowRef = useRef<HTMLDivElement>(null);
  const planningRef = useRef<HTMLDivElement>(null);
  const [pulseKey, setPulseKey] = useState(0);
  const [mode, setMode] = useState<Mode>("Today");
  const [moving, setMoving] = useState(false);
  const [collectaOpen, setCollectaOpen] = useState(true);

  /** Put a stream position at ~38% of the viewport — high enough to read the
   *  present, low enough that history is still visible above it. */
  const scrollTo = useCallback((el: HTMLElement | null, smooth: boolean) => {
    const scroller = scrollRef.current;
    if (!scroller || !el) return;
    const target = el.offsetTop - scroller.clientHeight * 0.38;
    scroller.scrollTo({ top: Math.max(0, target), behavior: smooth ? "smooth" : "auto" });
  }, []);

  // Anchor Settle — the present is where the screen opens. Re-anchor after the
  // first paint and again once the display serif has loaded: both shift row
  // heights, and landing on yesterday because a font arrived late is the
  // single most disorienting thing this screen can do.
  useEffect(() => {
    const settle = () => scrollTo(nowRef.current, false);
    const raf = requestAnimationFrame(settle);
    document.fonts?.ready.then(settle).catch(() => {});
    return () => cancelAnimationFrame(raf);
  }, [scrollTo]);

  // Rail Materialize — the glass only works while the operator is moving.
  const restTimer = useRef<number | undefined>(undefined);
  const onScroll = useCallback(() => {
    setMoving(true);
    window.clearTimeout(restTimer.current);
    restTimer.current = window.setTimeout(() => setMoving(false), 300);
  }, []);
  useEffect(() => () => window.clearTimeout(restTimer.current), []);

  const jump = useCallback(
    (next: Mode) => {
      setMode(next);
      if (next === "History") scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      if (next === "Planning") scrollTo(planningRef.current, true);
      if (next === "Today") {
        scrollTo(nowRef.current, true);
        setPulseKey((k) => k + 1); // Return Pulse — only on an explicit return
      }
    },
    [scrollTo],
  );

  const returnToNow = useCallback(() => jump("Today"), [jump]);

  let stagger = 0;
  const nextStagger = () => Math.min(stagger++, 10);

  const renderGroup = (g: DayGroup) => (
    <ul key={g.dayKey} className="relative">
      {g.label && <DayHeader label={g.label} />}
      {g.rows.map((row) => {
        const ahead = new Date(row.at).getTime() > nowMs;
        return (
          <StreamRow
            key={row.id}
            time={new Date(row.at).toLocaleTimeString("en-GB", {
              hour: "2-digit",
              minute: "2-digit",
            })}
            ahead={ahead}
            icon={row.status === "complete" ? Check : TYPE_ICON[row.type]}
            title={row.subject}
            detail={row.detail}
            status={statusLabel(row.status)}
            tone={STATUS_TONE[row.status]}
            opacity={temporalOpacity(row.at, nowMs)}
            stagger={nextStagger()}
          />
        );
      })}
    </ul>
  );

  return (
    <Screen>
      <ScreenHeader>
        <TopBar
          title="COLLECTIVE"
          onMarkTap={returnToNow}
          right={<UserChip name={userName} />}
        />
        <Greeting greeting={greeting} name={userName} date={todayLabel} />
        <CounterLine items={counters} />
      </ScreenHeader>

      {/* Temporal jumps, not filters — the stream never re-renders, it scrolls. */}
      <Segmented items={MODES} value={mode} onSelect={jump} />

      <ScreenScroll ref={scrollRef} rail onScroll={onScroll}>
        <EarlierCue onClick={() => jump("History")} />

        {/* Settled work, oldest first — recedes upward into history. */}
        {pastGroups.map(renderGroup)}

        {/* The present. */}
        <div ref={nowRef}>
          <NowMarker label={nowLabel} pulseKey={pulseKey} />
        </div>

        {/* Scheduled work, soonest first. */}
        <div ref={planningRef}>{futureGroups.map(renderGroup)}</div>

        <ScrollTail />
      </ScreenScroll>

      {collectaOpen ? (
        <CollectaPanel
          meta="Today · Operator context"
          eyebrow="What needs attention?"
          answer={
            <>
              The 11:00 turnover is your only blocker.
            </>
          }
          body="Carmen’s team is ready. Confirm the linen delivery before 14:00."
          action="Open turnover"
          onClose={() => setCollectaOpen(false)}
        />
      ) : (
        <CollectaOrb onClick={() => setCollectaOpen(true)} />
      )}

      <Rail items={RAIL} moving={moving} />
    </Screen>
  );
}
