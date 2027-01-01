# A Counter With Limits
easy | Frontend, DOM
The page has two buttons and a number. Make them work.

- "One more" adds 1, and "One less" takes 1 away. The number starts at 0.
- It never leaves the range from 0 to 5. At an end, the button that would leave it is disabled. The other one always works.

The elements are in the HTML already. You only need JavaScript, but you can change all files.

## Files
```html
<button id="less">One less</button>
<output id="count">0</output>
<button id="more">One more</button>
```
```css
body { font-family: sans-serif; padding: 24px; }
output { display: inline-block; min-width: 2em; text-align: center; }
```
```js
const less = document.querySelector("#less");
const more = document.querySelector("#more");
const count = document.querySelector("#count");

```

## Solution
```js
const less = document.querySelector("#less");
const more = document.querySelector("#more");
const count = document.querySelector("#count");
let value = 0;

function change(step) {
  value += step;
  show();
}

function show() {
  count.textContent = value;
  less.disabled = value === 0;
  more.disabled = value === 5;
}

less.addEventListener("click", () => change(-1));
more.addEventListener("click", () => change(1));
show();
```

## Tests
### Counts up and down
```js
await click(find("button", "One more"));
await click(find("button", "One more"));
equal($("#count").textContent.trim(), "2", "After two clicks");
await click(find("button", "One less"));
equal($("#count").textContent.trim(), "1", "After one click back");
```
### "One less" is disabled from the start
```js
ok(find("button", "One less").disabled, "At 0, \"One less\" has to be disabled");
ok(!find("button", "One more").disabled, "At 0, \"One more\" has to work");
```
### Stops at 5, and comes back from there
```js
for (let i = 0; i < 5; i++) await click(find("button", "One more"));
equal($("#count").textContent.trim(), "5", "After five clicks");
ok(find("button", "One more").disabled, "At 5, \"One more\" has to be disabled");
await click(find("button", "One less"));
equal($("#count").textContent.trim(), "4", "After one click back");
ok(!find("button", "One more").disabled, "At 4, \"One more\" has to work again");
```

## Traps
### The buttons are only checked after a click
```js
const [less, more, count] = ["#less", "#more", "#count"].map((id) => document.querySelector(id));
let value = 0;
function change(step) {
  value += step;
  count.textContent = value;
  less.disabled = value === 0;
  more.disabled = value === 5;
}
less.addEventListener("click", () => change(-1));
more.addEventListener("click", () => change(1));
```

## Explanation
Keep the number in a variable, and let one function draw everything that follows from it: the text, and which buttons work. Every change goes through it, and so does the start. If each click changes only what it thinks has changed, the state at the start is what gets forgotten.

The page shows the state. It isn't the state. Reading the number back from the text works here, and stops working once the text says "5 tickets".

# Show the Password
easy | Frontend, DOM, Accessibility
People type passwords wrong when they can't see them. Make the button next to the field show what was typed, and hide it again.

- A click on the button shows the password, and the next click hides it.
- The button says what it does next: "Show password" or "Hide password".
- What was typed stays.
- The button never sends the form.

## Files
```html
<form>
  <label for="password">Password</label>
  <input id="password" type="password" autocomplete="new-password">
  <button>Show password</button>
  <button id="save">Save</button>
</form>
```
```css
body { font-family: sans-serif; padding: 24px; }
label { display: block; margin-bottom: 4px; }
```
```js

```

## Solution
```html
<form>
  <label for="password">Password</label>
  <input id="password" type="password" autocomplete="new-password">
  <button type="button" id="toggle">Show password</button>
  <button id="save">Save</button>
</form>
```
```js
const input = document.querySelector("#password");
const toggle = document.querySelector("#toggle");

toggle.addEventListener("click", () => {
  const isHidden = input.type === "password";
  input.type = isHidden ? "text" : "password";
  toggle.textContent = isHidden ? "Hide password" : "Show password";
});
```

## Tests
### Shows and hides what was typed
```js
const input = $("#password");
await type(input, "secret7");
await click(find("button", "Show password"));
equal(input.type, "text", "The type after the first click");
equal(input.value, "secret7", "What was typed");
await click(find("button", "Hide password"));
equal(input.type, "password", "The type after the second click");
equal(input.value, "secret7", "What was typed");
```
### The button doesn't send the form
```js
await type($("#password"), "secret7");
await click(find("button", "Show password"));
equal(timesSent(), 0, "How often the form was sent");
```
### "Save" and the Enter key still send it
```js
await type($("#password"), "secret7");
await click(find("button", "Save"));
equal(timesSent(), 1, "How often the form was sent after a click on Save");
await click($("#password"));
await press("Enter");
equal(timesSent(), 2, "How often the form was sent after Enter");
equal($("#password").type, "password", "Enter shouldn't show the password. The type");
```

