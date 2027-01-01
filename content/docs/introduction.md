---
title: Introduction
seoTitle: Use Google Sheets as a database in Python or JavaScript
order: 0
summary: Use Google Sheets as a typed database from Python or JavaScript. Run the quickstart or test in memory with no Google account.
---

# Using GSAB

GSAB turns a Google Sheet into an app backend for Python and JavaScript ([gsab-js](/docs/javascript)). Each tab is a table with a typed schema, checks on every write, primary keys, and async methods to create, read, update, delete and upsert rows. It also has server-side queries, field encryption, in-sheet charts and an MCP server for AI agents. Python adds pandas and a terminal screen for access control.

To run the quickstart below, [install](/docs/install) `gsab` and sign in once with `gsab auth login`. You don't need a Google Cloud project. Pick Python or JavaScript once and every paired block on the site follows. No Google account at hand? [Try it in memory](#try-it-without-google) first.

## Quickstart

```python
import asyncio
from gsab import SheetConnection, SheetManager, Schema, Field, FieldType

schema = Schema("users", [
    Field("id",   FieldType.INTEGER, primary_key=True),
    Field("name", FieldType.STRING,  required=True, max_length=80),
    Field("plan", FieldType.STRING,  default="free"),
    Field("price", FieldType.FLOAT),
])

async def main():
    db = SheetManager(SheetConnection(), schema)
    await db.create_sheet("My App DB")                 # creates the spreadsheet
    await db.insert({"id": 1, "name": "Ada", "plan": "pro", "price": 9.5})
    await db.upsert({"id": 1, "plan": "free"})         # idempotent insert-or-update
    rows = await db.read({"plan": "free"})             # Python-side filter
    hits = await db.query("SELECT A, D WHERE D > 5")   # server-side query (D = price)
    print(rows, hits)

asyncio.run(main())
```

```js
import { connect, defineSchema } from "gsab-js";
import { loopbackAuth } from "gsab-js/node";

const schema = defineSchema({
  name: "users",
  fields: {
    id: { type: "integer", primaryKey: true },
    name: { type: "string", required: true, maxLength: 80 },
    plan: { type: "string", default: "free" },
    price: { type: "float" },
  },
});

const db = connect({ auth: await loopbackAuth() }).sheet(schema);
await db.createSheet("My App DB");                 // creates the spreadsheet
await db.insert({ id: 1, name: "Ada", plan: "pro", price: 9.5 });
await db.upsert({ id: 1, name: "Ada", plan: "free" }); // idempotent insert-or-update
const rows = await db.read({ plan: "free" });      // client-side filter
const hits = await db.query("SELECT A, D WHERE D > 5"); // server-side query
console.log(rows, hits);
```

GSAB's methods are async: call them with `await` inside an `async def` function and start that function with `asyncio.run()`, as above. In JavaScript, `await` works at the top level of an `.mjs` file, and writing needs a Google OAuth client file as well: see [Writes](/docs/javascript#writes-node). The shorter examples on the other pages leave this wrapper out.

## Try it without Google

In Python, `MemoryConnection` keeps the sheet in memory, so this runs after `pip install gsab` with no sign-in:

```python
import asyncio
from gsab import MemoryConnection, SheetManager, Schema, Field, FieldType

schema = Schema("users", [
    Field("id",   FieldType.INTEGER, primary_key=True),
    Field("name", FieldType.STRING),
    Field("plan", FieldType.STRING, default="free"),
])

async def main():
    db = SheetManager(MemoryConnection(), schema)
    await db.create_sheet("Practice")
    await db.insert({"id": 1, "name": "Ada", "plan": "pro"})
    print(await db.read({"plan": "pro"}))   # [{'id': 1, 'name': 'Ada', 'plan': 'pro'}]

asyncio.run(main())
```

Swap `MemoryConnection()` for `SheetConnection()` to use a real sheet. In a browser, the [live demo](/demo) needs no account either.

Start with [Install](/docs/install) and [Authentication](/docs/authentication), then define a [Schema](/docs/schemas) and read/write your sheet.

## When not to use it

- **Large data:** a spreadsheet holds up to 20 million cells or 100 MB, and `read()` fetches the whole tab before it filters.
- **Many requests:** Google allows 60 reads and 60 writes a minute for each user of a Google Cloud project, and 300 of each for the whole project ([rate limits](/docs/errors)).
- **Transactions:** Sheets has no transactions or row locks. Two programs that insert the same new key at the same moment can both succeed ([details](/docs/crud#upsert--idempotent-insert-or-update)).
- **Many programs changing the same rows:** an insert or deletion above a row can move it before an update reaches it.
- **Joins on the server:** `query()` reads one tab. Combine tabs in your own code, or with [`join()`](/docs/crud#join-two-tabs-python-beta) in Python.

If you need these, use SQLite for a tool on one server, or PostgreSQL for an app with many writers.

## Releases and roadmap

The [roadmap](https://github.com/ajmalaksar25/gsab/blob/master/ROADMAP.md) says what is stable, in beta and planned. Changes are listed in the [Python changelog](https://github.com/ajmalaksar25/gsab/blob/master/CHANGELOG.md) and the [JavaScript changelog](https://github.com/ajmalaksar25/gsab-js/blob/master/CHANGELOG.md).

GSAB is an independent project under the [MIT license](https://github.com/ajmalaksar25/gsab/blob/master/LICENSE.md). It has no affiliation with Google LLC.
