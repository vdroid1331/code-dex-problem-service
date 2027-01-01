# Trees, Forests and Boosting
Machine learning
Why simple questions in the right order still win on tables.
quiz: bagging-or-boosting, what-the-next-tree-learns, trees-or-a-network
---
A decision tree asks questions, one after the other:

```mermaid
flowchart TD
  A{"Income over 50,000?"} -->|yes| B{"Late payments?"}
  A -->|no| C[No loan]
  B -->|yes| C2[No loan]
  B -->|no| D[Loan]
```

## How does it find the question?

It tries all columns and all limits, and takes the question after which both sides are as **pure** as possible. One measure is Gini: how often are two random rows of a group different?

```math
\text{Gini} = 1 - \sum_k p_k^2
```

A group with only one class has 0. Half and half of two classes has 0.5.

Trees need no scaling, can deal with columns of very different kinds, and a small one can be read by anybody. But a deep tree learns everything by heart, and a few other rows give a totally different tree.

## Many trees are better than one

| | Random forest (bagging) | Boosting (XGBoost, LightGBM) |
|---|---|---|
| Trees are built | Next to each other | One after the other |
| Each tree sees | Random rows and random columns | What the ones before got wrong |
| Trees are | Deep | Shallow |
| Repairs | Chance in a single tree (variance) | What is still missing (bias) |
| Too many trees | Do no harm | Overfit, so stop early |

A forest works like asking a crowd: if the mistakes are different, they cancel each other. That is why each tree has to see something else.

In boosting, each tree learns the **rest**: truth minus the prediction so far. Add a small part of it, and go on.

## What to begin with

For tables, begin with boosting. It is often better than a network, and trains in minutes. For pictures, sound and text, use a network, as single pixels and letters mean nothing on their own.

Before either, build the simplest thing: a logistic regression. It tells you how much the rest is really worth.

## Which column was important?

The built-in importance prefers columns with many values. Better: shuffle one column and see how much worse it gets. And even then: important for the **model** isn't the same as the cause in the world.
