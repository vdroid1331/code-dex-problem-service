# Right in the Middle
easy | Frontend, CSS
Put the card into the middle of the window, from left to right and from top to bottom.

- It stays there in every size of the window.
- It is as wide as its text needs, but never wider than 320 px. In a narrow window, 16 px are left at each side.
- If the window is lower than the card, people can scroll to all of it.

Only CSS is needed.

## Files
```html
<main>
  <div class="card">
    <h1>Welcome back</h1>
    <p>We have missed you. Log in to see what is new.</p>
    <button>Log in</button>
  </div>
</main>
```
```css
body { margin: 0; font-family: sans-serif; background: #e2e8f0; }
.card { padding: 24px; border-radius: 12px; background: white; }
```

## Solution
```css
body { margin: 0; font-family: sans-serif; background: #e2e8f0; }
main { display: grid; place-items: center; min-height: 100vh; padding: 16px; box-sizing: border-box; }
.card { max-width: 320px; box-sizing: border-box; padding: 24px; border-radius: 12px; background: white; }
```

## Tests
### Is in the middle of a big window
```js
const { left, right, top, bottom, width } = box($(".card"));
near(left, innerWidth - right, "The space at the left, compared with the right", 2);
near(top, innerHeight - bottom, "The space above, compared with below", 2);
ok(width <= 320.5, `The card is ${Math.round(width)} px wide, and not 320`);
ok(width >= 200, "The card should be as wide as its text needs");
```
### Is in the middle on a phone, with 16 px at the sides (320 px)
```js
const { left, right, top, bottom } = box($(".card"));
near(left, 16, "The space at the left");
near(innerWidth - right, 16, "The space at the right");
near(top, innerHeight - bottom, "The space above, compared with below", 2);
equal(document.documentElement.scrollWidth, 320, "How wide the page is");
```
### Everything can be reached in a low window
```js
$(".card").style.height = "1500px";
window.scrollTo(0, 0);
ok(box($(".card")).top >= 0, "The top of the card is above the window, where nobody can scroll to");
window.scrollTo(0, 100000);
ok(box($(".card")).bottom <= innerHeight + 1, "The end of the card can't be reached");
```

## Traps
### Moved there with transform
```css
body { margin: 0; font-family: sans-serif; background: #e2e8f0; }
.card { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: max-content; max-width: min(320px, 100vw - 32px); box-sizing: border-box; padding: 24px; border-radius: 12px; background: white; }
```
### A fixed height instead of a smallest one
```css
body { margin: 0; font-family: sans-serif; background: #e2e8f0; }
main { display: flex; align-items: center; justify-content: center; height: 100vh; padding: 16px; box-sizing: border-box; }
.card { max-width: 320px; box-sizing: border-box; padding: 24px; border-radius: 12px; background: white; }
```

## Explanation
`place-items: center` on a grid does both directions at once. Flexbox needs `align-items` and `justify-content`.

The important word is `min-height`. With `height: 100vh`, a card that is too high sticks out at the top *and* the bottom, and pages can't be scrolled further up than 0. With `min-height`, the container grows with the card. The same happens with `position: absolute` and `transform`.

On phones, `100vh` is often a bit more than what can be seen, because of the address bar. `100dvh` follows it.

# The Footer Stays Down
easy | Frontend, CSS
On pages with little text, the footer hangs in the middle of the window. On long pages, all is fine. Repair it with CSS only:

- On a short page, the footer is at the bottom of the window, and nothing has to be scrolled.
- On a long page, it comes after the text, and never covers it.
- The footer may have any height.

## Files
```html
<header>News</header>
<main>
  <p>Nothing has happened today.</p>
</main>
<footer>Made with care</footer>
```
```css
body { margin: 0; font-family: sans-serif; }
header, footer { padding: 16px; background: #1e293b; color: white; }
main { padding: 16px; }
```

## Solution
```css
body { display: flex; flex-direction: column; min-height: 100vh; margin: 0; font-family: sans-serif; }
header, footer { padding: 16px; background: #1e293b; color: white; }
main { flex: 1; padding: 16px; }
```

## Tests
### Is at the bottom of a short page
```js
near(box($("footer")).bottom, innerHeight, "Where the footer ends");
ok(document.documentElement.scrollHeight <= innerHeight, "A short page shouldn't need to be scrolled");
equal(box($("footer")).width, innerWidth, "How wide the footer is");
```
### Comes after the text of a long page
```js
$("main").innerHTML = "<p>News</p>".repeat(100);
ok(box($("footer")).top >= box($("main").lastElementChild).bottom, "The footer covers the text");
ok(box($("footer")).top > innerHeight, "On a long page, the footer isn't in the window yet");
window.scrollTo(0, 100000);
near(box($("footer")).bottom, innerHeight, "Where the footer ends after scrolling down");
```
### Works with a high footer, too
```js
$("footer").style.height = "300px";
near(box($("footer")).bottom, innerHeight, "Where the footer ends");
ok(document.documentElement.scrollHeight <= innerHeight, "The page shouldn't need to be scrolled");
```

## Traps
### A fixed footer
```css
body { margin: 0; font-family: sans-serif; }
header, footer { padding: 16px; background: #1e293b; color: white; }
main { padding: 16px; }
footer { position: fixed; bottom: 0; left: 0; right: 0; }
```
### A height that only fits this footer
```css
body { margin: 0; font-family: sans-serif; }
header, footer { padding: 16px; background: #1e293b; color: white; }
main { padding: 16px; box-sizing: border-box; min-height: calc(100vh - 100px); }
```

## Explanation
The body is a column that is at least as high as the window, and `main` takes the space that is left: `flex: 1`. On a long page, nothing is left, and the column just grows.

