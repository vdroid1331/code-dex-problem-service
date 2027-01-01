// test: Each category has its sum, the largest first
const add = async (what, amount, category) => {
  await fill(field("What for"), what);
  await fill(field("Amount"), amount);
  if (category) await fill(field("Category"), category);
  await click(find("button", "Add"));
};
const rows = () => $$("li", find("region", "By category"));
await add("Coffee", "3.50", "Food");
await add("Train", "20", "Travel");
await add("Bread", "2", "Food");
equal(rows().length, 2, "Rows");
ok(/Travel.*20\.00/s.test(rows()[0].textContent), `The first row is "${rows()[0].textContent}"`);
ok(/Food.*5\.50/s.test(rows()[1].textContent), `The second row is "${rows()[1].textContent}"`);
// test: The bars are in proportion
const add = async (what, amount, category) => {
  await fill(field("What for"), what);
  await fill(field("Amount"), amount);
  if (category) await fill(field("Category"), category);
  await click(find("button", "Add"));
};
const rows = () => $$("li", find("region", "By category"));
await add("Train", "20", "Travel");
await add("Coffee", "5", "Food");
const [first, second] = rows().map((row) => box($(".bar", row)).width);
ok(first > 100, `The widest bar has only ${first} px`);
near(second / first, 0.25, "The second one, compared with the first", 0.02);
// test: The filter of the list doesn't change it
const add = async (what, amount, category) => {
  await fill(field("What for"), what);
  await fill(field("Amount"), amount);
  if (category) await fill(field("Category"), category);
  await click(find("button", "Add"));
};
const rows = () => $$("li", find("region", "By category"));
await add("Train", "20", "Travel");
await add("Coffee", "5", "Food");
await fill(field("Show"), "Food");
equal(rows().length, 2, "Rows");
// test: It fits on a phone (360 px)
const add = async (what, amount, category) => {
  await fill(field("What for"), what);
  await fill(field("Amount"), amount);
  if (category) await fill(field("Category"), category);
  await click(find("button", "Add"));
};
const rows = () => $$("li", find("region", "By category"));
await add("A very long name for an expense that somebody wrote on a phone", "1234567.89", "Home");
ok(document.documentElement.scrollWidth <= 360, `The page is ${document.documentElement.scrollWidth} px wide`);