## Traps
### A button without a type sends the form
```js
const input = document.querySelector("#password");
const toggle = document.querySelector("button");
toggle.addEventListener("click", () => {
  const isHidden = input.type === "password";
  input.type = isHidden ? "text" : "password";
  toggle.textContent = isHidden ? "Hide password" : "Show password";
});
```
### Nothing sends the form anymore
```js
const input = document.querySelector("#password");
const toggle = document.querySelector("button");
document.querySelector("form").addEventListener("submit", (event) => event.preventDefault());
toggle.addEventListener("click", () => {
  const isHidden = input.type === "password";
  input.type = isHidden ? "text" : "password";
  toggle.textContent = isHidden ? "Hide password" : "Show password";
});
```

## Explanation
A `<button>` in a form is a submit button unless it says `type="button"`. And there is a second surprise: Enter in a field clicks the *first* submit button of the form. So without the type, Enter would show the password instead of saving it.

Changing the `type` of the input keeps its value. The button's text is its name for screen readers, so changing the text is all they need. Don't also add `aria-pressed`: "Hide password, pressed" says the opposite of what is meant.

# A List of Things to Do
easy | Frontend, DOM, Security
Make a small to-do list.

- Sending the form adds what was typed to the end of the list, and empties the field. Spaces around it don't count, and nothing is added if only spaces were typed.
- Each item has the text and a button "Remove", which takes only this item away.
- Above the list, it says how many there are: "0 to do", "1 to do", "2 to do".
- People type all kinds of things. `<b>milk</b>` has to appear just like that.

The page must not load again when the form is sent.

## Files
```html
<form>
  <label for="text">What is there to do?</label>
  <input id="text" autocomplete="off">
  <button>Add</button>
</form>
<p id="count">0 to do</p>
<ul id="list"></ul>
```
```css
body { font-family: sans-serif; padding: 24px; }
li { margin: 8px 0; }
```
```js
const form = document.querySelector("form");
const input = document.querySelector("#text");
const list = document.querySelector("#list");
const count = document.querySelector("#count");

```

## Solution
```js
const form = document.querySelector("form");
const input = document.querySelector("#text");
const list = document.querySelector("#list");
const count = document.querySelector("#count");

const showCount = () => {
  count.textContent = `${list.children.length} to do`;
};

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;

  const item = document.createElement("li");
  const label = document.createElement("span");
  label.textContent = text;
  const remove = document.createElement("button");
  remove.textContent = "Remove";
  remove.addEventListener("click", () => {
    item.remove();
    showCount();
  });
  item.append(label, " ", remove);
  list.append(item);
  showCount();
  input.value = "";
});
```

## Tests
### Adds items at the end, and empties the field
```js
await type($("#text"), "  Buy milk ");
await press("Enter");
equal($("#text").value, "", "The field after Enter");
await type($("#text"), "Call Bo");
await click(find("button", "Add"));
const items = $$("#list li");
equal(items.length, 2, "How many items there are");
ok(items[0].textContent.includes("Buy milk") && items[1].textContent.includes("Call Bo"), "The items should be in the order in which they were added");
equal($("#count").textContent.trim(), "2 to do", "The count");
equal(timesSent(), 0, "How often the page would have loaded again");
```
### Adds nothing without a text
```js
await click(find("button", "Add"));
await type($("#text"), "   ");
await press("Enter");
equal($$("#list li").length, 0, "How many items there are");
equal($("#count").textContent.trim(), "0 to do", "The count");
```
### Removes the right one of two that are the same
```js
for (const text of ["Water", "Bread", "Water"]) {
  await type($("#text"), text);
  await press("Enter");
}
await click($$("#list li")[2].querySelector("button"));
equal($$("#list li").map((item) => item.textContent.replace("Remove", "").trim()), ["Water", "Bread"], "What is left");
equal($("#count").textContent.trim(), "2 to do", "The count");
```
### Shows a text as it was typed
```js
await type($("#text"), "<b>milk</b> & <img src=x onerror=alert(1)>");
await press("Enter");
ok($("#list").textContent.includes("<b>milk</b> & <img src=x onerror=alert(1)>"), "The text isn't shown as it was typed");
ok(!$("#list b") && !$("#list img"), "The text was read as HTML. Somebody could run a script with that");
```

## Traps
### The text becomes HTML
```js
const form = document.querySelector("form");
const input = document.querySelector("#text");
const list = document.querySelector("#list");
const count = document.querySelector("#count");
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  const item = document.createElement("li");
  item.innerHTML = `${text} <button>Remove</button>`;
  item.querySelector("button").onclick = () => { item.remove(); count.textContent = `${list.children.length} to do`; };
  list.append(item);
  count.textContent = `${list.children.length} to do`;
  input.value = "";
});
```
### Removes the first one with this text
```js
const form = document.querySelector("form");
const input = document.querySelector("#text");
const list = document.querySelector("#list");
const count = document.querySelector("#count");
let items = [];
function show() {
  list.replaceChildren(...items.map((text) => {
    const item = document.createElement("li");
    const remove = document.createElement("button");
    remove.textContent = "Remove";
    remove.onclick = () => { items.splice(items.indexOf(text), 1); show(); };
    item.append(text, remove);
    return item;
  }));
  count.textContent = `${items.length} to do`;
}
form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!input.value.trim()) return;
  items.push(input.value.trim());
  input.value = "";
  show();
});
```

