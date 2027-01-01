# Memory: From the Cache to the Disk
Computer science basics
Why a program sees more memory than there is, and why the same loop can be ten times slower.
quiz: pages-of-an-address-space, page-faults-with-lru, with-a-tlb
---
Fast memory is small, large memory is slow. These are rough numbers, but the steps between them matter:

| Where | About | If one second were the first line |
|---|---|---|
| Cache in the processor (L1) | 1 ns | 1 second |
| Main memory | 100 ns | 2 minutes |
| SSD | 100 µs | 1 day |
| Another data center far away | 100 ms | 3 years |

So programs are fast if they use what is near: what was used lately (locality in time), or what is next to it (locality in space). Walk over a grid row by row, and the processor has already loaded the next items. Walk column by column, and each step may fetch a new line from memory.

## Virtual memory

Each process believes that it has all memory for itself. Its addresses are not real ones. Memory is cut into **pages**, usually 4 KB each, and a table says which real frame has which page:

```mermaid
flowchart LR
  V["Address in the program"] --> T{"In the TLB?"}
  T -->|yes| R["Real memory"]
  T -->|no| P["Look into the page table"]
  P -->|is there| R
  P -->|is not| F["Page fault: load it from the disk"] --> R
```

It brings three things: processes can't read each other's memory, memory needn't be in one piece, and there can be more of it than is built in.

The **TLB** is a small cache for this table, as every access would otherwise need more than one. A **page fault** means that the page isn't in memory. If it has to come from a disk, the thread waits.

## Who has to leave?

If memory is full, one page has to go. **LRU** removes the one that wasn't used for the longest time. **FIFO** removes the oldest, which can even get worse with more memory (Belady's anomaly). If processes together need much more than there is, the computer only moves pages and does nothing else: **thrashing**.

## Stack and heap

The **stack** has the variables of open calls, and cleans up by itself. The **heap** has what lives longer. It is cleaned up by you (C), by rules about owners (Rust), or by a garbage collector (Java, Go, Python, JavaScript). Even with a collector, memory can leak: whatever a list or a cache still points to, stays.
