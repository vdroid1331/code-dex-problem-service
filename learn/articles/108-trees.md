# Trees
Algorithms
Four ways through a tree, what makes a search tree fast, and how to decide what each call returns.
quiz: sorted-by-walking, the-tree-became-a-list
---
A tree is a node with smaller trees below it. So nearly every solution is a recursion with the question: *what do I need from the left and the right half?*

## Ways through it

```mermaid
flowchart TD
  D[8] --> B[3]
  D --> F[10]
  B --> A[1]
  B --> C[6]
  F --> G[14]
```

| Order | Visits | Good for |
|---|---|---|
| Node first (preorder) | 8 3 1 6 10 14 | Copy or save a tree |
| Left, node, right (inorder) | 1 3 6 8 10 14 | Sorted order of a search tree |
| Node last (postorder) | 1 6 3 14 10 8 | Whatever needs the answers from below |
| Level by level | 8, 3 10, 1 6 14 | Shortest way, view from the side |

The first three are depth first. The last one uses a queue.

## Search trees

Everything on the left is smaller, everything on the right larger. Each step rules out a side, so it takes as many steps as the tree is deep. If it is balanced, that is `log n`. If you insert sorted numbers, it becomes a list with `n` levels. Libraries have trees that balance themselves, such as Java's `TreeMap`.

**A well-known trap:** to check whether a tree is a search tree, it's not enough to compare each node with its children. *All* nodes on the left have to be smaller. So pass limits down:

```python
def is_search_tree(node, low=float("-inf"), high=float("inf")):
    if node is None:
        return True
    return (low < node.value < high
            and is_search_tree(node.left, low, node.value)
            and is_search_tree(node.right, node.value, high))
```

## Return one thing, remember another

The longest way between two nodes goes up to some node and down again. A parent can only use one side of it. So return the depth, and remember the best sum of both sides:

```python
def longest_way(root):
    best = 0
    def depth(node):
        nonlocal best
        if node is None:
            return 0
        left, right = depth(node.left), depth(node.right)
        best = max(best, left + right)
        return 1 + max(left, right)
    depth(root)
    return best
```

The same pattern solves many of the hard tree problems.
