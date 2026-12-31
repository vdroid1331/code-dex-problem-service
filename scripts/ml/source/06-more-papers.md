=== Word2Vec With Negative Sampling | medium | Natural Language Processing, Deep Learning | skip_gram(centers: array, contexts: array, center: int, context: int, negatives: ints, rate: float) -> tuple(float, array, array)
Word2Vec learns vectors for words by predicting their neighbors. Row `w` of `centers` and of `contexts` are the two vectors of word `w`. For a word `center` with the neighbor `context`, and some random words `negatives`:

```math
L = -\ln \sigma(u_{context} \cdot v_{center}) - \sum_{k \in negatives} \ln \sigma(-u_k \cdot v_{center})
```

`v` is from `centers`, `u` from `contexts`, and σ is the sigmoid. Compute the loss, then change all vectors that are involved by one step of gradient descent with the learning rate `rate`. All gradients belong to the vectors from before the step. A word can be in `negatives` several times, and then counts each time.

Return the loss and both new matrices.
--- paper
[Distributed Representations of Words and Phrases and their Compositionality](https://arxiv.org/abs/1310.4546) (2013)
--- notes
For each pair, the gradient for the score is `σ(score) − label`. Multiply it by the other vector. `np.add.at` adds up the changes of words that occur several times, while `contexts[ids] -= …` would keep only the last one. The full softmax would need all words of the language for each step.
--- numpy
def skip_gram(centers, contexts, center, context, negatives, rate):
    ids = np.append(context, negatives).astype(int)
    v, u = centers[center], contexts[ids]
    score, label = u @ v, np.arange(len(ids)) == 0
    loss = np.logaddexp(0, np.where(label, -score, score)).sum()
    d = 1 / (1 + np.exp(-score)) - label
    new_centers, new_contexts = centers.copy(), contexts.copy()
    new_centers[center] -= rate * d @ u
    np.add.at(new_contexts, ids, -rate * np.outer(d, v))
    return loss, new_centers, new_contexts
--- torch
def skip_gram(centers, contexts, center, context, negatives, rate):
    centers.requires_grad_(), contexts.requires_grad_()
    loss = -F.logsigmoid(contexts[context] @ centers[center]) - F.logsigmoid(-contexts[negatives] @ centers[center]).sum()
    dv, du = torch.autograd.grad(loss, [centers, contexts])
    return loss, centers - rate * dv, contexts - rate * du
--- tests
[[1, 0], [0, 1]], [[1, 0], [0, 1]], 0, 0, [1], 1.0
[[1], [2]], [[0], [1]], 1, 1, [0, 0], 0.5
n(5, 3), n(5, 3), 2, 4, [0, 1, 0], 0.1
n(3, 2), n(3, 2), 0, 1, [2], 0.0
n(20, 8), n(20, 8), 7, 3, i(0, 20, 10), 0.05
=== GloVe Loss | easy | Natural Language Processing | glove_loss(counts: array, w: array, c: array, bw: array, bc: array, limit: float) -> float
GloVe learns vectors from how often words occur near each other in the whole text. `counts[i][j]` says how often word `j` was near word `i`. For all pairs with a count larger than 0:

```math
L = \sum_{i,j} f(X_{ij}) \left(w_i \cdot c_j + b_i + \tilde b_j - \ln X_{ij}\right)^2 \qquad f(x) = \min\left(1, (x / \text{limit})^{0.75}\right)
```

`w` and `c` have a row for each word, and `bw` and `bc` one number. Return the loss.
--- paper
[GloVe: Global Vectors for Word Representation](https://aclanthology.org/D14-1162/) (2014)
--- notes
`w @ c.T` gives all dot products. Use a mask for the pairs that never occurred, and don't take the logarithm of 0. The weight keeps very common pairs, such as those with "the", from deciding everything.
--- numpy
def glove_loss(counts, w, c, bw, bc, limit):
    i, j = np.nonzero(counts > 0)
    x = counts[i, j]
    error = (w[i] * c[j]).sum(1) + bw[i] + bc[j] - np.log(x)
    return float((np.minimum(1, (x / limit) ** 0.75) * error ** 2).sum())
--- torch
def glove_loss(counts, w, c, bw, bc, limit):
    guess = w @ c.T + bw[:, None] + bc
    weight = (counts / limit).pow(0.75).clamp(max=1)
    return (weight * (guess - counts.clamp(min=1e-300).log()) ** 2)[counts > 0].sum()
--- tests
[[0, 2], [2, 0]], [[1], [0]], [[1], [1]], [0, 0], [0, 0], 2.0
[[200]], [[1]], [[2]], [0.5], [0.5], 100.0
[[float(v) for v in i(0, 5, 4)] for _ in range(4)], n(4, 3), n(4, 3), n(4), n(4), 3.0
[[0, 0], [0, 0]], n(2, 2), n(2, 2), n(2), n(2), 10.0
[[float(v) for v in i(0, 200, 15)] for _ in range(15)], n(15, 6), n(15, 6), n(15), n(15), 100.0
=== Graph Convolutional Network | medium | Deep Learning, Graph | gcn(x: array, edges: list, w1: array, w2: array) -> array
Some data are networks: people who know each other, or papers that cite each other. `x` has a row of numbers for each node, and `edges` has pairs `[a, b]` that are connected in both directions. No edge is there twice, and none leads from a node to itself.

1. Let `A` be the matrix with a 1 for each connection, plus a 1 on the whole diagonal. Let `D` be the diagonal matrix with the sums of its rows.
2. Compute `N = D^(−1/2) · A · D^(−1/2)`.
3. The network has two layers:

```math
Z = \text{softmax}\left(N\, \text{ReLU}(N X W_1)\, W_2\right)
```

Return `Z`, where the softmax is taken for each node.
--- paper
[Semi-Supervised Classification with Graph Convolutional Networks](https://arxiv.org/abs/1609.02907) (2016)
--- notes
`N[i][j] = A[i][j] / √(dᵢ dⱼ)`. Each layer mixes a node with its neighbors, so after two layers it knows about nodes two steps away. The 1 on the diagonal keeps its own numbers, and dividing keeps nodes with many neighbors from growing too large. With too many layers, all nodes become the same.
--- numpy
def gcn(x, edges, w1, w2):
    a = np.eye(len(x))
    for i, j in edges:
        a[i, j] = a[j, i] = 1
    d = a.sum(1)
    n = a / np.sqrt(np.outer(d, d))
    z = n @ np.maximum(n @ x @ w1, 0) @ w2
    e = np.exp(z - z.max(1, keepdims=True))
    return e / e.sum(1, keepdims=True)
--- torch
def gcn(x, edges, w1, w2):
    nodes = len(x)
    pairs = torch.tensor(edges, dtype=torch.long).view(-1, 2)
    source = torch.cat([pairs[:, 0], pairs[:, 1], torch.arange(nodes)])
    target = torch.cat([pairs[:, 1], pairs[:, 0], torch.arange(nodes)])
    degree = torch.bincount(target, minlength=nodes)
    weight = (degree[source] * degree[target]).pow(-0.5).double()
    spread = lambda h: torch.zeros_like(h).index_add_(0, target, h[source] * weight[:, None])
    return spread(F.relu(spread(x @ w1)) @ w2).softmax(1)
--- tests
[[1, 0], [0, 1], [1, 1]], [[0, 1]], [[1, 0], [0, 1]], [[1, 0], [0, 1]]
[[1], [2]], [[1, 0]], [[1]], [[1, -1]]
n(6, 4), [[0, 1], [1, 2], [2, 3], [3, 0], [4, 1]], n(4, 5), n(5, 3)
n(3, 2), [], n(2, 2), n(2, 2)
n(20, 6), [[a, b] for a in range(20) for b in range(a) if (a * 7 + b * 3) % 5 == 0], n(6, 8), n(8, 4)
=== Graph Attention Network | hard | Deep Learning, Graph | graph_attention(x: array, edges: list, w: array, a: array) -> array
In this network, a node decides for itself which neighbors matter. `x` has a row for each node, and `edges` has pairs `[i, j]` that are connected in both directions. Each node is also its own neighbor.

1. Compute `h = x @ w`, with `d` numbers for each node.
2. For a node `i` and each neighbor `j`, the score is `LeakyReLU(a · [hᵢ, hⱼ])`: the dot product of `a`, with `2d` numbers, and both rows one after the other. Negative values are multiplied by 0.2.
3. The softmax over the neighbors of `i` turns the scores into weights.
4. The result for `i` is the weighted sum of `hⱼ` over its neighbors.
--- paper
[Graph Attention Networks](https://arxiv.org/abs/1710.10903) (2017)
--- notes
The dot product splits into a part for `i` and one for `j`, so a column plus a row gives the scores of all pairs. Set the pairs without a connection to minus infinity before the softmax. Unlike in the graph convolution, the weights depend on what the nodes contain, not only on how many neighbors they have.
--- numpy
def graph_attention(x, edges, w, a):
    h = x @ w
    d = h.shape[1]
    scores = (h @ a[:d])[:, None] + h @ a[d:]
    scores = np.where(scores > 0, scores, 0.2 * scores)
    linked = np.eye(len(x), dtype=bool)
    for i, j in edges:
        linked[i, j] = linked[j, i] = True
    scores = np.where(linked, scores, -np.inf)
    e = np.exp(scores - scores.max(1, keepdims=True))
    return e / e.sum(1, keepdims=True) @ h
--- torch
def graph_attention(x, edges, w, a):
    h = x @ w
    neighbors = [{i} for i in range(len(x))]
    for i, j in edges:
        neighbors[i].add(j)
        neighbors[j].add(i)
    rows = []
    for i, others in enumerate(neighbors):
        near = h[sorted(others)]
        scores = F.leaky_relu(torch.cat([h[i].expand_as(near), near], dim=1) @ a, 0.2)
        rows.append(scores.softmax(0) @ near)
    return torch.stack(rows)
--- tests
[[1], [2], [3]], [[0, 1]], [[1]], [0, 1]
[[1, 0], [0, 1]], [[0, 1]], [[1, 0], [0, 1]], [1, 0, 0, -5]
n(6, 4), [[0, 1], [1, 2], [2, 3], [3, 0], [4, 1]], n(4, 3), n(6)
n(2, 2), [], n(2, 2), n(4)
n(20, 5), [[a, b] for a in range(20) for b in range(a) if (a * 7 + b * 3) % 4 == 0], n(5, 6), n(12)
=== Render a Ray With NeRF | medium | Computer Vision, Deep Learning | render_ray(density: array, color: array, depth: array) -> tuple(array, array, float)
NeRF builds a 3D scene from photos. To get the color of a pixel, it follows a ray into the scene and asks a network at `n` points for a `density` and a `color` with three numbers. `depth` has the distances of the points, in ascending order.

```math
\alpha_i = 1 - e^{-\sigma_i \delta_i} \qquad T_i = \prod_{j < i} (1 - \alpha_j) \qquad w_i = T_i\, \alpha_i
```

σ is the density, limited to at least 0. `δᵢ` is the distance to the next point, and for the last point it is `1e10`.

Return the color `Σ w · color`, the weights `w`, and the average depth `Σ w · depth`.
--- paper
[NeRF: Representing Scenes as Neural Radiance Fields for View Synthesis](https://arxiv.org/abs/2003.08934) (2020)
--- notes
`T` is how much light gets past all earlier points: a cumulative product moved by one place, starting with 1. A wall hides everything behind it, because `T` becomes 0. All of it has a gradient, so the network learns the scene only from how the pixels should look.
--- numpy
def render_ray(density, color, depth):
    gap = np.append(np.diff(depth), 1e10)
    alpha = 1 - np.exp(-np.maximum(density, 0) * gap)
    through = np.concatenate([[1.0], np.cumprod(1 - alpha)[:-1]])
    weights = through * alpha
    return weights @ color, weights, weights @ depth
--- torch
def render_ray(density, color, depth):
    fog = F.relu(density) * torch.diff(depth, append=depth[-1:] + 1e10)
    before = torch.cat([torch.zeros(1), fog.cumsum(0)[:-1]])
    weights = torch.exp(-before) - torch.exp(-before - fog)
    return torch.einsum("n,nc->c", weights, color), weights, (weights * depth).sum()
--- tests
[1, 1], [[1, 0, 0], [0, 1, 0]], [1, 2]
[0, 100, 1], [[1, 1, 1], [0, 0, 1], [1, 0, 0]], [1, 2, 3]
n(8), u(0, 1, 8, 3), sorted(u(2, 6, 8))
[-1, -2], [[1, 1, 1], [1, 1, 1]], [1, 2]
n(64), u(0, 1, 64, 3), np.linspace(2, 6, 64).round(3).tolist()
=== Positional Encoding for Coordinates | easy | Computer Vision, Deep Learning | fourier_features(x: array, frequencies: int) -> array
A plain network paints blurry pictures when it only gets coordinates. NeRF adds sines and cosines of growing frequency. `x` has shape `(n, d)`. For each row, return in this order:

- the `d` numbers themselves,
- then for `k` from 0 to `frequencies − 1`: `sin(2^k π x)` for all `d` numbers, followed by `cos(2^k π x)` for all of them.

The result has shape `(n, d + 2 · d · frequencies)`.
--- paper
[Fourier Features Let Networks Learn High Frequency Functions in Low Dimensional Domains](https://arxiv.org/abs/2006.10739) (2020)
--- notes
Networks learn smooth functions first and need very long for fine details. With these inputs, a small change of the position changes the high frequencies a lot, so sharp edges become easy. The order of the columns matters only for the comparison here.
--- numpy
def fourier_features(x, frequencies):
    parts = [x]
    for k in range(frequencies):
        parts += [np.sin(2 ** k * np.pi * x), np.cos(2 ** k * np.pi * x)]
    return np.hstack(parts)
--- torch
def fourier_features(x, frequencies):
    angle = x[:, None, :] * (2.0 ** torch.arange(frequencies))[None, :, None] * math.pi
    waves = torch.stack([angle.sin(), angle.cos()], dim=2)
    return torch.cat([x, waves.flatten(1)], dim=1)
--- tests
[[0.5]], 2
[[0, 1]], 1
u(-1, 1, 5, 3), 4
[[0.25, 0.75]], 0
u(-1, 1, 30, 3), 6
=== Masked Autoencoder | medium | Computer Vision, Deep Learning | masked_autoencoder(patches: array, random: array, ratio: float, predicted: array) -> tuple(ints, ints, float)
A network learns to understand images by filling in what is hidden. `patches` has shape `(n, d)`, and `random` has a different number for each patch.

1. Sort the patches by their random number. Keep the first `floor(n · (1 − ratio))`, and hide the others.
2. The encoder only sees the patches that were kept, in this order. To put everything back in place later, the decoder needs for each patch its position in the sorted order.
3. For the loss, normalize each original patch: subtract its mean, and divide by the root of its variance (dividing by `d − 1`) plus `1e-6`. The loss is the average squared difference to `predicted`, only over the hidden patches.

Return the positions of the patches that were kept, the position of each patch in the sorted order, and the loss. At least one patch is hidden.
--- paper
[Masked Autoencoders Are Scalable Vision Learners](https://arxiv.org/abs/2111.06377) (2021)
--- notes
`argsort` of the random numbers is a random order, and `argsort` of that order undoes it. Usually 75% are hidden: images repeat themselves so much that less would be too easy. And because the large encoder sees only a quarter of the patches, the training is several times faster.
--- numpy
def masked_autoencoder(patches, random, ratio, predicted):
    order = np.argsort(random)
    restore = np.argsort(order)
    keep = int(np.floor(len(patches) * (1 - ratio) + 1e-9))
    target = (patches - patches.mean(1, keepdims=True)) / np.sqrt(patches.var(1, ddof=1, keepdims=True) + 1e-6)
    hidden = restore >= keep
    return order[:keep], restore, ((predicted - target) ** 2)[hidden].mean()
--- torch
def masked_autoencoder(patches, random, ratio, predicted):
    keep = int(len(patches) * (1 - ratio) + 1e-9)
    order = random.argsort()
    restore = torch.empty_like(order)
    restore[order] = torch.arange(len(order))
    variance, mean = torch.var_mean(patches, dim=1, keepdim=True)
    target = (patches - mean) / (variance + 1e-6).sqrt()
    return order[:keep], restore, F.mse_loss(predicted[order[keep:]], target[order[keep:]])
--- tests
[[1, 3], [2, 2], [0, 4], [5, 1]], [0.3, 0.1, 0.4, 0.2], 0.5, [[0, 0], [0, 0], [0, 0], [0, 0]]
[[1, 2], [3, 5]], [0.9, 0.1], 0.5, [[-0.7, 0.7], [0, 0]]
n(12, 6), [v / 12 for v in perm(12)], 0.75, n(12, 6)
n(3, 4), [0.5, 0.2, 0.9], 1.0, n(3, 4)
n(49, 8), [v / 49 for v in perm(49)], 0.75, n(49, 8)
=== Contrastive Loss of SimCLR | medium | Computer Vision, Deep Learning | nt_xent(a: array, b: array, temperature: float) -> float
SimCLR learns from images without labels. Each image is changed twice in a random way, such as cropped or recolored. Row `i` of `a` and of `b` are the vectors of both versions, which should be similar to each other and different from all others.

Put `a` and `b` below each other, which gives `2n` rows, and divide each by its length. For each row, the logits are its dot products with all **other** rows, divided by `temperature`. The loss is the cross-entropy with the other version of the same image as the right class.

Return the average over all `2n` rows.
--- paper
[A Simple Framework for Contrastive Learning of Visual Representations](https://arxiv.org/abs/2002.05709) (2020)
--- notes
Set the diagonal to minus infinity, because a row is always most similar to itself. The partner of row `i` is `(i + n) mod 2n`. Unlike in CLIP, both versions go through the same network, and rows from the same half are compared, too.
--- numpy
def nt_xent(a, b, temperature):
    x = np.vstack([a, b])
    x = x / np.linalg.norm(x, axis=1, keepdims=True)
    logits = x @ x.T / temperature
    np.fill_diagonal(logits, -np.inf)
    logits -= logits.max(1, keepdims=True)
    rows = np.arange(len(x))
    right = logits[rows, (rows + len(a)) % len(x)]
    return float((np.log(np.exp(logits).sum(1)) - right).mean())
--- torch
def nt_xent(a, b, temperature):
    n = len(a)
    x = F.normalize(torch.cat([a, b]))
    logits = (x @ x.T / temperature).masked_fill(torch.eye(2 * n, dtype=torch.bool), -float("inf"))
    return F.cross_entropy(logits, torch.arange(2 * n).roll(n))
--- tests
[[1, 0], [0, 1]], [[1, 0], [0, 1]], 1.0
[[1, 0], [0, 1]], [[0, 1], [1, 0]], 0.5
n(5, 4), n(5, 4), 0.5
n(1, 3), n(1, 3), 0.1
n(20, 8), n(20, 8), 0.1
=== Barlow Twins and VICReg | medium | Computer Vision, Deep Learning | redundancy_loss(a: array, b: array, weight: float) -> float
Learning without labels has a trap: a network that gives the same vector for every image is always consistent. Barlow Twins avoids it without comparing different images. `a` and `b`, shape `(n, d)`, are the vectors of two versions of the same `n` images.

1. For each of the `d` columns of `a` and of `b`, subtract the mean and divide by the standard deviation (dividing by `n`).
2. Compute `C = aᵀ b / n`, a matrix of shape `(d, d)`.
3. The loss is

```math
\sum_i (1 - C_{ii})^2 + \lambda \sum_{i \ne j} C_{ij}^2
```

λ is `weight`. No column is constant.
--- paper
[Barlow Twins: Self-Supervised Learning via Redundancy Reduction](https://arxiv.org/abs/2103.03230) (2021)
--- notes
The diagonal says that each number should be the same for both versions, and the rest that different numbers should say different things. If all images got the same vector, the columns would be constant and the diagonal couldn't be 1. VICReg takes the same idea apart into three separate terms.
--- numpy
def redundancy_loss(a, b, weight):
    normal = lambda x: (x - x.mean(0)) / x.std(0)
    c = normal(a).T @ normal(b) / len(a)
    diagonal = np.diag(c)
    return float(((1 - diagonal) ** 2).sum() + weight * ((c ** 2).sum() - (diagonal ** 2).sum()))
--- torch
def redundancy_loss(a, b, weight):
    d = a.shape[1]
    c = torch.corrcoef(torch.cat([a, b], dim=1).T)[:d, d:]
    factor = torch.full((d, d), weight).fill_diagonal_(1.0)
    return (factor * (torch.eye(d) - c) ** 2).sum()
--- tests
[[1, 0], [0, 1], [1, 1]], [[1, 0], [0, 1], [1, 1]], 0.5
[[1, 0], [0, 1]], [[0, 1], [1, 0]], 0.1
n(10, 4), n(10, 4), 0.005
n(6, 2), n(6, 2), 1.0
n(60, 8), n(60, 8), 0.01
=== Learn From Yourself With BYOL | medium | Computer Vision, Deep Learning | byol(online: array, target: array, prediction: array, projections: array, momentum: float) -> tuple(float, array)
BYOL needs no examples of what is different. An online network predicts what a slowly changing copy of itself, the target network, says about another version of the image.

1. For each pair of rows of `prediction` and `projections`, the loss is `2 − 2 · cos`, with the cosine of the angle between them. Return the average.
2. Change the weights of the target: `target = momentum · target + (1 − momentum) · online`. Return them, too.

`online` and `target` have the same shape. No row is zero.
--- paper
[Bootstrap Your Own Latent](https://arxiv.org/abs/2006.07733) (2020)
--- notes
The loss is the squared distance of both vectors after dividing them by their length. No gradient goes into the target network, which only follows as a moving average. Why this doesn't end with the same answer for all images surprised many people. The additional prediction layer is what matters.
--- numpy
def byol(online, target, prediction, projections, momentum):
    unit = lambda x: x / np.linalg.norm(x, axis=1, keepdims=True)
    loss = 2 - 2 * (unit(prediction) * unit(projections)).sum(1).mean()
    return loss, momentum * target + (1 - momentum) * online
--- torch
def byol(online, target, prediction, projections, momentum):
    loss = (F.normalize(prediction) - F.normalize(projections)).pow(2).sum(1).mean()
    return loss, online.lerp(target, momentum)
--- tests
[[1, 1]], [[0, 2]], [[1, 0]], [[1, 1]], 0.9
[[1]], [[0]], [[2, 0], [0, 1]], [[1, 0], [0, -1]], 0.5
n(3, 4), n(3, 4), n(6, 5), n(6, 5), 0.99
n(2, 2), n(2, 2), n(1, 3), n(1, 3), 0.0
n(8, 8), n(8, 8), n(30, 10), n(30, 10), 0.996
=== Neural Ordinary Differential Equation | medium | Deep Learning, Math | neural_ode(x: array, w1: array, w2: array, end: float, steps: int) -> array
A residual network adds something to its state in each layer. With infinitely many small layers, it becomes a differential equation:

```math
\frac{dx}{dt} = f(x) = \tanh(x W_1)\, W_2
```

Start with the rows of `x` at time 0, and compute them at the time `end` with `steps` steps of the classic Runge-Kutta method. With the step size `h`:

```math
\begin{aligned}
k_1 &= f(x) \qquad k_2 = f\left(x + \tfrac{h}{2} k_1\right) \qquad k_3 = f\left(x + \tfrac{h}{2} k_2\right) \qquad k_4 = f(x + h k_3) \\
x &\leftarrow x + \tfrac{h}{6}\,(k_1 + 2 k_2 + 2 k_3 + k_4)
\end{aligned}
```
--- paper
[Neural Ordinary Differential Equations](https://arxiv.org/abs/1806.07366) (2018)
--- notes
With half the step size, the error of this method gets about 16 times smaller, while Euler's method, a plain residual network, only halves it. The paper computes gradients by solving another equation backwards, so the states don't have to be kept. Diffusion models are solved in the same way today.
--- numpy
def neural_ode(x, w1, w2, end, steps):
    f = lambda x: np.tanh(x @ w1) @ w2
    h = end / steps
    for _ in range(steps):
        k1 = f(x)
        k2 = f(x + h / 2 * k1)
        k3 = f(x + h / 2 * k2)
        k4 = f(x + h * k3)
        x = x + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
    return x
--- torch
def neural_ode(x, w1, w2, end, steps):
    h = end / steps
    for _ in range(steps):
        slope, total = torch.zeros_like(x), torch.zeros_like(x)
        for ahead, weight in ((0, 1), (0.5, 2), (0.5, 2), (1, 1)):
            slope = F.linear(torch.tanh(F.linear(x + ahead * h * slope, w1.T)), w2.T)
            total += weight * slope
        x = torch.add(x, total, alpha=h / 6)
    return x
--- tests
[[1]], [[1]], [[-1]], 1.0, 1
[[1, 0]], [[0, 1], [-1, 0]], [[1, 0], [0, 1]], 2.0, 4
n(4, 3), n(3, 5), n(5, 3), 1.0, 5
n(1, 2), n(2, 2), n(2, 2), 0.0, 3
n(16, 4), n(4, 8), n(8, 4), 1.5, 30
=== Highway Network | easy | Deep Learning | highway(x: array, w: array, b: array, wg: array, bg: array) -> array
Shortly before residual networks, this idea made it possible to train very deep ones. `x` has shape `(n, d)`, and there are `L` layers, whose weights `w` and `wg` have shape `(L, d, d)`, and `b` and `bg` have `(L, d)`. Each layer has a gate:

```math
g = \sigma(x W_g + b_g) \qquad x \leftarrow g \odot \text{ReLU}(x W + b) + (1 - g) \odot x
```

σ is the sigmoid. Return `x` after all layers.
--- paper
[Highway Networks](https://arxiv.org/abs/1505.00387) (2015)
--- notes
Each number decides for itself whether it is changed or just carried on. With a negative bias of the gate, the network starts as if it had no layers. It is the idea of the LSTM's gates used for depth instead of time. Residual networks leave the gate out and always add.
--- numpy
def highway(x, w, b, wg, bg):
    for weight, bias, gate_weight, gate_bias in zip(w, b, wg, bg):
        g = 1 / (1 + np.exp(-(x @ gate_weight + gate_bias)))
        x = g * np.maximum(x @ weight + bias, 0) + (1 - g) * x
    return x
--- torch
def highway(x, w, b, wg, bg):
    for i in range(len(w)):
        x = torch.lerp(x, F.relu(torch.addmm(b[i], x, w[i])), torch.sigmoid(torch.addmm(bg[i], x, wg[i])))
    return x
--- tests
[[1]], [[[2]]], [[0]], [[[0]]], [[0]]
[[1, 2]], [[[1, 0], [0, 1]]], [[5, 5]], [[[0, 0], [0, 0]]], [[-50, 50]]
n(4, 3), n(2, 3, 3), n(2, 3), n(2, 3, 3), n(2, 3)
n(1, 2), n(1, 2, 2), n(1, 2), n(1, 2, 2), n(1, 2)
n(10, 5), n(8, 5, 5), n(8, 5), n(8, 5, 5), n(8, 5)
=== Densely Connected Block | medium | Computer Vision, Deep Learning | dense_block(x: array, kernels: weights) -> array
In a DenseNet, each layer sees the results of all layers before it. `x` has shape `(channels, height, width)`. `kernels` has the entries `"0"`, `"1"` and so on, one for each layer, with the shape `(growth, inputs, 3, 3)`. The inputs of a layer are all channels so far.

For each layer, in order:

1. Apply ReLU to all channels so far.
2. Apply a convolution with the kernels of the layer, with a padding of 1 and without a bias.
3. Put the new channels behind those that are already there (which are kept as they were before the ReLU).

Return all channels at the end.
--- paper
[Densely Connected Convolutional Networks](https://arxiv.org/abs/1608.06993) (2016)
--- notes
The channels are put next to each other instead of added as in a residual network, so nothing is lost and each layer only has to add a few new ones. The price is memory: layer `l` has `channels + l · growth` inputs.
--- numpy
def dense_block(x, kernels):
    for layer in range(len(kernels)):
        padded = np.pad(np.maximum(x, 0), ((0, 0), (1, 1), (1, 1)))
        windows = np.lib.stride_tricks.sliding_window_view(padded, (3, 3), axis=(1, 2))
        x = np.concatenate([x, np.einsum("ihwab,oiab->ohw", windows, kernels[str(layer)], optimize=True)])
    return x
--- torch
def dense_block(x, kernels):
    parts = [x[None]]
    for layer in range(len(kernels)):
        parts.append(F.conv2d(F.relu(torch.cat(parts, dim=1)), kernels[str(layer)], padding=1))
    return torch.cat(parts, dim=1)[0]
--- tests
[[[1, -2]]], {"0": [[[[0, 0, 0], [1, 1, 1], [0, 0, 0]]]]}
[[[1]]], {"0": [[[[0, 0, 0], [0, 2, 0], [0, 0, 0]]]], "1": [[[[0, 0, 0], [0, 1, 0], [0, 0, 0]], [[0, 0, 0], [0, 10, 0], [0, 0, 0]]]]}
n(2, 4, 4), {"0": n(2, 2, 3, 3), "1": n(2, 4, 3, 3)}
n(1, 1, 3), {"0": n(1, 1, 3, 3)}
n(3, 7, 7), {"0": n(3, 3, 3, 3), "1": n(3, 6, 3, 3), "2": n(3, 9, 3, 3)}
=== Sigmoid Loss of SigLIP | easy | Computer Vision, Generative AI, Deep Learning | siglip_loss(images: array, texts: array, log_scale: float, bias: float) -> float
CLIP compares each image with all texts at once, which needs a lot of memory when many computers train together. SigLIP looks at each pair by itself: do they belong together or not?

Divide each row of `images` and `texts` by its length. For all pairs, `z = exp(log_scale) · (image · text) + bias`. With `y = 1` for rows with the same number and `−1` for all others:

```math
L = -\frac{1}{n} \sum_i \sum_j \ln \sigma(y_{ij}\, z_{ij})
```

σ is the sigmoid. Return the loss.
--- paper
[Sigmoid Loss for Language Image Pre-Training](https://arxiv.org/abs/2303.15343) (2023)
--- notes
The sum over all pairs is divided by `n`, not by `n²`. Nearly all pairs don't belong together, so the bias starts at -10: otherwise the first steps would only learn to say "no". Without a softmax over the batch, it also works well with small batches.
--- numpy
def siglip_loss(images, texts, log_scale, bias):
    unit = lambda x: x / np.linalg.norm(x, axis=1, keepdims=True)
    z = np.exp(log_scale) * unit(images) @ unit(texts).T + bias
    y = 2 * np.eye(len(z)) - 1
    return float(np.logaddexp(0, -y * z).sum() / len(z))
--- torch
def siglip_loss(images, texts, log_scale, bias):
    z = math.exp(log_scale) * F.normalize(images) @ F.normalize(texts).T + bias
    return F.binary_cross_entropy_with_logits(z, torch.eye(len(z)), reduction="sum") / len(z)
--- tests
[[1, 0], [0, 1]], [[1, 0], [0, 1]], 0.0, 0.0
[[1, 0], [0, 1]], [[0, 1], [1, 0]], 1.0, -1.0
n(5, 4), n(5, 4), 2.3, -10.0
n(1, 3), n(1, 3), 0.0, 1.0
n(20, 8), n(20, 8), 1.0, -5.0
=== Weight-Decomposed Low-Rank Adaptation | medium | Generative AI, Deep Learning | dora(x: array, w: array, a: array, b: array, magnitude: array, scale: float) -> array
DoRA improves on LoRA by training how long each weight vector is separately from its direction. `x` has shape `(n, in)`, `w` has `(in, out)`, `a` has `(in, r)` and `b` has `(r, out)`.

1. Compute `V = w + scale · a @ b`.
2. Divide each column of `V` by its length, and multiply it by its number in `magnitude`.
3. Return `x` times the result.
--- paper
[DoRA: Weight-Decomposed Low-Rank Adaptation](https://arxiv.org/abs/2402.09353) (2024)
--- notes
A column holds the weights of one output, because `x` comes from the left. In code that stores the matrix the other way round, as PyTorch layers do, it is a row. At the start, `b` is 0 and the magnitudes are the lengths of the columns of `w`, so the layer begins unchanged.
--- numpy
def dora(x, w, a, b, magnitude, scale):
    v = w + scale * a @ b
    return x @ (v / np.linalg.norm(v, axis=0) * magnitude)
--- torch
def dora(x, w, a, b, magnitude, scale):
    v = torch.addmm(w, a, b, alpha=scale)
    return F.linear(x, F.normalize(v.T) * magnitude[:, None])
--- tests
[[1, 1]], [[3, 0], [4, 1]], [[0], [0]], [[1, 1]], [5, 1], 1.0
[[1, 0]], [[1, 0], [0, 1]], [[0], [1]], [[1, 0]], [1, 2], 1.0
n(4, 6), n(6, 5), n(6, 2), n(2, 5), u(0.5, 2, 5), 2.0
n(1, 2), n(2, 1), n(2, 1), n(1, 1), [1], 0.5
n(10, 12), n(12, 8), n(12, 4), n(4, 8), u(0.5, 3, 8), 1.5
=== Attention Over a Set of Slots | hard | Computer Vision, Deep Learning | slot_attention(slots: array, inputs: array, wq: array, wk: array, wv: array, rounds: int) -> array
Find the objects in an image without being told what an object is. `slots` has shape `(s, d)`, one row for each possible object, and `inputs` has `(n, d)`, one for each place in the image. The three weights have shape `(d, d)`. In each round:

1. `Q = slots @ wq`, `K = inputs @ wk`, `V = inputs @ wv`.
2. `A = softmax(K Qᵀ / √d)`, shape `(n, s)`, where each place shares its attention among the **slots**.
3. Divide each column of `A` plus `1e-8` by its sum, so that each slot takes an average.
4. The new slots are `Aᵀ V`, and each is then divided by its length.

Return the slots after all rounds.
--- paper
[Object-Centric Learning with Slot Attention](https://arxiv.org/abs/2006.15055) (2020)
--- notes
In the usual attention, the softmax goes over the inputs. Here it goes over the slots, so they compete for each place, and each object ends up in one slot. It is close to k-means clustering with soft assignments. The paper updates the slots with a GRU instead of replacing them.
--- numpy
def slot_attention(slots, inputs, wq, wk, wv, rounds):
    k, v = inputs @ wk, inputs @ wv
    for _ in range(rounds):
        scores = k @ (slots @ wq).T / np.sqrt(slots.shape[1])
        a = np.exp(scores - scores.max(1, keepdims=True))
        a = a / a.sum(1, keepdims=True) + 1e-8
        slots = (a / a.sum(0)).T @ v
        slots = slots / np.linalg.norm(slots, axis=1, keepdims=True)
    return slots
--- torch
def slot_attention(slots, inputs, wq, wk, wv, rounds):
    for _ in range(rounds):
        scores = torch.einsum("nd,de,sf,fe->sn", inputs, wk, slots, wq) / slots.shape[1] ** 0.5
        a = F.normalize(scores.softmax(0) + 1e-8, p=1, dim=1)
        slots = F.normalize(a @ (inputs @ wv))
    return slots
--- tests
[[1, 0], [0, 1]], [[1, 0], [0, 1], [2, 0]], [[1, 0], [0, 1]], [[1, 0], [0, 1]], [[1, 0], [0, 1]], 1
[[1, 1]], [[3, 0], [0, 4]], [[1, 0], [0, 1]], [[1, 0], [0, 1]], [[1, 0], [0, 1]], 2
n(3, 4), n(8, 4), n(4, 4), n(4, 4), n(4, 4), 3
n(2, 2), n(1, 2), n(2, 2), n(2, 2), n(2, 2), 1
n(5, 6), n(40, 6), n(6, 6), n(6, 6), n(6, 6), 3
=== Lottery Tickets by Pruning | medium | Deep Learning | lottery_ticket(start: arrays, trained: arrays, share: float, rounds: int) -> tuple(arrays, float)
Inside a large network is a small one that learns just as well, if it starts with the same weights. `start` has the weights of all layers at the beginning, and `trained` those after the training.

In each of the `rounds`, remove `floor(share · left)` of the weights that are `left` in all layers together: those with the smallest absolute value in `trained`. No two absolute values are equal.

Return the arrays of `start` with a 0 for each weight that was removed, and the share of all weights that are left.
--- paper
[The Lottery Ticket Hypothesis: Finding Sparse, Trainable Neural Networks](https://arxiv.org/abs/1803.03635) (2018)
--- notes
Put the absolute values of all layers into one array to find the threshold, because some layers can lose more than others. Here the trained weights stay the same, so all rounds together are one large cut. In the paper, the network is trained again after each round, which finds much smaller winners.
--- numpy
def lottery_ticket(start, trained, share, rounds):
    sizes = np.sort(np.concatenate([np.abs(w).ravel() for w in trained]))
    left = len(sizes)
    for _ in range(rounds):
        left -= int(share * left)
    limit = sizes[len(sizes) - left]
    return [s * (np.abs(w) >= limit) for s, w in zip(start, trained)], left / len(sizes)
--- torch
def lottery_ticket(start, trained, share, rounds):
    flat = torch.cat([w.flatten() for w in trained]).abs()
    alive = torch.ones_like(flat, dtype=torch.bool)
    for _ in range(rounds):
        count = int(share * int(alive.sum()))
        if count:
            alive[flat.masked_fill(~alive, float("inf")).topk(count, largest=False).indices] = False
    masks = alive.split([w.numel() for w in trained])
    return [s * mask.view_as(s) for s, mask in zip(start, masks)], alive.double().mean()
--- tests
[[1, 2, 3], [[4]]], [[0.1, -5, 2], [[1]]], 0.5, 1
[[1, 2, 3, 4]], [[4, -3, 2, 1]], 0.5, 2
[n(4, 5), n(5)], [[[v / 25 for v in p[k * 5:k * 5 + 5]] for k in range(4)] for p in [perm(20)]] + [[1.01, -0.013, 0.333, -0.777, 0.111]], 0.2, 3
[n(3)], [[0.3, -0.2, 0.1]], 0.1, 5
[n(10, 10), n(10, 5)], [[[(v + 0.5) / 100 for v in p[k * 10:k * 10 + 10]] for k in range(10)] for p in [perm(100)]] + [[[-(v + 0.3) / 50 for v in p[k * 5:k * 5 + 5]] for k in range(10)] for p in [perm(50)]], 0.2, 8
=== Segment With Prompts Like SAM | medium | Computer Vision, Deep Learning | choose_mask(logits: array, scores: array, truth: array, threshold: float, offset: float) -> tuple(int, float, float)
The Segment Anything Model gives several masks for one click, because it can't know whether the button or the whole shirt was meant. `logits` has shape `(m, height, width)`, and `scores` has what the model thinks how good each mask is. `truth` is the right mask of 0 and 1.

1. Choose the mask with the highest score. Its pixels are those with a logit above `threshold`.
2. Compute the IoU of it with the truth: the number of pixels in both, divided by those in at least one, or 0 if there are none.
3. Its stability is the number of pixels with a logit above `threshold + offset`, divided by those above `threshold − offset`, or 0 if there are none.

Return the number of the mask, the IoU, and the stability.
--- paper
[Segment Anything](https://arxiv.org/abs/2304.02643) (2023)
--- notes
A mask is stable if moving the threshold hardly changes it. This needs no truth, so the authors used it to choose good masks for their billion training examples. While training, only the mask that fits best gets a gradient, so each of them can mean something else.
--- numpy
def choose_mask(logits, scores, truth, threshold, offset):
    best = int(scores.argmax())
    mask, right = logits[best] > threshold, truth > 0.5
    share = lambda a, b: a.sum() / b.sum() if b.any() else 0.0
    stability = share(logits[best] > threshold + offset, logits[best] > threshold - offset)
    return best, share(mask & right, mask | right), stability
--- torch
def choose_mask(logits, scores, truth, threshold, offset):
    best = int(scores.argmax())
    chosen = logits[best].flatten()
    mask = (chosen > threshold).double()
    both = mask @ truth.flatten()
    either = mask.sum() + truth.sum() - both
    count = lambda limit: int(torch.count_nonzero(chosen > limit))
    low = count(threshold - offset)
    return best, both / either.clamp(min=1), count(threshold + offset) / max(low, 1)
--- tests
[[[1, -1]], [[3, 0.5]]], [0.2, 0.9], [[1, 0]], 0.0, 1.0
[[[-5, -5]]], [1], [[0, 0]], 0.0, 1.0
n(3, 5, 5), n(3), [[float(v) for v in i(0, 2, 5)] for _ in range(5)], 0.0, 0.5
n(1, 2, 2), [0.5], [[1, 1], [1, 1]], 0.2, 0.1
n(3, 16, 16), n(3), [[float(v) for v in i(0, 2, 16)] for _ in range(16)], 0.1, 0.4
=== Attention Over Memories | medium | Natural Language Processing, Deep Learning | memory_network(story: array, question: array, a: array, c: array, b: array, w: array, hops: int) -> array
This early network answered questions about a short story by reading it several times. `story` has shape `(sentences, vocabulary)` and counts the words of each sentence. `question` counts its words in the same way.

1. The memories are `M = story @ a`, their contents are `C = story @ c`, and the question is `u = question @ b`, all with `d` numbers.
2. Repeat `hops` times: `p = softmax(M · u)`, and then `u ← u + p @ C`.
3. Return the probabilities of all answers, `softmax(u @ w)`.
--- paper
[End-To-End Memory Networks](https://arxiv.org/abs/1503.08895) (2015)
--- notes
Keys, values and a query, with a residual sum: this is attention in several layers, two years before the transformer. In the first pass the network finds "Mary took the ball", and in the second "Mary went to the garden", to know where the ball is.
--- numpy
def memory_network(story, question, a, c, b, w, hops):
    def softmax(z):
        e = np.exp(z - z.max())
        return e / e.sum()
    memories, contents, u = story @ a, story @ c, question @ b
    for _ in range(hops):
        u = u + softmax(memories @ u) @ contents
    return softmax(u @ w)
--- torch
def memory_network(story, question, a, c, b, w, hops):
    u = (question @ b)[None]
    keys, values = story @ a, story @ c
    for _ in range(hops):
        u = u + F.scaled_dot_product_attention(u, keys, values, scale=1.0)
    return F.softmax(u @ w, dim=-1)[0]
--- tests
[[1, 0], [0, 1]], [1, 0], [[1], [0]], [[2], [3]], [[1], [1]], [[1, 0]], 1
[[1, 1]], [0, 1], [[1], [0]], [[1], [0]], [[1], [2]], [[1, -1]], 2
[[float(v) for v in i(0, 2, 6)] for _ in range(4)], [1, 0, 0, 1, 0, 1], n(6, 3), n(6, 3), n(6, 3), n(3, 5), 3
[[1]], [1], n(1, 2), n(1, 2), n(1, 2), n(2, 2), 1
[[float(v) for v in i(0, 2, 20)] for _ in range(12)], [float(v) for v in i(0, 2, 20)], n(20, 8), n(20, 8), n(20, 8), n(8, 15), 3
