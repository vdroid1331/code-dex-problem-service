// test: Amounts become cents
const { toCents } = load("src/money.js");
equal(["12.50", "12.5", "12", "0.07", "1,234.50", " 3 "].map(toCents), [1250, 1250, 1200, 7, 123450, 300]);
// test: No cent is lost, as with 1.15 * 100 or 4.35 * 100
const { toCents } = load("src/money.js");
equal(["1.15", "4.35", "8.2", "1.1"].map(toCents), [115, 435, 820, 110]);
// test: What isn't an amount is null
const { toCents } = load("src/money.js");
for (const text of ["", "abc", "-5", "1.234", "1.2.3", "1e3", "5 euros", "0"]) equal(toCents(text), null, `"${text}"`);
// test: Cents are written with two digits, and commas
const { format } = load("src/money.js");
equal([0, 7, 1250, 123456789].map(format), ["0.00", "0.07", "12.50", "1,234,567.89"]);
