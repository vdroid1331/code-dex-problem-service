# Graphs: Everything That Is Connected
Algorithms
Breadth first, depth first and order by dependencies, and how to see the graph in a problem that doesn't mention one.
quiz: which-search-for-the-shortest-way, mark-it-when, no-order-at-all
---
Cities and roads, people and friends, courses and what they require, cells of a grid: whenever things lead to other things, it is a graph. The first step is always to ask: *what is a node, and what is an edge?*

## Breadth first: in circles

It visits everything at distance 1, then at distance 2, and so on. So the first time it arrives somewhere, it came the **shortest way**, if all edges cost the same.

```python
from collections import deque

def steps(graph, start, goal):
    queue, distance = deque([start]), {start: 0}
    while queue:
        place = queue.popleft()
        if place == goal:
            return distance[place]
        for other in graph[place]:
            if other not in distance:
                distance[other] = distance[place] + 1
                queue.append(other)
    return -1
```

Mark a place when it goes **into** the queue, not when it comes out. Otherwise it gets in many times.

## Depth first: to the end, then back

It is good for "is there a way at all?", for counting groups (islands), and for finding circles. In a grid, a cell's neighbors are its edges, so you never build a graph.

## First this, then that

For courses with requirements, begin with those that need nothing. Take each away, and see what is free now:

```mermaid
flowchart LR
  A[Maths] --> C[Statistics] --> D[Machine learning]
  B[Programming] --> D
  B --> E[Databases]
```

Count for each node how many it still waits for. Those with zero go into a queue. If some are left in the end, they wait for each other: there is a **circle**, and no order exists.

## Which one?

| You want | Use | Cost |
|---|---|---|
| Fewest steps | Breadth first | `O(V + E)` |
| Cheapest way, costs not negative | Dijkstra with a heap | `O(E log V)` |
| Cheapest way, with negative costs | Bellman-Ford | `O(V × E)` |
| Groups, while edges are being added | Union find | nearly `O(1)` each |
| An order | Topological sort | `O(V + E)` |

`V` is the number of nodes, `E` of edges.
