---
title: Errors & exceptions
seoTitle: Handle Google Sheets API errors and rate limits
order: 9
summary: Handle GSABError exceptions in Python and JavaScript, including auth, permission, validation, duplicate key, and Google Sheets rate-limit retries.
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
| `AuthError` | HTTP 401. Not authenticated, or the saved session expired/was revoked → run `gsab auth login`. |
| `ConnectionError` | Could not reach Google (network drop/timeout). Check your connection. |
| `NotFoundError` | HTTP 404. The spreadsheet or tab does not exist. Check the id and tab name. Google also says this for a sheet GSAB may not reach: run `gsab open` with its link. |
| `PermissionDeniedError` | HTTP 403, permission denied. The default login reaches the sheets GSAB created and the ones you chose. For another sheet, run `gsab open` with its link. With a service account, share the sheet with that account's email. |
| `QuotaExceededError` | HTTP 429 or a quota-related 403. Wait before trying again. |
| `ValidationError` | A record, filter, argument or query was rejected (also a `ValueError` in Python). |
| `DuplicateKeyError` | A write would duplicate a `unique` / `primary_key` value. Use [`upsert()`](/docs/crud) to insert-or-update instead. |
| `ConflictError` | A row no longer has the values you passed as `expect`. Nothing was written. Read the rows again, then decide. See [Catch conflicting edits](/docs/crud#catch-conflicting-edits). |
| `EncryptionError` | An encrypted field is missing its key, or ciphertext cannot be decrypted. Check the Fernet key/configuration. |
| `PolicyError` | An [`AccessPolicy`](/docs/access-control) blocked the operation (read-only, sheet outside the allowlist, share role too high, or destructive op unconfirmed). |
| `APIError` | An unexpected Google Sheets API error. In Python, also an API that is switched off in your own Google Cloud project. JavaScript raises `PermissionDeniedError` for that. |

Google allows 60 reads and 60 writes a minute for each user, and 300 of each for a whole Google Cloud project ([current limits](https://developers.google.com/workspace/sheets/api/limits)).

Both clients use exponential backoff for temporary failures when a request is safe to repeat. Python retries `insert`, `delete`, `create_sheet`, `create_tab` and `chart` only after a rate limit.

For Sheets and Drive, JavaScript retries `GET`, `PUT`, `DELETE`, `HEAD` and `OPTIONS` up to four times on network failures, timeouts, HTTP 429, 500, 502, 503, 504 or a 403 containing `rateLimitExceeded`. A 401 allows one retry if the [credentials](/docs/authentication) can supply a different token. JavaScript never retries a `POST` automatically. That includes `insert()`, `update()` and `delete()`, even after a rate limit. Check the sheet before repeating a write whose result you didn't receive.
