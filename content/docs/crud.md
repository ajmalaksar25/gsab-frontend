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
await db.bulkInsert([                              // returns the number of rows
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

`read()` returns rows keyed by field name, without internal row numbers. `update()` and `delete()` return the number of matches. Updates write only the fields you supply. Deletion groups adjacent matches into `deleteDimension` ranges and removes them from the bottom up, so identical rows at different positions are handled correctly.

`insert()` returns the stored row with defaults and converted types. JavaScript builds it from the cells it sent, without another request. With a [validator](/docs/javascript#standard-schema), it returns the parsed row. If parsing fails after the write, you get the unparsed row back. The insert already succeeded.

`bulk_insert()` and `bulkInsert()` return a count. In Python, pass `returning=True` to get the stored rows instead.

GSAB matches fields to the current headers, so you can move columns or add your own. It writes the schema headers on an empty tab and adds missing fields to the right of the data. It quotes tab names in A1 ranges and doubles apostrophes, as in `'Team''s Sheet'!A1`.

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

# Match on another column
await db.upsert({"name": "Ada", "plan": "pro"}, key="name")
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

`upsert()` returns `"inserted"` or `"updated"`. For several rows, use [batch upsert](#lookups-multi-tab--batch-upsert).

A `primary_key` / `unique` field is **enforced**: a plain `insert()` of a key that already exists raises `DuplicateKeyError`. Use `upsert()` when you want insert-or-update instead.

Rows inserted at the same moment each get a row of their own. In Python this needs 0.14.1 or later: earlier versions could lose some of them without an error. Give each table its own tab. An insert can move notes or totals beside or below it. New rows can inherit the style of the row above, even a bold header.

Sheets has no transactions or row locks. Two writers can both check the same new key and insert it before either sees the other write. Use a stable primary key. Updates and upserts to different fields can coexist, but the last write to the same cell wins unless an `expect` check catches the edit.

Updates and deletes use row positions from the read. An insert or deletion above a match can move it before the write. Run structural edits on the same tab one at a time, or read again before retrying.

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

To delete only if the plan is still free, pass the same check to `delete()`.

```python
await db.delete({"id": 2}, expect={"plan": "free"}, confirm=True)
```

```js
await db.delete({ id: 2 }, { expect: { plan: "free" }, confirm: true });
```

Only the fields in `expect` are checked. If no rows match the filter, the call returns `0`. An empty `expect` or an unknown field raises `ValidationError`. Values compare by column type, so `"5"` and `5` compare equal for an integer field. Use `None` or `null` for an empty cell.

Without a JavaScript schema, use header names. With a validator, GSAB compares against each matching row after parsing. Pass the values exactly as you read them. The same options work through `useSheet`.

`error.conflicts` lists the differing rows in sheet order. Python includes the checked fields and the primary key, or the filter fields if there is no key. JavaScript includes the whole row. These rows can hold decrypted values from [encrypted fields](/docs/encryption), so keep them out of your logs.

The check uses the read the write already makes, so it costs no extra request. An edit between that read and the write can still be missed.

## Lookups, multi-tab & batch upsert

Both Python and JS support single-record lookups, counts, multi-tab tables in one spreadsheet, and batched upserts:

```python
# Lookups & counts
ada   = await db.get(1)                           # by primary key
by_name = await db.get("Ada", key="name")
first = await db.find_one({"plan": "pro"})
total = await db.count({"plan": "pro"})

result = await db.bulk_upsert([{"id": 1, "plan": "team"}, {"id": 3, "name": "Eve"}])
# {"inserted": 1, "updated": 1} if only id 1 existed

# Multi-tab inside an existing spreadsheet
orders_schema = Schema("orders", [
    Field("id", FieldType.INTEGER, primary_key=True),
    Field("total", FieldType.FLOAT),
])
orders = SheetManager(conn, orders_schema, sheet_id=db.sheet_id)
tab_id = await orders.ensure_tab()                # adds the tab + headers if missing
csv = await orders.get_csv_url()                  # includes &gid=<tab_id>
```

```js
// Lookups & counts
const ada   = await db.get(1);                    // by primary key
const byName = await db.get("Ada", { key: "name" });
const first = await db.findOne({ plan: "pro" });
const total = await db.count({ plan: "pro" });

const result = await db.bulkUpsert([{ id: 1, plan: "team" }, { id: 3, name: "Eve" }]);
// { inserted: 1, updated: 1 } if only id 1 existed

// Multi-tab inside an existing spreadsheet
const ordersSchema = defineSchema({
  name: "orders",
  fields: { id: { type: "integer", primaryKey: true }, total: { type: "float" } },
});
const orders = db.connection.sheet(ordersSchema);
const tabId = await orders.ensureTab();           // adds the tab + headers if missing
```

`get()` and `find_one()` / `findOne()` return the first match, or `None` / `null` if there is none. `count()` without a filter counts every row.

Batch upsert uses the primary key unless you pass `key`. The last input for each key wins. JavaScript reads the tab once and checks uniqueness against both existing rows and the batch before writing. It updates individual cells with `values:batchUpdate`, then appends new rows. Each request carries up to 500 cell ranges or 500 appended rows. The same limits apply to `update()` and `bulkInsert()`. If a later request fails, earlier writes can remain.

## Manage tabs and spreadsheets

`ensure_tab()` / `ensureTab()` creates a missing tab or fills in a blank first row when it finds an existing tab. If you know the tab is new, `create_tab()` / `addTab()` creates it and writes its headers. Both return the numeric tab id.

```python
await orders.rename_sheet("Production DB")
```

```js
await orders.renameSheet("Production DB");
```

Renaming changes the spreadsheet title and leaves tab names alone. **Deleting the spreadsheet removes every tab.** Use `await db.delete_sheet(confirm=True)` or `await db.deleteSheet({ confirm: true })` only for a disposable file.

Both clients use Drive's `DELETE /files/{id}?supportsAllDrives=true`. If Drive reports that its API is disabled, GSAB can clear the current tab from row 2 down instead. JavaScript also tries this for permission or scope errors. After either successful outcome, Python clears the manager's sheet id and JavaScript clears the connection's spreadsheet id.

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

`join()` leaves both input lists unchanged and makes no requests. Keys must match in type and value. The string `"1"` differs from `1`. Neither `None` nor `""` matches anything. Missing key fields, lists and dictionaries raise `ValidationError`.

The default inner join returns one row per match, in left order and then right order within each match. A left join keeps unmatched left rows and fills right fields with `None`. An empty right list adds no fields.

A shared key appears once. Different key names both appear. For other duplicate names, supply a `suffix` that makes the right names unique or GSAB raises `ValidationError`.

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

Use `csv_url` in Python or `csvUrl` in JavaScript to embed the CSV export of a public sheet. `share(role=...)` in Python and `share(role)` in JavaScript take `reader` (default), `commenter` or `writer`. The `writer` role (alias `editor`) lets anyone with the link edit the sheet. An [`AccessPolicy`](/docs/access-control) can cap the role. After `unshare()`, Google's public export cache can take a short while to catch up.

For filter operators and server-side queries, see [Querying](/docs/querying).
