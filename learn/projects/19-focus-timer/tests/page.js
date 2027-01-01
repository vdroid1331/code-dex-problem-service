// test: It shows 25:00 at the start
equal($("[role=timer]")?.textContent.trim(), "25:00", "The element with role=timer");
// test: There is a button to start
find("button", "Start");
// test: Times have two digits for the seconds
const { toClock } = load("src/time.js");
equal([toClock(0), toClock(5000), toClock(61000), toClock(25 * 60000)], ["0:00", "0:05", "1:01", "25:00"]);
