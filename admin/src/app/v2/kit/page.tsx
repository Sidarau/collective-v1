"use client";

/* /v2/kit — the living gallery.
   Every primitive in the design kit, rendered once, in the dark, at phone
   width. Open this before building a screen and after changing v2.css: if a
   primitive looks wrong here it is wrong everywhere.

   Adding a primitive to kit.tsx without adding it to this page is incomplete
   work — the gallery is how the next agent discovers it exists. */

import { useState } from "react";
import {
  Building2,
  CalendarDays,
  Check,
  Grip,
  KeyRound,
  Plus,
  Truck,
  UsersRound,
  Wrench,
} from "lucide-react";
import {
  AnchorPill,
  Answer,
  AskBar,
  Avatar,
  CollectaOrb,
  CollectaPanel,
  CounterLine,
  DayHeader,
  EarlierCue,
  Eyebrow,
  Fab,
  GoldButton,
  Greeting,
  LedgerRow,
  MoneyHero,
  NowMarker,
  Rail,
  Segmented,
  Sparkline,
  StreamRow,
  TopBar,
  UserChip,
} from "../kit";

const MODES = ["History", "Today", "Planning"] as const;

/** Section wrapper — the gallery's own chrome, not part of the kit. */
function Spec({
  n,
  title,
  note,
  children,
  bare = false,
}: {
  n: string;
  title: string;
  note?: string;
  children: React.ReactNode;
  bare?: boolean;
}) {
  return (
    <section className="border-t v2-border-line pt-6 pb-2">
      <div className="px-[var(--v2-gutter)]">
        <p className="v2-eyebrow">
          {n} · {title}
        </p>
        {note && <p className="mt-1 text-[12.5px] leading-5 v2-faint">{note}</p>}
      </div>
      <div className={bare ? "mt-4" : "mt-4 px-[var(--v2-gutter)]"}>{children}</div>
    </section>
  );
}

