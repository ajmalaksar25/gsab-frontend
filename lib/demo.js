import "server-only";
import { connect } from "gsab-js";
import { DEMO_SHEET_ID } from "./demo-shared.js";

const TEAM_SCHEMA = {
  name: "team",
  fields: {
    id: { type: "integer", primaryKey: true },
    name: { type: "string", required: true, maxLength: 60 },
    email: { type: "string", required: true, maxLength: 80 },
    role: { type: "string", default: "member" },
    status: { type: "string", default: "active" },
  },
};

export const MAX_ROWS = 30;

/** GSAB_CREDENTIALS has the drive.file scope, so it can only touch sheets gsab created or the owner chose. */
async function credentials() {
  const { loopbackAuth, refreshTokenAuth } = await import("gsab-js/node");
  if (process.env.GSAB_CREDENTIALS || process.env.GSAB_REFRESH_TOKEN) return refreshTokenAuth();
  if (process.env.VERCEL) {
    throw Object.assign(new Error("Demo writes aren't configured on this deployment yet — reads are still live."), {
      name: "DemoConfigError",
    });
  }
  // The gsab CLI's saved login on this machine: local writes reach the real public sheet.
  return loopbackAuth();
}

let db;
export async function teamDb() {
  db ??= connect({ spreadsheetId: DEMO_SHEET_ID, auth: await credentials() }).sheet(TEAM_SCHEMA);
  return db;
}

const MAX_TRACKED_IPS = 5_000;

function lastHeaderIp(value) {
  const parts = value?.split(",").map((part) => part.trim()).filter(Boolean);
  return parts?.at(-1) || null;
}

/** x-real-ip is set by the platform and is preferred: the leftmost x-forwarded-for entry is
 *  client-controlled, so never trust it on its own. */
export function clientIp(headers) {
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 80);
  const vercelIp = lastHeaderIp(headers.get("x-vercel-forwarded-for"));
  if (vercelIp) return vercelIp.slice(0, 80);
  const forwardedIp = lastHeaderIp(headers.get("x-forwarded-for"));
  if (forwardedIp) return forwardedIp.slice(0, 80);
  return "local";
}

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
    // Reinserted at the end of the map, so the size cap evicts the oldest addresses first.
    hits.delete(ip);
    hits.set(ip, entry);

    while (hits.size > maxTrackedIps) hits.delete(hits.keys().next().value);

    return entry.times.length > max;
  }

  return {
    rateLimited,
    size: () => hits.size,
  };
}

export const { rateLimited } = createRateLimiter();
