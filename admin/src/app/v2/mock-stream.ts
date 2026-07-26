// Mock OperationEvent data for the /v2 timeline prototype.
// Mirrors the REAL Supabase schema per docs/mobile-v2-data-architecture.md §1:
// every row is "<source_table>:<row_id>" with realistic people / spaces /
// money drawn from the actual domains (applications, referrals, bookings,
// payment_records, events + RSVPs, follow_ups, upkeep, vendor work,
// communications, admin_notes, screening_calls).

export type OperationEventType =
  | "application"
  | "referral"
  | "booking"
  | "payment"
  | "event"
  | "rsvp"
  | "follow_up"
  | "upkeep"
  | "vendor_work"
  | "communication"
  | "note"
  | "screening";

export type OperationStatus =
  | "complete"
  | "ready"
  | "confirm"
  | "prepare"
  | "review"
  | "blocked";

export interface OperationEvent {
  id: string; // "<source_table>:<row_id>" — deep-link key
  at: string; // ISO timestamp placing the row on the stream
  type: OperationEventType;
  subject: string; // person / space / vendor / event the row is about
  detail: string; // one line of context
  status: OperationStatus;
  action: string; // the single contextual action label
  amountCents?: number; // money lens (signed, EUR cents)
  href: string; // deep link into the existing module (stubbed in prototype)
}

const TYPE_LABEL: Record<OperationEventType, string> = {
  application: "Application",
  referral: "Referral",
  booking: "Booking",
  payment: "Payment",
  event: "Event",
  rsvp: "RSVP",
  follow_up: "Follow-up",
  upkeep: "Upkeep",
  vendor_work: "Vendor work",
  communication: "Message",
  note: "Note",
  screening: "Screening",
};

const STATUS_LABEL: Record<OperationStatus, string> = {
  complete: "Complete",
  ready: "Ready",
  confirm: "Confirm",
  prepare: "Prepare",
  review: "Review",
  blocked: "Blocked",
};

export function typeLabel(t: OperationEventType) {
  return TYPE_LABEL[t];
}
export function statusLabel(s: OperationStatus) {
  return STATUS_LABEL[s];
}

/** Queue counters — mirrors metrics_summary(): filtered counts over the same
 * tables the stream unions (applications pending, referrals unconverted,
 * payment_records outstanding). */
export const MOCK_COUNTERS = {
  applicationsPending: 3,
  referralsOpen: 4,
  managedCents: 128_400_00, // €128,400 managed across payment_records
};

/**
 * Build a realistic stream around `now`: ~5 days back, ~5 days forward.
 * Sorted ascending; the client splits past/future and renders newest-first
 * (Robinhood-style: Now at the top, scroll down into history).
 */
