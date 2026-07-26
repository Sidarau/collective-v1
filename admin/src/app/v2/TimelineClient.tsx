"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronRight,
  ClipboardList,
  Home,
  KeyRound,
  Mail,
  MoreHorizontal,
  NotebookPen,
  Plus,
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
  typeLabel,
  type OperationEvent,
  type OperationEventType,
  type OperationStatus,
} from "./mock-stream";

type DayGroup = { dayKey: string; label: string; rows: OperationEvent[] };

type Mode = "history" | "now" | "planning";

const STATUS_TONE: Record<OperationStatus, string> = {
  complete: "text-v2-ink-faint",
  ready: "text-v2-status",
  confirm: "text-v2-warn",
  prepare: "text-v2-warn",
  review: "text-v2-warn",
  blocked: "text-v2-block",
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

/** Temporal Fade: history rows recede with age; future rows stay bright. */
function temporalOpacity(atISO: string, nowMs: number): number {
  const ageDays = (nowMs - new Date(atISO).getTime()) / 86_400_000;
  if (ageDays <= 0) return 1;
  return Math.max(0.45, 1 - ageDays * 0.09);
}

function TimeRow({ row, nowMs, stagger }: { row: OperationEvent; nowMs: number; stagger: number }) {
  const time = new Date(row.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const opacity = temporalOpacity(row.at, nowMs);
  const Icon = row.status === "complete" ? Check : TYPE_ICON[row.type];
  const money =
    row.amountCents != null
      ? `${row.amountCents < 0 ? "−" : ""}€${Math.abs(row.amountCents / 100).toLocaleString("en-GB")}`
      : null;
  return (
    <li
      className="v2-row v2-row-in group relative flex items-start gap-3 rounded-xl py-3 pr-2 pl-0"
      style={{ opacity, ["--stagger" as string]: stagger }}
    >
      {/* time — mono, tabular, fixed width so the rail column aligns */}
      <span className="v2-mono w-10 shrink-0 pt-2 text-right text-[12px] leading-4 text-v2-ink-faint">
        {time}
      </span>
      {/* node — circular icon-in-ring on the gold rail */}
      <span className="v2-node relative z-10 mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full">
        <Icon className="h-3.5 w-3.5 text-v2-now" strokeWidth={1.75} />
      </span>
      <div className="min-w-0 flex-1 border-b border-v2-line/60 pb-3">
        <div className="flex items-baseline gap-2">
          <span className="truncate text-[15px] leading-5 font-medium text-v2-ink">
            {row.subject}
          </span>
          <span className="shrink-0 text-[10.5px] leading-4 font-semibold tracking-[0.1em] text-v2-ink-faint uppercase">
            {typeLabel(row.type)}
          </span>
        </div>
        <p className="mt-0.5 truncate text-[12.5px] leading-4 text-v2-ink-dim">
          {row.detail}
          {money && <span className="v2-mono text-v2-ink"> · {money}</span>}
        </p>
        <div className="mt-1.5 flex items-center justify-between">
          <span className={`text-[11px] font-semibold ${STATUS_TONE[row.status]}`}>
            {statusLabel(row.status)}
          </span>
          <button
            type="button"
            className="v2-row-action flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-v2-ink-dim"
          >
            {row.action}
            <ChevronRight className="h-3 w-3 text-v2-ink-faint" strokeWidth={2} />
          </button>
        </div>
      </div>
    </li>
  );
}

function DayHeader({ label, display }: { label: string; display?: boolean }) {
  return (
    <li className="flex items-center gap-3 pt-6 pr-2 pb-1 pl-[60px] first:pt-1">
      <span
        className={
          display
            ? "v2-display text-[22px] leading-[28px] text-v2-ink"
            : "text-[10.5px] font-semibold tracking-[0.14em] text-v2-ink-faint uppercase"
        }
      >
        {label}
      </span>
      <span className="h-px flex-1 bg-v2-line/70" />
    </li>
  );
}

/** Keyhole glyph — the Collective mark (prototype stand-in). */
function KeyholeMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <circle cx="12" cy="9" r="4.5" fill="currentColor" />
      <path d="M10.6 11.8 L8.8 19 h6.4 l-1.8-7.2 z" fill="currentColor" />
    </svg>
  );
}

