// test: It says "Focus" first, in an element with role=status
ok(/^focus/i.test($("[role=status]")?.textContent.trim() ?? ""), "The status has to begin with Focus");
// test: After 25 minutes, a break of 5 minutes runs by itself
await click(find("button", "Start"));
await wait(25 * 60000);
ok(/^break/i.test($("[role=status]").textContent.trim()), `The status is "${$("[role=status]").textContent.trim()}"`);
equal($("[role=timer]").textContent.trim(), "5:00");
await wait(60000);
equal($("[role=timer]").textContent.trim(), "4:00", "A minute later");
// test: After the break, the next round begins
await click(find("button", "Start"));
await wait(30 * 60000);
ok(/^focus/i.test($("[role=status]").textContent.trim()), `The status is "${$("[role=status]").textContent.trim()}"`);
equal($("[role=timer]").textContent.trim(), "25:00");
// test: The fourth break has 15 minutes
await click(find("button", "Start"));
await wait(3 * 30 * 60000 + 25 * 60000);
ok(/^long break/i.test($("[role=status]").textContent.trim()), `The status is "${$("[role=status]").textContent.trim()}"`);
equal($("[role=timer]").textContent.trim(), "15:00");
// test: The status only changes when something else begins, or screen readers would talk all the time
const status = $("[role=status]");
await click(find("button", "Start"));
await wait(1000);
let changes = 0;
new MutationObserver((records) => (changes += records.length)).observe(status, { childList: true, characterData: true, subtree: true });
await wait(10000);
equal(changes, 0, "Changes within ten seconds");
