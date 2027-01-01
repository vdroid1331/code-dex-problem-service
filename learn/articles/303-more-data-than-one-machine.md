# More Data Than One Machine
System design
Replicas for reading, shards for writing, and what you lose with each.
quiz: the-copy-is-a-bit-behind, a-table-with-100-million-rows, split-by-what
---
First, make the machine larger. That is boring, and it's enough for most companies. After that, there are two different ways, for two different problems.

## Replicas: copies, for more reading

One **leader** takes all writes, and copies go to **followers** that answer reads.

The price: copies come a bit later. You change your name, load the page, and see the old one. So read your own changes from the leader for a while, or send each user to the same follower.

If the leader waits for a follower before it says "done" (synchronous), nothing is lost, but each write is slower. If it doesn't wait, the last writes can be lost when it fails.

## Shards: parts, for more writing

Each machine has a part of the rows. What is the **key** that decides where a row goes?

| By | Good | Bad |
|---|---|---|
| Ranges, such as dates | Reading a range is easy | Everything new goes to the last one |
| Hash of the user | Evenly spread | A range is on all machines |
| Country | Data stays close, laws are easy to follow | India is larger than Iceland |

A good key has many values, spreads the load, and is part of nearly every question. Otherwise you ask all shards each time. Joins and transactions across shards are slow and hard, which is why you do this last.

## One more machine

With `hash(key) % 4`, a fifth machine moves about 80 percent of all keys. In **consistent hashing**, machines and keys sit on a ring, and each key belongs to the next machine. Then a new one takes over only about a fifth.

```mermaid
flowchart LR
  K1[key a] --> A((Machine 1))
  K2[key b] --> B((Machine 2))
  K3[key c] --> C((Machine 3))
  C -.->|a new machine between 2 and 3 takes only a part of 3| B
```

## CAP, without the mystery

If the network between two halves breaks, you have to choose: answer with data that may be old (available), or refuse until it's repaired (consistent). Without a break, you can have both. So it isn't "choose two of three", but "what do you do when it breaks?" For likes: answer. For money: refuse.