export default function KitGallery() {
  const [mode, setMode] = useState<(typeof MODES)[number]>("Today");
  const [panel, setPanel] = useState(false);
  const [pulse, setPulse] = useState(0);

  return (
    <div className="h-dvh overflow-y-auto pb-64">
      <header className="px-[var(--v2-gutter)] pt-[max(env(safe-area-inset-top),18px)] pb-5">
        <p className="v2-eyebrow">Design kit</p>
        <h1 className="v2-display mt-2 text-[32px] leading-9 v2-ink">
          Warm Editorial — every primitive.
        </h1>
        <p className="mt-2 text-[13.5px] leading-5 v2-dim">
          Compose screens from these. Never restyle them inline. Missing something? Add it to
          v2.css and kit.tsx, then add it here.
        </p>
      </header>

      <Spec n="01" title="Type scale" note="Display = Fraunces opsz 144, SOFT 0. Data sets in mono.">
        <div className="v2-display v2-hero v2-ink">€128,420</div>
        <div className="v2-display v2-title mt-3 v2-ink">Good morning, Don.</div>
        <div className="v2-display v2-answer mt-3 v2-ink">
          The 11:00 turnover is your only blocker.
        </div>
        <p className="mt-3 text-[17px] leading-6 v2-ink">Row subject — 17/24 UI medium</p>
        <p className="text-[13.5px] leading-5 v2-dim">Detail line — 13.5/20 dim</p>
        <p className="v2-mono mt-1 text-[12.5px] v2-faint">08:30 · mono, tabular</p>
        <p className="v2-eyebrow mt-3">Eyebrow · 10.5 caps · .16em</p>
      </Spec>

      <Spec n="02" title="Palette" note="Gold is the metallic thread. Coral is reserved for true blockers only.">
        <div className="grid grid-cols-4 gap-2">
          {[
            ["field", "v2-fill-field"],
            ["raised", "v2-fill-raised"],
            ["line", "v2-fill-line"],
            ["ink", "v2-fill-ink"],
            ["now", "v2-fill-now"],
            ["now-deep", "v2-fill-now-deep"],
            ["status", "v2-fill-status"],
            ["block", "v2-fill-block"],
          ].map(([name, cls]) => (
            <div key={name}>
              <div className={`h-12 rounded-lg border v2-border-line ${cls}`} />
              <p className="v2-mono mt-1 text-[10px] v2-faint">{name}</p>
            </div>
          ))}
        </div>
      </Spec>

      <Spec n="03" title="Header" note="Wordmark in caps = timeline screens. Sentence case = an account.">
        <TopBar title="COLLECTIVE" right={<UserChip name="Don" />} />
        <div className="mt-4">
          <TopBar title="Open Source Collective Europe" right={<Avatar initials="AS" />} />
        </div>
        <Greeting greeting="Good morning" name="Don" date="Sunday · 26 July" />
        <CounterLine
          items={[
            { key: "a", text: "4 applications", href: "#" },
            { key: "r", text: "3 referrals", href: "#" },
            { key: "m", text: "€128k managed" },
          ]}
        />
      </Spec>

      <Spec n="04" title="Hero + sparkline" note="Filled area = settled past. Line only = projection.">
        <MoneyHero amount="€128,420" label="Available" delta="+€5,640 this month" />
        <Sparkline
          values={[104, 106, 105, 112, 118, 116, 121, 124, 123, 127, 128]}
          splitIndex={9}
          endLabel="€136,920 · 28 Jul"
        />
      </Spec>

      <Spec n="05" title="Segmented control" bare note="Temporal jumps, not filters. Selecting scrolls; it never resets state.">
        <Segmented items={MODES} value={mode} onSelect={setMode} />
      </Spec>

      <Spec n="06" title="Stream rows" bare note="time | node | subject + detail | status ›  — status sits right, on the baseline.">
        <div className="relative">
          <div className="v2-rail-line" />
          <EarlierCue />
          <ul>
            <StreamRow
              time="08:30"
              icon={Check}
              title="Checkout complete"
              detail="Roca Llisa · 2 guests"
              status="Done"
              tone="muted"
            />
            <StreamRow
              time="09:15"
              icon={KeyRound}
              title="Guest notes sent"
              detail="Anna + 2"
              status="Delivered"
              tone="ok"
              opacity={0.8}
            />
          </ul>
          <NowMarker label="10:15" pulseKey={pulse} />
          <ul>
            <StreamRow
              time="11:00"
              ahead
              icon={Wrench}
              title="Housekeeping turnover"
              detail="Roca Llisa · Carmen + team"
              status="Ready"
              tone="ok"
            />
            <StreamRow
              time="14:00"
              ahead
              icon={Truck}
              title="Vendor delivery"
              detail="Fresh linens · Casa Marina"
              status="Confirm"
              tone="block"
            />
            <DayHeader label="Tomorrow" />
            <StreamRow
              time="09:00"
              ahead
              icon={UsersRound}
              title="Screening call"
              detail="M. Ferrer · referral"
              status="Prepare"
              tone="warn"
            />
          </ul>
        </div>
        <div className="mt-4 px-[var(--v2-gutter)]">
          <button
            type="button"
            onClick={() => setPulse((p) => p + 1)}
            className="v2-gold-link text-[13px]"
          >
            Fire Return Pulse
          </button>
        </div>
      </Spec>

      <Spec n="07" title="Ledger rows" bare note="Same rail, money vocabulary. Distant future rows use the muted form.">
        <div className="v2-wide-time relative">
          <div className="v2-rail-line" />
          <ul>
            <AnchorPill label="Today · 26 Jul" />
            <LedgerRow
              date="28 Jul"
              title="Foundation grant"
              state="Expected"
              tone="ok"
              amount="+€8,500"
              onEdit={() => {}}
            />
            <LedgerRow
              date="30 Jul"
              title="Civic Tech Summit"
              state="Approval"
              tone="block"
              amount="−€4,800"
              onEdit={() => {}}
            />
            <LedgerRow date="5 Aug" title="Publish July update" tone="muted" muted />
          </ul>
        </div>
      </Spec>

      <Spec n="08" title="Editorial block" note="Eyebrow → serif answer → dim body → one gold action.">
        <Eyebrow>What needs attention?</Eyebrow>
        <Answer>The 11:00 turnover is your only blocker.</Answer>
        <p className="mt-2.5 text-[15px] leading-6 v2-dim">
          Carmen’s team is ready. Confirm the linen delivery before 14:00.
        </p>
        <div className="mt-5">
          <GoldButton>Open turnover</GoldButton>
        </div>
        <AskBar />
      </Spec>

      <Spec n="09" title="Surfaces" note="Depth comes from 1px borders and shadow. Blur only on rail, orb and open panel.">
        <div className="v2-card p-4">
          <p className="text-[15px] v2-ink">v2-card — gold hairline panel</p>
          <p className="mt-1 text-[13px] v2-dim">No backdrop-filter. Never on the stream.</p>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <span className="v2-pill-gold rounded-full px-4 py-1.5 text-[11px] font-bold tracking-[0.2em] uppercase">
            Filled
          </span>
          <span className="v2-pill-outline rounded-lg px-3 py-1.5 text-[10.5px] font-bold tracking-[0.16em] uppercase">
            Outline
          </span>
        </div>
      </Spec>

      <Spec n="10" title="Floating controls" note="Rail, orb and FAB are rendered live at the bottom of this page.">
        <button type="button" onClick={() => setPanel((p) => !p)} className="v2-gold-link text-[13px]">
          {panel ? "Close" : "Open"} the Collecta panel
        </button>
      </Spec>

      {panel && (
        <CollectaPanel
          meta="Today · Operator context"
          eyebrow="What needs attention?"
          answer="The 11:00 turnover is your only blocker."
          body="Carmen’s team is ready. Confirm the linen delivery before 14:00."
          action="Open turnover"
          onClose={() => setPanel(false)}
        />
      )}
      {!panel && <CollectaOrb />}
      <Fab icon={Plus} label="Add" side="left" />
      <Rail
        items={[
          { label: "Today", icon: CalendarDays, href: "#", active: true },
          { label: "People", icon: UsersRound, href: "#" },
          { label: "Spaces", icon: Building2, href: "#" },
          { label: "More", icon: Grip, href: "#" },
        ]}
      />
    </div>
  );
}
