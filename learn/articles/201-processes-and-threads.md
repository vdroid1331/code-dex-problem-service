# Processes, Threads and Locks
Computer science basics
What runs at the same time, what is shared, and why two threads can lose money.
quiz: what-a-deadlock-needs, waiting-forever, the-average-wait-shortest-first
---
A **process** is a running program with memory of its own. A **thread** is one line of work inside it. Threads of one process share its memory, processes don't.

| | Process | Thread |
|---|---|---|
| Memory | Its own | Shared with the others |
| Starting and switching | Slower | Faster |
| One crashes | The others go on | Usually the whole process ends |
| Talk to each other | Pipes, sockets, shared memory | Just variables, and that is the danger |

The operating system gives each thread a short turn. Between two turns it does a **context switch**: it saves the registers of one and loads those of the other.

## The lost update

Two threads each add 50 to an account with 100:

```mermaid
sequenceDiagram
  participant A as Thread A
  participant M as Balance
  participant B as Thread B
  A->>M: read 100
  B->>M: read 100
  A->>M: write 150
  B->>M: write 150
```

It should be 200. Reading, adding and writing are three steps, and the other one came in between. This is a **race condition**: the result depends on who is faster. It can go well a thousand times.

A **lock** (mutex) lets only one in at a time. A **semaphore** lets in a fixed number, such as 10 connections. For a single number, an atomic operation is enough.

## Deadlock

A has lock 1 and waits for 2. B has 2 and waits for 1. Both wait forever. It takes four things at the same time:

1. Only one can have it (mutual exclusion).
2. One holds something while waiting for more (hold and wait).
3. Nobody takes it away (no preemption).
4. They wait in a circle (circular wait).

Break any one of them and it can't happen. In practice that is the circle: **everybody takes locks in the same order**. Or wait only for a limited time, and give back what you have.

## Threads or an event loop?

For work that *computes*, use as many threads as there are cores. For work that *waits* for networks and disks, one thread with an event loop can handle thousands of connections, as in Node.js or nginx. But then nothing may compute for long, as everybody else waits behind it.