## Explanation
Listen to `submit` of the form, not to the click on the button: then Enter works, too. `preventDefault` keeps the browser from loading a new page.

`textContent` puts text on a page as text. With `innerHTML`, `<img src=x onerror=…>` becomes an element, and its script runs as if it were part of your page. That is *cross-site scripting*, and it starts with a line that looks this harmless.

Each button knows its own item, because its function closes over it. Looking for the item by its text would find the first of two that are the same.

# One Listener for the Whole List
medium | Frontend, DOM, Performance
A list has hundreds of messages, and new ones are added at the end all the time. That part of the code isn't yours: you can only change your own file.

- A click on the star of a message marks it: its `<li>` gets the class `starred`. Another click takes the class away.
- A click next to the star does nothing.
- It has to work for messages that are added later, too.
- Use one listener for all of them.

Each star is a `<button class="star">` with an `<svg>` in it.

## Files
```html
<ul id="messages"></ul>
```
```css
body { font-family: sans-serif; padding: 24px; }
ul { padding: 0; list-style: none; }
li { display: flex; gap: 8px; align-items: center; padding: 4px; }
.star { border: 0; background: none; cursor: pointer; }
.star svg { width: 20px; fill: none; stroke: currentColor; }
.starred { background: #fff4cc; }
.starred .star svg { fill: gold; }
```
```js
// addMessage(text) is there already, and adds a message to #messages
for (let i = 1; i <= 200; i++) addMessage(`Message ${i}`);

```

## Setup
```js
window.addMessage = (text) => {
  const item = document.createElement("li");
  item.innerHTML = `<button class="star" aria-label="Star"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l3 6 6 1-4.500 4.500 1 6.500-5.500-3-5.500 3 1-6.500L3 10l6-1z"/></svg></button><span></span>`;
  item.querySelector("span").textContent = text;
  document.querySelector("#messages").append(item);
};
window.listeners = 0;
const addOne = EventTarget.prototype.addEventListener;
EventTarget.prototype.addEventListener = function (type, ...rest) {
  if (["click", "mousedown", "mouseup", "pointerdown", "pointerup"].includes(type) && this instanceof Node) window.listeners++;
  return addOne.call(this, type, ...rest);
};
```

## Solution
```js
// addMessage(text) is there already, and adds a message to #messages
for (let i = 1; i <= 200; i++) addMessage(`Message ${i}`);

document.querySelector("#messages").addEventListener("click", (event) => {
  const star = event.target.closest(".star");
  if (star) star.closest("li").classList.toggle("starred");
});
```

## Tests
### A click on a star marks its message, and the next one doesn't
```js
const item = $$("#messages li")[41];
await click(item.querySelector("button"));
equal($$(".starred").map((starred) => starred.textContent.trim()), ["Message 42"], "What is marked");
await click(item.querySelector("button"));
equal($$(".starred").length, 0, "How many are marked after the second click");
```
### A click on the picture in the button counts, too
```js
await click($$("#messages li")[3].querySelector("path"));
equal($$(".starred").map((starred) => starred.textContent.trim()), ["Message 4"], "What is marked");
```
### A click next to the star does nothing
```js
await click($$("#messages li")[3].querySelector("span"));
await click($$("#messages li")[3]);
equal($$(".starred").length, 0, "How many are marked");
```
### Works for messages that come later
```js
addMessage("A new one");
await click($$("#messages li").at(-1).querySelector("svg"));
equal($$(".starred").map((starred) => starred.textContent.trim()), ["A new one"], "What is marked");
```
### Needs one listener
```js
ok(window.listeners <= 1 && $$("#messages .star").every((star) => !star.onclick), `There are ${window.listeners} listeners for clicks`);
```

## Traps
### Each star gets a listener
```js
for (let i = 1; i <= 200; i++) addMessage(`Message ${i}`);
document.querySelectorAll(".star").forEach((star) => star.addEventListener("click", () => star.parentElement.classList.toggle("starred")));
```
### Only looks at the element that was hit
```js
for (let i = 1; i <= 200; i++) addMessage(`Message ${i}`);
document.querySelector("#messages").addEventListener("click", (event) => {
  if (event.target.classList.contains("star")) event.target.parentElement.classList.toggle("starred");
});
```

## Explanation
An event starts at the element that was hit and *bubbles* up through all of its parents. So the list hears about every click in it, also in messages that didn't exist when the listener was added. This is called *event delegation*.

`event.target` is the innermost element, here often the `<path>` of the picture. `closest(".star")` goes up from there to the button, or finds nothing if the click was somewhere else.

With hundreds of rows, it also saves hundreds of functions, and nothing has to be cleaned up when a row goes away.

# Wait Until They Stop Typing
medium | Frontend, DOM, Performance, Networking
A search field asks the server after each key. For "coffee", that is six requests, and five of them for nothing. Fix it.

- Ask only once nothing was typed for 300 ms.
- Send the request to `/search?q=…` and show the names from the answer, `[{ "name": "…" }]`, as items of the list.
- If the field is empty, or has only spaces, the list gets empty right away and no request is sent. One that was still waiting isn't sent either.
- A search for `salt & pepper` has to arrive as just that.

## Files
```html
<label for="search">Search</label>
<input id="search" type="search" autocomplete="off">
<ul id="results"></ul>
```
```css
body { font-family: sans-serif; padding: 24px; }
```
```js
const search = document.querySelector("#search");
const results = document.querySelector("#results");

