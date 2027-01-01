// test: Numbers, and the four kinds of arithmetic
const { evaluate } = load("src/formula.js");
const cells = { A1: 2, A2: 3, B1: 10, B2: 0.5 };
const of = (text) => evaluate(text, (cell) => cells[cell] ?? 0);
equal(["7", "1.5", "1+2", "7-10", "6*7", "9/4"].map(of), [7, 1.5, 3, -3, 42, 2.25]);
// test: Products come before sums, and it goes from left to right
const { evaluate } = load("src/formula.js");
const cells = { A1: 2, A2: 3, B1: 10, B2: 0.5 };
const of = (text) => evaluate(text, (cell) => cells[cell] ?? 0);
equal(["2+3*4", "10-4-3", "100/10/5", "2*3+4*5"].map(of), [14, 3, 2, 26]);
// test: Brackets, minus signs and spaces
const { evaluate } = load("src/formula.js");
const cells = { A1: 2, A2: 3, B1: 10, B2: 0.5 };
const of = (text) => evaluate(text, (cell) => cells[cell] ?? 0);
equal(["(2+3)*4", "-3+5", "2*-3", "-(1+2)", " ( 1 + ( 2 ) ) "].map(of), [20, 2, -6, -3, 3]);
// test: Cells, in small letters, too
const { evaluate } = load("src/formula.js");
const cells = { A1: 2, A2: 3, B1: 10, B2: 0.5 };
const of = (text) => evaluate(text, (cell) => cells[cell] ?? 0);
equal(["A1+A2", "B1*B2", "a1*2", "C9"].map(of), [5, 5, 4, 0]);
// test: SUM adds all cells of an area
const { evaluate } = load("src/formula.js");
const cells = { A1: 2, A2: 3, B1: 10, B2: 0.5 };
const of = (text) => evaluate(text, (cell) => cells[cell] ?? 0);
equal(["SUM(A1:A2)", "SUM(A1:B2)", "sum(B2:A1)*2", "SUM(A1:A1)"].map(of), [5, 15.5, 31, 2]);
// test: What can't be read throws an error
const { evaluate } = load("src/formula.js");
const cells = { A1: 2, A2: 3, B1: 10, B2: 0.5 };
const of = (text) => evaluate(text, (cell) => cells[cell] ?? 0);
for (const text of ["", "1+", "(1", "1)", "1 2", "2**3", "A", "SUM(A1)", "HELLO(1)", "1;2", "1.2.3"]) {
  let value;
  try {
    value = of(text);
  } catch {
    continue;
  }
  throw new Error(`"${text}" can't be read, but gave ${value}`);
}
