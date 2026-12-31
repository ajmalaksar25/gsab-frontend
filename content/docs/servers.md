---
title: Servers & CI
order: 11
summary: Use a service account for headless environments.
---

# Servers & CI

For headless environments, use a service account. Create one in Google Cloud, download its key, and **share the target spreadsheet with the service account's email** so it can edit.

```bash
export GSAB_SERVICE_ACCOUNT=/path/to/service-account.json
python your_app.py     # SheetConnection() picks it up automatically
```

`GOOGLE_APPLICATION_CREDENTIALS` is also honoured, so GSAB works out of the box wherever Google application-default credentials are already configured.

On Node or Edge servers with `gsab-js`, use `serviceAccountAuth()`, which reads `GSAB_SERVICE_ACCOUNT_JSON`, or `refreshTokenAuth()`, which reads `GSAB_CREDENTIALS`. See the [JavaScript client](/docs/javascript).
