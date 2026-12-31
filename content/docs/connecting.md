---
title: Connecting
order: 4
summary: SheetConnection resolves credentials and builds the API client.
---

# Connecting

`SheetConnection` resolves credentials and builds the API client. With no arguments it uses your cached login.

```python
from gsab import SheetConnection

conn = SheetConnection()                 # easy mode (cached login)
await conn.connect()

# servers / CI:
conn = SheetConnection(service_account_file="service-account.json")
```

```js
import { connect } from "gsab-js";
import { loopbackAuth, refreshTokenAuth } from "gsab-js/node";

const conn = connect({ auth: await loopbackAuth() }); // easy mode (cached/browser login)

// servers / CI (GSAB_CREDENTIALS in the environment):
const serverConn = connect({ auth: refreshTokenAuth() });
```

A `SheetManager` (see [CRUD](/docs/crud)) binds this connection to a [schema](/docs/schemas) and connects lazily on first use, so calling `connect()` yourself is optional.

## Use an existing spreadsheet

Easy mode (`drive.file`) covers sheets GSAB created. To work with a spreadsheet you already have, set its id directly — and use **DIY auth** (`gsab auth login --full`, or your own OAuth client with `-c`) so the broader scope can reach it. See [Authentication](/docs/authentication).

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
