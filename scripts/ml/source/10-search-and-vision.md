=== Find Similar Sets With MinHash | medium | Information Retrieval, Hash Table | minhash(sets: list, a: ints, b: ints, prime: int) -> tuple(ints, array)
Which of a million web pages are nearly copies? Comparing all their words is too slow, so shrink each page to a few numbers.

Each set has whole numbers, one for each word. Hash function `h` turns a word `w` into `(a[h] · w + b[h]) mod prime`. The signature of a set has the smallest result of each hash function over all its words.

Return the signatures as a matrix with a row for each set, and a matrix with the share of equal numbers in the signatures of each pair of sets.
--- notes
The chance that two sets have the same smallest hash is exactly their Jaccard similarity: the size of what they share, divided by the size of both together. So the share of equal numbers estimates it, and a few hundred numbers are enough for pages of any length.
--- numpy
def minhash(sets, a, b, prime):
    signatures = np.array([((np.outer(words, a) + b) % prime).min(axis=0) for words in sets])
    return signatures, (signatures[:, None] == signatures).mean(axis=2)
--- torch
def minhash(sets, a, b, prime):
    owner = torch.tensor([i for i, words in enumerate(sets) for _ in words])
    words = torch.tensor([word for part in sets for word in part])
    hashes = (words[:, None] * a + b) % prime
    start = torch.full((len(sets), len(a)), prime)
    signatures = start.scatter_reduce(0, owner[:, None].expand_as(hashes), hashes, "amin")
    return signatures, 1 - torch.cdist(signatures.double(), signatures.double(), p=0) / len(a)
--- tests
[[1, 2, 3], [2, 3, 4]], [1, 3], [0, 1], 7
[[5], [5, 6], [7]], [2, 5, 1], [1, 1, 0], 11
[i(0, 100, 20) for _ in range(6)], i(1, 997, 50), i(0, 997, 50), 997
[list(range(s, s + 30)) for s in (0, 5, 10, 28)], i(1, 10007, 200), i(0, 10007, 200), 10007
=== Locality-Sensitive Hashing | medium | Information Retrieval, Hash Table | hash_search(x: array, planes: array, query: array) -> tuple(int, int)
Search among vectors without comparing with all of them: put vectors that point in a similar direction into the same bucket.

`planes` has several tables, each with a few vectors: its shape is `(tables, bits, size)`. In each table, a vector gets one bit for each of its planes: whether their inner product is at least 0. Vectors with the same bits share a bucket.

Compare the query only with the rows of `x` that share its bucket in at least one table. Return the position of the row among them with the largest cosine similarity to the query, and how many rows were compared. If there are none, return −1 and 0.
--- notes
A random plane separates two vectors with a chance that is their angle divided by 180°. More bits make buckets smaller and purer, and more tables give a neighbor more chances to be found. The answer is only probably right, which is the price for the speed.
--- numpy
def hash_search(x, planes, query):
    bits = np.einsum("tbd,nd->tnb", planes, x) >= 0
    wanted = planes @ query >= 0
    found = np.flatnonzero((bits == wanted[:, None]).all(axis=2).any(axis=0))
    if len(found) == 0: return -1, 0
    scores = x[found] @ query / np.linalg.norm(x[found], axis=1)
    return found[scores.argmax()], len(found)
--- torch
def hash_search(x, planes, query):
    powers = 2 ** torch.arange(planes.shape[1])
    keys = lambda v: ((v @ planes.mT >= 0) * powers).sum(-1)  # a number for each bucket
    found = (keys(x) == keys(query[None])).any(0)
    if not found.any(): return -1, 0
    return F.cosine_similarity(x, query[None]).masked_fill(~found, -math.inf).argmax(), found.sum()
--- tests
[[1, 0], [0, 1], [-1, -0.5]], [[[1, -1]]], [2, 1]
[[1, 2], [3, 1]], [[[1, 0], [0, 1]]], [-1, -1]
n(60, 6), n(4, 5, 6), n(6)
n(200, 10), n(6, 8, 10), n(10)
n(50, 4), n(1, 3, 4), n(4)
=== Product Quantization | hard | Information Retrieval, Quantization | pq_search(x: array, codebooks: array, query: array, k: int) -> tuple(ints, ints)
Billions of vectors don't fit into memory. Cut each one into parts, and only store the number of the most similar example for each part.

`codebooks` has the shape `(parts, examples, width)`, and each row of `x` has `parts · width` numbers. The code of a row is the position of the nearest example (by squared Euclidean distance) for each of its parts.

