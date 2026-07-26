"use client";

/* ============================================================================
   Mobile V2 — DESIGN KIT (components)
   ============================================================================
   The companion to v2.css. Screens import from here and pass data; they do not
   style. See docs/mobile-v2-design-kit.md for the cookbook.

   Rule of thumb while building a screen:
     - reaching for a hex value, a shadow, or a blur  -> add a class to v2.css
     - reaching for a layout you've written twice     -> add a component here
     - reaching for anything else                     -> you're fine

   Every component here is presentational. No data fetching, no business logic,
   no formatting of money or dates — screens do that and pass strings in, so
   the same primitive serves the operator timeline and the ledger unchanged.
   ========================================================================= */

import {
  forwardRef,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from "react";
import { ArrowUp, ChevronDown, ChevronRight, Mic, X, type LucideIcon } from "lucide-react";

/* ── Tone ─────────────────────────────────────────────────────────────────
   One vocabulary for status colour across every screen. `block` is reserved
   for true blockers — a healthy screen contains none. */
export type Tone = "ok" | "warn" | "block" | "muted" | "gold";

const TONE_TEXT: Record<Tone, string> = {
  ok: "v2-tone-ok",
  warn: "v2-tone-warn",
  block: "v2-tone-block",
  muted: "v2-faint",
  gold: "v2-gold",
};

const TONE_DOT: Record<Tone, string> = {
  ok: "v2-fill-status",
  warn: "v2-fill-warn",
  block: "v2-fill-block",
  muted: "v2-dot-muted",
  gold: "v2-fill-now",
};

/** Temporal Fade — completed work recedes with age. Never blur, just opacity. */
export function temporalOpacity(atISO: string, nowMs: number): number {
  const ageDays = (nowMs - new Date(atISO).getTime()) / 86_400_000;
  if (ageDays <= 0) return 1;
  return Math.max(0.45, 1 - ageDays * 0.09);
}

/* ── Marks ───────────────────────────────────────────────────────────────── */

/** The Collective keyhole. Same glyph as the temporal anchor: where you are in
 *  the product is where you are in time. */
export function KeyholeMark({
  className,
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden>
      <circle cx="12" cy="9" r="4.5" fill="currentColor" />
      <path d="M10.6 11.8 L8.8 19 h6.4 l-1.8-7.2 z" fill="currentColor" />
    </svg>
  );
}

/* ── Shell ───────────────────────────────────────────────────────────────── */

/** Full-height screen shell. Always the outermost element of a /v2 page.
 *  `className` exists for geometry modifiers only (e.g. "v2-wide-time") —
 *  not for styling. */
export function Screen({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`flex h-dvh flex-col overflow-hidden ${className}`}>{children}</div>;
}

/** Fixed header block — never scrolls. Carries the safe-area inset. */
export function ScreenHeader({ children }: { children: ReactNode }) {
  return (
    <header className="shrink-0 px-[var(--v2-gutter)] pt-[max(env(safe-area-inset-top),14px)] pb-2">
      {children}
    </header>
  );
}

/** The scrolling stream. `rail` draws the gold hairline down the left margin. */
export const ScreenScroll = forwardRef(function ScreenScroll(
  {
    children,
    rail = false,
    onScroll,
  }: { children: ReactNode; rail?: boolean; onScroll?: () => void },
  ref: Ref<HTMLDivElement>,
) {
  // The rail sits OUTSIDE the scroller: it is the fixed backdrop of the stream,
  // not a line drawn on the content. Absolutely positioning it inside an
  // overflow container would size it to one viewport and scroll it away.
  return (
    <div className="relative min-h-0 flex-1">
      {rail && <div className="v2-rail-line" />}
      <div
        ref={ref}
        onScroll={onScroll}
        className="absolute inset-0 overflow-y-auto overscroll-contain"
      >
        {children}
      </div>
    </div>
  );
});

/** Clears the last rows past the rail, orb and FAB. Every stream ends with one. */
export function ScrollTail() {
  return <div className="h-52" />;
}

/* ── Header pieces ───────────────────────────────────────────────────────── */

export function TopBar({
  title,
  onMarkTap,
  right,
}: {
  /** Letterspaced wordmark ("COLLECTIVE") or a plain account name. */
  title: string;
  /** Tapping the mark returns to Now — wire it on any timeline screen. */
  onMarkTap?: () => void;
  right?: ReactNode;
}) {
  const wordmark = title === title.toUpperCase();
  return (
    <div className="flex items-center justify-between gap-3">
      <button
        type="button"
        onClick={onMarkTap}
        aria-label="Back to now"
        className="flex min-w-0 items-center gap-2.5"
      >
        <KeyholeMark className="h-[18px] w-[18px] shrink-0 v2-gold" />
        <span
          className={
            wordmark
              ? "v2-wordmark truncate v2-ink"
              : "truncate text-[15px] font-medium v2-ink"
          }
        >
          {title}
        </span>
      </button>
      {right}
    </div>
  );
}

/** Name chip with a disclosure chevron — the operator identity switcher. */
export function UserChip({ name, onClick }: { name: string; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="v2-chip flex shrink-0 items-center gap-1.5 rounded-full py-1.5 pr-2.5 pl-3.5"
    >
      <span className="text-[12px] font-semibold tracking-[0.1em] uppercase">{name}</span>
      <ChevronDown className="h-3.5 w-3.5 v2-dim" strokeWidth={2} />
    </button>
  );
}

/** Initials avatar — the account-level identity. */
export function Avatar({ initials }: { initials: string }) {
  return (
    <span className="v2-avatar flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11.5px] font-semibold tracking-[0.04em]">
      {initials.slice(0, 2).toUpperCase()}
    </span>
  );
}

/** The editorial greeting. The one place the serif runs at full size. */
export function Greeting({
  greeting,
  name,
  date,
}: {
  greeting: string;
  name: string;
  date: string;
}) {
  return (
    <>
      <h1 className="v2-display v2-title mt-4 v2-ink">
        {greeting}, {name}.
      </h1>
      <p className="v2-display mt-1.5 text-[17px] leading-6 v2-dim">{date}</p>
    </>
  );
}

/** Queue counters — pending work shown in the temporal context that handles it.
 *  Items without an href render as plain metadata (the €128k figure). */
export function CounterLine({
  items,
}: {
  items: { key: string; text: string; href?: string }[];
}) {
  return (
    <p className="mt-3 flex flex-wrap items-baseline gap-x-2.5 text-[13.5px] leading-6">
      {items.map((c, i) => (
        <span key={c.key} className="flex items-baseline gap-2.5">
          {i > 0 && <span className="v2-gold opacity-60">•</span>}
          {c.href ? (
            <a href={c.href} className="v2-gold-link">
              {c.text}
            </a>
          ) : (
            <span className="v2-dim">{c.text}</span>
          )}
        </span>
      ))}
    </p>
  );
}

/* ── Hero (ledger screens) ───────────────────────────────────────────────── */

/** The numeric hero — a balance set as an editorial statement, not a stat tile. */
export function MoneyHero({
  amount,
  label,
  delta,
  deltaTone = "ok",
}: {
  amount: string;
  label: string;
  delta?: string;
  deltaTone?: Tone;
}) {
  return (
    <div className="pt-6">
      <div className="v2-display v2-hero v2-ink">{amount}</div>
      <div className="mt-2 text-[19px] leading-6 v2-dim">{label}</div>
      {delta && <div className={`mt-1.5 text-[15px] ${TONE_TEXT[deltaTone]}`}>{delta}</div>}
    </div>
  );
}

/** Sparkline. Values are plotted evenly; everything up to `splitIndex` is the
 *  settled past (filled area), everything after is projection (line only). */
export function Sparkline({
  values,
  splitIndex,
  endLabel,
  height = 108,
}: {
  values: number[];
  /** Index of "now". Defaults to the last point (all past). */
  splitIndex?: number;
  endLabel?: string;
  height?: number;
}) {
  const W = 300;
  const H = 100;
  const pad = 8;
  const split = splitIndex ?? values.length - 1;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => ({
    x: (i / (values.length - 1 || 1)) * W,
    y: pad + (1 - (v - min) / span) * (H - pad * 2),
  }));

  // Catmull-Rom through every point, converted to cubic Béziers. Passes through
  // the data (unlike a plain quadratic fit) and reads as one continuous curve.
  const line = pts
    .map((p, i) => {
      if (i === 0) return `M ${p.x} ${p.y}`;
      const p0 = pts[i - 2] ?? pts[i - 1];
      const p1 = pts[i - 1];
      const p2 = p;
      const p3 = pts[i + 1] ?? p;
      const t = 6; // tension divisor — higher is tighter to the points
      return `C ${p1.x + (p2.x - p0.x) / t} ${p1.y + (p2.y - p0.y) / t}, ${
        p2.x - (p3.x - p1.x) / t
      } ${p2.y - (p3.y - p1.y) / t}, ${p2.x} ${p2.y}`;
    })
    .join(" ");
  const splitX = pts[Math.max(0, Math.min(split, pts.length - 1))].x;
  const end = pts[pts.length - 1];

  return (
    <div className="relative mt-5" style={{ height }}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="h-full w-full"
        aria-hidden
      >
        <defs>
          <linearGradient id="v2-spark-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-v2-status)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--color-v2-status)" stopOpacity="0" />
          </linearGradient>
          <clipPath id="v2-spark-past">
            <rect x="0" y="0" width={splitX} height={H} />
          </clipPath>
        </defs>
        <path
          d={`${line} L ${end.x} ${H} L 0 ${H} Z`}
          fill="url(#v2-spark-fill)"
          clipPath="url(#v2-spark-past)"
        />
        <path
          d={line}
          fill="none"
          stroke="var(--color-v2-status)"
          strokeWidth="1.5"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {/* End marker + projection label, positioned in real pixels so the dot
          stays circular despite the non-uniform viewBox scaling. */}
      <span
        className="v2-spark-end absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ left: `${(end.x / W) * 100}%`, top: `${(end.y / H) * 100}%` }}
      />
      {endLabel && (
        <span
          className="v2-mono absolute right-0 text-[12.5px] v2-gold"
          style={{ top: `calc(${(end.y / H) * 100}% - 30px)` }}
        >
          {endLabel}
        </span>
      )}
    </div>
  );
}