With a grid, it is `grid-template-rows: auto 1fr auto`. Nobody has to know how high the footer is, which is what `calc(100vh - 100px)` gets wrong as soon as its text changes.

# As Many Cards as Fit
medium | Frontend, CSS, Responsive design
Show the products in rows of cards, without a media query.

- Each card is at least 200 px wide, and there are as many in a row as fit. They fill the row, and are all equally wide, also those in the last row.
- Between them are 16 px, and around them, too.
- All cards in a row are equally high.
- In a window that is narrower than 232 px, there is one card in a row, and nothing sticks out.

## Files
```html
<ul class="products">
  <li>Tea</li>
  <li>A cup that is big enough for a long morning, a short afternoon, and everything in between</li>
  <li>Honey</li>
  <li>Milk</li>
  <li>Spoon</li>
</ul>
```
```css
body { margin: 0; font-family: sans-serif; }
.products { margin: 0; list-style: none; }
.products li { padding: 16px; border: 1px solid #cbd5e1; border-radius: 8px; }
```

## Solution
```css
body { margin: 0; font-family: sans-serif; }
.products {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(200px, 100%), 1fr));
  gap: 16px;
  margin: 0;
  padding: 16px;
  list-style: none;
}
.products li { padding: 16px; border: 1px solid #cbd5e1; border-radius: 8px; }
```

## Tests
### Four fit into 1000 px (1000 px)
```js
const cards = $$(".products li").map((card) => box(card));
equal(cards.map(({ top }) => top === cards[0].top), [true, true, true, true, false], "Which cards are in the first row");
near(cards[0].left, 16, "The space at the left");
near(cards[0].top, 16, "The space above");
near(innerWidth - cards[3].right, 16, "The space at the right of the fourth");
near(cards[1].left - cards[0].right, 16, "The space between two cards");
near(cards[4].top - cards[0].bottom, 16, "The space between two rows");
```
### The last row isn't stretched (1000 px)
```js
const widths = $$(".products li").map((card) => box(card).width);
for (const width of widths) near(width, widths[0], "The width of a card");
```
### Cards in a row are equally high (700 px)
```js
const cards = $$(".products li").map((card) => box(card));
equal(cards.filter(({ top }) => top === cards[0].top).length, 3, "How many cards are in the first row of 700 px");
near(cards[0].height, cards[1].height, "The height of the first, compared with the second");
ok(cards[3].height < cards[1].height, "The next row is only as high as it has to be");
```
### One below the other on a phone (360 px)
```js
const cards = $$(".products li").map((card) => box(card));
equal(new Set(cards.map(({ top }) => top)).size, 5, "How many rows there are");
near(cards[0].width, 328, "The width of a card");
```
### Fits into the narrowest window (200 px)
```js
equal(document.documentElement.scrollWidth, 200, "How wide the page is");
near(box($(".products li")).width, 168, "The width of a card");
```

## Traps
### Flexbox stretches the last row
```css
body { margin: 0; font-family: sans-serif; }
.products { display: flex; flex-wrap: wrap; gap: 16px; margin: 0; padding: 16px; list-style: none; }
.products li { flex: 1 1 200px; box-sizing: border-box; padding: 16px; border: 1px solid #cbd5e1; border-radius: 8px; }
```
### Sticks out of a narrow window
```css
body { margin: 0; font-family: sans-serif; }
.products { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 16px; margin: 0; padding: 16px; list-style: none; }
.products li { padding: 16px; border: 1px solid #cbd5e1; border-radius: 8px; }
```

## Explanation
`repeat(auto-fill, minmax(200px, 1fr))` reads: as many columns as fit with 200 px each, and then share what is left. The browser counts again whenever the width changes, so no media query is needed. And it looks at the width of the *list*, not of the window, so it also works in a sidebar.

`min(200px, 100%)` is for places that are narrower than one column.

`auto-fit` instead of `auto-fill` removes empty columns. With only two products, they would then fill the whole row.

Flexbox decides for each row on its own. That is why the last card gets as wide as the window.

# A Name That Is Too Long
medium | Frontend, CSS
In this row of a file list, a long name pushes the size and the button out of the window. Repair it with CSS:

- The row never gets wider than its list.
- The icon, the size and the button keep their full width, and stay in one line with the name.
- The name takes the space that is left. If it doesn't fit, it ends with "…".
- The button is always at the right end, also if the name is short.

## Files
```html
<ul>
  <li>
    <span class="icon">📄</span>
    <span class="text"><span class="name">holiday-pictures-from-the-summer-before-last-with-everybody-final-version-2.zip</span></span>
    <span class="size">12.4 MB</span>
    <button>Download</button>
  </li>
  <li>
    <span class="icon">📄</span>
    <span class="text"><span class="name">a.txt</span></span>
    <span class="size">1 KB</span>
    <button>Download</button>
  </li>
</ul>
```
```css
body { margin: 0; font-family: sans-serif; }
ul { margin: 0; padding: 0; list-style: none; }
li { display: flex; align-items: center; gap: 12px; padding: 8px 16px; }
```

## Solution
```css
body { margin: 0; font-family: sans-serif; }
ul { margin: 0; padding: 0; list-style: none; }
li { display: flex; align-items: center; gap: 12px; padding: 8px 16px; }
li > * { flex: none; }
.text { flex: 1; min-width: 0; }
.name { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
```

