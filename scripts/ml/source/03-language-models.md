=== Train a Byte Pair Encoding | medium | Generative AI, Natural Language Processing | train_bpe(words: dict, merges: int) -> list
Language models don't read words, but pieces of them. `words` says how often each word occurs in a text. At first, each word is split into its characters. Then repeat `merges` times:

1. Count how often each pair of neighboring pieces occurs, over all words and times their number.
2. Take the most frequent pair. If several are, take the one that comes first in alphabetical order, compared by the first piece, then by the second.
3. Merge it into one piece everywhere, from left to right.

Return the pairs in the order in which they were merged. Stop early if there is no pair left.
--- paper
[Neural Machine Translation of Rare Words with Subword Units](https://arxiv.org/abs/1508.07909) (2015)
--- notes
`min(pairs, key=lambda pair: (-pairs[pair], pair))` finds the pair. In `aaa`, the pair `a a` occurs twice, but merging from the left leaves `aa a`. Real tokenizers do the same with bytes instead of characters, and only update the counts that a merge has changed.
--- numpy
def train_bpe(words, merges):
    pieces = {word: list(word) for word in words}
    result = []
    for _ in range(merges):
        pairs = collections.Counter()
        for word, parts in pieces.items():
            for pair in zip(parts, parts[1:]):
                pairs[pair] += words[word]
        if not pairs:
            break
        best = min(pairs, key=lambda pair: (-pairs[pair], pair))
        result.append(list(best))
        for word, parts in pieces.items():
            merged = []
            for part in parts:
                # Not if the last piece was just merged from the same pair
                if merged and (merged[-1], part) == best:
                    merged[-1] = (part,)
                else:
                    merged.append(part)
            pieces[word] = ["".join(best) if isinstance(part, tuple) else part for part in merged]
    return result
--- check
def train_bpe(words, merges):
    texts = {word: "|" + "|".join(word) + "|" for word in words}
    result = []
    for _ in range(merges):
        counts = {}
        for word, text in texts.items():
            parts = text.strip("|").split("|")
            for i in range(len(parts) - 1):
                key = (parts[i], parts[i + 1])
                counts[key] = counts.get(key, 0) + words[word]
        if not counts:
            break
        a, b = sorted(counts, key=lambda key: (-counts[key], key[0], key[1]))[0]
        result.append([a, b])
        for word in texts:
            texts[word] = re.sub(rf"(?<=\|){re.escape(a)}\|{re.escape(b)}(?=\|)", a + b, texts[word])
    return result
--- tests
{"low": 5, "lower": 2, "newest": 6, "widest": 3}, 3
{"aaa": 1, "ab": 2}, 5
{"hug": 10, "pug": 5, "pun": 12, "bun": 4, "hugs": 5}, 6
{"a": 3}, 2
{"the": 50, "then": 12, "there": 20, "other": 15, "mother": 9, "weather": 7, "whether": 5, "these": 11, "banana": 6, "bandana": 3}, 25
=== Tokenize With Byte Pair Encoding | medium | Generative AI, Natural Language Processing | encode_bpe(text: str, merges: list, vocabulary: dict) -> list
`merges` is what a byte pair encoding has learned: pairs of pieces, the most important first. To tokenize `text`:

1. Split it into its characters.
2. Among all neighboring pieces, find the pair that comes first in `merges`. Merge all of its occurrences, from left to right.
3. Repeat until no neighboring pieces are in `merges`.

Return the number of each piece in the `vocabulary`, or the number of `"<unk>"` for pieces that aren't in it.
--- notes
The order of the merges decides, not the length of the pieces: the longest piece that would fit is often not the one that is found. Real tokenizers first split the text into words, and keep a cache of them, because the same ones come again and again.
--- numpy
def encode_bpe(text, merges, vocabulary):
    ranks = {tuple(pair): i for i, pair in enumerate(merges)}
    parts = list(text)
    while len(parts) > 1:
        best = min(zip(parts, parts[1:]), key=lambda pair: ranks.get(pair, len(ranks)))
        if best not in ranks:
            break
        merged, i = [], 0
        while i < len(parts):
            if tuple(parts[i:i + 2]) == best:
                merged.append(parts[i] + parts[i + 1])
                i += 2
            else:
                merged.append(parts[i])
                i += 1
        parts = merged
    return [vocabulary.get(part, vocabulary["<unk>"]) for part in parts]
--- check
def encode_bpe(text, merges, vocabulary):
    # One occurrence at a time, the leftmost of the best pair
    parts = list(text)
    order = [tuple(pair) for pair in merges]
    while True:
        found = [(order.index(pair), i) for i, pair in enumerate(zip(parts, parts[1:])) if pair in order]
        if not found:
            break
        _, i = min(found)
        parts[i:i + 2] = [parts[i] + parts[i + 1]]
    return [vocabulary[part] if part in vocabulary else vocabulary["<unk>"] for part in parts]
--- tests
"lower", [["l", "o"], ["lo", "w"], ["e", "r"]], {"<unk>": 0, "low": 1, "er": 2}
"abcx", [["b", "c"], ["a", "b"]], {"<unk>": 0, "a": 1, "bc": 2, "ab": 3}
"banana bandana", [["a", "n"], ["b", "an"], ["an", "a"], ["ban", "ana"], ["d", "ana"]], {"<unk>": 9, "banana": 1, "ban": 2, "dana": 3, " ": 4, "a": 5}
"zzz", [["z", "z"]], {"<unk>": 0, "z": 1, "zz": 2}
"thethenthere the" * 12, [["t", "h"], ["th", "e"], ["r", "e"], ["the", "n"], ["the", "re"], ["e", " "]], {"<unk>": 0, "the": 1, "then": 2, "there": 3, " ": 4, "th": 5}
=== WordPiece Tokenizer | medium | Generative AI, Natural Language Processing | wordpiece(text: str, vocabulary: list) -> list
BERT splits a text at spaces. Then it cuts each word into pieces from left to right, always taking the longest piece that is in the `vocabulary`. Pieces that don't start a word are written with `##` in front, also in the vocabulary.

If at some point no piece fits, the whole word becomes `[UNK]`. Return the pieces of all words.
--- paper
[BERT: Pre-training of Deep Bidirectional Transformers](https://arxiv.org/abs/1810.04805) (2018)
--- notes
Try the whole rest of the word first, and take away one letter at a time until it is in the vocabulary. Use a set for that. This greedy search can fail for words that could be split in another way, which is part of the definition.
--- numpy
def wordpiece(text, vocabulary):
    known, result = set(vocabulary), []
    for word in text.split():
        pieces, start = [], 0
        while start < len(word):
            prefix = "##" if start else ""
            end = next((end for end in range(len(word), start, -1) if prefix + word[start:end] in known), None)
            if end is None:
                pieces = ["[UNK]"]
                break
            pieces.append(prefix + word[start:end])
            start = end
        result += pieces
    return result
--- check
def wordpiece(text, vocabulary):
    longest = sorted(vocabulary, key=len, reverse=True)
    def split(rest, first):
        if not rest:
            return []
        for piece in longest:
            if piece.startswith("##") != first:
                plain = piece[0 if first else 2:]
                if plain and rest.startswith(plain):
                    tail = split(rest[len(plain):], False)
                    return None if tail is None else [piece] + tail
        return None
    return [piece for word in text.split() for piece in (split(word, True) or ["[UNK]"])]
--- tests
"unaffable friends", ["un", "##aff", "##able", "friend", "##s"]
"playing xyz", ["play", "##ing", "##in", "##g"]
"abcd abc ab", ["ab", "abc", "##cd", "##c"]
"", ["a"]
"tokenization of tokenizers is token by token", ["token", "##iz", "##ization", "##ize", "##ers", "##er", "##s", "of", "is", "b", "##y"]
=== Sinusoidal Positional Encoding | easy | Generative AI, Deep Learning | positional_encoding(positions: int, d: int) -> array
Attention doesn't know the order of words, so the first transformer adds these numbers to them. Return a matrix of shape `(positions, d)`, where `d` is even:

```math
PE_{p,\,2i} = \sin\!\left(\frac{p}{10000^{2i/d}}\right) \qquad PE_{p,\,2i+1} = \cos\!\left(\frac{p}{10000^{2i/d}}\right)
```
--- paper
[Attention Is All You Need](https://arxiv.org/abs/1706.03762) (2017)
--- notes
The outer product of the positions and the frequencies gives all angles. Then the sines go to the even columns, and the cosines to the odd ones. Each pair of columns is like the hand of a clock, and moving by a fixed distance turns each hand by a fixed angle.
--- numpy
def positional_encoding(positions, d):
    angles = np.arange(positions)[:, None] / 10000 ** (np.arange(0, d, 2) / d)
    result = np.empty((positions, d))
    result[:, 0::2], result[:, 1::2] = np.sin(angles), np.cos(angles)
    return result
--- torch
def positional_encoding(positions, d):
    angles = torch.outer(torch.arange(positions).double(), torch.exp(-math.log(10000) * torch.arange(0, d, 2) / d))
    return torch.stack([angles.sin(), angles.cos()], dim=-1).flatten(1)
--- tests
3, 2
2, 4
10, 6
1, 8
50, 16
=== Scaled Dot-Product Attention | medium | Generative AI, Deep Learning | attention(q: array, k: array, v: array, mask: bools) -> array
Write the core of every transformer:

```math
\text{Attention}(Q, K, V) = \text{softmax}\!\left(\frac{Q K^\top}{\sqrt{d}}\right) V
```

`q` has shape `(n, queries, d)`, `k` has `(n, keys, d)` and `v` has `(n, keys, e)`. `mask` has shape `(queries, keys)`: where it is false, a query must not see the key. Every query can see at least one key.

Return an array of shape `(n, queries, e)`.
--- paper
[Attention Is All You Need](https://arxiv.org/abs/1706.03762) (2017)
--- notes
Set the scores that are hidden to minus infinity before the softmax, so they get exactly 0 and the rest still adds up to 1. The dot product of two random vectors has the variance `d`. Without dividing by its root, the softmax would soon pick a single key, and its gradient would vanish.
--- numpy
def attention(q, k, v, mask):
    scores = q @ k.swapaxes(1, 2) / np.sqrt(q.shape[-1])
    scores = np.where(mask, scores, -np.inf)
    weights = np.exp(scores - scores.max(-1, keepdims=True))
    return weights / weights.sum(-1, keepdims=True) @ v
--- torch
def attention(q, k, v, mask):
    return F.scaled_dot_product_attention(q, k, v, attn_mask=mask)
--- tests
[[[1, 0]]], [[[1, 0], [0, 1]]], [[[1, 2], [3, 4]]], [[true, true]]
[[[1, 0], [0, 1]]], [[[1, 0], [0, 1]]], [[[1], [5]]], [[true, false], [true, true]]
n(2, 3, 4), n(2, 5, 4), n(2, 5, 6), [[true] + row for row in b(3, 4)]
n(1, 1, 3), n(1, 1, 3), n(1, 1, 2), [[true]]
n(3, 10, 8), n(3, 12, 8), n(3, 12, 8), [[true] + row for row in b(10, 11)]
=== Multi-Head Attention | hard | Generative AI, Deep Learning | multi_head_attention(x: array, wq: array, wk: array, wv: array, wo: array, heads: int, causal: bool) -> array
`x` has shape `(tokens, d)`, and all four weights have shape `(d, d)`.

1. Compute `Q = x · wq`, `K = x · wk` and `V = x · wv`.
2. Split the last dimension of each into `heads` parts of the size `d / heads`, in order.
3. Each head computes the scaled dot-product attention with its parts. If `causal` is true, a token only sees itself and the tokens before it.
4. Put the results of the heads next to each other again, and multiply by `wo`.

Return an array of shape `(tokens, d)`.
--- paper
[Attention Is All You Need](https://arxiv.org/abs/1706.03762) (2017)
--- notes
Reshape to `(tokens, heads, d/heads)` and move the heads to the front, so that all are computed at once. Reshaping directly to `(heads, tokens, …)` mixes up the numbers of different tokens, and is the most common mistake here. Divide by the root of the size of a head, not of `d`.
--- numpy
def multi_head_attention(x, wq, wk, wv, wo, heads, causal):
    n, d = x.shape
    q, k, v = ((x @ w).reshape(n, heads, -1).swapaxes(0, 1) for w in (wq, wk, wv))
    scores = q @ k.swapaxes(1, 2) / np.sqrt(d // heads)
    if causal:
        scores = np.where(np.tri(n, dtype=bool), scores, -np.inf)
    weights = np.exp(scores - scores.max(-1, keepdims=True))
    weights /= weights.sum(-1, keepdims=True)
    return (weights @ v).swapaxes(0, 1).reshape(n, d) @ wo
--- torch
def multi_head_attention(x, wq, wk, wv, wo, heads, causal):
    n, d = x.shape
    layer = nn.MultiheadAttention(d, heads, bias=False, batch_first=True)
    layer.load_state_dict({"in_proj_weight": torch.cat([wq.T, wk.T, wv.T]), "out_proj.weight": wo.T})
    hidden = torch.ones(n, n, dtype=torch.bool).triu(1) if causal else None
    return layer(x[None], x[None], x[None], attn_mask=hidden, need_weights=False)[0][0]
--- tests
[[1, 0], [0, 1]], [[1, 0], [0, 1]], [[1, 0], [0, 1]], [[1, 0], [0, 1]], [[1, 0], [0, 1]], 1, false
[[1, 0], [0, 1]], [[1, 0], [0, 1]], [[1, 0], [0, 1]], [[1, 0], [0, 1]], [[1, 0], [0, 1]], 2, true
n(4, 6), n(6, 6), n(6, 6), n(6, 6), n(6, 6), 3, false
n(5, 4), n(4, 4), n(4, 4), n(4, 4), n(4, 4), 2, true
n(12, 8), n(8, 8), n(8, 8), n(8, 8), n(8, 8), 4, true
=== Transformer Encoder Block | hard | Generative AI, Deep Learning | encoder_block(x: array, w: weights) -> array
Put the parts of the first transformer together. `x` has shape `(tokens, d)`:

```math
\begin{aligned}
a &= \text{softmax}\!\left(\tfrac{(xW_q)(xW_k)^\top}{\sqrt{d}}\right)(xW_v)\,W_o \\
x &\leftarrow \text{norm}(x + a) \\
x &\leftarrow \text{norm}(x + \text{ReLU}(xW_1 + b_1)\,W_2 + b_2)
\end{aligned}
```

There is one head, and no mask. `norm` subtracts from each token the mean of its numbers and divides by the root of their variance plus `1e-5`. It has no weights. `w` has the arrays `q`, `k`, `v`, `o`, `w1`, `b1`, `w2` and `b2`.
--- paper
[Attention Is All You Need](https://arxiv.org/abs/1706.03762) (2017)
--- notes
This is the original order, with the normalization after each sum ("post-norm"). Newer models normalize the input of each part instead and leave the residual path alone, which trains more stably without a careful warmup.
--- numpy
def encoder_block(x, w):
    norm = lambda z: (z - z.mean(-1, keepdims=True)) / np.sqrt(z.var(-1, keepdims=True) + 1e-5)
    scores = (x @ w["q"]) @ (x @ w["k"]).T / np.sqrt(x.shape[1])
    a = np.exp(scores - scores.max(1, keepdims=True))
    a /= a.sum(1, keepdims=True)
    x = norm(x + a @ (x @ w["v"]) @ w["o"])
    return norm(x + np.maximum(x @ w["w1"] + w["b1"], 0) @ w["w2"] + w["b2"])
--- torch
def encoder_block(x, w):
    d = x.shape[1:]
    a = F.scaled_dot_product_attention(x @ w["q"], x @ w["k"], x @ w["v"]) @ w["o"]
    x = F.layer_norm(x + a, d)
    return F.layer_norm(x + F.linear(F.relu(F.linear(x, w["w1"].T, w["b1"])), w["w2"].T, w["b2"]), d)
--- tests
[[1, 0], [0, 2]], {**{name: [[1, 0], [0, 1]] for name in ["q", "k", "v", "o", "w1", "w2"]}, "b1": [0, 0], "b2": [0, 0]}
[[1, 2]], {**{name: [[0.5, 1], [0, -1]] for name in ["q", "k", "v", "o", "w1", "w2"]}, "b1": [1, 0], "b2": [0, 3]}
n(4, 4), {"q": n(4, 4), "k": n(4, 4), "v": n(4, 4), "o": n(4, 4), "w1": n(4, 8), "b1": n(8), "w2": n(8, 4), "b2": n(4)}
n(1, 3), {"q": n(3, 3), "k": n(3, 3), "v": n(3, 3), "o": n(3, 3), "w1": n(3, 5), "b1": n(5), "w2": n(5, 3), "b2": n(3)}
n(10, 6), {"q": n(6, 6), "k": n(6, 6), "v": n(6, 6), "o": n(6, 6), "w1": n(6, 12), "b1": n(12), "w2": n(12, 6), "b2": n(6)}
=== Rotary Position Embedding | medium | Generative AI, Deep Learning | rotary_embedding(x: array, positions: ints, base: float) -> array
Most current language models show the position of a token by turning its query and key. `x` has shape `(tokens, d)` with `d` even, and token `t` is at `positions[t]`.

Take the numbers in neighboring pairs `(x₀, x₁)`, `(x₂, x₃)` and so on. Pair `i` is turned by the angle `θ = position · base^(−2i/d)`:

```math
\begin{pmatrix} x'_{2i} \\ x'_{2i+1} \end{pmatrix} =
\begin{pmatrix} \cos\theta & -\sin\theta \\ \sin\theta & \cos\theta \end{pmatrix}
\begin{pmatrix} x_{2i} \\ x_{2i+1} \end{pmatrix}
```
--- paper
[RoFormer: Enhanced Transformer with Rotary Position Embedding](https://arxiv.org/abs/2104.09864) (2021)
--- notes
Work with the even and odd columns, or see each pair as a complex number and multiply it by `e^(iθ)`. The dot product of a query and a key then depends only on how far they are apart. Some implementations pair number `i` with `i + d/2` instead, which is why weights sometimes have to be reordered.
--- numpy
def rotary_embedding(x, positions, base):
    d = x.shape[1]
    angle = positions[:, None] * base ** (-np.arange(0, d, 2) / d)
    even, odd = x[:, 0::2], x[:, 1::2]
    result = np.empty_like(x)
    result[:, 0::2] = even * np.cos(angle) - odd * np.sin(angle)
    result[:, 1::2] = even * np.sin(angle) + odd * np.cos(angle)
    return result
--- torch
def rotary_embedding(x, positions, base):
    pairs = torch.view_as_complex(x.reshape(len(x), -1, 2))
    angle = torch.outer(positions.double(), base ** (-torch.arange(0, x.shape[1], 2) / x.shape[1]))
    return torch.view_as_real(pairs * torch.polar(torch.ones_like(angle), angle)).flatten(1)
--- tests
[[1, 0], [1, 0]], [0, 1], 10000.0
[[1, 0, 1, 0]], [2], 100.0
n(5, 6), [0, 1, 2, 3, 4], 10000.0
n(3, 4), [7, 7, 100], 500000.0
n(16, 8), i(0, 2000, 16), 10000.0
=== Attention With Linear Biases | easy | Generative AI, Deep Learning | alibi_bias(heads: int, tokens: int) -> array
ALiBi needs no positions in the embeddings. It lowers the attention scores for tokens that are further back, and each head does it differently. `heads` is a power of 2. Head `h`, counted from 1, has the slope

```math
m_h = 2^{-8h / \text{heads}}
```

and adds `−m · (i − j)` to the score of query `i` and key `j`, for all `j <= i`. The future is hidden in another way, so those entries are 0 here.

Return an array of shape `(heads, tokens, tokens)`.
--- paper
[Train Short, Test Long: Attention with Linear Biases Enables Input Length Extrapolation](https://arxiv.org/abs/2108.12409) (2021)
--- notes
The matrix `i − j`, clipped at 0, times the slope of each head. Because the rule is the same for any distance, a model can read longer texts than those it was trained on.
--- numpy
def alibi_bias(heads, tokens):
    slopes = 2.0 ** (-8 * np.arange(1, heads + 1) / heads)
    position = np.arange(tokens)
    distance = np.maximum(position[:, None] - position, 0)
    return -slopes[:, None, None] * distance
--- torch
def alibi_bias(heads, tokens):
    slopes = torch.tensor(2.0).pow(-8 / heads).repeat(heads).cumprod(0)
    distance = torch.ones(tokens, tokens).tril(-1).cumsum(0)
    return -torch.einsum("h,ij->hij", slopes, distance)
--- tests
1, 3
2, 2
4, 5
8, 1
8, 16
=== Grouped-Query Attention | hard | Generative AI, Deep Learning | grouped_query_attention(x: array, wq: array, wk: array, wv: array, heads: int, groups: int) -> array
Keys and values of all tokens have to be kept while a model writes. To save memory, several query heads share the same keys and values.

`x` has shape `(tokens, d)`. `wq` has shape `(d, d)` and is split into `heads` heads of the size `s = d / heads`. `wk` and `wv` have shape `(d, groups · s)` and are split into `groups` heads. The first `heads / groups` query heads use the first head of the keys and values, the next ones the second, and so on.

Compute the causal scaled dot-product attention, and return the results of all heads next to each other, shape `(tokens, d)`. There is no output matrix.
--- paper
[GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints](https://arxiv.org/abs/2305.13245) (2023)
--- notes
Repeat each head of the keys and values `heads / groups` times, then it is normal multi-head attention. `np.repeat` gives `0 0 1 1`, as needed, while `np.tile` gives `0 1 0 1`. With one group it is multi-query attention, and with as many groups as heads, the usual one.
--- numpy
def grouped_query_attention(x, wq, wk, wv, heads, groups):
    n, d = x.shape
    s = d // heads
    q = (x @ wq).reshape(n, heads, s).swapaxes(0, 1)
    k, v = (np.repeat((x @ w).reshape(n, groups, s).swapaxes(0, 1), heads // groups, axis=0) for w in (wk, wv))
    scores = np.where(np.tri(n, dtype=bool), q @ k.swapaxes(1, 2) / np.sqrt(s), -np.inf)
    a = np.exp(scores - scores.max(-1, keepdims=True))
    a /= a.sum(-1, keepdims=True)
    return (a @ v).swapaxes(0, 1).reshape(n, d)
--- torch
def grouped_query_attention(x, wq, wk, wv, heads, groups):
    n, d = x.shape
    s = d // heads
    q = (x @ wq).view(n, groups, heads // groups, s).permute(1, 2, 0, 3)
    k, v = ((x @ w).view(n, groups, 1, s).permute(1, 2, 0, 3) for w in (wk, wv))
    out = F.scaled_dot_product_attention(q, k.expand_as(q), v.expand_as(q), is_causal=True)
    return out.permute(2, 0, 1, 3).reshape(n, d)
--- tests
[[1, 0], [0, 1]], [[1, 0], [0, 1]], [[1], [0]], [[1], [2]], 2, 1
[[1, 2]], [[1, 0], [0, 1]], [[1, 0], [0, 1]], [[1, 1], [0, 1]], 2, 2
n(5, 8), n(8, 8), n(8, 4), n(8, 4), 4, 2
n(4, 6), n(6, 6), n(6, 2), n(6, 2), 3, 1
n(12, 8), n(8, 8), n(8, 4), n(8, 4), 8, 4
=== One Step With a Key-Value Cache | medium | Generative AI, Deep Learning | cached_step(x: array, wq: array, wk: array, wv: array, keys: array, values: array, limit: int) -> tuple(array, array, array)
A model writes one token at a time. The keys and values of old tokens never change, so they are kept. `x` is the vector of the new token, with `d` numbers. `keys` and `values` have shape `(old, d)`, or are empty at the start.

1. Compute the query, key and value of the new token by multiplying `x` with `wq`, `wk` and `wv`.
2. Add key and value at the end of the cache. If it is longer than `limit` now, remove the oldest entry.
3. Compute the scaled dot-product attention of the query with everything in the cache.

Return the result with `d` numbers, and both caches.
--- notes
Without the cache, writing `n` tokens needs the attention for all pairs again and again, `O(n³)` in total instead of `O(n²)`. No causal mask is needed, because the future isn't there yet. Dropping old entries gives a sliding window.
--- numpy
def cached_step(x, wq, wk, wv, keys, values, limit):
    d = len(x)
    keys = np.vstack([keys.reshape(-1, d), x @ wk])[-limit:]
    values = np.vstack([values.reshape(-1, d), x @ wv])[-limit:]
    scores = keys @ (x @ wq) / np.sqrt(d)
    a = np.exp(scores - scores.max())
    return a / a.sum() @ values, keys, values
--- torch
def cached_step(x, wq, wk, wv, keys, values, limit):
    d = len(x)
    keys = torch.cat([keys.view(-1, d), (x @ wk)[None]])[-limit:]
    values = torch.cat([values.view(-1, d), (x @ wv)[None]])[-limit:]
    return F.scaled_dot_product_attention((x @ wq)[None], keys, values)[0], keys, values
--- tests
[1, 0], [[1, 0], [0, 1]], [[1, 0], [0, 1]], [[2, 0], [0, 2]], [], [], 4
[1, 0], [[1, 0], [0, 1]], [[1, 0], [0, 1]], [[2, 0], [0, 2]], [[0, 1]], [[3, 3]], 4
n(4), n(4, 4), n(4, 4), n(4, 4), n(3, 4), n(3, 4), 3
n(3), n(3, 3), n(3, 3), n(3, 3), n(2, 3), n(2, 3), 1
n(8), n(8, 8), n(8, 8), n(8, 8), n(15, 8), n(15, 8), 100
=== Causal Attention in Linear Time | hard | Generative AI, Deep Learning | linear_attention(q: array, k: array, v: array) -> array
The usual attention compares all pairs of tokens. This one replaces the softmax by a function `φ(x) = elu(x) + 1`, which is `x + 1` for `x > 0` and `eˣ` otherwise, applied to each number:

```math
y_i = \frac{\sum_{j \le i} \left(\varphi(q_i) \cdot \varphi(k_j)\right) v_j}{\sum_{j \le i} \varphi(q_i) \cdot \varphi(k_j)}
```

All inputs have `n` rows, and there are up to 3,000 of them. Find a way whose work grows with `n`, not with `n²`.
--- paper
[Transformers are RNNs: Fast Autoregressive Transformers with Linear Attention](https://arxiv.org/abs/2006.16236) (2020)
--- notes
Put `φ(qᵢ)` in front of the sum: what is left, `Σ φ(kⱼ) vⱼᵀ`, is a small matrix of shape `(d, e)` that grows by one outer product for each token. So the model has a state of a fixed size, like a recurrent network. A cumulative sum of all these matrices also works, if there is enough memory.
--- numpy
def linear_attention(q, k, v):
    phi = lambda x: np.where(x > 0, x + 1, np.exp(np.minimum(x, 0)))
    q, k = phi(q), phi(k)
    state, total = np.zeros((k.shape[1], v.shape[1])), np.zeros(k.shape[1])
    result = np.empty_like(v)
    for i in range(len(q)):
        state += np.outer(k[i], v[i])
        total += k[i]
        result[i] = q[i] @ state / (q[i] @ total)
    return result
--- torch
def linear_attention(q, k, v):
    q, k = F.elu(q) + 1, F.elu(k) + 1
    state = torch.einsum("nd,ne->nde", k, v).cumsum(0)
    return torch.einsum("nd,nde->ne", q, state) / (q * k.cumsum(0)).sum(1, keepdim=True)
--- tests
[[0], [0]], [[0], [0]], [[2], [4]]
[[1, -1]], [[0, 1]], [[3, 5]]
n(8, 3), n(8, 3), n(8, 4)
n(20, 2), n(20, 2), n(20, 1)
n(600, 2), n(600, 2), n(600, 2)
=== RMSNorm and SwiGLU | easy | Generative AI, Deep Learning | llama_mlp(x: array, scale: array, w1: array, w2: array, w3: array) -> array
In Llama and many other models, each token goes through these two steps. `x` has shape `(tokens, d)`:

```math
\bar{x} = \text{scale} \odot \frac{x}{\sqrt{\text{mean}(x^2) + 10^{-6}}} \qquad y = x + \left(\text{SiLU}(\bar{x} W_1) \odot (\bar{x} W_2)\right) W_3
```

The mean is over the numbers of a token, and `SiLU(z) = z · sigmoid(z)`.
--- paper
[Root Mean Square Layer Normalization](https://arxiv.org/abs/1910.07467) (2019) and [GLU Variants Improve Transformer](https://arxiv.org/abs/2002.05202) (2020)
--- notes
RMSNorm leaves out subtracting the mean, which saves time and works as well. In the gated layer, one branch decides how much of the other passes. The residual sum uses the original `x`, not the normalized one.
--- numpy
def llama_mlp(x, scale, w1, w2, w3):
    normal = scale * x / np.sqrt((x ** 2).mean(-1, keepdims=True) + 1e-6)
    gate = normal @ w1
    return x + (gate / (1 + np.exp(-gate)) * (normal @ w2)) @ w3
--- torch
def llama_mlp(x, scale, w1, w2, w3):
    normal = F.rms_norm(x, scale.shape, scale, eps=1e-6)
    return x + (F.silu(normal @ w1) * (normal @ w2)) @ w3
--- tests
[[3, 4]], [1, 1], [[1], [0]], [[0], [1]], [[1, 1]]
[[1, 1], [2, 2]], [1, 1], [[1, 0], [0, 1]], [[1, 0], [0, 1]], [[1, 0], [0, 1]]
n(4, 3), n(3), n(3, 5), n(3, 5), n(5, 3)
n(1, 2), n(2), n(2, 2), n(2, 2), n(2, 2)
n(10, 8), n(8), n(8, 16), n(8, 16), n(16, 8)
=== Mixture of Experts | hard | Generative AI, Deep Learning | mixture_of_experts(x: array, router: array, experts: array, k: int) -> tuple(array, float)
Only a few parts of a large model work on each token. `x` has shape `(tokens, d)`, `router` has `(d, e)`, and `experts` has `(e, d, d)`: expert `j` turns a token into `ReLU(x · experts[j])`.

1. The logits of the router are `x · router`. For each token, take the `k` experts with the largest logits.
2. Their weights are the softmax of only these `k` logits. The output of a token is the weighted sum of its experts.
3. To keep all experts busy, there is a loss: `e · Σⱼ fⱼ · Pⱼ`. `fⱼ` is the share of all choices that went to expert `j`, so all `f` add up to 1. `Pⱼ` is the average of its probability over the tokens, from the softmax of all logits.

Return the outputs and this loss. No two logits of a token are equal.
--- paper
[Outrageously Large Neural Networks: The Sparsely-Gated Mixture-of-Experts Layer](https://arxiv.org/abs/1701.06538) (2017) and [Switch Transformers](https://arxiv.org/abs/2101.03961) (2021)
--- notes
Real systems collect the tokens of each expert and compute them together, which is what makes it cheap. The loss is 1 if everything is balanced, and up to `e` if one expert gets everything. Without it, a few experts that were lucky at the start would get all tokens and learn even more.
--- numpy
def mixture_of_experts(x, router, experts, k):
    def softmax(z):
        z = np.exp(z - z.max(-1, keepdims=True))
        return z / z.sum(-1, keepdims=True)
    logits = x @ router
    chosen = np.argsort(-logits, axis=1)[:, :k]
    weights = softmax(np.take_along_axis(logits, chosen, 1))
    out = np.zeros_like(x)
    for j, expert in enumerate(experts):
        token, slot = np.nonzero(chosen == j)
        out[token] += weights[token, slot, None] * np.maximum(x[token] @ expert, 0)
    share = np.bincount(chosen.ravel(), minlength=len(experts)) / chosen.size
    return out, float(len(experts) * share @ softmax(logits).mean(0))
--- torch
def mixture_of_experts(x, router, experts, k):
    logits = x @ router
    lowest = logits.topk(k).values[:, -1:]
    hidden = logits < lowest
    gate = logits.masked_fill(hidden, -float("inf")).softmax(1)
    out = torch.einsum("te,etd->td", gate, F.relu(torch.einsum("td,edf->etf", x, experts)))
    share = (~hidden).double().mean(0) / k
    return out, experts.shape[0] * (share * logits.softmax(1).mean(0)).sum()
--- tests
[[1, 0], [0, 1]], [[1, 0], [0, 2]], [[[1, 0], [0, 1]], [[2, 0], [0, 2]]], 1
[[1, 1]], [[1, 0, 2], [0, 0, 1]], [[[1, 0], [0, 1]], [[0, 0], [0, 0]], [[3, 0], [0, 1]]], 2
n(6, 3), n(3, 4), n(4, 3, 3), 2
n(3, 2), n(2, 2), n(2, 2, 2), 2
n(20, 4), n(4, 8), n(8, 4, 4), 2
=== Low-Rank Adaptation | easy | Generative AI, Deep Learning | lora(x: array, w: array, a: array, b: array, alpha: float) -> tuple(array, int)
To adapt a large model to a new task, LoRA leaves the weights `w`, shape `(in, out)`, alone, and learns two small matrices: `a` of shape `(in, r)` and `b` of shape `(r, out)`. The layer computes

```math
y = xW + \frac{\alpha}{r}\, x A B
```

Return `y`, and how many numbers less have to be trained than for the whole of `w`. That can be negative.
--- paper
[LoRA: Low-Rank Adaptation of Large Language Models](https://arxiv.org/abs/2106.09685) (2021)
--- notes
Compute `(x A) B` and not `x (A B)`, because the product of both is as large as `W`. At the start of the training `B` is 0, so the model begins unchanged. For later use, `W + α/r · A B` can be computed once, and then the layer costs nothing extra.
--- numpy
def lora(x, w, a, b, alpha):
    return x @ w + alpha / a.shape[1] * (x @ a) @ b, w.size - a.size - b.size
--- torch
def lora(x, w, a, b, alpha):
    merged = w + alpha / len(b) * a @ b
    return x @ merged, w.numel() - a.numel() - b.numel()
--- tests
[[1, 2]], [[1, 0], [0, 1]], [[1], [0]], [[0, 1]], 2.0
[[1, 0, 0, 0]], [[1, 1, 1, 1]] * 4, [[1], [1], [1], [1]], [[0, 0, 0, 1]], 1.0
n(3, 6), n(6, 5), n(6, 2), n(2, 5), 8.0
n(2, 2), n(2, 2), n(2, 2), n(2, 2), 4.0
n(5, 16), n(16, 12), n(16, 4), n(4, 12), 16.0
=== Quantize Weights to 8 Bits | medium | Generative AI, Deep Learning | quantize(w: array, bits: int, symmetric: bool) -> tuple(ints, array)
Store each row of `w` with whole numbers of only a few `bits`. Each row has its own scale.

- **Symmetric:** the scale is the largest absolute value of the row, divided by `2^(bits−1) − 1`. The stored number is `round(w / scale)`.
- **Otherwise:** let `low` be the smallest and `high` the largest value of the row, but `low` at most 0 and `high` at least 0. The scale is `(high − low) / (2^bits − 1)`, the zero point is `z = round(−low / scale)`, and the stored number is `round(w / scale) + z`, limited to 0 to `2^bits − 1`.

Halves are rounded to the even neighbor, as in NumPy. Return the stored numbers, and the weights that they stand for: `scale · stored`, or `scale · (stored − z)`. No row has only zeros.
--- notes
A 4 byte number becomes a single byte, and the error is at most about half a scale. One very large weight makes the scale of its whole row coarse, which is why each row has its own. The zero point makes sure that 0 stays exactly 0.
--- numpy
def quantize(w, bits, symmetric):
    if symmetric:
        scale = np.abs(w).max(1, keepdims=True) / (2 ** (bits - 1) - 1)
        stored = np.round(w / scale)
        return stored.astype(int), stored * scale
    low, high = np.minimum(w.min(1, keepdims=True), 0), np.maximum(w.max(1, keepdims=True), 0)
    scale = (high - low) / (2 ** bits - 1)
    zero = np.round(-low / scale)
    stored = np.clip(np.round(w / scale) + zero, 0, 2 ** bits - 1)
    return stored.astype(int), (stored - zero) * scale
--- torch
def quantize(w, bits, symmetric):
    rows = [quantize_row(row, bits, symmetric) for row in w]
    return torch.stack([row[0] for row in rows]), torch.stack([row[1] for row in rows])

def quantize_row(row, bits, symmetric):
    if symmetric:
        scale, zero, limits = row.abs().max() / (2 ** (bits - 1) - 1), 0, (1 - 2 ** (bits - 1), 2 ** (bits - 1) - 1)
    else:
        low, high = row.min().clamp(max=0), row.max().clamp(min=0)
        scale = (high - low) / (2 ** bits - 1)
        zero, limits = torch.round(-low / scale), (0, 2 ** bits - 1)
    stored = (torch.round(row / scale) + zero).clamp(*limits)
    return stored.long(), scale * (stored - zero)
--- tests
[[1.27, -0.5, 0.01]], 8, true
[[0, 1, 2.55]], 8, false
n(3, 6), 8, true
n(3, 6), 4, false
u(1, 3, 6, 10), 6, false
=== One-Bit Weights of BitNet | easy | Generative AI, Deep Learning | bitlinear(x: array, w: array) -> tuple(ints, array)
In this model, every weight is -1, 0 or 1, so multiplying is hardly needed any more. `x` has shape `(tokens, in)` and `w` has `(in, out)`:

1. Let `s` be the average absolute value of all weights. Replace each weight by `round(w / s)`, limited to -1 to 1.
2. Let `g` be the largest absolute value in all of `x`. Replace each input by `round(x · 127 / g)`.
3. Multiply both, then undo the scaling by multiplying with `s · g / 127`.

Halves are rounded to the even neighbor. Return the new weights and the output.
--- paper
[The Era of 1-bit LLMs: All Large Language Models are in 1.58 Bits](https://arxiv.org/abs/2402.17764) (2024)
--- notes
Three possible values need `log₂ 3 ≈ 1.58` bits. Training keeps the exact weights and only rounds them on the way forward. The gradient passes through the rounding as if it weren't there, the "straight-through estimator".
--- numpy
def bitlinear(x, w):
    s, g = np.abs(w).mean(), np.abs(x).max()
    ternary = np.clip(np.round(w / s), -1, 1).astype(int)
    return ternary, np.round(x * 127 / g) @ ternary * s * g / 127
--- torch
def bitlinear(x, w):
    s, step = w.abs().mean(), x.abs().max() / 127
    ternary = torch.where(w.abs() / s > 0.5, w.sign(), 0.0)
    return ternary.long(), torch.fake_quantize_per_tensor_affine(x, step.item(), 0, -127, 127) @ (s * ternary)
--- tests
[[1, 2]], [[1, -0.1], [0.5, 2]]
[[0, 1]], [[3, 0], [0, 3]]
n(3, 4), n(4, 5)
n(1, 2), n(2, 1)
n(10, 12), n(12, 8)
=== Sample With Temperature, Top-K and Top-P | medium | Generative AI | sampling_distribution(logits: array, temperature: float, k: int, p: float) -> array
Before a language model picks the next token at random, unlikely ones are removed. Return the probabilities it picks from:

1. If `temperature` is 0, the token with the largest logit gets 1, and all others 0. Nothing else happens.
2. Otherwise, divide the logits by `temperature`. Keep only the `k` largest. If `k` is 0, keep all.
3. Apply the softmax to those that are left.
4. Go from the most probable token down, and keep the smallest number of tokens whose probabilities add up to at least `p`. Divide them by their sum.

No two logits are equal.
--- paper
[The Curious Case of Neural Text Degeneration](https://arxiv.org/abs/1904.09751) (2019), which introduced top-p
--- notes
Sort by probability. A token stays if the sum of all tokens before it is less than `p`, so the one that crosses the line is still in. Top-k always keeps the same number, while top-p adapts: a few tokens when the model is sure, many when it isn't. A tiny tolerance keeps rounding from adding a token when `p` is 1.
--- numpy
def sampling_distribution(logits, temperature, k, p):
    order = np.argsort(-logits)
    result = np.zeros(len(logits))
    if temperature == 0:
        result[order[0]] = 1
        return result
    kept = logits[order[:k or None]] / temperature
    kept = np.exp(kept - kept[0])
    kept /= kept.sum()
    kept[np.cumsum(kept) - kept >= p - 1e-12] = 0
    result[order[:len(kept)]] = kept / kept.sum()
    return result
--- torch
def sampling_distribution(logits, temperature, k, p):
    if temperature == 0:
        return F.one_hot(logits.argmax(), len(logits)).double()
    if k:
        logits = logits.masked_fill(logits < logits.topk(min(k, len(logits))).values[-1], -float("inf"))
    probability = (logits / temperature).softmax(0)
    values, order = probability.sort(descending=True)
    size = int(torch.searchsorted(values.cumsum(0), p - 1e-12)) + 1
    result = torch.zeros_like(probability)
    result[order[:size]] = values[:size]
    return result / result.sum()
--- tests
[2, 1, 0], 1.0, 2, 1.0
[2, 1, 0], 1.0, 0, 0.7
[v / 7 for v in perm(12)], 0.8, 8, 0.9
[1, 5, 3], 0, 2, 0.5
[v / 9 for v in perm(60)], 1.5, 0, 0.8
[v / 5 for v in perm(6)], 0.1, 100, 1.0
=== Beam Search | hard | Generative AI, Natural Language Processing | beam_search(start: int, transitions: array, beams: int, length: int, end: int, penalty: float) -> list
A tiny language model: `transitions[a][b]` is the logarithm of the probability that token `b` comes after token `a`. Find a good text that begins after `start`:

1. Keep a list of unfinished texts, at first only the empty one, with the score 0.
2. In each of the `length` steps, extend every unfinished text by every token, and add the logarithm to its score. Of all these, keep the `beams` best ones.
3. Those of them that end with the token `end` are finished, and aren't extended any more.
4. At the end, or when nothing is left to extend, compare all finished and unfinished texts by `score / tokens^penalty`, and return the best one as a list of tokens, including `end`, but without `start`.

No two scores are equal.
--- notes
Always taking the most probable token can miss a text whose beginning is less likely but whose rest is much better. A few beams find it without trying everything. Scores only get lower with each token, so without the penalty, short texts would nearly always win.
--- numpy
def beam_search(start, transitions, beams, length, end, penalty):
    active, finished = [([], 0.0)], []
    for _ in range(length):
        options = [(text + [b], score + transitions[text[-1] if text else start, b])
                   for text, score in active for b in range(len(transitions))]
        best = sorted(options, key=lambda option: -option[1])[:beams]
        finished += [option for option in best if option[0][-1] == end]
        active = [option for option in best if option[0][-1] != end]
        if not active:
            break
    return max(finished + active, key=lambda option: option[1] / len(option[0]) ** penalty)[0]
--- torch
def beam_search(start, transitions, beams, length, end, penalty):
    texts, scores, results = torch.tensor([[start]]), torch.zeros(1), []
    size = len(transitions)
    for step in range(1, length + 1):
        total = (scores[:, None] + transitions[texts[:, -1]]).flatten()
        scores, index = total.topk(min(beams, len(total)))
        texts = torch.cat([texts[index // size], index[:, None] % size], dim=1)
        done = texts[:, -1] == end
        results += [(s.item() / step ** penalty, t[1:].tolist()) for s, t in zip(scores, texts) if t[-1] == end or step == length]
        texts, scores = texts[~done], scores[~done]
        if len(texts) == 0:
            break
    return max(results)[1]
--- tests
0, np.log([[0.1, 0.5, 0.4], [0.4, 0.31, 0.29], [0.04, 0.06, 0.9]]).round(4).tolist(), 1, 3, 2, 0.0
0, np.log([[0.1, 0.5, 0.4], [0.4, 0.31, 0.29], [0.04, 0.06, 0.9]]).round(4).tolist(), 2, 3, 2, 0.0
1, np.log(fine(6, 6)).round(5).tolist(), 3, 5, 5, 1.0
0, np.log(fine(4, 4)).round(5).tolist(), 4, 1, 3, 0.7
2, np.log(fine(12, 12)).round(5).tolist(), 5, 12, 0, 1.2
=== Speculative Decoding | hard | Generative AI | speculative_step(target: array, draft: array, tokens: ints, random: array) -> list
A small model quickly writes a few `tokens`, and a large one checks them all at once. `draft[i]` has the probabilities from which the small model picked token `i`. `target[i]` has those of the large model at the same place, and one more row for the token after the last one.

Go through the tokens in order:

1. Accept token `t` at place `i` if `random[i] < target[i][t] / draft[i][t]`.
2. At the first token that is not accepted, stop. Replace it by a new one from the probabilities `max(0, target[i] − draft[i])`, divided by their sum.
3. If all were accepted, add one more token from the last row of `target`.

To pick a token from probabilities, take the first one for which their running sum is larger than the last number in `random`. Return the accepted tokens and the new one.
--- paper
[Fast Inference from Transformers via Speculative Decoding](https://arxiv.org/abs/2211.17192) (2022)
--- notes
The clever part is step 2: with exactly these probabilities, the result is distributed as if the large model had written everything by itself. So it gets faster and not worse. How much faster depends on how often both agree.
--- numpy
def speculative_step(target, draft, tokens, random):
    accepted = []
    for i, token in enumerate(tokens):
        if random[i] >= target[i, token] / draft[i, token]:
            left = np.maximum(target[i] - draft[i], 0)
            break
        accepted.append(int(token))
    else:
        left = target[-1]
    return accepted + [int(np.argmax(np.cumsum(left / left.sum()) > random[-1]))]
--- torch
def speculative_step(target, draft, tokens, random):
    n = len(tokens)
    place = torch.arange(n)
    good = random[:n] * draft[place, tokens] < target[place, tokens]
    count = int(good.long().cumprod(0).sum())
    left = F.relu(target[count] - draft[count]) if count < n else target[n]
    sums = left.cumsum(0)
    new = int((sums <= random[-1] * sums[-1]).sum())
    return tokens[:count].tolist() + [new]
--- tests
[[0.5, 0.5], [0.9, 0.1], [0.2, 0.8]], [[0.5, 0.5], [0.4, 0.6]], [0, 1], [0.3, 0.5, 0.1]
[[0.5, 0.5], [0.2, 0.8]], [[0.6, 0.4]], [1], [0.9, 0.5]
prob(5, 4), prob(4, 4), i(0, 4, 4), u(0.05, 0.6, 5)
prob(4, 6), prob(3, 6), i(0, 6, 3), [0.01, 0.02, 0.01, 0.55]
prob(9, 10), prob(8, 10), i(0, 10, 8), u(0, 0.5, 9)
=== Perplexity of a Text | easy | Generative AI, Natural Language Processing | perplexity(logits: array, tokens: ints) -> float
How surprised is a language model by a text? Row `t` of `logits`, shape `(n, vocabulary)`, is what the model says after reading the tokens 0 to `t`, so it predicts token `t + 1`. The perplexity is

```math
\exp\left(-\frac{1}{n-1} \sum_{t=0}^{n-2} \ln p(\text{token}_{t+1})\right)
```

The last row predicts something that isn't there, so it isn't used. There are at least two tokens.
--- notes
Shift by one: `logits[:-1]` belongs to `tokens[1:]`. Forgetting this is a classic mistake, and then the loss gets suspiciously low. A perplexity of 10 means that the model is as unsure as if it had to choose among 10 equally likely tokens.
--- numpy
def perplexity(logits, tokens):
    logits = logits[:-1] - logits[:-1].max(1, keepdims=True)
    log_p = logits - np.log(np.exp(logits).sum(1, keepdims=True))
    return float(np.exp(-log_p[np.arange(len(tokens) - 1), tokens[1:]].mean()))
--- torch
def perplexity(logits, tokens):
    return F.cross_entropy(logits[:-1], tokens[1:]).exp()
--- tests
[[0, 0], [5, 5]], [0, 1]
[[0, 2, 0], [1, 0, 0], [9, 9, 9]], [2, 1, 0]
n(8, 5), i(0, 5, 8)
[[100, 0], [0, 100], [0, 0]], [0, 0, 1]
n(40, 12), i(0, 12, 40)
=== BLEU Score | medium | Natural Language Processing, Generative AI | bleu(candidate: str, references: list) -> float
Compare a translation with one or more good ones. Words are separated by spaces.

1. For `n` from 1 to 4, count each group of `n` neighboring words in the candidate. A group counts at most as often as it occurs in the reference that has it most often. The precision is this sum, divided by the number of all groups in the candidate.
2. If the candidate is shorter than the reference whose length is closest, there is a penalty of `exp(1 − r / c)`, with the lengths `r` and `c`. If two references are equally close, the shorter one counts.
3. The score is the penalty times the fourth root of the product of the four precisions. It is 0 if any of them is 0, or if the candidate has less than 4 words.
--- paper
[BLEU: a Method for Automatic Evaluation of Machine Translation](https://aclanthology.org/P02-1040/) (2002)
--- notes
Limiting the counts keeps "the the the the" from getting a perfect score. The operator `|` of `Counter` takes the maximum over the references, and `&` the minimum with the candidate. BLEU only sees equal words, so a good translation with other words gets a low score.
--- numpy
def bleu(candidate, references):
    candidate, references = candidate.split(), [text.split() for text in references]
    c = len(candidate)
    if c < 4:
        return 0.0
    groups = lambda words, n: collections.Counter(zip(*(words[i:] for i in range(n))))
    logs = 0.0
    for n in range(1, 5):
        allowed = functools.reduce(operator_or, (groups(words, n) for words in references))
        hits = sum((groups(candidate, n) & allowed).values())
        if hits == 0:
            return 0.0
        logs += math.log(hits / (c - n + 1)) / 4
    r = min((abs(len(words) - c), len(words)) for words in references)[1]
    return math.exp(logs + min(0, 1 - r / c))

def operator_or(a, b):
    return a | b
--- check
def bleu(candidate, references):
    words = candidate.split()
    product = 1
    for n in range(1, 5):
        mine = [" ".join(words[i:i + n]) for i in range(len(words) - n + 1)]
        if not mine:
            return 0.0
        others = [[" ".join(r.split()[i:i + n]) for i in range(len(r.split()) - n + 1)] for r in references]
        product *= sum(min(mine.count(g), max(o.count(g) for o in others)) for g in set(mine)) / len(mine)
    lengths = sorted((len(r.split()) for r in references))
    closest = min(lengths, key=lambda length: abs(length - len(words)))
    return product ** 0.25 * (1 if len(words) >= closest else math.exp(1 - closest / len(words)))
--- tests
"the cat sat on the mat", ["the cat sat on the mat today"]
"the the the the", ["the cat is on the mat"]
"it is a guide to action which ensures that the military always obeys the commands of the party", ["it is a guide to action that ensures that the military will forever heed party commands", "it is the guiding principle which guarantees the military forces always being under the command of the party"]
"a b c", ["a b c"]
"we saw a big red dog in the park near the big red house today", ["we saw a big red dog in a park", "today we saw a red dog in the park near the big red house by the lake"]
=== ROUGE-L Score | easy | Natural Language Processing, Dynamic Programming | rouge_l(candidate: str, reference: str) -> float
Compare a summary with a good one. Find the longest sequence of words that occurs in both in the same order, but not necessarily without gaps. With its length `L`:

```math
P = \frac{L}{\text{words in the candidate}} \qquad R = \frac{L}{\text{words in the reference}} \qquad F = \frac{2PR}{P + R}
```

Return `F`, or 0 if the two have no word in common. Upper and lower case are the same. Words are separated by spaces.
--- paper
[ROUGE: A Package for Automatic Evaluation of Summaries](https://aclanthology.org/W04-1013/) (2004)
--- notes
It is the problem of the longest common subsequence, on words instead of letters. `F` can be written as `2L / (words in both)`. Unlike BLEU, the words may have others in between.
--- numpy
def rouge_l(candidate, reference):
    a, b = candidate.lower().split(), reference.lower().split()
    row = [0] * (len(b) + 1)
    for word in a:
        before = row[:]
        for j, other in enumerate(b):
            row[j + 1] = before[j] + 1 if word == other else max(before[j + 1], row[j])
    return 2 * row[-1] / (len(a) + len(b)) if row[-1] else 0.0
--- check
def rouge_l(candidate, reference):
    a, b = candidate.lower().split(), reference.lower().split()
    @functools.lru_cache(None)
    def longest(i, j):
        if i == len(a) or j == len(b):
            return 0
        return max(longest(i + 1, j), longest(i, j + 1), (a[i] == b[j]) + longest(i + 1, j + 1) if a[i] == b[j] else 0)
    common = longest(0, 0)
    p, r = common / len(a), common / len(b)
    return 2 * p * r / (p + r) if common else 0.0
--- tests
"police killed the gunman", "police kill the gunman"
"the gunman police killed", "Police killed the gunman"
"a b c", "x y z"
" ".join(pick(["model", "data", "learns", "from", "the", "a"], 20)), " ".join(pick(["model", "data", "learns", "from", "the", "a"], 15))
"a", "b a c a"
=== Loss Mask for Instruction Tuning | easy | Generative AI | instruction_loss(losses: array, roles: list, lengths: ints) -> float
A chat is used to train an assistant. It is a list of messages, each with a role (`"system"`, `"user"` or `"assistant"`) and a number of tokens in `lengths`. `losses[t]` is the loss for predicting token `t + 1` of the whole chat, so there is one less than there are tokens.

The model should only learn to write the messages of the assistant. Return the average loss over the tokens of those messages. The first message is never from the assistant, and at least one is.
--- notes
Mark each token with whether it is from the assistant, then drop the first mark, because the loss at `t` is about token `t + 1`. So the first token of an answer counts, although it is predicted from the last token of the question. Frameworks mark the others with the label -100.
--- numpy
def instruction_loss(losses, roles, lengths):
    mask = np.repeat([role == "assistant" for role in roles], lengths)[1:]
    return float(losses[mask].mean())
--- torch
def instruction_loss(losses, roles, lengths):
    total, count, position = 0.0, 0, -1
    for role, length in zip(roles, lengths.tolist()):
        if role == "assistant":
            total = total + losses[position:position + length].sum()
            count += length
        position += length
    return total / count
--- tests
[1, 2, 3, 4], ["user", "assistant"], [2, 3]
[1, 2, 3, 4, 5], ["user", "assistant", "user"], [1, 2, 3]
u(0, 5, 29), ["system", "user", "assistant", "user", "assistant"], [4, 6, 8, 5, 7]
[0.5], ["user", "assistant"], [1, 1]
u(0, 3, 99), ["user", "assistant"] * 5, [10, 10, 5, 20, 1, 9, 15, 5, 5, 20]
=== Reward Model Loss | easy | Generative AI, Reinforcement Learning | reward_loss(chosen: array, rejected: array) -> tuple(float, float)
People compared pairs of answers and chose the better one. A model learns to give a number to each answer, so that the `chosen` one of a pair gets more than the `rejected` one. The probability that it agrees with the people is `σ(chosen − rejected)`, with the sigmoid σ.

Return the average negative logarithm of this probability, and the share of pairs in which the chosen answer has the higher number. Differences can be very large.
--- paper
[Training language models to follow instructions with human feedback](https://arxiv.org/abs/2203.02155) (2022)
--- notes
`−ln σ(d)` is `ln(1 + e^(−d))`, and `np.logaddexp(0, -d)` computes it for any size of `d`. This is the Bradley-Terry model, which also gives chess players their Elo rating. Only differences matter, so adding a constant to all rewards changes nothing.
--- numpy
def reward_loss(chosen, rejected):
    d = chosen - rejected
    return np.logaddexp(0, -d).mean(), (d > 0).mean()
--- torch
def reward_loss(chosen, rejected):
    return -F.logsigmoid(chosen - rejected).mean(), chosen.gt(rejected).double().mean()
--- tests
[1, 2], [0, 3]
[1000, 0], [0, 0]
n(10), n(10)
[0], [2000]
u(-10, 10, 50), u(-10, 10, 50)
=== Direct Preference Optimization | medium | Generative AI, Reinforcement Learning | dpo_loss(chosen: array, rejected: array, chosen_reference: array, rejected_reference: array, beta: float, smoothing: float) -> float
DPO teaches a model which answers people prefer, without a separate reward model. For each pair of answers, the inputs have the logarithm of the probability of the `chosen` and the `rejected` one: from the model that is trained, and from the one it started as, the reference.

```math
h = \beta\left[(\ln \pi_c - \ln \pi^{ref}_c) - (\ln \pi_r - \ln \pi^{ref}_r)\right] \qquad
L = -(1 - \epsilon) \ln \sigma(h) - \epsilon \ln \sigma(-h)
```

ε is `smoothing`, the share of pairs where people may have been wrong. Return the average loss.
--- paper
[Direct Preference Optimization: Your Language Model is Secretly a Reward Model](https://arxiv.org/abs/2305.18290) (2023)
--- notes
It is the loss of a reward model, whose reward is how much more likely the answer has become than before. At the start both models are equal, `h` is 0 and the loss is `ln 2`. β decides how far the model may move away from the reference.
--- numpy
def dpo_loss(chosen, rejected, chosen_reference, rejected_reference, beta, smoothing):
    h = beta * ((chosen - chosen_reference) - (rejected - rejected_reference))
    return float(((1 - smoothing) * np.logaddexp(0, -h) + smoothing * np.logaddexp(0, h)).mean())
--- torch
def dpo_loss(chosen, rejected, chosen_reference, rejected_reference, beta, smoothing):
    h = beta * (chosen - rejected - chosen_reference + rejected_reference)
    return F.binary_cross_entropy_with_logits(h, torch.full_like(h, 1 - smoothing))
--- tests
[-1], [-2], [-1], [-2], 0.1, 0.0
[-1, -5], [-3, -2], [-2, -4], [-2, -4], 0.5, 0.0
u(-50, -10, 8), u(-50, -10, 8), u(-50, -10, 8), u(-50, -10, 8), 0.1, 0.1
[-900], [-10], [-10], [-900], 1.0, 0.0
u(-90, -10, 40), u(-90, -10, 40), u(-90, -10, 40), u(-90, -10, 40), 0.2, 0.05
=== Group Relative Policy Optimization | hard | Generative AI, Reinforcement Learning | grpo_loss(new: array, old: array, reference: array, mask: bools, rewards: array, clip: float, beta: float) -> float
DeepSeek-R1 learned to reason with this method. A model wrote a group of `g` answers to the same question, and each got a number in `rewards`. `new`, `old` and `reference` have shape `(g, tokens)`: the logarithm of the probability of each token, from the model now, from when it wrote them, and from the model it started as. `mask` is false after the end of an answer.

1. The advantage of an answer is its reward minus the average of the group, divided by the standard deviation (with division by `g`) plus `1e-8`.
2. For each token, with `ρ = exp(new − old)`, the gain is `min(ρ · A, clip(ρ, 1 − clip, 1 + clip) · A)`.
3. The estimate of the KL divergence for each token is `exp(reference − new) − (reference − new) − 1`.
4. The loss of a token is `−(gain − beta · KL)`. Average it over the tokens of each answer, then over the answers. Each answer has at least one token.
--- paper
[DeepSeekMath: Pushing the Limits of Mathematical Reasoning in Open Language Models](https://arxiv.org/abs/2402.03300) (2024)
--- notes
The other answers of the group say how good an answer is, so no second network has to guess it, unlike in PPO. Averaging over the tokens of each answer first gives short and long answers the same weight. The estimate of the KL divergence is never negative.
--- numpy
def grpo_loss(new, old, reference, mask, rewards, clip, beta):
    advantage = ((rewards - rewards.mean()) / (rewards.std() + 1e-8))[:, None]
    ratio = np.exp(new - old)
    gain = np.minimum(ratio * advantage, np.clip(ratio, 1 - clip, 1 + clip) * advantage)
    d = reference - new
    loss = -(gain - beta * (np.exp(d) - d - 1)) * mask
    return float((loss.sum(1) / mask.sum(1)).mean())
--- torch
def grpo_loss(new, old, reference, mask, rewards, clip, beta):
    advantage = (rewards - rewards.mean()) / (rewards.std(correction=0) + 1e-8)
    losses = []
    for i, a in enumerate(advantage):
        own = mask[i]
        ratio = (new[i][own] - old[i][own]).exp()
        clipped = ratio.clamp(1 - clip, 1 + clip)
        d = reference[i][own] - new[i][own]
        losses.append((torch.maximum(-a * ratio, -a * clipped) + beta * (d.expm1() - d)).mean())
    return torch.stack(losses).mean()
--- tests
[[-1, -1], [-2, -2]], [[-1, -1], [-1, -2]], [[-1, -1], [-1, -2]], [[true, true], [true, false]], [1, 0], 0.2, 0.0
[[-1], [-1]], [[-1.5], [-1]], [[-1], [-2]], [[true], [true]], [0, 1], 0.2, 0.1
u(-2, -0.5, 4, 6), u(-2, -0.5, 4, 6), u(-2, -0.5, 4, 6), [[true] + row for row in b(4, 5)], n(4), 0.2, 0.04
u(-1, 0, 3, 2), u(-1, 0, 3, 2), u(-1, 0, 3, 2), [[true, true]] * 3, [1, 1, 1], 0.1, 0.5
u(-2, -0.5, 8, 20), u(-2, -0.5, 8, 20), u(-2, -0.5, 8, 20), [[true] + row for row in b(8, 19)], n(8), 0.1, 0.1
=== Contrastive Loss of CLIP | medium | Generative AI, Computer Vision, Deep Learning | clip_loss(images: array, texts: array, temperature: float) -> float
CLIP learns from pictures and their captions. Row `i` of `images` and row `i` of `texts` belong together, and all other pairs don't.

1. Divide each row of both by its length.
2. The logits are the dot products of all images with all texts, divided by `temperature`.
3. For each image, the loss is the cross-entropy of its row of logits, with its own text as the right class. For each text, the same with its column.

Return the average of the loss over the images and that over the texts.
--- paper
[Learning Transferable Visual Models From Natural Language Supervision](https://arxiv.org/abs/2103.00020) (2021)
--- notes
The right answers are on the diagonal, and a matrix product gives all logits at once. Every other pair in the batch is an example of what doesn't fit, so large batches help. A low temperature makes the loss care mostly about the most similar wrong pairs.
--- numpy
def clip_loss(images, texts, temperature):
    unit = lambda x: x / np.linalg.norm(x, axis=1, keepdims=True)
    logits = unit(images) @ unit(texts).T / temperature
    def loss(z):
        z = z - z.max(1, keepdims=True)
        return -(np.diag(z) - np.log(np.exp(z).sum(1))).mean()
    return float((loss(logits) + loss(logits.T)) / 2)
--- torch
def clip_loss(images, texts, temperature):
    logits = F.normalize(images) @ F.normalize(texts).T / temperature
    right = torch.arange(len(images))
    return (F.cross_entropy(logits, right) + F.cross_entropy(logits.T, right)) / 2
--- tests
[[1, 0], [0, 1]], [[1, 0], [0, 1]], 1.0
[[1, 0], [0, 2]], [[0, 1], [1, 1]], 0.5
n(5, 4), n(5, 4), 0.07
n(1, 3), n(1, 3), 0.1
n(16, 8), n(16, 8), 0.2
=== Cut an Image Into Patches | easy | Computer Vision, Deep Learning | embed_patches(image: array, size: int, projection: array, start: array, positions: array) -> array
A vision transformer reads an image like a text. `image` has shape `(channels, height, width)`:

1. Cut it into patches of `size × size` pixels, row by row from the top left.
2. Write the numbers of each patch in a row: first all of the first channel, line by line, then the second channel, and so on.
3. Multiply by `projection`, which has shape `(channels · size · size, d)`.
4. Put the vector `start` in front as an additional token, and add `positions`, shape `(patches + 1, d)`.
--- paper
[An Image is Worth 16x16 Words](https://arxiv.org/abs/2010.11929) (2020)
--- notes
Reshape to `(channels, rows, size, columns, size)`, then move rows and columns to the front. A convolution whose kernel and stride have the size of a patch does steps 1 to 3 in one go. The additional token collects what is needed to classify the image.
--- numpy
def embed_patches(image, size, projection, start, positions):
    c, h, w = image.shape
    patches = image.reshape(c, h // size, size, w // size, size).transpose(1, 3, 0, 2, 4).reshape(-1, c * size * size)
    return np.vstack([start, patches @ projection]) + positions
--- torch
def embed_patches(image, size, projection, start, positions):
    kernels = projection.T.reshape(-1, len(image), size, size)
    tokens = F.conv2d(image[None], kernels, stride=size)[0].flatten(1).T
    return torch.cat([start[None], tokens]) + positions
--- tests
[[[1, 2, 3, 4], [5, 6, 7, 8]]], 2, [[1, 0], [0, 1], [0, 0], [0, 0]], [9, 9], [[0, 0], [0, 0], [0, 0]]
[[[1, 2]], [[3, 4]]], 1, [[1], [10]], [0], [[0.1], [0.2], [0.3]]
n(3, 6, 6), 3, n(27, 4), n(4), n(5, 4)
n(1, 2, 2), 2, n(4, 3), n(3), n(2, 3)
n(3, 8, 12), 2, n(12, 6), n(6), n(25, 6)
=== Selective State Space Model | hard | Generative AI, Deep Learning | mamba_scan(x: array, delta: array, a: array, b: array, c: array, d: array) -> array
Mamba reads a text with a state of a fixed size instead of attention. `x` and `delta` have shape `(steps, dim)`, `a` has `(dim, n)` with negative numbers, `b` and `c` have `(steps, n)`, and `d` has `dim` numbers.

Each of the `dim` channels has a state `h` with `n` numbers that starts at 0. In step `t`, for channel `i`:

```math
\begin{aligned}
h_i &\leftarrow e^{\Delta_{t,i}\, a_i} \odot h_i + \Delta_{t,i}\, b_t\, x_{t,i} \\
y_{t,i} &= c_t \cdot h_i + d_i\, x_{t,i}
\end{aligned}
```

Return `y` with the shape of `x`.
--- paper
[Mamba: Linear-Time Sequence Modeling with Selective State Spaces](https://arxiv.org/abs/2312.00752) (2023)
--- notes
Compute the factors for all steps first, with shapes `(steps, dim, n)`, then loop over the time. In the real model, `delta`, `b` and `c` are computed from `x`: a small `delta` ignores the current token, and a large one forgets the past. That is the "selective" part. Writing a token always takes the same time, no matter how long the text is.
--- numpy
def mamba_scan(x, delta, a, b, c, d):
    keep = np.exp(delta[:, :, None] * a)
    enter = delta[:, :, None] * b[:, None] * x[:, :, None]
    h, y = np.zeros_like(a), np.empty_like(x)
    for t in range(len(x)):
        h = keep[t] * h + enter[t]
        y[t] = h @ c[t]
    return y + d * x
--- torch
def mamba_scan(x, delta, a, b, c, d):
    # As one sum over all earlier steps
    log_keep = (delta[:, :, None] * a).cumsum(0)
    enter = delta[:, :, None] * b[:, None] * x[:, :, None]
    y = [(((log_keep[t] - log_keep[:t + 1]).exp() * enter[:t + 1]).sum(0) @ c[t]) for t in range(len(x))]
    return torch.stack(y) + d * x
--- tests
[[1], [0]], [[1], [1]], [[-1]], [[1], [1]], [[1], [1]], [0]
[[1], [1]], [[0.5], [0.1]], [[-1, -2]], [[1, 0], [0, 1]], [[1, 1], [1, 2]], [1]
n(8, 3), u(0.01, 1, 8, 3), u(-3, -0.1, 3, 4), n(8, 4), n(8, 4), n(3)
n(1, 2), u(0.1, 1, 1, 2), u(-1, -0.5, 2, 2), n(1, 2), n(1, 2), n(2)
n(40, 4), u(0.01, 0.5, 40, 4), u(-2, -0.1, 4, 6), n(40, 6), n(40, 6), n(4)
=== Memory of a Key-Value Cache | easy | Generative AI | cache_memory(layers: int, heads: int, groups: int, d: int, tokens: int, batch: int, bits: int) -> list
Before serving a language model, people compute how much memory its cache needs. The model has `layers` layers with `heads` query heads, and vectors of the size `d`. The keys and values have only `groups` heads, but each is as large as a query head: `d / heads`.

For each layer, token and text in the batch, one key and one value vector per group are kept, with `bits` bits for each number. Return the size in bytes, and how many texts of the same length would fit into 24 GiB (24 · 2³⁰ bytes) at once.
--- notes
`2 · layers · groups · (d / heads) · tokens · batch · bits / 8`. For a model with 7 billion parameters and long texts, this is soon more than the weights themselves. It is why grouped queries, sliding windows and quantized caches exist.
--- numpy
def cache_memory(layers, heads, groups, d, tokens, batch, bits):
    one = 2 * layers * groups * (d // heads) * tokens * bits // 8
    return [one * batch, 24 * 2 ** 30 // one]
--- check
def cache_memory(layers, heads, groups, d, tokens, batch, bits):
    from fractions import Fraction
    vector = Fraction(d, heads) * Fraction(bits, 8)
    text = sum(vector * groups * tokens for kind in ("key", "value") for layer in range(layers))
    return [int(text * batch), int(Fraction(24 * 1024 ** 3) / text)]
--- tests
32, 32, 32, 4096, 4096, 1, 16
32, 32, 8, 4096, 8192, 4, 16
2, 4, 1, 64, 10, 3, 8
80, 64, 8, 8192, 32768, 2, 4
12, 12, 12, 768, 1024, 16, 32
=== Parameters of a Language Model | easy | Generative AI | count_parameters(vocabulary: int, d: int, layers: int, heads: int, groups: int, hidden: int, tied: bool) -> int
How large is a model like Llama? Nothing has a bias. It consists of:

- An embedding with `d` numbers for each token of the `vocabulary`.
- `layers` blocks, each with
  - four matrices for the attention: queries `d × d`, keys and values `d × (groups · d / heads)` each, and the output `d × d`,
  - three matrices for the feed-forward part, two of `d × hidden` and one of `hidden × d`,
  - two RMSNorms with `d` numbers each.
- A last RMSNorm with `d` numbers.
- A matrix `d × vocabulary` for the output. If `tied` is true, it is the same as the embedding and doesn't count again.
--- notes
For Llama 2 with 7 billion parameters: a vocabulary of 32,000, `d = 4096`, 32 layers, 32 heads and a hidden size of 11,008. That gives 6,738,415,616. Times two bytes, it needs about 13.5 GB. Most parameters are in the feed-forward parts.
--- numpy
def count_parameters(vocabulary, d, layers, heads, groups, hidden, tied):
    attention = 2 * d * d + 2 * d * (groups * d // heads)
    block = attention + 3 * d * hidden + 2 * d
    return vocabulary * d * (1 if tied else 2) + layers * block + d
--- check
def count_parameters(vocabulary, d, layers, heads, groups, hidden, tied):
    small = groups * (d // heads)
    block = [(d, d), (d, small), (d, small), (d, d), (d, hidden), (d, hidden), (hidden, d), (d, 1), (d, 1)]
    shapes = [(vocabulary, d), (d, 1)] + block * layers + ([] if tied else [(d, vocabulary)])
    return sum(rows * columns for rows, columns in shapes)
--- tests
32000, 4096, 32, 32, 32, 11008, false
128256, 4096, 32, 32, 8, 14336, false
10, 4, 1, 2, 1, 2, true
128256, 2048, 16, 32, 8, 8192, true
500, 48, 3, 6, 2, 96, false
=== Retrieve Documents With Maximal Marginal Relevance | medium | Generative AI, Natural Language Processing | mmr(query: array, documents: array, k: int, balance: float) -> list
A model gets some documents to answer a question from. If they all say the same, most of the space is wasted. Choose `k` rows of `documents` one after the other. Each time, take the one with the highest

```math
\lambda \cdot \cos(q, d) - (1 - \lambda) \max_{s \in S} \cos(d, s)
```

where λ is `balance`, `q` is the `query`, and `S` are the documents chosen so far. For the first one, the second part is 0. No vector is zero, and no two values are equal.

Return the row numbers in the order they were chosen.
--- notes
Divide all vectors by their length once. Keep for each document its largest similarity to a chosen one, and update it after each choice, instead of comparing with all of them again. With `balance = 1` it is an ordinary search.
--- numpy
def mmr(query, documents, k, balance):
    documents = documents / np.linalg.norm(documents, axis=1, keepdims=True)
    relevance = documents @ query / np.linalg.norm(query)
    closest, chosen = np.zeros(len(documents)), []
    for _ in range(k):
        score = balance * relevance - (1 - balance) * closest
        score[chosen] = -np.inf
        best = int(score.argmax())
        similarity = documents @ documents[best]
        closest = np.maximum(closest, similarity) if chosen else similarity
        chosen.append(best)
    return chosen
--- torch
def mmr(query, documents, k, balance):
    unit = F.normalize(documents)
    relevance, between = unit @ F.normalize(query, dim=0), unit @ unit.T
    chosen, left = [], list(range(len(documents)))
    while len(chosen) < k:
        value = lambda i: balance * relevance[i] - (1 - balance) * (between[i, chosen].max() if chosen else 0)
        chosen.append(max(left, key=value))
        left.remove(chosen[-1])
    return chosen
--- tests
[1, 0], [[1, 0.1], [1, 0.12], [0.5, -1]], 2, 0.5
[1, 0], [[1, 0.1], [1, 0.12], [0.5, -1]], 2, 1.0
n(6), n(12, 6), 5, 0.6
n(3), n(4, 3), 4, 0.3
n(8), n(60, 8), 12, 0.7
=== Combine Search Results | easy | Generative AI, Natural Language Processing | reciprocal_rank_fusion(rankings: list, k: int) -> list
A search with keywords and one with embeddings found documents. Their scores can't be compared, but their ranks can. A document gets `1 / (k + rank)` for each list in `rankings` that it is in, with ranks counted from 1.

Return the names of all documents, the highest sum first. If two are equal (up to `1e-12`), the one that is first in the alphabet comes first.
--- paper
[Reciprocal Rank Fusion outperforms Condorcet and individual Rank Learning Methods](https://doi.org/10.1145/1571941.1572114) (2009)
--- notes
Add up the scores in a dictionary, and sort by the negative score, then the name. Rounding the score makes equal ones equal, whatever the order of the additions. `k`, usually 60, keeps the very first ranks from deciding everything.
--- numpy
def reciprocal_rank_fusion(rankings, k):
    scores = collections.defaultdict(float)
    for ranking in rankings:
        for rank, name in enumerate(ranking, 1):
            scores[name] += 1 / (k + rank)
    return sorted(scores, key=lambda name: (-round(scores[name], 12), name))
--- check
def reciprocal_rank_fusion(rankings, k):
    from fractions import Fraction
    names = sorted({name for ranking in rankings for name in ranking})
    score = lambda name: sum(Fraction(1, k + ranking.index(name) + 1) for ranking in rankings if name in ranking)
    return sorted(names, key=score, reverse=True)
--- tests
[["a", "b", "c"], ["b", "d"]], 60
[["x", "y"], ["y", "x"]], 1
[["doc5", "doc1", "doc3"], ["doc3", "doc5", "doc9"], ["doc2", "doc3"]], 10
[["only"], []], 60
[[f"d{j}" for j in perm(20)[:12]] for _ in range(4)], 60
=== BM25 Search | medium | Natural Language Processing, Generative AI | bm25(documents: list, query: str, k1: float, b: float) -> list
Search engines rank documents with this formula, and many RAG systems still use it next to embeddings. Words are separated by spaces, and upper and lower case are the same. For a document `D` with `|D|` words, and the average length `avg` of all documents:

```math
\text{score} = \sum_{w \in Q} \ln\!\left(1 + \frac{N - n_w + 0.5}{n_w + 0.5}\right) \cdot \frac{f_w\,(k_1 + 1)}{f_w + k_1\left(1 - b + b\,\frac{|D|}{avg}\right)}
```

`N` is the number of documents, `n_w` how many of them contain the word, and `f_w` how often it is in `D`. A word that is in the query twice counts twice. Return the score of each document.
--- notes
Rare words count more, repeating a word helps less and less, and long documents need more matches. With `k1 = 0` only the presence of a word matters, and with `b = 0` the length doesn't. A real engine keeps a list of documents for each word, so it never reads the others.
--- numpy
def bm25(documents, query, k1, b):
    counts = [collections.Counter(text.lower().split()) for text in documents]
    lengths = np.array([sum(count.values()) for count in counts])
    scores = np.zeros(len(documents))
    for word in query.lower().split():
        f = np.array([count[word] for count in counts])
        n = (f > 0).sum()
        idf = np.log(1 + (len(documents) - n + 0.5) / (n + 0.5))
        scores += idf * f * (k1 + 1) / (f + k1 * (1 - b + b * lengths / lengths.mean()))
    return scores.tolist()
--- check
def bm25(documents, query, k1, b):
    texts = [text.lower().split() for text in documents]
    average = sum(map(len, texts)) / len(texts)
    result = []
    for text in texts:
        score = 0
        for word in query.lower().split():
            if word in text:
                n = sum(word in other for other in texts)
                saturation = 1 / (1 + k1 * (1 - b + b * len(text) / average) / text.count(word))
                score += math.log((len(texts) + 1) / (n + 0.5)) * (k1 + 1) * saturation
        result.append(score)
    return result
--- tests
["the cat sat", "the dog"], "cat", 1.5, 0.75
["Red red apple", "green apple pie"], "red apple", 1.2, 0.5
["machine learning is fun", "deep learning learns deep things", "the cook learns", "fun fun fun with deep deep machine learning"], "deep machine learning fun", 1.5, 0.75
["a b", "c d e"], "z", 1.5, 0.75
[" ".join(pick(["red", "blue", "green", "fast", "slow", "car"], int(size))) for size in [5, 9, 14, 3, 20, 8]], "fast red car red", 1.2, 0.9
=== Attention Block by Block | hard | Generative AI, Deep Learning | blockwise_attention(q: array, k: array, v: array, block: int) -> array
FlashAttention never writes down the whole matrix of scores. Compute `softmax(q · kᵀ / √d) · v` in the same way, reading the keys in blocks of the size `block`.

For each query, keep only three things: the largest score `m` so far, the sum `s` of `exp(score − m)`, and the sum `o` of `exp(score − m) · v`. When a block brings a larger maximum, the old sums have to be adapted to it.

Scores can be in the thousands. Return the result of shape `(queries, e)`.
--- paper
[FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness](https://arxiv.org/abs/2205.14135) (2022)
--- notes
With the new maximum `m'`, multiply both old sums by `exp(m − m')`, then add those of the block. At the end, divide `o` by `s`. The result is exact, unlike that of linear attention. On a graphics card, most time goes into moving numbers, and small blocks stay in the fast memory.
--- numpy
def blockwise_attention(q, k, v, block):
    m = np.full((len(q), 1), -np.inf)
    s, o = np.zeros((len(q), 1)), np.zeros((len(q), v.shape[1]))
    for start in range(0, len(k), block):
        scores = q @ k[start:start + block].T / np.sqrt(q.shape[1])
        largest = np.maximum(m, scores.max(1, keepdims=True))
        old, e = np.exp(m - largest), np.exp(scores - largest)
        s = s * old + e.sum(1, keepdims=True)
        o = o * old + e @ v[start:start + block]
        m = largest
    return o / s
--- torch
def blockwise_attention(q, k, v, block):
    return F.scaled_dot_product_attention(q, k, v)
--- tests
[[1, 0]], [[1, 0], [0, 1], [1, 1]], [[1], [2], [3]], 2
[[100]], [[1], [50], [49.99]], [[1], [2], [3]], 1
n(4, 3), n(10, 3), n(10, 5), 4
u(-90, 90, 3, 2), u(-90, 90, 6, 2), n(6, 2), 3
n(10, 8), n(50, 8), n(50, 4), 7
=== Weight Updates of Muon | medium | Generative AI, Deep Learning, Optimization | orthogonalize(g: array, steps: int) -> array
The optimizer Muon replaces the update of a weight matrix by the closest matrix whose singular values are all 1. It gets close to that without a costly decomposition:

1. Divide `g` by its Frobenius norm, the root of the sum of all squares.
2. Repeat `steps` times:

```math
X \leftarrow \tfrac{15}{8} X - \tfrac{10}{8} X X^\top X + \tfrac{3}{8} X X^\top X X^\top X
```

If `g` has more rows than columns, do this with its transpose, and transpose the result. That gives the same, but is faster.
--- notes
Each step changes only the singular values: `σ` becomes `(15σ − 10σ³ + 3σ⁵) / 8`. Every value between 0 and 1 moves towards 1. After dividing by the norm, all are in this range. Because the update has the same size in all directions, rarely used directions learn faster. The real optimizer uses other factors that are quicker at first, but less exact.
--- numpy
def orthogonalize(g, steps):
    if g.shape[0] > g.shape[1]:
        return orthogonalize(g.T, steps).T
    x = g / np.linalg.norm(g)
    for _ in range(steps):
        square = x @ x.T
        x = (15 * x - 10 * square @ x + 3 * square @ square @ x) / 8
    return x
--- torch
def orthogonalize(g, steps):
    u, s, vt = torch.linalg.svd(g, full_matrices=False)
    s = s / s.norm()
    for _ in range(steps):
        s = (15 * s - 10 * s ** 3 + 3 * s ** 5) / 8
    return u * s @ vt
--- tests
[[3, 0], [0, 4]], 1
[[1, 1], [0, 1]], 10
n(3, 5), 3
n(6, 2), 5
n(8, 8), 6
