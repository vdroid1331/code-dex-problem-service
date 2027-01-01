# A Switch for the Dark Theme
easy | Frontend, Accessibility, DOM
Someone built a switch from a `<div>`. With a mouse, it works. With a keyboard, nobody gets to it, and a screen reader doesn't say that it is there. Make it a real switch.

- Screen readers find a *switch* with the name "Dark theme", and hear whether it is on or off.
- Tab gets to it. A click, the space bar and Enter switch it, each of them once.
- While it is on, the `<body>` has the class `dark`.

It should still look like a switch. The CSS may change with the HTML.

## Files
```html
<div class="switch"><div class="knob"></div></div> Dark theme
```
```css
body { font-family: sans-serif; padding: 24px; }
.switch { display: inline-block; width: 44px; height: 24px; padding: 2px; border-radius: 99px; background: #999; box-sizing: border-box; cursor: pointer; }
.knob { width: 20px; height: 20px; border-radius: 50%; background: white; }
.switch.on { background: #16a34a; }
.switch.on .knob { margin-left: 20px; }
.dark { background: #222; color: white; }
```
```js
const button = document.querySelector(".switch");
button.addEventListener("click", () => {
  button.classList.toggle("on");
  document.body.classList.toggle("dark");
});
```

## Solution
```html
<button type="button" role="switch" aria-checked="false" class="switch" aria-labelledby="name"><span class="knob"></span></button>
<span id="name">Dark theme</span>
```
```css
body { font-family: sans-serif; padding: 24px; }
.switch { display: inline-flex; width: 44px; height: 24px; padding: 2px; border: 0; border-radius: 99px; background: #999; box-sizing: border-box; cursor: pointer; vertical-align: middle; }
.switch:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }
.knob { width: 20px; height: 20px; border-radius: 50%; background: white; }
.switch[aria-checked="true"] { background: #16a34a; }
.switch[aria-checked="true"] .knob { margin-left: 20px; }
.dark { background: #222; color: white; }
```
```js
const button = document.querySelector(".switch");
button.addEventListener("click", () => {
  const isOn = button.getAttribute("aria-checked") !== "true";
  button.setAttribute("aria-checked", String(isOn));
  document.body.classList.toggle("dark", isOn);
});
```

## Tests
### Is a switch with a name
```js
const control = find("switch", "Dark theme");
equal(stateOf(control), false, "Whether it is on at the start");
```
### A click switches it
```js
const control = find("switch");
await click(control);
equal([stateOf(control), document.body.classList.contains("dark")], [true, true], "On, and dark, after one click");
await click(control);
equal([stateOf(control), document.body.classList.contains("dark")], [false, false], "On, and dark, after two clicks");
```
### Works with the keyboard
```js
await press("Tab");
ok(document.activeElement === find("switch"), "Tab has to get to the switch");
await press(" ");
equal([stateOf(find("switch")), document.body.classList.contains("dark")], [true, true], "On, and dark, after the space bar");
await press("Enter");
equal(document.body.classList.contains("dark"), false, "Dark after Enter");
```
### The name is there once
```js
equal(document.body.innerText.match(/Dark theme/g)?.length, 1, "How often the page says \"Dark theme\"");
```

## Traps
### Only gets a role
```html
<div class="switch" role="switch" aria-checked="false" aria-label="Dark theme" tabindex="0"><div class="knob"></div></div> Dark theme
```
```js
const button = document.querySelector(".switch");
button.addEventListener("click", () => {
  button.setAttribute("aria-checked", String(document.body.classList.toggle("dark")));
});
```
### Screen readers never hear that it is on
```html
<button type="button" role="switch" aria-checked="false" class="switch" aria-label="Dark theme"><span class="knob"></span></button> Dark theme
```

## Explanation
A `<button>` has the focus, the keys and the click already. A `role` only changes what screen readers *say*: a `<div role="switch">` still needs a `tabindex` and code for the space bar and Enter. That is why the first rule of ARIA is to use an element that can do it.

The look follows from `aria-checked`, with no class next to it. So what people see and what they hear can't differ.

A checkbox with `role="switch"` is just as good, and is sent with a form. Only Enter does nothing there, since checkboxes don't react to it.

# Questions That Open and Close
easy | Frontend, Accessibility, DOM
Make the answers of this page open and close.

- At the start, all answers are closed. A question opens or closes only its own answer. Several can be open.
- Each question is a button in its heading, so that screen readers can still jump from heading to heading.
- The button says whether its answer is open.
- What is closed can't be seen, read or reached with Tab.

## Files
```html
<h2>How long does it take?</h2>
<p>Two days. <a href="#express">Or one with express</a></p>

<h2>What does it cost?</h2>
<p>Nothing, if you spend more than 20 €.</p>

<h2>Can I send it back?</h2>
<p>Within 30 days. <a href="#return">Here is how</a></p>
```
```css
body { font-family: sans-serif; padding: 24px; max-width: 500px; }
h2 { font-size: 1.1rem; border-top: 1px solid #ccc; padding-top: 12px; }
```
```js

```

## Solution
```css
body { font-family: sans-serif; padding: 24px; max-width: 500px; }
h2 { font-size: 1.1rem; border-top: 1px solid #ccc; padding-top: 12px; }
h2 button { width: 100%; padding: 0; border: 0; background: none; font: inherit; text-align: left; cursor: pointer; }
h2 button::after { content: "+"; float: right; }
h2 button[aria-expanded="true"]::after { content: "–"; }
```
```js
document.querySelectorAll("h2").forEach((heading, i) => {
  const answer = heading.nextElementSibling;
  answer.id = `answer-${i}`;
  answer.hidden = true;

  const button = document.createElement("button");
  button.type = "button";
  button.textContent = heading.textContent;
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-controls", answer.id);
  button.addEventListener("click", () => {
    answer.hidden = !answer.hidden;
    button.setAttribute("aria-expanded", String(!answer.hidden));
  });
  heading.replaceChildren(button);
});
```

