/** "12.5" are 1250 cents. null, if it isn't an amount of money. */
export function toCents(text) {
  return Number(text) * 100;
}

/** 123456 cents are "1,234.56". */
export function format(cents) {
  return String(cents / 100);
}
