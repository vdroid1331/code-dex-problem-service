# A Button or a Link?
easy | Frontend, HTML, Accessibility
Something on a page opens the page of a product. Which element fits?
+ `<a href="/products/7">`
- `<button onclick="location = '/products/7'">`
- `<div role="link" onclick="…">`
- `<a onclick="open(7)">`
> What goes somewhere is a link, and what does something is a button. Only a real link with an `href` can be opened in a new tab, copied, found by search engines and reached with Tab.

# What the Doctype Is For
easy | Frontend, HTML
Somebody removes `<!doctype html>` from a page. What happens?
+ The browser uses old layout rules
- The page isn't shown by any browser
- Scripts in it no longer run
- Nothing, it is only a comment
> Without it, browsers use *quirks mode*, which imitates mistakes of the 1990s. Sizes of boxes and tables can then be different.

# Three Ways to Load a Script
medium | Frontend, HTML, Performance
Two scripts in the head need the whole page, and the second one needs the first. How do you load them without holding up the page?
+ Both with `defer`
- Both with `async`
- The first with `async`, the second with `defer`
- Both without an attribute
> `defer` loads next to the page and runs in order, once the HTML is read. `async` runs as soon as a script is there, in any order. Without an attribute, the browser stops reading the page until the script has run.

# What a Screen Reader Reads
easy | Frontend, HTML, Accessibility
A picture is only decoration. What belongs into its tag?
+ `alt=""`
- No `alt` at all
- `alt="decoration"`
- `alt="image"`
> An empty `alt` says "leave me out". If it is missing, many screen readers read the name of the file instead.

# The Order of Headings
easy | Frontend, HTML, Accessibility
An `<h2>` looks too big for a small box. What should you do?
+ Keep it, and make it smaller with CSS
- Use an `<h4>`, since it is smaller
- Use `<b>` with its own line
- Use a `<div>` with a class
> The level says how a page is built, and many people with a screen reader jump from heading to heading. How big it looks is a matter of CSS.

# Pictures for Every Screen
medium | Frontend, HTML, Performance
A page offers one photo in three widths with `srcset="s.jpg 400w, m.jpg 800w, l.jpg 1600w"` and `sizes="100vw"`. A phone is 400 px wide and has 2 pixels per px. Which one does it choose?
+ `m.jpg`
- `s.jpg`
- `l.jpg`
- All three, one after the other
> The place is 400 px wide, and with 2 pixels for each of them, 800 are needed. The browser works this out itself. You only say how wide each file is, and how much space it will get.

# Which Rule Wins?
easy | Frontend, CSS
Which color does `<p id="a" class="b">` get?
`.b { color: red; }` `#a { color: green; }` `p { color: blue; }`
+ Green
- Red
- Blue, since it comes last
- Red and green mixed
> An id counts more than any number of classes, and a class more than any number of elements. The order only matters for rules that count the same.

# How Wide Is the Box?
easy | Frontend, CSS
How many px wide is this box from border to border?
`width: 200px; padding: 20px; border: 5px solid; margin: 10px;`
= 250 px
> By default, `width` is only the content: 200 + 2 · 20 + 2 · 5 = 250. The margin is outside. With `box-sizing: border-box`, it would be 200.

# Two Margins Meet
medium | Frontend, CSS
A paragraph has `margin-bottom: 30px`, and the one below it `margin-top: 20px`. How many px are between them?
= 30 px
> Vertical margins of blocks *collapse*: the bigger one counts, and not the sum. In flexbox and grid, they don't, and there `gap` is the better tool anyway.

# It Stays Behind
medium | Frontend, CSS
A menu has `z-index: 9999` and is still covered by the box next to its parent. Why?
+ Its parent is a layer below that box
- 9999 is more than browsers allow
- The box comes later in the HTML
- `z-index` only works on images
> A parent with a `z-index`, `transform` or `opacity` below 1 makes a *stacking context*. The number only counts among what is inside. So the parent has to go up, or the menu has to leave it.

# Flexbox or Grid?
easy | Frontend, CSS
A calendar has 7 columns and 5 rows that have to line up in both directions. What fits best?
+ Grid
- Flexbox with `flex-wrap`
- Floats
- `position: absolute` for each day
> Grid knows rows and columns at the same time. Flexbox lays out one line after the other, and each line decides its own widths.

