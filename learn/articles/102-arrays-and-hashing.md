# Arrays and Hash Maps
Algorithms
The two structures behind half of all interview problems, and the questions that lead to them.
quiz: what-makes-a-good-key, insert-at-the-front
---
An **array** keeps its items next to each other. So it finds item 5,000 as fast as item 5, by adding to an address. But to put something in front, all others have to move.

A **hash map** turns a key into a place. So it finds any key in about one step, whatever the size. It pays with memory and with order: the keys aren't sorted.

```mermaid
flowchart LR
  K["key 'tea'"] --> H[hash function] --> N["number, mod 8 = 3"] --> B["box 3: tea → 42"]
  K2["key 'rum'"] --> H2[hash function] --> N2["number, mod 8 = 3"] --> B
```

Two keys can land in the same box. That is a **collision**, and the map then keeps both there and compares them. With a good hash function and enough boxes, that stays rare.

## The question that helps

Ask: *"What would I have to know already, to decide about this item right away?"* Then put exactly that into a map.

| The problem says | Keep in the map |
|---|---|
| A pair with this sum | Numbers seen so far, and where |
| The first one that occurs once | How often each occurs |
| Group words that belong together | A key that is equal for all of a group, such as the sorted letters |
| A part with the sum k | How often each running sum came up |

## Running sums

The sum of any part is the difference of two running sums. If `total` is the sum up to here, and `total - k` came up before, then everything in between has the sum `k`:

```python
def parts_with_sum(numbers, k):
    count = total = 0
    before = {0: 1}          # the empty beginning
    for number in numbers:
        total += number
        count += before.get(total - k, 0)
        before[total] = before.get(total, 0) + 1
    return count
```

Forgetting `{0: 1}` is the usual mistake. It stands for parts that start at the very beginning.

## What can be a key?

Only something that doesn't change. A list that is changed after it was put in would have another hash, and would never be found again. So Python refuses lists as keys and takes tuples. In Java, `equals` and `hashCode` have to fit together: equal objects need equal hashes.
