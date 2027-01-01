# System Design, Step by Step
System design
What to do in 45 minutes with a question that has no right answer.
quiz: requests-per-second, one-service-or-many
---
"Design a service for short links." There is no single solution. What counts is how you get to one: with questions, with numbers, and with reasons.

## 1. What should it do? (5 minutes)

Agree on two or three things it must do, and say what you leave out. Then ask about the other kind of requirements: how many users, how fast, may an answer be a bit old, what happens if it's down?

## 2. Rough numbers (3 minutes)

100 million new links a month are about 40 a second. If each is read 100 times, that is 4,000 reads a second. With 500 bytes each, five years are 3 TB. What follows? **Reading matters most, and the data fits on few machines.** If a number changes nothing, leave it out.

Good to know: a day has about 100,000 seconds, so one million a day is about 12 per second.

## 3. The interface and the data (5 minutes)

```
POST /links {url}      → {code}
GET  /{code}           → 301 or 302 to the long address
```

One table: `code` (key), `url`, `created_at`, `owner`. Reads are by key only, so nearly any database will do.

## 4. The whole picture (10 minutes)

```mermaid
flowchart LR
  U[Users] --> L[Load balancer] --> A[App servers]
  A --> C[(Cache)]
  A --> D[(Database)]
  D --> R[(Replicas)]
  A --> Q[[Queue]] --> S[Statistics]
```

Draw the way of **one request** through all of it, and say it aloud.

## 5. Into the depth (15 minutes)

Choose the hard part. Here: how are codes made? Random ones can collide. A counter has no collisions, but everybody can guess the next one, and one counter for all servers has to be fast. Each server could fetch a block of 1,000 numbers. Name two ways, pick one, and say **why**.

## 6. What breaks? (5 minutes)

The cache is gone: does the database survive? One link is in the news: is one machine too busy? A whole region is down? And how do you notice?

## What is judged

Not whether you know the "right" picture. But: did you ask? Do numbers lead to decisions? Do you know what each choice costs? "It depends" is fine, if you go on with "on what".