# Where Does It Stand?
medium | Frontend, CSS
An element has `position: absolute; top: 0`. To what does the 0 refer?
+ The nearest parent that is positioned
- Always the window
- Always its direct parent
- The place where it would have been
> It is the nearest ancestor with a `position` other than `static`, or the first screen of the page if there is none. That is why one often sees `position: relative` on a parent without anything else.

# Bigger Letters
easy | Frontend, CSS, Accessibility
Some people set a bigger font size in their browser. Which unit follows that?
+ `rem`
- `px`
- `vw`
- `cm`
> 1 `rem` is the font size of the root element, which is the setting of the browser unless the page changes it. Text in `px` stays as it is.

# Hidden, but How?
medium | Frontend, CSS, Accessibility
A label should be read by screen readers but not be seen. What works?
+ A class that cuts it down to 1 px
- `display: none`
- `visibility: hidden`
- The attribute `hidden` on the label
> The other three take it away for everybody. This is why many projects have a class such as `sr-only`.

# The Window Gets Wider
easy | Frontend, CSS, Responsive design
What does *mobile first* mean in CSS?
+ Basic rules for small screens, and queries that add to them
- There is a page of its own for phones, at another address
- Phones get the files before computers do
- All sizes are written in `vw`
> The simple layout needs no query, since blocks stand below each other anyway. So small devices read fewer rules, and a browser that doesn't know a query still shows something useful.

# As Wide as Its Box
medium | Frontend, CSS, Responsive design
The same card stands in a wide list and in a narrow sidebar, on one page. How can it look different in both?
+ With a container query
- With a media query
- With `@supports`
- Only with JavaScript
> Media queries ask about the window, which is the same for both. `@container (min-width: 400px)` asks about the box around the card, which needs `container-type: inline-size`.

# Move It Smoothly
medium | Frontend, CSS, Performance
A panel slides in from the side. Which property should be animated?
+ `transform`
- `left`
- `width`
- `margin-left`
> `transform` and `opacity` can change without laying out or painting the page again. The others move everything around them in each of the 60 pictures a second.

# What Runs First?
medium | Frontend, JavaScript
In which order are the letters written?
`setTimeout(() => console.log("A")); Promise.resolve().then(() => console.log("B")); console.log("C");`
+ C, B, A
- A, B, C
- C, A, B
- B, C, A
> The running code ends first. Then come all *microtasks*, such as promises, and only after them the next task, such as a timer.

# The Page Stands Still
medium | Frontend, JavaScript, Performance
Sorting a huge list takes 3 seconds, and nothing on the page reacts. Which change helps?
+ Sorting in a Web Worker
- Putting `await` before the sort
- Putting the sort into a promise
- Calling it with `setTimeout`
> JavaScript and the page share one thread. A promise or a timer only runs the same work a bit later, on that same thread. A worker has its own, and sends the result in a message.

# Who Was Clicked?
medium | Frontend, DOM
A list has one listener. Somebody clicks on the icon in the button of a row. What are `event.target` and `event.currentTarget`?
+ The icon, and the list
- The list, and the icon
- The button, and the list
- The icon, and the button
> `target` is where the event started: the innermost element. `currentTarget` is the element that has the listener which is running.

# Stop It Here?
medium | Frontend, DOM
A link is in a card with a click listener. A click on the link should go to its page, and nothing else should happen. What does the link's listener have to call?
+ `event.stopPropagation()`
- `event.preventDefault()`
- Both of them
- `return false` in `addEventListener`
> `stopPropagation` keeps the event from the card. `preventDefault` would stop what the browser does, which is to follow the link. A returned `false` means nothing here.

# The List That Follows
hard | Frontend, DOM, JavaScript
`const items = list.getElementsByTagName("li")`. A loop with `i` from 0 removes `items[i]` while `i < items.length`. The list has 6 items. How many are left?
= 3 items
> The collection is *live*: after the first is removed, the second has index 0, and the loop goes on with index 1. So every other one stays. `querySelectorAll` gives a list that doesn't change.

# Text or HTML?
easy | Frontend, DOM, Security
A page shows the name that somebody has chosen. Which line is safe?
+ `element.textContent = name`
- `element.innerHTML = name`
- `` element.innerHTML = `<b>${name}</b>` ``
- `element.insertAdjacentHTML("beforeend", name)`
> A name can be `<img src=x onerror=…>`. As HTML, it becomes an element, and its script runs with everything that this user may do. As text, it is only a strange name.

