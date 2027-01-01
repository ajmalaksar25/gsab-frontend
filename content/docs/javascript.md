---
title: JavaScript / TypeScript client
seoTitle: Read and write Google Sheets in JavaScript and React
order: 12
summary: Read public sheets, validate rows, share a cache across React components and sign in from Node, Edge or a browser.
---

# JavaScript / TypeScript client

Use `gsab-js` to read a public sheet or sign in to read private sheets and write rows. It runs in browsers, Node 18+ and Edge runtimes. TypeScript types are included.

```bash
npm install gsab-js
```

## Read a public sheet — no auth, no API key

Save this as `index.html`. Run `python -m http.server 3030` in the same folder and open `http://localhost:3030`. Google blocks reads from a local `file:` URL.

```html
<!doctype html>
<html lang="en">
  <meta charset="utf-8">
  <title>GSAB team</title>
  <pre id="team"></pre>
  <script type="module">
    import { connect } from "https://cdn.jsdelivr.net/npm/gsab-js@0.6.1/dist/index.js";

    const db = connect("1BMBNi1bfavrJEeYt_86yuxE-ImBC5-UXyCG-8OqF65g").sheet();
    const rows = await db.read();
    document.querySelector("#team").textContent = JSON.stringify(rows, null, 2);
  </script>
</html>
```

This reads the [demo](/demo) sheet. Anyone with the link can read the whole sheet, so keep private data out of it. The bare import `from "gsab-js"` in the other examples needs Node or a bundler.

You can also [filter rows or run a query](/docs/querying) without signing in. For a public sheet with a `plan` column, use `await db.read({ plan: "pro" })`. To watch for edits, add this inside the same script. A stable, unique `id` lets `watch()` report an edit as an update. Without a key or a schema primary key, it reports a removal and an addition.

```js
for await (const change of db.watch({ key: "id", interval: 2000 })) {
  console.log(change);
}
```

Without a schema, a link to a tab (`#gid=…`) opens that tab, for reads and writes. A plain id, or a
link without a `gid`, opens the first one. With a schema, its name picks the tab.

## Entry points

| Import from | What you get |
|---|---|
| `gsab-js` | `connect`, [schemas](/docs/schemas), [CRUD](/docs/crud), [queries](/docs/querying), caches and web authentication helpers |
| `gsab-js/auth` | Just the web authentication helpers, including `refreshTokenAuth`, `serviceAccountAuth` and `gisAuth` |
| `gsab-js/node` | `loopbackAuth`, `deployEnv`, policy file helpers and the web authentication helpers |
| `gsab-js/react` | `useSheet` and `useQuery` for React 18 or later, an optional peer dependency |

