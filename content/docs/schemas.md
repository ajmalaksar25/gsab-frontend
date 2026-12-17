---
title: Schemas
order: 3
summary: Declare a tab's typed columns, validation rules, keys and uniqueness.
---

# Defining a schema

A schema names the tab and declares its fields.

```python
from gsab import Schema, Field, FieldType

schema = Schema("users", [
    Field("id",     FieldType.INTEGER, primary_key=True),
    Field("name",   FieldType.STRING,  required=True, max_length=80),
    Field("email",  FieldType.STRING,  pattern=r"[^@]+@[^@]+\.[^@]+"),
    Field("age",    FieldType.INTEGER, min_value=0, max_value=150),
    Field("plan",   FieldType.STRING,  default="free"),
    Field("secret", FieldType.STRING,  encrypted=True),
])
```

```js
const schema = {
  name: "users",
  fields: {
    id: { type: "integer", primaryKey: true },
    name: { type: "string", required: true, maxLength: 80 },
    email: { type: "string", pattern: "[^@]+@[^@]+\\.[^@]+" },
    age: { type: "integer", minValue: 0, maxValue: 150 },
    plan: { type: "string", default: "free" },
    // Field-level encryption is Python-only in gsab-js 0.2.x.
  },
};
```

**FieldType:** `STRING`, `INTEGER`, `FLOAT`, `BOOLEAN`, `DATE`, `DATETIME`, `JSON`. Values are converted and validated on write and coerced back on read (numbers as numbers, dates as `date`/`datetime`, etc.). In JavaScript the same types are lowercase strings (`"string"`, `"integer"`, …).

A **`JSON`** field stores a `dict` or `list` and round-trips it as a structured object — it's serialized to JSON on write and parsed back on read:

```python
schema = Schema("events", [
    Field("id", FieldType.INTEGER, primary_key=True),
    Field("meta", FieldType.JSON),
])
await db.insert({"id": 1, "meta": {"tags": ["a", "b"], "count": 3}})
(await db.read({"id": 1}))[0]["meta"]   # -> {"tags": ["a", "b"], "count": 3}  (a dict)
```

```js
const eventsSchema = {
  name: "events",
  fields: {
    id: { type: "integer", primaryKey: true },
    meta: { type: "json" },
  },
};
await db.insert({ id: 1, meta: { tags: ["a", "b"], count: 3 } });
(await db.read({ id: 1 }))[0].meta;      // -> { tags: ["a", "b"], count: 3 }
```

**Field options:** `required`, `unique`, `primary_key` (`primaryKey` in JS), `default`, `min_length` / `max_length` (`minLength` / `maxLength`), `pattern`, `min_value` / `max_value` (`minValue` / `maxValue`), `encrypted` (Python), and custom `validation_rules` in Python. Validation runs on every write.

## Keys & uniqueness

- **`primary_key=True`** / **`primaryKey: true`** marks a field as the table's key. It implies `required` + `unique`, and is the default key [`upsert()`](/docs/crud) matches on. A schema may have at most one.
- **`unique=True`** / **`unique: true`** is enforced: inserting a value that already exists (or repeats within a bulk insert) raises `DuplicateKeyError`. The check is a read-check-write — see the concurrency note in [CRUD](/docs/crud).

## Required vs. optional

A field is required by default. **Giving a field a `default` makes it optional** — if you omit it on insert, the default is written. So `Field("plan", FieldType.STRING, default="free")` never needs to be supplied.

## Typed models & Standard Schema

Skip defining models twice. In Python, build a `Schema` directly from a standard-library `@dataclass` or a Pydantic v2 `BaseModel` (no mandatory pydantic dependency). In TypeScript, use `defineSchema()` for end-to-end row inference — or plug any **Standard Schema v1** validator (Zod, Valibot, ArkType) straight into `.sheet()`.

```python
from dataclasses import dataclass
from gsab import Schema

@dataclass
class User:
    id: int
    name: str
    plan: str = "free"

schema = Schema.from_dataclass(User, primary_key="id")
# Or from a Pydantic v2 BaseModel (preserves min/max, pattern, defaults):
# schema = Schema.from_pydantic(UserModel, primary_key="id")
```

```js
import { connect, defineSchema } from "gsab-js";

const usersSchema = defineSchema({
  name: "users",
  fields: {
    id: { type: "integer", primaryKey: true },
    name: { type: "string", required: true },
    plan: { type: "string", default: "free" },
  },
});

// End-to-end TypeScript inference — read(), insert(), watch(), useSheet() are all typed:
const db = connect(url).sheet(usersSchema);

// Or add a Standard Schema v1 validator (Zod / Valibot / ArkType):
// const validated = connect(url).sheet(usersSchema, { validate: zodUserSchema });
```
