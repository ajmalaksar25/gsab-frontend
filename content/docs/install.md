---
title: Install
seoTitle: Install gsab for Python and gsab-js for JavaScript
order: 1
summary: Install gsab for Python (with optional pandas, MCP and TUI extras) via pip, or gsab-js for JavaScript and TypeScript via npm.
---

# Install

## Python

GSAB requires Python 3.10+.

```bash
pip install gsab              # core library + CLI
pip install "gsab[pandas]"    # + DataFrame support (to_dataframe / from_dataframe)
pip install "gsab[mcp]"       # + the MCP server (gsab mcp)
pip install "gsab[tui]"       # + the access-control TUI (gsab tui)
```

If `pip` or `gsab` is not found, or `pip` reports an externally managed environment, [install uv](https://docs.astral.sh/uv/getting-started/installation/) and run `uv tool install gsab` (or `"gsab[mcp]"`). Then run `uv tool update-shell` and open a new terminal. This gives you the `gsab` command; to import the library in a project, use `uv add gsab` there.

## JavaScript / TypeScript

Use Node 18+ for local sign-in. The client also runs in browsers and Edge runtimes. Public reads need no sign-in or API key.

```bash
npm install gsab-js
```

That's the whole install. To look around first, [try it without Google](/docs/introduction#try-it-without-google). Next, sign in once — see [Authentication](/docs/authentication) — or try a public sheet in the [live playground](/demo).
