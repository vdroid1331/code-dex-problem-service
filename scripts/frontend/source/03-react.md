# Stars for a Review
easy | Frontend, React, Accessibility | react
Write the component `Stars`, with which people give 1 to 5 stars.

- It gets `value`, a number from 0 to 5, and `onChange`.
- It shows five buttons with the names "1 star", "2 stars", … "5 stars". The first `value` of them have the class `on`.
- A click calls `onChange` with the number of stars. A click on the number that is set already calls it with 0, to take the stars back.
- `Stars` keeps nothing itself. Who uses it decides what happens with the new number.

`App` shows how it is used. Export both.

## Files
```js
import { useState } from "react";

export function Stars({ value, onChange }) {
  return <p>{value} stars</p>;
}

export default function App() {
  const [stars, setStars] = useState(3);
  return (
    <>
      <h1>How was the food?</h1>
      <Stars value={stars} onChange={setStars} />
    </>
  );
}
```
```css
body { font-family: sans-serif; padding: 24px; }
button { border: 0; background: none; font-size: 2rem; color: #bbb; cursor: pointer; }
button.on { color: goldenrod; }
```

## Solution
```js
import { useState } from "react";

export function Stars({ value, onChange }) {
  return (
    <div role="group" aria-label="Stars">
      {[1, 2, 3, 4, 5].map((stars) => (
        <button
          key={stars}
          type="button"
          className={stars <= value ? "on" : ""}
          aria-label={stars === 1 ? "1 star" : `${stars} stars`}
          aria-pressed={stars === value}
          onClick={() => onChange(stars === value ? 0 : stars)}
        >
          ★
        </button>
      ))}
    </div>
  );
}

export default function App() {
  const [stars, setStars] = useState(3);
  return (
    <>
      <h1>How was the food?</h1>
      <Stars value={stars} onChange={setStars} />
    </>
  );
}
```

## Tests
### Shows the value
```js
const on = () => all("button").map((button) => button.classList.contains("on"));
equal(all("button").map(nameOf), ["1 star", "2 stars", "3 stars", "4 stars", "5 stars"], "The buttons");
equal(on(), [true, true, true, false, false], "Which are on for 3 stars");
await render("Stars", { value: 0, onChange() {} });
equal(on(), [false, false, false, false, false], "Which are on for 0 stars");
```
### Works in the app
```js
const on = () => all("button").filter((button) => button.classList.contains("on")).length;
await click(find("button", "5 stars"));
equal(on(), 5, "How many are on after a click on 5 stars");
await click(find("button", "5 stars"));
equal(on(), 0, "How many are on after a second click");
await click(find("button", "1 star"));
equal(on(), 1, "How many are on after a click on 1 star");
```
### Says what was clicked, and keeps nothing itself
```js
const calls = [];
await render("Stars", { value: 2, onChange: (stars) => calls.push(stars) });
await click(find("button", "4 stars"));
await click(find("button", "2 stars"));
equal(calls, [4, 0], "What onChange was called with");
equal(all("button").filter((button) => button.classList.contains("on")).length, 2, "How many are on, since `value` is still 2");
```
### Follows a new value
```js
await render("Stars", { value: 1, onChange() {} });
await render("Stars", { value: 4, onChange() {} });
equal(all("button").filter((button) => button.classList.contains("on")).length, 4, "How many are on after `value` went from 1 to 4");
```

## Traps
### Copies the value into a state
```js
import { useState } from "react";
export function Stars({ value, onChange }) {
  const [stars, setStars] = useState(value);
  return [1, 2, 3, 4, 5].map((n) => (
    <button key={n} className={n <= stars ? "on" : ""} aria-label={n === 1 ? "1 star" : `${n} stars`} onClick={() => { const next = n === stars ? 0 : n; setStars(next); onChange(next); }}>★</button>
  ));
}
export default function App() {
  const [stars, setStars] = useState(3);
  return <Stars value={stars} onChange={setStars} />;
}
```

## Explanation
This is a *controlled* component: what it shows comes only from its props, and it says what people want to change. `<input value onChange>` works the same way.

With `useState(value)`, there would be two truths. The state takes the prop once, when the component appears. If the parent loads other stars later, or says no to a change, the component goes on showing its old copy.

# A Basket That Adds Up
easy | Frontend, React, State | react
This basket keeps the items, the number of items and the total in three states. They don't always fit together. Repair it.

- "One more" and "One less" change the quantity of an item. At 1, "One less" removes the item.
- "Items" is the sum of all quantities, and "Total" the price of all of them, in euros with two decimals.
- From 50.00 €, shipping is free. Below that, it costs 4.90 €, and "Total" includes it. With nothing in the basket, the page only says "Your basket is empty".

Prices are in cents.

## Files
```js
import { useState } from "react";

const START = [
  { id: 1, name: "Tea", price: 450, quantity: 2 },
  { id: 2, name: "Cup", price: 1290, quantity: 1 },
];

export default function App() {
  const [items, setItems] = useState(START);
  const [count, setCount] = useState(3);
  const [total, setTotal] = useState(2190);

  function change(item, step) {
    item.quantity += step;
    setItems(items);
    setCount(count + step);
    setTotal(total + item.price);
  }

  return (
    <>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            {item.name}: {item.quantity}
            <button aria-label={`One less ${item.name}`} onClick={() => change(item, -1)}>−</button>
            <button aria-label={`One more ${item.name}`} onClick={() => change(item, 1)}>+</button>
          </li>
        ))}
      </ul>
      <p id="count">Items: {count}</p>
      <p id="shipping">Shipping: 4.90 €</p>
      <p id="total">Total: {total / 100} €</p>
    </>
  );
}
```
```css
body { font-family: sans-serif; padding: 24px; }
li { margin: 8px 0; }
button { margin-left: 8px; width: 2em; }
```

## Solution
```js
import { useState } from "react";

const START = [
  { id: 1, name: "Tea", price: 450, quantity: 2 },
  { id: 2, name: "Cup", price: 1290, quantity: 1 },
];
const SHIPPING = 490;
const FREE_FROM = 5000;

const toEuros = (cents) => `${(cents / 100).toFixed(2)} €`;

export default function App() {
  const [items, setItems] = useState(START);

  const change = (id, step) =>
    setItems((items) => items.map((item) => (item.id === id ? { ...item, quantity: item.quantity + step } : item)).filter(({ quantity }) => quantity > 0));

  if (items.length === 0) return <p>Your basket is empty</p>;

  // All of this follows from the items
  const count = items.reduce((sum, { quantity }) => sum + quantity, 0);
  const price = items.reduce((sum, { price, quantity }) => sum + price * quantity, 0);
  const shipping = price >= FREE_FROM ? 0 : SHIPPING;

  return (
    <>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            {item.name}: {item.quantity}
            <button aria-label={`One less ${item.name}`} onClick={() => change(item.id, -1)}>−</button>
            <button aria-label={`One more ${item.name}`} onClick={() => change(item.id, 1)}>+</button>
          </li>
        ))}
      </ul>
      <p id="count">Items: {count}</p>
      <p id="shipping">Shipping: {shipping ? toEuros(shipping) : "free"}</p>
      <p id="total">Total: {toEuros(price + shipping)}</p>
    </>
  );
}
```

