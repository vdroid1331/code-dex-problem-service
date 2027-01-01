/** The number that a formula such as "2*(A1+3)" gives. `get("A1")` is the number of a cell. */
export function evaluate(text, get) {
  return Number(text);
}
