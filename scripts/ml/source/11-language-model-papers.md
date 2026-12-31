=== Scale the Context With YaRN | hard | Generative AI, Natural Language Processing | yarn_frequencies(size: int, base: float, factor: float, original: int, fast: float, slow: float) -> tuple(array, float)
A model with rotary positions was trained on texts of up to `original` tokens. Make it read texts that are `factor` times as long.

Pair `i` of the `size / 2` pairs of numbers turns by `θ_i = base^(−2i / size)` with each token. Fast ones must stay, because they tell neighbors apart. Slow ones, which never made a full turn in training, are slowed down by `factor`. In between, mix both. The pair that makes `r` full turns within `original` tokens has the number

```math
d(r) = \frac{size \cdot \ln\left(\frac{original}{2 \pi r}\right)}{2 \ln(base)}
```

With `low = max(⌊d(fast)⌋, 0)` and `high = min(⌈d(slow)⌉, size − 1)`, the share of the slowed frequency is `s_i = (i − low) / (high − low)`, limited to the range from 0 to 1. The new frequency is `θ_i · (1 − s_i) + θ_i / factor · s_i`.

Return the new frequencies, and the number by which attention is scaled: `0.1 · ln(factor) + 1`. Always, `low < high`.
--- paper
[YaRN: Efficient Context Window Extension of Large Language Models](https://arxiv.org/abs/2309.00071) (2023)
--- notes
Simply squeezing all positions also squeezes neighbors together, and the model gets worse at grammar. As most frequencies are untouched here, a short training with long texts is enough.
--- numpy
def yarn_frequencies(size, base, factor, original, fast, slow):
    i = np.arange(size // 2)
    theta = base ** (-2 * i / size)
    d = lambda turns: size * np.log(original / (2 * np.pi * turns)) / (2 * np.log(base))
    low, high = max(np.floor(d(fast)), 0), min(np.ceil(d(slow)), size - 1)
    s = np.clip((i - low) / (high - low), 0, 1)
    return theta * (1 - s) + theta / factor * s, 0.1 * np.log(factor) + 1
--- torch
def yarn_frequencies(size, base, factor, original, fast, slow):
    theta = torch.exp(-torch.arange(0, size, 2) / size * math.log(base))
    place = lambda turns: size / 2 * math.log(original / (2 * math.pi * turns), base)
    low, high = max(math.floor(place(fast)), 0), min(math.ceil(place(slow)), size - 1)
    s = ((torch.arange(size // 2) - low) / (high - low)).clamp(0, 1)
    return torch.lerp(theta, theta / factor, s), 1 + math.log(factor) / 10
--- tests
8, 10000.0, 4.0, 2048, 32.0, 1.0
16, 10000.0, 2.0, 512, 32.0, 1.0
64, 10000.0, 16.0, 4096, 32.0, 1.0
128, 500000.0, 8.0, 8192, 16.0, 2.0
=== Multi-Head Latent Attention | hard | Generative AI, Deep Learning | latent_attention(x: array, wq: array, down: array, up_k: array, up_v: array, wo: array, heads: int) -> array
Keys and values of all earlier tokens fill the memory of a graphics card. DeepSeek's models only keep a short vector for each token, and compute both from it.

`x` has a row for each token. Compute the queries `x · wq`, the short vectors `c = x · down`, and from these the keys `c · up_k` and the values `c · up_v`. Cut queries, keys and values into `heads` equal parts, and do the usual attention for each part: the softmax of `q · k / √(size of a part)` over this and all earlier tokens. Put the results of the heads next to each other again and multiply with `wo`.
--- paper
[DeepSeek-V2: A Strong, Economical, and Efficient Mixture-of-Experts Language Model](https://arxiv.org/abs/2405.04434) (2024)
--- notes
Only `c` has to be stored, once for all heads. `up_k` can be joined with the queries' matrix in advance, so nothing has to be unpacked while generating. The rotary positions don't fit in, because they depend on the token: the real model has a few extra numbers for them.
--- numpy
def latent_attention(x, wq, down, up_k, up_v, wo, heads):
    n = len(x)
    split = lambda v: v.reshape(n, heads, -1).transpose(1, 0, 2)
    c = x @ down
    q, k, v = split(x @ wq), split(c @ up_k), split(c @ up_v)
    scores = q @ k.transpose(0, 2, 1) / np.sqrt(q.shape[-1])
    scores = np.where(np.tri(n, dtype=bool), scores, -np.inf)
    weights = np.exp(scores - scores.max(axis=-1, keepdims=True))
    weights /= weights.sum(axis=-1, keepdims=True)
    return (weights @ v).transpose(1, 0, 2).reshape(n, -1) @ wo
--- torch
def latent_attention(x, wq, down, up_k, up_v, wo, heads):
    split = lambda v: v.unflatten(-1, (heads, -1)).transpose(0, 1)
    c = x @ down
    y = F.scaled_dot_product_attention(split(x @ wq), split(c @ up_k), split(c @ up_v), is_causal=True)
    return y.transpose(0, 1).flatten(1) @ wo
--- tests
[[1, 0], [0, 1]], [[1, 0], [0, 1]], [[1], [2]], [[1, 0]], [[0, 1]], [[1, 0], [0, 1]], 1
[[1, 2], [3, 1], [0, 1]], [[1, 0], [0, 1]], [[1], [0.5]], [[1, 1]], [[2, -1]], [[1, 0], [0, 1]], 2
n(6, 8), n(8, 8), n(8, 3), n(3, 8), n(3, 8), n(8, 8), 2
n(12, 16), n(16, 24), n(16, 4), n(4, 24), n(4, 24), n(24, 16), 4
=== Attention Sinks | medium | Generative AI, Natural Language Processing | streaming_cache(length: int, first: int, recent: int) -> tuple(list, bools)
A chat never ends, but the memory does. Dropping the oldest tokens breaks a model, because it puts much of its attention on the very first ones, whatever they are. So always keep these.

After each token, the memory holds the `first` first tokens and the `recent` last ones. As long as there are at most `first + recent` tokens, it holds all of them.

Return which tokens (counted from 0) are in the memory after each of the `length` tokens, as a list of lists, and the attention mask: `mask[t][s]` says whether token `t` can see token `s`, which is so if `s` is in the memory after token `t`.
--- paper
[Efficient Streaming Language Models with Attention Sinks](https://arxiv.org/abs/2309.17453) (2023)
--- notes
Softmax has to put its 100 % somewhere, even if nothing is relevant. Models learn to use the first tokens for that, since all others can see them. Without them, the attention lands on tokens where it changes the result.
--- numpy
def streaming_cache(length, first, recent):
    t, s = np.indices((length, length))
    mask = (s <= t) & ((s < first) | (s > t - recent))
    return [np.flatnonzero(row) for row in mask], mask
--- torch
def streaming_cache(length, first, recent):
    kept, mask, memory = [], torch.zeros(length, length, dtype=torch.bool), []
    for token in range(length):
        memory.append(token)
        if len(memory) > first + recent: memory.pop(first)
        kept.append(list(memory))
        mask[token, memory] = True
    return kept, mask
--- tests
5, 1, 2
4, 2, 3
12, 4, 4
20, 1, 6
9, 0, 3
=== Quantize With GPTQ | hard | Generative AI, Quantization, Linear Algebra | gptq(w: array, hessian: array, scale: array) -> array
Round the weights of a model to a few steps, and repair the damage as you go: after rounding one weight, change those that are still free, so that the output stays nearly the same.

Each row of `w` is handled on its own, with the same symmetric matrix `H` = `hessian`, which has the inner products of the inputs. Row `r` may only have multiples of `scale[r]`. Go through the columns `j` from first to last:

1. Round the weight: `q = round(w_j / scale) · scale`.
2. With the inverse `P` of the part of `H` for the columns `j, j + 1, …`, change all of these weights: `w ← w − (w_j − q) / P_00 · P_0`, where `P_0` is the first row of `P`.

Then `w_j` is exactly `q`. Return the rounded weights. No value to round is exactly between two steps.
--- paper
[GPTQ: Accurate Post-Training Quantization for Generative Pre-trained Transformers](https://arxiv.org/abs/2210.17323) (2022)
--- notes
The error is `(w − q)ᵀ H (w − q)`, and step 2 makes it as small as possible while `w_j` is fixed. A new inverse for each column would be too slow. But all of them are hidden in one decomposition: with `H⁻¹ = Uᵀ U` for an upper triangular `U`, the vector `P_0 / P_00` is row `j` of `U` divided by `U_jj`.
--- numpy
def gptq(w, hessian, scale):
    w = w.copy()
    upper = np.linalg.cholesky(np.linalg.inv(hessian)).T
    for j in range(w.shape[1]):
        q = np.round(w[:, j] / scale) * scale
        w[:, j:] -= np.outer(w[:, j] - q, upper[j, j:] / upper[j, j])
        w[:, j] = q
    return w
--- torch
def gptq(w, hessian, scale):
    w = w.clone()
    for j in range(w.shape[1]):
        q = (w[:, j] / scale).round() * scale
        # What is still free moves to the new optimum
        rest = hessian[j + 1:, j + 1:]
        if len(rest):
            w[:, j + 1:] += torch.linalg.solve(rest, hessian[j + 1:, j:j + 1] * (w[:, j] - q)).T
        w[:, j] = q
    return w
--- tests
[[0.6, 0.7]], [[2, 1], [1, 2]], [1]
[[1.2, 0.4, -0.3], [0.2, 2.6, 1.1]], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [1, 0.5]
n(4, 6), (lambda a: (a.T @ a + np.eye(6)).round(3).tolist())(np.array(n(20, 6))), u(0.2, 0.5, 4)
n(8, 12), (lambda a: (a.T @ a + np.eye(12)).round(3).tolist())(np.array(n(16, 12))), u(0.1, 0.3, 8)
=== Move Outliers With SmoothQuant | medium | Generative AI, Quantization | smooth(x: array, w: array, alpha: float) -> tuple(array, array, float)
When activations are rounded to 8 bits, a few channels with huge numbers make the steps too coarse for all others. Shift the difficulty into the weights, which have no outliers.

`x` has a row for each token, and the layer computes `x · w`. For each channel `j` of `x`, with the largest absolute value in column `j` of `x` and in row `j` of `w`:

```math
s_j = \frac{(\max_i |x_{ij}|)^{\alpha}}{(\max_k |w_{jk}|)^{1 - \alpha}}
```

Divide column `j` of `x` by `s_j`, and multiply row `j` of `w` with it. Then round both matrices: with the step `largest absolute value / 127` of the whole matrix, replace every number by the nearest multiple of the step.

Return both rounded matrices, and the mean absolute error of their product compared with the original `x · w`. No row or column needed here has only zeros, and no number is exactly between two steps.
--- paper
[SmoothQuant: Accurate and Efficient Post-Training Quantization for Large Language Models](https://arxiv.org/abs/2211.10438) (2022)
--- notes
Without rounding, the product stays exactly the same, since `s` cancels out. The division of `x` costs nothing in practice: the layer norm before it already multiplies each channel with a number, so `1/s` is built in there.
--- numpy
def smooth(x, w, alpha):
    s = np.abs(x).max(axis=0) ** alpha / np.abs(w).max(axis=1) ** (1 - alpha)
    def rounded(v):
        step = np.abs(v).max() / 127
        return np.round(v / step) * step
    a, b = rounded(x / s), rounded(w * s[:, None])
    return a, b, np.abs(a @ b - x @ w).mean()
--- torch
def smooth(x, w, alpha):
    s = torch.exp(alpha * x.abs().amax(0).log() - (1 - alpha) * w.abs().amax(1).log())
    rounded = lambda v: torch.fake_quantize_per_tensor_affine(v, (v.abs().max() / 127).item(), 0, -128, 127)
    a, b = rounded(x / s), rounded(s.diag() @ w)
    return a, b, F.l1_loss(a @ b, x @ w)
--- tests
[[11, 0.1], [-20, 0.2]], [[0.12, 0.2], [0.3, 0.1]], 0.5
[[1, 2, 3]], [[1], [0.5], [0.2]], 0.3
(np.array(n(10, 6)) * [1, 1, 30, 1, 1, 5]).round(2).tolist(), n(6, 4), 0.5
(np.array(n(20, 8)) * [50, 1, 1, 1, 1, 1, 1, 1]).round(2).tolist(), n(8, 8), 0.8
=== Prune Weights With Wanda | easy | Generative AI, Deep Learning | wanda(w: array, x: array, share: float) -> array
Remove half of a model's weights without training it again. The size of a weight alone is a bad guide: a small one matters if its input is large.

The layer computes `w · input` for each row of `x`. The importance of weight `w[i][j]` is its absolute value times the length (Euclidean norm) of column `j` of `x`. In each row of `w`, set the `⌊share · columns⌋` least important weights to 0. Return the new weights. No two in a row are equally important.
--- paper
[A Simple and Effective Pruning Approach for Large Language Models](https://arxiv.org/abs/2306.11695) (2023)
--- notes
A few example texts are enough to measure the inputs. Pruning each row on its own is important: otherwise some outputs would lose nearly all of their weights.
--- numpy
def wanda(w, x, share):
    importance = np.abs(w) * np.linalg.norm(x, axis=0)
    drop = np.argsort(importance, axis=1)[:, :int(share * w.shape[1])]
    result = w.copy()
    np.put_along_axis(result, drop, 0, axis=1)
    return result
--- torch
def wanda(w, x, share):
    count = int(share * w.shape[1])
    importance = w.square() * x.square().sum(0)
    if count == 0: return w
    limit = importance.kthvalue(count, dim=1, keepdim=True).values
    return w * (importance > limit)
--- tests
[[1, -2, 3, 0.5]], [[4, 1, 0.1, 1]], 0.5
[[1, 2], [3, 1]], [[1, 1.1], [1, 1]], 0.2
u(0.5, 3, 5, 10), n(20, 10), 0.3
u(-2, 2, 8, 16), n(30, 16), 0.75
=== Min-P Sampling | easy | Generative AI, Natural Language Processing | min_p(logits: array, temperature: float, limit: float, random: float) -> tuple(array, int)
Leave out unlikely tokens, but decide what is unlikely by how sure the model is.

Compute the probabilities `softmax(logits / temperature)`. Keep the tokens with at least `limit` times the probability of the most likely one, set the others to 0, and divide by the sum. Then choose the first token at which the running sum of these probabilities is larger than `random`.

Return the probabilities and the chosen token.
--- paper
[Turning Up the Heat: Min-p Sampling for Creative and Coherent LLM Outputs](https://arxiv.org/abs/2407.01082) (2024)
--- notes
If one token is clearly the best, nearly nothing else is kept. If many are equally good, all of them are. Top-k always keeps the same number, and fits only one of the two cases. A test can be done with the logits alone: `logits / temperature ≥ max + ln(limit)`.
--- numpy
def min_p(logits, temperature, limit, random):
    z = logits / temperature
    p = np.exp(z - z.max())  # relative to the best one
    p[p < limit] = 0
    p /= p.sum()
    return p, np.argmax(np.cumsum(p) > random)
--- torch
def min_p(logits, temperature, limit, random):
    logs = (logits / temperature).log_softmax(-1)
    p = logs.masked_fill(logs < logs.max() + math.log(limit), -math.inf).softmax(-1)
    return p, (p.cumsum(-1) <= random).sum()
--- tests
[2, 1, -3], 1.0, 0.1, 0.8
[1, 1.1, 0.9, 5], 2.0, 0.2, 0.05
n(12), 0.7, 0.3, 0.5
(3 * np.array(n(40))).round(2).tolist(), 1.5, 0.05, 0.93
n(20), 1.0, 0.9, 0.0
=== Contrastive Decoding | medium | Generative AI, Natural Language Processing | contrastive_token(expert: array, amateur: array, alpha: float) -> tuple(int, array)
A large model still likes dull and repeated words, and a small one even more. So choose what the large one likes much more than the small one does.

`expert` and `amateur` have the logits of both for the next token. Turn them into logarithms of probabilities. Only tokens with at least `alpha` times the expert's largest probability are allowed. The score of an allowed token is the expert's logarithm minus the amateur's.

Return the allowed token with the highest score, and the scores, with 0 for tokens that aren't allowed.
--- paper
[Contrastive Decoding: Open-ended Text Generation as Optimization](https://arxiv.org/abs/2210.15097) (2022)
--- notes
Without the limit, nonsense would win: a token with the probabilities 0.000001 and 0.00000001 has a great score. The same idea works between the late and the early layers of a single model.
--- numpy
def contrastive_token(expert, amateur, alpha):
    logs = lambda z: z - z.max() - np.log(np.exp(z - z.max()).sum())
    good, bad = logs(expert), logs(amateur)
    allowed = good >= good.max() + np.log(alpha)
    scores = np.where(allowed, good - bad, -np.inf)
    return scores.argmax(), np.where(allowed, scores, 0)
--- torch
def contrastive_token(expert, amateur, alpha):
    p = expert.softmax(-1)
    allowed = p >= alpha * p.max()
    scores = expert.log_softmax(-1) - amateur.log_softmax(-1)
    return scores.masked_fill(~allowed, -math.inf).argmax(), scores * allowed
--- tests
[2, 1.5, -5], [3, 0, -9], 0.1
[1, 2, 3], [3, 2, 1], 0.5
n(15), n(15), 0.2
(2 * np.array(n(50))).round(2).tolist(), n(50), 0.1
=== Find a Watermark | medium | Generative AI, Statistics | watermark(tokens: ints, green: list, share: float) -> tuple(float, float)
Did a machine write this text? A language model can leave a secret mark: before each token, the one before it decides which part of the vocabulary is "green", and the model slightly prefers green tokens.

`green[t]` has the green tokens after token `t`, which are the share `share` of the vocabulary. Count for all tokens but the first whether they were green, `T` tokens in total and `G` green ones. Return

```math
z = \frac{G - share \cdot T}{\sqrt{T \cdot share \cdot (1 - share)}}
```

and the probability that a standard normal number is at least `z`.
--- paper
[A Watermark for Large Language Models](https://arxiv.org/abs/2301.10226) (2023)
--- notes
A human doesn't know the lists, so about `share · T` of their tokens are green. In 200 tokens, a preference that no reader notices is enough for a `z` of 6 or more. Rewriting the text removes the mark bit by bit.
--- numpy
def watermark(tokens, green, share):
    pairs = list(zip(tokens[:-1], tokens[1:]))
    count = sum(int(after) in green[before] for before, after in pairs)
    z = (count - share * len(pairs)) / math.sqrt(len(pairs) * share * (1 - share))
    return z, math.erfc(z / math.sqrt(2)) / 2
--- torch
def watermark(tokens, green, share):
    table = torch.zeros(len(green), len(green))
    for token, items in enumerate(green):
        table[token, items] = 1.0
    hits = table[tokens[:-1], tokens[1:]]
    z = (hits.mean() - share) / math.sqrt(share * (1 - share) / len(hits))
    return z, torch.special.ndtr(-z)
--- tests
[0, 1, 2, 0], [[1], [2], [1]], 0.3333
[0, 1, 0, 1, 1], [[1], [0]], 0.5
i(0, 10, 60), [sorted(perm(10)[:5]) for _ in range(10)], 0.5
i(0, 20, 200), [sorted(perm(20)[:5]) for _ in range(20)], 0.25
=== Preferences Without Pairs: KTO | medium | Generative AI, Reinforcement Learning | kto_loss(policy: array, reference: array, liked: bools, kl: float, beta: float, weight: float) -> float
People give a thumbs up or down for a single answer much more often than they compare two. This loss trains with that.

`policy` and `reference` have the logarithm of the probability of each answer, under the trained model and under the one from before. With `r = policy − reference`, the loss of an answer is

```math
1 - \sigma(\beta (r - kl)) \quad \text{if liked,}
\qquad
weight \cdot \left( 1 - \sigma(\beta (kl - r)) \right) \quad \text{if not}
```

Return the mean over all answers. `kl` tells how far the model has moved on average.
--- paper
[KTO: Model Alignment as Prospect Theoretic Optimization](https://arxiv.org/abs/2402.01306) (2024)
--- notes
It is built on how people judge gains and losses: compared with a reference point, and with less and less effect the farther something is from it. So an answer that is already clearly better isn't pushed any further. The weight balances rare thumbs down.
--- numpy
def kto_loss(policy, reference, liked, kl, beta, weight):
    side = np.where(liked, 1, -1)
    value = 1 / (1 + np.exp(-beta * side * (policy - reference - kl)))
    return (np.where(liked, 1, weight) * (1 - value)).mean()
--- torch
def kto_loss(policy, reference, liked, kl, beta, weight):
    r = beta * (policy - reference - kl)
    return (torch.sigmoid(-r[liked]).sum() + weight * torch.sigmoid(r[~liked]).sum()) / len(r)
--- tests
[-1, -2], [-1.5, -1], [True, False], 0.0, 1.0, 1.0
[-3, -1, -2], [-3, -1, -2], [True, True, False], 0.5, 0.1, 2.0
u(-20, -1, 16), u(-20, -1, 16), b(16), 0.2, 0.1, 1.5
u(-5, -1, 40), u(-5, -1, 40), b(40), -0.1, 1.0, 0.7
=== Simple Preference Losses | medium | Generative AI, Reinforcement Learning | preference_losses(chosen: array, rejected: array, chosen_size: ints, rejected_size: ints, beta: float, margin: float) -> tuple(float, float)
DPO needs a second copy of the model as a reference. These two losses do without it.

`chosen` and `rejected` have the sum of the logarithms of all token probabilities for the better and the worse answer of each pair, and the sizes have their numbers of tokens. With the means per token, `c` and `d`:

- **SimPO:** the mean over all pairs of `−ln σ(beta · (c − d) − margin)`.
- **ORPO:** the mean over all pairs of `−c − beta · ln σ(odds(c) − odds(d))`, where `odds(v) = v − ln(1 − e^v)`.

Return both. All sums are negative.
--- paper
[SimPO: Simple Preference Optimization with a Reference-Free Reward](https://arxiv.org/abs/2405.14734) (2024) and [ORPO: Monolithic Preference Optimization without Reference Model](https://arxiv.org/abs/2403.07691) (2024)
--- notes
Dividing by the number of tokens keeps the model from liking long answers just because they are long. ORPO's first part is the ordinary training on the better answer, so both steps happen at once. For `ln(1 − e^v)` with `v` near 0, use `log(-expm1(v))`, which stays precise.
--- numpy
def preference_losses(chosen, rejected, chosen_size, rejected_size, beta, margin):
    c, d = chosen / chosen_size, rejected / rejected_size
    minus_log_sigmoid = lambda v: np.logaddexp(0, -v)
    odds = lambda v: v - np.log(-np.expm1(v))
    simpo = minus_log_sigmoid(beta * (c - d) - margin).mean()
    return simpo, (-c + beta * minus_log_sigmoid(odds(c) - odds(d))).mean()
--- torch
def preference_losses(chosen, rejected, chosen_size, rejected_size, beta, margin):
    c, d = chosen / chosen_size, rejected / rejected_size
    odds = torch.logit(c.exp()) - torch.logit(d.exp())
    return F.softplus(margin - beta * (c - d)).mean(), (beta * F.softplus(-odds) - c).mean()
--- tests
[-2], [-6], [2], [3], 1.0, 0.0
[-3, -10], [-8, -4], [3, 5], [4, 4], 2.0, 0.5
u(-50, -5, 12), u(-50, -5, 12), i(5, 40, 12), i(5, 40, 12), 0.1, 0.0
u(-20, -1, 30), u(-20, -1, 30), i(2, 20, 30), i(2, 20, 30), 10.0, 1.0
=== RWKV Time Mixing | hard | Generative AI, Deep Learning | rwkv(r: array, k: array, v: array, decay: array, bonus: array) -> array
A language model without attention: as easy to train as a transformer, and as cheap to run as an RNN.

`r`, `k` and `v` have a row for each token and a column for each channel. For token `t`, in each channel on its own:

```math
wkv_t = \frac{\sum_{i=1}^{t-1} e^{-(t - 1 - i) \cdot decay + k_i} \, v_i + e^{bonus + k_t} \, v_t}{\sum_{i=1}^{t-1} e^{-(t - 1 - i) \cdot decay + k_i} + e^{bonus + k_t}}
```

Return `σ(r_t) · wkv_t` for all tokens. The numbers in `k` can be as large as 1000, so be careful with powers of `e`, and use a time that grows with the number of tokens, not its square.
--- paper
[RWKV: Reinventing RNNs for the Transformer Era](https://arxiv.org/abs/2305.13048) (2023)
--- notes
Both sums follow from those of the token before: multiply by `e^(−decay)` and add one term. To avoid overflow, store the sums divided by `e^p`, where `p` is the largest exponent so far, and adjust `p` in each step.
--- numpy
def rwkv(r, k, v, decay, bonus):
    result = np.empty_like(v)
    p, top, bottom = np.full(v.shape[1], -np.inf), 0.0, 0.0  # the sums are top · e^p and bottom · e^p
    def add(p, top, bottom, exponent, value):
        most = np.maximum(p, exponent)
        old, new = np.exp(p - most), np.exp(exponent - most)
        return most, old * top + new * value, old * bottom + new
    for t in range(len(v)):
        _, a, b = add(p, top, bottom, bonus + k[t], v[t])
        result[t] = a / b / (1 + np.exp(-r[t]))
        p, top, bottom = add(p - decay, top, bottom, k[t], v[t])
    return result
--- torch
def rwkv(r, k, v, decay, bonus):
    # All at once, as an attention whose weights don't depend on a query
    t = torch.arange(len(v))
    distance = (t[:, None] - 1 - t)[:, :, None]
    logits = torch.where(distance >= 0, k - distance * decay, -math.inf)
    logits = torch.where(distance == -1, k + bonus, logits)
    return r.sigmoid() * (logits.softmax(1) * v).sum(1)
--- tests
[[0], [0]], [[0], [0]], [[1], [3]], [0.5], [0]
[[1, 0], [0, 2], [1, 1]], [[1, 0], [0, 1], [2, 0]], [[1, 2], [3, 4], [5, 6]], [0.1, 1], [0, 0.5]
n(20, 4), n(20, 4), n(20, 4), u(0, 1, 4), n(4)
n(30, 6), u(-800, 1000, 30, 6), n(30, 6), u(0, 3, 6), n(6)
=== Retention Instead of Attention | hard | Generative AI, Deep Learning | retention_step(q: array, k: array, v: array, gamma: float, chunk: int) -> array
A retentive network can be computed in three ways that give the same result. For all tokens at once:

```math
output = (Q K^T \odot D) \, V
\qquad
D_{nm} = \gamma^{n - m} \text{ if } n \ge m, \text{ or else } 0
```

`q`, `k` and `v` have a row for each token. For long texts, cut them into pieces of `chunk` tokens (the last one can be shorter), and carry a matrix `R` from each piece to the next one, which starts with zeros. For a piece of `c` tokens, with the row number `n` in the piece from 0:

```math
output_n = \left( (Q K^T \odot D) V \right)_n + \gamma^{n + 1} \, Q_n R
\qquad
R' = K^T (V \odot \gamma^{c - m - 1}) + \gamma^c R
```

where row `m` of `V` is multiplied by `γ^(c − m − 1)`. Return the output for all tokens.
--- paper
[Retentive Network: A Successor to Transformer for Large Language Models](https://arxiv.org/abs/2307.08621) (2023)
--- notes
As there is no softmax, `Q (Kᵀ V)` can be computed in the other order, and the past fits into one small matrix. With `chunk = 1`, this is an RNN that writes token by token, and with a single piece, it trains like a transformer. You can check your code by comparing different sizes.
--- numpy
def retention_step(q, k, v, gamma, chunk):
    outputs, r = [], np.zeros((k.shape[1], v.shape[1]))
    for start in range(0, len(q), chunk):
        a, b, c = q[start:start + chunk], k[start:start + chunk], v[start:start + chunk]
        n = np.arange(len(a))
        d = np.tril(gamma ** np.maximum(n[:, None] - n, 0).astype(float))
        outputs.append((a @ b.T * d) @ c + gamma ** (n[:, None] + 1.0) * (a @ r))
        r = b.T @ (c * gamma ** (len(a) - n[:, None] - 1.0)) + gamma ** len(a) * r
    return np.concatenate(outputs)
--- torch
def retention_step(q, k, v, gamma, chunk):
    # Token by token: the size of the pieces doesn't change the result
    state, outputs = torch.zeros(k.shape[1], v.shape[1]), []
    for a, b, c in zip(q, k, v):
        state = gamma * state + torch.outer(b, c)
        outputs.append(a @ state)
    return torch.stack(outputs)
--- tests
[[1], [1], [1]], [[1], [2], [1]], [[1], [1], [3]], 0.5, 2
[[1, 0], [0, 1]], [[1, 1], [2, 0]], [[1, 0], [0, 1]], 0.9, 1
n(10, 4), n(10, 4), n(10, 3), 0.8, 4
n(23, 6), n(23, 6), n(23, 6), 0.97, 5
=== Compute-Optimal Training | medium | Generative AI, Math | chinchilla(compute: float, ratio: float, a: float, alpha: float, b: float, beta: float, floor: float) -> tuple(float, float, float, float)
You can pay for `compute` operations. Should the model be larger, or read more text? A model with `N` weights that reads `D` tokens needs `C = 6 N D` operations.

- **Rule of thumb:** read `ratio` tokens for each weight. Return the `N` and `D` that use up all of `C`.
- **Best by the fitted law:** the loss is about

```math
L(N, D) = floor + \frac{a}{N^{\alpha}} + \frac{b}{D^{\beta}}
```

Return the `N` for which it is smallest when all of `C` is used, and this smallest loss.

Return `(N, D, best N, smallest loss)`.
--- paper
[Training Compute-Optimal Large Language Models](https://arxiv.org/abs/2203.15556) (2022)
--- notes
Put `D = C / (6N)` into the law and set the derivative to 0: `N^(α+β) = (α a) / (β b) · (C / 6)^β`. This result changed the field: models from before were far too large for the text they had read.
--- numpy
def chinchilla(compute, ratio, a, alpha, b, beta, floor):
    n = np.sqrt(compute / (6 * ratio))
    best = (alpha * a / (beta * b) * (compute / 6) ** beta) ** (1 / (alpha + beta))
    return n, ratio * n, best, floor + a / best ** alpha + b / (compute / (6 * best)) ** beta
--- torch
def chinchilla(compute, ratio, a, alpha, b, beta, floor):
    # Search for the best logarithm of N, where the slope of the loss is 0
    low, high = torch.tensor(0.0), torch.tensor(math.log(compute))
    loss = lambda s: a * torch.exp(-alpha * s) + b * torch.exp(-beta * (math.log(compute / 6) - s))
    for _ in range(200):
        middle = (low + high) / 2
        falling = torch.func.grad(loss)(middle) < 0
        low, high = torch.where(falling, middle, low), torch.where(falling, high, middle)
    n = math.exp((math.log(compute) - math.log(6 * ratio)) / 2)
    return n, compute / 6 / n, low.exp(), floor + loss(low)
--- tests
6000.0, 10.0, 1.0, 0.5, 1.0, 0.5, 0.0
600000.0, 20.0, 2.0, 0.5, 3.0, 0.25, 1.0
1000000000.0, 20.0, 406.4, 0.34, 410.7, 0.28, 1.69
1000000.0, 5.0, 10.0, 0.4, 20.0, 0.6, 0.5
=== Predict Several Tokens at Once With Medusa | medium | Generative AI | medusa_accept(candidates: list, model: list) -> tuple(int, list)
Extra heads of a language model guess the next few tokens, and give several options for each place. The model then checks all of them in a single run.

`candidates` is a tree of guesses: entry `i` is `[parent, token]`, where `parent` is the position of the entry before it in the text, or −1 if it comes right after the known text. Parents come before their children. The model has read the known text and every entry (together with those before it), and `model[0]` is what it would write after the known text, and `model[i + 1]` what it would write after entry `i`.

An entry is accepted if its parent is accepted (or −1), and its token is what the model would write there. Return the number of accepted tokens on the longest accepted path, and the new text: this path, and then what the model would write after it.

Entries with the same parent have different tokens.
--- paper
[Medusa: Simple LLM Inference Acceleration Framework with Multiple Decoding Heads](https://arxiv.org/abs/2401.10774) (2024)
--- notes
At most one child of each entry can be right, so there is only one path: begin at −1 and follow the model's tokens as long as they are in the tree. Even if nothing is accepted, one new token is certain. In the run of the model, an entry may only see its own ancestors.
--- numpy
def medusa_accept(candidates, model):
    children = {(parent, token): i for i, (parent, token) in enumerate(candidates)}
    at, text = -1, []
    while (at, model[at + 1]) in children:
        text.append(model[at + 1])
        at = children[at, model[at + 1]]
    return len(text), text + [model[at + 1]]
--- check
def medusa_accept(candidates, model):
    texts = {-1: []}
    for i, (parent, token) in enumerate(candidates):
        if parent in texts and model[parent + 1] == token:
            texts[i] = texts[parent] + [token]
    last = max(texts, key=lambda i: len(texts[i]))
    return len(texts[last]), [*texts[last], model[last + 1]]
--- tests
[[-1, 5], [-1, 7], [1, 2]], [7, 1, 2, 9]
[[-1, 1], [0, 2]], [3, 2, 4]
[[-1, 4], [-1, 5], [0, 1], [0, 2], [1, 1], [1, 3], [5, 8], [6, 9]], [5, 1, 3, 7, 7, 7, 8, 9, 6]
[[a - 1, a % 5] for a in range(12)] + [[-1, 9]], [a % 5 for a in range(9)] + [7, 7, 7, 7, 7]
=== Reuse the Memory of Earlier Prompts | medium | Generative AI, Trie, Design | prefix_cache(prompts: list, block: int, capacity: int) -> list
Many requests to a language model begin with the same long instructions. Their keys and values don't have to be computed again.

Memory is stored in blocks of `block` tokens. A block belongs to all tokens from the beginning of the prompt to its end, so it can only be used if everything before it is the same, too. Handle the prompts one after the other:

1. Find the longest beginning of the prompt that consists of stored blocks, and note its number of tokens as the result.
2. All full blocks of the prompt are now used: store the missing ones, and mark them all as just used, from the last block to the first, so that the first one counts as the most recent.
3. While more than `capacity` blocks are stored, remove the one that wasn't used for the longest time.

Return the number of reused tokens for each prompt.
--- paper
[Efficient Memory Management for Large Language Model Serving with PagedAttention](https://arxiv.org/abs/2309.06180) (2023)
--- notes
The key of a block is the tuple of all tokens up to its end, or a hash that includes the one of the block before. Marking from last to first makes sure that the end of a text goes before its beginning: a block without the ones before it is useless.
--- numpy
def prefix_cache(prompts, block, capacity):
    stored, result = collections.OrderedDict(), []
    for prompt in prompts:
        keys = [tuple(prompt[:end]) for end in range(block, len(prompt) + 1, block)]
        hits = 0
        while hits < len(keys) and keys[hits] in stored: hits += 1
        result.append(hits * block)
        for key in reversed(keys):
            stored[key] = True
            stored.move_to_end(key)
        while len(stored) > capacity: stored.popitem(last=False)
    return result
--- check
def prefix_cache(prompts, block, capacity):
    last, clock, result = {}, 0, []
    for prompt in prompts:
        texts = [json.dumps(prompt[:(i + 1) * block]) for i in range(len(prompt) // block)]
        known = [text in last for text in texts] + [False]
        result.append(known.index(False) * block)
        for text in texts[::-1]:
            clock += 1
            last[text] = clock
        last = dict(sorted(last.items(), key=lambda item: -item[1])[:capacity])
    return result
--- tests
[[1, 2, 3, 4, 5], [1, 2, 3, 9], [1, 2]], 2, 10
[[1, 1], [2, 2], [1, 1], [2, 2]], 1, 2
[[a % 3] * (3 + a % 7) + [a % 2] * 4 for a in range(40)], 2, 9
[pick([0, 1], 9) for _ in range(80)], 2, 12
=== Continuous Batching | medium | Generative AI, Simulation, Queue | serve(arrivals: ints, lengths: ints, slots: int) -> tuple(ints, ints)
A server runs a language model for many people. In each step, every running request gets one more token, and at most `slots` can run at once.

Request `i` arrives before step `arrivals[i]` and needs `lengths[i]` tokens. The arrivals are in ascending order, and waiting requests are served in the order of their numbers.

- **Continuous:** before each step, waiting requests that have arrived take all free slots. A slot is free as soon as its request has all of its tokens.
- **Static:** requests are only taken if no request is running. Then up to `slots` waiting ones start together.

Return for both ways the step after which each request is complete: a request that starts with step `s` and needs `n` tokens is complete at `s + n`.
--- paper
[Orca: A Distributed Serving System for Transformer-Based Generative Models](https://www.usenix.org/conference/osdi22/presentation/yu) (2022)
--- notes
For the continuous way, a heap with the time at which each slot gets free is enough: a request starts at its arrival, or when the first slot is free, whichever is later. In a static batch, short answers wait for the longest one while their slots do nothing.
--- numpy
def serve(arrivals, lengths, slots):
    free, continuous = [0] * slots, []
    for arrival, length in zip(arrivals.tolist(), lengths.tolist()):
        end = max(arrival, heapq.heappop(free)) + length
        heapq.heappush(free, end)
        continuous.append(end)
    static, now, i = [], 0, 0
    while i < len(arrivals):
        now = max(now, arrivals[i])
        batch = i + np.arange(slots)
        batch = batch[batch < len(arrivals)]
        batch = batch[arrivals[batch] <= now]
        static += (now + lengths[batch]).tolist()
        now, i = now + lengths[batch].max(), i + len(batch)
    return continuous, static
--- check
def serve(arrivals, lengths, slots):
    # Step by step
    def simulate(continuous):
        left, done, running, waiting, step = lengths.tolist(), [0] * len(lengths), [], list(range(len(lengths))), 0
        while waiting or running:
            if continuous or not running:
                while waiting and len(running) < slots and arrivals[waiting[0]] <= step: running.append(waiting.pop(0))
            step += 1
            for request in list(running):
                left[request] -= 1
                if left[request] == 0:
                    done[request] = step
                    running.remove(request)
        return done
    return simulate(True), simulate(False)
--- tests
[0, 0, 0], [1, 4, 2], 2
[0, 1, 9], [3, 1, 1], 2
sorted(i(0, 30, 25)), i(1, 12, 25), 4
sorted(i(0, 100, 60)), i(1, 40, 60), 8
=== Attention in a Ring | hard | Generative AI, Deep Learning | ring_attention(q: arrays, k: arrays, v: arrays) -> arrays
A text is too long for the memory of one graphics card. So each of `n` devices has only its own part of the queries, keys and values: `q[d]`, `k[d]` and `v[d]` for device `d`. In each of `n` rounds, a device uses the keys and values that it holds now, and passes them on to the next device in the ring.

Compute the attention of the whole text, without a mask: the softmax over all keys of `q · k / √size`, times the values. But no device may ever hold the keys of another part together with its own, so a softmax over everything is impossible. Return the results for each device.
--- paper
[Ring Attention with Blockwise Transformers for Near-Infinite Context](https://arxiv.org/abs/2310.01889) (2023)
--- notes
Keep three things for each query: the largest score so far, the sum of `e^(score − largest)`, and the same sum with the values. When a larger score arrives, scale both sums down. At the end, divide one by the other. While a device computes, the next part is already on its way, so nobody waits.
--- numpy
def ring_attention(q, k, v):
    n, scale = len(q), np.sqrt(q[0].shape[1])
    most = [np.full((len(part), 1), -np.inf) for part in q]
    bottom, top = [0.0] * n, [0.0] * n
    held = list(range(n))  # whose keys and values each device has
    for _ in range(n):
        for d in range(n):
            scores = q[d] @ k[held[d]].T / scale
            new = np.maximum(most[d], scores.max(axis=1, keepdims=True))
            shrink, weights = np.exp(most[d] - new), np.exp(scores - new)
            bottom[d] = bottom[d] * shrink + weights.sum(axis=1, keepdims=True)
            top[d] = top[d] * shrink + weights @ v[held[d]]
            most[d] = new
        held = [held[d - 1] for d in range(n)]
    return [a / b for a, b in zip(top, bottom)]
--- torch
def ring_attention(q, k, v):
    # The result has to be that of the whole text
    y = F.scaled_dot_product_attention(torch.cat(q), torch.cat(k), torch.cat(v))
    return list(y.split([len(part) for part in q]))
--- tests
[[[1]], [[2]]], [[[1]], [[0]]], [[[1]], [[3]]]
[[[1, 0], [0, 1]], [[1, 1]]], [[[1, 2]], [[0, 1], [3, 0]]], [[[1]], [[2], [3]]]
[n(3, 4) for _ in range(4)], [n(5, 4) for _ in range(4)], [n(5, 2) for _ in range(4)]
[(40 * np.array(n(2, 6))).round(1).tolist() for _ in range(3)], [(20 * np.array(n(4, 6))).round(1).tolist() for _ in range(3)], [n(4, 6) for _ in range(3)]
=== Learn Multiple Tokens Ahead | medium | Generative AI, Natural Language Processing | multi_token_loss(logits: array, tokens: ints, weight: float) -> float
Let a model also predict the token after the next one, and the one after that. It learns to plan ahead, and the extra guesses speed up writing.

`logits` has the shape `(heads, length, vocabulary)`. Head `h` (counted from 0) predicts at position `t` the token at position `t + 1 + h`. The loss of a head is the mean cross-entropy over all positions for which this token exists. Return the loss of head 0, plus `weight` times the mean of the losses of all other heads. There are at least two heads.
--- paper
[Better & Faster Large Language Models via Multi-token Prediction](https://arxiv.org/abs/2404.19737) (2024)
--- notes
Head `h` has `length − 1 − h` positions with an answer. Losses of a farther future are higher, so they should not drown out the first one. When writing, the extra heads can be thrown away, or used as the draft for speculative decoding.
--- numpy
def multi_token_loss(logits, tokens, weight):
    logs = logits - logits.max(axis=2, keepdims=True)
    logs -= np.log(np.exp(logs).sum(axis=2, keepdims=True))
    losses = []
    for h, table in enumerate(logs):
        target = tokens[1 + h:]
        losses.append(-table[np.arange(len(target)), target].mean())
    return losses[0] + weight * np.mean(losses[1:])
--- torch
def multi_token_loss(logits, tokens, weight):
    heads, length, _ = logits.shape
    targets = torch.full((heads, length), -100)
    for h in range(heads):
        targets[h, :length - 1 - h] = tokens[1 + h:]
    losses = F.cross_entropy(logits.permute(0, 2, 1), targets, reduction="none", ignore_index=-100)
    losses = losses.sum(1) / (targets != -100).sum(1)
    return losses[0] + weight * losses[1:].mean()
--- tests
[[[1, 0], [0, 1], [0, 0]], [[0, 0], [1, 1], [2, 0]]], [0, 1, 1], 0.5
[[[2, 0, 1], [0, 1, 0], [1, 1, 1]], [[0, 3, 0], [1, 0, 0], [0, 0, 1]]], [2, 0, 1], 1.0
n(4, 12, 10), i(0, 10, 12), 0.3
n(3, 30, 50), i(0, 50, 30), 0.1
=== Merge Models | medium | Generative AI, Deep Learning | merge_models(base: array, tuned: arrays, scale: float, method: str) -> array
One model learned math, another one learned to code, and both began as the same model. Combine them without any training.

`base` has the weights of the original model as a vector, and `tuned` those of each trained one. The task vector of a model is its weights minus `base`.

- `"average"`: add the mean of all task vectors, times `scale`, to `base`.
- `"ties"`: keep in each task vector only the half of the numbers (`⌊size / 2⌋`) with the largest absolute values, and set the others to 0. Then take for each weight the sign of the sum of all vectors, and the mean of only those numbers that aren't 0 and have this sign (or 0 if there are none). Add `scale` times the result to `base`.

No two absolute values in a task vector are equal, and no sum is 0 unless all of its numbers are.
--- paper
[Editing Models with Task Arithmetic](https://arxiv.org/abs/2212.04089) (2022) and [TIES-Merging: Resolving Interference When Merging Models](https://arxiv.org/abs/2306.01708) (2023)
--- notes
Models that began at the same point stay in the same valley, so points between them are good, too. The second method removes small random changes, and stops models from cancelling each other out. Subtracting a task vector even makes a model forget something.
--- numpy
def merge_models(base, tuned, scale, method):
    tasks = np.array(tuned) - base
    if method == "average":
        return base + scale * tasks.mean(axis=0)
    small = np.argsort(np.abs(tasks), axis=1)[:, :len(base) - len(base) // 2]
    np.put_along_axis(tasks, small, 0, axis=1)
    agree = tasks * np.sign(tasks.sum(axis=0)) > 0
    return base + scale * (tasks * agree).sum(axis=0) / np.maximum(agree.sum(axis=0), 1)
--- torch
def merge_models(base, tuned, scale, method):
    tasks = torch.stack(tuned) - base
    if method == "average":
        return torch.lerp(base, torch.stack(tuned).mean(0), scale)
    top = tasks.abs().topk(len(base) // 2, dim=1).indices
    tasks = torch.zeros_like(tasks).scatter(1, top, tasks.gather(1, top))
    up, down = tasks.clamp(min=0), tasks.clamp(max=0)
    side = torch.where(tasks.sum(0) > 0, up, down)
    return base + scale * side.sum(0) / (side != 0).sum(0).clamp(min=1)
--- tests
[1, 1], [[2, 1], [1, 4]], 1.0, "average"
[0, 0, 0, 0], [[3, 1, 0.5, -2], [2, -1, 0.1, 4]], 1.0, "ties"
n(20), [n(20), n(20), n(20)], 0.7, "ties"
n(15), [n(15), n(15)], 0.4, "average"
u(-1, 1, 31), [u(-1, 1, 31) for _ in range(5)], 1.5, "ties"
