// Run against `next start` pointed at mock-supabase.mjs:
//   APP_URL=http://localhost:3311 node --test scripts/member-api/smoke.test.mjs
import test from "node:test";
import assert from "node:assert/strict";

const APP = process.env.APP_URL || "http://localhost:3311";
const PASSWORD = "fixture-only-password";
if (!/^http:\/\/(localhost|127\.0\.0\.1):/.test(APP)) throw new Error("local servers only");

const jar = (res, into) => {
  for (const c of res.headers.getSetCookie()) {
    const [pair] = c.split(";");
    into.set(pair.slice(0, pair.indexOf("=")), pair.slice(pair.indexOf("=") + 1));
  }
};
const header = (cookies) => [...cookies].map(([k, v]) => `${k}=${v}`).join("; ");

async function signIn(email, password = PASSWORD) {
  const cookies = new Map();
  const csrfRes = await fetch(`${APP}/api/auth/csrf`);
  jar(csrfRes, cookies);
  const { csrfToken } = await csrfRes.json();
  const res = await fetch(`${APP}/api/auth/callback/credentials`, {
    method: "POST",
    redirect: "manual",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: header(cookies) },
    body: new URLSearchParams({ csrfToken, email, password, json: "true" }),
  });
  jar(res, cookies);
  return { cookies, signedIn: cookies.has("next-auth.session-token") };
}

const get = async (path, session) => {
  const res = await fetch(`${APP}/api/member/v1/${path}`, {
    headers: session ? { Cookie: header(session.cookies) } : {},
  });
  const text = await res.text();
  return { status: res.status, cache: res.headers.get("cache-control"), text, body: JSON.parse(text) };
};

const PATHS = ["home", "gates", "gates/roca", "calendar", "members", "members/u-bo", "profile"];

test("every endpoint refuses a visitor who is not signed in", async () => {
  for (const path of PATHS) assert.equal((await get(path)).status, 401, path);
});

test("a wrong password gets no session", async () => {
  assert.equal((await signIn("ana@example.test", "nope")).signedIn, false);
});

test("a forged session cookie is refused", async () => {
  const forged = { cookies: new Map([["next-auth.session-token", "not-a-real-token"]]) };
  assert.equal((await get("home", forged)).status, 401);
});

test("leads, un-onboarded members and password-less accounts are sent to the website", async () => {
  for (const [email, next] of [["lead@example.test", "enter"], ["new@example.test", "onboarding"]]) {
    const session = await signIn(email);
    for (const path of PATHS) {
      const res = await get(path, session);
      assert.equal(res.status, 403, `${email} ${path}`);
      assert.equal(res.body.next, next);
    }
  }
  assert.equal((await signIn("nopass@example.test")).signedIn, false);
});

test("a member reads every screen, uncached, without private data of anyone else", async () => {
  const session = await signIn("ana@example.test");
  assert.ok(session.signedIn);
  for (const path of PATHS) {
    const res = await get(path, session);
    assert.equal(res.status, 200, `${path} ${res.text.slice(0, 200)}`);
    assert.equal(res.cache, "private, no-store", path);
    // Only the member's own profile screen may carry their own private fields.
    const text = path === "profile" ? res.text.replace(/SECRET-(allergy|diet|phone|wa)-u-ana/g, "own") : res.text;
    assert.doesNotMatch(text, /SECRET|password_hash|\$2[aby]\$|987654|876543|55555555|99887|stripe|hard_capacity/, path);
    assert.doesNotMatch(path === "profile" ? text.replace("ana@example.test", "own") : text, /@example\.test/, path);
  }
});

test("screens carry the expected content", async () => {
  const session = await signIn("ana@example.test");
  const home = (await get("home", session)).body;
  assert.equal(home.me.firstName, "Ana");
  assert.equal(home.nextWindow.status, "confirmed");
  assert.equal(home.events.length, 3);
  assert.deepEqual((await get("gates", session)).body.gates.map((g) => g.slug), ["roca", "comporta"]);
  const gate = (await get("gates/roca", session)).body;
  assert.deepEqual(gate.rooms.map((r) => r.slug), ["sea", "garden"]);
  assert.deepEqual(gate.arrivals.map((a) => a.name).sort(), ["Ana M.", "Bo O."]);
  const names = (await get("members", session)).body.members.map((m) => m.name);
  assert.deepEqual(names.sort(), ["Ana Marlow", "Bo Okafor", "Nia Park", "Noa Berg", "Sol Reyes"]);
  const calendar = (await get("calendar", session)).body;
  assert.equal(calendar.events[1].myRsvp, "going");
  assert.equal(calendar.totalRooms, 2);
});

test("hidden profiles, leads, drafts and unknown ids are not found", async () => {
  const session = await signIn("ana@example.test");
  for (const path of ["members/u-hidden", "members/u-lead", "members/nobody", "gates/draft-house", "gates/nowhere"]) {
    assert.equal((await get(path, session)).status, 404, path);
  }
});

const MOCK = `http://127.0.0.1:${process.env.MOCK_PORT || 54371}`;
const patchUser = (id, change) =>
  fetch(`${MOCK}/rest/v1/users?id=eq.${id}`, { method: "PATCH", body: JSON.stringify(change) });

test("a demotion or a revoked session applies on the next request", async () => {
  const session = await signIn("bo@example.test");
  assert.equal((await get("home", session)).status, 200);
  await patchUser("u-bo", { role: "lead" });
  assert.equal((await get("home", session)).status, 403);
  await patchUser("u-bo", { role: "member", token_version: 2 });
  assert.equal((await get("home", session)).status, 401);
  await patchUser("u-bo", { token_version: 1 });
});