## Tests
### All answers are closed at the start
```js
equal(["Two days", "Nothing, if", "Within 30"].filter((text) => sees(text)), [], "Answers that can be seen");
equal(all("button").map((button) => button.getAttribute("aria-expanded")), ["false", "false", "false"], "aria-expanded of the buttons");
```
### A question opens its own answer, and closes it
```js
const button = find("button", "What does it cost?");
await click(button);
equal(["Two days", "Nothing, if", "Within 30"].filter((text) => sees(text)), ["Nothing, if"], "Answers that can be seen after a click");
equal(all("button").map((button) => button.getAttribute("aria-expanded")), ["false", "true", "false"], "aria-expanded of the buttons");
await click(button);
ok(!sees("Nothing, if"), "The second click has to close it");
equal(button.getAttribute("aria-expanded"), "false", "aria-expanded after the second click");
```
### Several can be open
```js
await click(find("button", "How long does it take?"));
await click(find("button", "Can I send it back?"));
ok(sees("Two days") && sees("Within 30"), "Both answers should be open");
```
### The questions are still headings
```js
equal(all("heading").map(nameOf), ["How long does it take?", "What does it cost?", "Can I send it back?"], "The headings");
ok(all("heading").every((heading) => heading.querySelector("button")), "Each heading needs its button inside");
```
### Tab leaves out what is closed
```js
equal(tabStops().length, 3, "Where Tab stops while all are closed");
await click(find("button", "How long does it take?"));
equal(tabStops().map((stop) => stop.localName), ["button", "a", "button", "button"], "Where Tab stops with one answer open");
```

## Traps
### Closed answers are only made flat
```css
body { font-family: sans-serif; padding: 24px; }
p { height: 0; overflow: hidden; opacity: 0; margin: 0; }
p.open { height: auto; opacity: 1; }
```
```js
document.querySelectorAll("h2").forEach((heading) => {
  const answer = heading.nextElementSibling;
  heading.innerHTML = `<button aria-expanded="false">${heading.textContent}</button>`;
  heading.firstChild.onclick = () => heading.firstChild.setAttribute("aria-expanded", String(answer.classList.toggle("open")));
});
```
### The button takes the place of the heading
```js
document.querySelectorAll("h2").forEach((heading) => {
  const answer = heading.nextElementSibling;
  answer.hidden = true;
  const button = Object.assign(document.createElement("button"), { textContent: heading.textContent });
  button.setAttribute("aria-expanded", "false");
  button.onclick = () => { answer.hidden = !answer.hidden; button.setAttribute("aria-expanded", String(!answer.hidden)); };
  heading.replaceWith(button);
});
```

## Explanation
The heading stays and gets a button inside. `aria-expanded` belongs to the *button*, because that is what people are on when they want to know.

`hidden` takes the answer away for everybody: eyes, screen readers and the Tab key. With only `height: 0` or `opacity: 0`, people with a keyboard land on a link that they can't see.

`<details>` and `<summary>` do nearly all of this without JavaScript. Look at them first when you can choose. Here, the headings decided it: some screen readers don't find a heading inside of a `<summary>`.

# Errors That Can Be Heard
medium | Frontend, Accessibility, Forms
This form turns fields red if something is wrong. Somebody who can't see red doesn't learn what to do. Check the form when it is sent:

- "Email" needs an `@`, otherwise it says "Enter an email address, such as ann@example.com". "Age" has to be a whole number from 18 to 120, otherwise it says "Enter your age, from 18 to 120".
- A field with an error is marked as invalid for screen readers, and the message belongs to it, so that it is read together with the field. A field without an error has neither.
- If something is wrong, the focus goes to the first wrong field and the form isn't sent.
- Once all is right, call `save({ email, age })` with the age as a number, and the page doesn't load again.

Your messages have to appear, and not those of the browser.

## Files
```html
<form>
  <label for="email">Email</label>
  <input id="email" name="email" autocomplete="email">

  <label for="age">Age</label>
  <input id="age" name="age" inputmode="numeric">

  <button>Sign up</button>
</form>
```
```css
body { font-family: sans-serif; padding: 24px; }
label { display: block; margin-top: 12px; }
button { display: block; margin-top: 16px; }
.wrong { border: 2px solid crimson; }
```
```js
const form = document.querySelector("form");

form.addEventListener("submit", (event) => {
  event.preventDefault();
  for (const input of form.querySelectorAll("input")) input.classList.toggle("wrong", input.value === "");
});
```

## Setup
```js
window.saved = [];
window.save = (person) => void saved.push(person);
```

## Solution
```html
<form novalidate>
  <label for="email">Email</label>
  <input id="email" name="email" autocomplete="email">
  <p id="email-error" class="error" hidden></p>

  <label for="age">Age</label>
  <input id="age" name="age" inputmode="numeric">
  <p id="age-error" class="error" hidden></p>

  <button>Sign up</button>
</form>
```
```css
body { font-family: sans-serif; padding: 24px; }
label { display: block; margin-top: 12px; }
button { display: block; margin-top: 16px; }
.error { margin: 4px 0; color: #b00020; }
[aria-invalid="true"] { border: 2px solid #b00020; }
```
```js
const form = document.querySelector("form");

const CHECKS = {
  email: (text) => (text.includes("@") ? "" : "Enter an email address, such as ann@example.com"),
  age: (text) => (/^\d+$/.test(text) && text >= 18 && text <= 120 ? "" : "Enter your age, from 18 to 120"),
};

function showError(input, message) {
  const error = document.querySelector(`#${input.id}-error`);
  error.textContent = message;
  error.hidden = !message;
  if (message) {
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", error.id);
  } else {
    input.removeAttribute("aria-invalid");
    input.removeAttribute("aria-describedby");
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const { email, age } = form.elements;
  const wrong = [email, age].filter((input) => {
    const message = CHECKS[input.id](input.value.trim());
    showError(input, message);
    return message;
  });
  if (wrong.length > 0) wrong[0].focus();
  else save({ email: email.value.trim(), age: Number(age.value) });
});
```

## Tests
### Says what is wrong with each field
```js
await click(find("button", "Sign up"));
for (const [label, message] of [["Email", "Enter an email address, such as ann@example.com"], ["Age", "Enter your age, from 18 to 120"]]) {
  ok(sees(message), `The page should say "${message}"`);
  equal(field(label).getAttribute("aria-invalid"), "true", `aria-invalid of "${label}"`);
  equal(descriptionOf(field(label)), message, `What is read together with "${label}"`);
}
equal(saved, [], "What was saved");
```
### The focus goes to the first wrong field
```js
await click(find("button", "Sign up"));
ok(document.activeElement === field("Email"), "The focus should be on Email");
await type(field("Email"), "ann@example.com");
await press("Enter");
ok(document.activeElement === field("Age"), "With a good email, the focus should be on Age");
```
### An error goes away once the field is right
```js
await click(find("button", "Sign up"));
await type(field("Email"), "ann@example.com");
await click(find("button", "Sign up"));
ok(!sees("Enter an email address"), "The message of Email should be gone");
ok(field("Email").getAttribute("aria-invalid") !== "true", "Email should no longer be marked as invalid");
equal(descriptionOf(field("Email")), "", "What is read together with Email");
```
### Saves once all is right
```js
await type(field("Email"), "ann@example.com");
await type(field("Age"), "42");
await press("Enter");
equal(saved, [{ email: "ann@example.com", age: 42 }], "What was saved");
equal(timesSent(), 0, "How often the page would have loaded again");
```
### Only takes an age that is one
```js
await type(field("Email"), "ann@example.com");
for (const age of ["17", "121", "abc", "30.5", "-20", ""]) {
  await fill(field("Age"), age);
  await click(find("button", "Sign up"));
  ok(sees("Enter your age, from 18 to 120"), `"${age}" isn't an age that fits`);
}
for (const age of ["18", "120"]) {
  await fill(field("Age"), age);
  await click(find("button", "Sign up"));
}
equal(saved.map(({ age }) => age), [18, 120], "The ages that were saved");
```

## Traps
### The messages don't belong to the fields
```html
<form novalidate>
  <label for="email">Email</label>
  <input id="email"><p class="error"></p>
  <label for="age">Age</label>
  <input id="age"><p class="error"></p>
  <button>Sign up</button>
