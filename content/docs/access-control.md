---
title: Access control
seoTitle: Limit Google Sheets access with client-side guardrails
order: 10.7
summary: AccessPolicy — guardrails for what the library, the MCP server, the TUI, or an AI agent may do.
---

# Access control

An `AccessPolicy` is a small set of **guardrails** you construct in Python or JavaScript (`gsab-js`) and pass where you use GSAB — to a `SheetManager`, or to the MCP server. Save it as a small JSON profile to share the exact same config across Python, `gsab-js`, the MCP server, and the TUI.

> **What it is, honestly.** `AccessPolicy` is a *client-side guardrail* for safety, control and visibility — **not** the security boundary. The real boundary stays your OAuth **scope** and your permissions on the file. A determined caller of the raw library can ignore the policy; Google still enforces the real permissions.

Read-only mode blocks deletes even with confirmation. If you later allow writes, keep destructive confirmation on to require an explicit choice before deleting.

```python
from gsab import AccessPolicy, SheetConnection, SheetManager

policy = AccessPolicy(
    read_only=True,             # block every write / delete / share / lifecycle op
    allowed_sheets=None,        # None = any the credential can reach; or ["<id>", ...]
    allow_share=True,           # permit public sharing at all
    default_share_role="reader",
    max_share_role="writer",    # cap; "reader" forbids public-edit
    confirm_destructive=True,   # require confirm=True on delete / delete_sheet
    on_activity=print,          # one event per op — the feed a UI renders
)

db = SheetManager(SheetConnection(), schema, policy=policy)
```

```js
import { AccessPolicy, connect } from "gsab-js";

const policy = new AccessPolicy({
  readOnly: true,               // block every write / delete / share / lifecycle op
  allowedSheets: null,          // null = any the credential can reach; or ["<id>", ...]
  allowShare: true,             // permit public sharing at all
  defaultShareRole: "reader",
  maxShareRole: "writer",       // cap; "reader" forbids public-edit
  confirmDestructive: true,     // require { confirm: true } on delete / deleteSheet
  onActivity: console.log,      // one event per op
});

const conn = connect({ spreadsheetId, auth, policy });
const db = conn.sheet(schema); // inherits the connection policy
const restricted = conn.sheet(schema, {
  policy: new AccessPolicy({ readOnly: true, allowedSheets: [spreadsheetId] }),
});
```

## What it controls

| Field | Effect |
|---|---|
| `read_only` / `readOnly` | Blocks every mutation (create, tab creation, insert, update, upsert, delete, share, unshare, chart, rename, delete_sheet). |
| `allowed_sheets` / `allowedSheets` | An optional id allowlist **on top of** the `drive.file` scope floor. `None`/`null` = no extra restriction. A sheet GSAB *created* in this manager is always allowed. Python also accepts links here. JavaScript needs plain ids, so use ids in a profile that both share. |
| `allow_share` / `allowShare` | Whether `share()` may make a sheet public at all. |
| `default_share_role` / `defaultShareRole`, `max_share_role` / `maxShareRole` | The role `share()` uses by default, and the highest it may grant. Set `max_share_role="reader"` to forbid public-edit. |
| `confirm_destructive` / `confirmDestructive` | Requires explicit confirmation (`confirm=True` / `{ confirm: true }`) on `delete()`, `delete_all()` / `deleteAll()` and `delete_sheet()` / `deleteSheet()`. |
| `on_activity` / `onActivity` | A callback fired with an event dict after each op — the activity feed. Never breaks an operation. |

In JavaScript, a policy passed to `sheet()` replaces the connection policy for that manager. Include any restrictions you want to keep. GSAB checks `allowedSheets` before contacting Google. Omitting it has the same effect as `null`. The role aliases `viewer` and `editor` become `reader` and `writer`.

A blocked action raises **`PolicyError`** (part of both the Python and JS `GSABError` hierarchies).

## Share it as a profile

```python
policy.save("team-policy.json")            # JSON; the on_activity hook isn't stored
policy = AccessPolicy.load("team-policy.json")
```

```js
import { loadAccessPolicy, saveAccessPolicy } from "gsab-js/node";

// Reads and writes the exact same snake_case JSON profile Python uses:
saveAccessPolicy(policy, "team-policy.json");
const loaded = loadAccessPolicy("team-policy.json");
```

In any JavaScript runtime, `policy.toJSON()` returns the profile object. `AccessPolicy.fromJSON(textOrObject)` accepts either JSON text or an object. The profile omits `onActivity`. These are the defaults for a new JavaScript policy.

```json
{
  "read_only": false,
  "allowed_sheets": null,
  "allow_share": true,
  "default_share_role": "reader",
  "max_share_role": "writer",
  "confirm_destructive": false
}
```

## In the MCP server

The same profile guards an MCP agent — see [MCP server](/docs/mcp):

```bash
gsab mcp --read-only                 # only open_sheet, columns, read and query
gsab mcp --policy team-policy.json   # allowed sheets, share-role cap, destructive-confirm
```

With an allowlist, the server refuses to touch a sheet outside it **before any network call**.

## In the TUI *(Experimental)*

`gsab tui` opens a terminal cockpit over the same `AccessPolicy` — the sibling front-end to the MCP server, over the same core. Install the extra and launch it, optionally pointing at a profile:

```bash
pip install "gsab[tui]"
gsab tui                       # start from a permissive policy
gsab tui --policy team-policy.json   # open (and save back to) a profile
```

You get three panes:

- **Policy editor** — toggle `read_only` / `allow_share` / `confirm_destructive`, pick the default + max share role, and manage the allowed-sheets allowlist.
- **Probe** — pick an op (read, query, insert, upsert, update, delete, share, create) and a sheet id, and see whether it would be **allowed or blocked** — running the exact guardrail checks the library and MCP server apply.
- **Live activity feed** — the policy's `on_activity` events stream here as ops run. The policy on screen is a real `AccessPolicy`, so a `SheetManager` sharing it streams into the feed too.

Save from the TUI and the JSON profile is the same one `gsab mcp --policy` reads — one profile, three surfaces. *(Experimental — the API may still change; the TUI ships in the `gsab[tui]` extra.)*
