# Queues, Retries and Things That Fail
System design
How to do work later, why everything arrives twice, and how to keep one failure from becoming many.
quiz: the-job-that-kills-every-worker, queue-or-topic, a-timeout-is-missing, how-long-is-too-long
---
Somebody uploads a video. Converting it takes minutes, so nobody should wait for it. Put a job into a **queue**, answer at once, and let workers do it.

```mermaid
flowchart LR
  A[App] --> Q[[Queue]]
  Q --> W1[Worker]
  Q --> W2[Worker]
  W1 -->|failed 5 times| X[[Set aside]]
```

It brings three things: fast answers, a buffer when a lot comes at once, and work that survives a crash.

A **queue** gives each job to one worker. A **topic** (as in Kafka) gives each message to everybody who is interested, and keeps it for a while.

## Everything arrives at least once

A worker does the job, and dies before it says "done". So the queue gives the job to another one. "Exactly once" over a network can't be promised. What you can do: make a second time harmless (**idempotent**).

- "Set the status to paid" can be repeated. "Add 100" can't.
- Give each job an id, and save it in the same transaction as the result. If it's there, stop.

## When others fail

1. **Always set a timeout.** Without one, a slow service holds all your threads, and then you are down as well.
2. **Try again, but later and later:** after 1, 2, 4 seconds, with some chance in it, so that not all come back at the same moment. And only a few times.
3. **Only repeat what can be repeated.** A payment needs a key that says "this is the same one".
4. **Circuit breaker:** after many errors in a row, stop asking for a while. Show something simpler instead.

## Save and send: the gap between

You save an order, and want to send a message. If the program dies in between, one of both is missing. Write the message into a table **in the same transaction** as the order (an *outbox*). Another process sends what is in there.

## A queue hides problems

If more comes in than goes out, a queue only makes the wait longer. So watch the **age of the oldest job**, not only the length. And set aside a job that always fails, or it blocks the others forever.
