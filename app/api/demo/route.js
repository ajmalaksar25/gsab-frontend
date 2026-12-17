// Write API for the /demo Team Directory. Reads never come through here — the browser
// reads the public sheet directly with gsab-js. POST = add, PATCH = edit, DELETE = remove,
// PUT = reset to the seed rows. Everything is capped + rate-limited: it's a shared toy.
import { teamDb, rateLimited, clientIp, MAX_ROWS } from "../../../lib/demo.js";
import { createDemoHandlers } from "../../../lib/demo-api.js";

const handlers = createDemoHandlers({ getDb: teamDb, rateLimited, clientIp, maxRows: MAX_ROWS });

export const POST = handlers.POST;
export const PATCH = handlers.PATCH;
export const DELETE = handlers.DELETE;
export const PUT = handlers.PUT;
