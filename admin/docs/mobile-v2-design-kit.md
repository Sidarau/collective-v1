# Mobile V2 — Design Kit (build guide)

**Read `mobile-v2-creative-direction.md` first** — it holds the *why*: palette
rationale, the six named motions, the blur budget, the moodboard. This file is
the *how*: the parts list and the rules for assembling screens from it.

Route group: `/v2` · branch `feat/mobile-admin-v2` · dev
`npm run dev -- -H 0.0.0.0 -p 3001`

| File | What it is |
|---|---|
| `src/app/v2/v2.css` | **The whole visual vocabulary.** Tokens, surfaces, timeline geometry, controls, motion. |
| `src/app/v2/kit.tsx` | **The components.** Presentational only — they take strings and render them. |
| `src/app/v2/kit/page.tsx` | **The living gallery** at `/v2/kit`. Every primitive, rendered once. |
| `src/app/v2/TimelineClient.tsx` | Worked example 1 — the operator's Today stream. |
| `src/app/v2/ledger/` | Worked example 2 — a money screen on the same kit. |

---

## The one rule

**Screens are markup + data. Screens are not styling.**

A screen file that contains a `#hex`, an `rgba(`, a `shadow-[…]`, or a
`blur(…)` is wrong. When you need something that doesn't exist:

1. Add the class to `v2.css`, in the right section, with a name.
2. If it's a layout you've now written twice, add a component to `kit.tsx`.
3. Add it to `/v2/kit` so the next agent can find it.

This is what makes the surface stay coherent while different models work on
different screens. It is also what lets a screen be reviewed by *reading* it.

---

## ⚠️ The trap that will waste your afternoon

**Tailwind colour utilities do not exist on this route.**
`text-v2-now`, `bg-v2-status`, `border-v2-line`, `ring-v2-field` — none of them
generate. `v2.css` declares the palette with `@theme inline` but never imports
Tailwind, so no `*-v2-*` utilities are ever built. They don't error; they
silently fall through to inherited ivory. The entire status-tone vocabulary was
dead this way until 2026-07-26.

Use the colour classes from `v2.css` instead:

| Instead of | Use |
|---|---|
| `text-v2-ink` / `-ink-dim` / `-ink-faint` | `v2-ink` / `v2-dim` / `v2-faint` |
| `text-v2-now` | `v2-gold` |
| `text-v2-status` / `-warn` / `-block` | `v2-tone-ok` / `v2-tone-warn` / `v2-tone-block` |
| `bg-v2-*` | `v2-fill-*` |
| `border-v2-*` | `v2-border-line` / `v2-border-gold` |
| `ring-4 ring-v2-field` (dot) | `v2-dot` + `v2-dot-ok` \| `-warn` \| `-block` \| `-muted` |

Tailwind **layout** utilities are fine — `flex`, `px-4`, `rounded-full`,
`text-[15px]`, `gap-3`. Only the palette-backed ones are missing.

Guard before you commit:

```bash
grep -rnE '\b(text|bg|border|ring)-v2-[a-z]' src/app/v2 --include=*.tsx
```

That must print nothing.

---

## Geometry — one source of truth

The left column is derived, not hand-placed. Set three tokens; the rail and the
content column compute themselves, and every row, day header and marker stays
aligned:

```css
--v2-gutter: 20px;   /* page side padding */
--v2-time-w: 36px;   /* right-aligned mono time/date column */
--v2-node:   30px;   /* icon-in-ring diameter */
/* derived: --v2-rail-x, --v2-content-x */
```

Screens whose left column carries dates rather than times add `v2-wide-time` to
`<Screen>` — that widens the column and shrinks the node to a dot, and
everything re-aligns. That's the pattern for any geometry variant: **override
tokens, never re-position elements.**

---

## Building a new screen (the recipe)

```tsx
<Screen>                      {/* + "v2-wide-time" for date columns */}
  <ScreenHeader>
    <TopBar title="COLLECTIVE" right={<UserChip name="Don" />} />
    <Greeting greeting="Good morning" name="Don" date="Sunday · 26 July" />
    <CounterLine items={[…]} />
  </ScreenHeader>

  <Segmented items={MODES} value={mode} onSelect={jump} />

  <ScreenScroll ref={scrollRef} rail onScroll={onScroll}>
    <EarlierCue />
    {past.map(renderGroup)}
    <div ref={nowRef}><NowMarker label="10:15" pulseKey={pulseKey} /></div>
    {future.map(renderGroup)}
    <ScrollTail />
  </ScreenScroll>

  <CollectaOrb onClick={open} />
  <Rail items={RAIL} moving={moving} />
</Screen>
```