The core and `gsab-js/auth` use `fetch` and Web Crypto with no runtime packages. The core never loads React. For shared features, see [encrypted fields](/docs/encryption), [native charts](/docs/charts) and [edit-conflict checks](/docs/crud#catch-conflicting-edits). `watch()`, `createCache()`, `useSheet()` and `useQuery()` are experimental.

## Reactive cache

Use `createCache()` to share one in-memory snapshot and one poller across listeners. The default interval is 2000 milliseconds. The key defaults to the schema's primary key, then to the whole row.

```js
import { connect, createCache } from "gsab-js";

const db = connect("<url>").sheet();
const cache = createCache(db, { key: "id", interval: 2000 });
cache.on("ready", (rows) => console.log("loaded", rows.length));
cache.on("insert", (row) => console.log("added", row));
cache.on("update", (row, prev) => console.log("changed", prev, "→", row));
cache.on("delete", (row) => console.log("removed", row));
cache.on("change", ({ added, updated, removed }) => console.log(added, updated, removed));
cache.on("sync", (rows) => console.log("refreshed", rows.length));
cache.on("error", (error) => console.error(error));

try {
  await cache.start();
  console.log(cache.all(), cache.get(1), cache.size, cache.running);
} catch (error) {
  console.error("Initial read failed", error);
}
```

`all()` returns the current rows. `get(1)` looks up key `1` and returns `undefined` if absent. `size` counts cached rows and `running` tells you whether polling is active.

`start()` resolves when the first snapshot loads. If that read fails, the promise rejects but polling continues. The first successful load emits `ready`. Later successful polls emit `sync` even if nothing changed. Failed polls emit `error` and retry with a longer delay.

Each `on()` returns a function that removes that listener. Treat the cached rows as read-only. `await cache.refresh()` reads again immediately, for example after a write. `cache.stop()` ends polling and leaves the snapshot readable.

## React

Keep the manager outside the component so renders reuse it. `useSheet` follows rows. `useQuery` runs a Google Visualization query using column letters.

```jsx
import { connect } from "gsab-js";
import { useQuery, useSheet } from "gsab-js/react";

const db = connect("<url>").sheet();

function Users() {
  const users = useSheet(db, { key: "id" });
  const top = useQuery(db, "SELECT A, D ORDER BY D DESC LIMIT 10", {
    interval: 5000,
  });
  if (users.loading || top.loading) return <p>Loading…</p>;
  if (users.error || top.error) return <p>Could not load the sheet.</p>;
  return (
    <>
      <p>{top.rows.length} query rows</p>
      <ul>{users.rows.map((r) => <li key={String(r.id)}>{String(r.name)}</li>)}</ul>
    </>
  );
}
```

Both hooks return `rows`, `loading`, `error` and `refresh`. Pass `initialData` for the first render or `enabled: false` to skip fetching. `useQuery` waits `interval` milliseconds after each response (default 2000). Set it to zero to disable repeat polling.

`useSheet(db)` returns its `cache`. It starts polling on mount and stops on unmount. Pass `filters` to restrict the rows. A bad read filter appears in `error`.

To share one poller, set `filters`, `key` and `interval` on `createCache()` and pass the cache to each component.

```jsx
import { createCache } from "gsab-js";

const shared = createCache(db, { key: "id", filters: { plan: "pro" } });

function ProCount() {
  const { rows } = useSheet(shared);
  return <p>{rows.length} pro users</p>;
}
```

The hook starts a shared cache if it has no snapshot. A loaded cache you stopped stays stopped. The hook never stops a shared cache, so call `shared.stop()` when you're done.

### Write from a component

With a [signed-in manager](#edge-runtimes--browser-sign-in), `useSheet` also returns `insert`, `update`, `upsert` and `delete`. These take the same arguments and return the same results as the manager methods.

```jsx
function AddUser({ db }) {
  const { rows, insert } = useSheet(db);
  const add = () => insert({ id: Date.now(), name: "Ada" }).catch(alert);
  return <button onClick={add}>Add ({rows.length})</button>;
}
```

After a successful hook write, every mounted, enabled `useSheet` and `useQuery` on that manager object reads again, including hooks using a cache made from it. Unmounting leaves pending writes running. A failed write rejects without changing the hook's rows.

Direct manager writes, including bulk writes, and writes through a separate `.sheet()` for the same tab appear on the next poll. Call `refresh()` to see them sooner.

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
await db.update({ id: 1 }, { plan: "free" });   // writes just the plan field
await db.delete({ id: 1 });                     // needs a condition; deleteAll() takes every row
const url = await db.share("reader");
```

This reaches the sheets GSAB created and the ones you choose. To use a sheet you already have, run
[`gsab open`](/docs/connecting#use-an-existing-spreadsheet) with its link once (Python package
`0.14.0` or later), then pass that link as `spreadsheetId`.

Local sign-in loads `@google-cloud/local-auth` and `google-auth-library` on demand. An install with `--omit=optional` skips both. If you need `loopbackAuth()` or `npx gsab-js env` later, install both packages. A missing dependency raises `AuthError` with install instructions.

See [CRUD](/docs/crud) for bulk writes and multiple tabs. Use [access control](/docs/access-control) to limit sharing.

## Standard Schema

To validate and transform rows, pass a [Standard Schema v1](https://standardschema.dev) validator. Install your own validator, such as Zod, Valibot or ArkType. This example uses Zod with the `users` schema and signed-in connection above.

```ts
import { z } from "zod";

const userValidator = z.object({
  id: z.number(),
  name: z.string().trim().min(1),
  plan: z.string().default("free"),
});

const checked = db.connection.sheet(schema, { validator: userValidator });
await checked.insert({ id: 2, name: " Ada " });
const rows = await checked.read();
```

`validate` is an alias for `validator`. To attach one later, import `withValidator` from `gsab-js` and call `withValidator(db, userValidator)`. It updates the same manager. TypeScript infers read rows from the validator's output.

On insert, GSAB fills defaults and checks the schema before running the validator. On update, the validator sees the existing row merged with the changes. GSAB writes transformed values only for fields in the update. Reads parse each row before filtering.

The validator method `validator["~standard"].validate()` can return a result or a promise. Issues become `ValidationError` with any field paths the validator supplied. [Encrypted sheets](/docs/encryption) hide the validator's message. See [CRUD](/docs/crud) for what happens if parsing fails after an insert.

## Deploying (Vercel / serverless / CI)

Run this on your own computer to get a long-lived refresh token for a server, Edge function or CI job. It needs the same OAuth client as [Writes (Node)](#writes-node), so run `gsab auth login` first.

```bash
npx gsab-js env
# GSAB_CREDENTIALS=…
```

Save the printed `GSAB_CREDENTIALS` value in your host's secret store, for example on Vercel or Netlify. Never commit it or send it to a browser.

```js
import { connect } from "gsab-js";
import { refreshTokenAuth } from "gsab-js/auth";

const db = connect({ spreadsheetId, auth: refreshTokenAuth() }).sheet(schema);
```

If your runtime exposes secrets on an `env` object, pass the value explicitly.

```js
const auth = refreshTokenAuth({ credentials: env.GSAB_CREDENTIALS });
```

For separate secrets, `npx gsab-js env --split` prints `GSAB_CLIENT_ID`, `GSAB_CLIENT_SECRET` and `GSAB_REFRESH_TOKEN`.

Run `npx gsab-js doctor` in the deployment environment to check which variables are set and attempt a real token refresh. It doesn't test access to a particular sheet.

If `GSAB_CREDENTIALS` leaks, revoke access at myaccount.google.com → Security → Third-party access. The default `drive.file` scope limits access to files created with or opened for the app.

The [live demo](/demo) reads a public sheet in the browser and uses `refreshTokenAuth()` for writes in Next.js route handlers.

## Edge runtimes & browser sign-in

For Cloudflare Workers, Vercel Edge, Deno Deploy, Bun or Node, use a refresh token or a service account. Share the spreadsheet with the service account's `client_email` and grant it the access it needs. The key alone gives it no access to your private files. In Node, `serviceAccountAuth()` without a `key` reads `GSAB_SERVICE_ACCOUNT_JSON` from the environment. The `env` object below is what Cloudflare Workers passes to your handler.

```js
import { connect } from "gsab-js";
import { serviceAccountAuth } from "gsab-js/auth";

const auth = serviceAccountAuth({
  key: env.GSAB_SERVICE_ACCOUNT_JSON,
  scopes: ["https://www.googleapis.com/auth/spreadsheets"],
});
const serverDb = connect({ spreadsheetId, auth }).sheet(schema);
```

`key` accepts a JSON string or object. The Sheets scope shown is the default. The helper signs an RS256 JWT with Web Crypto and exchanges it for a token using `fetch`.

For browser writes, register your page's origin under **Authorized JavaScript origins** for a Web OAuth client in Google Cloud Console. Load the Google Identity Services script before calling `gisAuth()`. Request the first token in a click handler so the browser can open the sign-in window.

```js
import { connect } from "gsab-js";
import { gisAuth } from "gsab-js/auth";

const auth = gisAuth({
  clientId: "<YOUR_CLIENT_ID>",
  scope: "https://www.googleapis.com/auth/spreadsheets",
});
const browserDb = connect({ spreadsheetId, auth }).sheet(schema);

button.onclick = async () => {
  await auth.getToken();
  await browserDb.update({ id: 1 }, { plan: "pro" });
};
```

If you already initialized a Google token client, pass it as `gisAuth({ client })`.

## Coding agents

The package includes an [agent skill](https://github.com/ajmalaksar25/gsab-js/tree/master/skills/gsab-js) with quickstarts, sign-in choices and deployment examples. Use either command to install it for Claude Code.

```bash
npx degit ajmalaksar25/gsab-js/skills/gsab-js ~/.claude/skills/gsab-js
# Or copy it from an installed package
cp -r node_modules/gsab-js/skills/gsab-js ~/.claude/skills/
```

Other agents can use the same `skills/gsab-js/` folder. Each docs page has a Markdown version, including [this page](/docs/javascript.md). Find the full index in [llms.txt](/llms.txt).

## Links

The JavaScript roadmap includes hosted browser sign-in and more ways to receive changes if Google makes them available. Today's [realtime API](/docs/realtime) polls the sheet.

- npm: [npmjs.com/package/gsab-js](https://www.npmjs.com/package/gsab-js)
- Source: [github.com/ajmalaksar25/gsab-js](https://github.com/ajmalaksar25/gsab-js)
- Live demo: [/demo](/demo)
