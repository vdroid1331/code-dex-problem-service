# Stacks and Queues
Algorithms
Last in, first out, and first in, first out: two tiny rules with many uses.
quiz: what-comes-out-first, two-stacks-make-a-queue
---
A **stack** gives back what came in last, like plates. A **queue** gives back what came in first, like people at a counter.

| | Put in | Take out | Good for |
|---|---|---|---|
| Stack | at the top | at the top | Brackets, undo, going back, depth first |
| Queue | at the back | at the front | Fairness, jobs, level by level |

Use the right type: `deque` in Python, `ArrayDeque` in Java. `list.pop(0)` moves all others, each time.

## Whatever opened last has to close first

That is why brackets need a stack:

```python
def is_balanced(text):
    partner = {")": "(", "]": "[", "}": "{"}
    open_ones = []
    for letter in text:
        if letter in partner:
            if not open_ones or open_ones.pop() != partner[letter]:
                return False
        else:
            open_ones.append(letter)
    return not open_ones
```

The last line matters: in `((`, nothing is wrong until the end.

## The monotonic stack

"How many days until it is warmer?" Keep the days that still wait for an answer. They get colder from bottom to top: a warmer day would have answered those below it.

```python
def days_until_warmer(heat):
    answer, waiting = [0] * len(heat), []
    for day, degrees in enumerate(heat):
        while waiting and heat[waiting[-1]] < degrees:
            earlier = waiting.pop()
            answer[earlier] = day - earlier
        waiting.append(day)
    return answer
```

Each day goes in once and comes out at most once, so it is `O(n)`. Think of this whenever you read "the next larger" or "the nearest smaller".

## The stack you don't see

Every function call is put on a stack, with its variables. So a recursion can always be written with a stack of your own, and a recursion without an end stops with "stack overflow".