async function ask(text) {
  const response = await fetch(`/search?q=${text}`);
  const found = await response.json();
  results.replaceChildren(
    ...found.map(({ name }) => {
      const item = document.createElement("li");
      item.textContent = name;
      return item;
    }),
  );
}

search.addEventListener("input", () => ask(search.value));
```

## Setup
```js
stopClock();
serve(({ url }) => {
  const text = new URL(url, "http://shop.example").searchParams.get("q") ?? "";
  return { body: [{ name: `${text} one` }, { name: `${text} two` }], delay: 50 };
});
```

## Solution
```js
const search = document.querySelector("#search");
const results = document.querySelector("#results");

async function ask(text) {
  const response = await fetch(`/search?q=${encodeURIComponent(text)}`);
  const found = await response.json();
  // By now, something else may be in the field
  if (search.value.trim() !== text) return;
  results.replaceChildren(
    ...found.map(({ name }) => {
      const item = document.createElement("li");
      item.textContent = name;
      return item;
    }),
  );
}

let timer;
search.addEventListener("input", () => {
  clearTimeout(timer);
  const text = search.value.trim();
  if (text) timer = setTimeout(() => ask(text), 300);
  else results.replaceChildren();
});
```

## Tests
### Sends one request for a word
```js
for (const key of "coffee") {
  await (key === "c" ? type($("#search"), key) : press(key));
  await wait(100);
}
equal(requests.length, 0, "How many requests there are while somebody types");
await wait(199);
equal(requests.length, 0, "How many requests there are 299 ms after the last key");
await wait(1);
equal(requests.length, 1, "How many requests there are after 300 ms");
await wait(50);
equal($$("#results li").map((item) => item.textContent), ["coffee one", "coffee two"], "The list");
```
### Asks again for the next word
```js
await type($("#search"), "tea");
await wait(400);
await press("m");
await wait(400);
equal(requests.length, 2, "How many requests there are");
equal($$("#results li")[0]?.textContent, "team one", "The first result");
```
### An empty field asks for nothing, and empties the list
```js
await type($("#search"), "a");
await wait(400);
equal($$("#results li").length, 2, "How many results there are");
await type($("#search"), "b");
await press("Backspace");
await press("Backspace");
equal($$("#results li").length, 0, "How many results are left once the field is empty");
await wait(1000);
equal(requests.length, 1, "How many requests there are");
await type($("#search"), "  ");
await wait(1000);
equal(requests.length, 1, "How many requests there are after only spaces");
```
### Special characters arrive
```js
await type($("#search"), "salt & pepper");
await wait(400);
equal($$("#results li")[0]?.textContent, "salt & pepper one", "The first result");
```

## Traps
### Only the first key starts a timer
```js
const search = document.querySelector("#search");
const results = document.querySelector("#results");
let timer;
search.addEventListener("input", () => {
  if (!search.value.trim()) return results.replaceChildren();
  timer ??= setTimeout(async () => {
    timer = undefined;
    const found = await (await fetch(`/search?q=${encodeURIComponent(search.value.trim())}`)).json();
    results.innerHTML = found.map(({ name }) => `<li>${name}</li>`).join("");
  }, 300);
});
```
### A waiting request is sent although the field is empty
```js
const search = document.querySelector("#search");
const results = document.querySelector("#results");
let timer;
search.addEventListener("input", () => {
  const text = search.value.trim();
  if (!text) return results.replaceChildren();
  clearTimeout(timer);
  timer = setTimeout(async () => {
    const found = await (await fetch(`/search?q=${encodeURIComponent(text)}`)).json();
    results.replaceChildren(...found.map(({ name }) => Object.assign(document.createElement("li"), { textContent: name })));
  }, 300);
});
```

## Explanation
This is *debouncing*: every key throws away the timer of the one before and starts a new one. Only the last one is ever reached. `clearTimeout` comes first, before the check for an empty field, or a request for a deleted word is still sent.

`encodeURIComponent` is needed because `&` starts the next parameter in an address. Without it, the server would search for "salt ".

Throttling is the other one: it lets something happen at most every 300 ms, but also *while* it goes on. That fits scrolling or dragging, where people want to see something in between.

# The Older Answer Comes Last
medium | Frontend, DOM, Networking, Concurrency
Someone clicks on "Paris" and right after that on "Rome". The answer for Rome is there first, then the slow one for Paris, and now the page says "Rome" above the weather of Paris.

Fix it:

- The page always shows the weather of the city that was clicked on last, however long the answers take.
- A request that nobody waits for anymore is cancelled.
- If a request fails, the page says "Could not load the weather". A request that was cancelled isn't a failure.

## Files
```html
<nav>
  <button>Paris</button>
  <button>Rome</button>
  <button>Oslo</button>
