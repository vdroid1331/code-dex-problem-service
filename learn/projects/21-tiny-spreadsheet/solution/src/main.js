import { createSheet } from "./sheet.js";
import { createGrid } from "./grid.js";
import { read, save } from "./storage.js";

const sheet = createSheet();
for (const [cell, text] of read()) sheet.set(cell, text);

const done = [];
const undone = [];
const put = (cell, text) => {
  sheet.set(cell, text);
  save(sheet.all());
  grid.draw();
};
function change(cell, text) {
  const before = sheet.text(cell);
  if (before === text) return;
  done.push({ cell, before, after: text });
  undone.length = 0;
  put(cell, text);
}
function undo() {
  const last = done.pop();
  if (!last) return;
  undone.push(last);
  put(last.cell, last.before);
}
function redo() {
  const last = undone.pop();
  if (!last) return;
  done.push(last);
  put(last.cell, last.after);
}

const grid = createGrid(document.getElementById("sheet"), { sheet, change, undo, redo });
grid.draw();