## Tests
### Nothing sticks out on a phone (360 px)
```js
equal(document.documentElement.scrollWidth, 360, "How wide the page is");
for (const button of $$("button")) near(innerWidth - box(button).right, 16, "The space at the right of the button");
```
### The long name ends with "…" (360 px)
```js
const name = $(".name");
const cut = [name, name.parentElement].find((element) => element.scrollWidth > element.clientWidth + 1 && style(element, "text-overflow") === "ellipsis");
ok(cut, "The long name isn't cut off with an ellipsis");
equal([style(cut, "overflow-x") !== "visible", style(cut, "white-space-collapse") !== "" || style(cut, "white-space") === "nowrap"], [true, true], "Whether the rest of it is hidden");
ok(box(name.closest("li")).height < 50, "The name should stay in one line");
```
### The rest keeps its size (360 px)
```js
const [long, short] = $$("li");
for (const part of [".icon", "button"]) near(box(long.querySelector(part)).width, box(short.querySelector(part)).width, `The width of ${part} next to the long name`);
const size = long.querySelector(".size");
ok(size.scrollWidth <= size.clientWidth + 1 && box(size).height < 30, "The size should stay whole, in one line");
ok(box(size).right <= box(long.querySelector("button")).left, "The size and the button overlap");
```
### A name that fits is shown whole (1000 px)
```js
for (const name of $$(".name")) ok(name.scrollWidth <= name.clientWidth + 1, "In a wide window, all names fit");
equal(new Set($$("button").map((button) => Math.round(box(button).left))).size, 1, "The buttons should be below each other. Places");
near(innerWidth - box($("button")).right, 16, "The space at the right of the button");
```

## Traps
### Without min-width, it can't shrink
```css
body { margin: 0; font-family: sans-serif; }
ul { margin: 0; padding: 0; list-style: none; }
li { display: flex; align-items: center; gap: 12px; padding: 8px 16px; }
.icon, .size, button { flex: none; }
.text { flex: 1; }
.name { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
```
### A width that somebody has guessed
```css
body { margin: 0; font-family: sans-serif; }
ul { margin: 0; padding: 0; list-style: none; }
li { display: flex; align-items: center; gap: 12px; padding: 8px 16px; }
.icon, .size, button { flex: none; }
.name { display: block; width: 130px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
```

## Explanation
A flex item doesn't get smaller than its content, because its `min-width` is `auto`. So the long name keeps the item wide, whatever `overflow` says further inside. `min-width: 0` on the *flex item* lets it shrink. Hardly any line of CSS saves more time once one knows it.

After that, the ellipsis needs three things on the same element: `overflow: hidden`, `text-overflow: ellipsis` and `white-space: nowrap`.

`flex: none` for the others means "neither grow nor shrink". In a grid, it would be `grid-template-columns: auto minmax(0, 1fr) auto auto`, where `minmax(0, …)` has the same job.

# The Menu Moves Down
medium | Frontend, CSS, Responsive design, Accessibility
Lay out this page with a grid. The HTML stays as it is.

- From 700 px, the navigation is a column of 200 px at the left. The text is next to it, and takes the rest. The header is above both, over the whole width.
- Below 700 px, all is in one column: header, text, navigation. So people on a phone see the text first.
- The text is at most 600 px wide, so that its lines can be read.
- The navigation stays in sight while people scroll down a long text, from 700 px on.

## Files
```html
<header>The Daily Tea</header>
<main>
  <article>
    <h1>How long should it steep?</h1>
    <p>Three minutes for green tea, five for black tea. Whoever likes it strong takes more leaves, and not more time.</p>
  </article>
</main>
<nav><a href="#news">News</a> <a href="#shop">Shop</a></nav>
```
```css
body { margin: 0; font-family: sans-serif; }
header { padding: 16px; background: #14532d; color: white; }
main { padding: 16px; }
nav { padding: 16px; background: #dcfce7; }
```

## Solution
```css
body { margin: 0; font-family: sans-serif; }
header { padding: 16px; background: #14532d; color: white; }
main { padding: 16px; }
article { max-width: 600px; }
nav { padding: 16px; background: #dcfce7; }

@media (min-width: 700px) {
  body { display: grid; grid-template-columns: 200px minmax(0, 1fr); grid-template-areas: "header header" "nav main"; }
  header { grid-area: header; }
  main { grid-area: main; }
  nav { grid-area: nav; align-self: start; position: sticky; top: 0; box-sizing: border-box; }
}
```

## Tests
### Has the navigation at the left (1000 px)
```js
const [header, main, nav] = ["header", "main", "nav"].map((tag) => box($(tag)));
near(header.width, 1000, "The width of the header");
near(nav.left, 0, "Where the navigation starts");
near(nav.width, 200, "The width of the navigation");
near(main.left, 200, "Where the text starts");
near(main.right, 1000, "Where the text ends");
near(nav.top, header.bottom, "Where the navigation starts below the header");
near(main.top, header.bottom, "Where the text starts below the header");
```
### Is already like that at 700 px (700 px)
```js
near(box($("nav")).width, 200, "The width of the navigation");
near(box($("main")).left, 200, "Where the text starts");
```
### Has one column on a phone, with the text first (699 px)
```js
const [header, main, nav] = ["header", "main", "nav"].map((tag) => box($(tag)));
for (const [name, { left, width }] of Object.entries({ header, main, nav })) equal([left, width], [0, 699], `Left and width of ${name}`);
ok(header.bottom <= main.top && main.bottom <= nav.top, "The order should be header, text, navigation");
equal(document.documentElement.scrollWidth, 699, "How wide the page is");
```
### The lines don't get too long (1600 px)
```js
ok(box($("article p")).width <= 600.5, `The text is ${Math.round(box($("article p")).width)} px wide`);
```
### The navigation stays in sight (1000 px)
```js
$("article").insertAdjacentHTML("beforeend", "<p>More about tea</p>".repeat(100));
window.scrollTo(0, 2000);
await wait(50);
const { top, bottom } = box($("nav"));
ok(top >= -1 && bottom <= innerHeight + 1, "After scrolling down, the navigation can't be seen anymore");
```

