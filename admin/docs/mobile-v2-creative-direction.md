# Mobile V2 — Creative Direction

**Status:** Prototype phase · author: Kimi K3 · route: `/v2`
**Aesthetic pivot (v2):** Alex rejected the first pass ("Signal Ink") as too
cold and instrument-like. The direction is now **warm, luxurious editorial** —
a near-black forest field, satin champagne-gold accent, and a high-contrast
display serif (Fraunces at high optical size, `opsz 144 / SOFT 0`) as the
defining voice. SOFT stays at **0**: softening rounds the terminals and the
surface loses the Didone edge the moodboard depends on. The operational-timeline information architecture is unchanged; only
the visual voice pivoted from *instrument panel* to *editorial salon*.

**Principle:** the console is an *operational instrument*, not a dashboard —
but one that feels like a private club ledger, not a tower controller's scope.
Everything on screen should feel precise, dark, warm, and editorial — with one
continuous stream of time as the organizing metaphor.

Non-hospitality language throughout: people / spaces / requests / upkeep.

---

## 1. Navigation system — "The Rail"

The operational-timeline concept extends into navigation itself. The product
is one **vertical stream of time**; navigation is the instrument cluster
around it.

- **The stream (center).** Home is the timeline. Scrolling *up* moves into
  completed history; scrolling *down* moves into scheduled future work. The
  present is a physical anchor point on the stream — the **Now anchor** — not
  a tab.
- **The rail (bottom).** A liquid-glass bar pinned to the bottom safe area
  carries the four destinations — **Today · People · Spaces · More** — as
  small instruments. Today is represented by a *diamond marker* (the same
  geometry as the Now anchor on the timeline rail), so the nav icon for
  "home" and the temporal anchor are the same glyph: where you are in the
  product is where you are in time.
- **Mode jumps, not tabs.** Within Today, the segmented control
  *History / Now / Planning* is not a filter — it scrolls the same stream to
  temporal anchors without resetting any state. Time is the only axis; there
  is nothing to "switch".
- **Collecta (persistent portrait).** Collecta is not in the rail. She is a
  floating portrait button above it, visually distinct — she is a
  collaborator, not a destination. (Prototype 1: visual only.)
- **Queue counters.** High-frequency queues (applications, referrals,
  requests) surface as slim linked counters at the top of the stream, so
  pending work is visible *in the temporal context where it will be handled*.

**Why not tabs:** tabs imply parallel, equivalent spaces. Operations are not
parallel — they are sequential. One stream + one rail makes "when" the
primary query and "where" secondary, which matches how the work actually
flows.

---

## 2. Palette — "Warm Editorial" (pivot from "Signal Ink")

Dark warm-forest field with a luxurious, editorial character. The accent is
**satin champagne gold** — luminous, warm, metallic — for the NOW marker,
active navigation, primary CTAs, and metallic details. It *fully replaces* the
prior cool cyan-mint accent. Status is soft verdant green; muted amber (a
deeper gold) flags pending attention; a single signal coral is reserved for
true blockers.

| Token | Hex | Role |
|---|---|---|
| `--v2-field` | `#0B0F0C` | Base field — near-black warm forest / olive-black |
| `--v2-abyss` | `#080B09` | Deepest background / page edge |
| `--v2-raised` | `#131A14` | Raised surface (rows, pressed states) |
| `--v2-glass` | `#0E140E` @ 78% | Liquid-glass panels & rail base |
| `--v2-line` | `#22301F` | Hairlines, row separators, borders |
| `--v2-line-strong` | `#3A4A33` | Active borders, dividers |
| `--v2-ink` | `#F0EDE6` | Primary ink — warm ivory |
| `--v2-ink-dim` | `#93A29A` | Secondary text — sage-dim |
| `--v2-ink-faint` | `#5B6860` | Tertiary / metadata text |
| `--v2-now` | `#E8C87A` | **Now accent** — luminous satin champagne gold; NOW pill, rail, active nav, primary CTA, focus |
| `--v2-now-deep` | `#D9B36A` | Deeper gold — gradients, pressed/active states |
| `--v2-status` | `#8FCB9B` | Status green — Ready / Confirmed / Complete |
| `--v2-warn` | `#D9B36A` | Pending attention — Confirm / Prepare (muted amber-gold) |
| `--v2-block` | `#E4574C` | **Reserved: true blockers only.** Never decoration. |

Rules:
- `--v2-now` gold appears on the NOW pill, the gold rail/nodes, the active
  mode + rail destination, greeting queue links, and focus rings. It is the
  metallic thread of the whole surface — but text-set gold is always paired
  with a warm-ink neighbor so it never becomes wallpaper.
- `--v2-block` is reserved. A screen may be entirely without it; that is the
  default, healthy state.
- Ambient warmth is a *static* radial-gradient vignette (gold glow at the top
  edge, faint verdant + champagne corners) baked into the page background —
  zero runtime cost, no filter.

---

## 3. Typography — "Editorial instrument"

Three voices: an editorial display face for orientation (dates, section
headers), a highly-legible UI face for the working text, and a mono for
data/timestamps — timestamps are data, and data sets in mono.