/* ── Segmented control ───────────────────────────────────────────────────── */

/** Temporal jumps, not tabs — selecting scrolls the same stream to an anchor
 *  and never resets state. Keep the labels temporal (PAST / TODAY / FUTURE). */
export function Segmented<T extends string>({
  items,
  value,
  onSelect,
}: {
  items: readonly T[];
  value: T;
  onSelect: (v: T) => void;
}) {
  return (
    <div className="v2-seg mt-5 px-[var(--v2-gutter)]" role="tablist">
      {items.map((item) => (
        <button
          key={item}
          type="button"
          role="tab"
          aria-selected={item === value}
          data-active={item === value}
          onClick={() => onSelect(item)}
          className="v2-seg-item"
        >
          {item}
        </button>
      ))}
    </div>
  );
}

/* ── Stream ──────────────────────────────────────────────────────────────── */

/** "Earlier ↑" — the affordance that history exists above the fold. */
export function EarlierCue({ label = "Earlier", onClick }: { label?: string; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mx-auto mt-4 mb-1 flex items-center gap-1.5 text-[13px] v2-dim"
    >
      {label}
      <span aria-hidden>↑</span>
    </button>
  );
}

/** Day / section divider on the stream. Aligns to the content column. */
export function DayHeader({ label }: { label: string }) {
  return (
    <li className="flex items-center gap-3 pt-7 pr-[var(--v2-gutter)] pb-1 pl-[var(--v2-content-x)] first:pt-2">
      <span className="v2-eyebrow">{label}</span>
      <span className="h-px flex-1 v2-hairline opacity-70" />
    </li>
  );
}

