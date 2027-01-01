# Language Without a Network
Language models
Counting words still solves many tasks in an afternoon, and it is what every large model has to beat.
quiz: short-tickets-thirty-categories, what-needs-no-model, a-strong-baseline-this-week
---
Sort support tickets into thirty boxes. Do you need a language model? Perhaps. But try this first: it takes an hour, costs nothing to run, and explains itself.

## 1. Clean and cut

Lowercase, remove markup, cut into words. Be careful with "cleaning": without "not", a complaint becomes praise. And in "US", the capitals matter.

## 2. Count, and weigh

A text becomes a list of numbers: how often each word of the vocabulary occurs (**bag of words**). "The" is everywhere and says nothing, so give rare words more weight:

```math
\text{tf-idf}(w, d) = \text{tf}(w, d) \cdot \log \frac{N}{\text{df}(w)}
```

`\(N\)` is the number of texts, and `\(\text{df}(w)\)` in how many of them the word is. Add pairs of words ("not good"), and some of the order is back.

## 3. A simple model

**Naive Bayes** asks: how likely are these words in spam, and how likely in the rest? It pretends that words don't depend on each other. That is wrong, and works anyway. Add 1 to each count, or a single new word makes the whole product zero.

**Logistic regression** on tf-idf is usually a bit better, and its weights tell you which words spoke for which box.

## 4. Guess the next word

Count which word follows which two words (**n-grams**). It is the grandparent of all language models. Its problem: most sequences never came up. So go back to shorter ones, or smooth the counts.

How good is such a model? **Perplexity**: between how many words did it have to choose, on average? Lower is better.

## How to measure

| Task | Measure |
|---|---|
| Classify | F1 for each class |
| Find names | F1 on whole names, not on single words |
| Translate | BLEU, chrF: shared pieces with a good translation |
| Summarize | ROUGE, and people |

Measures that count shared words punish a good sentence with other words. So never trust them alone.

## When to take the next step

If texts are short, if the same thing is said in many ways, or if the order decides. Then use embeddings with a simple model on top. After that, a small model you train further. And a large language model if there are hardly any examples. Each step costs more, so let the numbers show that it's worth it.
