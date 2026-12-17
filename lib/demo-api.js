// Request validation and handler logic for /api/demo. Kept dependency-injected so the
// route stays thin and the behavior can be tested with a mocked gsab-js SheetManager.
import { NextResponse } from "next/server";
import { ROLES, SEED_ROWS, STATUSES } from "./demo-shared.js";

export const RESET_COOLDOWN_MS = 10_000;
export const WRITE_RATE_MAX = 15;
export const RESET_RATE_MAX = 3;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PRODUCTION_HOSTS = new Set(["gsab.ajmalaksar.com", "www.gsab.ajmalaksar.com"]);

function json(body, init) {
  const response = NextResponse.json(body, init);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export function bad(message, status = 400) {
  return json({ error: message }, { status });
}

/** Map a gsab error to an honest HTTP response (the messages are already end-user friendly). */
function fromGsab(e) {
  const name = e?.name ?? "";
  if (name === "DemoConfigError") return bad(e.message, 503);
  if (name === "ValidationError") return bad(e.message, 400);
  if (name === "DuplicateKeyError") return bad(e.message, 409);
  if (name === "QuotaExceededError") return bad(e.message, 429);
  console.error("demo API:", e);
  return bad(e?.message ?? "Sheet write failed.", 502);
}

function errorResponse(e) {
  return e instanceof NextResponse ? e : fromGsab(e);
}

async function readJson(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    throw bad("Malformed JSON body.");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) throw bad("A JSON object body is required.");
  return body;
}

function hostFrom(value) {
  if (!value) return null;
  try {
    return new URL(value).host.toLowerCase();
  } catch {
    return /^[a-z0-9.-]+(?::\d+)?$/i.test(value) ? value.toLowerCase() : null;
  }
}

function requestHost(request) {
  const forwarded = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  if (forwarded) return forwarded.toLowerCase();
  const host = request.headers.get("host")?.trim();
  if (host) return host.toLowerCase();
  try {
    return new URL(request.url).host.toLowerCase();
  } catch {
    return "";
  }
}

function productionAllowedHosts() {
  const hosts = new Set(PRODUCTION_HOSTS);
  for (const value of process.env.DEMO_ALLOWED_HOSTS?.split(",") ?? []) {
    const host = hostFrom(value.trim());
    if (host) hosts.add(host);
  }
  return hosts;
}

/** Browser mutation guard: when Origin (or, failing that, Referer) is present, it must be
 *  this deployment's own host. In production, the canonical demo hostnames and an explicit
 *  DEMO_ALLOWED_HOSTS comma-list are also accepted for alias/custom-domain deployments. */
function sameOriginAllowed(request) {
  const presented = request.headers.get("origin") || request.headers.get("referer");
  if (!presented) return true;
  const sourceHost = hostFrom(presented);
  if (!sourceHost) return false;
  if (sourceHost === requestHost(request)) return true;
  if (process.env.NODE_ENV !== "production") return false;
  return productionAllowedHosts().has(sourceHost);
}

function integerId(value) {
  if (typeof value !== "number" && typeof value !== "string") return NaN;
  if (typeof value === "string" && !value.trim()) return NaN;
  return Number(value);
}

export function cleanFields(body) {
  const out = {};
  if (body.name !== undefined) {
    if (typeof body.name !== "string") throw bad("name must be a string.");
    const name = body.name.trim();
    if (!name) throw bad("name cannot be empty.");
    if (name.length > 60) throw bad("name must be 60 characters or fewer.");
    out.name = name;
  }
  if (body.email !== undefined) {
    if (typeof body.email !== "string") throw bad("email must be a string.");
    const email = body.email.trim();
    if (email.length > 80 || !EMAIL_RE.test(email)) {
      throw bad("email must be a valid email address of at most 80 characters.");
    }
    out.email = email;
  }
  if (body.role !== undefined) {
    if (!ROLES.includes(body.role)) throw bad(`role must be one of ${ROLES.join(", ")}`);
    out.role = body.role;
  }
  if (body.status !== undefined) {
    if (!STATUSES.includes(body.status)) throw bad(`status must be one of ${STATUSES.join(", ")}`);
    out.status = body.status;
  }
  return out;
}