</nav>
<h1 id="city">Choose a city</h1>
<p id="weather"></p>
```
```css
body { font-family: sans-serif; padding: 24px; }
```
```js
const city = document.querySelector("#city");
const weather = document.querySelector("#weather");

async function show(name) {
  city.textContent = name;
  weather.textContent = "Loading…";
  const response = await fetch(`/weather/${name}`);
  const { text } = await response.json();
  weather.textContent = text;
}

document.querySelector("nav").addEventListener("click", (event) => {
  if (event.target.matches("button")) show(event.target.textContent);
});
```

## Setup
```js
stopClock();
const DELAYS = { Paris: 500, Rome: 100, Oslo: 200 };
window.isBroken = {};
serve(({ url }) => {
  const name = url.split("/").at(-1);
  if (window.isBroken[name] === "down") return { isDown: true, delay: DELAYS[name] };
  if (window.isBroken[name]) return { status: 500, body: { error: "Too many clouds" }, delay: DELAYS[name] };
  return { body: { text: `Sunny in ${name}` }, delay: DELAYS[name] };
});
```

## Solution
```js
const city = document.querySelector("#city");
const weather = document.querySelector("#weather");
let running;

async function show(name) {
  running?.abort();
  const controller = new AbortController();
  running = controller;
  city.textContent = name;
  weather.textContent = "Loading…";
  try {
    const response = await fetch(`/weather/${name}`, { signal: controller.signal });
    if (!response.ok) throw new Error(`The server says ${response.status}`);
    const { text } = await response.json();
    if (running === controller) weather.textContent = text;
  } catch {
    if (running === controller) weather.textContent = "Could not load the weather";
  }
}

document.querySelector("nav").addEventListener("click", (event) => {
  if (event.target.matches("button")) show(event.target.textContent);
});
```

## Tests
### Shows the city that was clicked on
```js
await click(find("button", "Oslo"));
equal($("#weather").textContent, "Loading…", "While it loads");
await wait(200);
equal([$("#city").textContent, $("#weather").textContent], ["Oslo", "Sunny in Oslo"], "The page");
```
### A slow answer doesn't replace a newer one
```js
await click(find("button", "Paris"));
await wait(50);
await click(find("button", "Rome"));
await wait(100);
equal($("#weather").textContent, "Sunny in Rome", "After the answer for Rome");
await wait(1000);
equal([$("#city").textContent, $("#weather").textContent], ["Rome", "Sunny in Rome"], "After the answer for Paris");
```
### Cancels what nobody waits for
```js
await click(find("button", "Paris"));
await click(find("button", "Rome"));
await wait(0);
equal(requests.map(({ isAborted }) => isAborted), [true, false], "Which requests were cancelled");
ok(!sees("Could not load"), "A cancelled request isn't a failure");
await wait(1000);
equal($("#weather").textContent, "Sunny in Rome", "The weather");
```
### Says if it failed
```js
isBroken.Oslo = "down";
isBroken.Rome = "error";
await click(find("button", "Oslo"));
await wait(200);
equal($("#weather").textContent, "Could not load the weather", "If there is no connection");
await click(find("button", "Rome"));
await wait(200);
equal($("#weather").textContent, "Could not load the weather", "If the server answers 500");
```
### An old failure doesn't hide a new answer
```js
isBroken.Paris = "down";
await click(find("button", "Paris"));
await click(find("button", "Rome"));
await wait(1000);
equal($("#weather").textContent, "Sunny in Rome", "The weather");
```

## Traps
### A cancelled request is shown as a failure
```js
const city = document.querySelector("#city");
const weather = document.querySelector("#weather");
let running;
async function show(name) {
  running?.abort();
  running = new AbortController();
  city.textContent = name;
  weather.textContent = "Loading…";
  try {
    const response = await fetch(`/weather/${name}`, { signal: running.signal });
    if (!response.ok) throw new Error();
    weather.textContent = (await response.json()).text;
  } catch {
    weather.textContent = "Could not load the weather";
  }
}
document.querySelector("nav").addEventListener("click", (event) => {
  if (event.target.matches("button")) show(event.target.textContent);
});
```
### Only ignores the old answer
```js
const city = document.querySelector("#city");
const weather = document.querySelector("#weather");
async function show(name) {
  city.textContent = name;
  weather.textContent = "Loading…";
  let text;
  try {
    const response = await fetch(`/weather/${name}`);
    if (!response.ok) throw new Error();
    ({ text } = await response.json());
  } catch {
    text = "Could not load the weather";
  }
  if (city.textContent === name) weather.textContent = text;
}
document.querySelector("nav").addEventListener("click", (event) => {
  if (event.target.matches("button")) show(event.target.textContent);
});
```

## Explanation
This is a *race condition*. JavaScript runs one thing at a time, but between `await` and the next line, anything can happen, and answers come in any order.

There are two parts. `AbortController` cancels the old request, so that the browser and the server have less to do. But an answer may have arrived just before that. So the code after `await` also asks whether it is still the newest: `running === controller`.

A cancelled `fetch` fails with an `AbortError`. Whoever shows every error shows this one, too. And `fetch` does *not* fail if the server answers 500: that is what `response.ok` is for.

# A Countdown That Stays Right
medium | Frontend, DOM, Time
An offer ends in 90 seconds, and the page counts down. Browsers slow down the timers of tabs that nobody looks at, and a laptop may sleep. Then this countdown goes wrong, because it takes 1 away each time its timer runs.

- Show the time that is left as `1:30`, `1:29`, … `0:09`, … `0:00`.
- It is right again at the latest one second after the tab wakes up.
- At the end, it says `0:00` and the button is disabled. It never shows less than 0, and no timer keeps running.

`OFFER_ENDS` is the time of the end, in milliseconds since 1970.

## Files
```html
<p>This offer ends in <strong id="left">1:30</strong></p>
<button id="buy">Buy</button>
```
```css
body { font-family: sans-serif; padding: 24px; }
#left { font-variant-numeric: tabular-nums; }
```
```js
const left = document.querySelector("#left");
const buy = document.querySelector("#buy");

