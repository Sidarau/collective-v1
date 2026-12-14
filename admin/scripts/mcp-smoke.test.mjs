// Guards against MCP requests that hold a function open until maxDuration
// (billed in full, surfaced only as a 504). Runs against the production build:
//   npm run build && npm run test:mcp
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";

const PORT = process.env.MCP_SMOKE_PORT || "3391";
const APP = `http://127.0.0.1:${PORT}`;
const TOKEN = "mcp-smoke-token-0123456789";
const FAST_MS = 2_000;

let server;

before(async () => {
  server = spawn("npx", ["next", "start", "--port", PORT, "--hostname", "127.0.0.1"], {
    cwd: new URL("..", import.meta.url),
    env: { ...process.env, AGENT_API_TOKEN: TOKEN },
    stdio: "ignore",
    detached: true,
  });
  for (let i = 0; i < 60; i++) {
    try {
      await fetch(`${APP}/login`, { signal: AbortSignal.timeout(1_000) });
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  throw new Error("next start did not come up");
});

after(() => {
  if (server?.pid) process.kill(-server.pid, "SIGTERM");
});

const auth = { Authorization: `Bearer ${TOKEN}` };
const rpcHeaders = { ...auth, "Content-Type": "application/json", Accept: "application/json, text/event-stream" };

async function timed(path, init = {}) {
  const started = Date.now();
  const res = await fetch(`${APP}${path}`, { ...init, signal: AbortSignal.timeout(10_000) });
  const text = await res.text();
  return { status: res.status, text, ms: Date.now() - started, allow: res.headers.get("allow") };
}

for (const method of ["HEAD", "GET", "DELETE"]) {
  test(`${method} /api/mcp answers 405 immediately`, async () => {
    const res = await timed("/api/mcp", { method, headers: auth });
    assert.equal(res.status, 405);
    assert.equal(res.allow, "POST");
    assert.ok(res.ms < FAST_MS, `${method} took ${res.ms}ms`);
  });
}

test("POST with an unparseable body answers 400 immediately", async () => {
  const res = await timed("/api/mcp", { method: "POST", headers: rpcHeaders, body: "{not json" });
  assert.equal(res.status, 400);
  assert.ok(res.ms < FAST_MS, `took ${res.ms}ms`);
});

test("POST with an empty body answers 400 immediately", async () => {
  const res = await timed("/api/mcp", { method: "POST", headers: rpcHeaders });
  assert.equal(res.status, 400);
  assert.ok(res.ms < FAST_MS, `took ${res.ms}ms`);
});

test("legacy SSE endpoints are closed, not held open", async () => {
  for (const [path, method] of [["/api/sse", "GET"], ["/api/sse", "POST"], ["/api/message", "POST"]]) {
    const res = await timed(path, { method, headers: rpcHeaders, body: method === "POST" ? "{}" : undefined });
    assert.ok([404, 405].includes(res.status), `${method} ${path} → ${res.status}`);
    assert.ok(res.ms < FAST_MS, `${method} ${path} took ${res.ms}ms`);
  }
});

test("POST without a token is refused", async () => {
  const res = await timed("/api/mcp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
  });
  assert.equal(res.status, 401);
});

test("a real MCP session still works: initialize, then tools/list", async () => {
  const init = await timed("/api/mcp", {
    method: "POST",
    headers: rpcHeaders,
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "smoke", version: "0" } },
    }),
  });
  assert.equal(init.status, 200, init.text);
  assert.match(init.text, /"serverInfo"/);

  const list = await timed("/api/mcp", {
    method: "POST",
    headers: rpcHeaders,
    body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
  });
  assert.equal(list.status, 200, list.text);
  assert.match(list.text, /"kb_tree"/);
  assert.match(list.text, /"operations_report"/);
});
