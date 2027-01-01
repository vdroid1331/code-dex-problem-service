# A Tiny Spreadsheet
track: Frontend
level: hard
hours: 20
skills: parsing, graphs, keyboard, architecture
Cells with formulas that update each other, moved through with the arrow keys. Your own parser, and no library.
---
A spreadsheet is a small programming language with a table on top. You build both, and keep them apart: the part that computes knows nothing about the page, so it can be tested alone.

```mermaid
flowchart LR
  K[Keys and clicks] --> G[grid.js] --> S[sheet.js] --> F[formula.js]
  S -- values --> G
```

**Your files:** `src/main.js` imports `src/sheet.js` and `src/formula.js`. Keep these names and what they export, since the tests use them.

**In an interview, you can talk about** how `2+3*4` becomes a tree, in which order cells are computed, and how you notice a circle.
## formula: Read a formula
read: trees, stacks-and-queues
solve: interpreter-a-small-calculator-language
`evaluate(text, get)` in `src/formula.js` takes what comes after the `=`, and returns a number. `get("B2")` gives the number of another cell. If the formula can't be read, it throws an error.
> hint: One function for each level: sums are made of products, products of single things, and a single thing can be a number, a cell, or a sum in brackets.
> hint: First cut the text into pieces such as `12.5`, `A1`, `+` and `(`. What doesn't fit any of them is an error.
## sheet: Cells that know each other
read: graphs, caching
solve: back-and-back-again
`createSheet()` in `src/sheet.js` gives `set(cell, text)`, `text(cell)` with what was written, and `value(cell)` with what to show. A cell without a formula has a number or a text. If something is wrong, the value is `#ERROR`, `#DIV/0` or `#CYCLE`.
> hint: Compute a cell when somebody asks for it, and remember which ones are being computed at the moment. If you come to one of them again, it's a circle.
> hint: After each change, you may throw away all values you remembered. With a few hundred cells, nobody notices.
## grid: The table
solve: a-table-with-pages, the-draft-is-still-there
A table with the columns A to E and the rows 1 to 10, and a header for each. A double click or Enter opens a field with what was written, Enter saves it, and Escape leaves the cell as it was.
> hint: After each change, go through all cells and write their values. That is fifty of them.
## keys: Without a mouse
solve: tabs-with-a-keyboard, a-dialog-that-keeps-the-focus
The arrow keys move through the table, and Tab leaves it: only one cell can be reached with Tab. Whoever starts to type replaces what is in the cell, and Delete empties it.
> hint: The cell where one is has `tabindex="0"`, and all others have `-1`. Move both the number and the focus.
## keep: Save it
solve: undo-and-redo
What was written is there again after opening the page. Ctrl+Z undoes the last change, and Ctrl+Y does it again.
> hint: Keep two lists of changes: for each, the cell, the text before and the text after.
