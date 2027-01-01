# Heaps: Always the Smallest First
Algorithms
When you need the best one again and again, but never all of them in order.
quiz: which-heap-for-the-largest, what-a-heap-doesnt-know
---
A heap answers one question fast: *which one is the smallest?* Looking takes `O(1)`, adding and removing `O(log n)`. It doesn't know the rest of the order, and that is why it is cheaper than sorting everything again.

It is a tree in which each node is at most as large as its children, stored in an array: the children of place `i` are at `2i + 1` and `2i + 2`.

```mermaid
flowchart TD
  A["2 (place 0)"] --> B["5 (1)"]
  A --> C["3 (2)"]
  B --> D["9 (3)"]
  B --> E["6 (4)"]
  C --> F["8 (5)"]
```

## The k largest need a heap of the smallest

It sounds wrong, but it is right. Keep the best `k` so far. A new one has to beat the **weakest** of them, so that is the one you need on top:

```python
import heapq

def k_largest(numbers, k):
    best = []
    for number in numbers:
        heapq.heappush(best, number)
        if len(best) > k:
            heapq.heappop(best)     # the weakest leaves
    return best
```

That is `O(n log k)` with memory for only `k` items. It also works for a stream without an end.

## Other uses

- **Merge k sorted lists:** the heap has the first item of each list.
- **The median of a stream:** a heap with the lower half (largest on top) and one with the upper half (smallest on top). The median is at the tops.
- **Meeting rooms:** the heap has the end times. Is the earliest one over? Then its room is free.
- **Shortest ways with costs:** Dijkstra always goes on from the nearest place.

## In your language

Python has only heaps with the smallest on top, so store `-x` for the other way. Java's `PriorityQueue` also has the smallest on top, and takes a comparator. C++'s `priority_queue` has the **largest** on top.