Copy `TimelineClient.tsx` for a stream screen or `ledger/LedgerClient.tsx` for a
money screen. Both are ~150 lines and almost entirely arrangement.

### Parts list

Shell — `Screen` · `ScreenHeader` · `ScreenScroll` · `ScrollTail`
Header — `TopBar` · `UserChip` · `Avatar` · `Greeting` · `CounterLine`
Hero — `MoneyHero` · `Sparkline`
Stream — `Segmented` · `EarlierCue` · `DayHeader` · `NowMarker` · `AnchorPill` ·
`StreamRow` · `LedgerRow`
Editorial — `Eyebrow` · `Answer` · `GoldButton`
Collecta — `CollectaOrb` · `CollectaPanel` · `AskBar`
Actions — `Fab` · `Rail`
Helper — `temporalOpacity(atISO, nowMs)`

### Formatting belongs to the screen

Components take **strings**. Money, dates and times are formatted in the page /
client component and passed in. That is why one `LedgerRow` serves euros and one
`StreamRow` serves both the villa operator and the Open Collective ledger.

---

## Composition rules

- **One gold action per viewport.** Gold is the metallic thread — the NOW
  marker, the primary button, the active rail item. Two golds competing and it
  becomes wallpaper.
- **`block` (coral) is reserved for true blockers.** A healthy screen has none.
  Never use it for emphasis.
- **Status sits right, on the subject's baseline** — not stacked underneath.
  That layout is what makes the stream scannable.
- **Four rail destinations, maximum.** A fifth means the model is wrong.
- **Two lines maximum in `Answer`.** If it needs three, the sentence is wrong,
  not the type size.
- **Blur budget is hard**: rail, Collecta orb, open Collecta panel. Nothing
  else, ever, and never on the scrolling stream. Depth elsewhere comes from 1px
  borders and shadow.
- **Every motion needs its reduced-motion fallback.** They're already written in
  `v2.css` §8 — if you add a behaviour, add its fallback in the same commit.

---

## Checks before you commit

```bash
npx tsc --noEmit
npx eslint src/app/v2
# dead colour utilities — must print nothing
grep -rnE '\b(text|bg|border|ring)-v2-[a-z]' --include='*.tsx' src/app/v2
# raw colour/blur in a component — must print nothing
# (layout.tsx is exempt: themeColor is browser metadata, not styling)
grep -rnE '#[0-9a-fA-F]{3,6}|rgba?\(|blur\(' --include='*.tsx' src/app/v2 \
  | grep -v 'layout.tsx'
```

Then open `/v2/kit` and look at it. If a primitive is wrong there it is wrong
everywhere.

---

## Known gaps / open decisions

- **Segmented control + chronological order were reverted onto the screen.** The
  reference art Alex supplied on 2026-07-26 shows `HISTORY / TODAY / PLANNING`
  and a stream running past → NOW → future, which undoes the single-feed
  ordering from `90810ac`. Built to the reference. To go back to the
  Robinhood ordering: render `futureGroups` before `pastGroups` and move
  `NowMarker` above both — no other change.
- **Rail labels stay `People` / `Spaces`.** The reference art says
  "Guests / Villas", but the creative direction mandates non-hospitality
  language throughout. Kept the rule; flag if that's now wrong.
- **Collecta panel opens by default** on `/v2` so the prototype matches the
  reference. One boolean in `TimelineClient.tsx` (`collectaOpen`) if that
  should be tap-to-open instead.
- **Portrait is the keyhole medallion**, not a photograph — no asset yet.
  `CollectaPanel` takes a `portrait` src the moment one exists.
- **`Segmented` on the ledger doesn't filter yet** — it holds state only.
- Fraunces runs at `opsz 144, SOFT 0`. `SOFT 100` rounds the terminals and the
  surface loses its Didone edge; this is the single biggest lever on whether it
  reads like the moodboard.