/** The NOW marker — filled gold pill on a full-bleed glowing hairline.
 *  `pulseKey` increments to fire one Return Pulse; it never loops. */
export function NowMarker({ label, pulseKey = 0 }: { label: string; pulseKey?: number }) {
  return (
    <div className="v2-anchor-settle relative flex items-center py-3">
      <span className="v2-now-line absolute inset-x-0" />
      <span className="absolute left-[var(--v2-rail-x)] z-10 flex -translate-x-1/2 items-center justify-center">
        {pulseKey > 0 && (
          <span key={pulseKey} className="v2-return-pulse absolute h-8 w-8 rounded-full border" />
        )}
        <span className="v2-node v2-node--live h-3 w-3 rounded-full" />
      </span>
      <span className="v2-pill-gold relative z-10 ml-[calc(var(--v2-content-x)+34px)] flex items-baseline gap-1.5 rounded-full px-4 py-1.5">
        <span className="text-[10.5px] font-bold tracking-[0.22em] uppercase">Now</span>
        <span className="opacity-50">·</span>
        <span className="v2-mono text-[12.5px] font-semibold">{label}</span>
      </span>
    </div>
  );
}

/** Outlined anchor pill for non-present markers (TODAY · 26 JUL on a ledger).
 *  Sits on the rail with a short connector, per the reference art. */
