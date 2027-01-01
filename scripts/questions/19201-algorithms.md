# Two Loops, One Answer
easy | Algorithms, Complexity
A loop over `n` items has another loop inside, which begins right after the current item. Each step inside takes the same time. How does the work grow?
+ `O(n²)`, as there are about `n² / 2` steps
- `O(n)`, as the inner loop gets shorter and shorter
- `O(n log n)`, as the inner loop runs only half as often on average
- `O(2ⁿ)`, as each item is combined with all others
> There are `n − 1`, `n − 2`, … , 1 steps, which is `n(n − 1) / 2` together. Constant factors don't change how it grows: twice as many items still take four times as long.

# Halve It Until Nothing Is Left
easy | Algorithms, Complexity
```python
while n > 1:
    n = n // 2
```
How often does this loop run for a large `n`?
+ About `log₂ n` times
- About `n / 2` times
- About `√n` times
- It depends on whether `n` is even
> Each round halves the rest. For a million, that is 19 rounds, and for a billion 29. Whenever a fixed *share* goes away in each step, the number of steps grows with the logarithm.

# How Large May n Be?
medium | Algorithms, Complexity
A problem has up to 200,000 numbers, and the limit is 2 seconds. Which solution is the slowest one that should still pass?
+ Sort the numbers, then walk over them once
- Compare each number with each other one
- Try all subsets, but stop early
- For each number, sort the rest again
> Sorting takes about `200,000 × 18`, so 4 million steps. All pairs are 20 billion, which is far too many at roughly 100 million simple steps a second. The limits of a problem tell you which growth is meant.

# What Makes a Good Key?
medium | Algorithms, Hash Table
You want to group words that have the same letters, such as "listen" and "silent". What do you use as the key of a hash map?
+ The letters of the word, sorted
- The length of the word
- The sum of the positions of its letters in the alphabet
- The word itself
> A key has to be equal for all words of a group, and different for all others. The length and the sum are also equal for words that don't belong together, such as "ad" and "bc". The word itself is different for each word.

# Insert at the Front
easy | Algorithms, Array
You add 100,000 items to an array, one by one, each time at the **front**. Why does it take so long?
+ Each time, all items that are there move by one place
- Each time, the array has to be sorted again from the beginning
- Each time, the hash of the array has to be computed
- Each time, the array is searched for doubles
> An array keeps its items next to each other, so making room at the front moves all of them. Together, that is `O(n²)`. Add at the end and reverse once, or use a deque.

# Why Is the Window Linear?
medium | Algorithms, Sliding Window
A sliding window has a `while` inside of a `for`. Why is it still `O(n)`?
+ The left end only moves forward, so the inner loop runs at most `n` times in total
- The inner loop runs at most once for each step of the outer loop, and both are `O(n)`
- The window never gets longer than a fixed size
- The input is sorted, so the inner loop can stop early
> A single step of the outer loop can pull the left end in by a lot. But each item leaves the window at most once, so over the whole run there are at most `n` steps to the right and `n` on the left.

# When the Window Fails
medium | Algorithms, Sliding Window
"Find the shortest part of the list with a sum of at least 100." In which case does the usual sliding window give wrong answers?
+ If there are negative numbers
- If there are equal numbers
- If the numbers aren't sorted
- If no part has such a sum
> The window relies on this: a longer window has a larger sum, and a shorter one a smaller sum. With negative numbers, neither is true. Then a method with running sums and a deque helps. Order and doubles don't matter, and if the window never reaches 100, there is just no answer.

# What Comes Out First?
easy | Algorithms, Stack
You push 1, 2, 3 onto a stack, pop once, push 4, and pop until it is empty. In which order do the numbers come out?
+ 3, 4, 2, 1
- 3, 2, 1, 4
- 1, 2, 3, 4
- 4, 3, 2, 1
> The first pop returns 3. Then 4 is put on top of 1 and 2, so it is next, and then 2 and 1.

# Two Stacks Make a Queue
medium | Algorithms, Queue
A queue is built from two stacks: one takes what comes in, and if the other one is empty, everything is moved over. What does a `dequeue` cost?
+ `O(1)` on average over many calls, and sometimes `O(n)`
- Always `O(1)`
- Always `O(n)`, as all items have to be moved from one stack to the other
- `O(log n)`
> Each item is moved only once. So a slow call, which moves many, pays for many quick ones after it. This is called amortized cost.

