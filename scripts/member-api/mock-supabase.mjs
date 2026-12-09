// Stand-in for Supabase's REST API, for testing the member app endpoints with
// made-up data. Local only. Rows carry every sensitive column on purpose, so
// the smoke test can prove none of them reach a response.
import http from "node:http";
import bcrypt from "bcrypt";

const PORT = Number(process.env.MOCK_PORT || 54371);
export const FIXTURE_PASSWORD = "fixture-only-password";
const hash = bcrypt.hashSync(FIXTURE_PASSWORD, 4);

const day = (n) => new Date(Date.now() + n * 86400_000).toISOString().slice(0, 10);
const at = (n, hour) => `${day(n)}T${String(hour).padStart(2, "0")}:00:00Z`;

const user = (id, email, role, extra = {}) => ({
  id, email, role, password_hash: hash, token_version: 1, lead_id: `lead-${id}`, ...extra,
});
const users = [
  user("u-ana", "ana@example.test", "member"),
  user("u-bo", "bo@example.test", "member"),
  user("u-host", "host@example.test", "admin"),
  user("u-lead", "lead@example.test", "lead"),
  user("u-new", "new@example.test", "member"),
  user("u-hidden", "hidden@example.test", "member"),
  user("u-nopass", "nopass@example.test", "member", { password_hash: null }),
];
const profile = (user_id, first, last, extra = {}) => {
  const u = users.find((x) => x.id === user_id);
  return {
    id: `p-${user_id}`, user_id, first_name: first, last_name: last, avatar_url: null,
    headline: null, location: null, bio: null, motivation: "SECRET-motivation", contribution: null,
    links: [], allergies: `SECRET-allergy-${user_id}`, dietary: `SECRET-diet-${user_id}`,
    birthday: "1980-01-01", phone: `SECRET-phone-${user_id}`, whatsapp: `SECRET-wa-${user_id}`,
    onboarding_completed: true, visibility: "members", created_at: "2026-01-01", updated_at: "2026-01-01",
    users: { id: u.id, email: u.email, role: u.role }, ...extra,
  };
};
const profiles = [
  profile("u-ana", "ana", "marlow", { headline: "Architect", location: "Lisbon", bio: "Draws quiet houses.", contribution: "A design salon." }),
  profile("u-bo", "bo", "okafor", { headline: "Film producer", location: "London", bio: "Produces documentaries.", contribution: "Screenings under the pines." }),
  profile("u-host", "sol", "reyes", { headline: "Host", location: "Ibiza" }),
  profile("u-lead", "lee", "dane"),
  profile("u-new", "nia", "park", { onboarding_completed: false }),
  profile("u-hidden", "hal", "voss", { visibility: "hidden" }),
  profile("u-nopass", "noa", "berg"),
];

const villa = (id, slug, name, status, order, extra = {}) => ({
  id, slug, name, status, sort_order: order, location: "Ibiza, Spain", region: "Ibiza",
  tagline: "A quiet hillside above the sea", story: "A restored finca with long tables and slow mornings.",
  hero_image: "/villa/roca-llisa-hero.jpg", images: [], amenities: ["Pool", "Chef", "Studio"],
  description: null, max_guests: 8, created_at: "2026-01-01", updated_at: "2026-01-01", ...extra,
});
const villas = [
  villa("v-1", "roca", "Roca", "published", 1),
  villa("v-2", "comporta", "Comporta", "coming_soon", 2, { region: "Portugal", location: "Comporta" }),
  villa("v-3", "draft-house", "SECRET-draft-gate", "draft", 3),
];
const room = (id, slug, name, price) => ({
  id, villa_id: "v-1", slug, name, base_price_per_night: price, currency: "EUR", bed_type: "King",
  max_guests: 2, images: [], amenities: [], description: null, room_type: "suite",
});
const rooms = [room("r-1", "sea", "Sea Suite", 987654), room("r-2", "garden", "Garden Room", 876543)];
villas[0].rooms = rooms;

const booking = (id, user_id, room_id, from, to, status, extra = {}) => {
  const u = users.find((x) => x.id === user_id);
  return {
    id, user_id, lead_id: `lead-${user_id}`, room_id, villa_id: "v-1", check_in: day(from), check_out: day(to),
    status, guests: 1, guest_names: [], companion_name: null, event_id: null, total_price: 55555555,
    currency: "EUR", special_requests: "SECRET-special", operator_notes: "SECRET-operator-note",
    stripe_payment_intent_id: "SECRET-stripe", invoice_url: "SECRET-invoice",
    rooms: rooms.find((r) => r.id === room_id), villas: villas[0], users: { id: u.id, email: u.email }, ...extra,
  };
};
const bookings = [
  booking("b-1", "u-ana", "r-1", 12, 16, "confirmed", { companion_name: "jo" }),
  booking("b-2", "u-bo", "r-2", 3, 8, "approved"),
];

