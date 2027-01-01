# How a Browser Draws
Web and mobile
From HTML to pixels, and why a page stutters.
quiz: what-runs-first, the-page-stands-still, move-it-smoothly, the-largest-thing-on-the-page
---
```mermaid
flowchart LR
  H[HTML] --> D[DOM] --> S[Style: which rule wins?]
  C[CSS] --> S --> L[Layout: where and how large?] --> P[Paint: pixels] --> K[Composite: layers together]
```

If something changes, the browser goes back to where it has to. A new width starts at layout, a new color at paint, and `transform` or `opacity` only at the last step. That's why animations should move things with `transform`, and not with `left`.

## Only one thing at a time

JavaScript, clicks and drawing share one thread. For 60 pictures a second, there are 16 ms for each. A loop that takes 300 ms is 300 ms in which nothing moves and no button answers. So cut long work into pieces, or move it to a worker.

## The event loop

```js
console.log("1");
setTimeout(() => console.log("4"), 0);
Promise.resolve().then(() => console.log("3"));
console.log("2");
```

First runs everything that is there: 1, 2. Then all **microtasks** (promises): 3. Then, perhaps, the page is drawn. Then the next **task** (timers, clicks): 4.

`await` doesn't block. It puts the rest of the function into a microtask for later.

## What slows down the start

1. **CSS** stops drawing until it is there. Keep it small.
2. **Scripts** stop the reading of HTML, unless they have `defer` or `async`. `defer` keeps the order and waits for the HTML.
3. **Pictures** are usually the heaviest. Give them the right size and `loading="lazy"`, but not the one at the top. And always width and height, or the text jumps when they arrive.
4. **Too much JavaScript.** It has to be loaded, read *and* run. Split it by page.

## Three numbers

| Name | Question | Good |
|---|---|---|
| LCP | When is the largest thing there? | up to 2.5 s |
| INP | How fast does it react? | up to 200 ms |
| CLS | How much does it jump? | up to 0.1 |

Measure on real phones of real users. Your computer is not the average.

## A trap with layout

Reading a size (`offsetHeight`) after changing a style forces a layout right now. In a loop of read, write, read, write, that happens each time. Read everything first, then write.
