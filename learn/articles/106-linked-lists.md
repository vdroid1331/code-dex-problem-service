# Linked Lists
Algorithms
Three small moves that solve nearly every linked list problem.
quiz: what-a-linked-list-is-good-at, tortoise-and-hare
---
Each node knows only the next one. So inserting is cheap once you are there, but to get to item 500 you have to take 500 steps.

```mermaid
flowchart LR
  H([head]) --> A[3] --> B[7] --> C[9] --> N([nothing])
```

In practice, arrays win most of the time, as neighbors in memory are read much faster. Linked lists remain inside of other structures, such as a cache that moves items to the front. In interviews, they test whether you can keep track of who points where. **Draw it.**

## 1. Turn it around

Keep three names: the one before, this one, and the next one. Save the next one *before* you change anything.

```python
def reverse(node):
    before = None
    while node:
        after = node.next
        node.next = before
        before, node = node, after
    return before
```

## 2. Two speeds

One pointer takes one step, the other two. When the fast one is at the end, the slow one is in the middle. And if the list runs in a circle, they meet: in each round, the distance between them shrinks by one.

To find the 3rd from the end, let one go 3 steps ahead, then move both.

## 3. A node in front

If the first node can be removed or is not known yet, put a helper in front. Then the first one is no special case:

```python
def merge(a, b):
    front = last = Node(0)
    while a and b:
        if a.value <= b.value:
            last.next, a = a, a.next
        else:
            last.next, b = b, b.next
        last = last.next
    last.next = a or b
    return front.next
```

## Before you hand it in

Test with an empty list, one node and two nodes. And ask what happens with the last node: does it still point to an old one? Then you have built a circle.
