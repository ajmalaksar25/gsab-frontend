---
title: Querying
seoTitle: Run SQL-style queries on Google Sheets in Python or JS
order: 6
summary: Rich read() filters, plus server-side query() in the Google Visualization query language.
---

# Querying

The examples use a `db` whose schema has the fields `id`, `name`, `email`, `plan`, `age` and `active`, in that order. [CRUD](/docs/crud) shows how to create one. Add `age` (an integer) and `active` (a boolean) to its schema. In Python, give both `required=False`, so rows without them still insert.

`read()` filters support these operators: `$eq $ne $gt $gte $lt $lte $in $nin $contains $regex`.

```python
await db.read({"age": {"$gte": 18}})
await db.read({"plan": {"$in": ["pro", "team"]}})
await db.read({"email": {"$contains": "@"}})
```

```js
await db.read({ age: { $gte: 18 } });
await db.read({ plan: { $in: ["pro", "team"] } });
await db.read({ email: { $contains: "@" } });
```

Fields in one filter are combined with AND. For OR, give `$or` a list of filters:

```python
# (plan is "pro" OR age is 30 or more) AND active
await db.read({"$or": [{"plan": "pro"}, {"age": {"$gte": 30}}], "active": True})
```

```js
// (plan is "pro" OR age is 30 or more) AND active
await db.read({ $or: [{ plan: "pro" }, { age: { $gte: 30 } }], active: true });
```

`$or` can nest, and works in every call that takes a filter: `read`, `count`, `update`, `delete`, `watch` and the lookups. An empty list, `{"$or": []}`, matches no rows. The `select()` builder below has no OR; its `where()` calls are always combined with AND.

Filter values are converted to the column's type, so `"1"` and `1` find the same row in an integer column. A filter on a field that is not in the schema raises `ValidationError` instead of matching nothing, so a typo shows up at once. In JavaScript, tables without a schema skip this check. With a schema and a validator, reads skip it, but `update()` and `delete()` still check filter fields.

For server-side power — filtering, sorting and aggregation that run on Google's side — use either the **injection-safe `select()` query builder** (translates field names to column letters and escapes literals for you) or raw `query()` in the Google Visualization query language (`db.column("field")` maps a field name to its letter in both Python and JS):

```python
# Injection-safe query builder (translates field names + escapes literals)
rows = await (
    db.select("id", "name", "plan")
    .where("plan", "=", "pro")
    .order_by("id", desc=True)
    .limit(10)
    .run()
)

# Or raw gviz SQL:
rows = await db.query("SELECT A, D WHERE D = 'pro' ORDER BY A DESC LIMIT 10")
db.column("plan")   # -> "D"

# Client-side sorting, projection & pagination on read():
page = await db.read({"plan": "pro"}, sort="-id", fields=["id", "name"], offset=0, limit=10)
```

```js
// Injection-safe query builder (translates field names + escapes literals)
const rows = await db
  .select("id", "name", "plan")
  .where("plan", "=", "pro")
  .orderBy("id", true)
  .limit(10)
  .run();

// Or raw gviz SQL:
const raw = await db.query("SELECT A, D WHERE D = 'pro' ORDER BY A DESC LIMIT 10");
db.column("plan");  // -> "D"

// Client-side sorting, projection & pagination on read():
const page = await db.read({ plan: "pro" }, { sort: "-id", fields: ["id", "name"], offset: 0, limit: 10 });
```

`query()` returns rows keyed by the sheet's header labels. In Python, columns that map to a schema field come back in that field's type (and decrypted), matching `read()`; aggregates like `SUM(D)` keep the values Google returns. In JavaScript, `query()` returns Google's values as they are; use `select()` for rows in your schema's types.

In JavaScript, `await db.columns()` lists the sheet's header names with their letters, even without a schema:

```js
await db.columns(); // [{ name: "id", letter: "A" }, { name: "plan", letter: "D" }, ...]
```

## How heavy can the filtering get?

`query()` exposes the full **Google Visualization query language** — close to SQL, run on Google's servers:

- **`WHERE`** with `AND` / `OR` / `NOT`, the comparisons `= != < <= > >=`, `IS NULL` / `IS NOT NULL`, and the text matchers `CONTAINS`, `STARTS WITH`, `ENDS WITH`, `MATCHES` (regex), `LIKE`.
- **`GROUP BY`** with the aggregates `SUM AVG COUNT MAX MIN`, plus **`PIVOT`**.
- **`ORDER BY ... ASC|DESC`**, **`LIMIT`**, **`OFFSET`**, and `LABEL` / `FORMAT`.

```python
await db.query(
    "SELECT D, COUNT(A) WHERE E >= 18 AND (B CONTAINS 'Ada' OR B STARTS WITH 'G') "
    "GROUP BY D ORDER BY COUNT(A) DESC LIMIT 5"
)
```

```js
await db.query(
  "SELECT D, COUNT(A) WHERE E >= 18 AND (B CONTAINS 'Ada' OR B STARTS WITH 'G') " +
    "GROUP BY D ORDER BY COUNT(A) DESC LIMIT 5",
);
```

For dashboards, leaderboards and reports, push the work into `query()` and let Google do it. It has two limits. It runs against one tab, and it has **no SQL joins**. Join rows in your app, or with [`join()`](/docs/crud#join-two-tabs-python-beta) in Python.

**`read()` vs `query()`:** `read()` fetches the rows and filters in **your process**, so its operators (`$in`, `$regex`, `$contains`, …) are convenient but it pulls the whole tab first — fine for small/medium sheets. `query()` filters/sorts/aggregates **server-side** and returns only what matched — use it when the sheet is large or the filtering is heavy.

> GSAB stores `DATE` and `DATETIME` values as ISO text, and `select()` compares them as text. For a column that holds real Google Sheets dates, pass `native_dates=True` to `select()` in Python, or write `date 'YYYY-MM-DD'` in `query()`.

## pandas bridge (Python)

```python
import pandas as pd

df = pd.DataFrame([
    {"id": 7, "name": "Mary", "email": "mary@nasa.org", "plan": "pro", "age": 30, "active": True},
])
await db.from_dataframe(df)            # insert every row in bulk; returns count
out = await db.to_dataframe()          # read into a DataFrame
out = await db.to_dataframe({"plan": "pro"})
```

Requires `pip install "gsab[pandas]"`.
