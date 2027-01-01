# Kanban Board
track: Frontend
level: medium
hours: 25
skills: React, state, accessibility, tests
Cards that move between columns, with the mouse, a finger or the keyboard, and that never get lost.
---
A board with columns and cards, as everybody knows it. It shows at one glance whether you can handle state, drag and drop, and people who don't use a mouse.

**Not part of it:** accounts. A small server or a mock that answers slowly and sometimes fails is enough.

**In an interview, you can talk about** where the state lives, what happens when saving fails after a card has moved, and how a screen reader says it.
## board: Columns and cards
read: state-on-a-page
solve: a-list-of-things-to-do, keys-that-belong-to-the-row
- [ ] Cards can be added, changed and deleted
- [ ] The state is there once, and all counts are computed from it
- [ ] Everything is still there after loading the page again
> hint: Keep cards by id, and in each column only the order of the ids.
## move: Move them
solve: undo-and-redo
- [ ] Cards can be moved with the mouse and with a finger, also to a place between two others
- [ ] The last steps can be undone
- [ ] On a phone, scrolling still works
## keyboard: Without a mouse
read: how-a-browser-draws
solve: tabs-with-a-keyboard, say-that-it-was-saved, a-dialog-that-keeps-the-focus
- [ ] Everything works with the keyboard only, moving cards included
- [ ] A screen reader says where a card has moved to
- [ ] The focus is never lost, also after deleting a card
> hint: A menu "Move to …" on each card is easier to build than dragging with keys, and easier to use.
## server: With a slow server
read: apis-that-last
solve: first-the-heart-then-the-server, loading-failed-here-it-is
- [ ] A card moves at once, and goes back with a message if saving fails
- [ ] Two quick moves end with the last one, whatever order the answers come in
- [ ] Loading, empty and failed each have their own look
## good: Fast and tested
read: tests-you-can-trust
solve: draw-only-what-has-changed
- [ ] With 1,000 cards, moving one doesn't draw the others again
- [ ] Tests work with names and roles, as a user does, and not with classes
- [ ] It can be tried at a public address
