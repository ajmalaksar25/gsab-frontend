# Design system: two sides of a sheet

A sheet has a front, where people type, and a back, where code works. Everything on the site is on
one side or the other, and looks like it. `test/design.test.mjs` checks the rules a test can check.

| | Front | Back |
|---|---|---|
| Who | People | Code |
| Surface | `--front` | `--back`, only for short code on the home page, the demo and the AI agents page. Docs use `--back-tint` |
| Voice | Recursive, casual and proportional | Recursive, straight and monospaced |
| Marks | `--people`: selection, links, Ada's cursor | `--back`: code, app.py's cursor |

Blue means people and tomato means code. Neither is decoration.

- Content sits in numbered rows inside `.sheet`, separated by hairlines. There are no cards.
- The formula bar shows the real GSAB call for the thing being read or pointed at (`data-fx`).
- The signature detail is the 2 px blue selection with a fill handle at the bottom right. Selected
  things and buttons carry it.
- The memorable moments are the headline built from cells, the live sheet that turns over to show its
  code, the `#REF!` page, and the demo writing its own calls in the formula bar. Everything else
  stays quiet.
