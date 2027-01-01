# Three Rules Lose
easy | Frontend, CSS
Three rules in this CSS have no effect, because others win against them. Help them, without changing any color or size in the rules.

- The smaller paragraph has 14 px, and the other one 22 px.
- "Confirm" is green with white, bold text. "Cancel" stays white with black text. Both have 20 px.
- The child in the last box is bold (800) and has 14 px. The boxes around it stay thin (100) and have 22 px.

Change selectors or the order of the rules. The HTML stays as it is, and `!important` isn't allowed.

Adapted from the [CSS exercises](https://github.com/TheOdinProject/css-exercises/tree/main/foundations/cascade/01-cascade-fix) of The Odin Project.

## Files
```html
<p class="para">I'm just a paragraph with extra bold text!</p>
<p class="para small-para">I'm a smaller paragraph, also with extra bold text!</p>
<button id="confirm-button" class="button confirm">Confirm</button>
<button id="cancel-button" class="button cancel">Cancel</button>
<div class="text">I'm a div with thin text!</div>
<div class="text">I'm a div with thin text and a child div!
  <div class="text child">I'm a smaller child div with extra bold text.</div>
</div>
```
```css
body {
  font-family: Arial, Helvetica, sans-serif;
}

.para,
.small-para {
  color: hsl(0, 0%, 0%);
  font-weight: 800;
}

.small-para {
  font-size: 14px;
  font-weight: 800;
}

.para {
  font-size: 22px;
}

.confirm {
  background: green;
  color: white;
  font-weight: bold;
}

.button {
  background-color: rgb(255, 255, 255);
  color: rgb(0, 0, 0);
  font-size: 20px;
}

.child {
  color: rgb(0, 0, 0);
  font-weight: 800;
  font-size: 14px;
}

div.text {
  color: rgb(0, 0, 0);
  font-size: 22px;
  font-weight: 100;
}
```

## Solution
```css
body {
  font-family: Arial, Helvetica, sans-serif;
}

.para,
.small-para {
  color: hsl(0, 0%, 0%);
  font-weight: 800;
}

.para {
  font-size: 22px;
}

.button {
  background-color: rgb(255, 255, 255);
  color: rgb(0, 0, 0);
  font-size: 20px;
}

div.text {
  color: rgb(0, 0, 0);
  font-size: 22px;
  font-weight: 100;
}

.small-para {
  font-size: 14px;
  font-weight: 800;
}

.button.confirm {
  background: green;
  color: white;
  font-weight: bold;
}

.text .child {
  color: rgb(0, 0, 0);
  font-weight: 800;
  font-size: 14px;
}
```

## Tests
### The smaller paragraph is smaller
```js
equal($$(".para").map((element) => style(element, "font-size")), ["22px", "14px"], "The font sizes of the two paragraphs");
equal($$(".para").map((element) => style(element, "font-weight")), ["800", "800"], "How bold they are");
```
### "Confirm" is green, and "Cancel" isn't
```js
const look = (id) => ["background-color", "color", "font-weight", "font-size"].map((property) => style($(id), property));
equal(look("#confirm-button"), ["rgb(0, 128, 0)", "rgb(255, 255, 255)", "700", "20px"], "Background, text, weight and size of Confirm");
equal(look("#cancel-button"), ["rgb(255, 255, 255)", "rgb(0, 0, 0)", "400", "20px"], "Background, text, weight and size of Cancel");
```
### The child is small and bold, and its parents aren't
```js
const look = (element) => ["font-size", "font-weight"].map((property) => style(element, property));
equal(look($(".child")), ["14px", "800"], "Size and weight of the child");
for (const element of $$(".text:not(.child)")) equal(look(element), ["22px", "100"], "Size and weight of a box that is no child");
```
### Without !important
```js
const text = $$("style").map((element) => element.textContent).join("").replace(/\/\*.*?\*\//gs, "");
ok(!/!\s*important/.test(text), "`!important` isn't allowed here");
ok(!$("[style]"), "The HTML should stay without styles");
```

## Traps
### Only moved to the end
```css
body {
  font-family: Arial, Helvetica, sans-serif;
}

.para,
.small-para {
  color: hsl(0, 0%, 0%);
  font-weight: 800;
}

.para {
  font-size: 22px;
}

.button {
  background-color: rgb(255, 255, 255);
  color: rgb(0, 0, 0);
  font-size: 20px;
}

div.text {
  color: rgb(0, 0, 0);
  font-size: 22px;
  font-weight: 100;
}

.small-para {
  font-size: 14px;
  font-weight: 800;
}

.confirm {
  background: green;
  color: white;
  font-weight: bold;
}

.child {
  color: rgb(0, 0, 0);
  font-weight: 800;
  font-size: 14px;
}
```
### Important for everybody
```css
body {
  font-family: Arial, Helvetica, sans-serif;
}

.para,
.small-para {
  color: hsl(0, 0%, 0%);
  font-weight: 800;
}

.small-para {
  font-size: 14px !important;
  font-weight: 800;
}

.para {
  font-size: 22px;
}

.confirm {
  background: green !important;
  color: white !important;
  font-weight: bold;
}

.button {
  background-color: rgb(255, 255, 255);
  color: rgb(0, 0, 0);
  font-size: 20px;
}

.child {
  color: rgb(0, 0, 0);
  font-weight: 800 !important;
  font-size: 14px !important;
}

div.text {
  color: rgb(0, 0, 0);
  font-size: 22px;
  font-weight: 100;
}
```

## Explanation
Two questions decide which rule wins. First, whose selector is more specific: ids count before classes, and classes before elements. Only if that is equal, the later rule wins.

- `.small-para` and `.para` are equal, so the order decides.
- `.confirm` and `.button` are equal, too. Here, the order would do. `.button.confirm` also works if somebody moves the rules later.
- `div.text` is a class *and* an element, and beats `.child` from anywhere. Moving isn't enough, and `.text .child` has two classes.

`!important` wins once, and then the next person needs it, too. Large projects avoid the whole fight with one class per element, or with `@layer`.

# A Header Like Everywhere
easy | Frontend, CSS, Flexbox
Links at the left, a logo in the middle, links at the right: lay out this header with flexbox.

- All links and the logo are in one line, and their middles are at the same height.
- The first link is 8 px from the left end of the header, and the last one 8 px from the right end, in any window from 700 px on.
- The logo has the same space at both sides.
- Links of a group have 8 px between them.

Only CSS is needed.

Adapted from the [CSS exercises](https://github.com/TheOdinProject/css-exercises/tree/main/foundations/flex/02-flex-header) of The Odin Project.

## Files
```html
<div class="header">
  <div class="left-links">
    <ul>
      <li><a href="#">ONE</a></li>
      <li><a href="#">TWO</a></li>
      <li><a href="#">THREE</a></li>
    </ul>
  </div>
  <div class="logo">LOGO</div>
  <div class="right-links">
    <ul>
      <li><a href="#">FOUR</a></li>
      <li><a href="#">FIVE</a></li>
      <li><a href="#">SIX</a></li>
    </ul>
  </div>
</div>
```
```css
.header  {
  font-family: monospace;
  background: papayawhip;
}

.logo {
  font-size: 48px;
  font-weight: 900;
  color: tomato;
  background: white;
  padding: 4px 32px;
}

ul {
  /* this removes the dots on the list items*/
  list-style-type: none;
}

a {
  font-size: 22px;
  background: white;
  padding: 8px;
  /* this removes the line under the links */
  text-decoration: none;
}
```

## Solution
```css
.header  {
  font-family: monospace;
  background: papayawhip;
}

.logo {
  font-size: 48px;
  font-weight: 900;
  color: tomato;
  background: white;
  padding: 4px 32px;
}

ul {
  /* this removes the dots on the list items*/
  list-style-type: none;
}

a {
  font-size: 22px;
  background: white;
  padding: 8px;
  /* this removes the line under the links */
  text-decoration: none;
}

.header { display: flex; align-items: center; justify-content: space-between; padding: 8px; }
ul { display: flex; gap: 8px; margin: 0; padding: 0; }
```

## Tests
### Reaches both ends of a wide window (1400 px)
```js
const header = box($(".header"));
const links = $$(".header li").map((link) => box(link));
const logo = box($(".logo"));
near(links[0].left - header.left, 8, "The space at the left of the first link");
near(header.right - links[5].right, 8, "The space at the right of the last link");
near(logo.left - links[2].right, links[3].left - logo.right, "The space at the left of the logo, compared with the right");
```
### And those of a narrow one (700 px)
```js
const header = box($(".header"));
const links = $$(".header li").map((link) => box(link));
const logo = box($(".logo"));
near(links[0].left - header.left, 8, "The space at the left of the first link");
near(header.right - links[5].right, 8, "The space at the right of the last link");
near(logo.left - links[2].right, links[3].left - logo.right, "The space at the left of the logo, compared with the right");
```
### Everything is at the same height
```js
const middle = ({ top, bottom }) => (top + bottom) / 2;
const logo = middle(box($(".logo")));
for (const link of $$(".header li")) near(middle(box(link)), logo, `The middle of "${link.textContent}", compared with the logo`, 2);
near(middle(box($(".header"))), logo, "The middle of the header, compared with the logo", 2);
```
### Links have 8 px between them
```js
const links = $$(".header li").map((link) => box(link));
for (const i of [1, 2, 4, 5]) near(links[i].left - links[i - 1].right, 8, `The space before link ${i + 1}`);
```

## Traps
### Space around instead of between
```css
.header  {
  font-family: monospace;
  background: papayawhip;
}

.logo {
  font-size: 48px;
  font-weight: 900;
  color: tomato;
  background: white;
  padding: 4px 32px;
}

ul {
  /* this removes the dots on the list items*/
  list-style-type: none;
}

a {
  font-size: 22px;
  background: white;
  padding: 8px;
  /* this removes the line under the links */
  text-decoration: none;
}

.header { display: flex; align-items: center; justify-content: space-around; padding: 8px; }
ul { display: flex; gap: 8px; margin: 0; padding: 0; }
```
### The browser's own space around lists stays
```css
.header  {
  font-family: monospace;
  background: papayawhip;
}

.logo {
  font-size: 48px;
  font-weight: 900;
  color: tomato;
  background: white;
  padding: 4px 32px;
}

ul {
  /* this removes the dots on the list items*/
  list-style-type: none;
}

a {
  font-size: 22px;
  background: white;
  padding: 8px;
  /* this removes the line under the links */
  text-decoration: none;
}

.header { display: flex; align-items: center; justify-content: space-between; padding: 8px; }
ul { display: flex; gap: 8px; }
```

## Explanation
`justify-content: space-between` pushes the first and the last item to the ends, and shares the rest equally. `align-items: center` does the other direction. The lists are flex containers of their own, which is normal: each one only lays out its direct children.

Lists come with a margin and a padding of 40 px at the left for their dots. That is where the odd space comes from if one forgets it.

The logo isn't exactly in the middle of the *window*, since the groups aren't equally wide. If it has to be, use a grid with `1fr auto 1fr`.

# Are You Sure?
medium | Frontend, CSS, Flexbox
Lay out this box. For that, the HTML needs some more elements around the others.

- Inside of the box, 16 px are left at all sides. There are also 16 px between the icon and the text.
- The icon is at the top left, and stays a circle of 42 px.
- The heading, the text and the button "Continue" start at the same place from the left, next to the icon.
- The heading is bold, and bigger than the text.
- The button "✖" is at the right end, and its middle is at the height of the heading's middle.

Keep the classes that are there. The tests look for them.

Adapted from the [CSS exercises](https://github.com/TheOdinProject/css-exercises/tree/main/foundations/flex/05-flex-modal) of The Odin Project.

## Files
```html
<div class="modal">
  <div class="icon">!</div>
  <div class="header">Are you sure you want to do that?</div>
  <button class="close-button">✖</button>
  <div class="text">All of your files will be deleted from this computer and from all others. Nobody can bring them back after that, not even those who keep the backups. If you only want some space, you can move them somewhere else.</div>
  <button class="continue">Continue</button>
  <button class="cancel">Cancel</button>
</div>
```
```css
html, body {
  height: 100%;
}

body {
  font-family: sans-serif;
  margin: 0;
  background: #aaa;
  color: #333;
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal {
  background: white;
  width: 480px;
  border-radius: 10px;
  box-shadow: 2px 4px 16px rgba(0,0,0,.2);
}

.icon {
  color: royalblue;
  font-size: 26px;
  font-weight: 700;
  background: lavender;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.close-button {
  background: #eee;
  border-radius: 50%;
  color: #888;
  font-weight: 400;
  font-size: 16px;
  height: 24px;
  width: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid #eee;
  padding: 0;
}

button {
  cursor: pointer;
  padding: 8px 16px;
  border-radius: 8px;
}

button.continue {
  background: royalblue;
  border: 1px solid royalblue;
  color: white;
}

button.cancel {
  background: white;
  border: 1px solid #ddd;
  color: royalblue;
}
```

## Solution
```html
<div class="modal">
  <div class="icon">!</div>
  <div class="content">
    <div class="top">
      <div class="header">Are you sure you want to do that?</div>
      <button class="close-button">✖</button>
    </div>
    <div class="text">All of your files will be deleted from this computer and from all others. Nobody can bring them back after that, not even those who keep the backups. If you only want some space, you can move them somewhere else.</div>
    <button class="continue">Continue</button>
    <button class="cancel">Cancel</button>
  </div>
</div>
```
```css
html, body {
  height: 100%;
}

body {
  font-family: sans-serif;
  margin: 0;
  background: #aaa;
  color: #333;
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal {
  background: white;
  width: 480px;
  border-radius: 10px;
  box-shadow: 2px 4px 16px rgba(0,0,0,.2);
}

.icon {
  color: royalblue;
  font-size: 26px;
  font-weight: 700;
  background: lavender;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.close-button {
  background: #eee;
  border-radius: 50%;
  color: #888;
  font-weight: 400;
  font-size: 16px;
  height: 24px;
  width: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid #eee;
  padding: 0;
}

button {
  cursor: pointer;
  padding: 8px 16px;
  border-radius: 8px;
}

button.continue {
  background: royalblue;
  border: 1px solid royalblue;
  color: white;
}

button.cancel {
  background: white;
  border: 1px solid #ddd;
  color: royalblue;
}

.modal { display: flex; gap: 16px; padding: 16px; box-sizing: border-box; }
.top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.header { font-size: 18px; font-weight: 700; }
.text { margin-bottom: 16px; }
.icon { flex: none; }
```

## Tests
### The icon is at the top left, and is a circle
```js
const modal = box($(".modal"));
const icon = box($(".icon"));
equal([icon.width, icon.height], [42, 42], "Width and height of the icon");
near(icon.left - modal.left, 16, "The space at the left of the icon");
near(icon.top - modal.top, 16, "The space above the icon", 6);
```
### Heading, text and button start at the same place
```js
const start = box($(".icon")).right + 16;
for (const name of [".header", ".text", ".continue"]) near(box($(name)).left, start, `Where ${name} starts`);
ok(box($(".header")).bottom <= box($(".text")).top && box($(".text")).bottom <= box($(".continue")).top, "They should be below each other: heading, text, buttons");
near(box($(".cancel")).top, box($(".continue")).top, "The height of Cancel, compared with Continue");
```
### 16 px are left at all sides
```js
const modal = box($(".modal"));
near(modal.right - box($(".text")).right, 16, "The space at the right of the text", 2);
near(modal.bottom - box($(".continue")).bottom, 16, "The space below the buttons", 2);
```
### The button to close is at the right of the heading
```js
const middle = ({ top, bottom }) => (top + bottom) / 2;
const close = box($(".close-button"));
near(box($(".modal")).right - close.right, 16, "The space at the right of the button");
near(middle(close), middle(box($(".header"))), "The middle of the button, compared with the heading", 2);
ok(Number(style($(".header"), "font-weight")) >= 600 && parseFloat(style($(".header"), "font-size")) > parseFloat(style($(".text"), "font-size")), "The heading should be bold, and bigger than the text");
```

## Traps
### The text squeezes the icon
```html
<div class="modal">
  <div class="icon">!</div>
  <div class="content">
    <div class="top">
      <div class="header">Are you sure you want to do that?</div>
      <button class="close-button">✖</button>
    </div>
    <div class="text">All of your files will be deleted from this computer and from all others. Nobody can bring them back after that, not even those who keep the backups. If you only want some space, you can move them somewhere else.</div>
    <button class="continue">Continue</button>
    <button class="cancel">Cancel</button>
  </div>
</div>
```
```css
html, body {
  height: 100%;
}

body {
  font-family: sans-serif;
  margin: 0;
  background: #aaa;
  color: #333;
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal {
  background: white;
  width: 480px;
  border-radius: 10px;
  box-shadow: 2px 4px 16px rgba(0,0,0,.2);
}

.icon {
  color: royalblue;
  font-size: 26px;
  font-weight: 700;
  background: lavender;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.close-button {
  background: #eee;
  border-radius: 50%;
  color: #888;
  font-weight: 400;
  font-size: 16px;
  height: 24px;
  width: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid #eee;
  padding: 0;
}

button {
  cursor: pointer;
  padding: 8px 16px;
  border-radius: 8px;
}

button.continue {
  background: royalblue;
  border: 1px solid royalblue;
  color: white;
}

button.cancel {
  background: white;
  border: 1px solid #ddd;
  color: royalblue;
}

.modal { display: flex; gap: 16px; padding: 16px; box-sizing: border-box; }
.top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.header { font-size: 18px; font-weight: 700; }
.text { margin-bottom: 16px; }
```
### The button has its own line
```html
<div class="modal">
  <div class="icon">!</div>
  <div class="content">
    <div class="header">Are you sure you want to do that?</div>
    <button class="close-button">✖</button>
    <div class="text">All of your files will be deleted from this computer and from all others. Nobody can bring them back after that, not even those who keep the backups. If you only want some space, you can move them somewhere else.</div>
    <button class="continue">Continue</button>
    <button class="cancel">Cancel</button>
  </div>
</div>
```
```css
html, body {
  height: 100%;
}

body {
  font-family: sans-serif;
  margin: 0;
  background: #aaa;
  color: #333;
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal {
  background: white;
  width: 480px;
  border-radius: 10px;
  box-shadow: 2px 4px 16px rgba(0,0,0,.2);
}

.icon {
  color: royalblue;
  font-size: 26px;
  font-weight: 700;
  background: lavender;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.close-button {
  background: #eee;
  border-radius: 50%;
  color: #888;
  font-weight: 400;
  font-size: 16px;
  height: 24px;
  width: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid #eee;
  padding: 0;
}

button {
  cursor: pointer;
  padding: 8px 16px;
  border-radius: 8px;
}

button.continue {
  background: royalblue;
  border: 1px solid royalblue;
  color: white;
}

button.cancel {
  background: white;
  border: 1px solid #ddd;
  color: royalblue;
}

.modal { display: flex; gap: 16px; padding: 16px; box-sizing: border-box; }
.top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.header { font-size: 18px; font-weight: 700; }
.text { margin-bottom: 16px; }
.icon { flex: none; }
```

## Explanation
Draw the boxes first. At the top level, there are two things next to each other: the icon, and everything else. So everything else needs an element around it. In there, the first line has two things at its ends, which makes one more container.

Flex items shrink if there isn't enough space, and the long text asks for a lot. `flex: none` protects the icon. An icon that turns into an egg is nearly always this.

A real dialog also needs `<dialog>`, a name and keys. "A Dialog That Keeps the Focus" is about that.

# It Slides In
medium | Frontend, CSS, Animation
The box appears at once when somebody clicks on "Open Modal". Let it slide and fade instead, with CSS only.

- While it is closed, it is at least 50 px higher than while it is open.
- On opening, it moves down to the middle of the window and fades in. On closing, it does the same backwards.
- Each way takes between 0.2 and 1 second.
- In between, nothing else changes: closed, it is invisible and can't be clicked, and open, it is exactly in the middle.

The JavaScript gives the class `show` to the box and to what is behind it, and takes it away again.

Adapted from the [CSS exercises](https://github.com/TheOdinProject/css-exercises/tree/main/advanced-html-css/animation/02-pop-up) of The Odin Project.

## Files
```html
<div class="backdrop"></div>
<div class="popup-modal">
  <h1>Look at me!</h1>
  <p>I'm a pop up dialog!</p>
  <button id="close-modal">Close Modal</button>
</div>
<div class="button-container">
  <button id="trigger-modal">Open Modal</button>
</div>
```
```css
* {
  padding: 0;
  margin: 0;
}

body {
  overflow: hidden;
}

.button-container {
  width: 100vw;
  height: 100vh;
  background-color: #ffffff;
  opacity: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

button {
  padding: 20px;
  color: #ffffff;
  background-color: #0e79dd;
  border: none;
  border-radius: 5px;
  font-weight: 600;
}

.popup-modal {
  padding: 32px 64px;
  background-color: white;
  border: 1px solid black;
  border-radius: 10px;
  position: fixed;
  top: 50%;
  left: 50%;
  transform-origin: center;
  transform: translate(-50%, -50%);
  pointer-events: none;
  opacity: 0%;
  text-align: center;
}

.popup-modal p {
  margin-bottom: 24px;
}

.backdrop {
  pointer-events: none;
  position: fixed;
  inset: 0;
  background: #000;
  opacity: 0%;
}

.popup-modal.show {
  opacity: 100%;
  pointer-events: all;
}

.backdrop.show {
  opacity: 30%;
}
```
```js
const openButton = document.getElementById('trigger-modal');
const closeButton = document.getElementById('close-modal');

function toggleModal() {
  const modalDiv = document.querySelector('.popup-modal');
  const backdrop = document.querySelector('.backdrop');
  modalDiv.classList.toggle('show');
  backdrop.classList.toggle('show');
}

openButton.addEventListener('click', toggleModal);
closeButton.addEventListener('click', toggleModal);
```

## Solution
```css
* {
  padding: 0;
  margin: 0;
}

body {
  overflow: hidden;
}

.button-container {
  width: 100vw;
  height: 100vh;
  background-color: #ffffff;
  opacity: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

button {
  padding: 20px;
  color: #ffffff;
  background-color: #0e79dd;
  border: none;
  border-radius: 5px;
  font-weight: 600;
}

.popup-modal {
  padding: 32px 64px;
  background-color: white;
  border: 1px solid black;
  border-radius: 10px;
  position: fixed;
  top: 50%;
  left: 50%;
  transform-origin: center;
  transform: translate(-50%, -50%);
  pointer-events: none;
  opacity: 0%;
  text-align: center;
}

.popup-modal p {
  margin-bottom: 24px;
}

.backdrop {
  pointer-events: none;
  position: fixed;
  inset: 0;
  background: #000;
  opacity: 0%;
}

.popup-modal.show {
  opacity: 100%;
  pointer-events: all;
}

.backdrop.show {
  opacity: 30%;
}

.popup-modal { transform: translate(-50%, -100%); transition: transform 0.3s ease-in-out, opacity 0.4s ease; }
.popup-modal.show { transform: translate(-50%, -50%); }
.backdrop { transition: opacity 0.4s ease; }
```

## Tests
### Moves down and fades in
```js
const popup = $(".popup-modal");
const closed = box(popup).top;
await click(find("button", "Open Modal"));
const moves = popup.getAnimations();
ok(moves.length > 0, "Nothing moves after the click");
for (const move of moves) {
  const { duration } = move.effect.getTiming();
  ok(duration >= 200 && duration <= 1000, `Something takes ${duration / 1000} seconds`);
  move.pause();
  move.currentTime = duration / 2;
}
const half = [box(popup).top, Number(style(popup, "opacity"))];
for (const move of moves) move.finish();
const open = box(popup).top;
ok(open - closed >= 50, `Closed, it is only ${Math.round(open - closed)} px higher than open`);
ok(half[0] > closed + 1 && half[0] < open - 1, "After half of the time, it should be between both places");
ok(half[1] > 0.02 && half[1] < 0.98, `After half of the time, its opacity is ${half[1]}`);
```
### Goes back the same way
```js
const popup = $(".popup-modal");
const closed = box(popup).top;
await click(find("button", "Open Modal"));
for (const move of popup.getAnimations()) move.finish();
const open = box(popup).top;
await click($("#close-modal"));
const moves = popup.getAnimations();
ok(moves.length > 0, "Nothing moves on closing");
for (const move of moves) {
  move.pause();
  move.currentTime = move.effect.getTiming().duration / 2;
}
const half = box(popup).top;
ok(half > closed + 1 && half < open - 1, "After half of the time, it should be between both places");
for (const move of moves) move.finish();
near(box(popup).top, closed, "Where it is once it is closed");
```
### Is in the middle while it is open
```js
const popup = $(".popup-modal");
await click(find("button", "Open Modal"));
for (const move of document.getAnimations()) move.finish();
const { left, right, top, bottom } = box(popup);
near((left + right) / 2, innerWidth / 2, "Its middle, from the left");
near((top + bottom) / 2, innerHeight / 2, "Its middle, from the top");
equal([style(popup, "opacity"), style(popup, "pointer-events") !== "none"], ["1", true], "Its opacity, and whether it can be clicked");
```
### Is out of the way while it is closed
```js
equal([style($(".popup-modal"), "opacity"), style($(".popup-modal"), "pointer-events")], ["0", "none"], "Its opacity and pointer-events");
equal(document.getAnimations().length, 0, "How much moves when the page opens");
```

## Traps
### Only moves on the way in
```css
* {
  padding: 0;
  margin: 0;
}

body {
  overflow: hidden;
}

.button-container {
  width: 100vw;
  height: 100vh;
  background-color: #ffffff;
  opacity: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

button {
  padding: 20px;
  color: #ffffff;
  background-color: #0e79dd;
  border: none;
  border-radius: 5px;
  font-weight: 600;
}

.popup-modal {
  padding: 32px 64px;
  background-color: white;
  border: 1px solid black;
  border-radius: 10px;
  position: fixed;
  top: 50%;
  left: 50%;
  transform-origin: center;
  transform: translate(-50%, -50%);
  pointer-events: none;
  opacity: 0%;
  text-align: center;
}

.popup-modal p {
  margin-bottom: 24px;
}

.backdrop {
  pointer-events: none;
  position: fixed;
  inset: 0;
  background: #000;
  opacity: 0%;
}

.popup-modal.show {
  opacity: 100%;
  pointer-events: all;
}

.backdrop.show {
  opacity: 30%;
}

.popup-modal { transform: translate(-50%, -100%); }
.popup-modal.show { transform: translate(-50%, -50%); transition: transform 0.3s ease-in-out, opacity 0.4s ease; }
.backdrop { transition: opacity 0.4s ease; }
```
### An animation that only knows the way in
```css
* {
  padding: 0;
  margin: 0;
}

body {
  overflow: hidden;
}

.button-container {
  width: 100vw;
  height: 100vh;
  background-color: #ffffff;
  opacity: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

button {
  padding: 20px;
  color: #ffffff;
  background-color: #0e79dd;
  border: none;
  border-radius: 5px;
  font-weight: 600;
}

.popup-modal {
  padding: 32px 64px;
  background-color: white;
  border: 1px solid black;
  border-radius: 10px;
  position: fixed;
  top: 50%;
  left: 50%;
  transform-origin: center;
  transform: translate(-50%, -50%);
  pointer-events: none;
  opacity: 0%;
  text-align: center;
}

.popup-modal p {
  margin-bottom: 24px;
}

.backdrop {
  pointer-events: none;
  position: fixed;
  inset: 0;
  background: #000;
  opacity: 0%;
}

.popup-modal.show {
  opacity: 100%;
  pointer-events: all;
}

.backdrop.show {
  opacity: 30%;
}

@keyframes come { from { transform: translate(-50%, -100%); opacity: 0; } }
.popup-modal.show { animation: come 0.4s; }
```

## Explanation
A transition needs two states, and there are already two: with the class `show`, and without it. Give the closed state another place, and say how long the way takes.

The `transition` belongs to the element *without* `show`. What counts is the style that applies after the change, so a transition that is only written at `.show` is gone as soon as the class is, and the box jumps.

`transform` and `opacity` are the two properties that can move without laying out the page again. With `top`, it might look the same, and stutter on a slow phone.

For people who get dizzy, put the movement into `@media (prefers-reduced-motion: no-preference)`, and let it only fade for everybody else.

# The Menu Unfolds
medium | Frontend, CSS, Animation
A click on "MENU" shows the list at once. Let it unfold, with a small bounce at the end, and with CSS only.

- It starts flat and gets to its full height in 0.2 to 1 second.
- On the way, it gets between 2% and 30% higher than it is at the end, and then comes back.
- Its upper edge stays below the title all the time.
- Nothing else on the page moves while it unfolds.

The JavaScript gives the list the class `visible`. Without it, the list isn't displayed.

Adapted from the [CSS exercises](https://github.com/TheOdinProject/css-exercises/tree/main/advanced-html-css/animation/03-dropdown-menu) of The Odin Project.

## Files
```html
<div class="dropdown-container">
    <div class="menu-title">MENU</div>
    <ul class="dropdown-menu">
        <li>ITEM 1</li>
        <li>ITEM 2</li>
        <li>ITEM 3</li>
        <li>ITEM 4</li>
        <li>ITEM 5</li>
    </ul>
</div>
```
```css
.dropdown-container {
  max-width: 250px;
  margin: 40px auto;
  text-align: center;
  line-height: 50px;
  font-size: 15px;
  color: rgb(247, 247, 247);
  cursor: pointer;
}

.menu-title {
  background-color: rgb(163, 162, 162);
}

.dropdown-menu {
  list-style: none;
  padding: 0;
  margin: 0;
  background-color: rgb(99, 97, 97);

  display: none;
}

ul.dropdown-menu li:hover {
  background: rgb(47, 46, 46);
}

.visible {
  display: block;
}
```
```js
const dropdownContainer = document.querySelector(".dropdown-container");
const menuTitle = document.querySelector(".menu-title");
const dropdownMenu = document.querySelector(".dropdown-menu");

menuTitle.addEventListener("click", (e) => {
  if (e.target === e.currentTarget) {
    dropdownMenu.classList.toggle("visible");
  }
})

window.addEventListener("click", (e) => {
  if (!dropdownContainer.contains(e.target)) {
    dropdownMenu.classList.remove("visible")
  }
})
```

## Solution
```css
.dropdown-container {
  max-width: 250px;
  margin: 40px auto;
  text-align: center;
  line-height: 50px;
  font-size: 15px;
  color: rgb(247, 247, 247);
  cursor: pointer;
}

.menu-title {
  background-color: rgb(163, 162, 162);
}

.dropdown-menu {
  list-style: none;
  padding: 0;
  margin: 0;
  background-color: rgb(99, 97, 97);

  display: none;
}

ul.dropdown-menu li:hover {
  background: rgb(47, 46, 46);
}

.visible {
  display: block;
}

.visible { transform-origin: top; animation: expand 500ms ease-in-out; }

@keyframes expand {
  0% { transform: scaleY(0); }
  70% { transform: scaleY(1.1); }
  100% { transform: scaleY(1); }
}
```

## Tests
### Gets from flat to its full height
```js
const menu = $(".dropdown-menu");
await click($(".menu-title"));
const [move] = menu.getAnimations();
ok(move, "Nothing moves after the click");
const { duration } = move.effect.getTiming();
ok(duration >= 200 && duration <= 1000, `It takes ${duration / 1000} seconds`);
move.pause();
move.currentTime = 0;
ok(box(menu).height < 25, `At the start, it is already ${Math.round(box(menu).height)} px high`);
move.finish();
near(box(menu).height, 250, "Its height at the end");
```
### Bounces a little
```js
const menu = $(".dropdown-menu");
await click($(".menu-title"));
const [move] = menu.getAnimations();
ok(move, "Nothing moves after the click");
move.pause();
const { duration } = move.effect.getTiming();
const heights = Array.from({ length: 50 }, (_, i) => {
  move.currentTime = (duration * i) / 50;
  return box(menu).height;
});
const most = Math.max(...heights) / 250;
ok(most >= 1.02 && most <= 1.3, `At its highest, it has ${Math.round(most * 100)}% of its height`);
ok(heights.indexOf(Math.max(...heights)) > 15, "The bounce belongs near the end");
```
### Stays below the title, and moves nothing else
```js
const menu = $(".dropdown-menu");
document.body.insertAdjacentHTML("beforeend", "<p id='below'>Below</p>");
await click($(".menu-title"));
const [move] = menu.getAnimations();
ok(move, "Nothing moves after the click");
move.pause();
const { duration } = move.effect.getTiming();
const title = box($(".menu-title")).bottom;
const places = new Set();
for (let i = 0; i < 10; i++) {
  move.currentTime = (duration * i) / 10;
  near(box(menu).top, title, "Its upper edge, compared with the end of the title");
  places.add(Math.round(box($("#below")).top));
}
equal(places.size, 1, "At how many places the text below was");
```
### Still opens and closes
```js
const menu = $(".dropdown-menu");
ok(!isShown(menu), "It is closed at the start");
await click($(".menu-title"));
ok(isShown(menu), "It should be open after a click");
await click($(".menu-title"));
ok(!isShown(menu), "It should be closed after another click");
```

## Traps
### Unfolds from its middle
```css
.dropdown-container {
  max-width: 250px;
  margin: 40px auto;
  text-align: center;
  line-height: 50px;
  font-size: 15px;
  color: rgb(247, 247, 247);
  cursor: pointer;
}

.menu-title {
  background-color: rgb(163, 162, 162);
}

.dropdown-menu {
  list-style: none;
  padding: 0;
  margin: 0;
  background-color: rgb(99, 97, 97);

  display: none;
}

ul.dropdown-menu li:hover {
  background: rgb(47, 46, 46);
}

.visible {
  display: block;
}

.visible { animation: expand 500ms ease-in-out; }

@keyframes expand {
  0% { transform: scaleY(0); }
  70% { transform: scaleY(1.1); }
  100% { transform: scaleY(1); }
}
```
### Animates the height
```css
.dropdown-container {
  max-width: 250px;
  margin: 40px auto;
  text-align: center;
  line-height: 50px;
  font-size: 15px;
  color: rgb(247, 247, 247);
  cursor: pointer;
}

.menu-title {
  background-color: rgb(163, 162, 162);
}

.dropdown-menu {
  list-style: none;
  padding: 0;
  margin: 0;
  background-color: rgb(99, 97, 97);

  display: none;
}

ul.dropdown-menu li:hover {
  background: rgb(47, 46, 46);
}

.visible {
  display: block;
}

.visible { animation: expand 500ms; }
@keyframes expand { 0% { height: 0; } 70% { height: 275px; } 100% { height: 250px; } }
```

## Explanation
A transition only knows a start and an end. For a stop in between, such as 110%, you need `@keyframes`. A `cubic-bezier` that goes above 1 would bounce, too.

An animation also starts when an element gets displayed, so it works together with `display: none`. A transition doesn't, unless you add `@starting-style`.

`transform: scaleY` changes only what is painted: the list has its full place from the start, so nothing below it moves. The price is that the letters are squeezed for a moment. `transform-origin: top` keeps the upper edge where it is. By default, things grow from their middle.

In a real menu, the title would be a `<button>`. "A Menu Behind a Button" has the rest.