The query isn't compressed. Its distance to a row is estimated by the sum of the squared distances of each part of the query to the example of that part. Return the codes of all rows, and the positions of the `k` rows with the smallest estimated distances, nearest first. If two are equal, the earlier row comes first.
--- paper
[Product Quantization for Nearest Neighbor Search](https://doi.org/10.1109/TPAMI.2010.57) (2011)
--- notes
With 8 parts of 256 examples each, a vector takes 8 bytes and still has 256⁸ possible values. For a query, compute the distances to all examples once. After that, each row only costs a few lookups and additions.
--- numpy
def pq_search(x, codebooks, query, k):
    parts, _, width = codebooks.shape
    split = lambda v: v.reshape(len(v), parts, 1, width)
    codes = ((split(x) - codebooks) ** 2).sum(axis=3).argmin(axis=2)
    table = ((split(query[None])[0] - codebooks) ** 2).sum(axis=2)
    distance = table[np.arange(parts), codes].sum(axis=1)
    return codes, np.argsort(distance.round(9), kind="stable")[:k]
--- torch
def pq_search(x, codebooks, query, k):
    parts, _, width = codebooks.shape
    codes = torch.stack([torch.cdist(x[:, p * width:(p + 1) * width], codebooks[p]).argmin(1) for p in range(parts)], 1)
    table = (query.view(parts, 1, width) - codebooks).square().sum(2)
    distance = table.gather(1, codes.T).sum(0)
    return codes, (distance * 1e9).round().sort(stable=True).indices[:k]
--- tests
[[0, 0, 1, 1], [5, 5, 0, 0]], [[[0, 0], [4, 4]], [[0, 0], [1, 1]]], [4, 5, 0, 1], 1
[[1, 2], [3, 4], [1.2, 4.1]], [[[1], [3]], [[2], [4]]], [1, 3.9], 2
n(40, 8), n(4, 6, 2), n(8), 5
n(100, 12), n(3, 16, 4), n(12), 10
=== Search a Small-World Graph | hard | Information Retrieval, Graph, Heap (Priority Queue) | graph_search(x: array, links: list, query: array, start: int, width: int, k: int) -> tuple(ints, int)
Most vector databases find neighbors by walking through a network ("HNSW"). This is the search in one of its layers.

`links[i]` has the neighbors of row `i` of `x`. All distances are Euclidean distances to the query. Keep a list of candidates and a list of results, both with only `start` at first, and mark `start` as seen. Repeat:

1. Take the nearest candidate out of its list. If there are already `width` results, and it is farther away than the farthest one, stop. Also stop if there are no candidates.
2. Go through its neighbors that weren't seen, and mark them as seen. If there are fewer than `width` results, or the neighbor is nearer than the farthest result, add it to both lists, and then drop the farthest result if there are more than `width`.

Return the positions of the `k` nearest results, nearest first, and how many rows were marked as seen. No two distances are equal.
--- paper
[Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs](https://arxiv.org/abs/1603.09320) (2016)
--- notes
Two heaps do the work: the nearest candidate and the farthest result are always on top. A larger `width` leaves wrong tracks more often and finds better results, but takes longer. In HNSW, layers with fewer points and longer links come first, to get near the query in a few steps.
--- numpy
def graph_search(x, links, query, start, width, k):
    distance = lambda i: float(np.linalg.norm(x[i] - query))
    seen, candidates, results = {start}, [(distance(start), start)], [(-distance(start), start)]
    while candidates:
        near, node = heapq.heappop(candidates)
        if len(results) == width and near > -results[0][0]:
            break
        for other in links[node]:
            if other in seen: continue
            seen.add(other)
            far = distance(other)
            if len(results) < width or far < -results[0][0]:
                heapq.heappush(candidates, (far, other))
                heapq.heappush(results, (-far, other))
                if len(results) > width: heapq.heappop(results)
    return [node for _, node in sorted(results, reverse=True)[:k]], len(seen)
--- torch
def graph_search(x, links, query, start, width, k):
    # With masks over all rows instead of heaps
    d = (x - query).norm(dim=1)
    seen, waiting, kept = (torch.arange(len(x)) == start for _ in range(3))
    while waiting.any():
        node = d.masked_fill(~waiting, math.inf).argmin()
        farthest = d[kept].max()
        if kept.sum() == width and d[node] > farthest:
            break
        waiting[node] = False
        for other in links[node]:
            if seen[other]: continue
            seen[other] = True
            if kept.sum() < width or d[other] < d[kept].max():
                waiting[other] = kept[other] = True
                if kept.sum() > width: kept[d.masked_fill(~kept, -math.inf).argmax()] = False
    return d.masked_fill(~kept, math.inf).argsort()[:min(k, int(kept.sum()))], seen.sum()
--- tests
[[0], [1], [2], [3]], [[1], [0, 2], [1, 3], [2]], [2.9], 0, 1, 1
[[0, 0], [5, 0], [0, 3], [5, 4]], [[1, 2], [0, 3], [0, 3], [1, 2]], [4, 4.5], 0, 2, 2
n(60, 2), [[(a + s) % 60 for s in (1, 7, 23, 59)] for a in range(60)], n(2), 0, 5, 3
n(150, 3), [[(a * s + 1) % 150 for s in (1, 7, 11)] + [(a + 149) % 150] for a in range(150)], n(3), 4, 12, 10
=== Late Interaction of ColBERT | medium | Information Retrieval, Natural Language Processing | late_interaction(query: array, texts: arrays) -> tuple(array, int)
Pressing a whole text into one vector loses details. ColBERT keeps one for each token.

`query` has a row for each of its tokens, and each entry of `texts` a row for each token of a text. The score of a text: for every token of the query, take its largest cosine similarity with any token of the text, and add these up.

Return the scores, and the position of the best text.
--- paper
[ColBERT: Efficient and Effective Passage Search via Contextualized Late Interaction over BERT](https://arxiv.org/abs/2004.12832) (2020)
--- notes
The tokens of query and text only meet at the very end, so the vectors of all texts can be computed in advance. A model that reads both together is more precise, but has to run anew for each text.
--- numpy
def late_interaction(query, texts):
    unit = lambda v: v / np.linalg.norm(v, axis=1, keepdims=True)
    scores = np.array([(unit(query) @ unit(text).T).max(axis=1).sum() for text in texts])
    return scores, scores.argmax()
--- torch
def late_interaction(query, texts):
    # All texts as one tensor, filled up with zeros
    padded = nn.utils.rnn.pad_sequence(texts, batch_first=True)
    real = nn.utils.rnn.pad_sequence([torch.ones(len(text)) for text in texts], batch_first=True).bool()
    similar = F.normalize(query, dim=-1) @ F.normalize(padded, dim=-1).mT
    scores = similar.masked_fill(~real[:, None], -math.inf).amax(2).sum(1)
    return scores, scores.argmax()
--- tests
[[1, 0], [0, 1]], [[[1, 0], [1, 1]], [[0, 2]]]
[[1, 2]], [[[-1, -2]], [[2, 1], [1, 0]], [[2, 4]]]
n(4, 6), [n(5, 6), n(9, 6), n(2, 6)]
n(8, 16), [n(3 + 4 * t, 16) for t in range(6)]
=== Factorization Machine | medium | Recommender Systems, Machine Learning | factorization_machine(x: array, bias: float, w: array, v: array) -> array
Does this person click on this ad at this time of day? Pairs of features matter, but there are too many of them to learn a weight for each. So each feature gets a short vector (a row of `v`), and the weight of a pair is their inner product:

```math
f(x) = w_0 + \sum_i w_i x_i + \sum_{i < j} (v_i \cdot v_j) \, x_i x_j
```

Return `f` for each row of `x`, where `bias` is `w₀`. With `n` features and vectors of length `k`, use time in the order of `n · k` for a row, not `n² · k`.
--- paper
[Factorization Machines](https://doi.org/10.1109/ICDM.2010.127) (2010)
--- notes
The sum over all pairs is half of "everything with everything, minus each with itself": `½ Σ_k ((Σ_i v_ik x_i)² − Σ_i v_ik² x_i²)`. Because of the shared vectors, the machine can rate a pair it has never seen.
--- numpy
def factorization_machine(x, bias, w, v):
    pairs = ((x @ v) ** 2 - x ** 2 @ v ** 2).sum(axis=1) / 2
    return bias + x @ w + pairs
--- torch
def factorization_machine(x, bias, w, v):
    weights = (v @ v.T).triu(1)
    return bias + x @ w + torch.einsum("ni,ij,nj->n", x, weights, x)
--- tests
[[1, 1]], 0.5, [1, 2], [[1, 0], [2, 1]]
[[1, 0, 2], [0, 0, 1]], 0.0, [0.1, 0.2, 0.3], [[1], [2], [3]]
n(8, 10), 0.3, n(10), n(10, 4)
b(20, 30), -1.2, n(30), n(30, 5)
=== Bayesian Personalized Ranking | medium | Recommender Systems, Optimization | bpr_step(users: array, items: array, user: int, liked: int, other: int, rate: float, decay: float) -> tuple(float, array, array, array)
People click, but they never say what they don't like. So only learn an order: what somebody has clicked on should score higher than what they haven't.

The score of an item for a user is the inner product of their rows `u = users[user]`, `p = items[liked]` and `n = items[other]`. The loss is

```math
-\ln \sigma(u \cdot p - u \cdot n) + \frac{decay}{2} \left( |u|^2 + |p|^2 + |n|^2 \right)
```

Return the loss, and the three rows `u`, `p` and `n` after one step of gradient descent with the step size `rate`. All gradients use the old rows.
--- paper
[BPR: Bayesian Personalized Ranking from Implicit Feedback](https://arxiv.org/abs/1205.2618) (2012)
--- notes
With `s = σ(−(u·p − u·n))`, the gradients are `−s (p − n) + decay · u` for `u`, `−s · u + decay · p` for `p`, and `s · u + decay · n` for `n`. If the order is already clear, `s` is near 0 and little happens.
--- numpy
def bpr_step(users, items, user, liked, other, rate, decay):
    u, p, n = users[user], items[liked], items[other]
    margin = u @ (p - n)
    s = 1 / (1 + np.exp(margin))
    loss = np.logaddexp(0, -margin) + decay / 2 * (u @ u + p @ p + n @ n)
    return loss, u - rate * (decay * u - s * (p - n)), p - rate * (decay * p - s * u), n - rate * (decay * n + s * u)
--- torch
def bpr_step(users, items, user, liked, other, rate, decay):
    rows = [row.clone().requires_grad_(True) for row in (users[user], items[liked], items[other])]
    u, p, n = rows
    loss = -F.logsigmoid(u @ p - u @ n) + decay / 2 * sum(row.square().sum() for row in rows)
    loss.backward()
    return loss.detach(), *[row.detach() - rate * row.grad for row in rows]
--- tests
[[1, 0]], [[1, 1], [0, 1]], 0, 0, 1, 0.1, 0.0
[[1, 2], [0, 1]], [[1, 1], [2, 0], [0, 3]], 1, 0, 2, 0.5, 0.1
n(5, 8), n(9, 8), 3, 7, 2, 0.05, 0.01
n(10, 16), n(12, 16), 0, 11, 4, 1.0, 0.001
=== Two Towers With a Correction | medium | Recommender Systems, Deep Learning | tower_loss(users: array, items: array, share: array, temperature: float) -> float
One network turns people into vectors, and another one turns products into vectors. Row `i` of `items` is what person `i` has chosen, and the other rows of the batch serve as things they haven't.

Divide each row of both matrices by its length. The score of person `i` for item `j` is the inner product divided by `temperature`. Popular items are in a batch much more often, and would be punished for it. So subtract `ln(share[j])`, where `share[j]` is the probability that item `j` is in a batch. Return the mean cross-entropy, where the right answer for person `i` is item `i`.
--- paper
[Sampling-Bias-Corrected Neural Modeling for Large Corpus Item Recommendations](https://doi.org/10.1145/3298689.3346996) (2019)
--- notes
The correction only happens in training. Later, the vectors of all items go into an index for nearest neighbors, and a single run of the network for a person is enough to find good ones among millions.
--- numpy
def tower_loss(users, items, share, temperature):
    unit = lambda v: v / np.linalg.norm(v, axis=1, keepdims=True)
    scores = unit(users) @ unit(items).T / temperature - np.log(share)
    scores -= scores.max(axis=1, keepdims=True)
    return (np.log(np.exp(scores).sum(axis=1)) - np.diag(scores)).mean()
--- torch
def tower_loss(users, items, share, temperature):
    scores = F.normalize(users) @ F.normalize(items).T / temperature - share.log()
    return F.cross_entropy(scores, torch.arange(len(users)))
--- tests
[[1, 0], [0, 1]], [[2, 0], [1, 1]], [0.5, 0.1], 1.0
[[1, 1], [1, -1]], [[1, 0], [0, 1]], [0.2, 0.2], 0.5
n(8, 4), n(8, 4), u(0.01, 0.5, 8), 0.1
n(20, 16), n(20, 16), u(0.001, 0.1, 20), 0.05
=== Deep and Cross Network | easy | Recommender Systems, Deep Learning | cross_layers(x: array, w: arrays, b: arrays) -> array
Let a network multiply features on purpose, instead of hoping that it learns to. Each layer multiplies with the input once more:

```math
x_{l+1} = x_0 \odot (W_l \, x_l + b_l) + x_l
```

`⊙` multiplies number by number, and `x₀` is a row of the input `x`. Return the result after all layers for each row of `x`.
--- paper
[DCN V2: Improved Deep & Cross Network and Practical Lessons for Web-scale Learning to Rank Systems](https://arxiv.org/abs/2008.13535) (2020)
--- notes
After `l` layers, there are products of up to `l + 1` features. An ordinary network with ReLU is surprisingly bad at imitating a simple product. As rows are examples here, `W x` becomes `x @ Wᵀ`.
--- numpy
def cross_layers(x, w, b):
    start = x
    for matrix, offset in zip(w, b):
        x = start * (x @ matrix.T + offset) + x
    return x
--- torch
def cross_layers(x, w, b):
    def one(row):
        value = row
        for matrix, offset in zip(w, b):
            value = torch.addcmul(value, row, matrix @ value + offset)
        return value
    return torch.vmap(one)(x)
--- tests
[[1, 2]], [[[1, 0], [0, 1]]], [[0, 1]]
[[1, 0], [2, 1]], [[[0, 1], [1, 0]], [[1, 1], [0, 1]]], [[1, 1], [0, 0]]
n(6, 5), [n(5, 5), n(5, 5), n(5, 5)], [n(5), n(5), n(5)]
u(-1, 1, 10, 8), [u(-0.5, 0.5, 8, 8), u(-0.5, 0.5, 8, 8)], [n(8), n(8)]
=== Harris Corner Detector | medium | Computer Vision, Array | corners(image: array, k: float) -> array
Corners are good places to recognize in a second photo, because the picture changes in every direction there.

Work only with positions where everything needed is inside the image, so each step makes the result smaller:

1. `gx = (image[r][c+1] − image[r][c−1]) / 2` and `gy = (image[r+1][c] − image[r−1][c]) / 2` for all pixels that aren't at the border.
2. Sum `gx²`, `gy²` and `gx·gy` over each 3 × 3 window of these results: `A`, `B` and `C`.
3. The response is `(A · B − C²) − k · (A + B)²`.

Return the responses as a matrix with 4 rows and 4 columns fewer than the image.
--- notes
`A`, `B` and `C` form a small matrix. If both of its eigenvalues are large, it is a corner, and if only one is, an edge. `determinant − k · trace²` tells these apart without computing eigenvalues: positive for corners and negative for edges.
--- numpy
def corners(image, k):
    gx = (image[1:-1, 2:] - image[1:-1, :-2]) / 2
    gy = (image[2:, 1:-1] - image[:-2, 1:-1]) / 2
    window = lambda v: np.lib.stride_tricks.sliding_window_view(v, (3, 3)).sum(axis=(2, 3))
    a, b, c = window(gx * gx), window(gy * gy), window(gx * gy)
    return a * b - c ** 2 - k * (a + b) ** 2
--- torch
def corners(image, k):
    slope = torch.tensor([[0.0, 0, 0], [-0.5, 0, 0.5], [0, 0, 0]])
    gx, gy = F.conv2d(image[None, None], torch.stack([slope, slope.T])[:, None])[0]
    a, b, c = 9 * F.avg_pool2d(torch.stack([gx * gx, gy * gy, gx * gy]), 3, stride=1)
    return a * b - c ** 2 - k * (a + b) ** 2
--- tests
[[0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 4, 4, 4], [0, 0, 4, 4, 4], [0, 0, 4, 4, 4]], 0.05
[[0, 0, 4, 4, 4], [0, 0, 4, 4, 4], [0, 0, 4, 4, 4], [0, 0, 4, 4, 4], [0, 0, 4, 4, 4], [0, 0, 4, 4, 4]], 0.05
i(0, 10, 9, 11), 0.04
u(0, 1, 16, 12), 0.06
=== Histogram of Oriented Gradients | hard | Computer Vision, Array | hog_cells(gx: array, gy: array, cell: int, bins: int) -> array
Describe a shape by the directions of its edges, no matter how bright the photo is.

`gx` and `gy` are the slopes of an image to the right and down. Each pixel has the strength `√(gx² + gy²)` and the angle of `(gx, gy)` in degrees, taken modulo 180, so that opposite directions are the same.

Cut the image into squares of `cell` × `cell` pixels. Each square has `bins` bins with the width `180 / bins`, and the centers `(i + 0.5) · width`. A pixel shares its strength between the two nearest centers: the nearer a center, the larger its part, linearly. The bins form a circle, so the last one is next to the first.

Return an array of the shape `(rows, columns, bins)` with the sums for each square, where each square's bins are divided by `√(Σ² + 1e-6)`, with `Σ²` as the sum of their squares. The size of the image is a multiple of `cell`.
--- paper
[Histograms of Oriented Gradients for Human Detection](https://doi.org/10.1109/CVPR.2005.177) (2005)
--- notes
With `t = angle / width − 0.5`, the lower bin is `floor(t)` and the upper one gets the share `t − floor(t)`, both modulo `bins`. Without this sharing, a tiny rotation could move the whole strength to another bin. Together with an SVM, this found people in photos before neural networks did.
--- numpy
def hog_cells(gx, gy, cell, bins):
    strength, angle = np.hypot(gx, gy), np.degrees(np.arctan2(gy, gx)) % 180
    t = angle / (180 / bins) - 0.5
    low, upper = np.floor(t).astype(int), t - np.floor(t)
    r, c = np.indices(gx.shape) // cell
    result = np.zeros((gx.shape[0] // cell, gx.shape[1] // cell, bins))
    np.add.at(result, (r, c, low % bins), strength * (1 - upper))
    np.add.at(result, (r, c, (low + 1) % bins), strength * upper)
    return result / np.sqrt((result ** 2).sum(axis=2, keepdims=True) + 1e-6)
--- torch
def hog_cells(gx, gy, cell, bins):
    angle = torch.rad2deg(torch.atan2(gy, gx)) % 180
    centers = (torch.arange(bins) + 0.5)[:, None, None]
    away = (angle * bins / 180 - centers).abs()
    share = (1 - torch.minimum(away, bins - away)).clamp(min=0)
    sums = F.avg_pool2d(share * torch.sqrt(gx ** 2 + gy ** 2), cell) * cell ** 2
    return (sums / (sums.square().sum(0) + 1e-6).sqrt()).permute(1, 2, 0)
--- tests
[[1, 0], [0, 0]], [[0, 2], [0, 0]], 2, 4
[[1, 1, 0, 0], [1, 1, 0, 0]], [[1, 1, 3, 3], [1, 1, 3, 3]], 2, 3
n(12, 16), n(12, 16), 4, 9
i(-3, 4, 8, 8), i(1, 5, 8, 8), 8, 6
=== Thin the Edges | medium | Computer Vision, Array | thin_edges(gx: array, gy: array, low: float, high: float) -> bools
These are the last steps of Canny's edge detector. `gx` and `gy` are the slopes of an image to the right and down, and the strength of a pixel is `√(gx² + gy²)`.

1. **Thin:** round the direction of `(gx, gy)` to the nearest of 0°, 45°, 90° and 135°, modulo 180°. So for 0°, the two neighbors in this direction are left and right, for 45° they are at the lower right and upper left, for 90° above and below, and for 135° at the lower left and upper right. Set the strength to 0 unless it is at least as large as that of both neighbors. Outside of the image it is 0.
2. **Follow:** pixels with a strength of at least `high` are edges. So are pixels with at least `low` that touch an edge pixel, also diagonally, and so on.

Return which pixels are edges. No direction is exactly between two of the four, and `low` is above 0.
--- paper
[A Computational Approach to Edge Detection](https://doi.org/10.1109/TPAMI.1986.4767851) (1986)
--- notes
With a single limit, there are either gaps in the edges or lots of noise. With two, a weak pixel counts only if it continues a strong one. For following, a search from all strong pixels at once (breadth or depth first) visits each pixel only once.
--- numpy
def thin_edges(gx, gy, low, high):
    strength = np.hypot(gx, gy)
    side = np.round(np.degrees(np.arctan2(gy, gx)) / 45).astype(int) % 4
    padded = np.pad(strength, 1)
    keep = np.zeros(strength.shape, dtype=bool)
    r, c = np.indices(strength.shape) + 1
    for i, (down, right) in enumerate([(0, 1), (1, 1), (1, 0), (1, -1)]):
        most = np.maximum(padded[r + down, c + right], padded[r - down, c - right])
        keep |= (side == i) & (strength >= most)
    strong = strength * keep
    edges = strong >= high
    stack = list(zip(*np.nonzero(edges)))
    while stack:
        a, b = stack.pop()
        for p in range(max(a - 1, 0), min(a + 2, len(edges))):
            for q in range(max(b - 1, 0), min(b + 2, edges.shape[1])):
                if strong[p, q] >= low and not edges[p, q]:
                    edges[p, q] = True
                    stack.append((p, q))
    return edges
--- torch
def thin_edges(gx, gy, low, high):
    strength = torch.sqrt(gx ** 2 + gy ** 2)
    side = (torch.rad2deg(torch.atan2(gy, gx)) / 45).round().long() % 4
    around = F.unfold(strength[None, None], 3, padding=1).view(9, *strength.shape)
    pairs = torch.tensor([[5, 3], [8, 0], [7, 1], [6, 2]])
    most = torch.stack([around[pair].amax(0) for pair in pairs]).gather(0, side[None])[0]
    strong = strength * (strength >= most)
    edges = strong >= high
    while True:
        wider = (F.max_pool2d(edges[None].double(), 3, 1, 1)[0] > 0) & (strong >= low) | edges
        if torch.equal(wider, edges): return edges
        edges = wider
--- tests
[[1, 3, 1], [1, 3, 1], [1, 2, 1]], [[0, 0, 0], [0, 0, 0], [0, 0, 0]], 1.5, 3.0
[[0, 0, 0], [0.2, 0, 0], [0, 0, 0]], [[1, 1, 1], [4, 2, 1.8], [1, 1, 1]], 1.9, 4.0
n(12, 12), n(12, 12), 0.8, 2.0
i(-9, 10, 15, 10), u(0.1, 9, 15, 10), 5.0, 9.0
=== Region of Interest Align | hard | Computer Vision, Deep Learning | roi_align(features: array, box: array, size: int, samples: int) -> array
Cut an object out of a feature map, so that the result always has `size` × `size` cells, however large the box is.

`features` has the shape `(channels, height, width)`, and `box` is `[x1, y1, x2, y2]` in the same units, where the center of the pixel in row `r` and column `c` is at `x = c + 0.5`, `y = r + 0.5`. Cut the box into `size` × `size` equal cells, and put `samples` × `samples` points into each, evenly: with `n = size · samples` points in a row of the whole box, point `i` is at `x1 + (i + 0.5) · (x2 − x1) / n`.

Read the features at each point with bilinear interpolation between the four nearest centers, where points outside of the outermost centers use the nearest center. Return for each channel and cell the mean over its points.
--- paper
[Mask R-CNN](https://arxiv.org/abs/1703.06870) (2017)
--- notes
Its predecessor rounded the box to whole pixels. That didn't matter for the question of what an object is, but for drawing its outline, an error of half a cell is many pixels in the photo. This small change made masks much better.
--- numpy
def roi_align(features, box, size, samples):
    n, (x1, y1, x2, y2) = size * samples, box
    def read(first, last, length):
        at = np.clip(first + (np.arange(n) + 0.5) * (last - first) / n - 0.5, 0, length - 1)
        low = np.minimum(at.astype(int), max(length - 2, 0))
        return low, np.minimum(low + 1, length - 1), at - low
    top, bottom, fy = read(y1, y2, features.shape[1])
    left, right, fx = read(x1, x2, features.shape[2])
    rows = features[:, top] * (1 - fy)[:, None] + features[:, bottom] * fy[:, None]
    values = rows[:, :, left] * (1 - fx) + rows[:, :, right] * fx
    return values.reshape(len(features), size, samples, size, samples).mean(axis=(2, 4))
--- torch
def roi_align(features, box, size, samples):
    _, height, width = features.shape
    steps = (torch.arange(size * samples) + 0.5) / (size * samples)
    x = (box[0] + steps * (box[2] - box[0])) / width * 2 - 1
    y = (box[1] + steps * (box[3] - box[1])) / height * 2 - 1
    grid = torch.stack([x.expand(len(y), -1), y[:, None].expand(-1, len(x))], dim=-1)
    values = F.grid_sample(features[None], grid[None], padding_mode="border", align_corners=False)
    return F.avg_pool2d(values[0], samples)
--- tests
[[[1, 2], [3, 4]]], [0, 0, 2, 2], 2, 1
[[[0, 1, 2], [3, 4, 5], [6, 7, 8]]], [0.5, 0.5, 2.5, 1.5], 1, 2
n(3, 10, 12), [1.3, 2.2, 9.7, 7.1], 4, 2
n(2, 8, 8), [-1.5, 3.0, 5.5, 9.0], 3, 3
=== Match Predictions With Objects Like DETR | hard | Computer Vision, Deep Learning | detr_match(prob: array, boxes: array, labels: ints, truth: array) -> ints
A network predicts a fixed number of boxes at once, in no particular order. Which one is meant for which object? Find the best assignment of all.

`prob[i][c]` is the probability of class `c` for prediction `i`, and `boxes[i]` its box as `[x1, y1, x2, y2]`. Object `j` has the class `labels[j]` and the box `truth[j]`. Giving prediction `i` to object `j` costs

```math
-prob_{i, labels_j} + 5 \cdot \lVert boxes_i - truth_j \rVert_1 - 2 \cdot GIoU(boxes_i, truth_j)
```

The generalized IoU is the IoU minus the share of the smallest box around both that is covered by neither. Every object gets one prediction, and no prediction is used twice. Return for each object the position of its prediction, so that the total cost is as small as possible.

There are at least as many predictions as objects, at most 8 objects, and only one best assignment.
--- paper
[End-to-End Object Detection with Transformers](https://arxiv.org/abs/2005.12872) (2020)
--- notes
The Hungarian algorithm solves this in cubic time. With so few objects, dynamic programming over sets of objects works, too: go through the predictions, and remember the lowest cost for each set of objects that are taken. As every object gets exactly one box, no duplicates have to be removed later.
--- numpy
def detr_match(prob, boxes, labels, truth):
    area = lambda b: (b[..., 2] - b[..., 0]) * (b[..., 3] - b[..., 1])
    a, b = boxes[:, None], truth[None]
    overlap = np.clip(np.minimum(a[..., 2:], b[..., 2:]) - np.maximum(a[..., :2], b[..., :2]), 0, None).prod(axis=2)
    around = (np.maximum(a[..., 2:], b[..., 2:]) - np.minimum(a[..., :2], b[..., :2])).prod(axis=2)
    union = area(a) + area(b) - overlap
    cost = -prob[:, labels] + 5 * np.abs(a - b).sum(axis=2) - 2 * (overlap / union - (around - union) / around)

    best = {0: (0.0, ())}  # objects that have a prediction -> cost, pairs
    for i, row in enumerate(cost):
        for taken, (total, pairs) in list(best.items()):
            for j, price in enumerate(row):
                option = (total + price, pairs + ((j, i),))
                if not taken >> j & 1: best[taken | 1 << j] = min(best.get(taken | 1 << j, (np.inf,)), option)
    return [i for _, i in sorted(best[(1 << len(labels)) - 1][1])]
--- torch
def detr_match(prob, boxes, labels, truth):
    size = lambda b: (b[..., 2:] - b[..., :2]).prod(-1)
    a, b = boxes[:, None], truth
    overlap = (torch.minimum(a[..., 2:], b[..., 2:]) - torch.maximum(a[..., :2], b[..., :2])).clamp(min=0).prod(-1)
    union = size(a) + size(b) - overlap
    around = (torch.maximum(a[..., 2:], b[..., 2:]) - torch.minimum(a[..., :2], b[..., :2])).prod(-1)
    cost = (5 * torch.cdist(boxes, truth, p=1) - prob[:, labels] - 2 * (overlap / union + union / around - 1)).T.tolist()

    # The Hungarian algorithm: one object after the other, along the cheapest path of changes
    n, m = len(cost), len(cost[0])
    u, v, owner = [0.0] * (n + 1), [0.0] * (m + 1), [0] * (m + 1)
    for i in range(1, n + 1):
        owner[0], j0 = i, 0
        least, before, used = [math.inf] * (m + 1), [0] * (m + 1), [False] * (m + 1)
        while owner[j0]:
            used[j0], row, step, j1 = True, owner[j0], math.inf, 0
            for j in range(1, m + 1):
                if used[j]: continue
                value = cost[row - 1][j - 1] - u[row] - v[j]
                if value < least[j]: least[j], before[j] = value, j0
                if least[j] < step: step, j1 = least[j], j
            for j in range(m + 1):
                if used[j]: u[owner[j]] += step; v[j] -= step
                else: least[j] -= step
            j0 = j1
        while j0:
            owner[j0], j0 = owner[before[j0]], before[j0]
    return [owner[1:].index(i) for i in range(1, n + 1)]
--- tests
[[0.9, 0.1], [0.2, 0.8]], [[0, 0, 1, 1], [2, 2, 3, 3]], [1, 0], [[2, 2, 3, 3], [0, 0, 1, 1.5]]
[[0.5, 0.5], [0.6, 0.4], [0.3, 0.7]], [[0, 0, 0.5, 0.5], [0.1, 0, 0.5, 0.5], [0.5, 0.5, 1, 1]], [0], [[0.1, 0, 0.5, 0.6]]
prob(10, 4), [[x, y, round(x + w, 2), round(y + h, 2)] for x, y, w, h in np.array(u(0.1, 0.5, 10, 4)).tolist()], i(0, 4, 5), [[x, y, round(x + w, 2), round(y + h, 2)] for x, y, w, h in np.array(u(0.1, 0.5, 5, 4)).tolist()]
prob(16, 6), [[x, y, round(x + w, 2), round(y + h, 2)] for x, y, w, h in np.array(u(0.05, 0.5, 16, 4)).tolist()], i(0, 6, 8), [[x, y, round(x + w, 2), round(y + h, 2)] for x, y, w, h in np.array(u(0.05, 0.5, 8, 4)).tolist()]
=== Where Did the Network Look? | medium | Computer Vision, Interpretability | grad_cam(features: array, weights: array, target: int) -> array
Show which part of a photo made a network say "dog".

`features` has the shape `(channels, height, width)`: the output of the last convolution. The network then takes the mean of each channel, and `weights` (a row for each class) turns these means into a score for each class.

Compute the gradient of the score of class `target` with respect to `features`. The importance of a channel is the mean of its gradient over all positions. Add up all channels, multiplied by their importance, and replace negative numbers by 0. Divide by the largest number if it isn't 0, and return the resulting `height` × `width` map.
--- paper
[Grad-CAM: Visual Explanations from Deep Networks via Gradient-based Localization](https://arxiv.org/abs/1610.02391) (2016)
--- notes
In this simple network, the gradient is the same everywhere in a channel: the weight divided by the number of positions. With more layers after the convolution, only automatic differentiation is practical, and the method stays the same. Negative numbers speak for other classes, so they are left out.
--- numpy
def grad_cam(features, weights, target):
    importance = weights[target] / features[0].size
    heat = np.maximum(np.tensordot(importance, features, axes=1), 0)
    return heat / heat.max() if heat.max() > 0 else heat
--- torch
def grad_cam(features, weights, target):
    features = features.clone().requires_grad_(True)
    (weights @ features.mean((1, 2)))[target].backward()
    importance = features.grad.mean((1, 2), keepdim=True)
    heat = (importance * features.detach()).sum(0).relu()
    return heat / heat.max() if heat.max() > 0 else heat
--- tests
[[[1, 0], [0, 2]], [[0, 3], [1, 0]]], [[1, 0], [1, -1]], 1
[[[1, 2]], [[3, 1]]], [[-1, -1]], 0
n(8, 5, 6), n(4, 8), 2
u(0, 3, 16, 7, 7), n(10, 16), 9
=== Integrated Gradients | hard | Interpretability, Deep Learning, Calculus | integrated_gradients(x: array, start: array, w1: array, w2: array, steps: int) -> array
How much did each input add to the answer? The gradient at `x` alone can be 0, although the input matters a lot. So walk from a neutral input `start` to `x`, and collect the gradients on the way.

The network is `f(x) = w2 · tanh(w1 x)`, where `w2` is a vector. Return for each input `i`

```math
(x_i - start_i) \cdot \frac{1}{steps} \sum_{k=1}^{steps} \frac{\partial f}{\partial x_i} \left( start + \frac{k - 0.5}{steps} (x - start) \right)
```
--- paper
[Axiomatic Attribution for Deep Networks](https://arxiv.org/abs/1703.01365) (2017)
--- notes
With enough steps, the numbers add up to `f(x) − f(start)`, so nothing is lost and nothing invented. The gradient of this network is `w1ᵀ (w2 · (1 − tanh²))`. All points on the way can go through the network as one batch.
--- numpy
def integrated_gradients(x, start, w1, w2, steps):
    way = start + (np.arange(steps) + 0.5)[:, None] / steps * (x - start)
    slope = (1 - np.tanh(way @ w1.T) ** 2) * w2
    return (x - start) * (slope @ w1).mean(axis=0)
--- torch
def integrated_gradients(x, start, w1, w2, steps):
    way = torch.lerp(start, x, ((torch.arange(steps) + 0.5) / steps)[:, None]).requires_grad_(True)
    (torch.tanh(way @ w1.T) @ w2).sum().backward()
    return (x - start) * way.grad.mean(0)
--- tests
[1, 2], [0, 0], [[1, 0], [0, 1]], [1, 1], 2
[1, -1], [0.5, 0], [[1, 2], [0, 1], [3, 0]], [1, -2, 0.5], 4
n(6), n(6), n(8, 6), n(8), 20
n(10), [0] * 10, n(16, 10), n(16), 50
=== Deformable Convolution | hard | Computer Vision, Deep Learning | deformable_conv(x: array, kernel: array, offsets: array) -> array
A normal filter looks at a square. This one can move each of its points, to follow the shape of an object.

`x` is a `height` × `width` image and `kernel` a `k` × `k` filter, with `k` odd. `offsets` has the shape `(height, width, k·k, 2)`: for each output position and each point of the filter (row by row), how far down and how far to the right it is moved. So for output `(r, c)`, the filter's point `(a, b)` reads the image at

```math
(r + a - \lfloor k/2 \rfloor + \Delta_{down}, \quad c + b - \lfloor k/2 \rfloor + \Delta_{right})
```

with bilinear interpolation, where everything outside of the image is 0. Return the sum of all read values times the filter, for every position.
--- paper
[Deformable Convolutional Networks](https://arxiv.org/abs/1703.06211) (2017)
--- notes
The offsets come from another small convolution over the same image, and are learned along with everything else. That works because bilinear interpolation has a gradient with respect to the position. Each of the four neighbors has to be checked for itself, as some can be outside while the others aren't.
--- numpy
def deformable_conv(x, kernel, offsets):
    height, width, k = *x.shape, len(kernel)
    a, b = np.indices((k, k)).reshape(2, -1) - k // 2
    r, c = np.indices((height, width))[..., None]
    down, right = r + a + offsets[..., 0], c + b + offsets[..., 1]
    top, left = np.floor(down).astype(int), np.floor(right).astype(int)
    total = 0
    for p in (0, 1):
        for q in (0, 1):
            row, col = top + p, left + q
            inside = (row >= 0) & (row < height) & (col >= 0) & (col < width)
            value = np.where(inside, x[row.clip(0, height - 1), col.clip(0, width - 1)], 0)
            total = total + value * (1 - np.abs(down - row)) * (1 - np.abs(right - col))
    return total @ kernel.ravel()
--- torch
def deformable_conv(x, kernel, offsets):
    (height, width), k = x.shape, len(kernel)
    point = torch.cartesian_prod(torch.arange(k), torch.arange(k)) - k // 2
    place = torch.cartesian_prod(torch.arange(height), torch.arange(width)).view(height, width, 1, 2)
    at = place + point + offsets
    size = torch.tensor([height, width])
    grid = ((2 * at + 1) / size - 1).flip(-1).view(1, height, width * k * k, 2)
    values = F.grid_sample(x[None, None], grid, align_corners=False, padding_mode="zeros")
    return values.view(height, width, k * k) @ kernel.flatten()
--- tests
[[1, 2], [3, 4]], [[2]], [[[[0, 0]], [[0, -1]]], [[[-0.5, 0]], [[0, 0.5]]]]
[[1, 2, 3], [4, 5, 6]], [[1]], [[[[0, 0.5]], [[1, 0]], [[0.5, 0]]], [[[0, 0]], [[-0.5, 0.5]], [[0, 1]]]]
[[1, 0, 2], [0, 3, 0], [4, 0, 5]], [[0, 0, 0], [0, 1, 0], [0, 0, 0]], [[[[0.5, 0.5]] * 9] * 3] * 3
n(6, 7), n(3, 3), (0.5 * np.array(n(6, 7, 9, 2))).round(3).tolist()
n(5, 5), n(3, 3), (2 * np.array(n(5, 5, 9, 2))).round(3).tolist()
