---
title: MCP server
seoTitle: Google Sheets MCP server for Claude Code, Codex and Cursor
order: 10.5
summary: Run a Google Sheets MCP server for Claude Code, Codex, and Cursor. Give your agent a sheet your team can open, with access controls and no Cloud project.
---

# MCP server

`gsab mcp` runs a local [Model Context Protocol](https://modelcontextprotocol.io) server over stdio so your AI agent can read and write a Google Sheet that your team can open in a browser. By default it reaches only the sheets GSAB created and the ones you choose, and you do not need a Google Cloud project to set it up.

MCP is an open standard. GSAB works the same way with Claude Code, Claude Desktop, Codex, Cursor, Zed, Cline, OpenCode, Continue, and any other client that can start a local stdio server. For a worked example and things to ask, see [Connect an AI agent to Google Sheets](/ai-agents).

## Quick setup for Claude Code

Install the MCP extra, sign in once with Google, and register the Google Sheets MCP server in Claude Code:

```bash
pip install "gsab[mcp]"
gsab auth login          # one-time (or set GSAB_SERVICE_ACCOUNT for headless)
claude mcp add gsab -- gsab mcp
```

Check that a sign-in is saved and that Claude Code can start the server:

```bash
gsab auth status
claude mcp list
```

Neither command proves that Google accepts the sign-in. To test the whole setup, ask Claude to create a test sheet and return its URL. Inside a Claude Code session, `/mcp` also shows the server's status.

## Configure your client

Every client starts the same local stdio server: command `gsab` with args `["mcp"]`, or `gsab mcp` if it asks for one command line.

### Codex

Register the server with the Codex CLI and check the list:

```bash
codex mcp add gsab -- gsab mcp
codex mcp list
```

You can also run `/mcp` inside the `codex` TUI, or add the server directly to `~/.codex/config.toml` (or `.codex/config.toml` in a trusted project):

```toml
[mcp_servers.gsab]
command = "gsab"
args = ["mcp"]
```

### Cursor

Add `gsab` to `.cursor/mcp.json` (project) or `~/.cursor/mcp.json` (global):

```json
{
  "mcpServers": {
    "gsab": { "command": "gsab", "args": ["mcp"] }
  }
}
```

### Claude Desktop and other MCP clients

The command is the same everywhere. The settings format depends on the client:

- **Claude Desktop**: open Settings → Developer → Edit Config and add the `mcpServers` block above to `claude_desktop_config.json`. If the file already has `mcpServers`, add only the `gsab` entry to it. Then quit Claude Desktop completely and open it again.
- **Zed / Cline / Continue / OpenCode**: add a local stdio server with command `gsab` and args `["mcp"]`, in the format that client's MCP docs show.

If `gsab` is not on the client's `PATH`, use the absolute path to the `gsab` executable as `command`. `where.exe gsab` prints it on Windows, `which gsab` on macOS and Linux. In JSON, write each `\` as `\\`.

## Example conversation

This example uses sample data to show the tool calls an agent makes with `gsab mcp`.

> **You:** Create a Google Sheet called "Sample Bug Triage" with columns `id`, `title`, `owner`, and `status`, using `id` as the primary key. Add two sample rows and share a read-only link for the team.

The agent calls:

```text
create_sheet(
  title="Sample Bug Triage",
  columns=["id", "title", "owner", "status"],
  primary_key="id"
)
# -> {"sheet_id": "<sheet_id>", "url": "https://docs.google.com/spreadsheets/d/<sheet_id>/edit"}

insert(
  sheet_id="<sheet_id>",
  row={"id": "BUG-1", "title": "Login button clipped on mobile", "owner": "Sam", "status": "open"}
)
# -> "inserted 1 row"

insert(
  sheet_id="<sheet_id>",
  row={"id": "BUG-2", "title": "CSV export drops header", "owner": "Lee", "status": "open"}
)
# -> "inserted 1 row"

share(sheet_id="<sheet_id>", role="reader")
# -> {"url": "...", "csv_url": "...", "role": "reader"}
```

> **You:** Mark `BUG-1` as `fixed` and list the open bugs.

The agent calls:

```text
update(
  sheet_id="<sheet_id>",
  filters={"id": "BUG-1"},
  changes={"status": "fixed"}
)
# -> "updated 1 row(s)"

read(sheet_id="<sheet_id>", filters={"status": "open"})
# -> [{"id": "BUG-2", "title": "CSV export drops header", "owner": "Lee", "status": "open"}]
```

Anyone with the link can open the sheet in Google Sheets and see the updated rows.

## Use a sheet you already have

Paste the sheet's link into the chat and say what you need. If GSAB cannot reach that sheet yet, the agent calls `open_sheet`, and Google's own file window opens in your browser. Choose the sheet there, and the agent carries on. This adds only the sheet you choose. The agent can edit it if your Google account can.

If no window opens, run `gsab open` with the sheet's link in a terminal. To give the agent every sheet and file in your Drive instead, sign in with `gsab auth login --full` (see [Authentication](/docs/authentication)).

## Tools

| Tool | What it does |
|---|---|
| `create_sheet(title, columns, primary_key?)` | Create a sheet; returns its id + URL. If supplied, `primary_key` must name one of the `columns`. It enables enforced uniqueness + `upsert` until the server restarts. |
| `open_sheet(link?)` | Use a sheet you already have. Opens Google's file window if GSAB has no access yet; returns the sheet's title and tabs. |
| `columns(sheet_id)` | List the column names. |
| `insert(sheet_id, row)` | Add a row. |
| `read(sheet_id, filters?, limit?)` | Read rows; filter by `{col: value}` or `{col: {op: value}}`. |
| `update(sheet_id, filters, changes, expect?)` | Update matching rows. With `expect`, writes nothing if a row no longer has those values. |
| `delete(sheet_id, filters, confirm?, expect?)` | Delete matching rows, permanently. Needs `confirm=True` when the policy requires confirmation. |
| `upsert(sheet_id, row, key?)` | Insert or update on the key (default: the primary key). After a restart, pass `key`. |
| `query(sheet_id, sql)` | Server-side query (columns are letters: `SELECT A, B WHERE C = 'x'`). |
| `share(sheet_id, role?)` | Make it public (`reader`/`commenter`/`writer`); returns the link + CSV URL. |

Every `sheet_id` also takes the sheet's link, and a link to a tab works on that tab. Columns are treated as text. The server reuses your GSAB credentials, so it only ever touches the sheets you have authorized.

Useful env vars: `GSAB_NO_KEYRING=1` (skip the macOS Keychain prompt), `GSAB_SERVICE_ACCOUNT` (headless auth).

## Access control

Run the server under an [`AccessPolicy`](/docs/access-control) to limit what an agent can do with flags instead of extra environment variables:

```bash
gsab mcp --read-only                 # only open_sheet, columns, read, and query (no writes, deletes, or sharing)
gsab mcp --policy team-policy.json   # allowed sheets, share-role cap, destructive-confirm
```

Pass the same flags in your client configuration, for example `claude mcp add gsab -- gsab mcp --read-only` or `"args": ["mcp", "--policy", "team-policy.json"]`.

With `allowed_sheets` set, the server refuses any existing sheet outside the list **before it makes a network call**. Sheets the agent creates stay usable until the server restarts. After removing rows, the `delete` tool returns a "permanent, cannot be undone" warning.
