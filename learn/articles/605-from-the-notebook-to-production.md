# From the Notebook to Production
Machine learning
The model is the small part. What is around it, and what breaks there.
quiz: it-worked-in-the-notebook, shadow-canary-or-a-b, which-drift-is-it, no-labels-for-three-months
---
```mermaid
flowchart LR
  D[(Data)] --> F[Features] --> T[Train] --> E{Better than the old one?}
  E -->|yes| G[Registry] --> S[Serve] --> M[Watch] --> D
  E -->|no| D
```

## Is a model needed?

A rule such as "more than 5 wrong passwords" needs no training, no labels and no watching. Begin there. It is also what your model has to beat.

## The same features twice

In the notebook, "orders in the last 30 days" comes from a table of today. In production, it is computed live by other code. A small difference, and the model gets inputs that it has never seen. This is **training-serving skew**, and it raises no error. The safest way: one function for both. Or save the features at the moment of the prediction, and train on those.

And be careful with time: for an example from March, only what was known **in March** counts.

## At once or overnight?

If the answer can be computed for everybody in advance, do that: a table is easier to run than a service. Only what depends on the last minute has to be live.

## Release it in small steps

1. **Shadow:** it gets real requests, and nobody sees its answers. Is it fast, does it crash, is it very different?
2. **Canary:** 1 percent of users get it. Does something break?
3. **A/B test:** is it better for the *business*? A better AUC is no proof.
4. Everybody. With a way back that takes a minute.

## It gets old

The world changes, the model doesn't. Either the **inputs** change (other customers), or the **relation** does (the same customer behaves differently). Often, you only learn the truth after months. Until then, watch what you can: the distribution of inputs, of predictions, the share of empty values.

Not every change is a problem. An alarm that goes off every day is soon ignored by all. Connect alarms to what hurts.

## Build it again in a year

Write down the version of the code, of the data, of the libraries, and the settings. If you can't build a model again, you can't repair it either.