</form>
```
```js
const form = document.querySelector("form");
const [email, age] = form.querySelectorAll("input");
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const mark = (input, isRight, message) => {
    input.setAttribute("aria-invalid", String(!isRight));
    input.nextElementSibling.textContent = isRight ? "" : message;
    return isRight;
  };
  const a = mark(email, email.value.includes("@"), "Enter an email address, such as ann@example.com");
  const b = mark(age, /^\d+$/.test(age.value) && age.value >= 18 && age.value <= 120, "Enter your age, from 18 to 120");
  if (a && b) save({ email: email.value, age: Number(age.value) });
  else (a ? age : email).focus();
});
```
### Number() takes more than whole numbers
```html
<form novalidate>
  <label for="email">Email</label>
  <input id="email" aria-describedby="email-error"><p id="email-error"></p>
  <label for="age">Age</label>
  <input id="age" aria-describedby="age-error"><p id="age-error"></p>
  <button>Sign up</button>
</form>
```
```js
const form = document.querySelector("form");
const [email, age] = form.querySelectorAll("input");
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const mark = (input, isRight, message) => {
    input.setAttribute("aria-invalid", String(!isRight));
    input.nextElementSibling.textContent = isRight ? "" : message;
    return isRight;
  };
  const a = mark(email, email.value.includes("@"), "Enter an email address, such as ann@example.com");
  const b = mark(age, Number(age.value) >= 18 && Number(age.value) <= 120, "Enter your age, from 18 to 120");
  if (a && b) save({ email: email.value, age: Number(age.value) });
  else (a ? age : email).focus();
});
```

## Explanation
Three things work together. `aria-invalid="true"` says *that* something is wrong, and `aria-describedby` connects the field with the text that says *what*. Moving the focus to the first wrong field makes a screen reader read both, and it saves everybody else from looking for it.

`novalidate` turns off the bubbles of the browser, which would otherwise stop the form before your `submit` listener hears of it. Use types like `email` all the same: phones then show the right keyboard.

And the server checks everything again. What runs in a browser helps people who make mistakes. It doesn't stop anybody who wants to send something else.

# Say That It Was Saved
easy | Frontend, Accessibility, DOM
After a click on "Save", a small green message appears at the bottom and goes away by itself. People with a screen reader never learn that it worked. Change that.

- The message "Saved" is announced, without moving the focus away from the button.
- It disappears 4 seconds after the last click.
- If "Save" is clicked twice, the message is there once. Both times, it is announced again.

Screen readers announce changes *inside* of a live region that was on the page before.

## Files
```html
<button id="save">Save</button>
```
```css
body { font-family: sans-serif; padding: 24px; }
.message { position: fixed; bottom: 16px; left: 16px; padding: 8px 16px; border-radius: 6px; background: #15803d; color: white; }
```
```js
document.querySelector("#save").addEventListener("click", () => {
  const message = document.createElement("div");
  message.className = "message";
  message.textContent = "Saved";
  document.body.append(message);
  setTimeout(() => message.remove(), 4000);
});
```

## Setup
```js
stopClock();
```

## Solution
```html
<button id="save">Save</button>
<div id="messages" role="status"></div>
```
```js
const messages = document.querySelector("#messages");
let timer;

document.querySelector("#save").addEventListener("click", () => {
  const message = document.createElement("div");
  message.className = "message";
  message.textContent = "Saved";
  messages.replaceChildren(message);
  clearTimeout(timer);
  timer = setTimeout(() => message.remove(), 4000);
});
```

## Tests
### A live region is there before the message
```js
const region = $("[role=status], [role=log], output, [aria-live=polite], [aria-live=assertive], [role=alert]");
ok(region, "There is no live region when the page opens");
ok(region.getAttribute("aria-live") !== "off" && getComputedStyle(region).display !== "none", "The live region is off");
await click(find("button", "Save"));
ok(region.isConnected && region.textContent.includes("Saved"), "The message isn't in the live region that was there before");
ok(sees("Saved"), "The message can't be seen");
```
### The focus stays on the button
```js
await click(find("button", "Save"));
ok(document.activeElement === find("button", "Save"), "The focus has moved");
```
### Goes away after 4 seconds
```js
await click(find("button", "Save"));
await wait(3900);
ok(sees("Saved"), "After 3.9 seconds, it should still be there");
await wait(200);
ok(!sees("Saved"), "After 4.1 seconds, it should be gone");
```
### A second click starts the time again
```js
await click(find("button", "Save"));
await wait(3000);
await click(find("button", "Save"));
equal(document.body.innerText.match(/Saved/g)?.length, 1, "How often the page says \"Saved\"");
await wait(3000);
ok(sees("Saved"), "3 seconds after the second click, it should still be there");
await wait(1100);
ok(!sees("Saved"), "It should be gone 4 seconds after the second click");
```
### Is announced again
```js
await click(find("button", "Save"));
let changes = 0;
const observer = new MutationObserver((records) => (changes += records.length));
observer.observe(document.body, { childList: true, characterData: true, subtree: true });
await click(find("button", "Save"));
observer.disconnect();
ok(changes > 0, "The second click changed nothing in the page, so nothing is announced");
```

## Traps
### The region comes together with its message
```js
let timer;
document.querySelector("#save").addEventListener("click", () => {
  document.querySelector(".message")?.remove();
  const message = Object.assign(document.createElement("div"), { className: "message", textContent: "Saved" });
  message.setAttribute("role", "status");
  document.body.append(message);
  clearTimeout(timer);
  timer = setTimeout(() => message.remove(), 4000);
});
```
### The first timer takes the second message away
```html
<button id="save">Save</button>
<div id="messages" role="status"></div>
```
```js
document.querySelector("#save").addEventListener("click", () => {
  const messages = document.querySelector("#messages");
  messages.innerHTML = `<div class="message">Saved</div>`;
  setTimeout(() => messages.replaceChildren(), 4000);
});
```

## Explanation
A *live region* is an element whose changes are read out, wherever the focus is. Screen readers watch those that they know. A region that appears with its text already inside is often missed, so the empty one belongs into the page from the start.

`role="status"` waits until the person has finished what they are doing. `role="alert"` interrupts, and is for what can't wait.

Four seconds are short for somebody who reads slowly. For anything more important than "Saved", let people close the message themselves.

# Tabs With a Keyboard
medium | Frontend, Accessibility, DOM
Make tabs out of these links and sections. People with a keyboard shouldn't have to go through all tabs to get to the text.

- There is a list of tabs with the name "Account", with one tab for each section. Each section is a panel that has the name of its tab.
- One tab is chosen, and only its panel can be seen. At the start, it is the first.
- Tab gets to the chosen tab only, and from there into the panel.
- The left and right arrow choose the tab next to it, and go around at the ends. Home and End choose the first and the last.

## Files
```html
<div id="tabs">
  <button>Profile</button>
  <button>Security</button>
  <button>Billing</button>
</div>
<section><label>Name <input></label></section>
<section><label>New password <input type="password"></label></section>
<section><a href="#invoices">Your invoices</a></section>
```
```css
body { font-family: sans-serif; padding: 24px; }
#tabs { display: flex; gap: 4px; border-bottom: 1px solid #ccc; }
#tabs button { padding: 8px 16px; border: 0; background: none; font: inherit; }
#tabs [aria-selected="true"] { box-shadow: inset 0 -3px #2563eb; }
section { padding: 16px 0; }
```
```js
const tabs = [...document.querySelectorAll("#tabs button")];
const panels = [...document.querySelectorAll("section")];

```

## Solution
```js
const tabs = [...document.querySelectorAll("#tabs button")];
const panels = [...document.querySelectorAll("section")];
const list = document.querySelector("#tabs");

list.setAttribute("role", "tablist");
list.setAttribute("aria-label", "Account");
tabs.forEach((tab, i) => {
  tab.id = `tab-${i}`;
  tab.setAttribute("role", "tab");
  tab.setAttribute("aria-controls", `panel-${i}`);
  panels[i].id = `panel-${i}`;
  panels[i].setAttribute("role", "tabpanel");
  panels[i].setAttribute("aria-labelledby", tab.id);
  tab.addEventListener("click", () => choose(i));
});

function choose(chosen) {
  tabs.forEach((tab, i) => {
    tab.setAttribute("aria-selected", String(i === chosen));
    tab.tabIndex = i === chosen ? 0 : -1;
    panels[i].hidden = i !== chosen;
  });
}

list.addEventListener("keydown", (event) => {
  const at = tabs.indexOf(document.activeElement);
  const next = {
    ArrowRight: (at + 1) % tabs.length,
    ArrowLeft: (at - 1 + tabs.length) % tabs.length,
    Home: 0,
    End: tabs.length - 1,
  }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  choose(next);
  tabs[next].focus();
});
choose(0);
```

## Tests
### Has a list of tabs, and a panel
```js
find("tablist", "Account");
equal(all("tab").map(nameOf), ["Profile", "Security", "Billing"], "The tabs");
equal(all("tab").map((tab) => tab.getAttribute("aria-selected")), ["true", "false", "false"], "aria-selected at the start");
equal(all("tabpanel").map(nameOf), ["Profile"], "The panels that can be seen");
```
### A click chooses a tab
```js
await click(find("tab", "Billing"));
equal(all("tab").map((tab) => tab.getAttribute("aria-selected")), ["false", "false", "true"], "aria-selected after a click on Billing");
equal(all("tabpanel").map(nameOf), ["Billing"], "The panels that can be seen");
ok(isShown(find("link", "Your invoices")), "What is in the panel should be seen");
```
### Tab goes to the chosen tab, and then into its panel
```js
await click(find("tab", "Security"));
document.activeElement.blur();
await press("Tab");
equal(nameOf(document.activeElement), "Security", "The first stop");
await press("Tab");
equal(nameOf(document.activeElement), "New password", "The second stop");
await press("Tab", { shiftKey: true });
equal(nameOf(document.activeElement), "Security", "And back");
```
### The arrows choose the next one, and go around
```js
await press("Tab");
const keys = [["ArrowRight", "Security"], ["ArrowRight", "Billing"], ["ArrowRight", "Profile"], ["ArrowLeft", "Billing"], ["Home", "Profile"], ["End", "Billing"]];
for (const [key, name] of keys) {
  await press(key);
  equal(nameOf(document.activeElement), name, `The focus after ${key}`);
  equal(all("tabpanel").map(nameOf), [name], `The panel after ${key}`);
}
```
### Arrows in a field of a panel don't change the tab
```js
await click(field("Name"));
await press("ArrowRight");
equal(all("tabpanel").map(nameOf), ["Profile"], "The panel");
```

## Traps
### All tabs are stops for the Tab key
```js
const tabs = [...document.querySelectorAll("#tabs button")];
const panels = [...document.querySelectorAll("section")];
document.querySelector("#tabs").role = "tablist";
document.querySelector("#tabs").ariaLabel = "Account";
const choose = (chosen) => tabs.forEach((tab, i) => { tab.ariaSelected = String(i === chosen); panels[i].hidden = i !== chosen; });
tabs.forEach((tab, i) => {
  tab.role = "tab";
  panels[i].role = "tabpanel";
  panels[i].ariaLabel = tab.textContent;
  tab.onclick = () => choose(i);
  tab.onkeydown = ({ key }) => {
    const next = { ArrowRight: (i + 1) % 3, ArrowLeft: (i + 2) % 3, Home: 0, End: 2 }[key];
    if (next === undefined) return;
    choose(next);
    tabs[next].focus();
  };
});
choose(0);
```
### The whole page listens to the arrows
```js
const tabs = [...document.querySelectorAll("#tabs button")];
const panels = [...document.querySelectorAll("section")];
document.querySelector("#tabs").role = "tablist";
document.querySelector("#tabs").ariaLabel = "Account";
let at = 0;
const choose = (chosen) => { at = chosen; tabs.forEach((tab, i) => { tab.ariaSelected = String(i === chosen); tab.tabIndex = i === chosen ? 0 : -1; panels[i].hidden = i !== chosen; }); };
tabs.forEach((tab, i) => { tab.role = "tab"; panels[i].role = "tabpanel"; panels[i].ariaLabel = tab.textContent; tab.onclick = () => choose(i); });
document.onkeydown = ({ key }) => {
  const next = { ArrowRight: (at + 1) % 3, ArrowLeft: (at + 2) % 3, Home: 0, End: 2 }[key];
  if (next === undefined) return;
  choose(next);
  tabs[next].focus();
};
choose(0);
```

## Explanation
Tabs, menus, grids and trees are *one* stop for the Tab key. Inside, the arrows move. The usual way is a *roving tabindex*: the chosen element has `tabindex="0"`, all others `-1`, which means that only code can focus them.

`role="tablist"`, `tab` and `tabpanel` promise these keys: a screen reader tells people to use the arrows. Whoever sets the roles and leaves out the keys makes it worse than plain buttons.

Here, an arrow chooses at once. If a panel has to be loaded first, let the arrows only move the focus, and choose with Enter.

# A Dialog That Keeps the Focus
medium | Frontend, Accessibility, DOM
"Delete account" should ask first. Build the dialog.

- The button opens a dialog with the name "Delete your account?" and the buttons "Cancel" and "Delete".
- When it opens, the focus is in the dialog, on "Cancel": whoever presses Enter by accident shouldn't lose everything.
- As long as it is open, Tab stays in it, and nothing behind it can be used.
- "Cancel" and Escape close it. "Delete" closes it, too, and calls `deleteAccount()`.
- After that, the focus is back on the button that opened it.

## Files
```html
<h1>Settings</h1>
<button id="open">Delete account</button>
<a href="#help">Help</a>
```
```css
body { font-family: sans-serif; padding: 24px; }
```
```js

```

## Setup
```js
window.deleted = 0;
window.deleteAccount = () => void window.deleted++;
```

## Solution
```html
<h1>Settings</h1>
<button id="open">Delete account</button>
<a href="#help">Help</a>

<dialog aria-labelledby="title">
  <h2 id="title">Delete your account?</h2>
  <p>This can't be undone.</p>
  <button id="cancel" autofocus>Cancel</button>
  <button id="delete">Delete</button>
</dialog>
```
```css
body { font-family: sans-serif; padding: 24px; }
dialog { border: 0; border-radius: 8px; padding: 24px; }
dialog::backdrop { background: rgb(0 0 0 / 50%); }
```
```js
const dialog = document.querySelector("dialog");

document.querySelector("#open").addEventListener("click", () => dialog.showModal());
document.querySelector("#cancel").addEventListener("click", () => dialog.close());
document.querySelector("#delete").addEventListener("click", () => {
  dialog.close();
  deleteAccount();
});
```

## Tests
### Opens a dialog with a name, and the focus on "Cancel"
```js
equal(all("dialog").length, 0, "How many dialogs there are at the start");
await click(find("button", "Delete account"));
find("dialog", "Delete your account?");
equal(nameOf(document.activeElement), "Cancel", "What has the focus");
```
### Tab stays in the dialog
```js
await click(find("button", "Delete account"));
const dialog = find("dialog");
const seen = [];
for (let i = 0; i < 4; i++) {
  await press("Tab");
  ok(dialog.contains(document.activeElement), "Tab has left the dialog");
  seen.push(nameOf(document.activeElement));
}
ok(seen.includes("Cancel") && seen.includes("Delete"), "Tab has to get to both buttons");
await press("Tab", { shiftKey: true });
ok(dialog.contains(document.activeElement), "Shift+Tab has left the dialog");
```
### Nothing behind it can be used
```js
await click(find("button", "Delete account"));
const dialog = find("dialog");
ok(dialog.matches(":modal") || $("#open").closest("[inert]") || dialog.getAttribute("aria-modal") === "true", "Screen readers can still read what is behind the dialog");
const { left, top, width, height } = box($("#open"));
const hit = document.elementFromPoint(left + width / 2, top + height / 2);
ok(hit !== $("#open") || $("#open").closest("[inert]"), "A mouse can still click on what is behind the dialog");
```
### "Cancel" and Escape close it, and the focus goes back
```js
for (const close of [() => click(find("button", "Cancel")), () => press("Escape")]) {
  await click(find("button", "Delete account"));
  await close();
  equal(all("dialog").length, 0, "How many dialogs are open after closing");
  equal(nameOf(document.activeElement), "Delete account", "What has the focus after closing");
}
equal(window.deleted, 0, "How often the account was deleted");
```
### "Delete" deletes once
```js
await click(find("button", "Delete account"));
await click(find("button", "Delete"));
equal(window.deleted, 1, "How often the account was deleted");
equal(all("dialog").length, 0, "How many dialogs are open");
```

## Traps
### A box that only looks like a dialog
```html
<h1>Settings</h1>
<button id="open">Delete account</button>
<a href="#help">Help</a>
<div id="box" role="dialog" aria-modal="true" aria-label="Delete your account?" hidden>
  <p>This can't be undone.</p>
  <button id="cancel">Cancel</button>
  <button id="delete">Delete</button>
</div>
```
```css
#box { position: fixed; inset: 0; background: white; padding: 24px; }
#box[hidden] { display: none; }
```
```js
const [open, box, cancel, remove] = ["#open", "#box", "#cancel", "#delete"].map((id) => document.querySelector(id));
const close = () => { box.hidden = true; open.focus(); };
open.onclick = () => { box.hidden = false; cancel.focus(); };
cancel.onclick = close;
remove.onclick = () => { close(); deleteAccount(); };
onkeydown = ({ key }) => { if (key === "Escape") close(); };
```
### A dialog that isn't modal
```html
<h1>Settings</h1>
<button id="open">Delete account</button>
<a href="#help">Help</a>
<dialog aria-label="Delete your account?">
  <button id="cancel" autofocus>Cancel</button>
  <button id="delete">Delete</button>
</dialog>
```
```js
const dialog = document.querySelector("dialog");
document.querySelector("#open").onclick = () => dialog.show();
document.querySelector("#cancel").onclick = () => dialog.close();
document.querySelector("#delete").onclick = () => { dialog.close(); deleteAccount(); };
```

## Explanation
`<dialog>` with `showModal()` does most of it: it lies above everything, makes the rest of the page *inert*, closes with Escape, and gives the focus back to what had it before. `show()` does none of that.

What is left to you is the name, and where the focus starts. Without `autofocus`, it would be the first button. For something that can't be undone, that should be the harmless one.

If you ever build it by hand, you need all of this: `role="dialog"`, `aria-modal`, a name, a focus that is kept and given back, Escape, and `inert` for the rest. That is a long list, and each item is easy to forget.

# A Menu Behind a Button
hard | Frontend, Accessibility, DOM
Build the menu of a document. The button "More" opens it, with "Rename", "Duplicate" and "Delete".

- The button says that it has a menu, and whether it is open.
- A click, Enter, the space bar or the down arrow on the button open the menu and focus the first item. The up arrow opens it on the last.
- In the menu, the up and down arrow move and go around, Home and End go to the first and last. A letter goes to the next item that starts with it.
- Enter, the space bar or a click on an item call `choose(name)` once, close the menu, and give the focus back to the button. Escape closes it and gives the focus back, too.
- Tab and a click somewhere else close it. They don't pull the focus back to the button.

## Files
```html
<button id="more">More</button>
<div id="menu" hidden>
  <div>Rename</div>
  <div>Duplicate</div>
  <div>Delete</div>
</div>
<p><button id="after">Share</button></p>
```
```css
body { font-family: sans-serif; padding: 24px; }
#menu { position: absolute; width: 160px; padding: 4px; border: 1px solid #ccc; border-radius: 6px; background: white; }
#menu > * { padding: 8px; border-radius: 4px; }
#menu > :focus { background: #dbeafe; outline: none; }
```
```js
const button = document.querySelector("#more");
const menu = document.querySelector("#menu");
const items = [...menu.children];

```

## Setup
```js
window.chosen = [];
window.choose = (name) => void chosen.push(name);
```

## Solution
```html
<button id="more" aria-haspopup="menu" aria-expanded="false" aria-controls="menu">More</button>
<div id="menu" role="menu" aria-labelledby="more" hidden>
  <div role="menuitem" tabindex="-1">Rename</div>
  <div role="menuitem" tabindex="-1">Duplicate</div>
  <div role="menuitem" tabindex="-1">Delete</div>
</div>
<p><button id="after">Share</button></p>
```
```js
const button = document.querySelector("#more");
const menu = document.querySelector("#menu");
const items = [...menu.children];

function open(item) {
  menu.hidden = false;
  button.setAttribute("aria-expanded", "true");
  item.focus();
}

function close({ givesFocusBack }) {
  menu.hidden = true;
  button.setAttribute("aria-expanded", "false");
  if (givesFocusBack) button.focus();
}

function pick(item) {
  close({ givesFocusBack: true });
  choose(item.textContent);
}

// Enter and the space bar click on a button by themselves
button.addEventListener("click", () => (menu.hidden ? open(items[0]) : close({ givesFocusBack: true })));
button.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  event.preventDefault();
  open(event.key === "ArrowDown" ? items[0] : items.at(-1));
});

