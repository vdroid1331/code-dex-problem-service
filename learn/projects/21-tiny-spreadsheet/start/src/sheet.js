import { evaluate } from "./formula.js";

export const COLUMNS = ["A", "B", "C", "D", "E"];
export const ROWS = 10;

/** The cells, without anything about the page. */
export function createSheet() {
  const texts = new Map();
  return {
    set: (cell, text) => void texts.set(cell, text),
    /** What was written */
    text: (cell) => texts.get(cell) ?? "",
    /** What to show */
    value: (cell) => {
      const text = texts.get(cell) ?? "";
      return text.startsWith("=") ? evaluate(text.slice(1), () => 0) : text;
    },
  };
}