## Tests
### Adds up at the start
```js
equal(["#count", "#shipping", "#total"].map((id) => $(id).innerText.trim()), ["Items: 3", "Shipping: 4.90 €", "Total: 26.80 €"], "The sums");
```
### Follows each click
```js
await click(find("button", "One more Cup"));
ok(sees("Cup: 2"), "The page should say \"Cup: 2\"");
equal(["#count", "#total"].map((id) => $(id).innerText.trim()), ["Items: 4", "Total: 39.70 €"], "After one more cup");
await click(find("button", "One less Tea"));
equal(["#count", "#total"].map((id) => $(id).innerText.trim()), ["Items: 3", "Total: 35.20 €"], "After one tea less");
```
### Ships for free from 50 €
```js
for (let i = 0; i < 3; i++) await click(find("button", "One more Cup"));
ok(sees("Shipping: free"), "At 60.60 €, shipping is free");
equal($("#total").innerText.trim(), "Total: 60.60 €", "The total");
await click(find("button", "One less Cup"));
equal($("#total").innerText.trim(), "Total: 52.60 €", "The total at 47.70 €, with shipping");
```
### Removes an item at 1
```js
await click(find("button", "One less Cup"));
ok(!sees("Cup"), "The cup should be gone");
await click(find("button", "One less Tea"));
await click(find("button", "One less Tea"));
equal(document.body.innerText.trim(), "Your basket is empty", "What the page says");
```

## Traps
### Free shipping only above 50 €
```js
import { useState } from "react";
const START = [{ id: 1, name: "Tea", price: 450, quantity: 2 }, { id: 2, name: "Cup", price: 1290, quantity: 1 }];
export default function App() {
  const [items, setItems] = useState(START);
  const change = (id, step) => setItems(items.map((item) => (item.id === id ? { ...item, quantity: item.quantity + step } : item)).filter((item) => item.quantity));
  if (!items.length) return "Your basket is empty";
  const price = items.reduce((sum, item) => sum + item.price * item.quantity, 0) / 100;
  const shipping = price + 4.9 >= 50 ? 0 : 4.9;
  return (
    <>
      {items.map(({ id, name, quantity }) => (
        <p key={id}>
          {name}: {quantity}
          <button aria-label={`One less ${name}`} onClick={() => change(id, -1)}>−</button>
          <button aria-label={`One more ${name}`} onClick={() => change(id, 1)}>+</button>
        </p>
      ))}
      <p id="count">Items: {items.reduce((sum, item) => sum + item.quantity, 0)}</p>
      <p id="shipping">Shipping: {shipping ? "4.90 €" : "free"}</p>
      <p id="total">Total: {(price + shipping).toFixed(2)} €</p>
    </>
  );
}
```
### Changes the item itself
```js
import { useState } from "react";
const START = [{ id: 1, name: "Tea", price: 450, quantity: 2 }, { id: 2, name: "Cup", price: 1290, quantity: 1 }];
export default function App() {
  const [items, setItems] = useState(START);
  const change = (item, step) => { item.quantity += step; setItems(items); };
  const price = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return (
    <>
      {items.map((item) => (
        <p key={item.id}>
          {item.name}: {item.quantity}
          <button aria-label={`One less ${item.name}`} onClick={() => change(item, -1)}>−</button>
          <button aria-label={`One more ${item.name}`} onClick={() => change(item, 1)}>+</button>
        </p>
      ))}
      <p id="count">Items: {items.reduce((sum, item) => sum + item.quantity, 0)}</p>
      <p id="shipping">Shipping: 4.90 €</p>
      <p id="total">Total: {((price + 490) / 100).toFixed(2)} €</p>
    </>
  );
}
```

## Explanation
A state is what can't be worked out from something else. Count, shipping and total follow from the items, so they are plain variables, calculated each time the component runs. Then they can't be wrong.

The second mistake: `item.quantity += step` changes the object that React already has, and `setItems(items)` gives it the same array. React compares with `Object.is`, sees no difference and draws nothing. Make a new array with a new object for what has changed.

Money is in whole cents until it is shown. `4.9 + 12.9` isn't quite 17.8 for a computer.

# The Timer That Stays at 1
easy | Frontend, React, Hooks | react
This stopwatch goes to 1 and stays there. And after a few clicks on "Start", it does strange things. Repair it.

- "Start" counts the seconds up. While it runs, the button says "Stop", which stops it. After that, "Start" goes on from there.
- "Reset" sets it back to 0 and stops it.
- Nothing runs on in the background, also not after the stopwatch has left the page.

The app has a button "Hide", which takes the stopwatch away.

## Files
```js
import { useEffect, useState } from "react";

export function Stopwatch() {
  const [seconds, setSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    if (isRunning) setInterval(() => setSeconds(seconds + 1), 1000);
  }, [isRunning]);

  return (
    <>
      <p id="seconds">{seconds}</p>
      <button onClick={() => setIsRunning(!isRunning)}>{isRunning ? "Stop" : "Start"}</button>
      <button onClick={() => setSeconds(0)}>Reset</button>
    </>
  );
}

export default function App() {
  const [isShown, setIsShown] = useState(true);
  return (
    <>
      {isShown && <Stopwatch />}
      <p>
        <button onClick={() => setIsShown(!isShown)}>{isShown ? "Hide" : "Show"}</button>
      </p>
    </>
  );
}
```
```css
body { font-family: sans-serif; padding: 24px; }
#seconds { font-size: 3rem; margin: 0; }
```

## Setup
```js
stopClock();
```

## Solution
```js
import { useEffect, useState } from "react";

export function Stopwatch() {
  const [seconds, setSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(() => setSeconds((seconds) => seconds + 1), 1000);
    return () => clearInterval(timer);
  }, [isRunning]);

  const reset = () => {
    setSeconds(0);
    setIsRunning(false);
  };

  return (
    <>
      <p id="seconds">{seconds}</p>
      <button onClick={() => setIsRunning(!isRunning)}>{isRunning ? "Stop" : "Start"}</button>
      <button onClick={reset}>Reset</button>
    </>
  );
}

export default function App() {
  const [isShown, setIsShown] = useState(true);
  return (
    <>
      {isShown && <Stopwatch />}
      <p>
        <button onClick={() => setIsShown(!isShown)}>{isShown ? "Hide" : "Show"}</button>
      </p>
    </>
  );
}
```

## Tests
### Counts up
```js
await wait(2000);
equal($("#seconds").textContent, "0", "Before the start");
await click(find("button", "Start"));
await wait(5000);
equal($("#seconds").textContent, "5", "After 5 seconds");
```
### Stops, and goes on from there
```js
await click(find("button", "Start"));
await wait(3000);
await click(find("button", "Stop"));
await wait(10000);
equal($("#seconds").textContent, "3", "While it is stopped");
await click(find("button", "Start"));
await wait(2000);
equal($("#seconds").textContent, "5", "2 seconds after the second start");
```
### Reset stops it at 0
```js
await click(find("button", "Start"));
await wait(3000);
await click(find("button", "Reset"));
equal($("#seconds").textContent, "0", "After Reset");
await wait(3000);
equal($("#seconds").textContent, "0", "3 seconds after Reset");
find("button", "Start");
```
### Nothing runs on
```js
await click(find("button", "Start"));
await wait(1000);
equal(timersLeft(), 1, "How many timers run");
await click(find("button", "Stop"));
equal(timersLeft(), 0, "How many timers run after Stop");
await click(find("button", "Start"));
await click(find("button", "Hide"));
equal(timersLeft(), 0, "How many timers run after the stopwatch has left the page");
```

