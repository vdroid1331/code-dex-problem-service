# Work at the Customer
Software engineering
What a forward deployed engineer does, from the first talk to the handover.
quiz: the-customer-wants-a-chatbot, how-will-we-know-it-worked, no-data-before-the-contract, the-spreadsheet-survives
---
A forward deployed engineer builds software **with** one customer, in their systems and with their data. Half of it is code. The other half is finding out what the code should do.

## The wish is not the problem

"We want a chatbot." Ask: *what happens today, step by step? Who does it? How long does it take? What goes wrong?* Better than asking is **watching**. Sit next to the person for two hours, and you see the spreadsheet that nobody mentioned.

Perhaps it turns out that 60 percent of all calls are the question "where is my order?" That needs a page, and no model.

## Agree on a number first

"How will we know in six weeks that it worked?" Measure how it is **now**, before you change anything. "Tickets take 11 minutes, we want 7." Without the first number, nobody can prove the second one.

Write down what is **not** part of it, too. Most trouble comes from things that everybody took for granted.

## Week one

```mermaid
flowchart LR
  A[Access, real data] --> B[The thinnest way through everything] --> C[Show it] --> D[What was wrong?] --> B
```

Ask for access on the first day, as it takes longest. Then build the riskiest part first, but go through all layers: one real document in, one real answer out. After a few days, show it to the people who will use it, and not only to their boss.

## The data is different

Dates in two forms, customers under five names, a column called `flag2`. Look at it before you promise anything. Refuse the **row**, not the whole file, and tell them which ones and why. Two systems have two totals? Find out *who is right*, and don't quietly choose.

## Talk about it

- Say bad news early, with a proposal.
- To the head of finance, speak about hours and money. To their engineers, about the interface.
- "That isn't possible" ends a talk. "That would take three weeks, this would take two days" goes on.

## Leave it in good hands

It's finished when they can run it **without you**. That needs a page on what to do if it stops, somebody on their side who knows it, and alarms that reach them and not you. And look whether the old spreadsheet is still in use after a month. If it is, ask why. It knows something that your software doesn't.