const rsvp = (event_id, user_id, status) => ({ event_id, user_id, status });
const event = (id, slug, title, n, hour, going, extra = {}) => ({
  id, slug, title, villa_id: "v-1", description: "An evening for the Circle.", event_type: "dinner",
  audience: "member", start_at: at(n, hour), end_at: null, capacity: 12, hard_capacity: 99887,
  image: null, status: "published", location_note: "SECRET-location-note", created_by: "u-host",
  villas: villas[0], event_rsvps: going.map((u) => rsvp(id, u, "going")), ...extra,
});
const events = [
  event("e-1", "long-table", "Long table supper", 4, 18, ["u-bo", "u-host"]),
  event("e-2", "pine-screening", "Screening under the pines", 11, 19, ["u-ana"]),
  event("e-3", "morning-swim", "Morning swim", 20, 7, []),
];

const tables = {
  users, profiles, villas, rooms, bookings, events,
  event_rsvps: events.flatMap((e) => e.event_rsvps.map((r) => ({ ...r, events: { title: e.title, start_at: e.start_at } }))),
  intro_requests: [], availability_blocks: [], closure_periods: [], magic_tokens: [], leads: [],
  referral_links: [], content_blocks: [], applications: [],
};

const cmp = {
  eq: (a, b) => String(a) === b,
  neq: (a, b) => String(a) !== b,
  gt: (a, b) => String(a) > b,
  gte: (a, b) => String(a) >= b,
  lt: (a, b) => String(a) < b,
  lte: (a, b) => String(a) <= b,
  is: (a, b) => (b === "null" ? a == null : String(a) === b),
  in: (a, b) => b.slice(1, -1).split(",").map((s) => s.replace(/^"|"$/g, "")).includes(String(a)),
};
const test = (row, col, expr) => {
  const dot = expr.indexOf(".");
  const fn = cmp[expr.slice(0, dot)];
  if (!fn) throw new Error(`unsupported filter ${col}=${expr}`);
  return fn(row[col], expr.slice(dot + 1));
};

function filtered(table, params) {
  let rows = tables[table];
  let limit = Infinity;
  const orders = [];
  for (const [key, value] of params) {
    if (key === "select" || key === "on_conflict" || key === "columns") continue;
    if (key === "limit") limit = Number(value);
    else if (key === "order") orders.push(...value.split(","));
    else if (key === "or") {
      const parts = value.slice(1, -1).split(",");
      rows = rows.filter((r) => parts.some((p) => test(r, p.split(".")[0], p.slice(p.indexOf(".") + 1))));
    } else rows = rows.filter((r) => test(r, key, value));
  }
  rows = [...rows];
  for (const order of orders.reverse()) {
    const [col, dir] = order.split(".");
    rows.sort((a, b) => (a[col] > b[col] ? 1 : a[col] < b[col] ? -1 : 0) * (dir === "desc" ? -1 : 1));
  }
  return rows.slice(0, limit);
}

http
  .createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      const url = new URL(req.url, "http://mock");
      const table = url.pathname.replace("/rest/v1/", "");
      const send = (status, body) => {
        res.writeHead(status, { "Content-Type": "application/json" });
        res.end(body === undefined ? "" : JSON.stringify(body));
      };
      try {
        if (!tables[table]) return send(404, { message: `no table ${table}` });
        const single = String(req.headers.accept || "").includes("vnd.pgrst.object");
        let rows;
        if (req.method === "GET" || req.method === "HEAD") rows = filtered(table, url.searchParams);
        else if (req.method === "POST") {
          const keys = (url.searchParams.get("on_conflict") || "").split(",").filter(Boolean);
          rows = [].concat(JSON.parse(raw)).map((input) => {
            const old = keys.length && tables[table].find((r) => keys.every((k) => r[k] === input[k]));
            if (old) return Object.assign(old, input);
            const row = { id: `${table}-${tables[table].length + 1}`, status: "requested", ...input };
            tables[table].push(row);
            return row;
          });
        } else if (req.method === "PATCH") {
          rows = filtered(table, url.searchParams).map((r) => Object.assign(r, JSON.parse(raw)));
        } else return send(405, { message: "method" });
        if (table === "event_rsvps" && req.method === "POST") {
          // Keep the embedded copy on each event in step with the table.
          for (const r of rows) {
            const list = events.find((e) => e.id === r.event_id)?.event_rsvps;
            const mine = list?.find((x) => x.user_id === r.user_id);
            if (mine) mine.status = r.status;
            else list?.push({ event_id: r.event_id, user_id: r.user_id, status: r.status });
          }
        }
        const status = req.method === "POST" ? 201 : 200;
        if (!single) return send(status, rows);
        if (rows.length === 1) return send(status, rows[0]);
        return send(406, { code: "PGRST116", details: `The result contains ${rows.length} rows`, message: "JSON object requested, multiple (or no) rows returned" });
      } catch (error) {
        console.error(error.message);
        send(400, { message: error.message });
      }
    });
  })
  .listen(PORT, "127.0.0.1", () => console.log(`mock supabase on ${PORT}`));
