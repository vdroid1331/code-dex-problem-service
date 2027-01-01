/** "12.5" are 1250 cents. null, if it isn't an amount of money. */
export function toCents(text) {
  const [, whole, part = ""] = text.trim().match(/^(\d+|\d{1,3}(?:,\d{3})+)(?:\.(\d{1,2}))?$/) ?? [];
  if (whole === undefined) return null;
  const cents = Number(whole.replaceAll(",", "")) * 100 + Number(part.padEnd(2, "0"));
  return cents > 0 ? cents : null;
}

/** 123456 cents are "1,234.56". */
export function format(cents) {
  return `${Math.floor(cents / 100).toLocaleString("en")}.${String(cents % 100).padStart(2, "0")}`;
}

export const sumOf = (expenses) => expenses.reduce((sum, { cents }) => sum + cents, 0);
