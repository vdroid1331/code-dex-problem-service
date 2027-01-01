// test: The filter shows one category, and its total
const add = async (what, amount, category) => {
  await fill(field("What for"), what);
  await fill(field("Amount"), amount);
  if (category) await fill(field("Category"), category);
  await click(find("button", "Add"));
};
await add("Coffee", "3.50", "Food");
await add("Train", "20", "Travel");
await add("Bread", "2", "Food");
await fill(field("Show"), "Food");
ok(!all("listitem").some((item) => item.textContent.includes("Train")), "The train isn't food");
ok($("[role=status]").textContent.includes("5.50"), "The total has to be 5.50");
await fill(field("Show"), "All");
ok($("[role=status]").textContent.includes("25.50"), "The total of all has to be 25.50");
// test: Each row can be deleted by its own button
const add = async (what, amount, category) => {
  await fill(field("What for"), what);
  await fill(field("Amount"), amount);
  if (category) await fill(field("Category"), category);
  await click(find("button", "Add"));
};
await add("Coffee", "3.50");
await add("Tea", "2");
await click(find("button", "Delete Coffee"));
ok(!all("listitem").some((item) => item.textContent.includes("Coffee")), "Coffee has to be gone");
ok(all("listitem").some((item) => item.textContent.includes("Tea")), "Tea has to stay");
// test: Of two that are the same, only one goes
const add = async (what, amount, category) => {
  await fill(field("What for"), what);
  await fill(field("Amount"), amount);
  if (category) await fill(field("Category"), category);
  await click(find("button", "Add"));
};
await add("Coffee", "3.50");
await add("Coffee", "3.50");
await click(all("button", "Delete Coffee")[0]);
equal(all("button", "Delete Coffee").length, 1);
// test: An empty list says that it is empty
const add = async (what, amount, category) => {
  await fill(field("What for"), what);
  await fill(field("Amount"), amount);
  if (category) await fill(field("Category"), category);
  await click(find("button", "Add"));
};
ok(sees(/nothing|no expenses|empty/i), "At the start");
await add("Coffee", "3.50", "Food");
ok(!sees(/nothing|no expenses|empty/i), "With an expense");
await fill(field("Show"), "Travel");
ok(sees(/nothing|no expenses|empty/i), "With a filter that fits nothing");