## Traps
### Nobody clears the timer when it leaves the page
```js
import { useRef, useState } from "react";
export function Stopwatch() {
  const [seconds, setSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const timer = useRef();
  const stop = () => { clearInterval(timer.current); setIsRunning(false); };
  const start = () => { timer.current = setInterval(() => setSeconds((s) => s + 1), 1000); setIsRunning(true); };
  return (
    <>
      <p id="seconds">{seconds}</p>
      <button onClick={isRunning ? stop : start}>{isRunning ? "Stop" : "Start"}</button>
      <button onClick={() => { stop(); setSeconds(0); }}>Reset</button>
    </>
  );
}
export default function App() {
  const [isShown, setIsShown] = useState(true);
  return <>{isShown && <Stopwatch />}<button onClick={() => setIsShown(!isShown)}>{isShown ? "Hide" : "Show"}</button></>;
}
```

## Explanation
The function in `setInterval` was made when `seconds` was 0, and it sees that 0 forever. So it sets 0 + 1 each second. This is a *stale closure*. `setSeconds((seconds) => seconds + 1)` asks React for the newest value instead.

An effect that starts something has to return what stops it. React calls that before the effect runs again, and when the component goes away.

With `seconds` in the list of dependencies, it would work, too, but each second would end one timer and start another. And a real stopwatch would keep the time of its start, as in "A Countdown That Stays Right".

# Keys That Belong to the Row
medium | Frontend, React | react
Somebody writes a note for Bo. Then a new guest is added at the top, and the note is suddenly next to somebody else. Repair the list.

- A note stays with its guest when guests are added or removed, or the order changes.
- What was typed also survives "Sort by name".
- Two guests may have the same name.

## Files
```js
import { useState } from "react";

let nextId = 4;

function Guest({ name, onRemove }) {
  const [note, setNote] = useState("");
  return (
    <li>
      <span className="name">{name}</span>
      <input aria-label={`Note for ${name}`} value={note} onChange={(event) => setNote(event.target.value)} />
      <button onClick={onRemove}>Remove {name}</button>
    </li>
  );
}

export default function App() {
  const [guests, setGuests] = useState([
    { id: 1, name: "Cleo" },
    { id: 2, name: "Bo" },
    { id: 3, name: "Ann" },
  ]);
  return (
    <>
      <button onClick={() => setGuests([{ id: nextId++, name: "Bo" }, ...guests])}>Add a guest</button>
      <button onClick={() => setGuests(guests.sort((a, b) => a.name.localeCompare(b.name)))}>Sort by name</button>
      <ul>
        {guests.map((guest, i) => (
          <Guest key={i} name={guest.name} onRemove={() => setGuests(guests.filter((_, other) => other !== i))} />
        ))}
      </ul>
    </>
  );
}
```
```css
body { font-family: sans-serif; padding: 24px; }
li { display: flex; gap: 8px; margin: 8px 0; }
.name { width: 60px; }
```

## Solution
```js
import { useState } from "react";

let nextId = 4;

function Guest({ name, onRemove }) {
  const [note, setNote] = useState("");
  return (
    <li>
      <span className="name">{name}</span>
      <input aria-label={`Note for ${name}`} value={note} onChange={(event) => setNote(event.target.value)} />
      <button onClick={onRemove}>Remove {name}</button>
    </li>
  );
}

export default function App() {
  const [guests, setGuests] = useState([
    { id: 1, name: "Cleo" },
    { id: 2, name: "Bo" },
    { id: 3, name: "Ann" },
  ]);
  return (
    <>
      <button onClick={() => setGuests([{ id: nextId++, name: "Bo" }, ...guests])}>Add a guest</button>
      <button onClick={() => setGuests([...guests].sort((a, b) => a.name.localeCompare(b.name)))}>Sort by name</button>
      <ul>
        {guests.map((guest) => (
          <Guest key={guest.id} name={guest.name} onRemove={() => setGuests(guests.filter(({ id }) => id !== guest.id))} />
        ))}
      </ul>
    </>
  );
}
```

## Tests
### A note stays when somebody is added at the top
```js
const rows = () => $$("li").map((row) => [row.querySelector(".name").textContent, row.querySelector("input").value]);
await type(field("Note for Ann"), "vegan");
await click(find("button", "Add a guest"));
equal(rows(), [["Bo", ""], ["Cleo", ""], ["Bo", ""], ["Ann", "vegan"]], "The list");
```
### A note goes with its guest
```js
const rows = () => $$("li").map((row) => [row.querySelector(".name").textContent, row.querySelector("input").value]);
await type(field("Note for Cleo"), "late");
await type(field("Note for Ann"), "vegan");
await click(find("button", "Remove Cleo"));
equal(rows(), [["Bo", ""], ["Ann", "vegan"]], "The list without Cleo");
```
### Sorts by name, with the notes
```js
const rows = () => $$("li").map((row) => [row.querySelector(".name").textContent, row.querySelector("input").value]);
await type(field("Note for Cleo"), "late");
await click(find("button", "Sort by name"));
equal(rows(), [["Ann", ""], ["Bo", ""], ["Cleo", "late"]], "The sorted list");
```
### Tells two guests with one name apart
```js
const rows = () => $$("li").map((row) => [row.querySelector(".name").textContent, row.querySelector("input").value]);
await click(find("button", "Add a guest"));
await type($$("li input")[2], "old friend");
await click($$("li button")[0]);
equal(rows(), [["Cleo", ""], ["Bo", "old friend"], ["Ann", ""]], "The list without the new Bo");
```

## Traps
### The name as the key
```js
import { useState } from "react";
let nextId = 4;
function Guest({ name, onRemove }) {
  const [note, setNote] = useState("");
  return <li><span className="name">{name}</span><input aria-label={`Note for ${name}`} value={note} onChange={(event) => setNote(event.target.value)} /><button onClick={onRemove}>Remove {name}</button></li>;
}
export default function App() {
  const [guests, setGuests] = useState([{ id: 1, name: "Cleo" }, { id: 2, name: "Bo" }, { id: 3, name: "Ann" }]);
  return (
    <>
      <button onClick={() => setGuests([{ id: nextId++, name: "Bo" }, ...guests])}>Add a guest</button>
      <button onClick={() => setGuests([...guests].sort((a, b) => a.name.localeCompare(b.name)))}>Sort by name</button>
      <ul>{guests.map((guest) => <Guest key={guest.name} name={guest.name} onRemove={() => setGuests(guests.filter((other) => other !== guest))} />)}</ul>
    </>
  );
}
```
### A new key each time
```js
import { useState } from "react";
let nextId = 4;
function Guest({ name, onRemove }) {
  const [note, setNote] = useState("");
  return <li><span className="name">{name}</span><input aria-label={`Note for ${name}`} value={note} onChange={(event) => setNote(event.target.value)} /><button onClick={onRemove}>Remove {name}</button></li>;
}
export default function App() {
  const [guests, setGuests] = useState([{ id: 1, name: "Cleo" }, { id: 2, name: "Bo" }, { id: 3, name: "Ann" }]);
  return (
    <>
      <button onClick={() => setGuests([{ id: nextId++, name: "Bo" }, ...guests])}>Add a guest</button>
      <button onClick={() => setGuests([...guests].sort((a, b) => a.name.localeCompare(b.name)))}>Sort by name</button>
      <ul>{guests.map((guest) => <Guest key={Math.random()} name={guest.name} onRemove={() => setGuests(guests.filter((other) => other !== guest))} />)}</ul>
    </>
  );
}
```

## Explanation
React keeps the state of a component by its *place* in the tree and its `key`. With the index as the key, "the third row" keeps its note, whoever stands there now. With the id, "the guest with id 3" keeps it. `Math.random()` is a new key each time, so every row is thrown away and made again, with an empty note.

An index is fine for a list that never changes its order and only grows at the end.

There was a second mistake: `guests.sort()` sorts the array that React has and returns the very same one. So React draws nothing. Copy first, or use `toSorted`.

