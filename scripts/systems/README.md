# Questions about the design of systems

34 questions as in an interview about system design. Users go through seven steps: requirements, estimates, API, data, drawing, deep dives and trade-offs. The estimates are numbers and get checked. For the rest, they compare their design with a model answer and tick a checklist.

`source/*.md` has the questions, with a line of `=====` between two of them:

```
# Design a URL Shortener
easy | Caching, Databases
from: url-shortener

What has to be designed, and the numbers that are needed for the estimates.

## Estimates
How many links are opened per second? | 1e8 / 1e5 | per second

## Checklist
- Says that reads are far more common than writes

## Answer
### Requirements
...
```

- **Estimates** have the question, the calculation and the unit. The result may be off by 25%, so it doesn't matter whether a day has 86,400 or 100,000 seconds. There are at most 6.
- **The answer** has a heading for each step, in the same order, and the drawing is a Mermaid diagram.
- **`from`** names the pages that a question is adapted from, and adds the credit below the answer. `more` only links to a page, and `read` to articles of companies about their own systems. See [LICENSES.md](LICENSES.md).
- Questions get their numbers in the order of the files, from 17301. Add new ones at the end of the last file.
