---
title: Introduction
order: 0
summary: What GSAB is and how it treats a Google Sheet like a database.
---

# Using GSAB

GSAB is a Python library and CLI — with a JavaScript/TypeScript companion client — that treats a Google Spreadsheet like a database: a tab is a table, a schema gives it types and validation, and async methods give you CRUD — including upsert with enforced primary keys. It also offers server-side queries (the Google Visualization query language), field encryption in Python, a pandas bridge, native in-sheet charts, an MCP server, and an access-control TUI.

Sign in once with `gsab auth login` — no Google Cloud project required. Samples are shown in Python and JavaScript ([gsab-js](/docs/javascript)); pick your language once and every paired block on the site follows.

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
import { connect } from "gsab-js";
import { loopbackAuth } from "gsab-js/node";

const schema = {
  name: "users",
  fields: {
    id: { type: "integer", primaryKey: true },
    name: { type: "string", required: true, maxLength: 80 },
    plan: { type: "string", default: "free" },
    price: { type: "float" },
  },
};

const db = connect({ auth: await loopbackAuth() }).sheet(schema);
await db.createSheet("My App DB");                 // creates the spreadsheet
await db.insert({ id: 1, name: "Ada", plan: "pro", price: 9.5 });
await db.upsert({ id: 1, plan: "free" });          // idempotent insert-or-update
const rows = await db.read({ plan: "free" });      // client-side filter
const hits = await db.query("SELECT A, D WHERE D > 5"); // server-side query
console.log(rows, hits);
```

Start with [Install](/docs/install) and [Authentication](/docs/authentication), then define a [Schema](/docs/schemas) and read/write your sheet.
