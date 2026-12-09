import "server-only";
import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import {
  db,
  fetchGates,
  fetchGateBySlug,
  fetchMembers,
  fetchMyRequests,
  fetchPresence,
  fetchProfileByUserId,
  fetchUpcomingEvents,
  type EventWithMeta,
} from "@/lib/data";
import { GATE_TZ } from "@/lib/datetime";
import { getOrCreatePersonalDoor } from "@/lib/referral-doors";
import { BLOCKING_STATUSES, buildDailyAvailability, fetchVillaClosures } from "@core/availability";
import { config } from "@core/config";
import { fullName, titleCaseName } from "@core/names";
import type { UserRole, VillaRow } from "@core/database.types";

/**
 * Read model for the member iOS app (/api/member/v1/*).
 *
 * Each builder returns only what the matching portal page renders. Rows are
 * never spread into a response: every field is named, so a new database column
 * (operator notes, prices, contact details) stays server-side by default.
 */

export interface PortalMember {
  id: string;
  email: string;
  role: UserRole;
}

const NO_STORE = { "Cache-Control": "private, no-store" };

export function reply(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

/**
 * Same gate as src/app/app/layout.tsx, answered as JSON instead of redirects.
 * The role is read from the database, not the token, so a demotion applies now.
 */
async function resolveMember(): Promise<PortalMember | NextResponse> {
  const session = await getAuthUser();
  // A revoked token yields a session with no id.
  if (!session?.id) return reply({ error: "Unauthorized" }, 401);

  const { data } = await db()
    .from("users")
    .select("id, email, role, password_hash")
    .eq("id", session.id)
    .maybeSingle();
  const row = data as { id: string; email: string; role: UserRole; password_hash: string | null } | null;
  if (!row) return reply({ error: "Unauthorized" }, 401);

  if (!row.password_hash) return reply({ error: "Set a password first", next: "setup-password" }, 403);
  if (!["member", "admin", "operator"].includes(row.role)) {
    return reply({ error: "Membership pending", next: "enter" }, 403);
  }
  if (row.role === "member") {
    const profile = await fetchProfileByUserId(row.id);
    if (!profile?.onboarding_completed) {
      return reply({ error: "Finish onboarding first", next: "onboarding" }, 403);
    }
  }
  return { id: row.id, email: row.email, role: row.role };
}

export async function memberRead<T>(
  build: (member: PortalMember) => Promise<T | null>
): Promise<NextResponse> {
  try {
    const member = await resolveMember();
    if (member instanceof NextResponse) return member;
    const body = await build(member);
    return body === null ? reply({ error: "Not found" }, 404) : reply(body);
  } catch (error) {
    console.error("Member API error:", error);
    return reply({ error: "Something went wrong" }, 500);
  }
}

const isoDay = (offsetDays = 0) =>
  new Date(Date.now() + offsetDays * 86400_000).toISOString().slice(0, 10);

const gateCard = (g: VillaRow) => ({
  slug: g.slug,
  name: g.name,
  status: g.status,
  tagline: g.tagline,
  location: g.location,
  region: g.region,
  heroImage: g.hero_image,
});

const goingCount = (ev: EventWithMeta) => ev.event_rsvps.filter((r) => r.status === "going").length;

const eventCard = (ev: EventWithMeta) => ({
  id: ev.id,
  slug: ev.slug,
  title: ev.title,
  startAt: ev.start_at,
  image: ev.image,
  audience: ev.audience,
  gateName: ev.villas?.name ?? null,
  going: goingCount(ev),
});

export async function homeView(member: PortalMember) {
  const [profile, gates, events, requests] = await Promise.all([
    fetchProfileByUserId(member.id),
    fetchGates(),
    fetchUpcomingEvents(6),
    fetchMyRequests(member.id),
  ]);
  const live = gates.find((g) => g.status === "published");
  const today = isoDay();
  const next = requests.find(
    (r) => r.check_out >= today && !["cancelled", "completed", "inquiry"].includes(r.status)
  );
  const firstName = titleCaseName(profile?.first_name || member.email.split("@")[0]);
  return {
    timeZone: GATE_TZ,
    me: {
      id: member.id,
      firstName,
      name: (profile && fullName(profile.first_name, profile.last_name)) || firstName,
      avatarUrl: profile?.avatar_url ?? null,
      isHost: member.role !== "member",
    },
    gate: live ? gateCard(live) : null,
    nextWindow: next
      ? {
          gateName: next.villas?.name ?? null,
          roomName: next.rooms?.name ?? null,
          from: next.check_in,
          to: next.check_out,
          status: next.status,
          companionName: next.companion_name ? titleCaseName(next.companion_name) : null,
        }
      : null,
    events: events.map(eventCard),
  };
}

export async function gatesView() {
  const gates = await fetchGates();
  return {
    gates: gates.filter((g) => g.status === "published" || g.status === "coming_soon").map(gateCard),
  };
}

export async function gateView(slug: string) {
  const gate = await fetchGateBySlug(slug);
  if (!gate || (gate.status !== "published" && gate.status !== "coming_soon")) return null;
  if (gate.status === "coming_soon") {
    return { timeZone: GATE_TZ, gate: gateCard(gate), story: null, amenities: [], images: [], rooms: [], arrivals: [], events: [] };
  }

  const [presence, allEvents] = await Promise.all([
    fetchPresence(gate.id, isoDay(), isoDay(60)),
    fetchUpcomingEvents(10),
  ]);
  const arrivals = await Promise.all(
    presence.slice(0, 6).map(async (p) => {
      if (!p.users) return null;
      const profile = await fetchProfileByUserId(p.users.id);
      if (!profile) return null;
      return {
        // First name and last initial, as on the website.
        name: `${titleCaseName(profile.first_name)} ${profile.last_name.charAt(0).toUpperCase()}.`,
        from: p.check_in,
        to: p.check_out,
      };
    })
  );

  return {
    timeZone: GATE_TZ,
    gate: gateCard(gate),
    story: gate.story,
    amenities: gate.amenities,
    images: gate.images,
    rooms: [...gate.rooms]
      .sort((a, b) => b.base_price_per_night - a.base_price_per_night)
      .map((r) => ({
        id: r.id,
        slug: r.slug,
        name: r.name,
        bedType: r.bed_type,
        maxGuests: r.max_guests,
        image: r.images[0] ?? null,
      })),
    arrivals: arrivals.filter((a) => a !== null),
    events: allEvents.filter((e) => e.villa_id === gate.id).slice(0, 4).map(eventCard),
  };
}

export async function calendarView(member: PortalMember) {
  const gates = await fetchGates();
  const live = gates.find((g) => g.status === "published");
  const from = isoDay();
  const horizon = isoDay(90);

  const [events, presence, rooms, bookings, blocks, closures] = await Promise.all([
    fetchUpcomingEvents(30),
    live ? fetchPresence(live.id, from, horizon) : Promise.resolve([]),
    live
      ? db().from("rooms").select("id").eq("villa_id", live.id).then((r) => r.data || [])
      : Promise.resolve([]),
    live
      ? db()
          .from("bookings")
          .select("room_id, check_in, check_out, status")
          .eq("villa_id", live.id)
          .in("status", BLOCKING_STATUSES)
          .lt("check_in", horizon)
          .gt("check_out", from)
          .then((r) => r.data || [])
      : Promise.resolve([]),
    db()
      .from("availability_blocks")
      .select("room_id, date, status")
      .neq("status", "available")
      .gte("date", from)
      .lt("date", horizon)
      .then((r) => r.data || []),
    live ? fetchVillaClosures(db(), live.id, from, horizon) : Promise.resolve([]),
  ]);

  const userIds = new Set<string>();
  for (const ev of events) for (const r of ev.event_rsvps) userIds.add(r.user_id);
  for (const p of presence) if (p.users) userIds.add(p.users.id);
  const { data: profileRows } = userIds.size
    ? await db()
        .from("profiles")
        .select("user_id, first_name, last_name, headline")
        .in("user_id", Array.from(userIds))
    : { data: [] };
  const people = new Map(
    (profileRows || []).map((p) => [
      p.user_id,
      { name: fullName(p.first_name, p.last_name), headline: p.headline as string | null },
    ])
  );
  const free = live ? buildDailyAvailability(rooms, from, horizon, bookings, blocks, closures) : {};

  return {
    timeZone: GATE_TZ,
    gate: live ? { slug: live.slug, name: live.name } : null,
    totalRooms: rooms.length,
    fullDays: Object.entries(free).filter(([, n]) => n === 0).map(([day]) => day),
    events: events.map((ev) => ({
      ...eventCard(ev),
      description: ev.description,
      type: ev.event_type,
      endAt: ev.end_at,
      capacity: ev.capacity,
      myRsvp: ev.event_rsvps.find((r) => r.user_id === member.id)?.status ?? null,
      attendees: ev.event_rsvps
        .filter((r) => r.status === "going")
        .map((r) => ({
          userId: r.user_id,
          name: people.get(r.user_id)?.name || "A member",
          headline: people.get(r.user_id)?.headline ?? null,
        })),
    })),
    presence: presence.map((p) => ({
      from: p.check_in,
      to: p.check_out,
      name: (p.users && people.get(p.users.id)?.name) || "A member",
      userId: p.users?.id ?? null,
      withCompanion: !!p.companion_name,
    })),
  };
}

export async function membersView() {
  const members = await fetchMembers();
  return {
    members: members.map((m) => ({
      userId: m.user_id,
      name: fullName(m.first_name, m.last_name),
      avatarUrl: m.avatar_url,
      headline:
        m.headline?.trim() ||
        (m.bio || "").split("\n").map((l) => l.trim()).find(Boolean) ||
        null,
      location: m.location,
      isHost: m.users?.role !== "member",
    })),
  };
}

export async function memberView(viewer: PortalMember, id: string) {
  const [profile, { data: target }] = await Promise.all([
    fetchProfileByUserId(id),
    db().from("users").select("role").eq("id", id).maybeSingle(),
  ]);
  const role = (target as { role: UserRole } | null)?.role;
  // Stricter than the web page: funnel leads are not in the directory, so they
  // cannot be opened by id either.
  if (!profile || profile.visibility === "hidden" || !role || role === "lead") return null;

  const isSelf = viewer.id === id;
  const [{ data: stays }, { data: rsvps }, { data: intro }] = await Promise.all([
    db()
      .from("bookings")
      .select("check_in, check_out, villas(name)")
      .eq("user_id", id)
      .in("status", [...BLOCKING_STATUSES, "completed"])
      .order("check_in", { ascending: false })
      .limit(4),
    db()
      .from("event_rsvps")
      .select("status, events(title, start_at)")
      .eq("user_id", id)
      .eq("status", "going")
      .limit(6),
    isSelf
      ? Promise.resolve({ data: null })
      : db()
          .from("intro_requests")
          .select("id, status")
          .eq("from_user", viewer.id)
          .eq("to_user", id)
          .maybeSingle(),
  ]);

  return {
    userId: id,
    isSelf,
    firstName: titleCaseName(profile.first_name),
    name: fullName(profile.first_name, profile.last_name),
    avatarUrl: profile.avatar_url,
    headline: profile.headline,
    location: profile.location,
    bio: profile.bio,
    contribution: profile.contribution,
    stays: ((stays || []) as unknown as { check_in: string; check_out: string; villas: { name: string } | null }[]).map(
      (s) => ({ gateName: s.villas?.name ?? null, from: s.check_in, to: s.check_out })
    ),
    experiences: ((rsvps || []) as unknown as { events: { title: string; start_at: string } | null }[]).flatMap((r) =>
      r.events ? [{ title: r.events.title, startAt: r.events.start_at }] : []
    ),
    introStatus: (intro as { status: string } | null)?.status ?? null,
  };
}

/** The signed-in member's own record, including the private fields they edit. */
export async function profileView(member: PortalMember) {
  const [profile, door] = await Promise.all([
    fetchProfileByUserId(member.id),
    getOrCreatePersonalDoor(member.id),
  ]);
  return {
    email: member.email,
    avatarUrl: profile?.avatar_url ?? null,
    inviteUrl: door ? `${config.baseUrl.replace(/\/$/, "")}/r/${door.code}` : null,
    fields: {
      firstName: profile?.first_name || "",
      lastName: profile?.last_name || "",
      headline: profile?.headline || "",
      location: profile?.location || "",
      bio: profile?.bio || "",
      contribution: profile?.contribution || "",
      allergies: profile?.allergies || "",
      dietary: profile?.dietary || "",
      birthday: profile?.birthday || "",
      phone: profile?.phone || "",
      whatsapp: profile?.whatsapp || "",
    },
  };
}