export default function TimelineClient({
  historyGroups,
  upcomingGroups,
  counters,
  nowISO,
  nowLabel,
  todayLabel,
  greeting,
  userName,
}: {
  historyGroups: DayGroup[];
  upcomingGroups: DayGroup[];
  counters: { label: string; count: number; display: string; href: string }[];
  nowISO: string;
  nowLabel: string;
  todayLabel: string;
  greeting: string;
  userName: string;
}) {
  const nowMs = new Date(nowISO).getTime();
  const scrollRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const historyTopRef = useRef<HTMLDivElement>(null);
  const planningRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>("now");
  const [pulseKey, setPulseKey] = useState(0);

  // Robinhood-style: NOW is the top anchor. The page opens with the Now pill
  // at (or near) the top of the stream — scrolling DOWN moves into the past.
  const anchorNowTop = useCallback((smooth: boolean) => {
    const scroller = scrollRef.current;
    const anchor = anchorRef.current;
    if (!scroller || !anchor) return;
    const target = Math.max(0, anchor.offsetTop - 8);
    scroller.scrollTo({ top: target, behavior: smooth ? "smooth" : "auto" });
  }, []);

  useEffect(() => {
    anchorNowTop(false);
  }, [anchorNowTop]);

  const jump = useCallback(
    (m: Mode) => {
      setMode(m);
      const scroller = scrollRef.current;
      if (!scroller) return;
      if (m === "now") {
        anchorNowTop(true);
        setPulseKey((k) => k + 1); // Return Pulse
      } else if (m === "history") {
        const el = historyTopRef.current;
        if (el) scroller.scrollTo({ top: Math.max(0, el.offsetTop - 12), behavior: "smooth" });
      } else {
        const el = planningRef.current;
        if (el) scroller.scrollTo({ top: Math.max(0, el.offsetTop - 8), behavior: "smooth" });
      }
    },
    [anchorNowTop],
  );

  let stagger = 0;
  const nextStagger = () => Math.min(stagger++, 10);

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      {/* Header — keyhole mark + wordmark, avatar chip, serif greeting, queue line */}
      <header className="shrink-0 px-4 pt-[max(env(safe-area-inset-top),14px)] pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyholeMark className="h-4 w-4 text-v2-now" />
            <span className="text-[11px] font-semibold tracking-[0.32em] text-v2-ink uppercase">
              Collective
            </span>
          </div>
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-v2-now/40 bg-v2-raised text-[11px] font-semibold tracking-[0.04em] text-v2-now">
            {userName.slice(0, 2).toUpperCase()}
          </span>
        </div>

        <h1 className="v2-display mt-4 text-[36px] leading-[40px] text-v2-ink">
          {greeting}, <span className="italic">{userName}.</span>
        </h1>
        <p className="v2-display mt-1 text-[15px] leading-5 text-v2-ink-dim">{todayLabel}</p>

        {/* Queue line — underlined gold links separated by gold dots */}
        <p className="mt-2 flex flex-wrap items-baseline gap-x-2 text-[13px] leading-5">
          {counters.map((c, i) => (
            <span key={c.label} className="flex items-baseline gap-2">
              {i > 0 && <span className="text-v2-now/70">·</span>}
              <a href={c.href} className="v2-gold-link">
                {c.display} {c.label}
              </a>
            </span>
          ))}
        </p>

        {/* Mode jumps — spaced caps, active underlined in gold (no pill box) */}
        <div className="mt-4 flex items-baseline gap-6">
          {(
            [
              ["history", "History"],
              ["now", "Today"],
              ["planning", "Planning"],
            ] as [Mode, string][]
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => jump(m)}
              className={`pb-0.5 text-[11px] font-semibold tracking-[0.22em] uppercase transition-colors ${
                mode === m
                  ? "v2-gold-link"
                  : "text-v2-ink-faint decoration-transparent underline-offset-4 hover:text-v2-ink-dim"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {/* The stream — scrolls; the fine gold rail runs down the left margin. */}
      <div ref={scrollRef} className="relative flex-1 overflow-y-auto overscroll-contain">
        <div className="v2-rail-line pointer-events-none absolute top-0 bottom-0 left-[68px]" />

        {/* ---- The Now anchor — top of the stream, the present moment ---- */}
        <div ref={anchorRef} className="relative pt-1 pb-4">
          <div className="v2-anchor-settle relative flex items-center">
            <span className="absolute left-[68px] z-10 flex -translate-x-1/2 items-center justify-center">
              {pulseKey > 0 && (
                <span
                  key={pulseKey}
                  className="v2-return-pulse absolute h-8 w-8 rounded-full border"
                />
              )}
              <span className="v2-now-pill flex items-baseline gap-1.5 rounded-full px-3.5 py-1.5">
                <span className="text-[10px] font-bold tracking-[0.22em] text-v2-now uppercase">
                  Now
                </span>
                <span className="text-v2-now/60">·</span>
                <span className="v2-mono text-[12px] font-medium text-v2-now">{nowLabel}</span>
              </span>
            </span>
            <span className="ml-[104px] h-px flex-1 bg-gradient-to-r from-v2-now/40 to-transparent" />
          </div>
        </div>

        {/* Up next — compact forward strip pinned just under Now, soonest first */}
        {upcomingGroups.length > 0 && (
          <div ref={planningRef} className="relative">
            <DayHeader label="Up next" />
            {upcomingGroups.map((g) => (
              <ul key={g.dayKey} className="relative">
                {g.rows.map((row) => (
                  <TimeRow key={row.id} row={row} nowMs={nowMs} stagger={nextStagger()} />
                ))}
              </ul>
            ))}
          </div>
        )}

        {/* History — below the strip, newest first; scroll DOWN into the past.
            Temporal Fade recedes older rows. */}
        <div ref={historyTopRef} className="h-2" />
        {historyGroups.map((g) => (
          <ul key={g.dayKey} className="relative">
            <DayHeader label={g.label} />
            {g.rows.map((row) => (
              <TimeRow key={row.id} row={row} nowMs={nowMs} stagger={nextStagger()} />
            ))}
          </ul>
        ))}

        {/* bottom spacer so the last rows clear the rail + portrait + FAB */}
        <div className="h-48" />
      </div>

      {/* Collecta — keyhole medallion in a gold ring, floating above the rail */}
      <div className="fixed right-4 bottom-[calc(env(safe-area-inset-bottom)+88px)] z-20 flex flex-col items-center gap-1.5">
        <button
          type="button"
          aria-label="Collecta (coming soon)"
          className="v2-portrait relative flex h-14 w-14 items-center justify-center rounded-full"
        >
          <KeyholeMark className="h-6 w-6 text-v2-now" />
          <span className="absolute top-0.5 right-0.5 h-2 w-2 rounded-full bg-v2-status shadow-[0_0_8px_rgba(143,203,155,0.8)]" />
        </button>
        <span className="text-[10px] font-semibold tracking-[0.14em] text-v2-ink-dim uppercase">
          Collecta
        </span>
        <span className="v2-mono text-[9.5px] text-v2-ink-faint">⌘K</span>
      </div>

      {/* Optional FAB — satin gold, adds to the future */}
      <button
        type="button"
        aria-label="Add to future"
        className="v2-fab fixed bottom-[calc(env(safe-area-inset-bottom)+150px)] left-4 z-20 flex h-11 w-11 items-center justify-center rounded-full"
      >
        <Plus className="h-5 w-5" strokeWidth={2.25} />
      </button>

      {/* The Rail — dark-glass bottom navigation, lucide icons, gold active */}
      <nav className="v2-glass fixed inset-x-3 bottom-[max(env(safe-area-inset-bottom),10px)] z-10 flex items-stretch rounded-2xl">
        {(
          [
            ["Today", Home, true],
            ["People", UsersRound, false],
            ["Spaces", CalendarDays, false],
            ["More", MoreHorizontal, false],
          ] as [string, LucideIcon, boolean][]
        ).map(([label, Icon, active]) => (
          <a
            key={label}
            href="/v2"
            className={`flex flex-1 flex-col items-center gap-1 py-2.5 ${
              active ? "text-v2-now" : "text-v2-ink-faint"
            }`}
          >
            <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2 : 1.75} />
            <span className="text-[9.5px] font-semibold tracking-[0.14em] uppercase">{label}</span>
          </a>
        ))}
      </nav>
    </div>
  );
}
