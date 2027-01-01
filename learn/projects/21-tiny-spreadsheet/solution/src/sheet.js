import { evaluate } from "./formula.js";

export const COLUMNS = ["A", "B", "C", "D", "E"];
export const ROWS = 10;

const isNumber = (text) => text.trim() !== "" && Number.isFinite(Number(text));

/** The cells, without anything about the page. */
export function createSheet() {
  const texts = new Map();
  const known = new Map(); // values since the last change, or errors
  const open = new Set(); // those that are being computed

  function compute(cell) {
    const text = texts.get(cell) ?? "";
    if (!text.startsWith("=")) return isNumber(text) ? Number(text) : text;
    if (open.has(cell)) throw new Error("#CYCLE");
    open.add(cell);
    try {
      // 0.1 + 0.2 has a mistake in the 17th digit, which nobody wants to see
      return Number(evaluate(text.slice(1), numberOf).toPrecision(12));
    } finally {
      open.delete(cell);
    }
  }
  function valueOf(cell) {
    if (!known.has(cell)) {
      let value;
      try {
        value = compute(cell);
      } catch (error) {
        value = error;
      }
      known.set(cell, value);
    }
    return known.get(cell);
  }
  function numberOf(cell) {
    const value = valueOf(cell);
    if (value instanceof Error) throw value;
    if (value === "") return 0;
    if (typeof value !== "number") throw new Error("#ERROR");
    return value;
  }

  return {
    set(cell, text) {
      if (text === "") texts.delete(cell);
      else texts.set(cell, text);
      known.clear();
    },
    /** What was written */
    text: (cell) => texts.get(cell) ?? "",
    /** What to show */
    value(cell) {
      const value = valueOf(cell);
      return value instanceof Error ? value.message : value;
    },
    all: () => Object.fromEntries(texts),
  };
}
