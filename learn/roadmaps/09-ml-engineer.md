# ML Engineer
12 weeks
Models that are good on paper and stay good in production.

## The ground
### maths: Maths for it
read: how-a-model-learns
plan: Maths for Machine Learning / Derivatives: 2
plan: Maths for Machine Learning / Probability: 3
plan: NumPy and PyTorch / Broadcasting and masks: 4
Not more than you need: gradients, matrices, probabilities, and how to write them without loops.
### first: The first models
read: overfitting
plan: Machine Learning / Linear models: 4
plan: Machine Learning / How good is a model?: 4
Write them yourself once. After that, use a library with a clear conscience.

## Models
### models: Trees, and the rest
after: first
read: trees-and-forests
plan: ML Engineer / Models you should be able to write: 5
plan: Machine Learning / Neighbors, Bayes and trees: 4
For tables, this is often the end of the road already.
### networks: Networks
after: maths, first
plan: Deep Learning / Activations and losses: 3
plan: Deep Learning / Gradients: 2
plan: Deep Learning / Optimizers: 2
Backpropagation by hand, one time. It's a favorite question.
### measure: Is it any good?
after: first
read: is-the-model-any-good
plan: ML Engineer / Is it any good?: 6
plan: ML Engineer / Split the data: 4
First say which mistake is expensive.

## Before the model
### problem: What should it do?
after: measure
plan: ML Engineer / What should it do?: 4
plan: ML Engineer / Labels: 4
plan: ML Engineer / Features: 4
This is where most projects are won or lost.
### large: Train on large data
after: networks
plan: ML Engineer / Train on large data: 5
plan: ML Engineer / Build it again in a year: 4
Several cards, interrupted runs, and a model that somebody can build again.

## In production
### serve: Release and serve
after: problem, large
read: from-the-notebook-to-production, queues-and-failure
plan: ML Engineer / Answer fast: 5
plan: ML Engineer / Release it: 5
Shadow, canary, test, and a way back.
### watch: Keep an eye on it
after: problem
plan: ML Engineer / Keep an eye on it: 7
plan: ML Engineer / Fair and explainable: 2
build: recommendations
Labels come late. What do you watch until then?

## The interview
### design: Design a whole system
after: serve, watch
read: system-design-step-by-step
plan: ML Engineer / Design a whole system: 3
plan: ML Engineer / Recommend and rank: 4
Recommendations, fraud, search: always from the goal to the watching.

## Ready
### interview: Ready
after: design
read: how-to-solve-it-aloud, stories-for-hr
plan: ML Engineer / About you: 1
solve: pair-with-target-sum, count-the-islands
Ordinary coding rounds are part of it, too.
