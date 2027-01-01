# Solve It Aloud: 45 Minutes, Step by Step
Interviews
What to do in each part of a coding interview, and what the other side writes down.
---
In a coding interview, nobody sees your thoughts. What you don't say doesn't exist. And a working solution without a word is often judged lower than a nearly finished one that was easy to follow.

| Minutes | Do | Say |
|---|---|---|
| 0–5 | Understand | "So the list can be empty, and numbers can be negative?" |
| 5–10 | An example of your own | "Let me go through this by hand." |
| 10–15 | The simple way, then a better one | "All pairs would be quadratic. With a map, one pass is enough. Shall I write that?" |
| 15–35 | Write | "This loop pulls the left end in." |
| 35–40 | Check | "With an empty list, this returns 0." |
| 40–45 | Your questions | "What does a normal week look like here?" |

## Questions worth asking

How large can it get? Are there doubles? Is it sorted? What should happen if there is no answer? May I change the input? Two or three are enough. Ask those whose answer would change your solution.

## If you are stuck

1. Say it: "I'm looking for a way to avoid the second loop."
2. Try a smaller or a sorted input.
3. Go through the list: map, two pointers, stack, heap, binary search on the answer, graph, dynamic programming. What would each need?
4. Take the hint. It is an offer, not a trap. Repeat it in your own words, and go on from there.

A slow solution that works beats a fast one that is half done. Say "I write the simple one first, and improve it if there is time".

## Check it like a debugger

Don't say "looks good". Take a small example, and write down the variables line by line. Then: empty, one item, all equal, the largest. Most mistakes are at the edges.

## What is written down

Usually four things: did you understand the problem, is the code right and readable, how did you test, and how is it to work with you. Three of these you can practise by talking aloud, alone in your room.
