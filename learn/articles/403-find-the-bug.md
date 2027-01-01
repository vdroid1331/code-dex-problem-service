# Find the Bug, Don't Guess
Software engineering
A way that works for a wrong number as well as for an outage at night.
quiz: read-the-trace, the-first-step, one-thing-at-a-time, it-works-on-my-computer
---
Guessing feels fast. But after the third guess you have changed three things, and know less than before.

## The loop

```mermaid
flowchart LR
  R[Repeat it] --> H[One idea] --> T[One test that could prove it wrong] --> L{Was it right?}
  L -->|no| H
  L -->|yes| F[Repair the cause] --> C[Add a test]
```

1. **Make it happen again.** As small as possible: one input, one command. Whoever can repeat a bug has half of the solution.
2. **Read the message.** All of it. In a trace, the last line of Python or the first line of Java says what, and the first line of *your* code says where.
3. **Halve the distance.** Is the value still right in the middle? Then it happens after that. It works for code, for data, and for history, with `git bisect`.
4. **Change one thing at a time**, and change it back if it wasn't that.
5. **Repair the cause.** If a value is `null` where it can't be, don't just add an `if`. Ask who put it there.

## Ask what is different

"It works on my computer" is a hint: version, time zone, language, data, rights, environment variables, or how much happens at once. Write down what differs, and remove one difference after the other.

## Typical suspects

| You see | Look at |
|---|---|
| Only sometimes | Two things at the same time, time, the order of a set |
| Only the first, or only the last | An edge: `<` or `<=`, empty input |
| Slower every day | Something grows: a list, a table without an index |
| Only since Tuesday | What was released or configured on Tuesday? |
| Goes away while you look | Your look changes the timing |

## In an outage, the order changes

First stop the damage: go back to the last version, turn the feature off. Look for the cause after that. Tell others what you know and when you will write again, even if it's "nothing new". Later, write down what happened, without naming someone to blame: if one person's typo can bring down everything, the system has the problem.

## Explain it to a duck

Say aloud, line by line, what the code does. In the middle of a sentence, you will stop: "and here it is of course… oh."
