import { isValid, readSettings, saveSettings } from "./settings.js";
import { toClock } from "./time.js";

const $ = (id) => document.getElementById(id);
const settings = readSettings();

let finished = 0; // rounds of work
let phase = "focus";
let left = minutesOf("focus");
let endsAt = null; // while it runs

function minutesOf(phase) {
  return { focus: settings.focus, rest: settings.rest, long: 15 }[phase] * 60000;
}

/** Goes on to the next part. After a long sleep, there can be more than one. */
function catchUp() {
  while (endsAt !== null && Date.now() >= endsAt) {
    if (phase === "focus") {
      finished++;
      phase = finished % 4 === 0 ? "long" : "rest";
    } else phase = "focus";
    endsAt += minutesOf(phase);
  }
}

const NAMES = { focus: "Focus", rest: "Break", long: "Long break" };
function draw() {
  const clock = toClock(endsAt === null ? left : endsAt - Date.now());
  $("time").textContent = clock;
  document.title = `${clock} ${NAMES[phase]}`;
  // Only if it is different, or screen readers would read it each time
  if ($("phase").textContent !== NAMES[phase]) $("phase").textContent = NAMES[phase];
  $("toggle").textContent = endsAt === null ? "Start" : "Pause";
}

$("toggle").addEventListener("click", () => {
  if (endsAt === null) endsAt = Date.now() + left;
  else {
    left = endsAt - Date.now();
    endsAt = null;
  }
  draw();
});

function reset() {
  finished = 0;
  phase = "focus";
  left = minutesOf("focus");
  endsAt = null;
  draw();
}
$("reset").addEventListener("click", reset);

for (const name of ["focus", "rest"]) {
  const input = $("settings").elements[name];
  input.value = settings[name];
  input.addEventListener("input", () => {
    const minutes = Number(input.value);
    input.setAttribute("aria-invalid", String(!isValid(minutes)));
    $(`${name}-error`).textContent = isValid(minutes) ? "" : "Write a whole number from 1 to 120";
    if (!isValid(minutes)) return;
    settings[name] = minutes;
    saveSettings(settings);
    if (endsAt === null && phase === name) {
      left = minutesOf(name);
      draw();
    }
  });
}
$("settings").addEventListener("submit", (event) => event.preventDefault());

setInterval(() => {
  catchUp();
  draw();
}, 250);
draw();
