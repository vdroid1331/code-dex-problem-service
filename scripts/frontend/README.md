# Problems about pages

41 problems for frontend engineers: the DOM, accessible components, React, CSS and performance. Users write HTML, CSS and JavaScript, and the tests run in **their own browser**, in a frame that can't reach anything else. The last five are adapted from The Odin Project, whose license is in [LICENSES.md](LICENSES.md), with tests of our own. Everything else is our own work. They have the numbers from 17751 on, and `npm run seed` adds them.

Our server only hears which tests have passed, so somebody could cheat. That is why these problems bring no coins, and can't be in contests, interviews or the problem of the day.

`source/*.md` has one after the other. New ones go to the end of the last file, or the numbers of the others change:

    # A Title
    easy | Frontend, DOM, Another Tag | react
    What the page has to do. Without React, leave out the third part of the line above.
    ## Files
    Blocks of code in html, css and js, as users get them
    ## Setup
    A block in js that runs before the code of users. It can be left out
    ## Solution
    The files that are different in the solution
    ## Tests
    ### Each name says what has to be so (400 px)
    A block in js. The width of the window is 1000 px, if the name doesn't end with another one
    ## Traps
    ### A typical mistake
    Files, like in the solution. At least one test has to fail
    ## Explanation
    Why the solution is like that. Users see it with the solution, once they have sent something and ask for it

With React, the JavaScript exports the app by default. A component that tests draw with `render` needs an export of its own.

## Check them

In `CodeDexFrontend`, where the frame is:

    npm run check:pages
    npm run check:pages -- carousel    # only problems with this in their title, and what each test says

Every solution has to pass all tests, and what users start with and every trap has to fail at least one. With `LOUD=1`, it prints why.

## What tests can use

Each test gets a new page, and fails if it throws an error. Time passes only if it waits.

| Find | |
|---|---|
| `$(selector)`, `$$(selector)` | The first element, and an array of all |
| `find(role, name)`, `all(role, name)` | By role and name, like a screen reader. `find` fails if there is none, or more than one. `name` can be a regular expression |
| `field(label)` | A field by its label |
| `sees(text)` | Whether the text can be seen |
| `roleOf`, `nameOf`, `descriptionOf`, `stateOf`, `isShown` | What is known about an element. `stateOf` is whether it is checked |
| `tabStops()` | Where the Tab key stops, in order |
| `box(element)`, `style(element, property, pseudo)` | Its place and size, and its style as it was worked out |

| Do | |
|---|---|
| `click(element)`, `hover(element)` | With the pointer. Clicks focus what can be focused |
| `press(key, { shiftKey, … })` | On the element with the focus, such as `"Enter"`, `"Tab"`, `"ArrowDown"` |
| `type(element, text)`, `fill(element, value)` | One key after the other, or all at once |
| `render(name, props)` | Draws an exported React component instead of the app |
| `wait(ms)`, `until(check, message, ms)` | `wait` also moves a stopped clock |
| `sleepTab(ms)` | Moves the clock without running timers, as when a laptop sleeps |
| `openAgain({ hasStorage })` | Opens the page again, with what was stored |

| Check | |
|---|---|
| `ok(value, message)` | |
| `equal(actual, expected, what)` | Arrays and objects by their content |
| `near(actual, expected, what, tolerance)` | For pixels. The tolerance is 1, if nothing else is given |
| `requests` | What was asked of `serve`: `url`, `method`, `body`, `isAborted` |
| `timersLeft()`, `timesSent()` | How many timers still run, and how often a form would have left the page |

The setup can call `stopClock(start)`, which also gives `Date` a fixed time, and `serve(({ url, method, body }) => ({ status, body, delay, isDown }))`, which answers `fetch`. What it declares with `const` stays in the setup. For tests, put it on `window`.

Nothing in them is secret: who opens the developer tools can read tests and setup. The solution isn't sent before it is asked for.
