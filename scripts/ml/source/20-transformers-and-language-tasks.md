=== Attention for Long Documents | easy | Natural Language Processing, Attention | long_attention_mask(length: int, window: int, everywhere: ints) -> tuple(bools, float)
If each token looks at each other one, a text that is twice as long costs four times as much. Longformer lets a token only see those at most `window` places away. The tokens at the positions in `everywhere` see all others, and are seen by all.

Return the mask, where `[i][j]` is true if token `i` sees token `j`, and the share of true values in it.
--- paper
[Longformer: The Long-Document Transformer](https://arxiv.org/abs/2004.05150) (2020)
--- notes
`abs(i − j) <= window` is one comparison of a column with a row. With several layers, information still travels through the whole text, a window at a time. The special tokens, such as the question in question answering, connect everything in one step. A real implementation never builds the full matrix.
--- numpy
def long_attention_mask(length, window, everywhere):
    place = np.arange(length)
    mask = abs(place[:, None] - place) <= window
    mask[everywhere] = True
    mask[:, everywhere] = True
    return mask, mask.mean()
--- torch
def long_attention_mask(length, window, everywhere):
    mask = torch.ones(length, length).triu(-window).tril(window).bool()
    special = torch.isin(torch.arange(length), everywhere)
    mask = mask | special | special[:, None]
    return mask, mask.double().mean()
--- tests
4, 1, [0]
3, 0, [1]
12, 2, [0, 7]
30, 4, [3]
6, 9, [2]
=== Two Texts for BERT | easy | Natural Language Processing, Two Pointers | pack_pair(a: list, b: list, length: int, cls: int, sep: int, pad: int) -> tuple(ints, ints, ints)
To decide if `b` answers the question `a`, BERT reads both at once: `cls a sep b sep`. All of this may have at most `length` tokens, which is at least 5. While there are too many, remove the last token of the longer text, or of `b` if both are equally long. Then fill up with `pad`.

Return three lists with `length` numbers each: the tokens, the segments (1 for `b` and the `sep` after it, 0 for everything else), and the mask (0 for what was filled in, and 1 for the rest).
--- paper
[BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding](https://arxiv.org/abs/1810.04805) (2018)
--- notes
Always cutting the longer one keeps as much as possible of a short question. For search, one would only cut the document. The segments get vectors of their own, which are added to those of the tokens and positions. Later models dropped them, because the separator is enough.
--- numpy
def pack_pair(a, b, length, cls, sep, pad):
    a, b = list(a), list(b)
    while len(a) + len(b) + 3 > length: (a if len(a) > len(b) else b).pop()
    tokens = [cls, *a, sep, *b, sep]
    segments = [0] * (len(a) + 2) + [1] * (len(b) + 1)
    rest = length - len(tokens)
    return tokens + [pad] * rest, segments + [0] * rest, [1] * len(tokens) + [0] * rest
--- check
def pack_pair(a, b, length, cls, sep, pad):
    room, m, n = length - 3, len(a), len(b)
    if m + n > room:
        if m <= room // 2: n = room - m
        elif n <= room // 2: m = room - n
        else: m, n = (room + 1) // 2, room // 2
    rows = [(cls, 0, 1)] + [(t, 0, 1) for t in a[:m]] + [(sep, 0, 1)] + [(t, 1, 1) for t in b[:n]] + [(sep, 1, 1)]
    rows += [(pad, 0, 0)] * (length - len(rows))
    return [list(column) for column in zip(*rows)]
--- tests
[7, 8], [9], 8, 1, 2, 0
[7, 8, 9], [4, 5, 6], 7, 1, 2, 0
i(10, 99, 20), i(10, 99, 4), 16, 101, 102, 0
i(10, 99, 9), i(10, 99, 12), 16, 101, 102, 0
[5], i(10, 99, 30), 12, 101, 102, 0
=== Groups of Distances | medium | Natural Language Processing, Attention, Math | distance_buckets(length: int, count: int, farthest: int) -> ints
T5 doesn't know positions, only distances: attention gets a learned number for each group of them. Near ones have a group each, far ones share. Return the matrix with the group of `d = j − i` for each token `i` that looks at a token `j`, for `length` tokens.

`count` is a multiple of 4. The first half of the groups is for `d <= 0`, the second for `d > 0`, so add `h = count / 2` for these. Within each half, with `n = |d|` and `e = h / 2`:

- If `n < e`, the group is `n`.
- Otherwise, it is the following, but at most `h − 1`. Add 0.000001 before rounding down, because of rounding errors:

```math
e + \left\lfloor \frac{\ln(n / e)}{\ln(\text{farthest} / e)} \cdot (h - e) \right\rfloor
```
--- paper
[Exploring the Limits of Transfer Learning with a Unified Text-to-Text Transformer](https://arxiv.org/abs/1910.10683) (2019)
--- notes
With 32 groups and a farthest distance of 128, the distances 0 to 7 are exact, and 8 to 127 share eight groups, each about 1.4 times as wide as the one before. The numbers for the groups are learned for each head and shared by all layers. Texts longer than those in training still work, as all large distances are in the last group.
--- numpy
def distance_buckets(length, count, farthest):
    place = np.arange(length)
    d = place - place[:, None]
    h, n = count // 2, abs(d)
    e = h // 2
    far = e + np.floor(np.log(np.maximum(n, 1) / e) / np.log(farthest / e) * (h - e) + 1e-6).astype(int)
    return np.where(n < e, n, np.minimum(far, h - 1)) + h * (d > 0)
--- torch
def distance_buckets(length, count, farthest):
    h, e = count // 2, count // 4
    n = torch.arange(length)
    # The groups only depend on the distance, so compute each once
    far = e + (torch.log(n.clamp(min=1) / e) * (h - e) / math.log(farthest / e) + 1e-6).floor().long()
    group = torch.where(n < e, n, far.clamp(max=h - 1))
    d = n - n[:, None]
    return group[d.abs()] + (d > 0) * h
--- tests
5, 8, 16
3, 4, 8
20, 16, 20
60, 32, 128
=== Look at Another Text | medium | Natural Language Processing, Attention, Deep Learning | cross_attention(x: array, memory: array, real: bools, wq: array, wk: array, wv: array) -> tuple(array, array)
In a translator, each written word looks at the sentence that was read. `x` has a row for each written token, `memory` one for each token that was read, and `real` says which of these are no filling. At least one is real.

The queries are `x · wq`, the keys `memory · wk`, and the values `memory · wv`. The scores are `queries · keysᵀ / √(size of a key)`. The softmax goes over the real tokens of the memory only, the others have the weight 0.

Return the weighted sums of the values, and the weights.
--- paper
[Attention Is All You Need](https://arxiv.org/abs/1706.03762) (2017)
--- notes
It is the usual attention, but keys and values come from somewhere else, so the matrix of weights doesn't have to be square. Nothing in the memory is hidden for being later, as the whole sentence is known. Keys and values can be computed once and used for every written word. Image models use the same part to look at the text that describes the picture.
--- numpy
def cross_attention(x, memory, real, wq, wk, wv):
    z = x @ wq @ (memory @ wk).T / np.sqrt(wk.shape[1])
    z = np.where(real, z, -np.inf)
    p = np.exp(z - z.max(axis=1, keepdims=True))
    p /= p.sum(axis=1, keepdims=True)
    return p @ (memory @ wv), p
--- torch
def cross_attention(x, memory, real, wq, wk, wv):
    q, k, v = x @ wq, memory @ wk, memory @ wv
    weights = F.scaled_dot_product_attention(q, k, torch.eye(len(memory)), attn_mask=real.expand(len(x), -1))
    return weights @ v, weights
--- tests
[[1, 0]], [[1, 0], [0, 1], [5, 5]], [true, true, false], [[1, 0], [0, 1]], [[1, 0], [0, 1]], [[1], [2]]
[[1], [2]], [[1], [-1]], [true, true], [[1]], [[1]], [[3]]
n(4, 5), n(7, 6), [true, true, false, true, true, false, false], n(5, 3), n(6, 3), n(6, 4)
n(10, 8), n(15, 8), [j < 11 for j in range(15)], n(8, 6), n(8, 6), n(8, 8)
=== Fill Gaps of Several Words | medium | Natural Language Processing, Self-Supervised Learning | span_corruption(tokens: ints, hide: bools, first: int) -> tuple(ints, ints)
T5 learns from texts with gaps, and writes what belongs into them. `hide` says which tokens are hidden. Hidden tokens next to each other form one gap. The gaps get the marks `first`, `first − 1`, `first − 2`, … from left to right.

- The input is the text, in which each gap is replaced by its mark.
- The answer has, for each gap, its mark and then the hidden tokens. At the end comes one more mark, the next one in order.

Return both. There is at least one gap.
--- paper
[Exploring the Limits of Transfer Learning with a Unified Text-to-Text Transformer](https://arxiv.org/abs/1910.10683) (2019)
--- notes
A gap begins where `hide` is true and the token before isn't hidden. With 15 % hidden tokens in gaps of 3 on average, the answer is short, so training is cheaper than predicting every token. Models for code learn to complete in the middle of a file in a similar way.
--- numpy
def span_corruption(tokens, hide, first):
    before = np.concatenate([[False], hide[:-1]])
    begins = hide & ~before
    marks = first + 1 - np.cumsum(begins)
    source = np.where(begins, marks, tokens)[~hide | begins]
    answer = [value for t in np.flatnonzero(hide) for value in ([marks[t]] if begins[t] else []) + [tokens[t]]]
    return source, np.array(answer + [first - begins.sum()])
--- torch
def span_corruption(tokens, hide, first):
    source, answer, mark = [], [], first
    for hidden, group in itertools.groupby(zip(hide.tolist(), tokens.tolist()), key=lambda pair: pair[0]):
        group = [token for _, token in group]
        if hidden:
            source.append(mark)
            answer += [mark] + group
            mark -= 1
        else: source += group
    return torch.tensor(source), torch.tensor(answer + [mark])
--- tests
[5, 6, 7, 8, 9], [false, true, true, false, true], 99
[5, 6], [true, false], 50
i(1, 900, 20), [j % 7 in (2, 3, 4) for j in range(20)], 999
i(1, 900, 40), b(40), 999
=== Spot the Replaced Words | medium | Natural Language Processing, Self-Supervised Learning, Loss Function | electra_loss(tokens: ints, guesses: ints, hidden: bools, generator: array, detector: array, weight: float) -> tuple(float, float, float)
BERT only learns from the hidden words, one in seven. ELECTRA learns from all. A small network, the generator, fills the gaps of a text, and a large one, the detector, says for each word if it is still the original.

`tokens` is the text, and `hidden` says which places are gaps. There, the generator has written `guesses`, while the other places have the original token. `generator` has a row of logits for each place, over the vocabulary, and `detector` one logit for each place: high means "replaced". If a guess happens to be the original token, it counts as **not** replaced.

- The loss of the generator is the mean cross-entropy over the gaps, with the original tokens.
- The loss of the detector is the mean binary cross-entropy over all places.

Return the first loss plus `weight` times the second one, the share of places at which a token was really replaced, and the share at which the detector is right, if it says "replaced" for logits above 0. There is at least one gap.
--- paper
[ELECTRA: Pre-training Text Encoders as Discriminators Rather Than Generators](https://arxiv.org/abs/2003.10555) (2020)
--- notes
It looks like a game between two networks, but isn't: the generator only learns to fill gaps, not to fool the detector, because choosing a word has no gradient. The weight is 50, since telling "real" from "replaced" has a much smaller loss than choosing among 30 000 words. Afterwards, only the detector is used.
--- numpy
def electra_loss(tokens, guesses, hidden, generator, detector, weight):
    z = generator[hidden]
    z = z - z.max(axis=1, keepdims=True)
    fill = (np.log(np.exp(z).sum(axis=1)) - z[np.arange(len(z)), tokens[hidden]]).mean()
    replaced = hidden & (guesses != tokens)
    detect = (np.logaddexp(0, detector) - replaced * detector).mean()
    return fill + weight * detect, replaced.mean(), ((detector > 0) == replaced).mean()
--- torch
def electra_loss(tokens, guesses, hidden, generator, detector, weight):
    replaced = torch.where(hidden, guesses, tokens).ne(tokens).double()
    fill = F.cross_entropy(generator, tokens.masked_fill(~hidden, -100))
    detect = F.binary_cross_entropy_with_logits(detector, replaced)
    return fill + weight * detect, replaced.mean(), (detector.gt(0) == replaced.bool()).double().mean()
--- tests
[0, 1], [0, 0], [false, true], [[0, 0], [1, 0]], [-1, 1], 1.0
[2, 1, 0], [2, 1, 1], [true, false, true], [[0, 0, 2], [0, 0, 0], [1, 1, 0]], [-2, -1, 0.5], 2.0
i(0, 6, 12), i(0, 6, 12), [j % 4 == 1 for j in range(12)], n(12, 6), n(12), 50.0
i(0, 10, 40), i(0, 10, 40), [j % 6 == 0 for j in range(40)], n(40, 10), n(40), 50.0
=== Say It Only Once | easy | Natural Language Processing, Generative AI | penalize(logits: array, tokens: ints, repetition: float, presence: float, frequency: float) -> array
Language models like to repeat themselves. APIs offer three penalties against it. `tokens` is what was written so far. Change the logits of all tokens in it, in this order, and leave the others alone:

1. Divide positive logits by `repetition`, and multiply negative ones with it, once for each different token.
2. Subtract `presence` once.
3. Subtract `frequency` as many times as the token was written.

Return the new logits.
--- paper
[CTRL: A Conditional Transformer Language Model for Controllable Generation](https://arxiv.org/abs/1909.05858) (2019)
--- notes
Always dividing would be a mistake: a negative logit divided by 1.2 is closer to 0, so the token would become more likely. The first penalty depends on where zero is, which has no meaning for logits, so the two others are cleaner. High values make a text worse, because even "the" must not be repeated then.
--- numpy
def penalize(logits, tokens, repetition, presence, frequency):
    counts = np.bincount(tokens, minlength=len(logits))
    changed = np.where(logits > 0, logits / repetition, logits * repetition) - presence - frequency * counts
    return np.where(counts > 0, changed, logits)
--- torch
def penalize(logits, tokens, repetition, presence, frequency):
    used, counts = tokens.unique(return_counts=True)
    old = logits[used]
    new = old * repetition ** -old.sign() - presence - frequency * counts
    return logits.scatter(0, used, new)
--- tests
[2, -1, 0.5], [0, 1, 0], 2.0, 0.0, 0.0
[2, -1, 0.5], [0, 1, 0], 1.0, 0.5, 0.25
n(12), i(0, 12, 8), 1.3, 0.2, 0.1
n(30), i(0, 30, 50), 1.1, 0.0, 0.4
=== No Phrase Twice | easy | Natural Language Processing, Generative AI, Hash Table | forbidden_tokens(tokens: list, n: int) -> list
To keep a summary from going in circles, no group of `n` tokens in a row may appear twice in it. `tokens` is what was written so far. Return all tokens that must not come next, because they would complete such a group a second time, in ascending order and each once.
--- notes
The last `n − 1` tokens are the beginning of the next group. Look for all earlier places with the same beginning, and forbid what followed there. A dictionary from beginnings to followers does this in constant time for each new token. With `n = 1`, no token may ever be repeated. The rule is blunt: names such as "New York City" then also appear only once.
--- numpy
def forbidden_tokens(tokens, n):
    last = tokens[len(tokens) - n + 1:]
    if len(last) < n - 1: return []
    return sorted({tokens[i + n - 1] for i in range(len(tokens) - n + 1) if tokens[i:i + n - 1] == last})
--- check
def forbidden_tokens(tokens, n):
    groups = [tuple(tokens[i:i + n]) for i in range(len(tokens) - n + 1)]
    return [t for t in sorted(set(tokens)) if tuple((tokens + [t])[-n:]) in groups]
--- tests
[1, 2, 3, 1, 2], 3
[5, 6, 5, 7, 5], 2
[4, 4, 9], 1
i(0, 3, 40), 3
i(0, 3, 90), 4
[1, 2], 5
=== Neither Dull nor Strange | medium | Natural Language Processing, Generative AI, Information Theory | typical_sampling(logits: array, mass: float) -> array
People don't always say the most likely word, as that would be dull, but rarely a very unlikely one. They choose words that are about as surprising as one would expect. With `p` as the softmax of the logits, the expected surprise is the entropy `H = −Σ p · ln p`.

1. Sort the tokens by `|−ln p − H|`, the smallest first.
2. Keep the smallest number of them, from the start, whose probabilities add up to at least `mass`, which is below 1.
3. Set the others to 0, and divide by the sum.

Return the new probabilities. No two tokens have the same distance.
--- paper
[Locally Typical Sampling](https://arxiv.org/abs/2202.00666) (2022)
--- notes
Unlike top-p, this can remove the most likely token, if the model is unsure otherwise. A token stays if the sum of all before it is still below `mass`. The idea is from information theory: long sequences nearly always have a surprise close to the entropy, and the most probable sequence is not one of them.
--- numpy
def typical_sampling(logits, mass):
    p = np.exp(logits - logits.max())
    p /= p.sum()
    surprise = -np.log(p)
    order = np.argsort(abs(surprise - p @ surprise))
    keep = order[np.cumsum(p[order]) - p[order] < mass]
    result = np.zeros_like(p)
    result[keep] = p[keep]
    return result / result.sum()
--- torch
def typical_sampling(logits, mass):
    log_p = logits.log_softmax(0)
    p = log_p.exp()
    distance = (log_p + torch.distributions.Categorical(p).entropy()).abs()
    before = ((distance < distance[:, None]) * p).sum(1)
    return p.where(before < mass, 0) / p[before < mass].sum()
--- tests
[2.0, 1.0, 0.5, -1.0], 0.5
[5.0, 0.0, 0.3], 0.2
fine(12), 0.6
[4 * v for v in fine(40)], 0.9
[20 * v for v in fine(25)], 0.95
=== Likely, but Not the Same Again | medium | Natural Language Processing, Generative AI | contrastive_choice(probabilities: array, vectors: array, earlier: array, k: int, alpha: float) -> tuple(int, float)
Always choosing the most likely token leads into loops, and drawing at random into nonsense. Contrastive search does neither. `probabilities` has the chance of each token, row `v` of `vectors` the state that the model would have after choosing token `v`, and `earlier` the states of all tokens written so far.

Of the `k` most likely tokens, choose the one with the highest

```math
(1 - \alpha) \cdot p(v) - \alpha \cdot \max_{j} \cos(h_v, h_j)
```

where `h_j` are the rows of `earlier`. Return the token and its score.
--- paper
[A Contrastive Framework for Neural Text Generation](https://arxiv.org/abs/2202.06417) (2022)
--- notes
A repeated token has nearly the same state as before, so its cosine is close to 1, and the penalty is high. With `alpha = 0` it is the usual greedy choice. The price: the model has to compute the states of all `k` candidates, but they fit into one batch.
--- numpy
def contrastive_choice(probabilities, vectors, earlier, k, alpha):
    top = np.argsort(-probabilities)[:k]
    unit = lambda x: x / np.linalg.norm(x, axis=1, keepdims=True)
    score = (1 - alpha) * probabilities[top] - alpha * (unit(vectors[top]) @ unit(earlier).T).max(axis=1)
    return top[score.argmax()], score.max()
--- torch
def contrastive_choice(probabilities, vectors, earlier, k, alpha):
    p, top = probabilities.topk(k)
    same = F.cosine_similarity(vectors[top][:, None], earlier, dim=2).amax(1)
    value, place = torch.lerp(p, -same, alpha).max(0)
    return top[place], value
--- tests
[0.5, 0.3, 0.2], [[1, 0], [0, 1], [-1, 0]], [[1, 0.1]], 2, 0.5
[0.5, 0.3, 0.2], [[1, 0], [0, 1], [-1, 0]], [[1, 0.1]], 3, 0.1
fine(20), n(20, 6), n(8, 6), 5, 0.6
fine(50), n(50, 4), n(20, 4), 8, 0.4
=== Beams That Differ | medium | Natural Language Processing, Generative AI | diverse_beams(start: int, transitions: array, groups: int, length: int, strength: float) -> list
Beam search often returns five texts that differ in one comma. Let several groups write, and make each avoid what the others say. Here, each group has only one text.

`transitions[a][b]` is the logarithm of the probability that token `b` follows token `a`. All groups begin after `start`. In each of the `length` steps, the groups choose one after the other: each takes the token with the highest value of

```math
\text{transitions}[\text{last token}][b] - \text{strength} \cdot (\text{number of earlier groups that chose } b \text{ in this step})
```

Return `[tokens, score]` for each group in order. The score is the sum of the logarithms, without the penalties. No two values are equal.
--- paper
[Diverse Beam Search: Decoding Diverse Solutions from Neural Sequence Models](https://arxiv.org/abs/1610.02424) (2016)
--- notes
The first group does the usual greedy search. The penalty only compares the same step, so a text that is shifted by one word counts as different. Several candidates are useful if a second model, or a person, chooses the best one. For language models, drawing several texts with a temperature has mostly replaced it.
--- numpy
def diverse_beams(start, transitions, groups, length, strength):
    texts, scores = [[] for _ in range(groups)], [0.0] * groups
    for _ in range(length):
        chosen = np.zeros(transitions.shape[1])
        for g, text in enumerate(texts):
            row = transitions[text[-1] if text else start]
            token = int((row - strength * chosen).argmax())
            text.append(token)
            scores[g] += row[token]
            chosen[token] += 1
    return [[text, score] for text, score in zip(texts, scores)]
--- torch
def diverse_beams(start, transitions, groups, length, strength):
    # A step of a group only needs the same step of the earlier groups, so one group after the other also works
    used, result = torch.zeros(length, transitions.shape[1]), []
    for _ in range(groups):
        token, tokens, score = start, [], 0
        for t in range(length):
            last = token
            token = torch.argmax(transitions[last] - strength * used[t]).item()
            used[t, token] += 1
            tokens.append(token)
            score = score + transitions[last, token]
        result.append([tokens, score])
    return result
--- tests
0, [[-1.5, -0.6, -1.4], [-0.9, -1.2, -1.3], [-0.7, -1.0, -2.2]], 2, 3, 1.0
0, [[-1.5, -0.6, -1.4], [-0.9, -1.2, -1.3], [-0.7, -1.0, -2.2]], 3, 2, 0.05
2, np.log(np.array(fine(8, 8))).tolist(), 4, 6, 0.5
5, np.log(np.array(fine(20, 20))).tolist(), 6, 10, 0.2
=== Answer Only in the Allowed Form | medium | Natural Language Processing, Generative AI, Finite Automaton | constrained_text(logits: array, vocabulary: list, moves: list, finals: list) -> str
A program that reads the answer of a language model needs a fixed form, such as a date. Never let the model write anything else. The form is an automaton: it begins in state 0, and `moves[s]` says for each allowed character in state `s` which state comes next. The text may end in the states in `finals`.

A token of `vocabulary` can have several characters. It is allowed if all of them can be read one after the other from the current state. The token `<end>` is only allowed in a final state.

In step `t`, choose the allowed token with the highest value in `logits[t]`, and go to its state. Stop at `<end>`, if no token is allowed, or after the last row. Return the text, without `<end>`. No two values in a row are equal.
--- paper
[Efficient Guided Generation for Large Language Models](https://arxiv.org/abs/2307.09702) (2023)
--- notes
Set the logits of all other tokens to minus infinity, and the rest goes on as usual. In practice, the allowed tokens for each state are computed once in advance, so it costs nearly nothing for each step. JSON needs a stack in addition, as its brackets can be nested. The form is then always right, but not the content.
--- numpy
def constrained_text(logits, vocabulary, moves, finals):
    def walk(state, token):
        for c in token:
            state = moves[state].get(c)
            if state is None: return None
        return state
    state, text = 0, ""
    for row in logits:
        allowed = {}
        for i, token in enumerate(vocabulary):
            goal = walk(state, token) if token != "<end>" else state if state in finals else None
            if goal is not None: allowed[i] = goal
        if not allowed: break
        best = max(allowed, key=lambda i: row[i])
        if vocabulary[best] == "<end>": break
        text += vocabulary[best]
        state = allowed[best]
    return text
--- check
def constrained_text(logits, vocabulary, moves, finals):
    def states(text):
        s = 0
        for c in text:
            if c not in moves[s]: return -1
            s = moves[s][c]
        return s
    text = ""
    for row in logits:
        for i in np.argsort(-row):
            token = vocabulary[i]
            if token == "<end>":
                if states(text) in finals: return text
            elif states(text + token) >= 0:
                text += token
                break
        else: return text
    return text
--- tests
[[1, 3, 2, 0], [2, 1, 3, 4], [1, 2, 4, 3]], ["1", "a", "12", "<end>"], [{"1": 1, "2": 1}, {"1": 1, "2": 1}], [1]
[[0, 2, 1], [0, 1, 2]], ["yes", "no", "<end>"], [{"y": 1}, {"e": 2}, {"s": 3}, {}], [3]
fine(10, 8), ["0", "1", "20", "-", "-1", "0-2", "12", "<end>"], [{c: 1 for c in "0123"}, {c: 2 for c in "0123"}, {"-": 3}, {c: 4 for c in "0123"}, {c: 5 for c in "0123"}, {}], [5]
fine(14, 9), ["a", "b", "ab", "ba", "c", "abc", "cc", "bb", "<end>"], [{"a": 1, "b": 0}, {"b": 2, "a": 1}, {"c": 0, "a": 1, "b": 2}], [0, 2]
=== Merges With Dropout | medium | Natural Language Processing, Generative AI, Simulation | bpe_dropout(word: str, merges: list, chances: list, p: float) -> list
A tokenizer always cuts a word in the same way, so a model never learns what its pieces are made of. Skipping merges at random helps. `merges` has pairs of pieces, the most important first. At first, the word is split into its characters. Then repeat:

1. Go through all pairs of neighbors from left to right. For each one that is in `merges`, take the next number of `chances`. The pair is skipped in this round if the number is smaller than `p`.
2. If no pair is left, stop.
3. Of those left, merge the one that comes first in `merges`, and of equal ones the leftmost, only at this one place.

There are always enough numbers. Return the pieces.
--- paper
[BPE-Dropout: Simple and Effective Subword Regularization](https://arxiv.org/abs/1910.13267) (2019)
--- notes
With `p = 0` it is the usual byte pair encoding, and with `p = 1` the word stays in single characters. The authors use 0.1, only in training. Translations then get better, above all for words with typing mistakes, as the model has seen many ways to cut the same word.
--- numpy
def bpe_dropout(word, merges, chances, p):
    rank = {tuple(pair): i for i, pair in enumerate(merges)}
    pieces, numbers = list(word), iter(chances)
    while True:
        known = [(rank[pair], i) for i, pair in enumerate(zip(pieces, pieces[1:])) if pair in rank]
        left = [item for item in known if next(numbers) >= p]
        if not left: return pieces
        i = min(left)[1]
        pieces[i:i + 2] = [pieces[i] + pieces[i + 1]]
--- check
def bpe_dropout(word, merges, chances, p):
    def go(pieces, used):
        best = None
        for i in range(len(pieces) - 1):
            pair = [pieces[i], pieces[i + 1]]
            if pair in merges:
                used += 1
                if not chances[used - 1] < p and (best is None or merges.index(pair) < best[0]): best = merges.index(pair), i
        if best is None: return pieces
        i = best[1]
        return go(pieces[:i] + ["".join(pieces[i:i + 2])] + pieces[i + 2:], used)
    return go([*word], 0)
--- tests
"abab", [["a", "b"], ["ab", "ab"]], [0.5, 0.05, 0.9, 0.7, 0.3, 0.6], 0.1
"lower", [["l", "o"], ["e", "r"], ["lo", "w"], ["low", "er"]], [0.9] * 20, 0.0
"lowerlower", [["l", "o"], ["e", "r"], ["lo", "w"], ["low", "er"], ["r", "l"]], u(0, 1, 80), 0.3
"banananaban", [["a", "n"], ["b", "an"], ["an", "an"], ["n", "a"], ["ban", "an"]], u(0, 1, 120), 0.5
"xyz", [["a", "b"]], [0.5], 0.5
=== Show a Text While It Is Written | medium | Natural Language Processing, Generative AI, Bit Manipulation | stream_characters(tokens: list) -> list
A chat shows each token as soon as it arrives. But tokens are pieces of bytes, and an emoji can be spread over several of them. Showing half of it gives `�`. For each token, a list of bytes, return the characters that can be shown after it arrived, as a list of their numbers (what `ord` gives). Keep bytes of an unfinished character until the rest is there.

All tokens together are valid UTF-8. The first byte of a character says how many it has:

| First byte | Bytes | Its share of the number |
|---|---|---|
| below 128 | 1 | all of it |
| 192 to 223 | 2 | the lowest 5 bits |
| 224 to 239 | 3 | the lowest 4 bits |
| from 240 on | 4 | the lowest 3 bits |

Each of the other bytes, 128 to 191, adds its lowest 6 bits.
--- notes
Keep the number so far, and how many bytes are missing. `number << 6 | byte & 63` adds six bits. Python has this built in, as `codecs.getincrementaldecoder("utf-8")`. The same care is needed for stop words: if the text so far ends with the beginning of one, wait before showing it.
--- numpy
def stream_characters(tokens):
    result, number, missing = [], 0, 0
    for token in tokens:
        ready = []
        for byte in token:
            if missing: number, missing = number << 6 | byte & 63, missing - 1
            else:
                missing = 0 if byte < 128 else 1 if byte < 224 else 2 if byte < 240 else 3
                number = byte & (127, 31, 15, 7)[missing]
            if not missing: ready.append(number)
        result.append(ready)
    return result
--- check
def stream_characters(tokens):
    import codecs
    decoder = codecs.getincrementaldecoder("utf-8")()
    return [[ord(c) for c in decoder.decode(bytes(token))] for token in tokens]
--- tests
[[72, 105], [32, 240, 159], [153, 130, 33]]
[[195], [169], [97]]
[[c] for c in "नमस्ते 🚀!".encode()]
[list("模型 est très 🙂🙂 good".encode()[j:j + 5]) for j in range(0, 36, 5)]
[[], [65], []]
=== How Many Names Were Found? | medium | Natural Language Processing, Metric | entity_scores(gold: list, predicted: list) -> tuple(float, float, float)
Counting right tags is too kind to a system that looks for names, since most words are none. Count whole names. `gold` and `predicted` have a list of tags for each sentence: `B-PER` begins a name of the kind `PER`, `I-PER` continues it, and `O` is outside. An `I-` without a name of the same kind directly before it also begins one.

A predicted name is right only if a real one has the same beginning, end and kind. Over all sentences together, compute

- the precision: right ones, divided by all predicted ones,
- the recall: right ones, divided by all real ones,
- F1: `2 · right / (predicted + real)`.

Something divided by 0 is 0. Return the three.
--- notes
A name with one missing word counts as two mistakes: one that wasn't found, and one that is wrong. This strict rule comes from a competition in 2003 and is still the standard. A system with 97 % right tags may only find 85 % of the names.
--- numpy
def entity_scores(gold, predicted):
    def names(sentences):
        result = set()
        for s, tags in enumerate(sentences):
            start = None
            for i, tag in enumerate(tags + ["O"]):
                goes_on = start is not None and tag == "I-" + tags[start][2:]
                if not goes_on:
                    if start is not None: result.add((s, start, i, tags[start][2:]))
                    start = i if tag != "O" else None
        return result
    real, found = names(gold), names(predicted)
    right = len(real & found)
    share = lambda a, b: a / b if b else 0.0
    return share(right, len(found)), share(right, len(real)), share(2 * right, len(real) + len(found))
--- check
def entity_scores(gold, predicted):
    def names(tags):
        text = " ".join(tags) + " "
        out, pattern = [], re.compile(r"[BI]-(\w+) (?:I-\1 )*")
        for match in pattern.finditer(text): out.append((text[:match.start()].count(" "), match[0].count(" "), match[1]))
        return out
    a, b = [names(t) for t in gold], [names(t) for t in predicted]
    right = sum(name in y for x, y in zip(a, b) for name in x)
    real, found = sum(map(len, a)), sum(map(len, b))
    p, r = right / max(found, 1), right / max(real, 1)
    return p, r, 2 * p * r / (p + r) if right else 0.0
--- tests
[["B-PER", "I-PER", "O", "B-LOC"]], [["B-PER", "O", "O", "B-LOC"]]
[["O", "O"], ["B-LOC", "B-LOC"]], [["O", "I-ORG"], ["B-LOC", "I-LOC"]]
[["O"]], [["O"]]
[pick(["O", "O", "B-PER", "I-PER", "B-LOC", "I-LOC"], 12) for _ in range(6)], [pick(["O", "B-PER", "I-PER", "B-LOC", "I-LOC"], 12) for _ in range(6)]
[["O", "B-PER", "I-PER"] * 5, ["B-LOC", "I-LOC", "O"] * 4], [["O", "B-PER", "I-PER"] * 4 + ["O"] * 3, ["B-LOC", "I-LOC", "I-LOC"] * 4]
=== Find the Answer in a Text | medium | Natural Language Processing, Dynamic Programming | answer_span(start: array, end: array, first: int, longest: int) -> tuple(int, int, float)
A network for question answering marks where the answer begins and ends. `start[i]` and `end[i]` are its scores for each token. The tokens before `first` are the question, and can't be part of an answer. Position 0 stands for "there is no answer".

Find the positions `i <= j`, both at least `first`, with at most `longest` tokens from `i` to `j`, both included, and the largest `start[i] + end[j]`. If `start[0] + end[0]` is larger than this, the answer is `(0, 0)`.

Return `i`, `j` and the difference between the best sum of an answer and that of position 0. No two sums are equal.
--- paper
[Know What You Don't Know: Unanswerable Questions for SQuAD](https://arxiv.org/abs/1806.03822) (2018)
--- notes
Taking the best beginning and the best end separately can give an end that comes first. Trying all pairs takes the length times `longest` steps, and a sliding maximum of the beginnings only the length. The difference is useful as a threshold: how sure must the system be before it answers?
--- numpy
def answer_span(start, end, first, longest):
    sums = start[:, None] + end
    place = np.arange(len(start))
    size = place - place[:, None] + 1
    sums = np.where((size >= 1) & (size <= longest) & (place[:, None] >= first), sums, -np.inf)
    i, j = np.unravel_index(sums.argmax(), sums.shape)
    lead = sums[i, j] - start[0] - end[0]
    return (i, j, lead) if lead > 0 else (0, 0, lead)
--- torch
def answer_span(start, end, first, longest):
    best = (-math.inf, 0, 0)
    begins = collections.deque()
    for j in range(first, len(end)):
        while begins and start[begins[-1]] < start[j]: begins.pop()
        begins.append(j)
        if begins[0] <= j - longest: begins.popleft()
        best = max(best, ((start[begins[0]] + end[j]).item(), begins[0], j))
    lead = best[0] - (start[0] + end[0]).item()
    return (best[1], best[2], lead) if lead > 0 else (0, 0, lead)
--- tests
[0, 0, 1, 4, 2], [0.5, 0, 3, 1, 2.5], 2, 3
[5, 0, 1, 2], [3, 0, 2, 1], 1, 2
fine(20), fine(20), 5, 4
[3 * v for v in fine(60)], [2 * v for v in fine(60)], 12, 8
[0.5] + fine(30), [0.5] + fine(30), 8, 10
=== Score an Answer | easy | Natural Language Processing, Metric, Hash Table | answer_scores(prediction: str, answers: list) -> tuple(float, float)
Is "the Eiffel Tower!" the same answer as "Eiffel tower"? Before comparing, bring each text into one form: make it small, remove all characters of `string.punctuation`, remove the words `a`, `an` and `the`, and split it at spaces.

- The exact match is 1 if both have the same words in the same order, and otherwise 0.
- For F1, count the words that both have, each as often as in the text that has it less often. With this number `s`, F1 is `2s / (words of both together)`. If both have no words at all, it is 1.

Of several right `answers`, the best counts, separately for each score. Return the exact match and F1.
--- paper
[SQuAD: 100,000+ Questions for Machine Comprehension of Text](https://arxiv.org/abs/1606.05250) (2016)
--- notes
`Counter(a) & Counter(b)` has the common words with the smaller count. F1 gives points to "in Paris, France" if "Paris" was expected. Long answers of language models get low scores this way although they are right, so today another model is often the judge.
--- numpy
def answer_scores(prediction, answers):
    def words(text):
        text = text.lower().translate(str.maketrans("", "", string.punctuation))
        return [word for word in text.split() if word not in ("a", "an", "the")]
    def f1(a, b):
        shared = (collections.Counter(a) & collections.Counter(b)).total()
        return 2 * shared / (len(a) + len(b)) if a or b else 1.0
    own, others = words(prediction), [words(answer) for answer in answers]
    return float(own in others), max(f1(own, other) for other in others)
--- check
def answer_scores(prediction, answers):
    def words(text):
        text = "".join(c for c in text.lower() if c not in string.punctuation)
        return re.sub(r"\b(a|an|the)\b", " ", text).split()
    def f1(a, b):
        rest, shared = list(b), 0
        for word in a:
            if word in rest:
                rest.remove(word)
                shared += 1
        if not a and not b: return 1.0
        return 0.0 if not shared else 2 / (len(a) / shared + len(b) / shared)
    results = [(float(words(prediction) == words(x)), f1(words(prediction), words(x))) for x in answers]
    return max(r[0] for r in results), max(r[1] for r in results)
--- tests
"The Eiffel Tower!", ["Eiffel tower", "a tower"]
"in Paris, France", ["Paris", "Paris (France)"]
"the", ["An", "x"]
"no no no", ["no no", "yes no yes no"]
"It was 1,000 years ago.", ["1000 years", "a thousand years ago"]
=== Classes That Were Never Trained | easy | Natural Language Processing, Transfer Learning | zero_shot(logits: array, several: bool) -> array
A model that was trained to compare sentences can sort texts into any classes, without a single example. For the text "The new phone is fast", ask whether it follows that "This text is about sports", "… about technology", and so on. Row `i` of `logits` is the result for class `i`: the scores for contradiction, neutral and entailment, in this order.

- If `several` is false, exactly one class is right: return the softmax of the entailment scores over all classes.
- If it is true, each class can be right or wrong for itself: for each, return the probability of entailment, from a softmax over contradiction and entailment only.
--- paper
[Benchmarking Zero-shot Text Classification: Datasets, Evaluation and Entailment Approach](https://arxiv.org/abs/1909.00161) (2019)
--- notes
The second one is the sigmoid of the difference of two scores. Neutral is left out, since "neither" says nothing about a class. Each class costs one pass through the network, so many classes are slow. The wording of the sentence matters a lot. Large language models do the same with a question in plain words.
--- numpy
def zero_shot(logits, several):
    if several: return 1 / (1 + np.exp(logits[:, 0] - logits[:, 2]))
    p = np.exp(logits[:, 2] - logits[:, 2].max())
    return p / p.sum()
--- torch
def zero_shot(logits, several):
    return logits[:, [0, 2]].softmax(1)[:, 1] if several else logits[:, 2].softmax(0)
--- tests
[[1, 0, 2], [2, 0, 1]], false
[[1, 0, 2], [2, 0, 1]], true
n(6, 3), false
n(12, 3), true
=== Compare Characters Instead of Words | medium | Natural Language Processing, Metric, String | chrf(candidate: str, reference: str, longest: int, beta: float) -> float
BLEU gives no points if only an ending is wrong. chrF compares groups of characters instead. Remove all spaces from both texts. For each `n` from 1 to `longest` for which both texts have at least one group of `n` characters in a row, count the common groups, each as often as in the text that has it less often. The precision is this number divided by all groups of the candidate, and the recall by all of the reference.

With `P` and `R` as the means of these values over all such `n`, return

```math
\text{chrF} = (1 + \beta^2) \frac{P \cdot R}{\beta^2 P + R}
```

or 0 if both are 0, or if there is no such `n`.
--- paper
[chrF: character n-gram F-score for automatic MT evaluation](https://aclanthology.org/W15-3049/) (2015)
--- notes
The usual values are 6 characters and `beta = 2`, which makes the recall twice as important as the precision. It fits the judgment of people better than BLEU, above all for languages with many word forms, and needs no tokenizer, so nobody can choose one that gives better scores.
--- numpy
def chrf(candidate, reference, longest, beta):
    a, b = candidate.replace(" ", ""), reference.replace(" ", "")
    groups = lambda text, n: collections.Counter(text[i:i + n] for i in range(len(text) - n + 1))
    p, r, orders = 0, 0, min(longest, len(a), len(b))
    for n in range(1, orders + 1):
        same = (groups(a, n) & groups(b, n)).total()
        p += same / (len(a) - n + 1)
        r += same / (len(b) - n + 1)
    return (1 + beta ** 2) * p * r / (beta ** 2 * p + r) / orders if p else 0.0
--- check
def chrf(candidate, reference, longest, beta):
    a, b = "".join(candidate.split(" ")), "".join(reference.split(" "))
    ps, rs = [], []
    for n in range(1, longest + 1):
        x, y = [a[i:i + n] for i in range(len(a) - n + 1)], [b[i:i + n] for i in range(len(b) - n + 1)]
        if x and y:
            same = sum(min(x.count(g), y.count(g)) for g in set(x))
            ps.append(same / len(x))
            rs.append(same / len(y))
    if not ps or not sum(ps): return 0.0
    p, r = np.mean(ps), np.mean(rs)
    return float(1 / ((1 / p + beta ** 2 / r) / (1 + beta ** 2)))
--- tests
"the cats", "the cat", 2, 1.0
"abc", "xyz", 3, 2.0
"he goes to school", "he went to the school", 6, 2.0
"kitaplarimizdan", "kitaplarimiz", 6, 2.0
"ab", "abab abab ab", 6, 2.0
=== ROUGE-1 and ROUGE-2 | easy | Natural Language Processing, Metric, Hash Table | rouge_n(candidate: str, reference: str, n: int) -> tuple(float, float, float)
How much of a good summary is in another one? Make both small and split them at spaces. Count all groups of `n` words in a row. The common ones count as often as in the text that has them less often.

The precision is the common ones divided by all groups of the candidate, the recall is divided by all of the reference, and F1 is `2PR / (P + R)`. Something divided by 0 is 0. Return the three.
--- paper
[ROUGE: A Package for Automatic Evaluation of Summaries](https://aclanthology.org/W04-1013/) (2004)
--- notes
At first, only the recall was reported, but then a summary could win by being long. Two texts with the same words in another order have a perfect ROUGE-1, but not ROUGE-2. Papers usually report both, and ROUGE-L. None of them notices if a summary says the opposite with a single "not".
--- numpy
def rouge_n(candidate, reference, n):
    def groups(text):
        words = text.lower().split()
        return collections.Counter(zip(*(words[i:] for i in range(n))))
    a, b = groups(candidate), groups(reference)
    same = (a & b).total()
    share = lambda x, y: x / y if y else 0.0
    return share(same, a.total()), share(same, b.total()), share(2 * same, a.total() + b.total())
--- check
def rouge_n(candidate, reference, n):
    a, b = candidate.lower().split(), reference.lower().split()
    a, b = ([" ".join(x[i:i + n]) for i in range(len(x) - n + 1)] for x in (a, b))
    same = sum(min(a.count(g), b.count(g)) for g in set(a) | set(b))
    p, r = same / max(len(a), 1), same / max(len(b), 1)
    return p, r, 2 * p * r / (p + r) if same else 0.0
--- tests
"the cat sat", "The cat sat on the mat", 1
"the cat sat", "The cat sat on the mat", 2
"one", "one", 2
" ".join(pick(["a", "b", "c", "d"], 30)), " ".join(pick(["a", "b", "c", "d"], 25)), 2
" ".join(pick(["a", "b", "c", "d", "e"], 40)), " ".join(pick(["a", "b", "c", "d", "e"], 50)), 3
=== Compare Meanings With BERTScore | easy | Natural Language Processing, Metric, Deep Learning | bert_score(candidate: array, reference: array, rare_candidate: array, rare_reference: array) -> tuple(float, float, float)
"Quick" instead of "fast" is no mistake. So compare vectors of words instead of the words. Rows of `candidate` and `reference` are the vectors of their tokens, from a network that knows the context. `rare_candidate` and `rare_reference` say how much each token counts, for example by how rare it is.

- The precision: for each token of the candidate, take the largest cosine similarity with any token of the reference. Take the mean, weighted by `rare_candidate`.
- The recall: the same for each token of the reference, with `rare_reference`.
- F1 is `2PR / (P + R)`.

Return the three. `P + R` is not 0.
--- paper
[BERTScore: Evaluating Text Generation with BERT](https://arxiv.org/abs/1904.09675) (2019)
--- notes
One matrix has all similarities, and the maximum over rows or columns gives both. As the vectors depend on the context, "bank" next to "river" isn't similar to "bank" next to "money". The values are always high, often above 0.8, so they are only good for comparing systems. A wrong number or a "not" changes them very little.
--- numpy
def bert_score(candidate, reference, rare_candidate, rare_reference):
    unit = lambda x: x / np.linalg.norm(x, axis=1, keepdims=True)
    same = unit(candidate) @ unit(reference).T
    p = np.average(same.max(axis=1), weights=rare_candidate)
    r = np.average(same.max(axis=0), weights=rare_reference)
    return p, r, 2 * p * r / (p + r)
--- torch
def bert_score(candidate, reference, rare_candidate, rare_reference):
    same = F.cosine_similarity(candidate[:, None], reference[None], dim=2)
    p = same.amax(1) @ rare_candidate / rare_candidate.sum()
    r = same.amax(0) @ rare_reference / rare_reference.sum()
    return p, r, 2 / (1 / p + 1 / r)
--- tests
[[1, 0], [0, 1]], [[1, 0]], [1, 1], [1]
[[1, 0], [3, 4]], [[0, 2], [1, 1]], [1, 3], [2, 1]
n(6, 4), n(9, 4), u(0.1, 2, 6), u(0.1, 2, 9)
n(20, 8), n(15, 8), u(0.1, 5, 20), u(0.1, 5, 15)
=== Sentences for a Summary | medium | Natural Language Processing, Greedy, Metric | choose_sentences(sentences: list, summary: str, most: int) -> list
To train a model that chooses the important sentences of an article, one needs to know which they are. But newspapers only come with a summary written by a person. So find the sentences that fit it best.

Begin with none. In each round, try to add each sentence that isn't chosen yet, and compute the ROUGE-1 F1 of all chosen words with the summary: `2s / (words of both)`, where `s` counts the common words, each as often as in the text that has it less often. Add the sentence with the highest value, the first one if several have it. Stop if none makes the value larger than before, or if there are `most` sentences.

Words are separated by spaces, and upper and lower case are the same. Return the numbers of the chosen sentences, counted from 0, in ascending order.
--- paper
[SummaRuNNer: A Recurrent Neural Network based Sequence Model for Extractive Summarization of Documents](https://arxiv.org/abs/1611.04230) (2016)
--- notes
Trying all combinations would be exact, but there are too many. The greedy choice can be wrong, as in every problem of this kind, but is close enough. The result is also the best that any system could reach that only copies sentences, and it is far from perfect, because people write summaries in their own words.
--- numpy
def choose_sentences(sentences, summary, most):
    texts = [collections.Counter(sentence.lower().split()) for sentence in sentences]
    goal = collections.Counter(summary.lower().split())
    chosen, words, best = [], collections.Counter(), 0
    while len(chosen) < most:
        def value(i):
            both = words + texts[i]
            return 2 * (both & goal).total() / (both.total() + goal.total())
        rest = [i for i in range(len(texts)) if i not in chosen]
        if not rest: break
        i = max(rest, key=value)
        if value(i) <= best: break
        best = value(i)
        chosen.append(i)
        words += texts[i]
    return sorted(chosen)
--- check
def choose_sentences(sentences, summary, most):
    from fractions import Fraction
    goal = summary.lower().split()
    def f1(chosen):
        text = " ".join(sentences[i] for i in chosen).lower().split()
        return Fraction(2 * sum(min(text.count(w), goal.count(w)) for w in set(goal)), len(text) + len(goal))
    chosen = []
    for _ in range(most):
        options = [(f1(chosen + [i]), -i) for i in range(len(sentences)) if i not in chosen]
        if not options or max(options)[0] <= f1(chosen): break
        chosen.append(-max(options)[1])
    return sorted(chosen)
--- tests
["It rained all day", "The king is dead", "Long live the king"], "the king is dead long live the king", 3
["a b", "b c", "c d"], "b c d", 2
["x y", "z"], "q", 2
[" ".join(pick(["a", "b", "c", "d", "e", "f", "g", "h"], 6)) for _ in range(12)], " ".join(pick(["a", "b", "c", "d", "e", "f"], 20)), 4
[" ".join(pick(["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"], 5)) for _ in range(20)], " ".join(pick(["a", "b", "c", "d", "e", "f"], 30)), 20
=== Who Is Meant by "She"? | medium | Natural Language Processing, Metric, Hash Table | b_cubed(gold: list, predicted: list) -> tuple(float, float, float)
"Ada wrote to her brother. She …" A system groups all words that mean the same person. How good are its groups? `gold[i]` is the number of the real group of word `i`, and `predicted[i]` that of the system. The numbers themselves have no meaning, only which words share one.

For each word, look at its predicted group and its real one, both including the word itself. Its precision is the share of the predicted group that is also in the real one, and its recall the share of the real group that is also in the predicted one. Return the means over all words, and their F1, `2PR / (P + R)`.
--- notes
The number of words in both groups is a count of the pair `(gold, predicted)`. Putting everything into one group gives a perfect recall, and each word alone a perfect precision, so only both together say something. The measure is called B³. It works for every kind of clustering, if the right groups are known.
--- numpy
def b_cubed(gold, predicted):
    both, real, own = (collections.Counter(x) for x in (zip(gold, predicted), gold, predicted))
    p = sum(count ** 2 / own[b] for (a, b), count in both.items()) / len(gold)
    r = sum(count ** 2 / real[a] for (a, b), count in both.items()) / len(gold)
    return p, r, 2 * p * r / (p + r)
--- check
def b_cubed(gold, predicted):
    g, q = np.array(gold), np.array(predicted)
    same_gold, same_own = g[:, None] == g, q[:, None] == q
    both = (same_gold & same_own).sum(axis=1)
    p, r = (both / same_own.sum(axis=1)).mean(), (both / same_gold.sum(axis=1)).mean()
    return float(p), float(r), float(2 / (1 / p + 1 / r))
--- tests
[0, 0, 1, 1], [5, 5, 5, 7]
[0, 0, 0], [1, 2, 3]
i(0, 5, 20), i(0, 4, 20)
i(0, 12, 60), i(0, 15, 60)
=== Read a Long Document in Pieces | medium | Natural Language Processing, Sliding Window | document_windows(length: int, size: int, stride: int) -> tuple(list, list)
A model reads at most `size` tokens at once, but the document has `length`. So cut it into windows that overlap: they begin at 0, `stride`, `2 · stride`, …, and each has `size` tokens, or fewer at the end of the document. The first window that reaches the end is the last one. `stride` is at most `size`.

Most tokens are then in several windows. The best one for a token is where it has the most context: the smaller one of the number of tokens before it and after it within the window should be as large as possible. If several are equally good, take the first.

Return the windows as `[start, end]`, where `end` is the position after the last token, and for each token the number of its best window.
--- notes
Without an overlap, an answer that lies across a border would be lost. A token at the edge has seen only half of its context, so its result is less reliable, and this is why the best window counts. Search systems cut documents in the same way, but mostly at paragraphs.
--- numpy
def document_windows(length, size, stride):
    count = max(0, -(-(length - size) // stride)) + 1
    windows = [[k * stride, min(k * stride + size, length)] for k in range(count)]
    def context(k, t):
        start, end = windows[k]
        return min(t - start, end - 1 - t)
    # Outside of a window, one of the two numbers is negative
    return windows, [max(range(count), key=lambda k: context(k, t)) for t in range(length)]
--- check
def document_windows(length, size, stride):
    windows, start = [], 0
    while True:
        windows.append([start, min(start + size, length)])
        if windows[-1][1] == length: break
        start += stride
    best = [None] * length
    for k, (a, b) in enumerate(windows):
        for t in range(a, b):
            value = min(t - a, b - 1 - t)
            if best[t] is None or value > best[t][0]: best[t] = (value, k)
    return windows, [k for _, k in best]
--- tests
7, 4, 2
3, 5, 2
20, 6, 6
50, 16, 5
41, 10, 3
=== Text From a Wiki Page | medium | Natural Language Processing, Regular Expression | plain_text(page: str) -> str
Many texts for training come from Wikipedia, whose pages are full of marks. Remove them, in this order:

1. Remove templates: `{{`, everything up to the matching `}}`, and both. Templates can contain others. Begin with those that contain none, until there are no more.
2. Remove notes: `<ref>` or `<ref …>`, and everything up to the next `</ref>`. Before that, remove those that end by themselves, `<ref … />`.
3. Replace links: `[[Page|text]]` becomes `text`, and `[[Page]]` becomes `Page`. Links don't contain others.
4. Remove two or more `'` in a row, which mean italic or bold.
5. Make one space of several, and remove those at both ends.
--- notes
An innermost template has no brace inside: `\{\{[^{}]*\}\}`. Replacing until nothing changes handles any depth, which a single regular expression can't. For notes, `.*?` stops at the first end, while `.*` would remove everything up to the last one on the page.
--- numpy
def plain_text(page):
    changed = 1
    while changed: page, changed = re.subn(r"\{\{[^{}]*\}\}", "", page)
    page = re.sub(r"<ref[^>]*/>", "", page)
    page = re.sub(r"<ref[^>]*>.*?</ref>", "", page)
    page = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", page)
    return " ".join(re.sub(r"'{2,}", "", page).split())
--- expect
"Pune is a city in India."
"It's bold and italic."
"A B C"
"The river is long."
--- tests
"'''Pune''' is a [[city]] in [[Republic of India|India]].{{citation needed|date={{today}}}}"
"It's '''bold''' and  ''italic''.<ref name=\"a\">See [[Book]]</ref>"
"A<ref name=\"x\" /> B<ref>one</ref> {{a{{b}}{{c{{d}}}}}} C<ref>two</ref>"
"{{Infobox river | name = Mula}} The '''''[[Mula River|river]]''''' is [[long]]."
=== Zipf's Law | easy | Natural Language Processing, Statistics | zipf(counts: array) -> tuple(float, float)
In nearly every long text, the second most frequent word occurs half as often as the first, the third a third as often, and so on. `counts` has how often each word of a text occurs, all larger than 0. Sort them, so the largest has the rank 1. Zipf's law says

```math
\text{count} = \frac{C}{\text{rank}^{s}}
```

Take the logarithm of both sides, which makes it a straight line, and find `s` and `C` by linear regression with the smallest sum of squared errors. Return both. There are at least two words.
--- notes
The slope of `ln(count)` over `ln(rank)` is `−s`, and `C` is `exp` of the value at 0. For English, `s` is close to 1. The consequence for models: half of all different words in a text occur only once, so a vocabulary of whole words is never complete. Cities and incomes follow the same law.
--- numpy
def zipf(counts):
    x, y = np.log(np.arange(1, len(counts) + 1)), np.log(np.sort(counts)[::-1])
    slope, start = np.polyfit(x, y, 1)
    return -slope, np.exp(start)
--- torch
def zipf(counts):
    x, y = torch.arange(1.0, len(counts) + 1).double().log(), counts.sort(descending=True)[0].log()
    s = -((x - x.mean()) @ (y - y.mean())) / (x - x.mean()).square().sum()
    return s, (y.mean() + s * x.mean()).exp()
--- tests
[60, 30, 20]
[3, 9]
i(1, 100, 30)
[round(5000 / (j + 1) ** 1.1) + 1 for j in range(80)]
