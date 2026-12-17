import assert from "node:assert/strict";
import test from "node:test";

import { registerTestLoader } from "./helpers/register-test-loader.mjs";

registerTestLoader();
const { createDemoHandlers } = await import("../lib/demo-api.js");
const { SEED_ROWS } = await import("../lib/demo-shared.js");

function mockDb(initialRows = []) {
  const rows = [...initialRows];
  const calls = [];
  return {
    calls,
    async read() {
      calls.push(["read"]);
      return rows;
    },
    async insert(row) {
      calls.push(["insert", row]);
      rows.push(row);
    },
    async update(filters, fields) {
      calls.push(["update", filters, fields]);
      return 1;
    },
    async delete(filters) {
      calls.push(["delete", filters]);
      if (filters && typeof filters.id === "object") return rows.length;
      return 1;
    },
    async bulkInsert(records) {
      calls.push(["bulkInsert", records]);
      rows.push(...records);
      return records.length;
    },
  };
}

function harness(db, { factoryOptions = {}, limited = false } = {}) {
  const rateCalls = [];
  const handlers = createDemoHandlers({
    getDb: async () => db,
    clientIp: () => "203.0.113.50",
    rateLimited: (ip, max) => {
      rateCalls.push({ ip, max });
      return limited;
    },
    ...factoryOptions,
  });
  return { handlers, rateCalls };
}

function demoRequest(method, body, headers = {}) {
  const init = {
    method,
    headers: {
      origin: "https://gsab.ajmalaksar.com",
      ...headers,
    },
  };
  if (body !== undefined) {
    init.headers["content-type"] = "application/json";
    init.body = typeof body === "string" ? body : JSON.stringify(body);
  }
  return new Request("https://gsab.ajmalaksar.com/api/demo", init);
}

test("malformed POST JSON is throttled before parsing and returns 400", async () => {
  const db = mockDb();
  const { handlers, rateCalls } = harness(db);

  const res = await handlers.POST(demoRequest("POST", "{not-json"));
  assert.equal(res.status, 400);
  assert.match((await res.json()).error, /Malformed JSON/);
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.equal(rateCalls.length, 1);
  assert.equal(rateCalls[0].ip, "203.0.113.50:write");
  assert.equal(db.calls.length, 0);
});

test("POST rejects an invalid email and accepts a valid row", async () => {
  const db = mockDb([{ id: 2, name: "Existing", email: "existing@example.com" }]);
  const { handlers, rateCalls } = harness(db);

  const invalid = await handlers.POST(
    demoRequest("POST", { name: "Ada", email: "not-an-email", role: "member" }),
  );
  assert.equal(invalid.status, 400);
  assert.match((await invalid.json()).error, /valid email/);
  assert.equal(rateCalls.length, 1);
  assert.equal(db.calls.length, 0);

  const valid = await handlers.POST(
    demoRequest("POST", { name: "Ada", email: "ada@example.com", role: "member" }),
  );
  assert.equal(valid.status, 201);
  assert.equal(valid.headers.get("cache-control"), "no-store");
  const body = await valid.json();
  assert.equal(body.row.id, 3);
  assert.equal(body.row.email, "ada@example.com");
  assert.deepEqual(db.calls[0], ["read"]);
  assert.deepEqual(db.calls[1], ["insert", body.row]);
});

test("PATCH validation errors stay 400 rather than becoming a sheet error", async () => {
  const db = mockDb();
  const { handlers } = harness(db);

  const res = await handlers.PATCH(demoRequest("PATCH", { id: 1, role: "owner" }));
  assert.equal(res.status, 400);
  assert.match((await res.json()).error, /role must be/);
  assert.equal(db.calls.length, 0);
});

test("DELETE catches its own validation response and does not map it to 502", async () => {
  const db = mockDb();
  const { handlers, rateCalls } = harness(db);

  const res = await handlers.DELETE(demoRequest("DELETE", []));
  assert.equal(res.status, 400);
  assert.match((await res.json()).error, /JSON object/);
  assert.equal(rateCalls.length, 1);
  assert.equal(db.calls.length, 0);
});

