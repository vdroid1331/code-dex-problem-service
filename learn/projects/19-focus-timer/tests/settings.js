// test: Other minutes count at once, if it isn't running
await fill(field("Focus minutes"), "10");
equal($("[role=timer]").textContent.trim(), "10:00");
await fill(field("Break minutes"), "2");
await click(find("button", "Start"));
await wait(10 * 60000);
equal($("[role=timer]").textContent.trim(), "2:00", "The break");
// test: They are still there when the page is opened again
await fill(field("Focus minutes"), "40");
await openAgain();
equal(field("Focus minutes").value, "40");
equal($("[role=timer]").textContent.trim(), "40:00");
// test: 0, 200 and nothing at all aren't accepted, and the field says why
for (const value of ["0", "200", ""]) {
  await fill(field("Focus minutes"), value);
  equal(field("Focus minutes").getAttribute("aria-invalid"), "true", `aria-invalid with "${value}"`);
  ok(descriptionOf(field("Focus minutes")), `With "${value}", aria-describedby has to lead to a message`);
  equal($("[role=timer]").textContent.trim(), "25:00", "The time");
}
await fill(field("Focus minutes"), "30");
ok(field("Focus minutes").getAttribute("aria-invalid") !== "true", "30 is fine again");
// test: It works without storage
await openAgain({ hasStorage: false });
equal($("[role=timer]").textContent.trim(), "25:00");
await fill(field("Focus minutes"), "12");
equal($("[role=timer]").textContent.trim(), "12:00");