# How Many Looks?
easy | Algorithms, Binary Search
A sorted list has 1,000 names. How many names do you have to look at, at most, to find one with binary search?
= 10 names
> Each look halves what is left, and 2¹⁰ is 1,024, which is just more than 1,000. Twice as many names need only one more look.

# Search the Answer
medium | Algorithms, Binary Search
"What is the smallest truck with which all parcels can be delivered in 5 days?" The parcels aren't sorted. Why can you still use binary search, over the size of the truck?
+ If one size is enough, every larger size is, too
- The parcels can be sorted by weight first, without changing the answer
- The number of days is small
- Every size can be checked in constant time
> Binary search needs a condition that is false up to some point, and true from there on. "Is this size enough?" is one. Checking a size takes a walk over the parcels, and sorting them could change which ones are on the same day.

# What a Linked List Is Good At
easy | Algorithms, Linked List
You already have a pointer to a node in the middle of a long, doubly linked list. What is faster than with an array?
+ Removing this node
- Finding the node with the number 500
- Walking over all items
- Sorting with binary search
> Only the two neighbors have to be changed, while an array would move everything behind it. All else is slower: there is no direct way to a place, and the nodes are spread over memory. That's why caches that move items to the front use such a list, together with a hash map.

# Tortoise and Hare
medium | Algorithms, Linked List
One pointer takes one step at a time, and the other takes two. Both are in a circle of a linked list. Why can't the fast one jump over the slow one forever?
+ The gap between them shrinks by exactly one in each round
- The circle always has an even number of nodes
- The fast one waits at the beginning of the circle
- The slow one turns around at the end of the circle, and then meets the fast one
> Behind the slow one, the fast one comes closer by 2 − 1 = 1 node each round. So the gap becomes 3, 2, 1, 0, and never skips zero. That works for a circle of any length.

# What Stops It?
easy | Algorithms, Recursion
```python
def total(numbers):
    return numbers[0] + total(numbers[1:])
```
What is missing?
+ The case of an empty list
- A variable for the sum
- A loop over the numbers
- A cache for the results
> Each call has a shorter list, and the last one asks an empty list for its first item. `if not numbers: return 0` ends it. By the way, `numbers[1:]` copies the list each time, so it's also `O(n²)`.

# The Same Again and Again
medium | Algorithms, Recursion
`fib(n)` calls `fib(n - 1)` and `fib(n - 2)`, and keeps nothing. You put a cache in front of it. How does the number of computed values change for `fib(40)`?
+ From hundreds of millions to about 40
- From 1,600 to about 40
- From about 80 to about 40
- It stays the same, but each call is faster
> Without a cache, the calls form a tree that grows by a factor of about 1.6 with each `n`, which is more than 300 million for 40. With it, each of the values from 0 to 40 is computed once. That is all there is to dynamic programming from the top down.

# Sorted by Walking
easy | Algorithms, Tree
In which order do you visit a binary search tree to get its values sorted?
+ Left side, node, right side
- Node, left side, right side
- Left side, right side, node
- Level by level
> Everything on the left is smaller than the node, and everything on the right larger. So the order "left, node, right" (inorder) is sorted. The k-th smallest value is then just the k-th one on this walk.

# The Tree Became a List
medium | Algorithms, Tree
You insert 1, 2, 3, … , 10,000 in this order into a plain binary search tree. What happens?
+ Every node has only a right child, so searching takes up to 10,000 steps
- The tree is balanced, as the numbers are evenly spread, so searching takes 14 steps
- The tree is balanced, as 10,000 is an even number
- Inserting fails, as the numbers are sorted already
> Each new number is larger than all others, so it goes to the far right. The tree has 10,000 levels instead of 14. Trees that balance themselves, such as red-black trees, turn parts around while inserting, and avoid that.

# Which Heap for the Largest?
medium | Algorithms, Heap
You read a billion numbers, one at a time, and want to know the 100 largest. What do you keep?
+ A heap with 100 numbers and the smallest on top
- A heap with 100 numbers and the largest on top
- A heap with all numbers and the largest on top
- A sorted list of all numbers
> A new number has to beat the weakest of the best 100, so that one should be easy to find and to remove. With the largest on top, you would have to search for the weakest. Keeping all of them needs far too much memory.

