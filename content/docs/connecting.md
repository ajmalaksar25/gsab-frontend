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

The default sign-in reaches the sheets GSAB created and the ones you choose. Choose a sheet once, in Google's own file window:

```bash
gsab open "https://docs.google.com/spreadsheets/d/..."
gsab open   # without a link: browse your sheets
```

It signs you in if needed and prints the sheet's tabs. Use the same link wherever GSAB takes a spreadsheet id. Copy it from the address bar or **Share**. A **Publish to web** link (`…/d/e/…`) lacks the spreadsheet id and raises `ValidationError`.

```python
from gsab import SheetConnection, SheetManager

link = "https://docs.google.com/spreadsheets/d/..."

# columns come from the header row, as text; a link to a tab opens that tab
db = await SheetManager.from_sheet(SheetConnection(), link)
rows = await db.read()

# for your own types, pass a schema instead; the tab must match schema.name
# db = SheetManager(SheetConnection(), schema, sheet_id=link)
```

```js
import { connect } from "gsab-js";
import { loopbackAuth } from "gsab-js/node";

const link = "https://docs.google.com/spreadsheets/d/...";
const sheets = connect({ spreadsheetId: link, auth: await loopbackAuth() });

// without a schema, a link to a tab opens that tab
const rows = await sheets.sheet().read();

// for your own types, pass a schema instead; schema.name selects the tab
// const db = sheets.sheet(schema);
```

One choice covers Python and Node, as long as you sign in to both with the same Google account and OAuth client. They use the same client by default, and Node asks you to sign in once.

To reach every sheet in your account without choosing (and every other file in your Drive), sign in with `gsab auth login --full`, or pass `{ scopes: FULL_SCOPES }` (from `gsab-js/node`) to `loopbackAuth()`. See [Authentication](/docs/authentication).

For a **public** sheet, the JavaScript client can skip auth entirely: `connect(urlOrId).sheet().read()` runs directly in a browser.

## Share a request budget (Python, Beta)

Google limits how many Sheets requests you can make each minute ([current limits](https://developers.google.com/workspace/sheets/api/limits)). Give a connection a budget, and its managers wait for a free slot instead of hitting that limit:

```python
conn = SheetConnection(reads_per_minute=60, writes_per_minute=60)
orders = await SheetManager.from_sheet(conn, "<orders sheet link>")
customers = await SheetManager.from_sheet(conn, "<customers sheet link>")
```

Set either budget to a positive integer. Omitted budgets are off. Managers on one connection can use the whole allowance at once. When the last 60 seconds are full, requests wait in arrival order for a slot.

Each Sheets API attempt counts, including retries. A batch counts once. An insert also reads headers or checks keys. Metadata and header reads count, including the lookup in `select().run()`. The Visualization query itself and Drive calls such as sharing use neither budget.

Leave room for other connections and processes using the same Google quota. A busy machine can send a request a little after its slot opens. Treat the budget as a target. GSAB still [retries rate limits](/docs/errors) with backoff.
