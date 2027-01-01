// test: Everything is there when the page is opened again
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
await openAgain();
equal([shown("A1"), shown("B1")], ["5", "10"]);
// test: It works with broken and with blocked storage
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
for (const key of Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i))) localStorage.setItem(key, "{broken");
await openAgain();
equal($$("tbody td").length, 50, "Cells after a broken text");
await openAgain({ hasStorage: false });
await write("A1", "6");
equal(shown("A1"), "6", "Without storage");
// test: Ctrl+Z undoes, and Ctrl+Y does it again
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
await write("A1", "1");
await write("A1", "2");
await write("B1", "=A1");
await click(cellOf("E9"));
for (let i = 0; i < 2; i++) await press("z", { ctrlKey: true });
equal([shown("A1"), shown("B1")], ["1", ""]);
for (let i = 0; i < 2; i++) await press("y", { ctrlKey: true });
equal([shown("A1"), shown("B1")], ["2", "2"]);
// test: A new change after undoing forgets what was undone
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
await write("A1", "1");
await write("A1", "2");
await press("z", { ctrlKey: true });
await write("A1", "3");
await press("y", { ctrlKey: true });
equal(shown("A1"), "3");