menu.addEventListener("click", (event) => {
  const item = event.target.closest("[role=menuitem]");
  if (item) pick(item);
});

menu.addEventListener("keydown", (event) => {
  const at = items.indexOf(document.activeElement);
  if (event.key === "Tab") return close({ givesFocusBack: false });
  if (event.key === "Escape") return close({ givesFocusBack: true });
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    return pick(items[at]);
  }
  let next = { ArrowDown: items[(at + 1) % items.length], ArrowUp: items.at(at - 1), Home: items[0], End: items.at(-1) }[event.key];
  if (!next && event.key.length === 1) {
    const letter = event.key.toLowerCase();
    next = [...items.slice(at + 1), ...items.slice(0, at + 1)].find((item) => item.textContent.toLowerCase().startsWith(letter));
  }
  if (!next) return;
  event.preventDefault();
  next.focus();
});

document.addEventListener("pointerdown", (event) => {
  if (!menu.hidden && !menu.contains(event.target) && !button.contains(event.target)) close({ givesFocusBack: false });
});
```

## Tests
### The button says that it has a menu
```js
const button = find("button", "More");
ok(["menu", "true"].includes(button.getAttribute("aria-haspopup")), "aria-haspopup is missing");
ok(button.getAttribute("aria-expanded") !== "true", "At the start, it isn't open");
equal(all("menu").length, 0, "How many menus can be seen at the start");
await click(button);
equal(button.getAttribute("aria-expanded"), "true", "aria-expanded while it is open");
find("menu");
equal(all("menuitem").map(nameOf), ["Rename", "Duplicate", "Delete"], "The items");
```
### Opens with a click and with keys
```js
const button = find("button", "More");
await click(button);
equal(nameOf(document.activeElement), "Rename", "The focus after a click");
await press("Escape");
for (const [key, name] of [["Enter", "Rename"], [" ", "Rename"], ["ArrowDown", "Rename"], ["ArrowUp", "Delete"]]) {
  await press(key);
  equal(nameOf(document.activeElement), name, `The focus after "${key}" on the button`);
  await press("Escape");
  ok(all("menu").length === 0, "Escape has to close the menu");
  ok(document.activeElement === button, "After Escape, the focus has to be on the button");
}
```
### The arrows, Home and End move
```js
await click(find("button", "More"));
for (const [key, name] of [["ArrowDown", "Duplicate"], ["ArrowDown", "Delete"], ["ArrowDown", "Rename"], ["ArrowUp", "Delete"], ["Home", "Rename"], ["End", "Delete"]]) {
  await press(key);
  equal(nameOf(document.activeElement), name, `The focus after ${key}`);
}
```
### A letter goes to the next item with it
```js
await click(find("button", "More"));
for (const [key, name] of [["d", "Duplicate"], ["d", "Delete"], ["d", "Duplicate"], ["r", "Rename"], ["x", "Rename"]]) {
  await press(key);
  equal(nameOf(document.activeElement), name, `The focus after "${key}"`);
}
```
### Choosing closes it and gives the focus back
```js
const button = find("button", "More");
await click(button);
await press("Enter");
await click(button);
await press("End");
await press(" ");
await click(button);
await click(find("menuitem", "Duplicate"));
equal(chosen, ["Rename", "Delete", "Duplicate"], "What was chosen");
equal(all("menu").length, 0, "How many menus are open");
ok(document.activeElement === button, "The focus should be on the button");
equal(button.getAttribute("aria-expanded"), "false", "aria-expanded");
```
### Tab and a click somewhere else close it
```js
await click(find("button", "More"));
await press("Tab");
equal(all("menu").length, 0, "How many menus are open after Tab");
await click(find("button", "More"));
await click(find("button", "Share"));
equal(all("menu").length, 0, "How many menus are open after a click somewhere else");
equal(nameOf(document.activeElement), "Share", "What has the focus after that click");
equal(chosen, [], "What was chosen");
```

## Traps
### Enter opens it and chooses at once
```html
<button id="more" aria-haspopup="menu" aria-expanded="false">More</button>
<div id="menu" role="menu" aria-label="More" hidden>
  <button role="menuitem" tabindex="-1">Rename</button>
  <button role="menuitem" tabindex="-1">Duplicate</button>
  <button role="menuitem" tabindex="-1">Delete</button>