# What a Heap Doesn't Know
medium | Algorithms, Heap
A heap has the smallest number on top and 1,000 numbers in total. What takes longest?
+ Checking whether the number 42 is in it
- Looking at the smallest number
- Removing the smallest number
- Adding a number
> A heap only knows that each node is at most as large as its children. 42 could be nearly anywhere, so you look at up to all 1,000. Looking at the top is one step, and the other two go along one path, about 10 steps.

# Which Search for the Shortest Way?
easy | Algorithms, Graph
You look for the fewest changes between two metro stations. Each connection counts as one. What do you use?
+ Breadth-first search
- Depth-first search
- Topological sort
- Union find
> Breadth first visits everything at distance 1, then 2, and so on. So it arrives first on a shortest way. Depth first finds *some* way, and often a long one. If connections cost different amounts of time, use Dijkstra.

# Mark It When?
medium | Algorithms, Graph
In a breadth-first search, a place is only marked as visited when it comes **out** of the queue. What goes wrong?
+ The same place can be put into the queue many times
- The shortest way is no longer found
- The search runs in a circle forever, if there is one in the graph
- Some places are never visited
> Until it comes out, each of its neighbors puts it in again. The answer stays right, but in a grid without walls, the queue can grow enormously and the time runs out. Mark it when it goes in.

# No Order at All
medium | Algorithms, Graph
You sort tasks by what they depend on: again and again, you take one that waits for nothing. Some are left, and all of them wait for something. What does that mean?
+ Some of them wait for each other in a circle
- There are at least two tasks that don't depend on each other
- You began with the wrong task
- There is more than one valid order
> If nothing free is left, then each of the remaining tasks waits for another remaining one. Following these arrows must lead back at some point. It doesn't matter with which free task you begin, and if there are several valid orders, the method finds one of them.

# How Many Subsets?
easy | Algorithms, Backtracking
How many subsets does a set of 10 different things have, including the empty one and the whole?
= 1024 subsets
> Each thing is either in or out: two ways, ten times, so 2¹⁰. For 20 things it is about a million, which is still fine for trying all. For 40, it is a trillion.

# Take It Back
medium | Algorithms, Backtracking
```python
def go(start):
    result.append(chosen)
    for i in range(start, len(items)):
        chosen.append(items[i])
        go(i + 1)
        chosen.pop()
```
In the end, `result` has the right number of entries, but all of them are empty. Why?
+ The same list was added each time, and it is empty at the end
- `pop` removes the entries from `result`
- `go(i + 1)` begins with a new, empty `chosen`
- The loop ends before anything is chosen
> `result` has the same object many times, and everybody sees its last state. Add a copy: `chosen[:]`. In Java, it is `new ArrayList<>(chosen)`.

# When Is It Dynamic Programming?
medium | Algorithms, Dynamic Programming
A recursion is too slow. When does it help to remember its answers?
+ If the same smaller problems come up many times
- If each call halves the problem
- If the input is sorted
- If the recursion is very deep
> With a cache, each smaller problem is solved only once. In merge sort, all parts are different, so a cache would never be used. And depth is a problem of the stack, which a cache doesn't solve.

# From Which Side?
medium | Algorithms, Dynamic Programming
Each coin can be used **only once**, and `can[s]` says whether the sum `s` is possible. For each coin, you go over all sums and set `can[s] = can[s] or can[s - coin]`. In which direction do you go?
+ From the largest sum down
- From the smallest sum up
- It doesn't matter
- From the middle to both sides
> From the top, `can[s - coin]` is still from before this coin. From the bottom, it could already contain the same coin, so that the coin is used twice. That way is right if there are as many coins of each kind as you like.

# Which Meeting First?
medium | Algorithms, Greedy
You want to fit as many meetings as possible into one room. Which one do you take first?
+ The one that ends first
- The one that starts first
- The shortest one
- The one that overlaps with the fewest others
> Ending early leaves the most time for the rest. You can always replace the first meeting of a best plan with the one that ends first, and it stays valid. All the others have counterexamples: one that starts first can last all day, and a short one can lie across two long ones.

# Greedy With Coins
medium | Algorithms, Greedy
There are coins of 1, 3 and 4. You always take the largest one that still fits. For which amount do you get **more coins than needed**?
+ 6
- 4
- 5
- 7
> For 6, it takes 4 + 1 + 1, while 3 + 3 are only two coins. 4 is a single coin, 5 is 4 + 1, and 7 is 4 + 3. With usual currencies the method works, as their coins were chosen that way. In general, you need dynamic programming.