# Where to Keep the Login?
medium | Frontend, Security, Storage
Which place for a login token can't be read by a script that somebody has smuggled into the page?
+ A cookie with `HttpOnly`
- `localStorage`
- `sessionStorage`
- A hidden field in a form
> Every script on the page can read the others. The cookie is still *sent* with requests from that script, so this makes an attack smaller and doesn't prevent it.

# How Long Does It Stay?
easy | Frontend, Storage
What happens to `sessionStorage` when the tab is closed?
+ It is deleted
- It moves to `localStorage`
- It stays for a day
- It is sent to the server
> It belongs to one tab and ends with it. `localStorage` stays until somebody deletes it, and all tabs of the site share it. Neither is sent anywhere by itself.

# Blocked by CORS
medium | Frontend, Security, Networking
Your page at `app.example` can't read the answer of `api.other`: "blocked by CORS policy". Who can change that?
+ The server of `api.other`
- Your page, with another header
- The user, by logging in
- Your page, with `mode: "no-cors"`
> Browsers only let another site read an answer if that server allows it, with `Access-Control-Allow-Origin`. With `no-cors`, the request is sent, but the answer stays closed. A server of your own that asks for you would work, too.

# It Answers 404
easy | Frontend, Networking, JavaScript
The server answers a `fetch` with 404. What happens to the promise?
+ It is fulfilled, with `ok` as `false`
- It is rejected
- It never ends
- It is fulfilled, with `null` as the answer
> `fetch` only fails if there is no answer, for example without a connection. 404 and 500 are answers. So look at `response.ok`.

# A Rule for Scripts
hard | Frontend, Security
A site sends `Content-Security-Policy: script-src 'self'`. Somebody manages to put `<script>steal()</script>` into a comment. What happens?
+ The browser doesn't run it
- It runs, since it is part of the page
- The browser removes the comment
- It runs, but can't send anything
> Only scripts in files from the own site may run, and no code in the HTML. This is a second wall. The first one is that comments are shown as text.

# The Value Before
medium | Frontend, React
`count` is 0. What is it after one click on this button?
`onClick={() => { setCount(count + 1); setCount(count + 1); }}`
= 1 clicks
> Both lines see the `count` of this drawing, which is 0, and both set it to 1. With `setCount((count) => count + 1)`, each gets the newest value, and it would be 2.

# Why Is It Drawn Again?
medium | Frontend, React, Performance
A component has no `memo` and its props stay the same. When is it still drawn again?
+ When its parent is drawn again
- Never
- Only when the window changes
- When any component on the page is drawn
> React goes on with all children of what it draws. That is cheap most of the time, since the page itself is only touched where something differs.

# When Does It Run?
medium | Frontend, React, Hooks
An effect is `useEffect(() => { … }, [])`. When does React run it?
+ Once, after the first drawing
- Before the component is drawn
- After each drawing
- Whenever a state in it changes
> Effects run after the page was changed. The empty list says that nothing makes it run again. While developing, `StrictMode` runs it twice to find effects that don't clean up.

# Not in a Condition
medium | Frontend, React, Hooks
Why may `useState` not stand in an `if`?
+ React knows states only by their order
- The state would be deleted
- `if` is slower than a hook
- The value would always be `undefined`
> There is no name in the call. If one is left out, all later ones get the state of their neighbor. ESLint finds this with the rules of hooks.

# Is an Effect Needed?
hard | Frontend, React, State
A component has the states `first` and `last`, and has to show the full name. What is best?
+ `const name = first + " " + last` while drawing
- A state `name`, which an effect sets
- A state `name`, which both change handlers set
- A ref `name`, which an effect sets
> What follows from other values needs no state. With an effect, the page is drawn once with the old name and then again with the new one.

# Far Down the Tree
medium | Frontend, React, State
The theme is needed by many components, ten levels deep. What is made for that?
+ Context
- A ref in the app
- Passing it on in each component
- An effect in every component
> A context gives a value to everything below it. All components that use it are drawn again when it changes, so it fits what changes rarely, such as the theme, the language or who is logged in.

# A Box That Remembers Nothing
medium | Frontend, React
A component must forget all of its state when `userId` changes. What is the simplest way?
+ Giving it `key={userId}`
- An effect that sets every state back
- Calling the component again
- Keeping the state in a ref
> Another key is another component for React: the old one goes, with its state, and a new one starts. An effect would first draw the old state once, and would forget the next state that somebody adds.

