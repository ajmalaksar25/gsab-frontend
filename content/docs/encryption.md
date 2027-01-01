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
    Field("secret", FieldType.STRING, encrypted=True),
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
    secret: { type: "string", encrypted: true },
  },
});
const encryptionKey = randomBytes(32).toString("base64url") + "="; // store this safely, e.g. in an env var

const db = connect({ auth: await loopbackAuth() }).sheet(schema, { encryptionKey });
```

Without a key, GSAB raises `EncryptionError` and refuses to write plaintext. Keep the key out of source control and unchanged across runs, or old rows cannot be decrypted. Keep it out of browser code too: anyone who can open the page can read it.

Filter and sort encrypted fields with `read()`, which decrypts them first. `query()` runs at Google and sees only the encrypted text. People who can open the sheet still see its column names, row count and empty cells.
