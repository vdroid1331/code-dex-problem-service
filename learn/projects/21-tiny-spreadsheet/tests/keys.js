// test: The arrow keys move through the table, and stop at its ends
const cellOf = (name) => $$("tbody tr")[Number(name.slice(1)) - 1].querySelectorAll("td")["ABCDE".indexOf(name[0])];
const shown = (name) => cellOf(name).textContent.trim();
const input = () => $("td input");
const write = async (name, text) => {
  await click(cellOf(name));
  await press("Enter");
  ok(input(), `Enter on ${name} has to open a field`);
  await fill(input(), text);
  await press("Enter");
};
await click(cellOf("A1"));
for (const key of ["ArrowDown", "ArrowDown", "ArrowRight"]) await press(key);
ok(document.activeElement === cellOf("B3"), "The focus has to be in B3");
for (const key of ["ArrowLeft", "ArrowLeft", "ArrowUp", "ArrowUp", "ArrowUp"]) await press(key);
ok(document.activeElement === cellOf("A1"), "The focus has to be in A1");
// test: Tab stops at one cell only, and that is where one was
const cellOf = (name) => $$("tbody tr")[Number(name.slice(1)) - 1].querySelectorAll("td")["ABCDE".indexOf(name[0])];
const shown = (name) => cellOf(name).textContent.trim();
const input = () => $("td input");
const write = async (name, text) => {
  await click(cellOf(name));
  await press("Enter");
  ok(input(), `Enter on ${name} has to open a field`);
  await fill(input(), text);
  await press("Enter");
};
const stops = () => tabStops().filter((element) => element.localName === "td");
equal(stops().length, 1, "Cells that Tab stops at");
await click(cellOf("C4"));
await press("ArrowDown");
ok(stops().length === 1 && stops()[0] === cellOf("C5"), "It has to be C5 now");
// test: After Enter, one is a row further down
const cellOf = (name) => $$("tbody tr")[Number(name.slice(1)) - 1].querySelectorAll("td")["ABCDE".indexOf(name[0])];
const shown = (name) => cellOf(name).textContent.trim();
const input = () => $("td input");
const write = async (name, text) => {
  await click(cellOf(name));
  await press("Enter");
  ok(input(), `Enter on ${name} has to open a field`);
  await fill(input(), text);
  await press("Enter");
};
await write("B2", "1");
ok(document.activeElement === cellOf("B3"), "The focus has to be in B3");
// test: Typing begins with an empty field
const cellOf = (name) => $$("tbody tr")[Number(name.slice(1)) - 1].querySelectorAll("td")["ABCDE".indexOf(name[0])];
const shown = (name) => cellOf(name).textContent.trim();
const input = () => $("td input");
const write = async (name, text) => {
  await click(cellOf(name));
  await press("Enter");
  ok(input(), `Enter on ${name} has to open a field`);
  await fill(input(), text);
  await press("Enter");
};
await write("A1", "old");
await click(cellOf("A1"));
await press("7");
ok(input(), "A field has to open");
ok(!input().value.includes("old"), `The field has "${input().value}"`);
// test: Delete empties a cell
const cellOf = (name) => $$("tbody tr")[Number(name.slice(1)) - 1].querySelectorAll("td")["ABCDE".indexOf(name[0])];
const shown = (name) => cellOf(name).textContent.trim();
const input = () => $("td input");
const write = async (name, text) => {
  await click(cellOf(name));
  await press("Enter");
  ok(input(), `Enter on ${name} has to open a field`);
  await fill(input(), text);
  await press("Enter");
};
await write("A1", "5");
await write("B1", "=A1+1");
await click(cellOf("A1"));
await press("Delete");
equal([shown("A1"), shown("B1")], ["", "1"]);
// test: In the field, the arrow keys belong to the text
const cellOf = (name) => $$("tbody tr")[Number(name.slice(1)) - 1].querySelectorAll("td")["ABCDE".indexOf(name[0])];
const shown = (name) => cellOf(name).textContent.trim();
const input = () => $("td input");
const write = async (name, text) => {
  await click(cellOf(name));
  await press("Enter");
  ok(input(), `Enter on ${name} has to open a field`);
  await fill(input(), text);
  await press("Enter");
};
await click(cellOf("B2"));
await press("Enter");
await press("ArrowLeft");
ok(input() && document.activeElement === input(), "The field has to stay open, with the focus");
