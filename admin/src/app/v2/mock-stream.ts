// Mock OperationEvent data for the /v2 timeline prototype.
// Normalized union across all record types. Non-hospitality language
// throughout: people / spaces / requests / upkeep.

export type OperationEventType =
  | "application"
  | "referral"
  | "follow_up"
  | "arrival"
  | "departure"
  | "request"
  | "assignment"
  | "turnover"
  | "upkeep"
  | "vendor_work"
  | "event"
  | "communication"
  | "payment"
  | "note";

export type OperationStatus =
  | "complete"
  | "ready"
  | "confirm"
  | "prepare"
  | "review"
  | "blocked";

export interface OperationEvent {
  id: string;
  at: string; // ISO timestamp
  type: OperationEventType;
  subject: string; // person / space / vendor / event the row is about
  detail: string; // one line of context
  status: OperationStatus;
  action: string; // the single contextual action label
  href: string; // deep link into the existing module (stubbed in prototype)
}

const TYPE_LABEL: Record<OperationEventType, string> = {
  application: "Application",
  referral: "Referral",
  follow_up: "Follow-up",
  arrival: "Arrival",
  departure: "Departure",
  request: "Request",
  assignment: "Assignment",
  turnover: "Turnover",
  upkeep: "Upkeep",
  vendor_work: "Vendor work",
  event: "Event",
  communication: "Message",
  payment: "Payment",
  note: "Note",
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

/** Build a realistic stream around `now`: ~5 days back, ~5 days forward. */
export function buildMockStream(now: Date): OperationEvent[] {
  const at = (dayOffset: number, h: number, m = 0) => {
    const d = new Date(now);
    d.setDate(d.getDate() + dayOffset);
    d.setHours(h, m, 0, 0);
    return d.toISOString();
  };

  const rows: OperationEvent[] = [
    // ---- History (completed) ----
    { id: "pay-0941", at: at(-5, 10, 12), type: "payment", subject: "Mara Ellingsen", detail: "Quarterly contribution received — €4,800", status: "complete", action: "View", href: "/v2" },
    { id: "note-0877", at: at(-5, 8, 40), type: "note", subject: "Roca Llisa — Studio", detail: "Window latch sticks in humidity; monitor through summer", status: "complete", action: "Open", href: "/v2" },
    { id: "upk-0912", at: at(-4, 15, 30), type: "upkeep", subject: "Can Verde — Pool", detail: "Filter cycle replaced, chemistry balanced", status: "complete", action: "View", href: "/v2" },
    { id: "com-0861", at: at(-4, 9, 5), type: "communication", subject: "Tomas Reyes", detail: "Re: arrival logistics — confirmed driver details", status: "complete", action: "Read", href: "/v2" },
    { id: "app-0204", at: at(-3, 17, 22), type: "application", subject: "Ines Kovač", detail: "Full application submitted via referral from Mara E.", status: "complete", action: "Review", href: "/v2" },
    { id: "tov-0408", at: at(-3, 11, 0), type: "turnover", subject: "Roca Llisa — Suite 2", detail: "Reset after departure; linen and minibar restocked", status: "complete", action: "View", href: "/v2" },
    { id: "dep-0312", at: at(-3, 10, 15), type: "departure", subject: "Henrik Aalto", detail: "Departed Suite 2 — left on schedule, no issues", status: "complete", action: "Open", href: "/v2" },
    { id: "evt-0119", at: at(-2, 19, 30), type: "event", subject: "Long-table dinner", detail: "14 people, courtyard — vendors settled, feedback logged", status: "complete", action: "Recap", href: "/v2" },
    { id: "vnd-0155", at: at(-2, 14, 45), type: "vendor_work", subject: "Ferrer Electrics", detail: "Studio lighting circuit repaired and load-tested", status: "complete", action: "View", href: "/v2" },
    { id: "req-0744", at: at(-1, 16, 10), type: "request", subject: "Sofia Lindqvist", detail: "Late departure requested — approved to 14:00", status: "complete", action: "Open", href: "/v2" },
    { id: "fol-0092", at: at(-1, 11, 30), type: "follow_up", subject: "Ines Kovač", detail: "References checked — two strong responses received", status: "complete", action: "Open", href: "/v2" },
    { id: "arr-0288", at: at(-1, 9, 20), type: "arrival", subject: "Jonas Weber", detail: "Arrived Can Verde — key handoff complete, walkthrough done", status: "complete", action: "Open", href: "/v2" },
    { id: "pay-0942", at: at(-1, 8, 5), type: "payment", subject: "Atelier Nord SL", detail: "Vendor invoice settled — €1,140 (electrical works)", status: "complete", action: "View", href: "/v2" },

    // ---- Today, before now ----
    { id: "com-0867", at: at(0, 8, 50), type: "communication", subject: "Ops digest", detail: "Morning summary sent to operators — 3 items flagged", status: "complete", action: "Read", href: "/v2" },
    { id: "tov-0409", at: at(0, 9, 40), type: "turnover", subject: "Roca Llisa — Suite 4", detail: "Mid-occupancy refresh completed", status: "complete", action: "View", href: "/v2" },

    // ---- Today, upcoming ----
    { id: "req-0745", at: at(0, 13, 0), type: "request", subject: "Jonas Weber", detail: "Extra workspace setup in Can Verde study", status: "confirm", action: "Confirm", href: "/v2" },
    { id: "app-0205", at: at(0, 15, 30), type: "application", subject: "Dario Fuentes", detail: "Application awaiting review — referral from Sofia L.", status: "review", action: "Review", href: "/v2" },
    { id: "fol-0093", at: at(0, 17, 0), type: "follow_up", subject: "Petra Novak", detail: "Second conversation scheduled — prepare notes", status: "prepare", action: "Prepare", href: "/v2" },

    // ---- Future (scheduled) ----
    { id: "arr-0289", at: at(1, 11, 0), type: "arrival", subject: "Amelie Fontaine", detail: "Arrives Roca Llisa Suite 3 — airport transfer 10:15", status: "ready", action: "Brief", href: "/v2" },
    { id: "asg-0501", at: at(1, 9, 0), type: "assignment", subject: "Turnover crew B", detail: "Assigned to Suite 3 preparation window 09:00–11:00", status: "ready", action: "View", href: "/v2" },
    { id: "vnd-0156", at: at(2, 10, 0), type: "vendor_work", subject: "Verde Gardens", detail: "Quarterly grounds maintenance — courtyard + terraces", status: "confirm", action: "Confirm", href: "/v2" },
    { id: "dep-0313", at: at(2, 12, 0), type: "departure", subject: "Jonas Weber", detail: "Departs Can Verde — key return and walkthrough", status: "prepare", action: "Prepare", href: "/v2" },
    { id: "pay-0943", at: at(3, 9, 0), type: "payment", subject: "Amelie Fontaine", detail: "Balance due on arrival — €2,350 outstanding", status: "confirm", action: "Chase", href: "/v2" },
    { id: "upk-0913", at: at(3, 14, 0), type: "upkeep", subject: "Can Verde — HVAC", detail: "Seasonal service — filters and coolant check", status: "blocked", action: "Resolve", href: "/v2" },
    { id: "evt-0120", at: at(4, 18, 30), type: "event", subject: "Summer salon", detail: "22 people expected — catering quote pending approval", status: "review", action: "Review", href: "/v2" },
    { id: "ref-0031", at: at(4, 10, 0), type: "referral", subject: "Henrik Aalto → Elias Brandt", detail: "Referral link shared — awaiting first application step", status: "ready", action: "Track", href: "/v2" },
    { id: "com-0868", at: at(5, 9, 0), type: "communication", subject: "Weekly bulletin", detail: "Draft to members — schedule send after review", status: "prepare", action: "Draft", href: "/v2" },
    { id: "note-0878", at: at(5, 16, 0), type: "note", subject: "Roca Llisa — Gate north", detail: "Keypad battery due for replacement this window", status: "ready", action: "Open", href: "/v2" },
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