# State or Ref?
medium | Frontend, React, Hooks
What does changing `ref.current` do?
+ It keeps the value, no more
- It draws the component again
- It runs the effects
- It changes the props
> A ref is a box that stays the same. It fits what the page doesn't show: a timer, an element, the last value. What is shown belongs into state.

# The Server Has Drawn It
hard | Frontend, React, Performance
A page is rendered on the server and shows `new Date().toLocaleTimeString()`. Why does React complain in the browser?
+ The browser's first drawing is different
- Dates don't exist on servers
- The server isn't allowed to use React
- The time is no text
> In *hydration*, React takes over the HTML and expects to draw exactly the same. Time, random numbers and `window` differ. Draw them after the first effect.

# The Largest Thing on the Page
medium | Frontend, Performance
What does *Largest Contentful Paint* measure?
+ When the biggest thing in the window was there
- How many bytes the biggest file on it has
- When the last script has run
- How often the page was painted
> It stands for "when does it look loaded". 2.5 seconds or less count as good. Often it is one picture, so don't load that one lazily.

# It Reacts Too Late
medium | Frontend, Performance
A page loads fast, but after a click, half a second passes before anything changes. Which number shows that?
+ Interaction to Next Paint
- Largest Contentful Paint
- Cumulative Layout Shift
- Time to First Byte
> It measures the time from a click or a key until the next picture. 200 ms or less count as good. Long pieces of JavaScript are the usual reason.

# Less at the Start
medium | Frontend, Performance
The admin pages are a third of the JavaScript, and few people open them. What helps the others?
+ Loading them later, with `import()`
- Putting all files into one
- Loading all scripts with `async`
- Sending the files twice
> This is *code splitting*. What `import()` names becomes a file of its own. In React, `lazy` and `Suspense` do it for components.

# A Name With a Hash
medium | Frontend, Performance, Caching
Why does a build name its files like `app.3f9a1c.js`?
+ Browsers can then keep them for good
- So that nobody can guess the address
- It makes the files smaller
- So that they load in the right order
> The hash follows from the content. Only the small HTML file with the names has to be asked for each time.

# Just the Used Part
medium | Frontend, Performance, JavaScript
What does a bundler need for *tree shaking*?
+ `import` and `export` instead of `require`
- `require` instead of `import`
- Files that are smaller than 1 KB
- A list of all functions, written by hand
> It leaves out exports that nobody imports. `require` can stand in an `if` and get a calculated name, so nobody can tell beforehand what is used.

# Text That Can Be Read
easy | Frontend, Accessibility
Which contrast does normal text need at least, by WCAG level AA?
= 4.5 to 1
> Big text needs 3 to 1. Black on white has 21 to 1. The tools of the browser show the number next to a color.

# Only With Keys
easy | Frontend, Accessibility
Somebody writes `:focus { outline: none; }` because the frame around buttons looks ugly. Who is harmed?
+ People who use a keyboard
- People who use a mouse
- Only people with a screen reader
- Nobody, it is only decoration
> Use `:focus-visible` with a style of your own: browsers show it for the keyboard, and mostly not after a click.

# What Is It Called?
medium | Frontend, Accessibility
A button has only an icon of a bin. What gives it a name for screen readers?
+ `aria-label="Delete"`
- `class="delete"`
- `id="delete"`
- `data-label="Delete"`
> The name comes from `aria-labelledby`, `aria-label`, or the text inside. Visually hidden text in the button works just as well, and is translated by translation tools.

# ARIA on Everything?
medium | Frontend, Accessibility
What is the first rule of ARIA?
+ Use HTML that can do it already
- Give every element a role
- Put `aria-label` on all texts
- Use `role` instead of elements
> A `role` changes what is announced, and nothing else: no focus, no keys, no clicks. Wrong ARIA is worse than none, because people rely on what they hear.

# Moving Too Much
easy | Frontend, Accessibility, CSS
Some people get dizzy from animations and have said so in their system. How does a page learn that?
+ With a media query for it
- With a cookie from the system
- By asking each user
- It can't
> It is `prefers-reduced-motion`. Make the big movements short in that case, or leave them out. A soft fade is fine.

# Labels That Disappear
easy | Frontend, Accessibility, Forms
Why isn't a `placeholder` enough as the label of a field?
+ It is gone once somebody types
- It can't have more than one word
- It is sent with the form
- It doesn't work on phones
> Then nobody can check what belongs there. Its gray is often too light, too, and not every screen reader takes it for a name. A `<label>` stays, and a click on it goes to the field.