# Loading, Failed, Here It Is
medium | Frontend, React, Networking | react
`User` shows a user from the server. It only thinks of the case in which all goes well. Handle the others.

- While it loads, it says "Loading…". After that, it shows the name as a heading.
- If the request fails or the server answers with an error, it says "Could not load the user" and has a button "Try again".
- If `id` changes, it loads the new user. Until the answer is there, the old name can't be seen.
- An answer for an old `id` never replaces a newer one, and its request is cancelled.

The address is `/users/<id>`, and the answer `{ "name": "…" }`.

## Files
```js
import { useEffect, useState } from "react";

export function User({ id }) {
  const [user, setUser] = useState(null);

  useEffect(() => {
    fetch(`/users/${id}`)
      .then((response) => response.json())
      .then(setUser);
  }, []);

  return <h2>{user.name}</h2>;
}

export default function App() {
  const [id, setId] = useState(1);
  return (
    <>
      <button onClick={() => setId(1)}>Ann</button>
      <button onClick={() => setId(2)}>Bo</button>
      <User id={id} />
    </>
  );
}
```
```css
body { font-family: sans-serif; padding: 24px; }
```

## Setup
```js
stopClock();
window.broken = new Set();
const NAMES = { 1: "Ann", 2: "Bo" };
serve(({ url }) => {
  const id = url.split("/").at(-1);
  const delay = id === "1" ? 500 : 100;
  if (window.broken.has("network")) return { isDown: true, delay };
  if (window.broken.has(id)) return { status: 500, body: { error: "Out of order" }, delay };
  return { body: { name: NAMES[id] }, delay };
});
```

## Solution
```js
import { useEffect, useState } from "react";

export function User({ id }) {
  // What is known, and about whom
  const [state, setState] = useState({});
  const [tries, setTries] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState({});
    (async () => {
      try {
        const response = await fetch(`/users/${id}`, { signal: controller.signal });
        if (!response.ok) throw new Error(`The server says ${response.status}`);
        const user = await response.json();
        if (!controller.signal.aborted) setState({ id, user });
      } catch {
        if (!controller.signal.aborted) setState({ id, hasFailed: true });
      }
    })();
    return () => controller.abort();
  }, [id, tries]);

  // Right after a new id, the state is still about the old one
  const { user, hasFailed } = state.id === id ? state : {};
  if (hasFailed) {
    return (
      <div role="alert">
        <p>Could not load the user</p>
        <button onClick={() => setTries(tries + 1)}>Try again</button>
      </div>
    );
  }
  if (!user) return <p>Loading…</p>;
  return <h2>{user.name}</h2>;
}

export default function App() {
  const [id, setId] = useState(1);
  return (
    <>
      <button onClick={() => setId(1)}>Ann</button>
      <button onClick={() => setId(2)}>Bo</button>
      <User id={id} />
    </>
  );
}
```

## Tests
### Says that it loads, and then shows the name
```js
ok(sees("Loading…"), "At first, it should say \"Loading…\"");
await wait(500);
find("heading", "Ann");
ok(!sees("Loading…"), "\"Loading…\" should be gone");
equal(requests.length, 1, "How many requests there were");
```
### Loads the next user, without the old name
```js
await wait(500);
await click(find("button", "Bo"));
ok(sees("Loading…") && all("heading").length === 0, "While Bo loads, it should say \"Loading…\" and not show Ann");
await wait(100);
find("heading", "Bo");
equal(requests.map(({ url }) => url), ["/users/1", "/users/2"], "The requests");
```
### An old answer doesn't come through
```js
await wait(100);
await click(find("button", "Bo"));
equal(requests[0].isAborted, true, "Whether the request for Ann was cancelled");
ok(!sees("Could not load"), "A cancelled request isn't a failure");
await wait(1000);
find("heading", "Bo");
```
### Says if it failed, and tries again
```js
broken.add("2");
await click(find("button", "Bo"));
await wait(100);
ok(sees("Could not load the user"), "After an answer with the status 500, it should say so");
broken.clear();
await click(find("button", "Try again"));
ok(sees("Loading…") && !sees("Could not load"), "While it tries again, it should say \"Loading…\"");
await wait(100);
find("heading", "Bo");
```
### Notices that there is no connection
```js
broken.add("network");
await click(find("button", "Bo"));
await wait(100);
ok(sees("Could not load the user"), "Without a connection, it should say that it failed");
```

## Traps
### Doesn't look at the status
```js
import { useEffect, useState } from "react";
export function User({ id }) {
  const [user, setUser] = useState();
  const [error, setError] = useState();
  const [tries, setTries] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setUser(); setError();
    fetch(`/users/${id}`, { signal: controller.signal }).then((r) => r.json()).then(setUser).catch((e) => e.name !== "AbortError" && setError(e));
    return () => controller.abort();
  }, [id, tries]);
  if (error) return <>Could not load the user <button onClick={() => setTries(tries + 1)}>Try again</button></>;
  return user ? <h2>{user.name}</h2> : "Loading…";
}
export default function App() {
  const [id, setId] = useState(1);
  return <><button onClick={() => setId(1)}>Ann</button><button onClick={() => setId(2)}>Bo</button><User id={id} /></>;
}
```
### Shows the old name while the next one loads
```js
import { useEffect, useState } from "react";
export function User({ id }) {
  const [user, setUser] = useState();
  const [error, setError] = useState();
  const [tries, setTries] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError();
    fetch(`/users/${id}`, { signal: controller.signal }).then((r) => { if (!r.ok) throw new Error(); return r.json(); }).then(setUser).catch((e) => e.name !== "AbortError" && setError(e));
    return () => controller.abort();
  }, [id, tries]);
  if (error) return <>Could not load the user <button onClick={() => setTries(tries + 1)}>Try again</button></>;
  return user ? <h2>{user.name}</h2> : "Loading…";
}
export default function App() {
  const [id, setId] = useState(1);
  return <><button onClick={() => setId(1)}>Ann</button><button onClick={() => setId(2)}>Bo</button><User id={id} /></>;
}
```

## Explanation
Anything that comes from a server has at least three states: on its way, failed, and there. Pages that forget one show an empty screen exactly when something is wrong already.

The function that the effect returns runs before the next one starts. Aborting there cancels the old request and marks it, so a late answer is thrown away.

There is a quiet trap: effects run *after* drawing. Right after a new `id`, the component draws once with the old user. Keeping the `id` next to the answer makes that impossible.

In a real app, use a library such as TanStack Query. It does all of this, and keeps answers for the next time.

# A Table With Pages
medium | Frontend, React, State | react
Show `PEOPLE` in a table, 5 on a page.

- A click on the button "Name" or "Age" in the head sorts by it, smallest first. A second click on the same one turns the order around. At the start, it is sorted by name.
- The `<th>` of the sorted column has `aria-sort` with "ascending" or "descending".
- "Filter" shows only people whose name contains the text. Capital letters don't matter.
- "Previous" and "Next" turn the pages, and are disabled at the ends. Between them, it says "Page 1 of 3".
- After a new order or another filter, page 1 is shown. If nobody fits, it says "Nobody found", and there are no pages.

Each person has an `id`, a `name` and an `age`.

## Files
```js
import { useState } from "react";

export default function App() {
  return (
    <table>
      <thead>
        <tr>
          <th scope="col">Name</th>
          <th scope="col">Age</th>
        </tr>
      </thead>
      <tbody>
        {PEOPLE.map(({ id, name, age }) => (
          <tr key={id}>
            <td>{name}</td>
            <td>{age}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
```
```css
body { font-family: sans-serif; padding: 24px; }
table { margin: 16px 0; border-collapse: collapse; }
th, td { padding: 6px 16px 6px 0; text-align: left; }
```

