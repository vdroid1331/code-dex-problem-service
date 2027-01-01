# How Fast Is It? Big O Without Fear
Algorithms
How to tell from the code whether it will be fast enough, before you run it.
quiz: two-loops-one-answer, halve-it-until-nothing-is-left, how-large-may-n-be
---
A program that answers at once for 10 items may need a day for a million. Big O says how the work **grows** with the input, and leaves out everything else.

## Count the steps, not the seconds

```python
def has_pair(numbers, target):
    for i in range(len(numbers)):
        for j in range(i + 1, len(numbers)):
            if numbers[i] + numbers[j] == target:
                return True
    return False
```

With `n` numbers, the inner line runs about `n * n / 2` times. The `/ 2` doesn't change how it grows, so we write `O(n²)`. Twice as many numbers take four times as long.

With a set, one walk is enough, and that is `O(n)`:

```python
def has_pair(numbers, target):
    seen = set()
    for number in numbers:
        if target - number in seen:
            return True
        seen.add(number)
    return False
```

It isn't free: the set needs `O(n)` memory. Many good solutions are this trade, memory for time.

## The ones you meet

| Growth | Typical code | Steps for n = 1,000,000 |
|---|---|---|
| `O(1)` | Look up a key in a hash map | 1 |
| `O(log n)` | Halve what is left: binary search | 20 |
| `O(n)` | One walk over the input | 1 million |
| `O(n log n)` | Sort | 20 million |
| `O(n²)` | Compare each with each | 1 trillion |
| `O(2ⁿ)` | Try all subsets | Don't |

## Read the limits backwards

A judge does very roughly 100 million simple steps in a second. So the limits of a problem tell you what is allowed:

- n up to 20: trying all subsets is fine.
- n up to 1,000 or so: `O(n²)` is fine.
- n up to 100,000: `O(n log n)` or better.
- n up to a billion: only `O(log n)`, or a formula.

## Three traps

1. **Hidden loops.** `x in list`, `list.pop(0)` and cutting a string walk over everything. In a loop, they make it `O(n²)`.
2. **Two different sizes.** Walking over a grid is `O(rows × columns)`, not `O(n²)`.
3. **Average and worst case.** A hash map is `O(1)` on average. Appending to an array is `O(1)` *amortized*: once in a while it has to move everything, but rarely enough that it doesn't matter.

## Say it in an interview

Name time and memory, without being asked: "One pass, so linear time. The set can grow to n entries, so linear memory."
