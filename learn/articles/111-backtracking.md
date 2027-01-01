# Backtracking: Try, Go Back, Try Again
Algorithms
One pattern for all subsets, orders and puzzles, and how to cut away most of the work.
quiz: how-many-subsets, take-it-back
---
"Give me **all** combinations" means: decide step by step, and when you have seen everything that follows from a decision, take it back and try the next.

```python
def subsets(items):
    result, chosen = [], []
    def go(start):
        result.append(chosen[:])      # a copy!
        for i in range(start, len(items)):
            chosen.append(items[i])   # decide
            go(i + 1)                 # everything that follows
            chosen.pop()              # take it back
    go(0)
    return result
```

Three lines make the pattern: decide, go on, take back. Without `[:]`, all results would be the same list, and empty in the end.

## Small changes, other problems

| Problem | What changes |
|---|---|
| Subsets | go on with `i + 1` |
| Each item can be used again | go on with `i` |
| All orders | always begin at 0, and skip used ones |
| Doubles in the input | sort, and skip an item equal to the one before **on the same level** |
| Puzzles | the choices are the allowed moves |

## Cut early

It grows fast: `2ⁿ` subsets, `n!` orders. So stop as soon as it can't work any more:

- The sum is already too large, and the numbers are sorted: stop the loop, not only this try.
- Queens on a board: remember which columns and diagonals are taken, and don't look at the board.
- Begin with the field that has the fewest choices.

## Is it the right tool?

If you only need **how many** ways there are, or the **best** one, then the same smaller problems come up again and again. Then it is dynamic programming. Backtracking is for when you need to see each of them, or if n is at most about 20.
