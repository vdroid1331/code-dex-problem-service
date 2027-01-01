# Markdown Editor With a Preview
track: Frontend
level: easy
hours: 15
skills: JavaScript, parsing, security, performance
Write on the left, see it on the right. With a small parser of your own, drafts that survive, and no way in for attackers.
---
You write the part that others take from a library: turning text into a page. First for a few rules, and then safely.

**Not part of it:** tables, footnotes and all the rest of the standard.

**In an interview, you can talk about** how you turn text into elements, why `innerHTML` is dangerous, and what you do so that typing stays fast.
## parse: From text to a page
read: stacks-and-queues
solve: balanced-brackets
- [ ] Headings, paragraphs, lists, links, bold, italics and code work
- [ ] The parser is a function without a browser, with a test for each rule
- [ ] Stars and brackets that nobody closes stay as they are
> hint: First cut the text into blocks such as headings and lists. Then look for bold and links within each block.
## safe: Nothing bad gets in
read: how-a-browser-draws
- [ ] HTML in the text is shown as text, and never run
- [ ] Links only lead to `http`, `https` and `mailto`
- [ ] There is a list of at least ten attacks in the tests
> hint: Make elements with `document.createElement` and `textContent`. Then there is nothing to escape.
## draft: Nothing gets lost
solve: the-draft-is-still-there, wait-until-they-stop-typing
- [ ] The draft is there again after closing the browser
- [ ] Two open tabs don't overwrite each other without a question
- [ ] Files can be opened and saved
## comfort: Pleasant to use
solve: dark-light-or-as-the-system-says, as-many-cards-as-fit
- [ ] Both sides scroll together
- [ ] There are shortcuts for bold and links, and `Tab` can still leave the field
- [ ] On a phone, text and preview are two tabs
## fast: Fast
solve: draw-only-what-has-changed
- [ ] With 5,000 lines, a letter is there within 50 ms, and you have measured it
- [ ] The whole page is smaller than 100 KB
- [ ] It can be tried at a public address
