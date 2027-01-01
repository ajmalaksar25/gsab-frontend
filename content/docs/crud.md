---
title: CRUD
seoTitle: Insert, read, update, and delete Google Sheets rows
order: 5
summary: Async create, read, update, delete — plus bulk insert and upsert.
---

# CRUD

A `SheetManager` binds a connection to a schema and gives you async create / read / update / delete. Samples are shown in Python and JavaScript ([gsab-js](/docs/javascript)) — pick your language once and every block on the site follows.

```python
from gsab import Field, FieldType, Schema, SheetConnection, SheetManager

conn = SheetConnection()
schema = Schema("users", [
    Field("id",    FieldType.INTEGER, primary_key=True),
    Field("name",  FieldType.STRING),
    Field("email", FieldType.STRING),
    Field("plan",  FieldType.STRING, default="free"),
])

db = SheetManager(conn, schema)
sheet_id = await db.create_sheet("My App DB")   # creates the spreadsheet, returns its id

row = await db.insert({"id": 101, "name": "Ada", "email": "ada@calc.org"})  # returns the stored row
await db.bulk_insert([                          # many rows in one append; returns count
    {"id": 102, "name": "Grace", "email": "grace@navy.org", "plan": "pro"},
    {"id": 103, "name": "Alan", "email": "alan@park.org"},
])

# read everything, or filter:
rows = await db.read()
rows = await db.read({"plan": "pro"})               # equality
rows = await db.read({"name": {"$regex": "Ada"}})   # operator

await db.update({"id": 101}, {"plan": "team"})      # returns rows changed
await db.delete({"plan": "free"})                   # returns rows deleted

await db.update_all({"plan": "free"})               # every row, on purpose
await db.delete_all()                               # every row; the header stays

await db.rename_sheet("New title")
await db.delete_sheet()                             # remove the whole spreadsheet
```

```js
import { connect, defineSchema } from "gsab-js";
import { loopbackAuth } from "gsab-js/node";

const auth = await loopbackAuth();
const schema = defineSchema({
  name: "users",
  fields: {
    id: { type: "integer", primaryKey: true },
    name: { type: "string", required: true },
    email: { type: "string", required: true },
    plan: { type: "string", default: "free" },
  },
});

const db = connect({ auth }).sheet(schema);
const sheetId = await db.createSheet("My App DB"); // creates the spreadsheet, returns its id

const row = await db.insert({ id: 101, name: "Ada", email: "ada@calc.org" }); // returns the stored row
await db.bulkInsert([                              // many rows in one append; returns count
  { id: 102, name: "Grace", email: "grace@navy.org", plan: "pro" },
  { id: 103, name: "Alan", email: "alan@park.org" },
]);

// read everything, or filter:
let rows = await db.read();
rows = await db.read({ plan: "pro" });                  // equality
rows = await db.read({ name: { $regex: "Ada" } });      // operator

await db.update({ id: 101 }, { plan: "team" });         // returns rows changed
await db.delete({ plan: "free" });                      // returns rows deleted

await db.updateAll({ plan: "free" });                   // every row, on purpose
await db.deleteAll();                                   // every row; the header stays
```

`read()` returns a list of dicts keyed by field name, with values in their schema types (no internal bookkeeping fields leak out). `update()` and `delete()` return how many rows matched; `delete()` uses each row's true sheet index, so duplicate rows are handled correctly. `update()` writes only the cells you changed (not the whole row), so a concurrent edit to a *different* field of the same row isn't clobbered.

`insert()` returns the row as `read()` would give it back, with defaults and converted types filled in. `bulk_insert()` returns the count; in Python, pass `returning=True` to get the stored rows instead.

## Every row, on purpose

`update()` and `delete()` need at least one real condition. A filter that would match every row raises `ValidationError` before anything is sent to Google: `{}`, or an `$or` with a blank entry such as `{"$or": [{"id": 1}, {}]}`. That usually means a form field or variable was empty. When you do mean every row, call `update_all()` / `delete_all()` (`updateAll()` / `deleteAll()` in JavaScript). They follow the same [`AccessPolicy`](/docs/access-control) as `update()` and `delete()`.

