# Design system: two sides of a sheet

A sheet has a front, where people type, and a back, where code works. Everything on the site is on
one side or the other, and looks like it.

| | Front | Back |
|---|---|---|
| Who | People | Code |
| Surface | `--front`, cool white (near-black blue in dark mode) | `--back`, tomato |
| Voice | Recursive, casual and proportional | Recursive, straight and monospaced |
| Marks | `--people`, blue: selection, links, Ada's cursor | `--back`: code, app.py's cursor |

## Type
One variable font, Recursive. Its casual and mono axes carry the two voices, so the same letters
change character when something moves from one side to the other. Set `--voice-people` or
`--voice-code`, never a second family.

## The page is a sheet
- Content sits in rows inside `.sheet`. The left gutter numbers each `.row`. Rows grow with their
  content, as they do in a spreadsheet. Lines are hairlines in `--grid`. There are no cards.
- The formula bar in the header shows the real GSAB call for the thing being read or pointed at.
  Put it in `data-fx`. It has to be valid GSAB, or it does not go in.
- Site navigation is the sheet tabs at the bottom edge, in reach of a thumb.
- Corners are square. A selected thing has a 2 px blue border and a small fill handle at the
  bottom right. Buttons carry the handle too. This is the signature detail.

- Docs are numbered the same way: one row per `h2`. The page list on the left is a column of cells
  with the current page selected.
- Search opens as a selected cell over the header, and its results are numbered rows.

## Memorable moments
1. The headline is built out of cells, tall enough to cast sides. Code wrote "A database", people
   wrote the rest. Visitors can fill and clear cells.
2. The live sheet turns over, row by row, as you scroll. Each row's back is the line of code that
   would insert it.

3. A missing page is a giant `#REF!`, built from the same cells.
4. On the demo, every change you make to the sheet writes its own GSAB call in the formula bar.

Everything else stays quiet.

## Colour
Values are in `app/globals.css`, in OKLCH, for both themes. Blue means people and tomato means code.
Neither is decoration. A full tomato surface is for short code on the home page and the demo.
Long reading (docs) uses `--back-tint`. No gradients, no glows, no shadows for decoration.

## Motion
Ease out, `cubic-bezier(0.16, 1, 0.3, 1)`, 120 to 300 ms for controls. The turn follows the scroll
position. With reduced motion nothing turns and the code is shown below the sheet instead.

## Space
Multiples of 4. Gutter 48 px, 28 px on a phone. Row padding `--pad`.
