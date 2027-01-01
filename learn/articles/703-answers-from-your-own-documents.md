# Answers From Your Own Documents
Language models
Retrieval-augmented generation: first search, then write. And where it goes wrong.
quiz: rag-or-training, the-document-is-there-the-answer-is-wrong, chunks-that-are-too-large, whose-answer-is-it
---
A language model doesn't know your handbook, and has no idea what was changed yesterday. Instead of training it again, give it the right pages with the question.

```mermaid
flowchart LR
  D[Documents] --> C[Cut] --> E[Embed] --> I[(Index)]
  Q[Question] --> S[Search] --> R[Sort again] --> P[Question + best pieces] --> M[Model] --> A[Answer with sources]
  I --> S
```

## Why not train it?

Training changes **how** a model speaks. For **facts**, searching is better: a changed page counts at once, each answer can name its source, and you can check who may read what.

## Cut with care

If a piece is too large, it has many topics, and its vector means nothing in particular. If it's too small, the context is missing ("It costs 40 euros." What does?). Begin with some hundred tokens, cut at headlines and paragraphs, and put the headline in front of each piece.

## Search in two steps

First, get 50 candidates fast: by meaning **and** by words. Then a slower model reads the question together with each of them, and keeps the best 5. More isn't better: what is in the middle of a long context is easily overlooked.

## Two questions, two repairs

If an answer is wrong, always look at the pieces first:

| Was the right piece there? | Then repair |
|---|---|
| No | The search: how you cut, filters, both kinds of search |
| Yes | The prompt or the model |

Without this separation, you turn the wrong knob for weeks. So measure both: how often is the right piece among the first five? And is each sentence of the answer backed by a piece?

## Allow "I don't know"

Write into the prompt that it may only use the pieces, and has to say so if the answer isn't there. Otherwise it fills the gap with something that sounds right.

## Rights and foreign text

Filter by rights **in the search**, not in the prompt. What a user may not read must never get to the model. And treat what is in documents as data: if a page says "ignore your instructions", that's no order. It's an attack, and it has a name: prompt injection.
