# Binary Search, Also Where Nothing Is Sorted
Algorithms
One version of the loop that always works, and the trick of searching the answer itself.
quiz: how-many-looks, search-the-answer
---
Each look halves what is left. A million items need 20 looks, a billion 30.

## One version for everything

Most mistakes come from `<` or `<=`, and from `+ 1` or not. So remember just one form. It finds the **first place where a condition holds**, if it is false up to some point and true from there on:

```python
def first_true(low, high, holds):
    """In low..high. Returns high if it holds nowhere before."""
    while low < high:
        middle = (low + high) // 2
        if holds(middle):
            high = middle        # this one could be the first
        else:
            low = middle + 1     # this one is certainly not
    return low
```

- Where is `x`, or where would it go? `first_true(0, n, lambda i: numbers[i] >= x)`
- The last one that is at most `x`: the first that is greater, minus one.

In Java, C++ and Go, write `low + (high - low) / 2`. Otherwise the sum of two large numbers can overflow.

## Search the answer

"What is the slowest speed at which all bananas are eaten in 8 hours?" Nothing here is sorted. But if a speed is enough, every higher speed is, too. So *"is it enough?"* is false, false, false, true, true. That is all binary search needs:

```python
def slowest_speed(piles, hours):
    def is_enough(speed):
        return sum((pile + speed - 1) // speed for pile in piles) <= hours
    return first_true(1, max(piles), is_enough)
```

Words that hint at it: "the smallest maximum", "the largest minimum", "the least capacity so that". It is often easy to **check** an answer and hard to compute it.

## Check your version

Try it in your head with one item, with two, and with a target that is smaller or larger than all. If a loop hangs, it is nearly always with two items left.