## Setup
```js
window.PEOPLE = [["Mia", 34], ["Ann", 9], ["Zoe", 101], ["Bo", 27], ["Ian", 27], ["Cleo", 52], ["Jan", 8], ["Dana", 41], ["Eve", 19], ["Liam", 63], ["Hanna", 30], ["Gus", 12]].map(([name, age], i) => ({ id: i + 1, name, age }));
```

## Solution
```js
import { useState } from "react";

const PER_PAGE = 5;
const COLUMNS = [
  { key: "name", title: "Name", compare: (a, b) => a.name.localeCompare(b.name) },
  { key: "age", title: "Age", compare: (a, b) => a.age - b.age },
];

export default function App() {
  const [filter, setFilter] = useState("");
  const [sort, setSort] = useState({ key: "name", isDown: false });
  const [page, setPage] = useState(1);

  const found = PEOPLE.filter(({ name }) => name.toLowerCase().includes(filter.trim().toLowerCase()));
  const { compare } = COLUMNS.find(({ key }) => key === sort.key);
  const sorted = [...found].sort((a, b) => (sort.isDown ? compare(b, a) : compare(a, b)));
  const pages = Math.ceil(sorted.length / PER_PAGE);
  const rows = sorted.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const sortBy = (key) => {
    setSort({ key, isDown: sort.key === key && !sort.isDown });
    setPage(1);
  };

  return (
    <>
      <label>
        Filter{" "}
        <input
          value={filter}
          onChange={(event) => {
            setFilter(event.target.value);
            setPage(1);
          }}
        />
      </label>
      {rows.length === 0 ? (
        <p>Nobody found</p>
      ) : (
        <>
          <table>
            <thead>
              <tr>
                {COLUMNS.map(({ key, title }) => (
                  <th key={key} scope="col" aria-sort={sort.key === key ? (sort.isDown ? "descending" : "ascending") : undefined}>
                    <button onClick={() => sortBy(key)}>{title}</button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ id, name, age }) => (
                <tr key={id}>
                  <td>{name}</td>
                  <td>{age}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button> Page {page} of {pages}{" "}
          <button disabled={page === pages} onClick={() => setPage(page + 1)}>Next</button>
        </>
      )}
    </>
  );
}
```

## Tests
### Starts with the first five names
```js
const names = () => $$("tbody tr").map((row) => row.cells[0].textContent);
equal(names(), ["Ann", "Bo", "Cleo", "Dana", "Eve"], "The first page");
ok(sees("Page 1 of 3"), "It should say \"Page 1 of 3\"");
equal($$("th").map((cell) => cell.getAttribute("aria-sort")), ["ascending", null], "aria-sort");
```
### Turns the pages
```js
const names = () => $$("tbody tr").map((row) => row.cells[0].textContent);
ok(find("button", "Previous").disabled, "On page 1, \"Previous\" has to be disabled");
await click(find("button", "Next"));
equal(names(), ["Gus", "Hanna", "Ian", "Jan", "Liam"], "The second page");
await click(find("button", "Next"));
equal(names(), ["Mia", "Zoe"], "The third page");
ok(find("button", "Next").disabled, "On page 3, \"Next\" has to be disabled");
await click(find("button", "Previous"));
ok(sees("Page 2 of 3"), "It should say \"Page 2 of 3\"");
```
### Sorts by age as a number, both ways
```js
const ages = () => $$("tbody tr").map((row) => Number(row.cells[1].textContent));
await click(find("button", "Next"));
await click(find("button", "Age"));
equal(ages(), [8, 9, 12, 19, 27], "The first page by age");
equal($$("th").map((cell) => cell.getAttribute("aria-sort")), [null, "ascending"], "aria-sort");
await click(find("button", "Age"));
equal(ages(), [101, 63, 52, 41, 34], "The first page by age, turned around");
equal($$("th").map((cell) => cell.getAttribute("aria-sort")), [null, "descending"], "aria-sort");
await click(find("button", "Name"));
equal($$("th").map((cell) => cell.getAttribute("aria-sort")), ["ascending", null], "aria-sort after a click on Name");
```
### Filters, and goes back to page 1
```js
const names = () => $$("tbody tr").map((row) => row.cells[0].textContent);
await click(find("button", "Next"));
await click(find("button", "Next"));
await type(field("Filter"), "AN");
equal(names(), ["Ann", "Dana", "Hanna", "Ian", "Jan"], "Names with \"an\"");
ok(sees("Page 1 of 1") && find("button", "Next").disabled, "There should be only one page");
```
### Says if nobody was found
```js
await type(field("Filter"), "xy");
ok(sees("Nobody found"), "It should say \"Nobody found\"");
ok(!sees("Page"), "There are no pages");
await fill(field("Filter"), "");
equal($$("tbody tr").length, 5, "How many rows there are without a filter");
```

## Traps
### Stays on a page that is gone
```js
import { useState } from "react";
export default function App() {
  const [filter, setFilter] = useState("");
  const [[key, sign], setSort] = useState(["name", 1]);
  const [page, setPage] = useState(1);
  const found = PEOPLE.filter(({ name }) => name.toLowerCase().includes(filter.toLowerCase())).sort((a, b) => (a[key] > b[key] ? sign : -sign));
  const pages = Math.ceil(found.length / 5);
  const head = (name, title) => <th aria-sort={key === name ? (sign > 0 ? "ascending" : "descending") : undefined}><button onClick={() => { setSort([name, key === name ? -sign : 1]); setPage(1); }}>{title}</button></th>;
  return (
    <>
      <label>Filter <input value={filter} onChange={(event) => setFilter(event.target.value)} /></label>
      {!found.length ? <p>Nobody found</p> : <>
        <table><thead><tr>{head("name", "Name")}{head("age", "Age")}</tr></thead>
          <tbody>{found.slice(page * 5 - 5, page * 5).map(({ id, name, age }) => <tr key={id}><td>{name}</td><td>{age}</td></tr>)}</tbody></table>
        <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button> Page {page} of {pages} <button disabled={page === pages} onClick={() => setPage(page + 1)}>Next</button>
      </>}
    </>
  );
}
```
### Sorts only what is on the page
```js
import { useState } from "react";
const SORTED = [...PEOPLE].sort((a, b) => a.name.localeCompare(b.name));
export default function App() {
  const [filter, setFilter] = useState("");
  const [[key, sign], setSort] = useState(["name", 1]);
  const [page, setPage] = useState(1);
  const found = SORTED.filter(({ name }) => name.toLowerCase().includes(filter.toLowerCase()));
  const pages = Math.ceil(found.length / 5);
  const head = (name, title) => <th aria-sort={key === name ? (sign > 0 ? "ascending" : "descending") : undefined}><button onClick={() => { setSort([name, key === name ? -sign : 1]); setPage(1); }}>{title}</button></th>;
  return (
    <>
      <label>Filter <input value={filter} onChange={(event) => { setFilter(event.target.value); setPage(1); }} /></label>
      {!found.length ? <p>Nobody found</p> : <>
        <table><thead><tr>{head("name", "Name")}{head("age", "Age")}</tr></thead>
          <tbody>{found.slice(page * 5 - 5, page * 5).sort((a, b) => (a[key] > b[key] ? sign : -sign)).map(({ id, name, age }) => <tr key={id}><td>{name}</td><td>{age}</td></tr>)}</tbody></table>
        <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button> Page {page} of {pages} <button disabled={page === pages} onClick={() => setPage(page + 1)}>Next</button>
      </>}
    </>
  );
}
```

