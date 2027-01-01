// test: Numbers, texts and formulas
const sheet = load("src/sheet.js").createSheet();
const put = (cells) => Object.entries(cells).forEach(([cell, text]) => sheet.set(cell, text));
const show = (...cells) => cells.map((cell) => String(sheet.value(cell)));
put({ A1: "4", A2: "Rent", A3: "=A1*2.5" });
equal(show("A1", "A2", "A3", "B7"), ["4", "Rent", "10", ""]);
equal([sheet.text("A3"), sheet.text("B7")], ["=A1*2.5", ""]);
// test: A change reaches cells that need others that need it
const sheet = load("src/sheet.js").createSheet();
const put = (cells) => Object.entries(cells).forEach(([cell, text]) => sheet.set(cell, text));
const show = (...cells) => cells.map((cell) => String(sheet.value(cell)));
put({ C1: "=B1+1", B1: "=A1+1", A1: "1" });
equal(show("C1"), ["3"]);
sheet.set("A1", "10");
equal(show("B1", "C1"), ["11", "12"]);
// test: Dividing by zero, and what depends on it
const sheet = load("src/sheet.js").createSheet();
const put = (cells) => Object.entries(cells).forEach(([cell, text]) => sheet.set(cell, text));
const show = (...cells) => cells.map((cell) => String(sheet.value(cell)));
put({ A1: "=1/0", A2: "=A1+1", A3: "=1/B9", A4: "5" });
equal(show("A1", "A2", "A3", "A4"), ["#DIV/0", "#DIV/0", "#DIV/0", "5"]);
// test: Formulas that can't be read, or use a text
const sheet = load("src/sheet.js").createSheet();
const put = (cells) => Object.entries(cells).forEach(([cell, text]) => sheet.set(cell, text));
const show = (...cells) => cells.map((cell) => String(sheet.value(cell)));
put({ A1: "=1+", A2: "Rent", A3: "=A2*2", A4: "=A1" });
equal(show("A1", "A3", "A4"), ["#ERROR", "#ERROR", "#ERROR"]);
// test: Circles are found, and can be opened again
const sheet = load("src/sheet.js").createSheet();
const put = (cells) => Object.entries(cells).forEach(([cell, text]) => sheet.set(cell, text));
const show = (...cells) => cells.map((cell) => String(sheet.value(cell)));
put({ A1: "=B1", B1: "=C1+1", C1: "=A1", D1: "=D1" });
equal(show("A1", "B1", "C1", "D1"), ["#CYCLE", "#CYCLE", "#CYCLE", "#CYCLE"]);
sheet.set("C1", "1");
equal(show("A1", "B1", "C1"), ["2", "2", "1"]);
// test: 0.1 + 0.2 is 0.3, as people expect
const sheet = load("src/sheet.js").createSheet();
const put = (cells) => Object.entries(cells).forEach(([cell, text]) => sheet.set(cell, text));
const show = (...cells) => cells.map((cell) => String(sheet.value(cell)));
put({ A1: "0.1", A2: "0.2", A3: "=A1+A2", A4: "=1/3" });
equal(show("A3"), ["0.3"]);
ok(/^0\.33333\d*$/.test(show("A4")[0]), `1/3 is shown as ${show("A4")[0]}`);
// test: Many cells are fast, although all lead to the same one
const sheet = load("src/sheet.js").createSheet();
const put = (cells) => Object.entries(cells).forEach(([cell, text]) => sheet.set(cell, text));
const show = (...cells) => cells.map((cell) => String(sheet.value(cell)));
put({ A1: "1" });
for (let row = 2; row <= 60; row++) sheet.set(`A${row}`, `=A${row - 1}+A${row - 1}`);
near(Number(sheet.value("A60")) / 2 ** 59, 1, "A60, compared with what is right", 1e-6);