</div>
<p><button id="after">Share</button></p>
```
```js
const button = document.querySelector("#more");
const menu = document.querySelector("#menu");
const items = [...menu.children];
const open = (i) => { menu.hidden = false; button.ariaExpanded = "true"; items[i].focus(); };
const close = (back) => { menu.hidden = true; button.ariaExpanded = "false"; if (back) button.focus(); };
button.onkeydown = ({ key }) => { const i = { Enter: 0, " ": 0, ArrowDown: 0, ArrowUp: 2 }[key]; if (i !== undefined) open(i); };
button.onclick = () => (menu.hidden ? open(0) : close(true));
items.forEach((item, i) => {
  item.onclick = () => { close(true); choose(item.textContent); };
  item.onkeydown = ({ key }) => {
    if (key === "Escape") return close(true);
    if (key === "Tab") return close(false);
    const next = { ArrowDown: (i + 1) % 3, ArrowUp: (i + 2) % 3, Home: 0, End: 2 }[key] ?? [1, 2, 3].map((step) => (i + step) % 3).find((n) => items[n].textContent.toLowerCase().startsWith(key));
    if (next !== undefined) items[next].focus();
  };
});
document.addEventListener("pointerdown", ({ target }) => { if (!menu.contains(target) && target !== button && !menu.hidden) close(false); });
```
### Takes the focus back from where somebody clicked
```html
<button id="more" aria-haspopup="menu" aria-expanded="false">More</button>
<div id="menu" role="menu" aria-label="More" hidden>
  <button role="menuitem" tabindex="-1">Rename</button>
  <button role="menuitem" tabindex="-1">Duplicate</button>
  <button role="menuitem" tabindex="-1">Delete</button>
