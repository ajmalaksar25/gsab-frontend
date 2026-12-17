// Server-side wiring for the live demo (/demo): a real Google Sheet driven by gsab-js.
// Reads are public and happen in the browser; only writes come through here.
import "server-only";
import { connect } from "gsab-js";
import { DEMO_SHEET_ID, SEED_ROWS } from "./demo-shared.js";

export { SEED_ROWS };

export const TEAM_SCHEMA = {
  name: "team",
  fields: {
    id: { type: "integer", primaryKey: true },
    name: { type: "string", required: true, maxLength: 60 },
    email: { type: "string", required: true, maxLength: 80 },
    role: { type: "string", default: "member" },
    status: { type: "string", default: "active" },
  },
};

/** Demo guardrails: the sheet is a shared public toy. */
export const MAX_ROWS = 30;

/** Credentials for writes — the recipe from the gsab-js README, verbatim. Deployed: the
 *  GSAB_CREDENTIALS env var (or the GSAB_* trio) printed by `npx gsab-js env` — drive.file
 *  scope, so it can only touch sheets gsab created. Locally: fall back to the gsab CLI's
 *  cached login via loopbackAuth(), so `npm run dev` needs no .env at all. */
async function credentials() {
  const { refreshTokenAuth } = await import("gsab-js/node");
  if (process.env.GSAB_CREDENTIALS || process.env.GSAB_REFRESH_TOKEN) return refreshTokenAuth();
  if (process.env.VERCEL) {
    // Deployed without write credentials: fail with something a visitor can understand.
    throw Object.assign(new Error("Demo writes aren't configured on this deployment yet — reads are still live."), {
      name: "DemoConfigError",
    });
  }
  const { loopbackAuth } = await import("gsab-js/node");
  return loopbackAuth();
}

let db;
/** The authed SheetManager for the demo sheet (memoized per server instance). */
export async function teamDb() {
  db ??= connect({ spreadsheetId: DEMO_SHEET_ID, auth: await credentials() }).sheet(TEAM_SCHEMA);
  return db;
}

// -- tiny per-IP rate limit (in-memory; per serverless instance, good enough for a demo) --
const MAX_TRACKED_IPS = 5_000;

function lastHeaderIp(value) {
  const parts = value?.split(",").map((part) => part.trim()).filter(Boolean);
  return parts?.at(-1) || null;
}

/** Best-effort client key for limiting. x-real-ip is set by the platform and is preferred:
 *  the leftmost x-forwarded-for entry is client-controlled, so never trust it on its own. */
export function clientIp(headers) {
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 80);
  const vercelIp = lastHeaderIp(headers.get("x-vercel-forwarded-for"));
  if (vercelIp) return vercelIp.slice(0, 80);
  const forwardedIp = lastHeaderIp(headers.get("x-forwarded-for"));
  if (forwardedIp) return forwardedIp.slice(0, 80);
  return "local";
}

/** Sliding-window in-memory limiter. Expired keys are evicted on every pass, and the map is
 *  capped as a backstop so a spray of spoofed addresses cannot grow memory without bound.
 *  The factory form keeps tests isolated; the exported function below is the process-wide
 *  limiter the demo route uses. */
export function createRateLimiter({ maxTrackedIps = MAX_TRACKED_IPS } = {}) {
  const hits = new Map();

  function evictExpired(now) {
    for (const [key, entry] of hits) {
      entry.times = entry.times.filter((t) => now - t < entry.windowMs);
      if (!entry.times.length) hits.delete(key);
    }
  }

  function rateLimited(ip, max = 15, windowMs = 60_000, now = Date.now()) {
    evictExpired(now);
    const entry = hits.get(ip) ?? { times: [], windowMs };
    entry.windowMs = windowMs;
    entry.times = entry.times.filter((t) => now - t < windowMs);
    entry.times.push(now);
    // Reinsert the active key so the size cap evicts genuinely old keys, not a hot key
    // whose first insertion happens to sit at the front of Map iteration order.
    hits.delete(ip);
    hits.set(ip, entry);

    if (hits.size > maxTrackedIps) {
      evictExpired(now);
      while (hits.size > maxTrackedIps) hits.delete(hits.keys().next().value);
    }

    return entry.times.length > max;
  }

  return {
    rateLimited,
    size: () => hits.size,
  };
}

const processLimiter = createRateLimiter();

export function rateLimited(ip, max = 15, windowMs = 60_000, now = Date.now()) {
  return processLimiter.rateLimited(ip, max, windowMs, now);
}
