// test: Five columns and ten rows, with headers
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
equal(all("columnheader").map((header) => header.textContent.trim()).filter(Boolean), ["A", "B", "C", "D", "E"]);
equal(all("rowheader").map((header) => header.textContent.trim()), ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"]);
equal($$("tbody td").length, 50, "Cells");
// test: What is written is computed, and others follow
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
await write("B1", "=A1*2");
equal([shown("A1"), shown("B1")], ["5", "10"]);
await write("A1", "7");
equal(shown("B1"), "14");
// test: The field has the formula, and not the value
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
await write("A1", "=2+3");
await click(cellOf("A1"));
await press("Enter");
equal(input().value, "=2+3");
// test: Escape leaves the cell as it was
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
await click(cellOf("A1"));
await press("Enter");
await fill(input(), "99");
await press("Escape");
equal([shown("A1"), $$("td input").length], ["5", 0]);
// test: HTML in a cell stays text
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
await write("A1", "<b>bold</b>");
equal([shown("A1"), $$("td b").length], ["<b>bold</b>", 0]);