| Voice | Face | Usage |
|---|---|---|
| Display | **Fraunces** (opsz, SOFT) — fallback Georgia | Date headers, "Today", empty states, numeric hero moments |
| UI | **Inter** (cv11, ss01) — fallback system sans | Everything interactive: rows, labels, buttons, nav |
| Data mono | **JetBrains Mono** — fallback ui-monospace | Times, durations, counts, record IDs, money |

Scale (mobile base, 390px viewport; ratio ~1.25):

| Step | Size / leading | Voice | Usage |
|---|---|---|---|
| `xs` | 11 / 14 | UI 600 caps, tracking .08em | Labels, rail destinations, chip text |
| `sm` | 12.5 / 16 | Mono 500 | Timestamps, metadata, IDs |
| `base` | 14 / 20 | UI 450 | Row subject lines, body |
| `md` | 16 / 22 | UI 500 | Emphasized rows, panel titles |
| `lg` | 20 / 26 | Display 480 | Date headers on the stream |
| `xl` | 28 / 32 | Display 460, tracking −.01em | Sheet titles, day heroes |
| `2xl` | 36 / 40 | Display 440, italic name | The greeting — *Good morning, Don.* |

Tabular figures (`font-feature-settings: "tnum"`) on all mono and counts so
times align down the rail.

---

## 4. Signature motion — five named behaviors

All motion serves orientation, continuity, or feedback — never decoration.
Every behavior has a `prefers-reduced-motion` fallback that collapses to a
short opacity crossfade (≤120ms) or instant state change. No continuous
full-screen `backdrop-filter` anywhere on the scrolling feed; blur exists
only on the static rail and (later) the Collecta panel.

1. **Anchor Settle** — *orientation.* On load, the Now anchor starts 12px
   below its final position at 70% opacity and eases into the exact vertical
   center over 500ms (`cubic-bezier(.22,1,.36,1)`), while history rows fade
   in above with a 40ms stagger. Tells the operator "you are here" before
   they read a word.
   *Fallback:* anchor appears centered, no travel, single 100ms fade.

2. **Return Pulse** — *feedback / orientation.* When the operator jumps back
   to Now (rail tap or History/Today/Planning), the anchor emits one restrained
   pulse: a 1px warm-gold ring expands and dissolves over 600ms, once. Never
   loops; never fires on ordinary scrolling.
   *Fallback:* 150ms background-tint flash on the anchor row.

3. **Temporal Fade** — *orientation.* Completed history progressively fades:
   rows older than ~3 days ease toward 45% opacity with distance from Now, so
   the stream visually *recedes into the past*. Implemented with per-row
   opacity (cheap), never blur.
   *Fallback:* static two-step opacity (recent 100% / older 60%), no
   transition.

4. **Rail Materialize** — *continuity.* The bottom rail rests as hairline +
   labels at 72% opacity while the stream is at rest; on scroll velocity it
   deepens to full glass (backdrop blur 18px, specular top edge) and settles
   back 300ms after scrolling stops. The glass *works* only when the operator
   is moving.
   *Fallback:* rail is always in the deep-glass static state (no
   velocity-watching at all).

5. **Row Reveal** — *feedback.* Tapping a row lifts it: background to
   `--v2-raised`, 1px accent left-edge draws in over 180ms, and the row's
   single action button slides 4px in from the trailing edge. Releases on
   navigation.
   *Fallback:* instant background + edge change, no slide.

6. **Portrait Morph** *(prototype 2, specified now)* — *continuity.* The
   Collecta portrait scales and translates from its resting position into the
   header of the glass panel (shared-element morph, 350ms,
   `cubic-bezier(.32,.72,.24,1)`), and returns to the *identical* resting
   coordinates on close. The stream stays visible behind the panel for
   orientation.
   *Fallback:* panel crossfades in place; portrait does not travel.

---

## 5. Blur budget (hard rules)

- The scrolling stream itself: **no `backdrop-filter`, ever.**
- Bottom rail: `blur(18px) saturate(140%)` — static element, ~64px tall.
- Collecta panel (prototype 2): one `blur(28px)` layer, only while open.
- Ambient glow: baked radial gradients on the page background, zero filter.
- Everything else gets depth from 1px borders, hairline highlights, and
  shadow — not blur.

---

## 6. Moodboard frame (written)

A phone in the dark. Near-black warm-forest field, a faint golden glow at the
top edge like a lamp left on in a private library. A hairline gold rail runs
down the left margin; a luminous champagne pill sits dead center on it —
*NOW · 10:15* — blooming softly. Above it, rows dim as they recede into
yesterday; below, tomorrow's work stands brighter. Circular icon-in-ring
nodes ride the rail, one glyph per kind of work. The greeting is set big in a
high-contrast serif — *Good morning, Don.* — with the queue of the day
underlined in gold beneath it. Times set in mono, perfectly aligned. At the
bottom, a bar of dark glass with four quiet destinations, the active one lit
gold, and above it a small gold-ringed medallion — Collecta — with a single
green presence dot, waiting. Nothing cold. Nothing decorative without purpose.
It looks like the ledger of a house that has been run well for a long time.
