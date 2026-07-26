# Mobile V2 — Data & Feature Architecture

> How the mobile-first admin maps to **real** Collective data, which features
> exist vs. need building, and how each is read/written via the **Operator MCP**
> and stored in **Supabase**. Companion to `mobile-v2-creative-direction.md`.
>
> Ground truth: `collective-v1/supabase/migrations/` (real schema), ClawPanel
> owns the conversation/agent layer, the **Operator MCP is the only path into
> Collective data** for the agent. Non-hospitality language throughout.

---

## 0. Architecture at a glance

```
┌─────────────────────────────────────────────────────────────┐
│  Mobile admin (Next.js, /v2)  — renders, captures intent      │
│    • Timeline UI reads a NORMALIZED OperationEvent stream     │
│    • Collecta panel sends {message + page_context}            │
└───────────────┬─────────────────────────────┬───────────────┘
                │ (1) page data (SSR/RSC)      │ (2) chat + context
                ▼                              ▼
   collective-v1 Supabase  ◀──── RLS ────   ClawPanel /api/chat
   (system of record)                        (owns conversation)
                ▲                              │
                │ service-role                 │ embed/mcp token
                │                              ▼
   ┌────────────┴───────────┐       Collecta runtime (Fly)
   │  OPERATOR MCP SERVER   │ ◀──── tools/call ────────────────
   │  reads/writes Supabase │       (assistant-scoped token)
   │  via vetted tools      │
   └────────────────────────┘
```

**Two read paths, one write path:**
1. **Page data** (the timeline, People/Spaces lists, record detail) — read
   *directly* from Supabase in the admin's server components (RLS-scoped to the
   logged-in admin). Fast, cacheable, no agent in the loop. **Do not route page
   rendering through the MCP** — that's for the agent's reasoning, not for
   putting rows on a screen.
2. **Collecta context + actions** — the agent reads/writes *only* through the
   Operator MCP tools, which are service-role server functions with per-tool
   permission checks and audit logging.

**Writes are always confirmed.** A mutation never happens from the chat
directly. Collecta (or a timeline action) produces a **reviewable draft**; the
human confirms; the confirmation hits a server endpoint that calls the MCP
write tool. Every write lands in `audit_logs`.

---

## 1. The normalized stream: `OperationEvent`

The timeline is a **union over existing tables**, each mapped to a common
shape. This is a read-model — a SQL view / RPC, not a new table.

```ts
type OperationEvent = {
  id: string;                 // "<source_table>:<row_id>" — deep-link key
  at: string;                 // ISO timestamp that places it on the stream
  direction: "past" | "future";
  type: OperationType;        // see mapping below
  subject: string;            // "Civic Tech Summit", "Anna + 2"
  detail: string;             // one-line context
  status: OperationStatus;    // complete|ready|confirm|prepare|review|blocked
  amountCents?: number;       // money lens (signed)
  currency?: string;
  actorId?: string;           // person/space/vendor the row is about
  href: string;               // deep link into the existing module
};
```

### Mapping existing tables → OperationEvent

| Stream type | Source table(s) | `at` (timestamp) | Status from | Money? |
|---|---|---|---|---|
| Application review | `applications` | `created_at` / decision `updated_at` | status col | — |
| Referral | `referral_links` + `referral_credits` | `created_at` / credit `created_at` | credit state | credit value |
| Booking / stay | `bookings` | `start_date` (arrival) / `end_date` (departure) | booking status | total |
| Payment milestone | `payment_records` | `created_at` / `due_date` | paid/due/refunded | **amount** |
| Event | `events` | `starts_at` | published/draft/needs-rsvp | cost/revenue |
| Event RSVP | `event_rsvps`, `event_guest_rsvps` | `created_at` | attending/declined | — |
| Follow-up | `follow_ups` | `due_at` (future) / `completed_at` (past) | open/done/overdue | — |
| Upkeep / turnover | `availability_blocks` + `rooms` (status) | block `start_date` | ready/prepare/blocked | — |
| Vendor work | `availability_blocks` (vendor) + vendor `leads` | scheduled date | confirmed/confirm | charge |
| Communication | `email_messages` / `email_campaigns` | `sent_at` / `created_at` | delivered/failed | — |
| Note | `admin_notes` | `created_at` | — | — |
| Screening call | `screening_calls` + `screening_windows` | `scheduled_at` | done/upcoming | — |
| Access / entry | `access_events` | `created_at` | granted/denied | — |
| KB change | `kb_revisions` | `created_at` | published/draft | — |

**Queue counters** (top of the stream) = filtered counts over the same tables:
- `applications where status = 'pending'` → count
- `referral_links where not yet converted` → count
- `payment_records sum(outstanding)` → "€128k managed"

---

## 2. Read path: the timeline RPC