let seconds = 90;
setInterval(() => {
  seconds--;
  left.textContent = `${Math.floor(seconds / 60)}:${seconds % 60}`;
}, 1000);
```

## Setup
```js
stopClock();
window.OFFER_ENDS = Date.now() + 90000;
```

## Solution
```js
const left = document.querySelector("#left");
const buy = document.querySelector("#buy");

function show() {
  const seconds = Math.max(0, Math.ceil((OFFER_ENDS - Date.now()) / 1000));
  left.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  if (seconds > 0) return;
  buy.disabled = true;
  clearInterval(timer);
}

const timer = setInterval(show, 1000);
show();
```

## Tests
### Counts down
```js
equal($("#left").textContent, "1:30", "At the start");
await wait(1000);
equal($("#left").textContent, "1:29", "After 1 second");
await wait(30000);
equal($("#left").textContent, "0:59", "After 31 seconds");
await wait(50000);
equal($("#left").textContent, "0:09", "After 81 seconds");
ok(!$("#buy").disabled, "The button has to work until the end");
```
### Ends at 0:00
```js
await wait(90000);
equal($("#left").textContent, "0:00", "After 90 seconds");
ok($("#buy").disabled, "The button has to be disabled at the end");
await wait(5000);
equal($("#left").textContent, "0:00", "5 seconds later");
```
### Is right again after the tab slept
```js
await wait(2000);
await sleepTab(40000);
await wait(1000);
equal($("#left").textContent, "0:47", "After 43 seconds, 40 of them asleep");
```
### Is over if the tab slept through the end
```js
await sleepTab(500000);
await wait(1000);
equal($("#left").textContent, "0:00", "Long after the end");
ok($("#buy").disabled, "The button has to be disabled");
```
### No timer runs on after the end
```js
await wait(95000);
equal(timersLeft(), 0, "How many timers still run");
```

## Traps
### Counts how often the timer ran
```js
const left = document.querySelector("#left");
const buy = document.querySelector("#buy");
let seconds = 90;
const timer = setInterval(() => {
  seconds--;
  left.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  if (seconds === 0) {
    buy.disabled = true;
    clearInterval(timer);
  }
}, 1000);
```
### Goes below 0 and never stops
```js
const left = document.querySelector("#left");
const buy = document.querySelector("#buy");
setInterval(() => {
  const seconds = Math.ceil((OFFER_ENDS - Date.now()) / 1000);
  left.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  buy.disabled = seconds <= 0;
}, 1000);
```

## Explanation
A timer tells you that *at least* some time has passed, never how much. So don't count its calls. Keep the time of the end, and ask the clock how long it is until then. The timer only decides how often the page is drawn.

The server still has to check the time when somebody buys: the clock of a computer can be set to anything, and a disabled button is only a hint.

# The Draft Is Still There
easy | Frontend, DOM, Storage
Someone writes a long comment, closes the tab by accident, and everything is gone. Keep what they write in `localStorage`.

- While somebody types, the text is saved under the key `comment`.
- When the page opens, the saved text is in the field.
- Once the comment is sent, the field is empty and nothing is saved anymore.
- In some browsers, `localStorage` is blocked and throws an error. The form has to work there as well, just without the draft.

`sendComment(text)` sends the comment.

## Files
```html
<form>
  <label for="comment">Your comment</label>
  <textarea id="comment" rows="5"></textarea>
  <button>Send</button>
</form>
```
```css
body { font-family: sans-serif; padding: 24px; }
label, textarea { display: block; margin-bottom: 8px; }
```
```js
const form = document.querySelector("form");
const comment = document.querySelector("#comment");