</div>
<p><button id="after">Share</button></p>
```
```js
const button = document.querySelector("#more");
const menu = document.querySelector("#menu");
const items = [...menu.children];
const open = (i) => { menu.hidden = false; button.ariaExpanded = "true"; items[i].focus(); };
const close = () => { menu.hidden = true; button.ariaExpanded = "false"; button.focus(); };
button.onkeydown = (event) => { const i = { ArrowDown: 0, ArrowUp: 2 }[event.key]; if (i !== undefined) open(i); };
button.onclick = () => (menu.hidden ? open(0) : close());
items.forEach((item, i) => {
  item.onclick = () => { close(); choose(item.textContent); };
  item.onkeydown = ({ key }) => {
    if (key === "Escape" || key === "Tab") return close();
    const next = { ArrowDown: (i + 1) % 3, ArrowUp: (i + 2) % 3, Home: 0, End: 2 }[key] ?? [1, 2, 3].map((step) => (i + step) % 3).find((n) => items[n].textContent.toLowerCase().startsWith(key));
    if (next !== undefined) items[next].focus();
  };
});
document.addEventListener("click", ({ target }) => { if (!menu.contains(target) && target !== button && !menu.hidden) close(); });
```

## Explanation
Much of the work is keeping three things together: whether the menu can be seen, `aria-expanded`, and where the focus is. So only `open` and `close` change them, and `close` has to know why it was called. After Escape, people want to go on where they were. After a click somewhere else, they *are* somewhere else.

The button opens with Enter and the space bar through its normal click. A `keydown` listener for them as well would open the menu while the key is still down, and the rest of the same key press then hits the first item.

Use `role="menu"` only for commands, as in a program. The navigation of a site is a list of links: there, people expect Tab to work.

# Suggestions While You Type
hard | Frontend, Accessibility, DOM
Build a field that suggests countries. The focus stays in the field all the time, so that people can go on typing while they look through the suggestions.

- The field is a *combobox* with the name "Country". It says whether its list is open.
- While somebody types, a list opens below with the countries from `COUNTRIES` that *start* with the text. Capital letters don't matter. With nothing in the field, or nothing that fits, the list is closed.
- The down and up arrow choose an option, and go around. Screen readers hear which one it is, through `aria-activedescendant` and `aria-selected`.
- Enter or a click puts the chosen option into the field and closes the list. Escape closes it and leaves the text as it is.
- Enter without a chosen option changes nothing.

## Files
```html
<label for="country">Country</label>
<input id="country" autocomplete="off">
<ul id="list" hidden></ul>
```
```css
body { font-family: sans-serif; padding: 24px; }
#list { width: 200px; margin: 4px 0; padding: 4px; border: 1px solid #ccc; list-style: none; }
#list li { padding: 6px; cursor: pointer; }
#list [aria-selected="true"] { background: #dbeafe; }
```
```js
const input = document.querySelector("#country");
const list = document.querySelector("#list");

