# Dynamic Programming in Four Questions
Algorithms
It isn't magic: a recursion that doesn't compute anything twice.
quiz: when-is-it-dynamic-programming, from-which-side
---
If a recursion asks for the same thing many times, write the answers down. That's all. What is hard is to find the recursion. Four questions lead there.

Take this one: houses in a row have money, and you can't take from two neighbors. How much can you get?

**1. What do I have to know about a smaller problem?** `best(i)`: the most from the first `i` houses.

**2. What was the last decision?** Take house `i` or not:

```math
best(i) = \max(best(i-1),\; best(i-2) + money_i)
```

**3. What is clear right away?** `best(0) = 0`, and `best(1)` is the first house.

**4. In which order?** From small to large, as each needs the two before it.

```python
def most_money(houses):
    before, best = 0, 0
    for money in houses:
        before, best = best, max(best, before + money)
    return best
```

Only the last two are needed, so two variables replace the table. Do that at the end, never at the beginning.

## Top down or bottom up?

With a cache in front of the recursion (top down), you write what you think. With a loop (bottom up), there is no deep stack, and memory can be saved. Begin with what you can write without mistakes.

## Families

| Family | The state | Example |
|---|---|---|
| Along a line | up to place `i` | Stairs, houses |
| Two texts | the first `i` of one, the first `j` of the other | Edit distance, longest common part |
| Backpack | the first `i` things, `w` kilograms left | Coins, equal halves |
| A part from `i` to `j` | both ends | Palindromes, bursting balloons |
| Trees | a node, and whether it is taken | Houses in a tree |

## If you are stuck

Write the slow recursion first, and say it aloud: "I decide about the last one." Look at its parameters: they are the state. Then count: number of states times the work for each is the running time. In an interview, this way counts more than the finished table.
