# Text Into Numbers
Language models
Pieces of words, vectors with a meaning, and how a computer notices that "car" and "auto" belong together.
quiz: what-is-a-token, what-an-embedding-does, search-for-an-error-code
---
A model computes with numbers. So text has to become numbers, in two steps.

## 1. Cut it into pieces

Whole words? There are too many, and each typo is a new one. Single letters? They say little, and texts get very long. So in between: **pieces that occur often**.

Byte pair encoding begins with letters and merges the most frequent neighbors, again and again: `l o w` → `lo w` → `low`. So "lowest" becomes `low` + `est`, and nothing is ever unknown. Such a piece is a **token**. In English, one is about three quarters of a word. In other languages, a text often needs more, and costs more.

That also explains why models are bad at counting letters: they don't see any.

## 2. Each piece gets a vector

A vector is a list of a few hundred numbers. At the start they are random. During training, words that stand in **similar surroundings** move close together: "the ___ barked" fits for dog and for puppy.

The angle between two vectors says how related they are:

```math
\cos(a, b) = \frac{a \cdot b}{\lVert a \rVert \, \lVert b \rVert}
```

1 means the same direction, 0 means nothing in common.

## From word to sentence

In the first methods, such as word2vec, "bank" had just one vector, whether with money or with a river. In a transformer, the surroundings change it: each word gets a new vector in each layer, depending on the others.

For whole texts, models were trained so that a question is near its answer. This is the base of **semantic search**:

```mermaid
flowchart LR
  T[Your texts] --> M[Embedding model] --> V[(Vectors)]
  Q[Question] --> M2[Same model] --> N[Nearest vectors] --> A[Texts that fit]
  V --> N
```

## Where old methods win

Somebody searches for error `E-4711`. For vectors, this is nearly the same as `E-4712`. Counting words (BM25) finds it at once. It gives a word more weight if it's rare in all texts, and frequent in this one. Good search engines use both, and combine the two lists.

A vector only fits vectors **of the same model**. If you change the model, you have to compute all of them again.