form.addEventListener("submit", (event) => {
  event.preventDefault();
  sendComment(comment.value);
  comment.value = "";
});
```

## Setup
```js
window.sent = [];
window.sendComment = (text) => void sent.push(text);
```

## Solution
```js
const form = document.querySelector("form");
const comment = document.querySelector("#comment");
const KEY = "comment";

/** Without storage, there is just no draft. */
function tryStorage(use) {
  try {
    return use(localStorage);
  } catch {
    return null;
  }
}

comment.value = tryStorage((storage) => storage.getItem(KEY)) ?? "";

comment.addEventListener("input", () => {
  tryStorage((storage) => storage.setItem(KEY, comment.value));
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  sendComment(comment.value);
  comment.value = "";
  tryStorage((storage) => storage.removeItem(KEY));
});
```

## Tests
### Saves while somebody types
```js
equal($("#comment").value, "", "The field of somebody new");
await type($("#comment"), "Nice");
equal(localStorage.getItem("comment"), "Nice", "What is saved");
await type($("#comment"), "!");
equal(localStorage.getItem("comment"), "Nice!", "What is saved after one more key");
```
### Brings the draft back
```js
await type($("#comment"), "Half a sent");
await openAgain();
equal($("#comment").value, "Half a sent", "The field after the page was opened again");
```
### Forgets it once it was sent
```js
await type($("#comment"), "Done");
await click(find("button", "Send"));
equal(window.sent, ["Done"], "What was sent");
equal($("#comment").value, "", "The field");
equal(localStorage.getItem("comment"), null, "What is saved");
await openAgain();
equal($("#comment").value, "", "The field after the page was opened again");
```
### Works without storage
```js
await openAgain({ hasStorage: false });
await type($("#comment"), "Hi");
await click(find("button", "Send"));
equal(window.sent, ["Hi"], "What was sent");
equal($("#comment").value, "", "The field");
```

## Traps
### Saves only when the field is left
```js
const form = document.querySelector("form");
const comment = document.querySelector("#comment");
comment.value = localStorage.getItem("comment");
comment.addEventListener("change", () => localStorage.setItem("comment", comment.value));
form.addEventListener("submit", (event) => {
  event.preventDefault();
  sendComment(comment.value);
  comment.value = "";
  localStorage.removeItem("comment");
});
```
### Trusts that storage is there
```js
const form = document.querySelector("form");
const comment = document.querySelector("#comment");
comment.value = localStorage.getItem("comment") ?? "";
comment.addEventListener("input", () => localStorage.setItem("comment", comment.value));
form.addEventListener("submit", (event) => {
  event.preventDefault();
  sendComment(comment.value);
  comment.value = "";
  localStorage.removeItem("comment");
});
```

## Explanation
`change` only happens when the field loses the focus, which is exactly what doesn't happen when a tab is closed or a phone runs out of power. `input` happens with every change.

`localStorage` can throw: when cookies are blocked, in some private windows, or when it is full. Even *reading* the variable can. One small function around every use keeps a nice extra from breaking the form.

It holds only texts, belongs to one site, and every script on the page can read it. So it is fine for a draft, and wrong for a login token.

# Undo and Redo
medium | Frontend, DOM, State
The colors of a small drawing board can be changed by clicking. Add "Undo" and "Redo".

- A click on a cell changes it from white to black, and the next one back. Black cells have the class `on`.
- "Undo" takes back the last change, and then the one before, back to the start. "Redo" does again what was taken back.
- After a new change, there is nothing to do again.
- A button that would do nothing is disabled.
- Ctrl+Z and Cmd+Z undo. With Shift, they redo.

## Files
```html
<div>
  <button id="undo">Undo</button>
  <button id="redo">Redo</button>
</div>
<div id="board"></div>
```
```css
body { font-family: sans-serif; padding: 24px; }
#board { display: grid; grid-template-columns: repeat(4, 40px); gap: 4px; margin-top: 16px; }
.cell { height: 40px; border: 1px solid gray; background: white; }
.cell.on { background: black; }
```
```js
const board = document.querySelector("#board");
for (let i = 1; i <= 16; i++) {
  const cell = document.createElement("button");
  cell.className = "cell";
  cell.setAttribute("aria-label", `Cell ${i}`);
  board.append(cell);
}

```

## Solution
```js
const board = document.querySelector("#board");
for (let i = 1; i <= 16; i++) {
  const cell = document.createElement("button");
  cell.className = "cell";
  cell.setAttribute("aria-label", `Cell ${i}`);
  board.append(cell);
}

const undoButton = document.querySelector("#undo");
const redoButton = document.querySelector("#redo");
const done = [];
const undone = [];

function show() {
  undoButton.disabled = done.length === 0;
  redoButton.disabled = undone.length === 0;
}

/** Taking a change back is the same as doing it again, since each one switches a cell. */
function move(from, to) {
  const cell = from.pop();
  if (!cell) return;
  cell.classList.toggle("on");
  to.push(cell);
  show();
}