## Explanation
Four things are state: the filter, the column, the direction and the page. The rows follow from them in a fixed order: filter, sort, cut out a page. Any other order gives wrong pages.

The page depends on the rest in one way: after another filter, page 3 may not exist. So whatever changes the rows sets the page back to 1, in the same event. An effect that does it afterwards would draw an empty page first.

`sort` without a function compares texts, where "101" comes before "9". And it changes the array it is called on, so copy before you sort something that isn't yours.

# A Form in Three Steps
medium | Frontend, React, Forms, State | react
Signing up takes three steps: "Name", "Address" and "Check". The steps have to work together.

- "Next" goes to the next step, and "Back" to the one before. The first step has no "Back".
- With an empty field, "Next" stays there and says "Please fill this in". Spaces alone don't count.
- Whoever goes back finds what they have typed.
- The last step shows both, and "Send" calls `send({ name, address })` once, without spaces at the ends. Then the page says "Thank you".
- After each step, the focus is on the heading of the new one, so that screen readers start there. When the page opens, nothing takes the focus.

Enter works like "Next".

## Files
```js
import { useState } from "react";

export default function App() {
  return (
    <form>
      <h2>Name</h2>
      <label>
        Your name <input />
      </label>
      <button>Next</button>
    </form>
  );
}
```
```css
body { font-family: sans-serif; padding: 24px; }
h2:focus { outline: none; }
button { margin: 16px 8px 0 0; }
.error { color: #b00020; }
```

## Setup
```js
window.sentForms = [];
window.send = (form) => void sentForms.push(form);
```

## Solution
```js
import { useEffect, useRef, useState } from "react";

const STEPS = [
  { title: "Name", field: "name", label: "Your name" },
  { title: "Address", field: "address", label: "Your address" },
  { title: "Check" },
];

export default function App() {
  const [values, setValues] = useState({ name: "", address: "" });
  const [step, setStep] = useState(0);
  const [hasError, setHasError] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const heading = useRef(null);
  const hasMoved = useRef(false);

  useEffect(() => {
    if (hasMoved.current) heading.current?.focus();
  }, [step]);

  const go = (step) => {
    hasMoved.current = true;
    setHasError(false);
    setStep(step);
  };

  const { title, field, label } = STEPS[step];
  const submit = (event) => {
    event.preventDefault();
    if (!field) {
      send({ name: values.name.trim(), address: values.address.trim() });
      setIsSent(true);
    } else if (values[field].trim()) go(step + 1);
    else setHasError(true);
  };

  if (isSent) return <p role="status">Thank you</p>;
  return (
    <form onSubmit={submit} noValidate>
      <h2 ref={heading} tabIndex={-1}>{title}</h2>
      {field ? (
        <>
          <label>
            {label}{" "}
            <input
              value={values[field]}
              aria-invalid={hasError}
              aria-describedby={hasError ? "error" : undefined}
              onChange={(event) => setValues({ ...values, [field]: event.target.value })}
            />
          </label>
          {hasError && <p id="error" className="error">Please fill this in</p>}
        </>
      ) : (
        <dl>
          <dt>Name</dt>
          <dd>{values.name}</dd>
          <dt>Address</dt>
          <dd>{values.address}</dd>
        </dl>
      )}
      {step > 0 && <button type="button" onClick={() => go(step - 1)}>Back</button>}
      <button>{field ? "Next" : "Send"}</button>
    </form>
  );
}
```

## Tests
### Goes through to the end
```js
await type(field("Your name"), " Ann ");
await click(find("button", "Next"));
find("heading", "Address");
await type(field("Your address"), "Main Street 1");
await click(find("button", "Next"));
find("heading", "Check");
ok(sees("Ann") && sees("Main Street 1"), "The last step has to show what was typed");
equal(sentForms, [], "What was sent before \"Send\"");
await click(find("button", "Send"));
equal(sentForms, [{ name: "Ann", address: "Main Street 1" }], "What was sent");
ok(sees("Thank you"), "It should say \"Thank you\"");
equal(timesSent(), 0, "How often the page would have loaded again");
```
### Stops at an empty field
```js
ok(!sees("Please fill this in"), "There is no error before somebody did something");
await click(find("button", "Next"));
ok(sees("Please fill this in"), "It should say \"Please fill this in\"");
await type(field("Your name"), "  ");
await press("Enter");
find("heading", "Name");
await type(field("Your name"), "Bo");
await press("Enter");
find("heading", "Address");
ok(!sees("Please fill this in"), "The next step starts without an error");
```
### Back finds what was typed
```js
equal(all("button").map(nameOf), ["Next"], "The buttons of the first step");
await type(field("Your name"), "Ann");
await press("Enter");
await type(field("Your address"), "Main");
await click(find("button", "Back"));
equal(field("Your name").value, "Ann", "The name after going back");
await click(find("button", "Next"));
equal(field("Your address").value, "Main", "The address after coming back, although it wasn't finished");
```
### The focus goes to the new heading
```js
ok(document.activeElement === document.body, "When the page opens, nothing should take the focus");
await type(field("Your name"), "Ann");
await click(find("button", "Next"));
ok(document.activeElement === find("heading", "Address"), "After \"Next\", the heading should have the focus");
await click(find("button", "Back"));
ok(document.activeElement === find("heading", "Name"), "After \"Back\", the heading should have the focus");
```

## Traps
### Each step keeps its own text
```js
import { useEffect, useRef, useState } from "react";
function Step({ title, label, onNext, onBack, hasMoved }) {
  const [text, setText] = useState("");
  const [hasError, setHasError] = useState(false);
  const heading = useRef();
  useEffect(() => { if (hasMoved) heading.current.focus(); }, []);
  return (
    <form onSubmit={(event) => { event.preventDefault(); if (text.trim()) onNext(text.trim()); else setHasError(true); }}>
      <h2 ref={heading} tabIndex={-1}>{title}</h2>
      <label>{label} <input value={text} onChange={(event) => setText(event.target.value)} /></label>
      {hasError && <p>Please fill this in</p>}
      {onBack && <button type="button" onClick={onBack}>Back</button>}
      <button>Next</button>
    </form>
  );
}
export default function App() {
  const [[step, hasMoved], setStep] = useState([0, false]);
  const [name, setName] = useState();
  const [address, setAddress] = useState();
  const go = (step) => setStep([step, true]);
  if (step === 0) return <Step key={0} title="Name" label="Your name" hasMoved={hasMoved} onNext={(text) => { setName(text); go(1); }} />;
  if (step === 1) return <Step key={1} title="Address" label="Your address" hasMoved onBack={() => go(0)} onNext={(text) => { setAddress(text); go(2); }} />;
  if (step === 3) return "Thank you";
  return <><h2>Check</h2><p>{name}</p><p>{address}</p><button onClick={() => go(1)}>Back</button><button onClick={() => { send({ name, address }); go(3); }}>Send</button></>;
}
```
### "Back" is a submit button, too
```js
import { useEffect, useRef, useState } from "react";
const STEPS = [["Name", "name"], ["Address", "address"], ["Check"]];
export default function App() {
  const [values, setValues] = useState({ name: "", address: "" });
  const [step, setStep] = useState(0);
  const [hasError, setHasError] = useState(false);
  const heading = useRef();
  const last = useRef(0);
  useEffect(() => { if (last.current !== step) heading.current?.focus(); last.current = step; }, [step]);
  if (step === 3) return "Thank you";
  const [title, field] = STEPS[step];
  return (
    <form onSubmit={(event) => {
      event.preventDefault();
      if (field && !values[field].trim()) return setHasError(true);
      if (!field) send({ name: values.name.trim(), address: values.address.trim() });
      setHasError(false);
      setStep(step + 1);
    }}>
      <h2 ref={heading} tabIndex={-1}>{title}</h2>
      {field ? <label>Your {field} <input value={values[field]} onChange={(event) => setValues({ ...values, [field]: event.target.value })} /></label> : <p>{values.name}, {values.address}</p>}
      {hasError && <p>Please fill this in</p>}
      {step > 0 && <button onClick={() => setStep(step - 1)}>Back</button>}
      <button>{field ? "Next" : "Send"}</button>
    </form>
  );
}
```

