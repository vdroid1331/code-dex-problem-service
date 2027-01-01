// test: After ten seconds, it shows 24:50
await click(find("button", "Start"));
await wait(10000);
equal($("[role=timer]").textContent.trim(), "24:50");
// test: The button pauses it, and goes on from there
await click(find("button", "Start"));
await wait(60000);
await click(find("button", "Pause"));
await wait(300000);
equal($("[role=timer]").textContent.trim(), "24:00", "While it is paused");
await click(find("button", "Start"));
await wait(60000);
equal($("[role=timer]").textContent.trim(), "23:00", "After going on");
// test: It is right after the laptop has slept for ten minutes
await click(find("button", "Start"));
await wait(60000);
await sleepTab(600000);
await wait(1000);
equal($("[role=timer]").textContent.trim(), "13:59");
// test: Reset brings it back to the beginning
await click(find("button", "Start"));
await wait(60000);
await click(find("button", "Reset"));
equal($("[role=timer]").textContent.trim(), "25:00");
find("button", "Start");
await wait(5000);
equal($("[role=timer]").textContent.trim(), "25:00", "Five seconds later");
// test: The title of the page has the time, for those who look at another tab
await click(find("button", "Start"));
await wait(5000);
ok(document.title.includes("24:55"), `The title is "${document.title}"`);