export function createDemoHandlers({
  getDb,
  rateLimited,
  clientIp,
  maxRows = 30,
  writeRateMax = WRITE_RATE_MAX,
  resetRateMax = RESET_RATE_MAX,
  resetCooldownMs = RESET_COOLDOWN_MS,
}) {
  let lastResetAt = 0;

  function mutationOriginGuard(request) {
    if (!sameOriginAllowed(request)) return bad("Cross-origin demo writes are not allowed.", 403);
    return null;
  }

  function rateGuard(request, max, bucket = "write") {
    const ip = clientIp(request.headers);
    if (rateLimited(`${ip}:${bucket}`, max)) {
      return bad("Rate limit hit — this is a shared demo, try again in a minute.", 429);
    }
    return null;
  }

  async function POST(request) {
    try {
      const forbidden = mutationOriginGuard(request);
      if (forbidden) return forbidden;
      const limited = rateGuard(request, writeRateMax, "write");
      if (limited) return limited;
      const body = await readJson(request);
      const fields = cleanFields(body);
      if (!fields.name || !fields.email) return bad("name and email are required.");
      const db = await getDb();
      const rows = await db.read();
      if (rows.length >= maxRows) {
        return bad(`Demo cap: ${maxRows} rows. Delete someone (or reset) first.`, 409);
      }
      const id = rows.reduce((m, r) => Math.max(m, Number(r.id) || 0), 0) + 1;
      const row = { id, ...fields };
      await db.insert(row);
      return json({ row }, { status: 201 });
    } catch (e) {
      return errorResponse(e);
    }
  }

  async function PATCH(request) {
    try {
      const forbidden = mutationOriginGuard(request);
      if (forbidden) return forbidden;
      const limited = rateGuard(request, writeRateMax, "write");
      if (limited) return limited;
      const body = await readJson(request);
      const id = integerId(body.id);
      if (!Number.isInteger(id)) return bad("id (integer) is required.");
      const fields = cleanFields(body);
      delete fields.id;
      if (!Object.keys(fields).length) return bad("nothing to update.");
      const db = await getDb();
      const n = await db.update({ id }, fields);
      if (!n) return bad(`No row with id ${id} — someone may have deleted it.`, 404);
      return json({ updated: n });
    } catch (e) {
      return errorResponse(e);
    }
  }

  async function DELETE(request) {
    try {
      const forbidden = mutationOriginGuard(request);
      if (forbidden) return forbidden;
      const limited = rateGuard(request, writeRateMax, "write");
      if (limited) return limited;
      const body = await readJson(request);
      const id = integerId(body.id);
      if (!Number.isInteger(id)) return bad("id (integer) is required.");
      const db = await getDb();
      const n = await db.delete({ id });
      if (!n) return bad(`No row with id ${id} — someone may have deleted it.`, 404);
      return json({ deleted: n });
    } catch (e) {
      return errorResponse(e);
    }
  }

  async function PUT(request) {
    try {
      const forbidden = mutationOriginGuard(request);
      if (forbidden) return forbidden;
      const limited = rateGuard(request, resetRateMax, "reset");
      if (limited) return limited;
      const now = Date.now();
      if (now - lastResetAt < resetCooldownMs) {
        const wait = Math.ceil((resetCooldownMs - (now - lastResetAt)) / 1000);
        return bad(`Demo was just reset — try again in ${wait}s.`, 429);
      }
      lastResetAt = now;
      try {
        const db = await getDb();
        // Match every data row with any id (including negative IDs edited in the sheet) in one batch,
        // without passing an empty {} filter so it stays compatible with stricter gsab-js versions.
        await db.delete({ id: { $ne: null } });
        await db.bulkInsert(SEED_ROWS);
      } catch (e) {
        lastResetAt = 0;
        throw e;
      }
      return json({ reset: true, rows: SEED_ROWS.length });
    } catch (e) {
      return errorResponse(e);
    }
  }

  return { POST, PATCH, DELETE, PUT };
}