export function buildMockStream(now: Date): OperationEvent[] {
  const at = (dayOffset: number, h: number, m = 0) => {
    const d = new Date(now);
    d.setDate(d.getDate() + dayOffset);
    d.setHours(h, m, 0, 0);
    return d.toISOString();
  };
  // Hours relative to `now` so there's always near-future content right under
  // the Now pill, whatever time the page is opened.
  const atRel = (plusHours: number, plusMin = 0) =>
    new Date(now.getTime() + plusHours * 3_600_000 + plusMin * 60_000).toISOString();

  const rows: OperationEvent[] = [
    // ---- History ----
    {
      id: "payment_records:9c41f2",
      at: at(-5, 10, 12),
      type: "payment",
      subject: "Mara Ellingsen",
      detail: "Quarterly contribution received — Casa Marina",
      status: "complete",
      action: "View",
      amountCents: 480_000,
      href: "/v2",
    },
    {
      id: "admin_notes:0877ab",
      at: at(-5, 8, 40),
      type: "note",
      subject: "Casa Marina — Garden Suite",
      detail: "Window latch sticks in humidity; monitor through summer",
      status: "complete",
      action: "Open",
      href: "/v2",
    },
    {
      id: "applications:0204cd",
      at: at(-4, 17, 22),
      type: "application",
      subject: "Ines Kovač",
      detail: "Full application submitted — referred by Mara E.",
      status: "review",
      action: "Review",
      href: "/v2",
    },
    {
      id: "screening_calls:8e1201",
      at: at(-4, 14, 0),
      type: "screening",
      subject: "Tomas Reyes",
      detail: "Screening call completed — strong fit, notes logged",
      status: "complete",
      action: "Recap",
      href: "/v2",
    },
    {
      id: "email_messages:0861e",
      at: at(-4, 9, 5),
      type: "communication",
      subject: "Anna Petrov",
      detail: "Re: arrival logistics — confirmed driver details",
      status: "complete",
      action: "Read",
      href: "/v2",
    },
    {
      id: "bookings:0312ab",
      at: at(-3, 10, 15),
      type: "booking",
      subject: "Henrik Aalto",
      detail: "Departed Casa Marina Suite 2 — on schedule, no issues",
      status: "complete",
      action: "Open",
      href: "/v2",
    },
    {
      id: "upkeep_tasks:0408",
      at: at(-3, 11, 40),
      type: "upkeep",
      subject: "Casa Marina — Suite 2",
      detail: "Turnover complete — linen reset, ready for next stay",
      status: "complete",
      action: "View",
      href: "/v2",
    },
    {
      id: "events:0119zz",
      at: at(-2, 19, 30),
      type: "event",
      subject: "Long-table dinner",
      detail: "14 guests, courtyard — vendors settled, feedback logged",
      status: "complete",
      action: "Recap",
      href: "/v2",
    },
    {
      id: "event_rsvps:5aa2c1",
      at: at(-2, 16, 5),
      type: "rsvp",
      subject: "Carmen Ortiz",
      detail: "RSVP'd attending — Summer salon (+1 guest)",
      status: "complete",
      action: "View",
      href: "/v2",
    },
    {
      id: "vendor_jobs:0155ff",
      at: at(-2, 14, 45),
      type: "vendor_work",
      subject: "Ferrer Electrics",
      detail: "Suite lighting circuit repaired and load-tested",
      status: "complete",
      action: "View",
      amountCents: -114_000,
      href: "/v2",
    },
    {
      id: "follow_ups:0092aa",
      at: at(-1, 11, 30),
      type: "follow_up",
      subject: "Ines Kovač",
      detail: "References checked — two strong responses received",
      status: "complete",
      action: "Open",
      href: "/v2",
    },
    {
      id: "bookings:0288cd",
      at: at(-1, 9, 20),
      type: "booking",
      subject: "Jonas Weber",
      detail: "Arrived Can Verde — key handoff complete, walkthrough done",
      status: "complete",
      action: "Open",
      href: "/v2",
    },
    {
      id: "payment_records:9c42a1",
      at: at(-1, 8, 5),
      type: "payment",
      subject: "Ferrer Electrics",
      detail: "Vendor invoice settled — electrical works",
      status: "complete",
      action: "View",
      amountCents: -114_000,
      href: "/v2",
    },
    {
      id: "referral_credits:0031x",
      at: at(-1, 7, 45),
      type: "referral",
      subject: "Henrik Aalto → Elias Brandt",
      detail: "Referral converted — credit issued to Henrik",
      status: "complete",
      action: "Track",
      amountCents: 25_000,
      href: "/v2",
    },

    // ---- Today, before now ----
    {
      id: "email_campaigns:0867",
      at: atRel(-3, -10),
      type: "communication",
      subject: "Ops digest",
      detail: "Morning summary sent to operators — 3 items flagged",
      status: "complete",
      action: "Read",
      href: "/v2",
    },
    {
      id: "upkeep_tasks:0409",
      at: atRel(-2, -15),
      type: "upkeep",
      subject: "Casa Marina — Suite 4",
      detail: "Mid-stay refresh completed",
      status: "complete",
      action: "View",
      href: "/v2",
    },
    {
      id: "applications:0206gh",
      at: atRel(-1, -5),
      type: "application",
      subject: "Carmen Ortiz",
      detail: "New application — waiting on screening window pick",
      status: "review",
      action: "Review",
      href: "/v2",
    },

    // ---- Today, upcoming (first rows under the Now pill, soonest first) ----
    {
      id: "follow_ups:0093bb",
      at: atRel(1, 15),
      type: "follow_up",
      subject: "Petra Novak",
      detail: "Second conversation coming up — prepare notes",
      status: "prepare",
      action: "Prepare",
      href: "/v2",
    },
    {
      id: "applications:0205ef",
      at: atRel(2, 45),
      type: "application",
      subject: "Dario Fuentes",
      detail: "Application awaiting review — referred by Sofia L.",
      status: "review",
      action: "Review",
      href: "/v2",
    },
    {
      id: "screening_calls:8e1202",
      at: atRel(4, 30),
      type: "screening",
      subject: "Elias Brandt",
      detail: "Screening call — 30 min, video link sent",
      status: "ready",
      action: "Join",
      href: "/v2",
    },

    // ---- Future (scheduled) ----
    {
      id: "bookings:0289ef",
      at: at(1, 11, 0),
      type: "booking",
      subject: "Amelie Fontaine",
      detail: "Arrives Casa Marina Suite 3 — airport transfer 10:15",
      status: "ready",
      action: "Brief",
      href: "/v2",
    },
    {
      id: "upkeep_tasks:0410",
      at: at(1, 9, 0),
      type: "upkeep",
      subject: "Casa Marina — Suite 3",
      detail: "Pre-arrival turnover — crew B, 09:00–11:00 window",
      status: "prepare",
      action: "View",
      href: "/v2",
    },
    {
      id: "payment_records:9c43b2",
      at: at(1, 9, 30),
      type: "payment",
      subject: "Amelie Fontaine",
      detail: "Balance due on arrival — outstanding",
      status: "confirm",
      action: "Chase",
      amountCents: 235_000,
      href: "/v2",
    },
    {
      id: "bookings:0313gh",
      at: at(2, 12, 0),
      type: "booking",
      subject: "Jonas Weber",
      detail: "Departs Can Verde — key return and walkthrough",
      status: "prepare",
      action: "Prepare",
      href: "/v2",
    },
    {
      id: "vendor_jobs:0156gh",
      at: at(2, 10, 0),
      type: "vendor_work",
      subject: "Verde Gardens",
      detail: "Quarterly grounds maintenance — courtyard + terraces",
      status: "confirm",
      action: "Confirm",
      amountCents: -68_000,
      href: "/v2",
    },
    {
      id: "upkeep_tasks:0913",
      at: at(3, 14, 0),
      type: "upkeep",
      subject: "Can Verde — HVAC",
      detail: "Seasonal service blocked — awaiting compressor part",
      status: "blocked",
      action: "Resolve",
      href: "/v2",
    },
    {
      id: "events:0120ab",
      at: at(4, 18, 30),
      type: "event",
      subject: "Summer salon",
      detail: "22 expected — catering quote pending approval",
      status: "review",
      action: "Review",
      href: "/v2",
    },
    {
      id: "referral_links:0032y",
      at: at(4, 10, 0),
      type: "referral",
      subject: "Sofia Lindqvist → Anaïs Morel",
      detail: "Referral link shared — awaiting first application step",
      status: "ready",
      action: "Track",
      href: "/v2",
    },
    {
      id: "follow_ups:0094cc",
      at: at(5, 9, 30),
      type: "follow_up",
      subject: "Dario Fuentes",
      detail: "Decision follow-up due — confirm membership terms",
      status: "prepare",
      action: "Prepare",
      href: "/v2",
    },
    {
      id: "email_campaigns:0868",
      at: at(5, 9, 0),
      type: "communication",
      subject: "Weekly bulletin",
      detail: "Draft to members — schedule send after review",
      status: "prepare",
      action: "Draft",
      href: "/v2",
    },
    {
      id: "payment_records:9c44c3",
      at: at(5, 12, 0),
      type: "payment",
      subject: "Atelier Nord SL",
      detail: "Monthly retainer due — recurring",
      status: "confirm",
      action: "Chase",
      amountCents: 190_000,
      href: "/v2",
    },
  ];

  return rows.sort((a, b) => a.at.localeCompare(b.at));
}

/** Group consecutive rows by calendar day for date headers. */
export function groupByDay(rows: OperationEvent[]) {
  const groups: { dayKey: string; label: string; rows: OperationEvent[] }[] = [];
  for (const row of rows) {
    const d = new Date(row.at);
    const dayKey = d.toDateString();
    const last = groups[groups.length - 1];
    if (last && last.dayKey === dayKey) {
      last.rows.push(row);
    } else {
      groups.push({
        dayKey,
        label: d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }),
        rows: [row],
      });
    }
  }
  return groups;
}