## Traps
### Stretched over the whole height, it can't stick
```css
body { margin: 0; font-family: sans-serif; }
header { padding: 16px; background: #14532d; color: white; }
main { padding: 16px; }
article { max-width: 600px; }
nav { padding: 16px; background: #dcfce7; }
@media (min-width: 700px) {
  body { display: grid; grid-template-columns: 200px 1fr; }
  header { grid-column: 1 / 3; }
  nav { grid-area: 2 / 1; position: sticky; top: 0; }
  main { grid-area: 2 / 2; }
}
```
### The wrong side of 700
```css
body { margin: 0; font-family: sans-serif; }
header { padding: 16px; background: #14532d; color: white; }
main { padding: 16px; }
article { max-width: 600px; }
nav { padding: 16px; background: #dcfce7; }
@media (min-width: 701px) {
  body { display: grid; grid-template-columns: 200px 1fr; }
  header { grid-column: 1 / 3; }
  nav { grid-area: 2 / 1; position: sticky; top: 0; align-self: start; }
  main { grid-area: 2 / 2; }
}
```

## Explanation
The HTML has the order for phones, and everything outside of the media query is the page for phones. The query only adds what a wide window can do. This is *mobile first*.

Grid areas can place things in any order. That only changes what people *see*: the Tab key and screen readers follow the HTML. Here, the navigation is at the left but comes after the text. For two blocks, that is all right. Don't do it with the fields of a form.

`position: sticky` moves an element within its grid area. Grid items are stretched to the height of the row, so there is no space to move in. `align-self: start` makes the navigation as high as its links.

# Dark, Light, or as the System Says
medium | Frontend, CSS, Accessibility
Give the page a dark theme, with custom properties. The colors are then in one place.

- On `:root`, define `--page`, `--text` and `--accent`. The background and text of the body and the background of the button use them.
- `<html data-theme="dark">` makes the page dark: a dark background and light text. `data-theme="light"` makes it light.
- Without `data-theme`, the system decides, through `prefers-color-scheme`.
- In both themes, text and background have a contrast of at least 4.5, for the body and for the button.
- Scroll bars and form fields of the browser follow the theme.

## Files
```html
<h1>Settings</h1>
<p>Everything is saved.</p>
<label>Name <input value="Ann"></label>
<button>Save</button>
```
```css
body { font-family: sans-serif; padding: 24px; background: #ffffff; color: #1f2937; }
button { border: 0; padding: 8px 16px; background: #1d4ed8; color: #ffffff; }
```

## Solution
```css
:root {
  color-scheme: light dark;
  --page: light-dark(#ffffff, #111827);
  --text: light-dark(#1f2937, #f3f4f6);
  --accent: light-dark(#1d4ed8, #93c5fd);
  --on-accent: light-dark(#ffffff, #111827);
}
:root[data-theme="light"] { color-scheme: light; }
:root[data-theme="dark"] { color-scheme: dark; }

body { font-family: sans-serif; padding: 24px; background: var(--page); color: var(--text); }
button { border: 0; padding: 8px 16px; background: var(--accent); color: var(--on-accent); }
```

