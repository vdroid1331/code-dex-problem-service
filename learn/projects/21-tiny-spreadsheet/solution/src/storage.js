const KEY = "spreadsheet";

/** What was saved. Storage can be blocked, and hold anything. */
export function read() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)) ?? {};
    return Object.entries(saved).filter(([, text]) => typeof text === "string");
  } catch {
    return [];
  }
}

export function save(cells) {
  try {
    localStorage.setItem(KEY, JSON.stringify(cells));
  } catch {
    // Then it lasts until the page is closed
  }
}
