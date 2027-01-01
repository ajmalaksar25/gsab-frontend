---
title: Realtime
seoTitle: Watch Google Sheets for live changes with polling
order: 6.5
summary: Reactive watch() — your sheet, live. Experimental polling, not push.
---

# Realtime — `watch()`

> **Experimental.** Google Sheets has no change-stream, so `watch()` **polls and diffs** (~1–2s) — it is not push. See [when to use it](#when-to-use-it) below.

`watch()` turns a sheet into a live source. It polls the tab, diffs against the last snapshot, and yields change sets — detecting writes from **anyone**: this library, another connection, or a person editing in the Google Sheets UI.

```python
async for change in db.watch(key="id", interval=2.0):
    # change = {"added": [...], "updated": [...], "removed": [...]}
    print(change)
```

```js
for await (const change of db.watch({ key: "id", interval: 2000 })) {
  // change = { added: [...], updated: [...], removed: [...] }
  console.log(change);
}
```

Use a stable, unique column such as `id` to match rows between polls. Without a key or a schema primary key, an edit looks like a removal and an addition instead of an update.

The default interval is 2 seconds in Python and 2000 milliseconds in JavaScript. By default, the first poll reports existing rows in `added`. An empty sheet sends no initial event. Set `emit_initial=False` in Python or `emitInitial: false` in JavaScript to skip the initial rows. Both clients accept `filters`. JavaScript also accepts an abort `signal`.

## Drive many viewers — one poller, fan out

Don't make each browser poll Google (N× the rate cost). Run **one** `watch()` loop on the server and broadcast its events to every client over Server-Sent Events or a WebSocket. Five viewers cost one poll loop — comfortably under the rate limit.

```python
import asyncio

ChangeSet = dict[str, list[dict[str, object]]]
subscribers: set[asyncio.Queue[ChangeSet]] = set()

async def poller():
    async for change in db.watch(key="id", interval=2.0):
        for q in subscribers:
            q.put_nowait(change)
```

```js
/** @type {Set<(change: import("gsab-js").ChangeSet) => void>} */
const subscribers = new Set();

async function poller() {
  for await (const change of db.watch({ key: "id", interval: 2000 })) {
    for (const send of subscribers) send(change);
  }
}
```

For the FastAPI example, run `gsab cookbook show realtime_api`.

In JavaScript, a failed read ends the `watch()` loop unless you handle the error and restart it. For automatic retries and one poller shared by several components, use a [reactive cache](/docs/javascript#reactive-cache). The [React hooks](/docs/javascript#react) can also poll a server-side query. See [JavaScript / TypeScript client](/docs/javascript).

A runnable side-by-side Python demo (the real sheet on the left, a `watch()`-driven table on the right) lives in `examples/realtime-demo/` in the repo — `python server.py`, then edit the sheet and watch the app update.

## When to use it

**Good fit:** live dashboards, internal tools and admin panels, small-team apps where a few people edit and others watch, form feeds, config or content that your team edits, and prototypes. Apps that read a lot and write at human speed.

**Wrong tool:** high-frequency writes (chat, games, IoT or financial ticks), strict transactions or stock limits, sub-second guarantees, very large or busy tables, or many writers editing the same rows.

`watch()` updates everyone who is viewing the sheet by asking Google again every few seconds. Google does not push changes, and this is not a replacement for a database.