## Upsert — idempotent insert-or-update

If your schema has a [primary key](/docs/schemas), `upsert()` inserts a row, or updates the existing one with the same key. Fields you omit keep their current value. It's the idempotent write you want for syncing or "create if missing" flows.

```python
schema = Schema("users", [
    Field("id", FieldType.INTEGER, primary_key=True),   # the key upsert matches on
    Field("name", FieldType.STRING),
    Field("plan", FieldType.STRING, default="free"),
])
db = SheetManager(conn, schema)
await db.create_sheet("Upsert example")

await db.insert({"id": 1, "name": "Ada", "plan": "pro"})
await db.upsert({"id": 1, "plan": "free"})    # -> "updated"  (name "Ada" is kept)
await db.upsert({"id": 2, "name": "Lin"})     # -> "inserted"

# Batch — one append + one batched update; last entry wins per key:
await db.bulk_upsert([{"id": 1, "plan": "pro"}, {"id": 3, "name": "Eve"}])
# -> {"inserted": 1, "updated": 1}
```

```js
const schema = defineSchema({
  name: "users",
  fields: {
    id: { type: "integer", primaryKey: true },  // the key upsert matches on
    name: { type: "string" },
    plan: { type: "string", default: "free" },
  },
});
const db = connect({ auth }).sheet(schema);
await db.createSheet("Upsert example");

await db.insert({ id: 1, name: "Ada", plan: "pro" });
await db.upsert({ id: 1, plan: "free" });   // -> "updated"  (name "Ada" is kept)
await db.upsert({ id: 2, name: "Lin" });    // -> "inserted"
// match on another column instead of the primary key:
await db.upsert({ name: "Ada", plan: "pro" }, { key: "name" });
```

`upsert()` returns `"inserted"` or `"updated"`; `bulk_upsert()` returns `{"inserted": n, "updated": m}`. Both default to the schema's primary key — pass `key="field"` to match on another column instead.

A `primary_key` / `unique` field is **enforced**: a plain `insert()` of a key that already exists raises `DuplicateKeyError`. Use `upsert()` when you want insert-or-update instead.

Rows inserted at the same moment each get a row of their own. In Python this needs 0.14.1 or later: earlier versions could lose some of them without an error. Give each table its own tab, because inserting rows moves anything beside or below the table.

> **Heads-up — no conditional write & row-index shifting.** Enforcement and upsert are a *read-check-write*: GSAB reads the tab, then writes. Google Sheets has no atomic conditional write, so two clients upserting the *same new key* at the same moment can both insert. Because `update()`/`upsert()` write only the cells you changed, concurrent edits to **different fields of the same row** don't clobber each other — only a true **same-cell** edit is last-write-wins — **provided no rows above were inserted or deleted in between**. A concurrent `delete()` or row insertion above shifts physical row indices, so serialize structural mutations on the same tab.

## Catch conflicting edits

People and programs can edit the same sheet. Pass the values you last read as `expect`. GSAB then cancels the whole write if any matching row now differs in one of those fields:

```python
from gsab import ConflictError

try:
    await db.update({"id": 1}, {"plan": "pro"}, expect={"plan": "free"})
except ConflictError as error:
    print(len(error.conflicts), "row(s) changed. Read them again.")
```

```js
import { ConflictError } from "gsab-js";

try {
  await db.update({ id: 1 }, { plan: "pro" }, { expect: { plan: "free" } });
} catch (error) {
  if (!(error instanceof ConflictError)) throw error;
  console.log(error.conflicts.length, "row(s) changed. Read them again.");
}
```

`delete()` takes `expect` too. Only the fields in `expect` are checked. If no row matches the filter any more, nothing is written and the call returns `0`. Values compare by column type, and `None` / `null` means an empty cell.

