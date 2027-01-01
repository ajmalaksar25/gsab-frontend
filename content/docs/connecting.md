---
title: Connecting
seoTitle: Connect to a Google Sheet from Python or JavaScript
order: 4
summary: Connect Python or JavaScript to Google Sheets using a cached login, service accounts, refresh tokens, existing sheet ids, or no-auth public reads.
---

# Connecting

**On your computer.** Run `gsab auth login` once. Python uses the cached login. Node uses the same OAuth client and opens a browser on its first sign-in.

```python
from gsab import SheetConnection

conn = SheetConnection()
```

```js
import { connect } from "gsab-js";
import { loopbackAuth } from "gsab-js/node";

const conn = connect({ auth: await loopbackAuth() });
```

**On a server or in CI.** Give the Python service account access to the sheet. For Node, set [`GSAB_CREDENTIALS`](/docs/javascript#deploying-vercel--serverless--ci) on the server.

```python
from gsab import SheetConnection

conn = SheetConnection(service_account_file="service-account.json")
```

```js
import { connect } from "gsab-js";
import { refreshTokenAuth } from "gsab-js/node";

const conn = connect({ auth: refreshTokenAuth() });
```

A [`SheetManager`](/docs/crud) binds the connection to a [schema](/docs/schemas). Python connects on first use.

## Use an existing spreadsheet

For a spreadsheet outside the default `drive.file` scope, request broader access with `--full`. The second command also selects your own OAuth client. Using `-c` alone keeps the default scope. See [Authentication](/docs/authentication).

```bash
gsab auth login --full
gsab auth login -c client_secret.json --full
```

```python
from gsab import SheetConnection, SheetManager

db = SheetManager(SheetConnection(), schema)
db.sheet_id = "1AbC...your-spreadsheet-id"   # the tab must match schema.name
rows = await db.read()
```

```js
import { connect } from "gsab-js";
import { FULL_SCOPES, loopbackAuth } from "gsab-js/node";

const db = connect({
  spreadsheetId: "1AbC...your-spreadsheet-id",
  auth: await loopbackAuth({ scopes: FULL_SCOPES }), // reach sheets gsab did not create
}).sheet(schema);             // schema.name selects the tab
const rows = await db.read();
```

For a **public** sheet, the JavaScript client can skip auth entirely: `connect(urlOrId).sheet().read()` runs directly in a browser.