export function AnchorPill({ label }: { label: string }) {
  return (
    <li className="relative flex items-center py-3">
      <span className="absolute left-[var(--v2-rail-x)] z-10 flex h-3.5 w-3.5 -translate-x-1/2 items-center justify-center rounded-full border v2-border-gold v2-fill-field">
        <span className="h-1.5 w-1.5 rounded-full v2-fill-now" />
      </span>
      <span className="absolute left-[var(--v2-rail-x)] h-px w-8 v2-fill-now opacity-50" />
      <span className="v2-pill-outline ml-[calc(var(--v2-rail-x)+30px)] rounded-lg px-3 py-1.5 text-[10.5px] font-bold tracking-[0.16em] uppercase">
        {label}
      </span>
    </li>
  );
}

/** A row on the operational stream.
 *  Layout is fixed by the reference art: time | node | subject+detail | status ›
 *  Status lives on the RIGHT, on the subject's baseline — never stacked below. */
export function StreamRow({
  time,
  ahead = false,
  icon: Icon,
  title,
  detail,
  status,
  tone = "muted",
  opacity = 1,
  stagger = 0,
  onClick,
}: {
  time: string;
  /** Still in the future — the time reads gold and the node brightens. */
  ahead?: boolean;
  icon: LucideIcon;
  title: string;
  detail?: string;
  status?: string;
  tone?: Tone;
  opacity?: number;
  stagger?: number;
  onClick?: () => void;
}) {
  return (
    <li
      className="v2-row v2-row-in flex items-start gap-3 pr-[var(--v2-gutter)] pl-[var(--v2-gutter)]"
      style={{ opacity, ["--stagger" as string]: stagger }}
    >
      <span className={`v2-mono v2-time ${ahead ? "v2-time--ahead" : ""} pt-4`}>{time}</span>
      <span
        className={`v2-node ${ahead ? "v2-node--gold" : ""} relative z-10 mt-3 flex h-[var(--v2-node)] w-[var(--v2-node)] shrink-0 items-center justify-center rounded-full`}
      >
        <Icon
          className={`h-[15px] w-[15px] ${ahead ? "v2-gold" : "v2-dim"}`}
          strokeWidth={1.75}
        />
      </span>
      <button
        type="button"
        onClick={onClick}
        className="v2-row-sep flex min-w-0 flex-1 items-start justify-between gap-3 py-3.5 text-left"
      >
        <span className="min-w-0">
          <span className="block truncate text-[17px] leading-6 font-medium v2-ink">
            {title}
          </span>
          {detail && (
            <span className="mt-0.5 block truncate text-[13.5px] leading-5 v2-dim">
              {detail}
            </span>
          )}
        </span>
        {status && (
          <span className="v2-row-action flex shrink-0 items-center gap-1 pt-1">
            <span className={`text-[14px] ${TONE_TEXT[tone]}`}>{status}</span>
            <ChevronRight className="h-4 w-4 v2-faint" strokeWidth={2} />
          </span>
        )}
      </button>
    </li>
  );
}

/** A row on a money stream: date | dot | subject+state | amount | edit.
 *  `muted` renders the dim single-line form used for distant future items. */