# Checked in the Browser
easy | Frontend, Forms, Security
A form checks in the browser that the price isn't negative. Is a check on the server still needed?
+ Yes, as requests can come without the page
- No, as the browser has already done it
- Only if the browser is old
- Only for logged-in users
> What runs in the browser belongs to the user. It saves honest people a round trip, and doesn't stop the others.

# Which Test for Which Thing?
medium | Frontend, Testing
A test should show that a user can log in, through the page, the server and the database. What kind is it?
+ An end-to-end test
- A unit test
- A snapshot test
- A type check
> It runs the real thing in a real browser. Such tests are slow and can fail for many reasons, so there are few of them, for what matters most.

# How to Find the Button
medium | Frontend, Testing, Accessibility
Which way to find a button in a test still works after the page was restyled, and notices a missing name?
+ By its role and name: "button, Save"
- By its class: `.btn-primary`
- By its place: the third button
- By its path: `div > div > button`
> Users don't see classes. A test that looks for what they see breaks only when something has changed for them.

# A Good Old Snapshot
medium | Frontend, Testing
Somebody changes one word, and 40 snapshot tests fail. What usually happens next?
+ All of them are updated unread
- The mistake is found faster
- The tests repair themselves
- The word has to be changed back
> A test that fails at every change says nothing. Snapshots fit small things that rarely change, and need somebody who reads the difference.

# Three Kinds of Equal
easy | Frontend, JavaScript, React
Why does React not draw anything after `list.push(x); setList(list)`?
+ It is the same array as before
- `push` is too slow
- `setList` needs a function
- Arrays can't be a state
> React compares old and new with `Object.is`. An array that was changed is still the same array. `setList([...list, x])` makes a new one.

# Many Requests on One Page
medium | Frontend, Networking, React
Five components on one page each load the same user. Which tool gives them one request and one copy?
+ A library such as TanStack Query
- `useEffect` in each of them
- `useMemo` in each of them
- `localStorage` in each of them
> The key names the data. Who asks for the same key at the same time gets the same request, and later the answer that is there. It also knows when the answer is old.

# Show It Before It Is True
hard | Frontend, Networking, State
A "Like" shows at once, before the server has answered. What is needed for that?
+ A way back to the old state if it fails
- The server has to answer within 100 ms
- The button has to be disabled for good
- The page has to load again
> This is an *optimistic update*. It suits what nearly always works and can be taken back. For a payment, wait for the answer.

# News From the Server
medium | Frontend, Networking
A page shows a score that changes now and then. Users never send anything. What is the simplest way that isn't asking again and again?
+ Server-Sent Events
- WebRTC
- A Service Worker
- Reloading the page with a `meta` tag
> `EventSource` is a normal HTTP answer that doesn't end, and it connects again by itself. WebSockets go in both directions, which a chat needs, and a score doesn't.

# Works Without a Connection
hard | Frontend, Networking, Caching
What lets a web page open without a connection?
+ A service worker with a cache
- A cookie with a long life
- `defer` on all scripts
- A bigger `localStorage`
> It stands between the page and the network, and can answer requests itself. That is also how old versions stay by mistake, so think about how a new one gets in.

# Old and New Together
medium | Frontend, Architecture
An old page with jQuery should move to React. Which way carries the least risk?
+ Replacing one part after the other, in small steps
- Writing everything anew, and switching on one day
- Running both on all parts forever
- Translating the files with a script
> Each step is small and can be taken back. A rewrite has to catch up with everything that the old page knows, while that one still gets new features.

# The Price of a Library
medium | Frontend, Architecture, Performance
Somebody wants to add a library of 70 KB to format one date. What should be asked first?
+ Whether the browser can do it itself
- Whether it has many stars
- Whether it also formats numbers
- Whether it is written in TypeScript
> `Intl.DateTimeFormat` can, in every language. Every user loads a library, and somebody has to keep it up to date. For time zones and arithmetic with dates, a small library can still be worth it.

# One Long Task or Many Short Ones
hard | Frontend, Performance, JavaScript
A loop over 50,000 items takes 400 ms and has to stay on the page's own thread. How do clicks still get a quick answer?
+ Stop now and then, and let the browser go first
- Use `for` instead of `forEach`
- Put `await Promise.resolve()` into the loop
- Mark the function as `async`
> Between two *tasks*, the browser can handle clicks and draw. `await scheduler.yield()` or a timer ends the task. A promise that is ready doesn't: it is a microtask, and all of those run before anything else.
