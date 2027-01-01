# Where Does the Money Go?
track: Frontend
level: medium
hours: 12
skills: React, state, money, tests
Write down what you spend, filter it, undo mistakes, and see at one glance what costs the most. With React.
---
A list with a form is what most apps at work consist of. The interesting parts are the quiet ones: 0.1 + 0.2, a click on the wrong button, and a saved file from last year.

**Your files:** `src/main.jsx` draws `src/App.jsx`. Make more components as you need them.

**In an interview, you can talk about** why money is saved in cents, which state you don't keep because it can be computed, and how undo works.
## money: Count in cents
read: memory
All amounts are whole numbers of cents, so nothing is ever rounded. `src/money.js` turns what people write into cents, and back.
> hint: A regular expression can check the whole text at once: some digits, and maybe a point with one or two more.
> hint: `toLocaleString("en", …)` writes the commas.
## add: Write it down
read: state-on-a-page
solve: a-form-in-three-steps, errors-that-can-be-heard
A form with the fields "What for", "Amount" and "Category" and a button "Add". The categories are Food, Home, Travel and Fun. Below it is a list with all expenses, and the total in an element with `role="status"`.
> hint: The total isn't state. Compute it from the list each time.
> hint: After adding, `ref.current.focus()` brings the next one a keystroke closer.
## list: Find and remove
solve: keys-that-belong-to-the-row, a-table-with-pages
A field "Show" with "All" and each category filters the list, and the total follows. Each row has a button such as "Delete Coffee".
> hint: Give each expense an id when it's added. The place in the list isn't one.
## keep: Nothing gets lost
solve: undo-and-redo, the-draft-is-still-there
Expenses are still there after opening the page again. After deleting, a button "Undo" brings the last one back to its place.
> hint: Keep the whole list from before, and not only what was deleted. Then its place is no question.
## chart: What costs the most?
solve: pictures-when-they-are-needed
A section with the name "By category" has a list: for each category with expenses its name, its amount, and an element with the class `bar`. The widest bar is as wide as its row allows, and the others are in proportion. It always shows all expenses, whatever the filter says.
> hint: `width: 40%` needs a parent with a fixed width. An element around the bar gives you that.