board.addEventListener("click", (event) => {
  const cell = event.target.closest(".cell");
  if (!cell) return;
  cell.classList.toggle("on");
  done.push(cell);
  undone.length = 0;
  show();
});
undoButton.addEventListener("click", () => move(done, undone));
redoButton.addEventListener("click", () => move(undone, done));
document.addEventListener("keydown", (event) => {
  if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "z") return;
  event.preventDefault();
  if (event.shiftKey) move(undone, done);
  else move(done, undone);
});
show();
```

## Tests
### A click switches a cell
```js
await click(find("button", "Cell 3"));
ok(find("button", "Cell 3").classList.contains("on"), "Cell 3 should be black");
await click(find("button", "Cell 3"));
ok(!find("button", "Cell 3").classList.contains("on"), "Cell 3 should be white again");
```
### Goes back to the start, and forward again
```js
const black = () => $$(".cell").flatMap((cell, i) => (cell.classList.contains("on") ? [i + 1] : []));
for (const i of [1, 2, 1]) await click(find("button", `Cell ${i}`));
equal(black(), [2], "Black cells after three clicks");
await click($("#undo"));
equal(black(), [1, 2], "After one undo");
await click($("#undo"));
await click($("#undo"));
equal(black(), [], "After three times undo");
await click($("#redo"));
await click($("#redo"));
equal(black(), [1, 2], "After two times redo");
```
### Buttons that would do nothing are disabled
```js
equal([$("#undo").disabled, $("#redo").disabled], [true, true], "Undo and redo are disabled at the start");
await click(find("button", "Cell 1"));
equal([$("#undo").disabled, $("#redo").disabled], [false, true], "Disabled after a click");
await click($("#undo"));
equal([$("#undo").disabled, $("#redo").disabled], [true, false], "Disabled after undo");
```
### A new change ends what could be done again
```js
await click(find("button", "Cell 1"));
await click($("#undo"));
await click(find("button", "Cell 5"));
ok($("#redo").disabled, "After a new change, there is nothing to do again");
await click($("#undo"));
equal($$(".cell.on").length, 0, "How many cells are black at the end");
```
### Listens to the keyboard
```js
await click(find("button", "Cell 7"));
await press("z", { ctrlKey: true });
equal($$(".cell.on").length, 0, "Black cells after Ctrl+Z");
await press("Z", { metaKey: true, shiftKey: true });
equal($$(".cell.on").length, 1, "Black cells after Cmd+Shift+Z");
await press("z", { metaKey: true });
equal($$(".cell.on").length, 0, "Black cells after Cmd+Z");
await press("z", { ctrlKey: true });
await press("z");
equal($$(".cell.on").length, 0, "Black cells after two more keys");
```

## Traps
### Keeps what could be done again after a new change
```js
const board = document.querySelector("#board");
for (let i = 1; i <= 16; i++) board.append(Object.assign(document.createElement("button"), { className: "cell", ariaLabel: `Cell ${i}` }));
const [undoButton, redoButton] = [document.querySelector("#undo"), document.querySelector("#redo")];
const changes = [];
let at = 0;
const show = () => { undoButton.disabled = at === 0; redoButton.disabled = at === changes.length; };
const undo = () => { if (at > 0) changes[--at].classList.toggle("on"); show(); };
const redo = () => { if (at < changes.length) changes[at++].classList.toggle("on"); show(); };
board.onclick = ({ target }) => { if (target === board) return; target.classList.toggle("on"); changes.splice(at++, 0, target); show(); };
undoButton.onclick = undo;
redoButton.onclick = redo;
onkeydown = (event) => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") (event.shiftKey ? redo : undo)(); };
show();
```
### Shift makes a capital letter
```js
const board = document.querySelector("#board");
for (let i = 1; i <= 16; i++) board.append(Object.assign(document.createElement("button"), { className: "cell", ariaLabel: `Cell ${i}` }));
const [undoButton, redoButton] = [document.querySelector("#undo"), document.querySelector("#redo")];
const [done, undone] = [[], []];
const show = () => { undoButton.disabled = !done.length; redoButton.disabled = !undone.length; };
const move = (from, to) => { const cell = from.pop(); if (!cell) return; cell.classList.toggle("on"); to.push(cell); show(); };
board.onclick = ({ target }) => { if (target === board) return; target.classList.toggle("on"); done.push(target); undone.length = 0; show(); };
undoButton.onclick = () => move(done, undone);
redoButton.onclick = () => move(undone, done);
onkeydown = (event) => { if (!(event.ctrlKey || event.metaKey) || event.key !== "z") return; if (event.shiftKey) move(undone, done); else move(done, undone); };
show();
```

## Explanation
Two stacks are enough: what was done, and what was taken back. Undo moves the last change from one to the other, redo moves it back, and a new change empties the second one.

Here a change is its own opposite, so the cell is all that has to be kept. In general, you keep either the whole state before each change, which is simple, or what it takes to go forward and back (the *command pattern*), which is small.

With Shift, `event.key` is a capital `Z`. That is why the code compares small letters.
