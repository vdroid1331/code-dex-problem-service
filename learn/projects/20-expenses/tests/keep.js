// test: Expenses are still there when the page is opened again
const add = async (what, amount, category) => {
  await fill(field("What for"), what);
  await fill(field("Amount"), amount);
  if (category) await fill(field("Category"), category);
  await click(find("button", "Add"));
};
await add("Coffee", "3.50", "Food");
await openAgain();
ok(all("listitem").some((item) => item.textContent.includes("Coffee")), "Coffee has to be in the list");
ok($("[role=status]").textContent.includes("3.50"), "The total has to be 3.50");
// test: New ones after that can be deleted alone
const add = async (what, amount, category) => {
  await fill(field("What for"), what);
  await fill(field("Amount"), amount);
  if (category) await fill(field("Category"), category);
  await click(find("button", "Add"));
};
await add("Coffee", "3.50");
await openAgain();
await add("Tea", "2");
await click(find("button", "Delete Tea"));
equal([all("button", "Delete Coffee").length, all("button", "Delete Tea").length], [1, 0]);
// test: What was saved can be broken, or blocked
const add = async (what, amount, category) => {
  await fill(field("What for"), what);
  await fill(field("Amount"), amount);
  if (category) await fill(field("Category"), category);
  await click(find("button", "Add"));
};
await add("Coffee", "3.50");
for (const key of Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i))) localStorage.setItem(key, "{broken");
await openAgain();
await add("Tea", "2");
ok(all("listitem").some((item) => item.textContent.includes("Tea")), "After a broken text");
await openAgain({ hasStorage: false });
await add("Milk", "1");
ok(all("listitem").some((item) => item.textContent.includes("Milk")), "Without storage");
// test: Undo brings the last one back to its place
const add = async (what, amount, category) => {
  await fill(field("What for"), what);
  await fill(field("Amount"), amount);
  if (category) await fill(field("Category"), category);
  await click(find("button", "Add"));
};
await add("Coffee", "3.50");
await add("Tea", "2");
await add("Milk", "1");
const names = () => all("button", /^Delete /).map(nameOf);
const before = names();
await click(find("button", "Delete Tea"));
await click(find("button", "Undo"));
equal(names(), before);
equal(all("button", "Undo").length, 0, "Buttons to undo, after it was used");
