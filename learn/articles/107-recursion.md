# Recursion: Trust the Smaller Problem
Algorithms
How to write a function that calls itself without following every call in your head.
quiz: what-stops-it, the-same-again-and-again
---
A recursion needs two things:

1. **A case that is so small that the answer is clear.**
2. **A step that makes the problem smaller**, and uses the answer of the smaller one.

The art is to believe in step 2. Don't follow the calls downwards. Assume that the function works for anything smaller, and ask only: *what do I do with the answer?*

```python
def depth(tree):
    if tree is None:
        return 0
    return 1 + max(depth(tree.left), depth(tree.right))
```

"An empty tree has depth 0. Otherwise it is one more than its deeper half." The code is that sentence.

## What does it cost?

Draw the calls as a tree. Multiply the number of calls by the work in each:

```mermaid
flowchart TD
  F4["fib(4)"] --> F3["fib(3)"]
  F4 --> F2["fib(2)"]
  F3 --> G2["fib(2) again"]
  F3 --> G1["fib(1)"]
  F2 --> H1["fib(1)"]
  F2 --> H0["fib(0)"]
  G2 --> I1["fib(1)"]
  G2 --> I0["fib(0)"]
```

`fib(2)` is computed twice here. For `fib(50)`, there would be more than ten billion calls. Keep each answer, and only 50 are left:

```python
from functools import cache

@cache
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)
```

This is already dynamic programming.

## Divide and conquer

Merge sort halves the list, sorts both halves and merges them. There are `log n` levels, with `n` steps of merging on each, so it is `O(n log n)`.

## Depth costs memory

Every open call waits on the stack. Python stops at about 1,000, other languages at some ten thousand. For a list with 100,000 nodes, use a loop.
