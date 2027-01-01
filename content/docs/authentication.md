---
title: Authentication
seoTitle: Google Sheets API in Python without a Google Cloud project
order: 2
summary: Write to Google Sheets from Python after one browser sign-in, without your own Google Cloud project. Uses Google's API and OAuth underneath.
---

# Authentication

Write to a Google Sheet from Python after one browser sign-in, without creating your own Google Cloud project or service account. JavaScript can [read a public sheet](/docs/javascript#read-a-public-sheet--no-auth-no-api-key) with no sign-in at all.

GSAB still uses the Google Sheets API and OAuth underneath. The `gsab` package on PyPI ships with a bundled Desktop OAuth client, so you do not have to set up a Cloud project, consent screen, or client credentials yourself.

```bash
pip install gsab
```

```python
import asyncio
from gsab import Field, FieldType, Schema, SheetConnection, SheetManager

schema = Schema("notes", [
    Field("id", FieldType.INTEGER, primary_key=True),
    Field("text", FieldType.STRING),
])

async def main():
    db = SheetManager(SheetConnection(interactive=True), schema)
    sheet_id = await db.create_sheet("My Notes")
    await db.insert({"id": 1, "text": "Hello from Python"})
    rows = await db.read()
    print(sheet_id, rows)

asyncio.run(main())
```

```js
import { connect } from "gsab-js";
import { loopbackAuth } from "gsab-js/node";

const auth = await loopbackAuth();
const db = connect({ auth }).sheet({
  name: "notes",
  fields: {
    id: { type: "integer", primaryKey: true },
    text: { type: "string", required: true },
  },
});
const sheetId = await db.createSheet("My Notes");
await db.insert({ id: 1, text: "Hello from Node" });
console.log(sheetId, await db.read());
```

If GSAB finds no credentials, `SheetConnection(interactive=True)` opens your browser to sign in and caches the token. Later runs reuse it. If Google rejects the saved login, run `gsab auth login` again.

For Node, first run `gsab auth login` to save the Desktop OAuth client or [supply your own client file](/docs/javascript#writes-node). Node signs in separately and caches its own token.

For a server, use a [refresh token](/docs/javascript#deploying-vercel--serverless--ci) or service account. For a browser, use [Google Identity Services](/docs/javascript#edge-runtimes--browser-sign-in).

JavaScript credentials supply `getToken()`, which returns a promise for an access token or `null` for public reads. An optional `invalidate()` clears a cached token. `refreshTokenAuth`, `serviceAccountAuth` and `gisAuth` reuse tokens until 60 seconds before expiry. Concurrent callers share a refresh. Node's `loopbackAuth` delegates refresh to `google-auth-library`. See [retry behavior](/docs/errors) for expired tokens.

## Default scope and existing sheets

By default, GSAB requests only the minimal, non-sensitive `drive.file` scope. With it, GSAB reaches the sheets it created and the ones you choose.

To use a sheet you already have, choose it in Google's own file window:

```bash
gsab open "https://docs.google.com/spreadsheets/d/..."
gsab open   # without a link: browse your sheets
```

This adds the chosen sheet to what GSAB can reach. You can edit it if your Google account can. Use its link as the sheet id in your code. See [Use an existing spreadsheet](/docs/connecting#use-an-existing-spreadsheet).

## Sign in from the CLI

**Easy mode (default).** Sign in once in your browser with the `drive.file` scope. No Google Cloud project is required from your users, and your Python code can then use plain `SheetConnection()`.

```bash
gsab auth login
```

Pass `--no-browser` if you want the CLI to print the sign-in URL instead of opening a browser.

**DIY mode.** `-c` (`--client-secrets`) selects your own OAuth client JSON and keeps the default `drive.file` scope. `--full` requests access to all your spreadsheets and Drive files, for when choosing sheets with `gsab open` is not enough. Use both flags together for wider access with your own client.

```bash
gsab auth login -c client_secret.json
gsab auth login --full
gsab auth login -c client_secret.json --full
```

Check or clear the cached token:

```bash
gsab auth status      # which credential sources are available
gsab auth logout      # remove the cached token
```

## Non-interactive auth

When you run on a server or in CI, the resolver checks these sources in order: a service account, then a cached login token, then gcloud ADC. Point at a service account with an environment variable:

```bash
export GSAB_SERVICE_ACCOUNT=/path/to/service-account.json
# (GOOGLE_APPLICATION_CREDENTIALS is also honoured)
```

In code, credentials resolve automatically, or you can resolve them yourself:

```python
from gsab import resolve_credentials

creds = resolve_credentials()        # service account / cached token / ADC
```

## Token storage and macOS Keychain

Python stores tokens in your OS keychain (keyring), with a `0600`-file fallback.

**macOS: stop the Keychain password prompt.** If every `gsab` command re-asks for your Keychain password, that is macOS prompting because the CLI binary is not in the keychain item's ACL. Either click **"Always Allow"** when prompted, or skip the keychain and use the token file:

```bash
export GSAB_NO_KEYRING=1   # store the token in a 0600 file instead of the Keychain
```

## Staying up to date

The CLI prints a one-line notice to `stderr` when a newer `gsab` is on PyPI. It checks at most once a day, caches the result, uses a 1.5-second timeout, and never fails a command (it is skipped for `gsab mcp`). Silence it with `GSAB_NO_UPDATE_CHECK=1`.
