# Live Counts From a Stream
track: Data engineering
level: hard
hours: 30
skills: streams, windows, state, recovery
What happens right now? Count events by the minute, although they arrive late, twice and out of order.
---
You write a generator that sends clicks of an invented shop, and a program that counts them. The generator is unfriendly: it sends some events twice, some an hour late, and sometimes ten times as many.

```mermaid
flowchart TB
  G[Generator] --> L[(Log, such as Kafka)] --> P[Your program] --> T[(Counts)]
  P <--> S[(State)]
```

**Not part of it:** Flink or Spark at first. Building the core yourself shows what they do.

**In an interview, you can talk about** event time and arrival time, and why "exactly once" is a promise about the result, and not about the sending.
## send: An unfriendly source
read: queues-and-failure
solve: who-reads-which-partition
- [ ] The generator can send late, double and mixed-up events, with a share you choose
- [ ] With the same seed, it sends the same events again
- [ ] It knows the right counts, so you can compare later
## window: Count in windows
solve: windows-and-late-events
- [ ] Events are counted by the minute in which they happened
- [ ] Late ones still change the right minute, up to a limit you chose
- [ ] What is even later isn't lost silently, but counted separately
## once: Each only once
solve: count-each-message-once, never-lose-an-event
- [ ] Doubles don't change the counts
- [ ] The memory for it doesn't grow forever
- [ ] The result is the same as what the generator knows
## crash: Pull the plug
read: more-data-than-one-machine
- [ ] The program can be killed at any time, and goes on without losing or doubling anything
- [ ] You have done it 20 times in a script, and compared the counts each time
> hint: Save the counts and the place in the log in the same transaction.
## grow: More of it
solve: one-key-has-most-of-the-rows
- [ ] Two programs share the work, and a third one can join
- [ ] You know how many events a second it can do, and what stops it
- [ ] A page shows the counts live, and how far behind it is