One Postgres function returns the merged, ordered, paginated stream. This keeps
the union logic in the DB (one place) instead of N client queries.

```sql
-- rpc: operation_stream(cursor timestamptz, dir text, limit int, filters jsonb)
-- returns rows from a UNION ALL of per-table SELECTs, each projected to the
-- OperationEvent shape, ordered by `at`, keyset-paginated by (at, id).
```

- **Direction-aware**: `dir='down'` (Robinhood — newest first, scroll into
  history) returns `at <= cursor desc`; `dir='up'` returns `at > cursor asc`.
- **Filters** (jsonb): `{ types: [...], money: true, actor: "<id>" }` — powers
  the Money lens and per-person/per-space filtered streams.
- **Now anchor**: the client fetches `dir='up' limit 1` and `dir='down' limit 1`
  to bracket the present; the Now pill sits between them.

**Storage:** nothing new — it's a view/RPC over existing tables. Add the RPC in
a new migration (`20260726XXXXXX_operation_stream.sql`). Index the `at` columns
it sorts on (`bookings.start_date`, `payment_records.created_at`,
`follow_ups.due_at`, etc.) if not already indexed.

---

## 3. Features: existing vs. build

### A. Already in the schema (wire into the UI / MCP — no new storage)
| Feature | Table(s) | What V2 needs |
|---|---|---|
| Applications queue | `applications` | list + decision action |
| Referrals | `referral_links`, `referral_credits` | stream rows + counter |
| Bookings & arrivals/departures | `bookings`, `rooms`, `villas` | stream rows, detail deep-link |
| Payments / money lens | `payment_records` | stream rows + Money filter + balance rollups |
| Events & RSVPs | `events`, `event_rsvps`, `event_guest_rsvps` | stream rows, capacity/RSVP detail |
| Follow-ups | `follow_ups` | pending surfacing + complete action |
| Comms | `email_messages`, `email_campaigns`, `email_events` | stream rows |
| Notes | `admin_notes` | stream rows + add-note write |
| People (CRM) | `users`, `profiles`, `leads`, `admin_notes`, `follow_ups` | People tab list + person 360 |
| Spaces | `villas`, `rooms`, `availability_blocks`, `closure_periods`, `seasonal_pricing` | Spaces tab + occupancy |
| KB | `kb_nodes`, `kb_revisions`, `kb_grants` | Knowledge tab, Collecta edit target |
| Audit | `audit_logs` | read for "what happened" + Collecta citations |

### B. Needs building (new storage + MCP tools)
| Gap | Why | New storage | MCP tools |
|---|---|---|---|
| **`operation_stream` read model** | timeline needs a single ordered union | RPC/view migration | (read via admin SSR, not MCP) |
| **Page-context envelope** | Collecta must "know what's on screen" | none (computed client-side, sent per message) | `get_page_context` echo + per-record fetch tools |
| **Confirmed-write drafts** | no silent mutations | `agent_drafts` table (below) | `draft_*` / `confirm_draft` / `discard_draft` |
| **Upkeep/turnover as a first-class object** | currently implied by `availability_blocks`; no checklist model | `upkeep_tasks` (below) | `upkeep_list` / `upkeep_update` |
| **Vendor directory + funnel** | vendors are `leads` with a tag; no dedicated work tracking | reuse `leads` + add `vendor_jobs` (below) | `vendor_list` / `vendor_job_update` |
| **Occupancy/rollups for counters** | "€128k managed" etc. need server-side aggregates | SQL in the RPC / a `metrics` RPC | `metrics_summary` |
| **Notifications / push** | smart A2HS + timely alerts | `push_subscriptions`, `notification_prefs` | `notify_admin` (server-initiated) |

### C. New tables to add (minimal, additive)

```sql
-- Reviewable agent drafts: the confirm-before-write pattern, persisted so a
-- draft survives a refresh and is auditable end-to-end.
create table public.agent_drafts (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references public.users(id),
  target_table text not null,        -- e.g. 'events', 'kb_nodes', 'follow_ups'
  target_id uuid,                    -- null for creates
  action text not null,              -- 'create'|'update'|'send'|'delete'
  payload jsonb not null,            -- the proposed change (diff or full row)
  rationale text,                    -- Collecta's one-line explanation
  status text not null default 'pending',  -- pending|confirmed|discarded|applied
  created_at timestamptz default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.users(id)
);

-- First-class upkeep/turnover (replaces overloading availability_blocks).
create table public.upkeep_tasks (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references public.rooms(id),
  villa_id uuid references public.villas(id),
  kind text not null,                -- 'turnover'|'maintenance'|'inspection'|'delivery'
  title text not null,
  assignee text,                     -- team / person name (free text for now)
  scheduled_at timestamptz not null,
  status text not null default 'prepare',  -- prepare|ready|in_progress|done|blocked
  checklist jsonb default '[]',      -- [{label, done}]
  blocker_note text,
  booking_id uuid references public.bookings(id),  -- the stay it services
  created_at timestamptz default now()
);

-- Vendor work tracking (vendors themselves stay in leads with kind='vendor').
create table public.vendor_jobs (
  id uuid primary key default gen_random_uuid(),
  vendor_lead_id uuid references public.leads(id),
  villa_id uuid references public.villas(id),
  description text not null,
  scheduled_at timestamptz,
  charge_cents integer,
  currency text default 'EUR',
  status text not null default 'confirm',  -- confirm|confirmed|in_progress|done|invoiced
  created_at timestamptz default now()
);

-- Web-push for the installed-PWA experience.
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id),
  endpoint text unique not null,
  keys jsonb not null,               -- p256dh + auth
  created_at timestamptz default now()
);
```

