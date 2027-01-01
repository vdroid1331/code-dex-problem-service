const KEY = "expenses";

const isExpense = (item) => typeof item?.id === "string" && typeof item.what === "string" && Number.isInteger(item.cents) && typeof item.category === "string";

/** What was saved. Storage can be blocked, and hold anything. */
export function read() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter(isExpense) : [];
  } catch {
    return [];
  }
}

export function save(expenses) {
  try {
    localStorage.setItem(KEY, JSON.stringify(expenses));
  } catch {
    // Then they last until the page is closed
  }
}
