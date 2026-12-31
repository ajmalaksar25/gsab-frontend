# gsab-frontend

Marketing site, documentation and live demo for **GSAB — Google Sheets as a Backend**.

Plain Next.js (App Router) + custom CSS. No Tailwind, minimal dependencies, easy to update.

## Develop

```bash
npm install
npm run dev      # http://localhost:3000
```

Useful commands:

```bash
npm run docs     # regenerate public/docs/*.md, search-index.json, llms.txt and llms-full.txt
npm test         # node:test unit tests for docs artifacts and the demo API
npm run build    # runs npm run docs first, then a production build
npm start        # serve the production build
```

## What's here

- `/` — landing page: a headline drawn in cells, a live sheet that turns over into the code that writes it, Python/JS samples and the install switcher.
- `/docs` — Markdown-rendered documentation from `content/docs/*.md` with Python/JS code tabs, copy buttons, Cmd+K search, on-page table of contents and raw `.md` twins. Canonical links/versions live in `lib/links.js`; run `npm run docs` after editing documentation.
- `/demo` — a live team directory backed by a public Google Sheet, plus a zero-backend playground for reading/querying any public sheet with `gsab-js` in the browser.
- `/api/demo` — write-only demo API used by the team directory (add/edit/delete/reset). Reads do **not** use this route; the browser reads the public sheet directly.

## Demo credentials

`/api/demo` writes with `gsab-js/node`. On Vercel (or another host), set the single secret:

```bash
GSAB_CREDENTIALS=...   # print it locally with: npx gsab-js env
```

For local development the API falls back to `loopbackAuth()`, reusing the `gsab auth login` sign-in when available. Never commit `GSAB_CREDENTIALS` or any Google OAuth secret.

## Edit

- Copy / sections live in `app/page.jsx` and `app/demo/page.jsx`.
- Design system (colours, type, spacing, motion) lives in `app/globals.css` under `:root` and `[data-theme="dark"]`.
- Font: Recursive, one variable family for people (casual) and code (mono), via `app/layout.jsx`.
- What the design means and how to extend it: `DESIGN.md`. The letters made of cells are in `lib/cells.js`.

## Deploy (Vercel)

Push this folder to a Git repo and import it on [vercel.com](https://vercel.com) — zero config.
Then add the custom domain **gsab.ajmalaksar.com** in the Vercel project's Domains settings and configure `GSAB_CREDENTIALS` if the demo writes should be enabled.