export function LedgerRow({
  date,
  title,
  state,
  tone = "ok",
  amount,
  amountTone,
  muted = false,
  onEdit,
  onClick,
  stagger = 0,
}: {
  date: string;
  title: string;
  state?: string;
  tone?: Tone;
  amount?: string;
  amountTone?: Tone;
  muted?: boolean;
  onEdit?: () => void;
  onClick?: () => void;
  stagger?: number;
}) {
  if (muted) {
    return (
      <li
        className="v2-row v2-row-in flex items-center gap-3 py-3 pr-[var(--v2-gutter)] pl-[var(--v2-gutter)] opacity-45"
        style={{ ["--stagger" as string]: stagger }}
      >
        <span className="v2-time v2-mono" />
        <span className="relative z-10 flex h-[var(--v2-node)] w-[var(--v2-node)] shrink-0 items-center justify-center">
          <span className="h-2 w-2 rounded-full v2-dot-muted v2-dot" />
        </span>
        <span className="v2-mono truncate text-[14px] v2-faint">
          {date} · {title}
        </span>
      </li>
    );
  }
  return (
    <li
      className="v2-row v2-row-in flex items-start gap-3 pr-[var(--v2-gutter)] pl-[var(--v2-gutter)]"
      style={{ ["--stagger" as string]: stagger }}
    >
      <span className="v2-mono v2-time pt-4">{date}</span>
      <span className="relative z-10 mt-3 flex h-[var(--v2-node)] w-[var(--v2-node)] shrink-0 items-center justify-center">
        <span className={`h-2.5 w-2.5 rounded-full v2-dot ${TONE_DOT[tone]}`} />
      </span>
      <button
        type="button"
        onClick={onClick}
        className="v2-row-sep flex min-w-0 flex-1 items-start justify-between gap-3 py-3.5 text-left"
      >
        <span className="min-w-0">
          <span className="block truncate text-[17px] leading-6 font-medium v2-ink">
            {title}
          </span>
          {state && <span className={`mt-0.5 block text-[13.5px] ${TONE_TEXT[tone]}`}>{state}</span>}
        </span>
        <span className="flex shrink-0 items-center gap-3 pt-0.5">
          {amount && (
            <span className={`text-[17px] font-medium ${TONE_TEXT[amountTone ?? tone]}`}>
              {amount}
            </span>
          )}
          {onEdit && (
            <PencilGlyph
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
            />
          )}
        </span>
      </button>
    </li>
  );
}

function PencilGlyph({ onClick }: { onClick: ComponentPropsWithoutRef<"span">["onClick"] }) {
  return (
    <span onClick={onClick} role="button" aria-label="Edit" className="p-0.5 v2-dim">
      <svg viewBox="0 0 24 24" fill="none" className="h-[18px] w-[18px]" aria-hidden>
        <path
          d="M4 20h4L20 8l-4-4L4 16v4z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

/* ── Editorial blocks ────────────────────────────────────────────────────── */

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="v2-eyebrow">{children}</p>;
}

/** A single serif sentence carrying the answer. Two lines maximum — if it
 *  needs three, the sentence is wrong, not the type size. */
export function Answer({ children }: { children: ReactNode }) {
  return <p className="v2-display v2-answer mt-2.5 v2-ink">{children}</p>;
}

/** The one primary action on a screen. Never two golds in the same viewport. */
export function GoldButton({
  children,
  onClick,
  full = true,
}: {
  children: ReactNode;
  onClick?: () => void;
  full?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`v2-gold-fill v2-btn-gold ${full ? "w-full" : ""} rounded-xl py-3.5 text-[16px] font-semibold`}
    >
      {children}
    </button>
  );
}

/* ── Collecta ────────────────────────────────────────────────────────────── */

/** The ask field — pill input, mic, round gold send. */
export function AskBar({
  placeholder = "Ask Collecta…",
  onSend,
}: {
  placeholder?: string;
  onSend?: (value: string) => void;
}) {
  return (
    <form
      className="mt-3 flex items-center gap-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        const input = e.currentTarget.elements.namedItem("ask");
        if (input instanceof HTMLInputElement) {
          onSend?.(input.value);
          input.value = "";
        }
      }}
    >
      <span className="v2-ask flex min-w-0 flex-1 items-center gap-2 rounded-full py-3 pr-3 pl-4">
        <input
          name="ask"
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent text-[15px] outline-none"
        />
        <Mic className="h-5 w-5 shrink-0 v2-dim" strokeWidth={1.75} />
      </span>
      <button
        type="submit"
        aria-label="Send"
        className="v2-gold-fill v2-btn-gold flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
      >
        <ArrowUp className="h-5 w-5" strokeWidth={2.25} />
      </button>
    </form>
  );
}

/** Collecta's answer panel. The stream stays visible behind it for orientation,
 *  which is why this is the one element allowed a blur layer while open. */
