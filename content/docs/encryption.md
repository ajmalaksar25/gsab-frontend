---
title: Field encryption
seoTitle: Encrypt Google Sheets fields in Python or JavaScript
order: 8
summary: Encrypt sensitive Google Sheets fields with Fernet before writing and decrypt them on read, in Python or JavaScript.
---

# Field encryption

Fields marked as encrypted are encrypted with Fernet before they reach the sheet and decrypted on read. Python and `gsab-js` can share the same cells with the same key. Pass the key in code, or set the `ENCRYPTION_KEY` environment variable (Python and Node).

```python
from cryptography.fernet import Fernet
from gsab import Field, FieldType, Schema, SheetConnection, SheetManager

schema = Schema("users", [
    Field("id", FieldType.INTEGER, primary_key=True),
    Field("email", FieldType.STRING, encrypted=True, unique=True),
])
key = Fernet.generate_key().decode()   # store this safely, e.g. in an env var

db = SheetManager(SheetConnection(), schema, encryption_key=key)
```

```js
import { randomBytes } from "node:crypto";
import { connect, defineSchema } from "gsab-js";
import { loopbackAuth } from "gsab-js/node";

const schema = defineSchema({
  name: "users",
  fields: {
    id: { type: "integer", primaryKey: true },
    email: { type: "string", encrypted: true, unique: true },
  },
});
const encryptionKey = randomBytes(32).toString("base64url") + "="; // store this safely, e.g. in an env var

const db = connect({ auth: await loopbackAuth() }).sheet(schema, { encryptionKey });
```

Generate a key once for a new sheet. Keep it in a secret store on your server or in a tool only you run. Anyone who can open a page that receives the key can copy it. Keep it out of source control and reuse it on later runs.

All seven field types support encryption, including dates and JSON. Empty cells stay empty. Look up an email address using the original text.

```python
await db.create_sheet("Contacts")
await db.insert({"id": 1, "email": "ada@example.com"})
ada = await db.find_one({"email": "ada@example.com"})
```

```js
await db.createSheet("Contacts");
await db.insert({ id: 1, email: "ada@example.com" });
const ada = await db.findOne({ email: "ada@example.com" });
```

A missing or malformed key raises `EncryptionError`. JavaScript checks the key when you call `.sheet()`, before it requests sheet data. A wrong key, damaged token or plaintext in an encrypted column raises `EncryptionError` on read. Marking an existing column as encrypted leaves its old cells unchanged.

## Filter and query encrypted fields

Use `read()` to filter and sort on decrypted values. Uniqueness checks, upserts and polling use decrypted values too, as do validators and caches in JavaScript. On an encrypted sheet, JavaScript hides the validator's error message to avoid exposing row data. Python's `DuplicateKeyError` and wrong-type messages leave the value out from 0.14.2, and errors from a failing default or a value JSON can't hold do from 0.14.3. Earlier versions can show it, so keep their errors out of your logs.

```python
rows = await db.read({"email": {"$contains": "@example.com"}}, sort="email")
```

```js
const rows = await db.read({ email: { $contains: "@example.com" } }, { sort: "email" });
```

Google only sees the encrypted text, so don't filter or sort by an encrypted field in `select()` or `query()`. The builder's `where()`, `order_by()` and `orderBy()` raise `ValidationError`, except for Python's `is_null` and `is_not_null` tests. Python before 0.14.2 accepts the field and returns a wrong or empty result. Use `read()` instead, and keep private values out of query text.

Results are decrypted in `select()` in both languages, in Python's `query()` and in the React hook `useQuery`, for columns whose labels match encrypted fields. JavaScript's `query()` returns the encrypted text.

Anyone with access to the sheet or a CSV export can see the unencrypted fields and the encrypted tokens. Column names, row counts, empty cells, approximate value lengths and [Fernet timestamps](https://cryptography.io/en/latest/fernet/) remain visible.