All four get RLS (admin/operator read-write; member none), and all writes flow
through MCP tools that also insert an `audit_logs` row.

---

## 4. MCP tool surface (what Collecta can call)

The Operator MCP is Collecta's **only** data path. Group tools by domain; each
is a service-role server function with a permission check + audit insert.

**Read tools** (assistant can call freely):
- `timeline_query(range, types?, actor?)` → OperationEvent[] (mirrors the RPC)
- `person_get(id)` / `person_search(q)` → profile + bookings + notes + follow-ups
- `space_get(id)` / `space_occupancy(range)` → villa/room + blocks + upkeep
- `application_get(id)` / `queue_list(kind)` → pending applications/referrals
- `event_get(id)` → capacity, RSVPs, schedule, publish state
- `finance_summary(range)` / `payment_list(filter)` → balances, outstanding
- `kb_search(q)` / `kb_get(id)` → KB content for citation/editing
- `metrics_summary()` → the counter rollups (applications, referrals, managed)

**Draft tools** (propose, never apply):
- `draft_create(target_table, action, payload, rationale)` → writes
  `agent_drafts` (status=pending), returns a draft id + human-readable diff
- `draft_get(id)` → the pending draft for review

**Confirm tools** (require an explicit human gesture; the admin UI calls these,
not the agent autonomously):
- `confirm_draft(id)` → applies the payload to the target table, marks the
  draft applied, inserts `audit_logs`, returns the resulting record
- `discard_draft(id)` → marks discarded with a reason

**Action tools** (for direct, low-risk admin actions from a timeline row's
contextual button — still logged):
- `followup_complete(id)` · `application_decide(id, decision, note)` ·
  `event_publish(id)` · `upkeep_set_status(id, status)` · `note_add(actor, text)`

**Page-context** — the chat payload carries a `page_context` object the admin
computes client-side:
```json
{ "route": "/v2", "mode": "today", "window": {"from":"...","to":"..."},
  "visible_ids": ["bookings:...","follow_ups:..."],
  "selected_id": "upkeep_tasks:...",
  "user": {"id":"...","role":"operator"} }
```
Collecta uses the ids to call the read tools above (she never trusts the
client's copy of a record — she re-fetches by id through the MCP).

---

## 5. How each surface uses this

- **Timeline home** → SSR calls `operation_stream` RPC directly (not MCP).
  Row actions call MCP *action* tools via a thin admin API route (server-side,
  permission-checked). Money lens = same RPC with `filters.money=true`.
- **Collecta panel** → wraps `<clawpanel-chat>`, sends `page_context`; Collecta
  reads via MCP read tools, writes via draft→confirm. Her "what needs
  attention" = `metrics_summary` + `timeline_query(today)` + `follow_ups` due.
- **People tab** → SSR list from `users`/`profiles`/`leads`; person 360 page
  pulls `bookings`, `follow_ups`, `admin_notes`, `payment_records` for that id.
- **Spaces tab** → SSR from `villas`/`rooms`/`availability_blocks` +
  `upkeep_tasks`; occupancy from blocks.
- **More → Knowledge / Agents / MCP** → `kb_nodes`/`kb_revisions`; Agents & MCP
  pages read ClawPanel's `agents` + token/broker status (cross-app, via
  ClawPanel's own API — not the Collective DB).

---

## 6. Build order

1. `operation_stream` RPC migration + counters (`metrics` RPC) — unblocks the
   real timeline (replaces mock-stream).
2. `agent_drafts` + draft/confirm MCP tools — unblocks page-aware editing.
3. `upkeep_tasks` + `vendor_jobs` migrations + their stream mappings.
4. Page-context envelope in `<clawpanel-chat>` + `get_page_context` echo.
5. `push_subscriptions` + A2HS + `notify_admin`.
6. People/Spaces/More tabs consuming the same RPC + read tools.

Each step is independently shippable behind the `/v2` route; the legacy admin
stays live until the phased rollout flips the mobile default.