`conflicts` lists the rows that differ: in Python the checked fields and the primary key (or the filter's fields if there is none), in JavaScript the whole row. They can hold decrypted values from [encrypted fields](/docs/encryption), so keep them out of your logs.

The check uses the read the write already makes, so it costs no extra request. An edit between that read and the write can still be missed.

## Lookups, multi-tab & batch upsert

Both Python and JS support single-record lookups, counts, multi-tab tables in one spreadsheet, and batched upserts:

```python
# Lookups & counts
ada   = await db.get(1)                           # by primary key
first = await db.find_one({"plan": "pro"})
total = await db.count({"plan": "pro"})

# Multi-tab inside an existing spreadsheet
orders_schema = Schema("orders", [
    Field("id", FieldType.INTEGER, primary_key=True),
    Field("total", FieldType.FLOAT),
])
orders = SheetManager(conn, orders_schema, sheet_id=db.sheet_id)
await orders.ensure_tab()                         # adds the tab + headers if missing
csv = await orders.get_csv_url()                  # includes &gid=<tab_id>
```

```js
// Lookups & counts
const ada   = await db.get(1);                    // by primary key
const first = await db.findOne({ plan: "pro" });
const total = await db.count({ plan: "pro" });

// Batched upsert (1 read + chunked append + chunked per-cell batchUpdate)
await db.bulkUpsert([{ id: 1, plan: "pro" }, { id: 3, name: "Eve" }]);

// Multi-tab inside an existing spreadsheet
const ordersSchema = defineSchema({
  name: "orders",
  fields: { id: { type: "integer", primaryKey: true }, total: { type: "float" } },
});
const orders = connect({ spreadsheetId: sheetId, auth }).sheet(ordersSchema);
await orders.ensureTab();                         // adds the tab + headers if missing
```

## Join two tabs (Python, Beta)

Google Sheets has no joins, so `join()` combines two `read()` results in Python:

```python
from gsab import join

orders = [{"id": 1, "customer_id": 7, "total": 20.0}]   # usually from read()
customers = [{"id": 7, "name": "Ada"}]                  # usually from read()

rows = join(
    orders,
    customers,
    on=("customer_id", "id"),   # or on="id" when both use the same name
    how="left",                 # keep orders without a customer; the default is "inner"
    suffix="_customer",         # renames the customer's fields that clash
)
# -> [{"id": 1, "customer_id": 7, "total": 20.0, "id_customer": 7, "name": "Ada"}]
```

It makes no requests. Keys must have the same type, so `"1"` does not match `1`.

## Testing your app (Python)

`MemoryConnection` keeps sheets in memory, so your tests need no Google account or network. It runs the same validation, filters and type conversion. Only `query()` and `select().run()` are unavailable, because Google runs those.

```python
import asyncio
from gsab import Field, FieldType, MemoryConnection, Schema, SheetManager

schema = Schema("users", [
    Field("id",   FieldType.INTEGER, primary_key=True),
    Field("name", FieldType.STRING),
    Field("plan", FieldType.STRING, default="free"),
])

async def main():
    db = SheetManager(MemoryConnection(), schema)   # instead of SheetConnection()
    await db.create_sheet("test")
    await db.insert({"id": 1, "name": "Ada", "plan": "pro"})
    assert await db.count({"plan": "pro"}) == 1

asyncio.run(main())
```

## Publish a sheet (public link)

Use `share()` to let anyone with the link read the sheet. Your OAuth scope must cover sharing that file, and your account must have permission to share it. The default sign-in covers sheets GSAB created and sheets you chose with `gsab open`.

```python
url = await db.share()
print(db.csv_url)
await db.unshare()
```

```js
const url = await db.share();
try {
  const publicDb = connect(url).sheet();
  const rows = await publicDb.read();
  console.log(rows);
} finally {
  await db.unshare();
}
```

`share(role=...)` takes `reader` (default), `commenter` or `writer`. The `writer` role (alias `editor`) lets anyone with the link edit the sheet. An [`AccessPolicy`](/docs/access-control) can cap the role. After `unshare()`, Google's public export cache can take a short while to catch up.

For filter operators and server-side queries, see [Querying](/docs/querying).
