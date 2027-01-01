const KEY = "focus-timer.settings";
const START = { focus: 25, rest: 5 };

export const isValid = (minutes) => Number.isInteger(minutes) && minutes >= 1 && minutes <= 120;

/** What was saved, or the usual. Storage can be blocked, and hold anything. */
export function readSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)) ?? {};
    return { focus: isValid(saved.focus) ? saved.focus : START.focus, rest: isValid(saved.rest) ? saved.rest : START.rest };
  } catch {
    return { ...START };
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Then they last until the page is closed
  }
}