## Explanation
What has to outlive a step can't live in the step. When a component leaves the page, its state is gone. So the values are kept in the component that stays, which is called *lifting state up*.

`Back` needs `type="button"`. Otherwise it sends the form as well, and because Enter uses the first submit button, Enter would go back.

When a step is replaced, the button that had the focus disappears, and the focus falls back to the start of the page. Moving it to the heading tells people with a screen reader where they are now. `tabIndex={-1}` lets code focus the heading without making it a stop for Tab.

# A Room to Talk In
medium | Frontend, React, Hooks | react
`Room` connects to a chat room. Connections are never closed, and messages show up twice. Repair the effect.

- There is always one connection: to the room that is chosen. It is closed when another room is chosen, or the chat leaves the page.
- Another room starts with an empty list of messages.
- Switching "Loud" on or off must not connect again. While it is on, each new message calls `beep()`.

`connect(room, onMessage)` opens a connection, calls `onMessage(text)` for each message, and returns a function that closes it.

## Files
```js
import { useEffect, useState } from "react";

export function Room({ name, isLoud }) {
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    connect(name, (text) => {
      setMessages([...messages, text]);
      if (isLoud) beep();
    });
  });

  return (
    <ul aria-label={`Messages in ${name}`}>
      {messages.map((text, i) => (
        <li key={i}>{text}</li>
      ))}
    </ul>
  );
}

export default function App() {
  const [room, setRoom] = useState("Tea");
  const [isLoud, setIsLoud] = useState(false);
  return (
    <>
      <label>
        <input type="checkbox" checked={isLoud} onChange={(event) => setIsLoud(event.target.checked)} /> Loud
      </label>
      {["Tea", "Coffee", "Nowhere"].map((name) => (
        <button key={name} onClick={() => setRoom(name)}>{name}</button>
      ))}
      {room !== "Nowhere" && <Room name={room} isLoud={isLoud} />}
    </>
  );
}
```
```css
body { font-family: sans-serif; padding: 24px; }
button { margin-left: 8px; }
```

## Setup
```js
window.opened = [];
window.connections = new Set();
window.beeps = 0;
window.beep = () => void window.beeps++;
window.connect = (room, onMessage) => {
  const connection = { room, onMessage };
  window.opened.push(room);
  window.connections.add(connection);
  return () => void window.connections.delete(connection);
};
window.say = (text) => window.connections.forEach(({ onMessage }) => onMessage(text));
```

## Solution
```js
import { useEffect, useRef, useState } from "react";

export function Room({ name, isLoud }) {
  const [messages, setMessages] = useState([]);

  // The connection asks for it when a message comes, and isn't opened again for it
  const loud = useRef(isLoud);
  useEffect(() => {
    loud.current = isLoud;
  }, [isLoud]);

  useEffect(
    () =>
      connect(name, (text) => {
        setMessages((messages) => [...messages, text]);
        if (loud.current) beep();
      }),
    [name],
  );

  return (
    <ul aria-label={`Messages in ${name}`}>
      {messages.map((text, i) => (
        <li key={i}>{text}</li>
      ))}
    </ul>
  );
}

export default function App() {
  const [room, setRoom] = useState("Tea");
  const [isLoud, setIsLoud] = useState(false);
  return (
    <>
      <label>
        <input type="checkbox" checked={isLoud} onChange={(event) => setIsLoud(event.target.checked)} /> Loud
      </label>
      {["Tea", "Coffee", "Nowhere"].map((name) => (
        <button key={name} onClick={() => setRoom(name)}>{name}</button>
      ))}
      {/* The key makes another room start with its own, empty state */}
      {room !== "Nowhere" && <Room key={room} name={room} isLoud={isLoud} />}
    </>
  );
}
```

## Tests
### Shows each message once
```js
for (const text of ["Hi", "Hello", "Hi"]) {
  say(text);
  await wait(10);
}
equal(all("listitem").map((item) => item.textContent), ["Hi", "Hello", "Hi"], "The messages");
equal(opened, ["Tea"], "The connections that were opened");
```
### Messages that come at the same time all arrive
```js
say("One");
say("Two");
await wait(10);
equal(all("listitem").map((item) => item.textContent), ["One", "Two"], "The messages");
```
### Has one connection, to the chosen room
```js
say("Tea time");
await wait(10);
await click(find("button", "Coffee"));
equal([...connections].map(({ room }) => room), ["Coffee"], "The open connections");
equal(all("listitem").length, 0, "How many messages the new room starts with");
await click(find("button", "Nowhere"));
equal(connections.size, 0, "How many connections are open after the chat left the page");
```
### "Loud" doesn't connect again
```js
say("Quiet");
await wait(10);
equal(window.beeps, 0, "How often it has beeped");
await click(field("Loud"));
say("Loud");
await wait(10);
equal(window.beeps, 1, "How often it has beeped after one loud message");
equal(opened, ["Tea"], "The connections that were opened");
equal(all("listitem").length, 2, "How many messages there are");
await click(field("Loud"));
say("Quiet again");
await wait(10);
equal(window.beeps, 1, "How often it has beeped after switching it off");
```

## Traps
### Connects again for "Loud"
```js
import { useEffect, useState } from "react";
export function Room({ name, isLoud }) {
  const [messages, setMessages] = useState([]);
  useEffect(() => connect(name, (text) => { setMessages((old) => [...old, text]); if (isLoud) beep(); }), [name, isLoud]);
  return <ul>{messages.map((text, i) => <li key={i}>{text}</li>)}</ul>;
}
export default function App() {
  const [room, setRoom] = useState("Tea");
  const [isLoud, setIsLoud] = useState(false);
  return <><label><input type="checkbox" checked={isLoud} onChange={() => setIsLoud(!isLoud)} /> Loud</label>{["Tea", "Coffee", "Nowhere"].map((name) => <button key={name} onClick={() => setRoom(name)}>{name}</button>)}{room !== "Nowhere" && <Room key={room} name={room} isLoud={isLoud} />}</>;
}
```
### Leaves "Loud" out of the list, and never hears of it
```js
import { useEffect, useState } from "react";
export function Room({ name, isLoud }) {
  const [messages, setMessages] = useState([]);
  useEffect(() => { setMessages([]); return connect(name, (text) => { setMessages((old) => [...old, text]); if (isLoud) beep(); }); }, [name]);
  return <ul>{messages.map((text, i) => <li key={i}>{text}</li>)}</ul>;
}
export default function App() {
  const [room, setRoom] = useState("Tea");
  const [isLoud, setIsLoud] = useState(false);
  return <><label><input type="checkbox" checked={isLoud} onChange={() => setIsLoud(!isLoud)} /> Loud</label>{["Tea", "Coffee", "Nowhere"].map((name) => <button key={name} onClick={() => setRoom(name)}>{name}</button>)}{room !== "Nowhere" && <Room name={room} isLoud={isLoud} />}</>;
}
```

## Explanation
An effect without a list runs after *every* drawing, so each message opened another connection. With `[name]`, it runs for each room, and the function it returns closes the old connection first.

