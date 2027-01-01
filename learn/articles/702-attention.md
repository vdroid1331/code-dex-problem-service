# Attention, and What a Transformer Does
Language models
How each word looks at the others, in one formula and one small example.
quiz: what-a-kv-cache-keeps, what-residual-connections-solved, temperature-0
---
"The trophy doesn't fit into the suitcase, because **it** is too large." To understand *it*, one has to look at *trophy*. Attention lets each word ask the others: *who of you is important for me?*

## Query, key, value

Each word makes three vectors:

- **Query:** what am I looking for?
- **Key:** what can I be found by?
- **Value:** what do I give, if somebody looks at me?

Compare the query of a word with all keys. Turn the results into shares that add up to 1. Then mix the values with these shares:

```math
\text{Attention}(Q, K, V) = \text{softmax}\left(\frac{Q K^T}{\sqrt{d}}\right) V
```

Why `\(\sqrt{d}\)`? With long vectors, the products get large, and softmax would give everything to a single word. Then hardly any gradient is left.

```python
def attention(q, k, v):
    scores = q @ k.T / np.sqrt(k.shape[-1])
    shares = np.exp(scores - scores.max(-1, keepdims=True))
    shares /= shares.sum(-1, keepdims=True)
    return shares @ v
```

With **several heads**, this happens a few times next to each other: one may look at grammar, one at who is meant.

## One block

```mermaid
flowchart LR
  I[Words] --> A[Attention: collect from others] --> P1((+)) --> F[Network: think for yourself] --> P2((+)) --> O[Next block]
  I --> P1
  P1 --> P2
```

The ways around (**residual connections**) let the gradient get to the first layers. A normalization keeps the numbers in a good range. Stack this 30 or 100 times, and you have a language model.

Attention doesn't know any order, so the position has to be added. Today this is mostly done by turning the vectors a bit for each place (RoPE).

## Writing a text

The model returns a probability for each possible next token. One is chosen, added to the text, and it starts over. While it writes, nobody may look at what comes later: a **mask** hides it.

- **Temperature:** low takes nearly always the most likely, high is more surprising.
- **KV cache:** keys and values of old words don't change, so keep them. It makes writing fast, and needs a lot of memory.

Each word looks at each other one, so twice the text is four times the work in attention. That is why long texts are expensive.
