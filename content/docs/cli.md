---
title: CLI reference
seoTitle: Use the gsab CLI for Google Sheets auth and CSV import
order: 10
summary: The gsab command — auth, MCP, TUI, scaffolding and utilities from your shell.
---

# CLI reference

The `gsab` command covers sign-in, diagnostics, project scaffolding, agent skills, the MCP server and the access-control TUI.

```bash
gsab --help          # or: gsab help
gsab help auth       # help for a specific command

gsab version

gsab auth login   [--full] [--client-secrets PATH] [--no-browser]
gsab auth status  [--json]
gsab auth logout

gsab open [LINK] [--no-browser]

gsab mcp [--read-only] [--policy FILE]
gsab tui [--policy FILE]

gsab skill list
gsab skill install [--project] [--portable] [--path DIR]

gsab doctor [--live] [--json]
gsab init [PATH] [--fastapi]
gsab import <CSV> [--title TITLE]
gsab cookbook list
gsab cookbook show <name> [--out FILE]
```

## Get productive fast

```bash
gsab init my-app --fastapi   # scaffold schema.py, app.py, README + a FastAPI api.py
gsab doctor --live           # check setup + a real create/write/read/query/delete round-trip
gsab import data.csv         # infer a schema and load a CSV into a new sheet (pandas extra)
gsab cookbook show charts    # print a ready recipe (or write it with --out)
```

`gsab init` won't overwrite existing files. Use `gsab doctor --json` for machine-readable checks. `gsab doctor --live` cleans up the throwaway sheet it makes.

- `gsab auth login`: browser sign-in; `--full` requests the broader scope, `-c/--client-secrets` uses your own OAuth client, `--no-browser` prints the URL instead of opening one.
- `gsab open`: choose sheets you already have in Google's file window, so GSAB can use them. With a link, the window offers only that sheet.
- `gsab auth status`: shows which credential sources are available (`--json` for machine output).
- `gsab auth logout`: removes the cached token.

## MCP server

`gsab mcp` starts a Model Context Protocol server over stdio so Claude, Codex, Cursor, Zed and other MCP clients can use your sheets as a database. Install the extra first, then point your client at command `gsab`, args `["mcp"]`:

```bash
pip install "gsab[mcp]"
gsab mcp --read-only                 # only open_sheet, columns, read and query
gsab mcp --policy team-policy.json   # allowlist + share-role cap + destructive confirms
```

The full tools table and client configuration snippets are in [MCP server](/docs/mcp).

## Access-control TUI *(Experimental)*

`gsab tui` opens a terminal cockpit for the same `AccessPolicy` model: edit guardrails, probe whether an operation would be allowed, and watch the live activity feed. Install the extra first:

```bash
pip install "gsab[tui]"
gsab tui                             # start from a permissive policy
gsab tui --policy team-policy.json   # open (and save back to) a profile
```

The same JSON profile can be passed to `gsab mcp --policy` — one policy across the library, MCP server and TUI. See [Access control](/docs/access-control).

## Skills for your coding agent

`gsab skill install` drops GSAB skills where coding agents look for them, so Claude Code (and others) know the real GSAB API:

```bash
gsab skill install              # → ~/.claude/skills (all your projects)
gsab skill install --project    # → ./.claude/skills (this repo only)
gsab skill install --portable   # also writes GSAB_LLMS.md to paste into ChatGPT, Codex, Cursor or any LLM
```

It ships two skills: **`gsab`** (core usage, API reference, recipes) and **`gsab-fastapi`** (a working FastAPI-on-GSAB CRUD pattern). `gsab skill list` shows what's available.