`isLoud` is read in the effect, but a change of it is no reason to connect again. A ref holds the newest value without being a reason for anything. Newer versions of React have `useEffectEvent` for this.

`key={room}` tells React that another room is another component. It starts with an empty state, which is simpler than emptying the list in an effect.

# Draw Only What Has Changed
medium | Frontend, React, Performance | react
A list of 200 tasks gets slow: each letter in the field "New task" draws all rows again, and so does each checkbox. Make it fast.

- Typing in the field draws no row.
- A click on a checkbox draws only this row.
- A new task draws only its own row.
- Everything else still works as before.

`countDraw()` in `Row` counts for the tests. It has to stay there, and is called each time a row is drawn.

## Files
```js
import { useState } from "react";

function Row({ task, onToggle }) {
  countDraw();
  return (
    <li>
      <label>
        <input type="checkbox" checked={task.isDone} onChange={() => onToggle(task.id)} /> {task.text}
      </label>
    </li>
  );
}

const START = Array.from({ length: 200 }, (_, i) => ({ id: i + 1, text: `Task ${i + 1}`, isDone: false }));

export default function App() {
  const [tasks, setTasks] = useState(START);
  const [text, setText] = useState("");

  const toggle = (id) => setTasks(tasks.map((task) => ({ ...task, isDone: task.id === id ? !task.isDone : task.isDone })));

  const add = (event) => {
    event.preventDefault();
    setTasks([...tasks, { id: tasks.length + 1, text, isDone: false }]);
    setText("");
  };

  return (
    <>
      <form onSubmit={add}>
        <label>
          New task <input value={text} onChange={(event) => setText(event.target.value)} />
        </label>
        <button>Add</button>
      </form>
      <p id="done">{tasks.filter((task) => task.isDone).length} done</p>
      <ul>
        {tasks.map((task) => (
          <Row key={task.id} task={task} onToggle={toggle} />
        ))}
      </ul>
    </>
  );
}
```
```css
body { font-family: sans-serif; padding: 24px; }
ul { padding: 0; list-style: none; }
```

## Setup
```js
window.draws = 0;
window.countDraw = () => void window.draws++;
```

## Solution
```js
import { memo, useCallback, useState } from "react";

const Row = memo(function Row({ task, onToggle }) {
  countDraw();
  return (
    <li>
      <label>
        <input type="checkbox" checked={task.isDone} onChange={() => onToggle(task.id)} /> {task.text}
      </label>
    </li>
  );
});

const START = Array.from({ length: 200 }, (_, i) => ({ id: i + 1, text: `Task ${i + 1}`, isDone: false }));

export default function App() {
  const [tasks, setTasks] = useState(START);
  const [text, setText] = useState("");

  // The same function each time, and the same object for a task that hasn't changed
  const toggle = useCallback((id) => setTasks((tasks) => tasks.map((task) => (task.id === id ? { ...task, isDone: !task.isDone } : task))), []);

  const add = (event) => {
    event.preventDefault();
    setTasks([...tasks, { id: tasks.length + 1, text, isDone: false }]);
    setText("");
  };

  return (
    <>
      <form onSubmit={add}>
        <label>
          New task <input value={text} onChange={(event) => setText(event.target.value)} />
        </label>
        <button>Add</button>
      </form>
      <p id="done">{tasks.filter((task) => task.isDone).length} done</p>
      <ul>
        {tasks.map((task) => (
          <Row key={task.id} task={task} onToggle={toggle} />
        ))}
      </ul>
    </>
  );
}
```

## Tests
### Typing draws no row
```js
equal(window.draws, 200, "How many rows were drawn at the start");
window.draws = 0;
await type(field("New task"), "abc");
equal(window.draws, 0, "How many rows were drawn while typing");
```
### A checkbox draws one row
```js
window.draws = 0;
await click(field("Task 7"));
equal(window.draws, 1, "How many rows were drawn after a click");
await click(field("Task 150"));
equal(window.draws, 2, "How many rows were drawn after a click on another one");
equal($("#done").textContent, "2 done", "The count");
```
### A new task draws one row
```js
await type(field("New task"), "Last one");
window.draws = 0;
await press("Enter");
equal(window.draws, 1, "How many rows were drawn");
equal($$("li").at(-1).textContent.trim(), "Last one", "The last row");
```
### Everything still works
```js
await click(field("Task 3"));
await click(field("Task 4"));
await click(field("Task 3"));
equal($$("li input").flatMap(({ checked }, i) => (checked ? [i + 1] : [])), [4], "Which tasks are done");
await type(field("New task"), "New");
await press("Enter");
await click(field("New"));
equal($("#done").textContent, "2 done", "The count");
equal(field("New task").value, "", "The field");
```

## Traps
### Only memo
```js
import { memo, useState } from "react";
const Row = memo(({ task, onToggle }) => { countDraw(); return <li><label><input type="checkbox" checked={task.isDone} onChange={() => onToggle(task.id)} /> {task.text}</label></li>; });
const START = Array.from({ length: 200 }, (_, i) => ({ id: i + 1, text: `Task ${i + 1}`, isDone: false }));
export default function App() {
  const [tasks, setTasks] = useState(START);
  const [text, setText] = useState("");
  const toggle = (id) => setTasks(tasks.map((task) => (task.id === id ? { ...task, isDone: !task.isDone } : task)));
  return (
    <>
      <form onSubmit={(event) => { event.preventDefault(); setTasks([...tasks, { id: tasks.length + 1, text, isDone: false }]); setText(""); }}>
        <label>New task <input value={text} onChange={(event) => setText(event.target.value)} /></label><button>Add</button>
      </form>
      <p id="done">{tasks.filter((task) => task.isDone).length} done</p>
      <ul>{tasks.map((task) => <Row key={task.id} task={task} onToggle={toggle} />)}</ul>
    </>
  );
}
```
### Compares only the task, and works with old ones
```js
import { memo, useState } from "react";
const Row = memo(({ task, onToggle }) => { countDraw(); return <li><label><input type="checkbox" checked={task.isDone} onChange={() => onToggle(task.id)} /> {task.text}</label></li>; }, (a, b) => a.task === b.task);
const START = Array.from({ length: 200 }, (_, i) => ({ id: i + 1, text: `Task ${i + 1}`, isDone: false }));
export default function App() {
  const [tasks, setTasks] = useState(START);
  const [text, setText] = useState("");
  const toggle = (id) => setTasks(tasks.map((task) => (task.id === id ? { ...task, isDone: !task.isDone } : task)));
  return (
    <>
      <form onSubmit={(event) => { event.preventDefault(); setTasks([...tasks, { id: tasks.length + 1, text, isDone: false }]); setText(""); }}>
        <label>New task <input value={text} onChange={(event) => setText(event.target.value)} /></label><button>Add</button>
      </form>
      <p id="done">{tasks.filter((task) => task.isDone).length} done</p>
      <ul>{tasks.map((task) => <Row key={task.id} task={task} onToggle={toggle} />)}</ul>
    </>
  );
}
```

## Explanation
When a component is drawn, React draws everything in it, too. `memo` leaves a component out if all of its props are the same as before. *The same* means the very same object or function, not one that looks like it.

So three things are needed: `memo` around the row, a `toggle` that stays the same function, and a `map` that returns the same object for each task that hasn't changed. If one is missing, the other two do nothing.

A comparison of your own in `memo` that skips the function is a trap: rows keep an old `toggle`, which brings back old tasks.

There is another way for the field: put the form into a component of its own, which keeps the text. Then a letter doesn't draw the list at all. Measure before you do any of this: most lists are fast enough.
