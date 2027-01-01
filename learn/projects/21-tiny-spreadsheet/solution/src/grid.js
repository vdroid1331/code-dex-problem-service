import { COLUMNS, ROWS } from "./sheet.js";

const MOVES = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };

/** The table: draws the values, and turns keys and clicks into changes. */
export function createGrid(place, { sheet, change, undo, redo }) {
  const table = document.createElement("table");
  const head = table.createTHead().insertRow();
  for (const name of ["", ...COLUMNS]) head.append(Object.assign(document.createElement("th"), { textContent: name, scope: "col" }));
  const body = table.createTBody();
  const cells = Array.from({ length: ROWS }, (_, row) => {
    const line = body.insertRow();
    line.append(Object.assign(document.createElement("th"), { textContent: row + 1, scope: "row" }));
    return COLUMNS.map((column) => {
      const cell = line.insertCell();
      cell.tabIndex = -1;
      cell.dataset.name = `${column}${row + 1}`;
      return cell;
    });
  });
  place.replaceChildren(table);

  let current = cells[0][0];
  current.tabIndex = 0;
  const go = (cell) => {
    current.tabIndex = -1;
    current = cell;
    current.tabIndex = 0;
    current.focus();
  };
  const step = (cell, [right, down]) => {
    const row = cells.findIndex((line) => line.includes(cell));
    const column = cells[row].indexOf(cell);
    return cells[row + down]?.[column + right] ?? cell;
  };

  function draw() {
    for (const cell of cells.flat()) if (!cell.querySelector("input")) cell.textContent = sheet.value(cell.dataset.name);
  }

  function edit(cell, text) {
    const input = document.createElement("input");
    input.value = text;
    input.setAttribute("aria-label", cell.dataset.name);
    let isOver = false;
    const close = (isSaved) => {
      if (isOver) return;
      isOver = true;
      const { value } = input;
      input.remove();
      if (isSaved) change(cell.dataset.name, value);
      draw();
    };
    input.addEventListener("keydown", (event) => {
      event.stopPropagation();
      if (event.key !== "Enter" && event.key !== "Escape") return;
      event.preventDefault();
      close(event.key === "Enter");
      go(event.key === "Enter" ? step(cell, [0, 1]) : cell);
    });
    input.addEventListener("blur", () => close(true));
    cell.replaceChildren(input);
    input.focus();
  }

  table.addEventListener("keydown", (event) => {
    const { key } = event;
    const isCommand = event.ctrlKey || event.metaKey;
    if (isCommand && key === "z") undo();
    else if (isCommand && key === "y") redo();
    else if (isCommand || event.altKey) return;
    else if (key in MOVES) go(step(current, MOVES[key]));
    else if (key === "Enter") edit(current, sheet.text(current.dataset.name));
    else if (key === "Delete" || key === "Backspace") change(current.dataset.name, "");
    else if (key.length === 1) edit(current, key);
    else return;
    event.preventDefault();
  });
  const cellOf = (event) => event.target.closest("td");
  table.addEventListener("click", (event) => {
    if (cellOf(event) && !event.target.closest("input")) go(cellOf(event));
  });
  table.addEventListener("dblclick", (event) => {
    if (cellOf(event) && !event.target.closest("input")) edit(cellOf(event), sheet.text(cellOf(event).dataset.name));
  });
  return { draw };
}
