// test: An expense appears in the list, and in the total
const add = async (what, amount, category) => {
  await fill(field("What for"), what);
  await fill(field("Amount"), amount);
  if (category) await fill(field("Category"), category);
  await click(find("button", "Add"));
};
await add("Coffee", "3.50", "Food");
await add("Train", "20", "Travel");
equal(all("listitem").filter((item) => /Coffee|Train/.test(item.textContent)).length, 2, "Items");
ok(sees("3.50") && sees("20.00"), "Both amounts have to be there");
ok($("[role=status]")?.textContent.includes("23.50"), "The element with role=status has to say 23.50");
// test: Afterwards, the fields are empty and the first one has the focus
const add = async (what, amount, category) => {
  await fill(field("What for"), what);
  await fill(field("Amount"), amount);
  if (category) await fill(field("Category"), category);
  await click(find("button", "Add"));
};
await add("Coffee", "3.50");
equal([field("What for").value, field("Amount").value], ["", ""]);
ok(document.activeElement === field("What for"), "The focus has to be in \"What for\"");
// test: Enter in a field adds it, too
const add = async (what, amount, category) => {
  await fill(field("What for"), what);
  await fill(field("Amount"), amount);
  if (category) await fill(field("Category"), category);
  await click(find("button", "Add"));
};
await fill(field("What for"), "Tea");
await fill(field("Amount"), "2");
field("Amount").focus();
await press("Enter");
ok(all("listitem").some((item) => item.textContent.includes("Tea")), "Tea has to be in the list");
// test: Without a name or a right amount, nothing is added and the field says why
const add = async (what, amount, category) => {
  await fill(field("What for"), what);
  await fill(field("Amount"), amount);
  if (category) await fill(field("Category"), category);
  await click(find("button", "Add"));
};
await add("Coffee", "much");
equal(all("listitem").filter((item) => item.textContent.includes("Coffee")).length, 0, "Items");
equal(field("Amount").getAttribute("aria-invalid"), "true", "aria-invalid of Amount");
ok(descriptionOf(field("Amount")), "aria-describedby of Amount has to lead to a message");
equal(field("What for").value, "Coffee", "What was written before");
await add("   ", "3");
equal(field("What for").getAttribute("aria-invalid"), "true", "aria-invalid of What for");