export function CollectaPanel({
  meta,
  portrait,
  eyebrow,
  answer,
  body,
  action,
  onAction,
  onClose,
  onSend,
}: {
  meta: string;
  /** Portrait image src. Falls back to the keyhole medallion when absent. */
  portrait?: string;
  eyebrow: string;
  answer: ReactNode;
  body?: string;
  action?: string;
  onAction?: () => void;
  onClose?: () => void;
  onSend?: (value: string) => void;
}) {
  return (
    <div className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+84px)] z-30">
      <div className="v2-card-overlay v2-panel-in p-5">
        <div className="flex items-start gap-3.5">
          <span className="v2-portrait relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full v2-fill-raised">
            {portrait ? (
              // eslint-disable-next-line @next/next/no-img-element -- prototype avatar, remote-free
              <img src={portrait} alt="" className="h-full w-full object-cover" />
            ) : (
              <KeyholeMark className="h-6 w-6 v2-gold" />
            )}
            <span className="v2-presence absolute right-0 bottom-0.5 h-3 w-3 rounded-full" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="v2-display text-[21px] leading-7 v2-gold">Collecta</p>
            <p className="text-[13.5px] v2-dim">{meta}</p>
          </div>
          {onClose && (
            <button type="button" onClick={onClose} aria-label="Close" className="p-1">
              <X className="h-5 w-5 v2-dim" strokeWidth={1.75} />
            </button>
          )}
        </div>

        <div className="mt-5">
          <Eyebrow>{eyebrow}</Eyebrow>
          <Answer>{answer}</Answer>
          {body && <p className="mt-2.5 text-[15px] leading-6 v2-dim">{body}</p>}
        </div>

        {action && (
          <div className="mt-5">
            <GoldButton onClick={onAction}>{action}</GoldButton>
          </div>
        )}
        <AskBar onSend={onSend} />
      </div>
    </div>
  );
}

/** The resting orb. Collecta is a collaborator, not a destination — which is
 *  why she floats above the rail rather than sitting inside it. */
export function CollectaOrb({
  hint = "⌘K",
  onClick,
  size = 56,
}: {
  hint?: string;
  onClick?: () => void;
  size?: number;
}) {
  return (
    <div className="fixed right-4 bottom-[calc(env(safe-area-inset-bottom)+92px)] z-20 flex flex-col items-center gap-1.5">
      <button
        type="button"
        onClick={onClick}
        aria-label="Ask Collecta"
        className="v2-orb relative flex items-center justify-center rounded-full"
        style={{ height: size, width: size }}
      >
        <KeyholeMark className="v2-gold" style={{ height: size * 0.42, width: size * 0.42 }} />
        <span className="v2-presence absolute top-1 right-1 h-2.5 w-2.5 rounded-full" />
      </button>
      <span className="v2-display text-[15px] v2-gold">Collecta</span>
      {hint && <span className="v2-mono text-[10px] v2-faint">{hint}</span>}
    </div>
  );
}

/* ── Actions & navigation ────────────────────────────────────────────────── */

/** Satin gold FAB with its label beneath, per the reference art. */
export function Fab({
  label,
  onClick,
  icon: Icon,
  side = "left",
}: {
  label?: string;
  onClick?: () => void;
  icon: LucideIcon;
  side?: "left" | "right";
}) {
  return (
    <div
      className={`fixed bottom-[calc(env(safe-area-inset-bottom)+232px)] z-20 flex flex-col items-center gap-1.5 ${
        side === "left" ? "left-4" : "right-4"
      }`}
    >
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        className="v2-gold-fill v2-fab flex h-14 w-14 items-center justify-center rounded-full"
      >
        <Icon className="h-6 w-6" strokeWidth={2.25} />
      </button>
      {label && <span className="text-[13px] v2-gold">{label}</span>}
    </div>
  );
}

/** The Rail — four destinations in dark glass, the active one lit gold.
 *  Four is the ceiling. A fifth destination means the model is wrong. */
export function Rail({
  items,
  moving = false,
}: {
  items: { label: string; icon: LucideIcon; href: string; active?: boolean }[];
  /** Rail Materialize: deepen while the stream is in motion. */
  moving?: boolean;
}) {
  return (
    <nav
      data-moving={moving}
      className="v2-glass v2-rail-nav fixed inset-x-3 bottom-[max(env(safe-area-inset-bottom),10px)] z-10 flex items-stretch rounded-2xl"
    >
      {items.map(({ label, icon: Icon, href, active }) => (
        <a
          key={label}
          href={href}
          aria-current={active ? "page" : undefined}
          className={`flex flex-1 flex-col items-center gap-1 py-2.5 ${
            active ? "v2-gold" : "v2-faint"
          }`}
        >
          <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 2 : 1.75} />
          <span className="text-[10px] font-medium tracking-[0.06em]">{label}</span>
        </a>
      ))}
    </nav>
  );
}
