# DSA From Zero
10 weeks
Data structures and algorithms for everyone who can write a loop, but not yet solve a problem. Each step builds on those before it.

## The ground
### speed: How fast is it?
read: how-fast-is-it
solve: two-loops-one-answer, halve-it-until-nothing-is-left, how-large-may-n-be
Learn to see from the code how the work grows. You need this in every step after it.

**Go on when** you can say for each of your loops how often it runs.
### arrays: Arrays and hash maps
read: arrays-and-hashing
solve: pair-with-target-sum, maximum-subarray, numbers-in-both-lists
plan: LeetCode 75 / Hash Map / Set: 3
"What would I have to know already?" Put that into a map. About half of all easy problems end here.

**Go on when** you solve a problem with a map without looking anything up.

## One walk is enough
### pointers: Two pointers and windows
after: speed, arrays
read: two-pointers-and-windows
solve: average-of-every-window, longest-stretch-without-repeats, why-is-the-window-linear, when-the-window-fails
plan: Two Pointers: 5
plan: Sliding Window: 4
The step from "all pairs" to one walk over the list.

**Go on when** you can explain why `left` never has to go back.
### stacks: Stacks and queues
after: arrays
read: stacks-and-queues
solve: balanced-brackets, what-comes-out-first, two-stacks-make-a-queue
plan: Stacks and Monotonic Stacks: 4
Begin with brackets. The monotonic stack is harder, so come back to it if it doesn't click at once.

## Search and connect
### search: Binary search
after: pointers
read: binary-search
solve: how-many-looks, search-the-answer
plan: Binary Search: 5
Learn **one** version by heart, and use it for everything.

**Go on when** you have searched an answer, and not only a list.
### lists: Linked lists
after: pointers
read: linked-lists
solve: turn-a-linked-list-around, tortoise-and-hare, what-a-linked-list-is-good-at
plan: Linked Lists: 4
Draw each step with boxes and arrows before you write code.
### recursion: Recursion
after: stacks
read: recursion
solve: what-stops-it, the-same-again-and-again
Trees, backtracking and dynamic programming all need it. Take your time here.

**Go on when** you no longer follow each call in your head.

## Trees
### trees: Trees
after: lists, recursion
read: trees
solve: tree-floor-by-floor, sorted-by-walking, the-tree-became-a-list
plan: Binary Trees: 6
Nearly each solution is one sentence about the left side, the right side, and the node.
### heaps: Heaps
after: search, recursion
read: heaps
solve: which-heap-for-the-largest, what-a-heap-doesnt-know
plan: Heaps: 4
"The k largest", "the next one in time", "the median of a stream": all of these are heaps.

## The large topics
### graphs: Graphs
after: trees
read: graphs
solve: count-the-islands, which-search-for-the-shortest-way, mark-it-when, no-order-at-all
plan: Graph Theory: 6
Breadth first, depth first, and the order of things that depend on each other.
### backtracking: Backtracking
after: trees
read: backtracking
solve: how-many-subsets, take-it-back
plan: Backtracking: 4
Decide, go on, take it back. One pattern for many puzzles.
### greedy: Greedy and intervals
after: heaps
read: greedy-and-intervals
solve: combine-booked-times, which-meeting-first, greedy-with-coins
plan: Intervals: 3
Short code, but only right if you can say why.

## The last hill
### dp: Dynamic programming
after: backtracking, greedy
read: dynamic-programming
solve: ways-up-the-stairs, fewest-edits-between-words, when-is-it-dynamic-programming, from-which-side
plan: Dynamic Programming: 6
The topic people fear most. You already know both parts of it: recursion, and a map that remembers.

**Go on when** you can write the slow recursion first, and then make it fast.

## Ready
### aloud: Solve it aloud
after: graphs, dp
read: how-to-solve-it-aloud
plan: SDE Intern / Warm up: 4
Now mix the topics, as nobody tells you in an interview which one it is. Use a clock, and talk. [Practice interviews](/interviews) pick the problems for you.