test("mutations reject a cross-origin browser request before touching rate limits or the sheet", async () => {
  const db = mockDb();
  const { handlers, rateCalls } = harness(db);

  const res = await handlers.POST(
    demoRequest("POST", { name: "Ada", email: "ada@example.com" }, { origin: "https://evil.example" }),
  );
  assert.equal(res.status, 403);
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.equal(rateCalls.length, 0);
  assert.equal(db.calls.length, 0);
});


test("a cross-origin Referer is rejected when Origin is absent", async () => {
  const db = mockDb();
  const { handlers, rateCalls } = harness(db);
  const request = new Request("https://gsab.ajmalaksar.com/api/demo", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      referer: "https://evil.example/attack",
    },
    body: JSON.stringify({ name: "Ada", email: "ada@example.com" }),
  });

  const res = await handlers.POST(request);
  assert.equal(res.status, 403);
  assert.equal(rateCalls.length, 0);
  assert.equal(db.calls.length, 0);
});

test("gsab errors map to honest statuses and demo responses are never cached", async () => {
  const cases = [
    ["DemoConfigError", 503],
    ["ValidationError", 400],
    ["DuplicateKeyError", 409],
    ["QuotaExceededError", 429],
    ["Error", 502],
  ];

  const consoleError = console.error;
  console.error = () => {};
  try {
    for (const [name, status] of cases) {
      const error = new Error("sheet failed");
      error.name = name;
      const db = {
        read: async () => [],
        insert: async () => {
          throw error;
        },
      };
      const handlers = createDemoHandlers({
        getDb: async () => db,
        rateLimited: () => false,
        clientIp: () => "test",
      });
      const response = await handlers.POST(
        demoRequest("POST", { name: "Ada Lovelace", email: "ada@example.com", role: "admin" }),
      );
      assert.equal(response.status, status);
      assert.equal(response.headers.get("cache-control"), "no-store");
    }
  } finally {
    console.error = consoleError;
  }

  const malformed = createDemoHandlers({
    getDb: async () => mockDb(),
    rateLimited: () => false,
    clientIp: () => "test",
  });
  const malformedResponse = await malformed.POST(demoRequest("POST", "{"));
  assert.equal(malformedResponse.headers.get("cache-control"), "no-store");
});

test("PUT uses its own stricter reset bucket while writes use the write bucket", async () => {
  const db = mockDb();
  const { handlers, rateCalls } = harness(db, { factoryOptions: { resetCooldownMs: 0 } });

  await handlers.PUT(demoRequest("PUT"));
  await handlers.POST(demoRequest("POST", { name: "Ada", email: "ada@example.com" }));
  assert.deepEqual(
    rateCalls.map((call) => ({ ip: call.ip, max: call.max })),
    [
      { ip: "203.0.113.50:reset", max: 3 },
      { ip: "203.0.113.50:write", max: 15 },
    ],
  );
});

test("PUT resets with one multi-row delete call including negative IDs, handles an empty sheet, and enforces cooldown", async () => {
  const db = mockDb([{ id: -1, name: "Neg", email: "neg@example.com" }]);
  const { handlers } = harness(db);

  const first = await handlers.PUT(demoRequest("PUT"));
  assert.equal(first.status, 200);
  assert.equal(first.headers.get("cache-control"), "no-store");
  assert.deepEqual(await first.json(), { reset: true, rows: SEED_ROWS.length });

  const deleteCalls = db.calls.filter(([name]) => name === "delete");
  assert.equal(deleteCalls.length, 1);
  assert.deepEqual(deleteCalls[0][1], { id: { $ne: null } });
  assert.equal(db.calls.filter(([name]) => name === "read").length, 0);
  assert.deepEqual(db.calls.filter(([name]) => name === "bulkInsert")[0][1], SEED_ROWS);

  const second = await handlers.PUT(demoRequest("PUT"));
  assert.equal(second.status, 429);
  assert.match((await second.json()).error, /just reset/);
  assert.equal(db.calls.filter(([name]) => name === "delete").length, 1);
});

test("the route module wires the four mutating method handlers", async () => {
  const route = await import("../app/api/demo/route.js");
  for (const method of ["POST", "PATCH", "DELETE", "PUT"]) {
    assert.equal(typeof route[method], "function");
  }
});
