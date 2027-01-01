# State: The Hard Part of a Page
Web and mobile
What to store, where it belongs, and why an effect is often the wrong answer.
quiz: the-value-before, why-is-it-drawn-again, is-an-effect-needed, state-or-ref, a-box-that-remembers-nothing
---
In React and its relatives, a page is a function of its state: `page = f(state)`. You don't change the page, you change the state. Nearly every bug is then one of these: stored twice, stored in the wrong place, or read too early.

## Store as little as possible

If you can compute it, don't store it.

```jsx
// Two truths, which will differ one day
const [items, setItems] = useState([]);
const [count, setCount] = useState(0);

// One truth
const count = items.length;
```

## Where does it belong?

| What | Where |
|---|---|
| Is this menu open? | In the component |
| Two components need it | In their closest common parent |
| Filters, page, open tab | In the address, so that links and "back" work |
| Data from a server | In a cache such as TanStack Query |
| Who is logged in, theme | In a context |

Data from a server isn't your state. It's a **copy** that gets old. It needs: loading, error, reload, and "forget it, I have changed something".

## A render is a picture

`count` in a click handler is the value from the picture in which the button was drawn. So `setCount(count + 1)` three times adds one. With `setCount((old) => old + 1)` it's three.

React compares **whether it is the same object**. So never change a list in place. Make a new one.

## Effects

An effect is for connecting with something **outside**: a subscription, a timer, the title of the window. It's not for computing something from state, and not for what follows a click. That belongs into the handler of the click.

If you have one, it needs to clean up after itself:

```jsx
useEffect(() => {
  const connection = connect(room);
  return () => connection.close();
}, [room]);
```

Without the cleanup, you are in two rooms after the first change.

## Race in the search field

"ca" is slower than "cat", and its answer comes last. Now the page shows results for the wrong text. Ignore answers to old questions, or cancel them. A cache that stores answers *by question* solves this without any extra work.

## Keys

`key` tells React who is who. With the index as key, deleting the first row moves the text of each field up by one. Use the id of the thing.
