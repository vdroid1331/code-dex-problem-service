# Focus Timer
track: Frontend
level: easy
hours: 6
skills: DOM, timers, storage, accessibility
Work for 25 minutes, rest for five. A small app in plain JavaScript that stays right even if the laptop sleeps.
---
A timer looks like ten lines of code. Then somebody closes the laptop, blocks the storage or can't see the screen. You build it without a library, in files that import each other.

**Your files:** `index.html` is where the page begins. It loads `src/main.js`, and that can import others.

**In an interview, you can talk about** why you don't count the ticks, and how others hear that the break has begun.
## page: What one sees
read: how-a-browser-draws
solve: a-counter-with-limits
Put the time into an element with `role="timer"`, and a button next to it.
> hint: Write one function that draws everything from a few variables. Then you never have to ask what is on the page.
## clock: The clock
read: state-on-a-page
solve: a-countdown-that-stays-right
Now it runs. Don't trust `setInterval` to come every second: browsers slow it down in the background, and a sleeping laptop stops it.
> hint: Save when it will be over, and compute the rest from `Date.now()` each time.
> hint: While it is paused, save how much is left instead.
## rounds: Work and rest
solve: say-that-it-was-saved
After 25 minutes, a break of 5 minutes begins by itself, and after it the next round. Each fourth break has 15 minutes. Say what it is now in an element with `role="status"`, with the words "Focus", "Break" and "Long break".
> hint: Count the rounds that are finished. The fourth, eighth and so on lead to a long break.
> hint: If the laptop has slept, the next part may be over, too. A loop handles that.
## settings: As you like it
solve: the-draft-is-still-there, errors-that-can-be-heard
Two fields with the labels "Focus minutes" and "Break minutes". They are still there tomorrow, and the app also works if the browser blocks the storage.
> hint: Reading `localStorage` can throw. Put both reading and writing into a file of their own, with `try`.