```

## Setup
```js
window.COUNTRIES = ["Iceland", "India", "Indonesia", "Iran", "Ireland", "Israel", "Italy", "Japan", "Jordan", "Kenya"];
```

## Solution
```html
<label for="country">Country</label>
<input id="country" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="list" aria-autocomplete="list">
<ul id="list" role="listbox" aria-label="Countries" hidden></ul>
```
```js
const input = document.querySelector("#country");
const list = document.querySelector("#list");
let chosen = -1;

function show(names) {
  list.replaceChildren(
    ...names.map((name, i) => {
      const option = document.createElement("li");
      option.id = `option-${i}`;
      option.setAttribute("role", "option");
      option.textContent = name;
      return option;
    }),
  );
  list.hidden = names.length === 0;
  input.setAttribute("aria-expanded", String(!list.hidden));
  choose(-1);
}

function choose(index) {
  chosen = index;
  [...list.children].forEach((option, i) => option.setAttribute("aria-selected", String(i === index)));
  if (index >= 0) {
    input.setAttribute("aria-activedescendant", list.children[index].id);
    list.children[index].scrollIntoView({ block: "nearest" });
  } else input.removeAttribute("aria-activedescendant");
}

function take(option) {
  input.value = option.textContent;
  show([]);
}

input.addEventListener("input", () => {
  const text = input.value.trim().toLowerCase();
  show(text ? COUNTRIES.filter((name) => name.toLowerCase().startsWith(text)) : []);
});

input.addEventListener("keydown", (event) => {
  const { length } = list.children;
  if (length === 0) return;
  if (event.key === "ArrowDown") choose((chosen + 1) % length);
  else if (event.key === "ArrowUp") choose(chosen <= 0 ? length - 1 : chosen - 1);
  else if (event.key === "Enter" && chosen >= 0) take(list.children[chosen]);
  else if (event.key === "Escape") show([]);
  else return;
  event.preventDefault();
});

