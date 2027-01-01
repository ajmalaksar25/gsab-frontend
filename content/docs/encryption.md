---
title: Field encryption
seoTitle: Encrypt Google Sheets fields with Fernet in Python
order: 8
summary: Encrypt sensitive Google Sheets fields with Fernet before writing and decrypt them on read. Python-only.
---

# Field encryption

Field encryption is Python-only. Fields flagged `encrypted=True` are encrypted with Fernet before they reach the sheet and decrypted on read. Pass `encryption_key` to `SheetManager`, or set the `ENCRYPTION_KEY` environment variable.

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

Without a key, `SheetManager` raises `EncryptionError` and refuses to write plaintext. Keep the key out of source control and unchanged across runs, or old rows cannot be decrypted. In `gsab-js`, `encrypted: true` raises `ValidationError`.
