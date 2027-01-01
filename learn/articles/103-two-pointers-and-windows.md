# Two Pointers and Sliding Windows
Algorithms
How two positions that only move forward replace a loop within a loop.
quiz: why-is-the-window-linear, when-the-window-fails
---
Both ideas save work in the same way: what has been ruled out once is never looked at again.

## From both ends

In a **sorted** list, look for two numbers with a given sum. Begin with the smallest and the largest:

```python
left, right = 0, len(numbers) - 1
while left < right:
    total = numbers[left] + numbers[right]
    if total == target:
        return left, right
    if total < target:
        left += 1       # even the largest partner is too small for it
    else:
        right -= 1      # even the smallest partner is too large for it
```

The comments are the proof. Each step rules out one number for good, so there are at most `n` steps.

## A window that grows and shrinks

"The longest part with at most two kinds of fruit." Let the right end grow. Whenever the window breaks the rule, pull the left end in until it is fine again:

```python
def longest(fruits, kinds=2):
    count, left, best = {}, 0, 0
    for right, fruit in enumerate(fruits):
        count[fruit] = count.get(fruit, 0) + 1
        while len(count) > kinds:
            count[fruits[left]] -= 1
            if count[fruits[left]] == 0:
                del count[fruits[left]]
            left += 1
        best = max(best, right - left + 1)
    return best
```

There is a loop in a loop, and still it is `O(n)`: `left` only ever moves forward, so the inner loop runs at most `n` times **in total**.

## When does it work?

Only if a longer window can't repair what a shorter one broke. "Sum at least 100" with positive numbers works, as each new number makes the sum larger. With negative numbers it doesn't. Then use running sums and a map.

## Recognize it

- "Longest", "shortest" or "how many" parts **in a row**: a window.
- Sorted input, pairs or triples: two pointers from both ends.
- Change a list in place: one pointer reads, one writes.