// The field would lose the focus to a click, before the click is there
list.addEventListener("mousedown", (event) => event.preventDefault());
list.addEventListener("click", (event) => {
  const option = event.target.closest("[role=option]");
  if (option) take(option);
});
input.addEventListener("blur", () => show([]));
```

## Tests
### Is a combobox that opens while somebody types
```js
const input = find("combobox", "Country");
equal(input.getAttribute("aria-expanded"), "false", "aria-expanded at the start");
await type(input, "i");
equal(all("option").map(nameOf), ["Iceland", "India", "Indonesia", "Iran", "Ireland", "Israel", "Italy"], "The options for \"i\"");
equal(input.getAttribute("aria-expanded"), "true", "aria-expanded with options");
ok(document.getElementById(input.getAttribute("aria-controls")) === find("listbox"), "aria-controls should name the list");
await press("N");
equal(all("option").map(nameOf), ["India", "Indonesia"], "The options for \"iN\"");
```
### Closes if nothing fits, or nothing is there
```js
const input = find("combobox");
await type(input, "ix");
equal([all("listbox").length, input.getAttribute("aria-expanded")], [0, "false"], "Lists and aria-expanded for \"ix\"");
await press("Backspace");
equal(all("option").length, 7, "How many options there are for \"i\"");
await press("Backspace");
equal([all("listbox").length, input.getAttribute("aria-expanded")], [0, "false"], "Lists and aria-expanded for an empty field");
```
### The arrows choose, and the focus stays
```js
const input = find("combobox");
await type(input, "j");
const active = () => document.getElementById(input.getAttribute("aria-activedescendant") || "nothing");
ok(!active(), "At first, no option is chosen");
for (const [key, name] of [["ArrowDown", "Japan"], ["ArrowDown", "Jordan"], ["ArrowDown", "Japan"], ["ArrowUp", "Jordan"]]) {
  await press(key);
  ok(document.activeElement === input, "The focus has to stay in the field");
  ok(active(), `aria-activedescendant is missing after ${key}`);
  equal(nameOf(active()), name, `The option after ${key}`);
  equal(all("option").filter((option) => option.getAttribute("aria-selected") === "true").map(nameOf), [name], `aria-selected after ${key}`);
}
```
### Enter and a click take an option
```js
const input = find("combobox");
await type(input, "k");
await press("ArrowDown");
await press("Enter");
equal([input.value, all("listbox").length], ["Kenya", 0], "The field and the open lists after Enter");
await fill(input, "");
await type(input, "ira");
await click(find("option", "Iran"));
equal([input.value, all("listbox").length], ["Iran", 0], "The field and the open lists after a click");
ok(document.activeElement === input, "After a click, the focus should be in the field");
```
### Escape keeps the text, and Enter alone does nothing
```js
const input = find("combobox");
await type(input, "ja");
await press("Enter");
equal(input.value, "ja", "The field after Enter without a chosen option");
await press("ArrowDown");
await press("Escape");
equal([input.value, all("listbox").length], ["ja", 0], "The field and the open lists after Escape");
```
### Typing on forgets what was chosen
```js
const input = find("combobox");
await type(input, "i");
await press("ArrowDown");
await press("ArrowDown");
await press("ArrowDown");
await press("t");
ok(!document.getElementById(input.getAttribute("aria-activedescendant") || "nothing"), "After another letter, no option is chosen");
await press("Enter");
equal(input.value, "it", "The field after Enter");
```

## Traps
### The focus moves into the list
```html
<label for="country">Country</label>
<input id="country" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="list">
<ul id="list" role="listbox" hidden></ul>
```
```js
const input = document.querySelector("#country");
const list = document.querySelector("#list");
const show = (names) => {
  list.innerHTML = names.map((name, i) => `<li role="option" id="o${i}" tabindex="-1" aria-selected="false">${name}</li>`).join("");
  list.hidden = !names.length;
  input.ariaExpanded = String(!list.hidden);
};
const take = (option) => { input.value = option.textContent; show([]); input.focus(); };
input.oninput = () => show(input.value ? COUNTRIES.filter((name) => name.toLowerCase().startsWith(input.value.toLowerCase())) : []);
document.onkeydown = ({ key }) => {
  const options = [...list.children];
  const at = options.indexOf(document.activeElement);
  if (!options.length) return;
  if (key === "ArrowDown") options[(at + 1) % options.length].focus();
  if (key === "ArrowUp") options.at(at <= 0 ? -1 : at - 1).focus();
  if (key === "Enter" && at >= 0) take(options[at]);
  if (key === "Escape") show([]);
};
list.onclick = ({ target }) => take(target);
```
### A click comes too late, since the list closes first
```html
<label for="country">Country</label>
<input id="country" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="list">
<ul id="list" role="listbox" hidden></ul>
```
```js
const input = document.querySelector("#country");
const list = document.querySelector("#list");
let chosen = -1;
const choose = (index) => {
  chosen = index;
  [...list.children].forEach((option, i) => (option.ariaSelected = String(i === index)));
  input.setAttribute("aria-activedescendant", index < 0 ? "" : `o${index}`);
};
const show = (names) => {
  list.innerHTML = names.map((name, i) => `<li role="option" id="o${i}">${name}</li>`).join("");
  list.hidden = !names.length;
  input.ariaExpanded = String(!list.hidden);
  choose(-1);
};
const take = (option) => { input.value = option.textContent; show([]); };
input.oninput = () => show(input.value ? COUNTRIES.filter((name) => name.toLowerCase().startsWith(input.value.toLowerCase())) : []);
input.onkeydown = ({ key }) => {
  const { length } = list.children;
  if (!length) return;
  if (key === "ArrowDown") choose((chosen + 1) % length);
  if (key === "ArrowUp") choose(chosen <= 0 ? length - 1 : chosen - 1);
  if (key === "Enter" && chosen >= 0) take(list.children[chosen]);
  if (key === "Escape") show([]);
};
input.onblur = () => show([]);
list.onclick = ({ target }) => take(target);
```

## Explanation
People type and choose at the same time, so the focus has to stay in the field. `aria-activedescendant` tells screen readers which other element they should treat as if it had the focus. It names an `id`, so each option needs one.

A click is three events: `mousedown`, `mouseup`, `click`. The field loses the focus at the first one. If that closes the list, there is nothing left to click on. `preventDefault` on `mousedown` keeps the focus where it is.

If the suggestions come from a server, add what the problems "Wait Until They Stop Typing" and "The Older Answer Comes Last" are about. In real projects, use a tested component for this: it is one of the hardest there is.
