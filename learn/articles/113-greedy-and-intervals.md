# Greedy Algorithms and Intervals
Algorithms
When the best next step leads to the best result, and how to notice that it doesn't.
quiz: which-meeting-first, greedy-with-coins
---
A greedy algorithm takes what looks best now, and never looks back. That is fast and short. It is also wrong, unless you can say **why** it is right.

## The counterexample

Pay 6 with coins of 1, 3 and 4, and as few as possible. Greedy takes 4, 1, 1. But 3 and 3 are only two. So try small, mean examples before you trust an idea. If you find one, use dynamic programming.

## When it works

Most meetings in one room: sort by the **end**, and take each that fits.

```python
def most_meetings(meetings):
    count, free_from = 0, float("-inf")
    for start, end in sorted(meetings, key=lambda meeting: meeting[1]):
        if start >= free_from:
            count, free_from = count + 1, end
    return count
```

Why? Take any best plan, and replace its first meeting with the one that ends first. It still fits, and the plan is as good as before. This is an **exchange argument**, and one or two sentences like that are what an interviewer wants to hear.

Sorting by the start fails: one meeting that lasts all day would come first. So does sorting by length.

## Intervals

Two intervals overlap if each begins before the other ends: `a.start < b.end and b.start < a.end`. Most problems begin with sorting:

| Question | Sort by | Then |
|---|---|---|
| Merge what overlaps | start | Extend the last one, or begin a new one |
| Most that don't overlap | end | Take each that fits |
| How many at the same time | all starts and ends | +1 at a start, −1 at an end |

**Ask about the edges:** is 9 to 10 in conflict with 10 to 11? For meetings usually not, for booked days perhaps.

## More that are greedy

Jump as far as you can reach, give out cookies from the smallest, build the largest number from parts. In all of them, sorting or a heap does the work, and the proof is short.
