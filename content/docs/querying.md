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

`$or` can nest. Use it in `read`, `count`, `update`, `delete`, `watch` and `find_one` / `findOne`. JavaScript caches and `useSheet` accept it in `filters` too. An empty list, `{"$or": []}`, matches no rows. The `select()` builder combines its `where()` calls with AND.

Filters run in your process. Values convert to the column's type, so `"1"` and `1` match the same integer. With a schema, an unknown field raises `ValidationError` and lists the available fields, even inside `$or`. JavaScript checks before making a request. Without a schema it accepts any field name. A [validator](/docs/javascript#standard-schema) can add fields, so reads with a validator skip this check. Updates and deletes still check against the schema.

## Sort and page through rows

Sort by plan, then by age from oldest to youngest. Skip 40 matches and return just the id and name of the next 20.

```python
page = await db.read(
    {"active": True}, sort=["plan", "-age"], offset=40, limit=20, fields=["id", "name"]
)
```

```js
const page = await db.read(
  { active: true },
  { sort: ["plan", "-age"], offset: 40, limit: 20, fields: ["id", "name"] },
);
```

`sort` and `fields` each take one name or a list. A leading `-` sorts in descending order. Nulls come last. `offset` and `limit` take nonnegative integers. A limit of zero returns `[]` without a network call.

## Build a server-side query

Use `select()` to write a query with field names. The builder converts the names to column letters and quotes values for Google. Use `query()` for raw Google Visualization queries.

```python
rows = await (
    db.select("id", "name", "plan")
    .where("age", ">=", 30)
    .where("name", "contains", "Ada")
    .where("id", "in", [1, 2, 3])
    .order_by("age", desc=True)
    .limit(10)
    .offset(0)
    .run()
)

raw = await db.query("SELECT A, D WHERE D = 'pro' ORDER BY A DESC LIMIT 10")
db.column("plan")  # "D"
print(db.select("id").where("plan", "=", "pro").to_sql())
# SELECT A WHERE D = 'pro'
```

```js
const rows = await db
  .select("id", "name", "plan")
  .where("age", ">=", 30)
  .where("name", "contains", "Ada")
  .where("id", "in", [1, 2, 3])
  .orderBy("age", true)
  .limit(10)
  .offset(0)
  .run();

const raw = await db.query("SELECT A, D WHERE D = 'pro' ORDER BY A DESC LIMIT 10");
db.column("plan");  // "D"
console.log(db.select("id").where("plan", "=", "pro").toSql());
// SELECT A WHERE D = 'pro'
```

`where()` accepts `=`, `!=`, `<`, `<=`, `>`, `>=`, `contains`, `starts_with`, `ends_with`, `in`, `is_null` and `is_not_null`. The two null tests take no value. Give `in` a nonempty list or set. Google has no `IN` operator, so the builder joins equality tests with OR.

For comparisons, use strings, finite numbers, booleans, `None` / `null`, dates or datetimes (JavaScript `Date`). Unsupported literals, nonfinite numbers and text containing both single and double quotes raise `ValidationError`. Use `read()` for text that Google cannot quote. Text operators convert their inputs to strings first.

`query()` returns rows keyed by the sheet's header labels. In Python, columns that map to a schema field come back in that field's type (and decrypted), matching `read()`; aggregates like `SUM(D)` keep the values Google returns. In JavaScript, `query()` returns Google's values as they are; use `select()` for rows in your schema's types.

For a query that names fields, `run()` first reads the live header so it can follow reordered columns. JavaScript's `column()` and `toSql()` use schema order. Python's `column()` and `to_sql()` use the last header the manager read, or schema order before that. Letters continue with AA, AB and so on after Z.

On public and signed-in sheets, JavaScript's `columns()` reads the current header even without a schema. It skips blank headers and preserves gaps. In this example B is blank between `id` and `plan`.

```js
import { connect } from "gsab-js";

const tab = connect(sheetUrl).sheet();
await tab.columns(); // [{ name: "id", letter: "A" }, { name: "plan", letter: "C" }]
await tab.query("SELECT A, C");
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

**`read()` vs `query()`:** A filtered `read()` fetches the whole tab before it checks for matches. For large sheets, `query()` lets Google filter, sort and aggregate the data before sending back the results.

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