## Tests
### Is dark with data-theme="dark"
```js
const light = (color) => { const [r, g, b] = color.match(/[\d.]+/g).map((part) => { const c = part / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
document.documentElement.dataset.theme = "dark";
ok(light(style(document.body, "background-color")) < 0.1, `The background is ${style(document.body, "background-color")}, which isn't dark`);
ok(light(style(document.body, "color")) > 0.5, `The text is ${style(document.body, "color")}, which isn't light`);
document.documentElement.dataset.theme = "light";
ok(light(style(document.body, "background-color")) > 0.7, `With "light", the background is ${style(document.body, "background-color")}`);
```
### Can be read in both themes
```js
const light = (color) => { const [r, g, b] = color.match(/[\d.]+/g).map((part) => { const c = part / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
for (const theme of ["light", "dark"]) {
  document.documentElement.dataset.theme = theme;
  for (const element of [document.body, $("button")]) {
    const [a, b] = ["color", "background-color"].map((property) => light(style(element, property))).sort((a, b) => b - a);
    const contrast = (a + 0.05) / (b + 0.05);
    ok(contrast >= 4.5, `In the ${theme} theme, the contrast of <${element.localName}> is ${contrast.toFixed(1)}`);
  }
}
```
### The colors come from the custom properties
```js
const root = document.documentElement;
for (const [name, element, property] of [["--page", document.body, "background-color"], ["--text", document.body, "color"], ["--accent", $("button"), "background-color"]]) {
  root.style.setProperty(name, "rgb(1, 2, 3)");
  equal(style(element, property), "rgb(1, 2, 3)", `The ${property} of <${element.localName}> with another ${name}`);
  root.style.removeProperty(name);
}
```
### Follows the system without data-theme
```js
const isDark = matchMedia("(prefers-color-scheme: dark)").matches;
const now = style(document.body, "background-color");
document.documentElement.dataset.theme = isDark ? "dark" : "light";
equal(now, style(document.body, "background-color"), "The background, which should be that of the system");
const text = $$("style").map((element) => element.textContent).join("").replace(/\/\*.*?\*\//gs, "");
ok(/prefers-color-scheme:\s*dark/.test(text) || (/light-dark\(/.test(text) && /color-scheme:\s*(light\s+dark|dark\s+light)/.test(text)), "Nothing in your CSS asks what the system wants");
```
### Fields of the browser follow, too
```js
for (const theme of ["dark", "light"]) {
  document.documentElement.dataset.theme = theme;
  equal(style(document.documentElement, "color-scheme").replace("only", "").trim(), theme, `The color-scheme with data-theme="${theme}"`);
}
```

## Traps
### The button can't be read in the dark
```css
:root { color-scheme: light dark; --page: light-dark(#fff, #111827); --text: light-dark(#1f2937, #f3f4f6); --accent: light-dark(#1d4ed8, #93c5fd); }
:root[data-theme="light"] { color-scheme: light; }
:root[data-theme="dark"] { color-scheme: dark; }
body { background: var(--page); color: var(--text); }
button { background: var(--accent); color: white; }
```
### Forgets the fields
```css
:root { --page: #fff; --text: #1f2937; --accent: #1d4ed8; --on: #fff; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --page: #111827; --text: #f3f4f6; --accent: #93c5fd; --on: #111827; } }
:root[data-theme="dark"] { --page: #111827; --text: #f3f4f6; --accent: #93c5fd; --on: #111827; }
body { background: var(--page); color: var(--text); }
button { background: var(--accent); color: var(--on); }
```

## Explanation
Custom properties are looked up when they are used, and passed on to children. So changing them on `:root` changes the whole page, and no other rule has to know about themes.

`color-scheme` tells the browser which theme the page has. Scroll bars, form fields and the white page before anything is drawn follow it. `light-dark()` then picks the right of two colors, so each color stands in one line.

The older way is a media query plus a `data-theme` rule, with the dark colors written down twice.

An accent that is good on white is often too dark on black. Most dark themes need a lighter one, with dark text on it. That is why the color *on* the accent is a property, too.

# Nothing Jumps
easy | Frontend, CSS, Performance
While this page loads, the text jumps down as soon as the picture is there. People lose the line, or click on the wrong thing. Keep the space free.

- Before a picture is loaded, it already has the place it will need: the full width of its box, in the shape 16 to 9.
- A picture with another shape fills this place without being stretched. What is too much is cut off.
- The small picture of the author is always 48 by 48 px, and round.

The pictures in the HTML have no address, as if they were still loading.

## Files
```html
<article>
  <img class="photo" alt="A field of tea">
  <h1>Where tea grows</h1>
  <p><img class="author" alt="Ann"> by Ann</p>
</article>
```
```css
body { margin: 0; font-family: sans-serif; }
article { max-width: 640px; margin: 0 auto; }
img { display: block; }
.photo { width: 100%; }
```

## Solution
```css
body { margin: 0; font-family: sans-serif; }
article { max-width: 640px; margin: 0 auto; }
img { display: block; object-fit: cover; background: #e5e7eb; }
.photo { width: 100%; aspect-ratio: 16 / 9; }
.author { width: 48px; height: 48px; border-radius: 50%; }
```

## Tests
### Has its place before it is loaded
```js
const { width, height } = $(".photo").getBoundingClientRect();
near(width, 640, "The width");
near(height, 360, "The height");
```
### Keeps its shape on a phone (320 px)
```js
const { width, height } = $(".photo").getBoundingClientRect();
near(width, 320, "The width");
near(height, 180, "The height");
```
### Nothing moves when a square picture arrives
```js
const before = box($("h1")).top;
const photo = $(".photo");
photo.src = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900"><rect width="900" height="900" fill="green"/></svg>')}`;
await photo.decode();
await wait(20);
near(box($("h1")).top, before, "Where the heading is once the picture is there");
equal(style(photo, "object-fit"), "cover", "object-fit, which decides whether it is stretched");
```
### The author is small and round
```js
const author = $(".author");
const { width, height } = author.getBoundingClientRect();
equal([width, height], [48, 48], "Width and height");
const radius = style(author, "border-top-left-radius");
ok(radius.endsWith("%") ? parseFloat(radius) >= 50 : parseFloat(radius) >= 24, `With a border-radius of ${radius}, it isn't round`);
equal(style(author, "object-fit"), "cover", "object-fit of the author");
```

## Traps
### The height comes with the picture
```css
body { margin: 0; font-family: sans-serif; }
article { max-width: 640px; margin: 0 auto; }
img { display: block; }
.photo { width: 100%; height: auto; object-fit: cover; }
.author { width: 48px; height: 48px; border-radius: 50%; object-fit: cover; }
```
### A height in pixels
```css
body { margin: 0; font-family: sans-serif; }
article { max-width: 640px; margin: 0 auto; }
img { display: block; }
.photo { width: 100%; height: 360px; object-fit: cover; }
.author { width: 48px; height: 48px; border-radius: 50%; object-fit: cover; }
```

## Explanation
Browsers measure this as *Cumulative Layout Shift*, and search engines look at it. Pictures, ads and fonts that come late are the usual reasons.

`aspect-ratio` gives the height as soon as the width is known. If you know the size of a picture, `width` and `height` in the HTML do the same: the browser takes the shape from them, and CSS can still change the size.

`object-fit: cover` fills the place and cuts off the rest. `contain` shows the whole picture and leaves stripes.

# First Read, Then Write
medium | Frontend, Performance, DOM
This function makes all cards as high as the highest one. With 300 cards, the page stands still for a moment. The reason: it reads a size and changes a style in turns, and after each change, the browser has to lay out the page again.

- `equalize()` gives all cards the same height, that of the highest card.
- It works again when the texts have changed, also if all of them are shorter now.
- It needs at most two layouts, however many cards there are.

A layout is counted when a size is read after a style, a text or a class has been changed.

## Files
```html
<div id="cards"></div>
```
```css
body { font-family: sans-serif; }
#cards { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 8px; }
.card { width: 120px; padding: 8px; border: 1px solid #ccc; box-sizing: border-box; }
```
```js
function equalize() {
  const cards = document.querySelectorAll(".card");
  let highest = 0;
  for (const card of cards) {
    card.style.height = "auto";
    highest = Math.max(highest, card.offsetHeight);
  }
  for (const card of cards) {
    card.style.height = `${highest}px`;
  }
}

equalize();
```

## Setup
```js
const cards = document.querySelector("#cards");
window.setTexts = (texts) => {
  while (cards.children.length < texts.length) cards.append(Object.assign(document.createElement("div"), { className: "card" }));
  texts.forEach((text, i) => (cards.children[i].textContent = text));
};
setTexts(Array.from({ length: 300 }, (_, i) => "word ".repeat(1 + ((i * 7) % 23))));

// Counts layouts: a read after something was changed
window.layouts = 0;
let isDirty = true;
const watch = (owner, name, kind) => {
  const { get, set, value } = Object.getOwnPropertyDescriptor(owner, name) ?? {};
  const note = () => {
    if (kind === "write") isDirty = true;
    else if (isDirty) { window.layouts++; isDirty = false; }
  };
  if (value) owner[name] = function (...args) { note(); return value.apply(this, args); };
  else if (kind === "write") Object.defineProperty(owner, name, { configurable: true, get, set(next) { note(); set.call(this, next); } });
  else Object.defineProperty(owner, name, { configurable: true, set, get() { note(); return get.call(this); } });
};
for (const name of ["offsetHeight", "offsetWidth", "offsetTop"]) watch(HTMLElement.prototype, name, "read");
for (const name of ["clientHeight", "clientWidth", "scrollHeight", "getBoundingClientRect", "getClientRects"]) watch(Element.prototype, name, "read");
for (const name of ["setProperty", "removeProperty", "cssText"]) watch(CSSStyleDeclaration.prototype, name, "write");
for (const name of ["className", "setAttribute", "removeAttribute"]) watch(Element.prototype, name, "write");
watch(Node.prototype, "textContent", "write");
watch(HTMLElement.prototype, "style", "write");
// element.style.height = … doesn't go through a function that can be watched, so elements give out a style that is
const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "style").get;
Object.defineProperty(HTMLElement.prototype, "style", {
  configurable: true,
  get() {
    const style = original.call(this);
    return new Proxy(style, {
      get: (_, name) => (typeof style[name] === "function" ? style[name].bind(style) : style[name]),
      set(_, name, next) { isDirty = true; style[name] = next; return true; },
    });
  },
  set(text) { isDirty = true; original.call(this).cssText = text; },
});
```

## Solution
```js
function equalize() {
  const cards = [...document.querySelectorAll(".card")];
  // Write, so that each card shows how high it wants to be
  for (const card of cards) card.style.height = "auto";
  // Read all of them, for the price of one layout
  const highest = Math.max(...cards.map((card) => card.offsetHeight));
  // Write again
  for (const card of cards) card.style.height = `${highest}px`;
}

equalize();
```

## Tests
### All cards are as high as the highest
```js
const heights = new Set($$(".card").map((card) => Math.round(card.getBoundingClientRect().height)));
equal(heights.size, 1, "How many heights there are");
$$(".card").forEach((card) => card.style.setProperty("height", "auto"));
equal([...heights][0], Math.round(Math.max(...$$(".card").map((card) => card.getBoundingClientRect().height))), "The height");
```
### Needs at most two layouts
```js
window.layouts = 0;
equalize();
ok(window.layouts <= 2, `It needed ${window.layouts} layouts`);
```
### Follows texts that have changed
```js
setTexts(Array.from({ length: 300 }, () => "short"));
equalize();
const short = $(".card").getBoundingClientRect().height;
ok(short < 60, `With short texts, the cards are still ${Math.round(short)} px high`);
setTexts(["word ".repeat(60)]);
window.layouts = 0;
equalize();
ok(window.layouts <= 2, `It needed ${window.layouts} layouts`);
equal(new Set($$(".card").map((card) => Math.round(card.getBoundingClientRect().height))).size, 1, "How many heights there are");
ok($(".card").getBoundingClientRect().height > 200, "The cards should be as high as the long text");
```

## Traps
### Never lets them get smaller
```js
function equalize() {
  const cards = [...document.querySelectorAll(".card")];
  const highest = Math.max(...cards.map((card) => card.offsetHeight));
  cards.forEach((card) => (card.style.height = `${highest}px`));
}
equalize();
```
### Resets and reads in turns
```js
function equalize() {
  const cards = [...document.querySelectorAll(".card")];
  const heights = cards.map((card) => {
    card.style.height = "";
    return card.getBoundingClientRect().height;
  });
  cards.forEach((card) => (card.style.height = `${Math.max(...heights)}px`));
}
equalize();
```

## Explanation
Browsers are lazy in a good way: changes are collected, and the page is laid out once, before it is drawn. Reading a size breaks that. The browser has to lay out the page *now* to give the right answer. Reading and writing in turns does it for each card, which is called *layout thrashing*.

So keep the two apart: first all writes, then all reads, then all writes. `getBoundingClientRect`, `offsetHeight`, `scrollTop` and `getComputedStyle` all count as reads.

And here, CSS can do it alone: in a grid, all items in a row are equally high.

# Pictures When They Are Needed
medium | Frontend, Performance, DOM
A page has 100 pictures, and loads all of them at once. Most people only see the first few. Load a picture when it comes close to the window.

- Each `<img>` has its address in `data-src`. Loading means copying it to `src`, once.
- At the start, only pictures in the window, or up to 200 px below it, are loaded.
- While somebody scrolls, the next ones follow. What was never near isn't loaded.
- Use an `IntersectionObserver`, and not a listener for scrolling. It stops watching a picture that is loaded.

(`loading="lazy"` would do nearly the same. This is about how it works.)

## Files
```html
<div id="pictures"></div>
```
```css
body { margin: 0; }
img { display: block; width: 200px; height: 190px; margin-bottom: 10px; background: #ddd; }
```
```js
for (const image of document.querySelectorAll("img")) image.src = image.dataset.src;
```

## Setup
```js
const PICTURE = (i) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 19"><rect width="20" height="19" fill="hsl(${i * 30} 60% 70%)"/></svg>`)}`;
document.querySelector("#pictures").innerHTML = Array.from({ length: 100 }, (_, i) => `<img alt="Picture ${i + 1}" data-src="${PICTURE(i)}">`).join("");

window.loads = 0;
const source = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src");
Object.defineProperty(HTMLImageElement.prototype, "src", { ...source, set(url) { window.loads++; source.set.call(this, url); } });

window.watched = new Set();
window.scrollListeners = 0;
const { observe, unobserve, disconnect } = IntersectionObserver.prototype;
IntersectionObserver.prototype.observe = function (element) { watched.add(element); observe.call(this, element); };
IntersectionObserver.prototype.unobserve = function (element) { watched.delete(element); unobserve.call(this, element); };
IntersectionObserver.prototype.disconnect = function () { watched.clear(); disconnect.call(this); };
const addListener = EventTarget.prototype.addEventListener;
EventTarget.prototype.addEventListener = function (type, ...rest) { if (type === "scroll") window.scrollListeners++; return addListener.call(this, type, ...rest); };
```

## Solution
```js
const observer = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.src = target.dataset.src;
      observer.unobserve(target);
    }
  },
  // `scrollMargin` is for boxes that scroll. This is the window
  { root: document, rootMargin: "0px 0px 200px 0px" },
);

for (const image of document.querySelectorAll("img")) observer.observe(image);
```

## Tests
### Loads only the first ones at the start
```js
const loaded = () => $$("img").flatMap((image, i) => (image.getAttribute("src") ? [i + 1] : []));
await until(() => loaded().length > 0, "No picture was loaded");
await wait(100);
// The window is 800 px high, and a picture with its space 200 px
ok(loaded().includes(4), "Picture 4 is in the window, but wasn't loaded");
ok(loaded().includes(5), "Picture 5 is less than 200 px below the window, but wasn't loaded");
ok(loaded().at(-1) <= 6, `Picture ${loaded().at(-1)} was loaded, which is far below the window`);
equal($("img").getAttribute("src"), $("img").dataset.src, "The address of the first picture");
```
### Loads more while somebody scrolls
```js
const loaded = () => $$("img").flatMap((image, i) => (image.getAttribute("src") ? [i + 1] : []));
await until(() => loaded().length > 0, "No picture was loaded");
window.scrollTo(0, 1000);
await until(() => loaded().includes(9), "Picture 9 is in the window now, but wasn't loaded", 2000);
await wait(100);
ok(loaded().at(-1) <= 11, `Picture ${loaded().at(-1)} was loaded, which is far below the window`);
```
### Leaves out what was jumped over
```js
const isLoaded = (i) => Boolean($$("img")[i - 1].getAttribute("src"));
await until(() => isLoaded(1), "No picture was loaded");
window.scrollTo(0, 100000);
await until(() => isLoaded(100), "The last picture is in the window, but wasn't loaded", 2000);
await wait(100);
ok(!isLoaded(50), "Picture 50 was never near the window, but was loaded");
```
### Loads each one once, and stops watching it
```js
const count = () => $$("img").filter((image) => image.getAttribute("src")).length;
await until(() => count() > 0, "No picture was loaded");
window.scrollTo(0, 3000);
await wait(200);
window.scrollTo(0, 0);
await wait(200);
equal(window.loads, count(), "How often an address was set, compared with how many pictures are loaded");
ok($$("img").every((image) => !image.getAttribute("src") || !watched.has(image)), "A picture that is loaded is still watched");
equal(window.scrollListeners, 0, "How many listeners for scrolling there are");
```

## Traps
### Loads when it is in the window, and not before
```js
const observer = new IntersectionObserver((entries) => {
  for (const entry of entries) if (entry.isIntersecting) { entry.target.src = entry.target.dataset.src; observer.unobserve(entry.target); }
});
document.querySelectorAll("img").forEach((image) => observer.observe(image));
```
### Doesn't ask whether it is in the window
```js
const observer = new IntersectionObserver((entries) => {
  for (const { target } of entries) { target.src = target.dataset.src; observer.unobserve(target); }
}, { root: document, rootMargin: "200px" });
document.querySelectorAll("img").forEach((image) => observer.observe(image));
```

## Explanation
A listener for scrolling runs for each step, has to ask for the place of each picture, and that forces a layout each time. An `IntersectionObserver` is told by the browser, which knows the places anyway.

Right after `observe`, it reports once for *every* element, in the window or not. Without the check for `isIntersecting`, all pictures load at once.

`rootMargin` makes the window bigger than it is, so that a picture is there before people see it. In a frame, as here, it only works with `root: document`.

In practice, write `loading="lazy"`, but not on the pictures at the top: they would come later than they could. You need the observer for other things, such as the next page of a list.

# A List With 10,000 Rows
hard | Frontend, React, Performance | react
This list draws 10,000 rows, and the page needs seconds to open. Draw only what can be seen.

- `List` gets `items`, and shows them in a box that is 400 px high and can be scrolled. Each row is 40 px high.
- There are never more than 30 rows on the page.
- The scroll bar is as long as if all rows were there, and each row is where it would be then.
- After scrolling to any place, the rows that belong there are in the box, without gaps.
- Screen readers hear "10,000 rows" and not 30: the list has `role="list"`, and each row `role="listitem"` with `aria-setsize` and `aria-posinset`, which starts at 1.

## Files
```js
export function List({ items }) {
  return (
    <div className="box">
      {items.map((text, i) => (
        <div className="row" key={i}>{text}</div>
      ))}
    </div>
  );
}

const ITEMS = Array.from({ length: 10000 }, (_, i) => `Row ${i + 1}`);

export default function App() {
  return <List items={ITEMS} />;
}
```
```css
body { font-family: sans-serif; }
.box { height: 400px; overflow-y: auto; border: 1px solid #ccc; }
.row { height: 40px; box-sizing: border-box; padding: 10px; border-bottom: 1px solid #eee; }
```

## Solution
```js
import { useState } from "react";

const ROW = 40;
const HEIGHT = 400;
const EXTRA = 5; // above and below, so that nothing is white while somebody scrolls

export function List({ items }) {
  const [top, setTop] = useState(0);
  const first = Math.max(0, Math.floor(top / ROW) - EXTRA);
  const last = Math.min(items.length, Math.ceil((top + HEIGHT) / ROW) + EXTRA);

  return (
    <div className="box" tabIndex={0} onScroll={(event) => setTop(event.currentTarget.scrollTop)}>
      <div role="list" aria-label="Rows" style={{ position: "relative", height: items.length * ROW }}>
        {items.slice(first, last).map((text, i) => {
          const index = first + i;
          return (
            <div key={index} className="row" role="listitem" aria-setsize={items.length} aria-posinset={index + 1} style={{ position: "absolute", top: index * ROW, left: 0, right: 0 }}>
              {text}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const ITEMS = Array.from({ length: 10000 }, (_, i) => `Row ${i + 1}`);

export default function App() {
  return <List items={ITEMS} />;
}
```

## Tests
### Draws at most 30 rows, and the first ones at the start
```js
const rows = all("listitem");
ok(rows.length >= 10 && rows.length <= 30, `There are ${rows.length} rows on the page`);
equal(rows[0].textContent, "Row 1", "The first row");
near(box($(".box")).height, 400, "The height of the box", 2);
```
### Can be scrolled as far as with all rows
```js
near($(".box").scrollHeight, 400000, "How high everything in the box is", 2);
```
### Shows the right rows at any place
```js
const list = $(".box");
for (const top of [1000, 200013, 400000, 90]) {
  list.scrollTop = top;
  await until(() => {
    const { top: start } = list.getBoundingClientRect();
    const first = Math.floor(list.scrollTop / 40) + 1;
    const row = all("listitem").find((row) => row.textContent === `Row ${first}`);
    return row && Math.abs(row.getBoundingClientRect().top - start - ((first - 1) * 40 - list.scrollTop)) <= 2;
  }, `After scrolling to ${top} px, the first row isn't there, or is in the wrong place`);
  const { top: start, bottom: end } = list.getBoundingClientRect();
  const seen = all("listitem").map((row) => row.getBoundingClientRect()).filter((row) => row.bottom > start + 2 && row.top < end - 2).sort((a, b) => a.top - b.top);
  ok(seen.at(-1).bottom >= end - 3, `After scrolling to ${top} px, there is a gap at the bottom`);
  for (let i = 1; i < seen.length; i++) near(seen[i].top, seen[i - 1].bottom, "Where a row starts, compared with the end of the one before");
  ok(all("listitem").length <= 30, `There are ${all("listitem").length} rows on the page`);
}
```
### Screen readers hear how many there are
```js
find("list");
$(".box").scrollTop = 4000;
await until(() => all("listitem").some((row) => row.textContent === "Row 105"), "After scrolling to 4000 px, row 105 isn't there");
const row = all("listitem").find((row) => row.textContent === "Row 105");
equal([row.getAttribute("aria-posinset"), row.getAttribute("aria-setsize")], ["105", "10000"], "aria-posinset and aria-setsize of row 105");
```
### Works with a short list
```js
await render("List", { items: ["One", "Two", "Three"] });
equal(all("listitem").map((row) => row.textContent), ["One", "Two", "Three"], "The rows");
ok($(".box").scrollHeight <= 402, "Nothing has to be scrolled");
```

## Traps
### No row above and below, and one is missing
```js
import { useState } from "react";
export function List({ items }) {
  const [top, setTop] = useState(0);
  const first = Math.floor(top / 40);
  return (
    <div className="box" onScroll={(event) => setTop(event.currentTarget.scrollTop)}>
      <div role="list" style={{ position: "relative", height: items.length * 40 }}>
        {items.slice(first, first + 10).map((text, i) => <div key={first + i} className="row" role="listitem" aria-setsize={items.length} aria-posinset={first + i + 1} style={{ position: "absolute", top: (first + i) * 40 }}>{text}</div>)}
      </div>
    </div>
  );
}
export default function App() { return <List items={Array.from({ length: 10000 }, (_, i) => `Row ${i + 1}`)} />; }
```
### Loads more at the end, and keeps all of them
```js
import { useState } from "react";
export function List({ items }) {
  const [count, setCount] = useState(20);
  return (
    <div className="box" role="list" onScroll={({ currentTarget: { scrollTop } }) => setCount(Math.max(count, Math.ceil(scrollTop / 40) + 20))}>
      {items.slice(0, count).map((text, i) => <div key={i} className="row" role="listitem" aria-setsize={items.length} aria-posinset={i + 1}>{text}</div>)}
    </div>
  );
}
export default function App() { return <List items={Array.from({ length: 10000 }, (_, i) => `Row ${i + 1}`)} />; }
```

## Explanation
This is *windowing*, or a virtual list. An empty box with the full height makes the scroll bar right. The few rows in it are placed by their index. Which ones are needed follows from `scrollTop` with one division.

At 90 px, half of row 3 is cut off at the top, and so 11 rows can be seen and not 10. That is where the gap comes from. Some more rows at both ends hide that drawing comes a moment after scrolling.

It has a price. The browser can't find text in rows that aren't there, and screen readers need to be told how many there are. So try pages or `content-visibility: auto` first. With rows of different heights, use a library.
