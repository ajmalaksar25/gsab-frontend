---
title: JavaScript / TypeScript client
seoTitle: Read and write Google Sheets in JavaScript and React
order: 12
summary: gsab-js on npm — no-auth browser reads, Node CRUD, a reactive cache, and a React hook.
---

# JavaScript / TypeScript client

`gsab-js` brings GSAB to the JS ecosystem — same ideas as the Python library (schemas,
validation, CRUD, server-side queries, realtime-style watch), shipped as one small package
that runs in the **browser and Node**. TypeScript types included.

```bash
npm install gsab-js
```

> **Core & Edge ready.** `gsab-js` delivers no-auth browser reads and queries, `watch()`,
> the reactive cache, React hooks (`useSheet` + `useQuery`), Node & Edge CRUD, zero-dependency
> Web Crypto auth (`serviceAccountAuth` + `refreshTokenAuth` + `gisAuth`), end-to-end
> TypeScript inference (`defineSchema` + Standard Schema v1), `AccessPolicy`, `bulkUpsert`,
> multi-tab (`addTab` / `ensureTab`), the injection-safe `select()` query builder,
> [native charts](/docs/charts), [encrypted fields](/docs/encryption) and
> [edit-conflict checks](/docs/crud#catch-conflicting-edits).
> `watch()`, `createCache()`, `useSheet()` and `useQuery()` are Experimental — the API may change.
> There's also a bundled
> [agent skill](https://github.com/ajmalaksar25/gsab-js#teach-your-coding-agent) for your
> coding agent, and this page has a [raw-markdown twin](/docs/javascript.md) and lives in
> [llms.txt](/llms.txt) for easy reference.

## Read a public sheet — no auth, no API key

Save this as `index.html`. Run `python -m http.server 3030` in the same folder and open `http://localhost:3030`. Google blocks reads from a local `file:` URL.

```html
<!doctype html>
<html lang="en">
  <meta charset="utf-8">
  <title>GSAB team</title>
  <pre id="team"></pre>
  <script type="module">
    import { connect } from "https://cdn.jsdelivr.net/npm/gsab-js@0.6.0/dist/index.js";

    const db = connect("1BMBNi1bfavrJEeYt_86yuxE-ImBC5-UXyCG-8OqF65g").sheet();
    const rows = await db.read();
    document.querySelector("#team").textContent = JSON.stringify(rows, null, 2);
  </script>
</html>
```

This reads the [demo](/demo) sheet. Anyone with the link can read the whole sheet, so keep private data out of it. The bare import `from "gsab-js"` in the other examples needs Node or a bundler.

To watch for edits, add this inside the same script. A stable, unique `id` lets `watch()` report an edit as an update. Without a key or a schema primary key, it reports a removal and an addition.

```js
for await (const change of db.watch({ key: "id", interval: 2000 })) {
  console.log(change);
}
```

Without a schema, a link to a tab (`#gid=…`) opens that tab, for reads and writes. A plain id, or a
link without a `gid`, opens the first one. With a schema, its name picks the tab.

## Reactive cache

One poller, one in-memory snapshot, granular events — many views can share it instead of each
re-reading the sheet:

```js
import { connect, createCache } from "gsab-js";

const cache = createCache(connect("<url>").sheet(), { key: "id", interval: 2000 });
cache.on("insert", (row) => console.log("added", row));
cache.on("update", (row, prev) => console.log("changed", prev, "→", row));
cache.on("delete", (row) => console.log("removed", row));
await cache.start();   // resolves once the initial snapshot loads
cache.all();           // current rows; also cache.get(key), cache.size, cache.running
```

## React

`useSheet` turns a sheet into live component state:

```jsx
import { connect } from "gsab-js";
import { useSheet } from "gsab-js/react";

const db = connect("<url>").sheet(); // module scope

function Users() {
  const { rows, loading, error } = useSheet(db, { key: "id" });
  if (loading) return <p>Loading…</p>;
  return <ul>{rows.map((r) => <li key={String(r.id)}>{String(r.name)}</li>)}</ul>;
}
```

It also returns `insert`, `update`, `upsert` and `delete` (these need a connection with `auth`).
After a write succeeds, every mounted `useSheet` and `useQuery` on that manager reads again, so
you don't call `refresh()` yourself.

Pass a shared `createCache(...)` instead of a manager and any number of components ride one
poller. React ≥18 is an optional peer dependency — the core entry never loads it.

## Writes (Node)

Writes need a Google sign-in. `loopbackAuth()` opens a browser once and caches its own token.
It uses the OAuth client that the Python package (`0.13.0` or later) saves when you run
`gsab auth login`, so run that once first. To use your own client instead (type Desktop app), pass
its path as `{ clientSecretPath }`, or save it as `client_secret.json` in the gsab config folder:

```js
import { connect, defineSchema } from "gsab-js";
import { loopbackAuth } from "gsab-js/node";

const schema = defineSchema({
  name: "users",
  fields: {
    id: { type: "integer", primaryKey: true },
    name: { type: "string", required: true },
    plan: { type: "string", default: "free" },
  },
});

const db = connect({ auth: await loopbackAuth() }).sheet(schema);
const id = await db.createSheet("My App DB");
await db.insert({ id: 1, name: "Ada", plan: "pro" });
await db.upsert({ id: 1, name: "Ada", plan: "team" });
await db.update({ id: 1 }, { plan: "free" });   // writes ONLY the changed cells
await db.delete({ id: 1 });                     // needs a condition; deleteAll() takes every row
const url = await db.share("reader");
```

This reaches the sheets GSAB created and the ones you choose. To use a sheet you already have, run
[`gsab open`](/docs/connecting#use-an-existing-spreadsheet) with its link once (Python package
`0.14.0` or later), then pass that link as `spreadsheetId`.

Validation, primary keys, defaults and the `GSABError` hierarchy match the Python library, and
`update()`/`upsert()` are cell-targeted — concurrent edits to *different fields* of the same
row don't clobber each other.

## Deploying (Vercel / serverless / CI)

A server can't open a browser, so it uses a long-lived refresh token. One command on your own
machine, **one env var** on the host:

```bash
npx gsab-js env
# GSAB_CREDENTIALS=…   ← set this single value in your host's secret store
```

```js
import { refreshTokenAuth } from "gsab-js/node";
const db = connect({ spreadsheetId, auth: refreshTokenAuth() }).sheet(schema);
```

Debugging a deployment? Run `npx gsab-js doctor` in that environment — it names anything
missing and performs a real token refresh. Prefer separate variables? `npx gsab-js env
--split` prints the `GSAB_CLIENT_ID` / `GSAB_CLIENT_SECRET` / `GSAB_REFRESH_TOKEN` trio,
which `refreshTokenAuth()` also accepts.

If `GSAB_CREDENTIALS` leaks, revoke access at myaccount.google.com → Security → Third-party access. The default `drive.file` scope limits access to files created with or opened for the app.

The [live demo](/demo) reads a public sheet in the browser and uses `refreshTokenAuth()` for writes in Next.js route handlers.

## Edge runtimes & browser sign-in

`gsab-js/auth` ships zero-dependency Web-standard credentials (`fetch` + `crypto.subtle`) that run on **Cloudflare Workers, Vercel Edge, Deno Deploy, Bun, browsers, and Node** without pulling Google's Node auth packages:

```js
import { connect } from "gsab-js";
import { serviceAccountAuth, gisAuth } from "gsab-js/auth";

// Edge / serverless service account (Web Crypto RS256 JWT — zero Node deps):
const serverDb = connect({
  spreadsheetId,
  auth: serviceAccountAuth(), // reads GSAB_SERVICE_ACCOUNT_JSON or { key }
}).sheet(schema);

// Browser writes via Google Identity Services (load its script on the page first):
const browserDb = connect({
  spreadsheetId,
  auth: gisAuth({
    clientId: "<YOUR_CLIENT_ID>",
    scope: "https://www.googleapis.com/auth/spreadsheets",
  }),
}).sheet(schema);
```

## Links

- npm: [npmjs.com/package/gsab-js](https://www.npmjs.com/package/gsab-js)
- Source: [github.com/ajmalaksar25/gsab-js](https://github.com/ajmalaksar25/gsab-js)
- Live demo: [/demo](/demo)
