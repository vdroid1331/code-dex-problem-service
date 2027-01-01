# What to Watch Next
track: Machine learning
level: hard
hours: 35
skills: recommendations, ranking, evaluation, serving
Recommend films to people, from "what everybody likes" to a system in two steps.
---
With an open collection of film ratings. Read its conditions: many may only be used for learning and research.

```mermaid
flowchart TB
  A[All films] --> C[Find 200 that could fit] --> R[Rank them] --> F[Rules: seen, too similar] --> T[Ten films]
```

**Not part of it:** posters, and a model with billions of numbers.

**In an interview, you can talk about** why "most popular" is hard to beat, how you tested without real users, and what you show to somebody new.
## base: What everybody likes
read: how-a-model-learns
- [ ] The newest ratings of each user are the test, and not random ones
- [ ] The most popular films are your baseline, with its result
- [ ] You measure the order of the first ten, and not how close the stars are
> hint: A random split lets the model see the future.
## similar: Similar people
solve: cosine-similarity-matrix, matrix-factorization-for-recommendations
- [ ] Factors of users and films are learned, in your own code
- [ ] They are better than the baseline in the first ten
- [ ] For five films you know, the most similar ones make sense
## two: Two steps
read: trees-and-forests
solve: ranking-quality-with-ndcg, gradient-boosting-with-stumps
- [ ] The first step finds 200 films, and you know how many of the right ones are among them
- [ ] The second one ranks them with more features, such as the year and the genre
- [ ] You know how much each step adds
## people: For real people
solve: relevant-but-not-all-the-same
- [ ] Somebody without any rating gets something sensible
- [ ] Ten recommendations aren't ten times the same kind
- [ ] You looked at whether it works as well for people with few ratings as for those with many
## serve: Serve it
read: from-the-notebook-to-production, caching
- [ ] Ten films are there within 100 ms
- [ ] A film that was just rated is gone at once
- [ ] The README says how you would test it with real users, and what would stop you from releasing it
