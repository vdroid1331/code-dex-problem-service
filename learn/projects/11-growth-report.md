# Why Do Users Leave?
track: Data analysis
level: easy
hours: 15
skills: SQL, charts, writing
From a table of events to one page that leads to a decision.
---
Take a public data set with users and dates, such as orders of a shop or rides with rented bicycles. Check its licence. Then play the analyst: somebody asks why fewer customers come back.

**Not part of it:** machine learning, and a board with twenty charts.

**In an interview, you can talk about** how you defined "active", which mistake you nearly made, and what somebody should do now.
## look: Get to know the data
read: sql-that-counts
solve: pages-that-fail
- [ ] You have written down what one row is, and which period the data covers
- [ ] Doubles, gaps and impossible values are counted, and you decided what to do with each
- [ ] The total agrees with a number from another source, or you know why not
## ask: Define it
read: metrics-and-experiments
- [ ] There is one sentence for "active", and one for "comes back"
- [ ] You have tried a second definition, and seen whether the answer changes
- [ ] The question is one that somebody could act on
## cohorts: Who stays?
solve: who-comes-back, new-kept-back-and-lost, where-do-they-give-up
- [ ] A table shows for each month how many of its new users came back later
- [ ] You compared at least two groups, such as cities or the first product
- [ ] Months that aren't over yet don't look like a fall
> hint: The last month has always lost everybody. Leave it out, or mark it.
## page: One page
read: stories-for-hr
solve: an-average-of-averages
- [ ] The first sentence is the answer, and not the method
- [ ] There are at most three charts, and each has a title that says what one should see
- [ ] It says what the data can't tell
- [ ] Somebody who doesn't know the data told you back what it says, and was right
