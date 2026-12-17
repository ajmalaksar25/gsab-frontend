---
title: Errors & exceptions
order: 9
summary: One exception hierarchy with clear, actionable messages for people and LLM agents.
---

# Errors & exceptions

Every GSAB exception subclasses `GSABError`, so you can catch one type and read a plain-language, actionable message.

```python
from gsab import GSABError, AuthError, NotFoundError, ValidationError

try:
    await db.query("SELECT bogus")
except ValidationError as e:
    ...        # bad query / record / argument (also a ValueError)
except AuthError as e:
    ...        # not signed in; message says: run `gsab auth login`
except GSABError as e:
    ...        # anything else GSAB-related
```

```js
import { GSABError, AuthError, ValidationError } from "gsab-js";

try {
  await db.query("SELECT bogus");
} catch (e) {
  if (e instanceof ValidationError) {
    // bad query / record / argument
  } else if (e instanceof AuthError) {
    // not signed in, or the saved session expired
  } else if (e instanceof GSABError) {
    // anything else GSAB-related
  } else {
    throw e;
  }
}
```

| Exception | Meaning / what to do |
|---|---|
| `AuthError` | Not authenticated, or the saved session expired/was revoked → run `gsab auth login`. |
| `ConnectionError` | Could not reach Google (network drop/timeout). Check your connection. |
| `NotFoundError` | The spreadsheet or tab does not exist. Check the id and tab name. |
| `PermissionDeniedError` | The account may not access the spreadsheet, or the scope wasn't granted. |
| `QuotaExceededError` | Rate limit / quota hit. GSAB retries 429/5xx with backoff; try again later. |
| `ValidationError` | A record, filter, argument or query was rejected (also a `ValueError` in Python). |
| `DuplicateKeyError` | A write would duplicate a `unique` / `primary_key` value. Use [`upsert()`](/docs/crud) to insert-or-update instead. |
| `EncryptionError` | An encrypted field is missing its key, or ciphertext cannot be decrypted. Check the Fernet key/configuration. |
| `PolicyError` | An [`AccessPolicy`](/docs/access-control) blocked the operation (read-only, sheet outside the allowlist, share role too high, or destructive op unconfirmed). |
| `APIError` | An unexpected Google Sheets API error. |

GSAB automatically retries transient failures (429, 5xx, dropped connections, timeouts) with exponential backoff before raising. Both Python `gsab` (`0.11.0`) and `gsab-js` (`0.3.0`) share the core CRUD, connection, validation, and `PolicyError` types; `EncryptionError` is Python-only.
