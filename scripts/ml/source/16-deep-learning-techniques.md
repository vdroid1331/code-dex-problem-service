=== Initialize Weights Like Kaiming He | medium | Deep Learning, Initialization | he_init(noise: array, slope: float, uniform: bool) -> tuple(array, float)
Weights that are too large make signals explode from layer to layer, and too small ones let them die. For ReLU networks, the right variance is `2 / ((1 + slope²) · n)`, where `n` is the number of inputs, and `slope` that of a leaky ReLU for negative numbers.

`noise` has the shape of the weights: `(outputs, inputs)` for a linear layer, or `(outputs, inputs, height, width)` for a convolution, where one output sees `inputs · height · width` numbers. If `uniform` is false, `noise` is from the standard normal distribution. If it is true, it is even between 0 and 1, and has to be moved to the range from `−√(3 · variance)` to `√(3 · variance)`.

Return the weights, and the standard deviation that they should have.
--- paper
[Delving Deep into Rectifiers: Surpassing Human-Level Performance on ImageNet Classification](https://arxiv.org/abs/1502.01852) (2015)
--- notes
Each output adds up `n` products, so its variance is `n` times that of a weight. ReLU removes half of it, and the 2 puts it back. For tanh, Xavier's version takes the mean of inputs and outputs instead, without the 2.
--- numpy
def he_init(noise, slope, uniform):
    std = np.sqrt(2 / (1 + slope ** 2) / noise[0].size)
    return (2 * noise - 1) * np.sqrt(3) * std if uniform else noise * std, std
--- torch
def he_init(noise, slope, uniform):
    fan, _ = nn.init._calculate_fan_in_and_fan_out(noise)
    std = nn.init.calculate_gain("leaky_relu", slope) / fan ** 0.5
    return torch.lerp(torch.tensor(-std * 3 ** 0.5), torch.tensor(std * 3 ** 0.5), noise) if uniform else noise * std, std
--- tests
[[1, -1], [0, 2]], 0.0, False
[[0.5, 1, 0, 0.25]], 1.0, True
n(3, 4, 5, 5), 0.1, False
u(0, 1, 8, 16), 0.2, True
=== Orthogonal Initialization | medium | Deep Learning, Initialization, Linear Algebra | orthogonal_init(noise: array, gain: float) -> array
A matrix that only turns and mirrors keeps the length of every vector, in both directions. That makes it a good start for deep and recurrent networks.

Take the QR decomposition of `noise`, or of its transpose if it has more columns than rows (and transpose the result back). Flip the sign of each column of `Q` whose number on the diagonal of `R` is negative. Return it times `gain`.
--- paper
[Exact solutions to the nonlinear dynamics of learning in deep linear neural networks](https://arxiv.org/abs/1312.6120) (2013)
--- notes
In a product of 100 random matrices, most directions shrink to nothing and a few explode, even if the variance is right on average. A product of orthogonal ones stays orthogonal. The signs make the result unique, and every direction equally likely.
--- numpy
def orthogonal_init(noise, gain):
    wide = noise.shape[1] > noise.shape[0]
    q, r = np.linalg.qr(noise.T if wide else noise)
    q = q * np.where(np.diag(r) < 0, -1, 1)
    return gain * (q.T if wide else q)
--- torch
def orthogonal_init(noise, gain):
    # Gram-Schmidt has positive lengths, so its signs are right from the start
    vectors = noise if noise.shape[1] > noise.shape[0] else noise.T
    basis = []
    for v in vectors:
        for _ in range(2):
            for u in basis: v = v - (u @ v) * u
        basis.append(F.normalize(v, dim=0))
    q = torch.stack(basis)
    return gain * (q if vectors is noise else q.T)
--- tests
[[3, 1], [4, 2]], 1.0
[[1, 0, 1], [0, 2, 0]], 2.0
n(6, 6), 1.0
n(4, 9), 1.414
n(12, 5), 0.5
=== How Signals Survive in Deep Networks | medium | Deep Learning, Initialization | signal_strength(x: array, weights: arrays, activation: str, scale: float) -> tuple(array, array)
Watch what an initialization does to a deep network. For each layer, `x = f(x · w · scale)`, where the rows of `x` are examples, and `f` is `"relu"`, `"tanh"` or `"linear"`.

Return the standard deviation of all numbers in `x` after each layer (divided by their count), and the share of units (columns) after each layer that are dead: exactly 0 for all examples.
--- notes
In a healthy network, the first list is nearly constant. With a random normal matrix of `n` inputs, `scale` has to be `√(2/n)` for ReLU and about `1/√n` for the others. Plotting this for a new network takes a minute, and saves days of asking why it doesn't learn.
--- numpy
def signal_strength(x, weights, activation, scale):
    f = {"relu": lambda z: np.maximum(z, 0), "tanh": np.tanh, "linear": lambda z: z}[activation]
    spread, dead = [], []
    for w in weights:
        x = f(x @ w * scale)
        spread.append(x.std())
        dead.append((x == 0).all(axis=0).mean())
    return spread, dead
--- torch
def signal_strength(x, weights, activation, scale):
    f = {"relu": F.relu, "tanh": torch.tanh, "linear": nn.Identity()}[activation]
    layers = list(itertools.accumulate(weights, lambda x, w: f(x @ (scale * w)), initial=x))[1:]
    return [y.var(correction=0).sqrt() for y in layers], [1 - y.count_nonzero(0).count_nonzero() / y.shape[1] for y in layers]
--- tests
[[1, 2], [3, 4]], [[[1, -1], [0, -1]]], "relu", 1.0
[[1, 0]], [[[1, 2], [3, 4]], [[1, 0], [0, 1]]], "linear", 0.5
n(10, 6), [n(6, 8), n(8, 8), n(8, 8), n(8, 3)], "relu", 0.5
n(20, 10), [n(10, 10) for _ in range(6)], "tanh", 0.316
=== Label Smoothing | easy | Deep Learning, Regularization | smoothed_loss(logits: array, labels: ints, smoothing: float) -> tuple(float, array)
Don't ask the network to be 100 % sure. With `k` classes, the target of the right class is `1 − smoothing + smoothing / k`, and that of all others `smoothing / k`.

Return the mean cross-entropy between these targets and the softmax of the logits, and its gradient with respect to the logits.
--- paper
[Rethinking the Inception Architecture for Computer Vision](https://arxiv.org/abs/1512.00567) (2015)
--- notes
With hard targets, the loss is only 0 with endless logits, so the weights keep growing. The gradient is still `(softmax − target) / n`. The probabilities get more honest, but such a model is a worse teacher for distillation, since it forgets which wrong classes are similar.
--- numpy
def smoothed_loss(logits, labels, smoothing):
    n, k = logits.shape
    target = np.full((n, k), smoothing / k)
    target[np.arange(n), labels] += 1 - smoothing
    top = logits.max(axis=1, keepdims=True)
    log = logits - top - np.log(np.exp(logits - top).sum(axis=1, keepdims=True))
    return -(target * log).sum() / n, (np.exp(log) - target) / n
--- torch
def smoothed_loss(logits, labels, smoothing):
    loss = lambda z: F.cross_entropy(z, labels, label_smoothing=smoothing)
    return loss(logits), torch.func.grad(loss)(logits)
--- tests
[[2, 0]], [0], 0.2
[[1, 1, 1], [0, 3, 0]], [2, 1], 0.3
n(8, 5), i(0, 5, 8), 0.1
(20 * np.array(n(16, 10))).round(1).tolist(), i(0, 10, 16), 0.05
=== Networks of Random Depth | medium | Deep Learning, Regularization | stochastic_depth(x: array, weights: arrays, last: float, chances: array, training: bool) -> tuple(array, array)
Train a short network, and use a deep one. While training, whole blocks are left out at random.

There are `L` blocks, and block `l`, counting from 1, survives with the probability `p_l = 1 − l/L · (1 − last)`. The block computes `tanh(x · w)`, and its input is always added.

- In training, `chances` has a row for each block and a column for each example (row of `x`). An example uses the block if its chance is below `p_l`. Then the block's result is divided by `p_l`. Otherwise it is left out.
- After training, all blocks are used as they are.

Return the output and all `p_l`.
--- paper
[Deep Networks with Stochastic Depth](https://arxiv.org/abs/1603.09382) (2016)
--- notes
Dividing by `p` keeps the expected value the same as later in use, like in dropout. Early blocks survive more often, since all others build on them. Vision transformers use it under the name DropPath.
--- numpy
def stochastic_depth(x, weights, last, chances, training):
    keep = 1 - np.arange(1, len(weights) + 1) / len(weights) * (1 - last)
    for w, p, chance in zip(weights, keep, chances):
        factor = (chance < p)[:, None] / p if training else 1
        x = x + factor * np.tanh(x @ w)
    return x, keep
--- torch
def stochastic_depth(x, weights, last, chances, training):
    keep = torch.linspace(1, last, len(weights) + 1)[1:]
    for w, p, chance in zip(weights, keep, chances):
        use = chance < p if training else torch.ones(len(x), dtype=torch.bool)
        x = x.index_add(0, use.nonzero()[:, 0], (x[use] @ w).tanh() / (p if training else 1))
    return x, keep
--- tests
[[1, 0], [0, 1]], [[[1, 0], [0, 1]]], 0.5, [[0.2, 0.9]], True
[[1, 0]], [[[1, 0], [0, 1]], [[0, 1], [1, 0]]], 0.5, [[0.1], [0.9]], False
n(6, 4), [n(4, 4) for _ in range(5)], 0.4, u(0, 1, 5, 6), True
n(8, 3), [n(3, 3) for _ in range(10)], 0.2, u(0, 1, 10, 8), True
=== Drop Whole Blocks | medium | Deep Learning, Regularization, Computer Vision | drop_block(x: array, chances: array, block: int, drop: float) -> tuple(array, array)
Dropout does little for convolutions: the neighbors of a missing number know nearly the same. So remove whole squares.

`x` and `chances` have the shape `(channels, height, width)`, and `block` is odd.

1. The centers of blocks can only be where the whole block fits into the picture. There, a block begins if the chance is below

```math
\gamma = \frac{drop}{block^2} \cdot \frac{height \cdot width}{(height - block + 1)(width - block + 1)}
```

2. All numbers in the `block` × `block` squares around these centers become 0. Each channel has its own.
3. Multiply the rest with the count of all numbers, divided by the count of those that are left, over all channels together.

Return the result, and the mask with 1 for kept and 0 for removed numbers. Something is always left.
--- paper
[DropBlock: A regularization method for convolutional networks](https://arxiv.org/abs/1810.12890) (2018)
--- notes
Max pooling with a window of `block` and a step of 1 spreads each center over its square. `γ` is chosen so that about the share `drop` disappears, apart from overlaps. It works best if `drop` grows slowly during training.
--- numpy
def drop_block(x, chances, block, drop):
    _, h, w = x.shape
    gamma = drop / block ** 2 * h * w / ((h - block + 1) * (w - block + 1))
    mask, half = np.ones(x.shape), block // 2
    for c, i, j in np.argwhere(chances < gamma):
        if half <= i < h - half and half <= j < w - half:
            mask[c, i - half:i + half + 1, j - half:j + half + 1] = 0
    return x * mask * mask.size / mask.sum(), mask
--- torch
def drop_block(x, chances, block, drop):
    _, h, w = x.shape
    half, inner = block // 2, (h - block + 1) * (w - block + 1)
    seeds = (chances[:, half:h - half, half:w - half] < drop * h * w / block ** 2 / inner).double()
    mask = 1 - F.max_pool2d(F.pad(seeds, [block - 1] * 4), block, 1)
    return x * mask / mask.mean(), mask
--- tests
[[[1, 2, 3], [4, 5, 6], [7, 8, 9]]], [[[0.1, 0.9, 0.9], [0.9, 0.1, 0.9], [0.9, 0.9, 0.9]]], 1, 0.2
[[[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]]], [[[0, 1, 1, 1], [1, 0.05, 0.9, 1], [1, 1, 1, 1]]], 3, 0.3
n(3, 8, 8), u(0, 1, 3, 8, 8), 3, 0.2
n(4, 10, 12), u(0, 1, 4, 10, 12), 5, 0.15
=== Spectral Normalization | medium | Deep Learning, Regularization, Generative AI | spectral_norm(w: array, u: array, rounds: int) -> tuple(array, float, array)
A layer can't make differences larger than its spectral norm, the largest singular value of its matrix. Divide the weights by it, and the network gets a speed limit.

Computing singular values in every step is too slow. Power iteration keeps a vector `u` from step to step, and repeats `rounds` times:

```math
v = \frac{W^T u}{|W^T u|}
\qquad
u = \frac{W v}{|W v|}
```

Then `σ = uᵀ W v`. Return `W / σ`, `σ`, and the new `u`.
--- paper
[Spectral Normalization for Generative Adversarial Networks](https://arxiv.org/abs/1802.05957) (2018)
--- notes
The weights change only a little in each step, so one round is enough: `u` is already nearly right from the last time. It made the training of GANs much more stable, since the critic can't become arbitrarily steep. Gradients don't flow through `u` and `v`.
--- numpy
def spectral_norm(w, u, rounds):
    for _ in range(rounds):
        v = w.T @ u
        v /= np.linalg.norm(v)
        u = w @ v
        u = u / np.linalg.norm(u)
    sigma = u @ w @ v
    return w / sigma, sigma, u
--- torch
def spectral_norm(w, u, rounds):
    square = w @ w.T
    before = torch.linalg.matrix_power(square, rounds - 1) @ u
    v = F.normalize(w.T @ before, dim=0)
    u = F.normalize(square @ before, dim=0)
    sigma = torch.einsum("i,ij,j", u, w, v)
    return w / sigma, sigma, u
--- tests
[[3, 0], [0, 1]], [1, 1], 1
[[1, 2], [2, 4]], [1, 0], 2
n(5, 8), n(5), 1
n(12, 7), n(12), 4
=== Weight Normalization | easy | Deep Learning, Regularization | weight_norm(v: array, g: array, x: array) -> tuple(array, array, array)
Separate how long a weight vector is from where it points. Each row of the weights is `w = g · v / |v|`, where `g` is a single number for the row, and the layer computes `y = x · wᵀ`.

Return `y`, and the gradients of the sum of all `y²` with respect to `g` and `v`.
--- paper
[Weight Normalization: A Simple Reparameterization to Accelerate Training of Deep Neural Networks](https://arxiv.org/abs/1602.07868) (2016)
--- notes
With the gradient `G` for `w`: that for `g` is `G · v / |v|`, and that for `v` is `g / |v|` times the part of `G` at a right angle to `v`. So a step can only make `v` longer, and a longer `v` turns more slowly: the step size adapts by itself. Unlike batch normalization, no example depends on the others.
--- numpy
def weight_norm(v, g, x):
    length = np.linalg.norm(v, axis=1, keepdims=True)
    unit = v / length
    y = x @ (g[:, None] * unit).T
    grad = 2 * y.T @ x
    along = (grad * unit).sum(axis=1)
    return y, along, g[:, None] / length * (grad - along[:, None] * unit)
--- torch
def weight_norm(v, g, x):
    layer = lambda g, v: F.linear(x, g[:, None] * F.normalize(v, dim=1))
    return layer(g, v), *torch.func.grad(lambda g, v: layer(g, v).square().sum(), argnums=(0, 1))(g, v)
--- tests
[[3, 4]], [2], [[1, 0]]
[[1, 0], [0, 2]], [1, 3], [[1, 1], [2, 0]]
n(3, 5), n(3), n(6, 5)
n(8, 4), n(8), n(10, 4)
=== Two Dropouts Should Agree | medium | Deep Learning, Regularization | r_drop(first: array, second: array, labels: ints, alpha: float) -> tuple(float, float)
Send the same batch through the network twice. Dropout makes the two outputs differ, and they shouldn't. `first` and `second` have the logits of both.

Return

- the loss for the labels: the mean cross-entropy of the first plus that of the second,
- the whole loss: this plus `alpha` times the mean over all examples of `½ KL(p₁ ‖ p₂) + ½ KL(p₂ ‖ p₁)`, where `p₁` and `p₂` are the softmax of both.
--- paper
[R-Drop: Regularized Dropout for Neural Networks](https://arxiv.org/abs/2106.14448) (2021)
--- notes
The sum of both divergences is `Σ (p₁ − p₂) · (ln p₁ − ln p₂)`, so nothing has to be computed twice. After training, dropout is off and only one network is left, which behaves like the average of all smaller ones. This loss closes the gap between both.
--- numpy
def r_drop(first, second, labels, alpha):
    def log_softmax(z):
        z = z - z.max(axis=1, keepdims=True)
        return z - np.log(np.exp(z).sum(axis=1, keepdims=True))
    a, b, rows = log_softmax(first), log_softmax(second), np.arange(len(labels))
    usual = -(a[rows, labels] + b[rows, labels]).mean()
    apart = ((np.exp(a) - np.exp(b)) * (a - b)).sum(axis=1).mean() / 2
    return usual, usual + alpha * apart
--- torch
def r_drop(first, second, labels, alpha):
    a, b = first.log_softmax(1), second.log_softmax(1)
    usual = F.nll_loss(a, labels) + F.nll_loss(b, labels)
    kl = lambda q, p: F.kl_div(q, p, reduction="batchmean", log_target=True)
    return usual, usual + alpha * (kl(a, b) + kl(b, a)) / 2
--- tests
[[1, 0]], [[0, 0]], [0], 1.0
[[2, 0], [0, 1]], [[2, 0], [1, 0]], [0, 1], 4.0
n(8, 5), n(8, 5), i(0, 5, 8), 2.0
n(20, 10), n(20, 10), i(0, 10, 20), 0.5
=== Decoupled or Not? | medium | Deep Learning, Regularization, Optimization | decay_twice(w: array, gradients: array, rate: float, decay: float) -> tuple(array, array)
Adding `½ · decay · |w|²` to the loss and shrinking the weights in each step are the same for plain gradient descent. For Adam, they are not. Do both.

`gradients` has a row for each step: the gradient of the loss without any decay. Use Adam with β₁ = 0.9, β₂ = 0.999, ε = 1e-8 and bias correction, and return the weights after all steps for

1. **L2:** `decay · w` is added to the gradient before Adam sees it,
2. **decoupled:** in each step, `w` is first multiplied with `1 − rate · decay`, and then Adam takes its step with the pure gradient.
--- paper
[Decoupled Weight Decay Regularization](https://arxiv.org/abs/1711.05101) (2017)
--- notes
Adam divides by the size of the past gradients. In the first version, that divides the decay, too, so weights with large gradients are hardly made smaller. In the second one, all shrink by the same share. The second is AdamW, the standard for transformers.
--- numpy
def decay_twice(w, gradients, rate, decay):
    def adam(w, decoupled):
        m = v = 0
        for t, g in enumerate(gradients, 1):
            if decoupled: w = w * (1 - rate * decay)
            else: g = g + decay * w
            m, v = 0.9 * m + 0.1 * g, 0.999 * v + 0.001 * g ** 2
            w = w - rate * m / (1 - 0.9 ** t) / (np.sqrt(v / (1 - 0.999 ** t)) + 1e-8)
        return w
    return adam(w, False), adam(w, True)
--- torch
def decay_twice(w, gradients, rate, decay):
    results = []
    for kind in (torch.optim.Adam, torch.optim.AdamW):
        p = nn.Parameter(w.clone())
        optimizer = kind([p], lr=rate, weight_decay=decay)
        for g in gradients:
            p.grad = g.clone()
            optimizer.step()
        results.append(p.detach())
    return results
--- tests
[1, 10], [[1, 100]], 0.1, 0.1
[2], [[1], [1]], 0.1, 0.5
n(5), n(8, 5), 0.01, 0.1
n(10), n(20, 10), 0.05, 0.3
=== Average the Weights at the End | medium | Deep Learning, Optimization | weight_average(checkpoints: array, start: int, every: int, x: array) -> tuple(array, array, array)
At the end of training, the weights walk around a flat valley without ever reaching its middle. So take their mean.

`checkpoints` has a row with the weights after each epoch. Take those of the epochs `start`, `start + every`, `start + 2 · every`, …, and update the mean one after the other, without storing them: `mean ← mean + (w − mean) / (n + 1)`, where `n` is how many are in it already.

The statistics of batch normalization belong to the old weights, so they have to be computed again: return the mean of the weights, and the mean and the variance (divided by the count) of `x · mean_weights`, as a list with the numbers mean and variance. As a third result, return the distance of each used checkpoint to the mean.
--- paper
[Averaging Weights Leads to Wider Optima and Better Generalization](https://arxiv.org/abs/1803.05407) (2018)
--- notes
A mean of the weights is something else than a mean of the predictions, but close to it if all of them are in the same valley, and it costs only one network. It needs a step size at the end that is high or goes up and down, so that the points differ. An exponential average forgets old weights instead.
--- numpy
def weight_average(checkpoints, start, every, x):
    mean, used = np.zeros(checkpoints.shape[1]), checkpoints[start::every]
    for n, w in enumerate(used):
        mean += (w - mean) / (n + 1)
    y = x @ mean
    return mean, [y.mean(), y.var()], np.linalg.norm(used - mean, axis=1)
--- torch
def weight_average(checkpoints, start, every, x):
    layer = nn.Linear(checkpoints.shape[1], 1, bias=False)
    model = torch.optim.swa_utils.AveragedModel(layer)
    used = [w for epoch, w in enumerate(checkpoints) if epoch >= start and (epoch - start) % every == 0]
    for w in used:
        layer.weight.data = w[None].clone()
        model.update_parameters(layer)
    mean = model.module.weight.detach()[0]
    y = x @ mean
    return mean, [y.mean(), y.var(correction=0)], [torch.dist(w, mean) for w in used]
--- tests
[[0, 0], [1, 2], [3, 4]], 1, 1, [[1, 0], [0, 1]]
[[1], [2], [3], [4], [5]], 0, 2, [[1], [3]]
n(12, 4), 3, 2, n(10, 4)
n(30, 8), 10, 5, n(20, 8)
=== Look Ahead, Then Step Back | medium | Deep Learning, Optimization | lookahead(w: array, a: array, rate: float, k: int, alpha: float, rounds: int) -> tuple(array, array)
Let fast weights run ahead, and slowly follow them. The loss is `½ wᵀ a w`, with the symmetric matrix `a`, so its gradient is `a · w`.

Repeat `rounds` times: the fast weights begin at the slow ones and take `k` steps of gradient descent with the step size `rate`. Then the slow weights go the share `alpha` of the way to the fast ones.

Return the slow weights at the end, and the loss of the slow weights after each round.
--- paper
[Lookahead Optimizer: k steps forward, 1 step back](https://arxiv.org/abs/1907.08610) (2019)
--- notes
If the fast weights jump back and forth across a valley, going only part of the way lands closer to its middle. It works around any optimizer, with `k = 5` and `alpha = 0.5` as usual values, and needs one more copy of the weights.
--- numpy
def lookahead(w, a, rate, k, alpha, rounds):
    losses = []
    for _ in range(rounds):
        fast = w
        for _ in range(k): fast = fast - rate * a @ fast
        w = w + alpha * (fast - w)
        losses.append(w @ a @ w / 2)
    return w, losses
--- torch
def lookahead(w, a, rate, k, alpha, rounds):
    # A whole round is a single matrix
    identity = torch.eye(len(w))
    step = torch.lerp(identity, torch.linalg.matrix_power(identity - rate * a, k), alpha)
    path = torch.stack([torch.linalg.matrix_power(step, r + 1) @ w for r in range(rounds)])
    return path[-1], torch.einsum("ri,ij,rj->r", path, a, path) / 2
--- tests
[1, 1], [[1, 0], [0, 3]], 0.5, 1, 0.5, 2
[4], [[2]], 0.9, 3, 0.5, 1
n(4), (lambda m: (m @ m.T / 6).round(3).tolist())(np.array(n(4, 6))), 0.3, 5, 0.5, 6
n(8), (lambda m: (m @ m.T / 9).round(3).tolist())(np.array(n(8, 9))), 0.4, 4, 0.8, 10
=== Huge Batches With LARS and LAMB | medium | Deep Learning, Optimization | layerwise_steps(weights: arrays, gradients: arrays, rate: float, decay: float, trust: float) -> tuple(arrays, array)
With huge batches, one needs large steps, but some layers can't bear them: their weights are small and their gradients large. So give each layer a step that fits the size of its weights.

For each layer, with `u = gradient + decay · w`:

```math
w \leftarrow w - rate \cdot \lambda \, u
\qquad
\lambda = trust \cdot \frac{|w|}{|u|}
```

where `|·|` is the root of the sum of all squares. If `|w|` or `|u|` is 0, take `λ = 1`. Return the new weights of all layers, and the `λ` of each.
--- paper
[Large Batch Training of Convolutional Networks](https://arxiv.org/abs/1708.03888) (2017)
--- notes
Each layer now changes by the same share in a step, whatever the size of its gradient. LAMB does the same with Adam's update in the place of the gradient, and trained BERT in 76 minutes. Offsets and the numbers of normalization layers are usually left out of both the decay and the scaling.
--- numpy
def layerwise_steps(weights, gradients, rate, decay, trust):
    new, factors = [], []
    for w, g in zip(weights, gradients):
        u = g + decay * w
        a, b = np.sqrt((w ** 2).sum()), np.sqrt((u ** 2).sum())
        factors.append(trust * a / b if a > 0 and b > 0 else 1.0)
        new.append(w - rate * factors[-1] * u)
    return new, factors
--- torch
def layerwise_steps(weights, gradients, rate, decay, trust):
    updates = torch._foreach_add(gradients, weights, alpha=decay)
    a, b = torch.stack(torch._foreach_norm(weights)), torch.stack(torch._foreach_norm(updates))
    factors = torch.where((a > 0) & (b > 0), trust * a / torch.where(b > 0, b, 1.0), 1.0)
    return [w - rate * f * u for w, f, u in zip(weights, factors, updates)], factors
--- tests
[[3, 4], [0, 0]], [[0, 10], [1, 1]], 1.0, 0.0, 0.1
[[[1, 0], [0, 1]]], [[[1, 1], [1, 1]]], 0.5, 0.5, 1.0
[n(4, 5), n(5), n(3, 2, 2)], [n(4, 5), n(5), n(3, 2, 2)], 0.1, 0.01, 0.02
[n(8, 8), [0, 0, 0], n(8, 2)], [n(8, 8), n(3), n(8, 2)], 2.0, 0.0001, 0.001
=== One-Cycle Learning Rate | easy | Deep Learning, Optimization | one_cycle(steps: int, highest: float, warm: float, start: float, end: float) -> array
Warm up to a very high learning rate, and cool down far below the start. The rate begins with `highest / start`, reaches `highest`, and ends with `highest / start / end`.

There are `steps` steps, `t = 0, …, steps − 1`. The rate goes up until `T = warm · steps − 1`, which can lie between two steps, and then down until `steps − 1`. Both ways follow half a cosine wave: from `a` to `b`, with `s` going from 0 to 1, the rate is `b + (a − b) · (1 + cos(π s)) / 2`.

Return the rate of each step.
--- paper
[Super-Convergence: Very Fast Training of Neural Networks Using Large Learning Rates](https://arxiv.org/abs/1708.07120) (2017)
--- notes
The high rate in the middle keeps the network out of narrow valleys, like a kind of regularization. Usual values are 0.3, 25 and 10 000. The momentum goes the other way: low while the rate is high. To find `highest`, let the rate grow in a short test until the loss explodes, and take a tenth of that.
--- numpy
def one_cycle(steps, highest, warm, start, end):
    t, top = np.arange(steps), warm * steps - 1
    wave = lambda a, b, s: b + (a - b) * (1 + np.cos(np.pi * s)) / 2
    low = highest / start
    return np.where(t <= top, wave(low, highest, t / top), wave(highest, low / end, (t - top) / (steps - 1 - top)))
--- torch
def one_cycle(steps, highest, warm, start, end):
    optimizer = torch.optim.SGD([torch.zeros(1, requires_grad=True)], lr=1.0, momentum=0.9)
    schedule = torch.optim.lr_scheduler.OneCycleLR(optimizer, highest, total_steps=steps, pct_start=warm, div_factor=start, final_div_factor=end)
    rates = []
    for t in range(steps):
        rates.append(schedule.get_last_lr()[0])
        optimizer.step()
        if t < steps - 1: schedule.step()
    return rates
--- tests
10, 1.0, 0.3, 25.0, 100.0
5, 0.1, 0.5, 10.0, 10.0
40, 0.5, 0.25, 25.0, 1000.0
101, 2.0, 0.4, 10.0, 10000.0
=== Smaller Steps for Early Layers | medium | Deep Learning, Transfer Learning, Optimization | layer_rates(names: list, layers: int, rate: float, factor: float) -> tuple(array, array)
A model that was trained on a lot of data is adapted to a new task. Its first layers know general things and should hardly change, and the last ones a lot. So the step size falls by `factor` from layer to layer.

`names` has the names of all weights:

- `"embed.…"` is depth 0,
- `"block.3.…"` is depth 4, that is the number plus 1, with blocks from 0 to `layers − 1`,
- everything else, such as `"head.weight"`, is depth `layers + 1`.

The step size is `rate · factor^(layers + 1 − depth)`. Weight decay is only for weights that are matrices: return for each name the step size, and true or false for whether it decays. It doesn't if the name ends with `".bias"` or contains `"norm"`.
--- notes
BERT, ELECTRA and vision transformers are adapted in this way, with factors from 0.65 to 0.95. Freezing layers completely is the special case 0. In PyTorch, an optimizer takes a list of groups, each with its own `lr` and `weight_decay`.
--- paper
[Universal Language Model Fine-tuning for Text Classification](https://arxiv.org/abs/1801.06146) (2018)
--- numpy
def layer_rates(names, layers, rate, factor):
    rates, decays = [], []
    for name in names:
        parts = name.split(".")
        depth = 0 if parts[0] == "embed" else int(parts[1]) + 1 if parts[0] == "block" else layers + 1
        rates.append(rate * factor ** (layers + 1 - depth))
        decays.append(parts[-1] != "bias" and "norm" not in name)
    return rates, decays
--- check
def layer_rates(names, layers, rate, factor):
    table = {"embed": rate * factor ** (layers + 1)}
    for n in range(layers): table[f"block.{n}"] = rate * factor ** (layers - n)
    find = lambda name: next((value for start, value in table.items() if name.startswith(start + ".")), rate)
    return [find(name) for name in names], [not re.search(r"norm|\.bias$", name) for name in names]
--- tests
["embed.weight", "block.0.attention.weight", "head.weight"], 1, 1.0, 0.5
["block.1.norm.weight", "head.bias"], 2, 0.1, 0.9
[name for k in range(12) for name in (f"block.{k}.mlp.weight", f"block.{k}.mlp.bias", f"block.{k}.norm1.weight")] + ["embed.weight", "norm.weight", "head.weight"], 12, 0.001, 0.75
["embed.position", "block.23.attention.bias", "block.2.attention.weight", "pool.weight"], 24, 0.0005, 0.65
=== Grow and Shrink the Loss Scale | medium | Deep Learning, Optimization, Simulation | loss_scale(finite: bools, scale: float, growth: float, backoff: float, interval: int) -> tuple(array, int, int)
Numbers with 16 bits can't hold very small gradients: they become 0. So the loss is multiplied with a large scale before going backward, and the gradients are divided by it afterwards. If the scale is too large, some gradients become infinite.

Adjust it by itself. `finite[t]` says whether all gradients of step `t` were finite:

- If not, the step is skipped, and the scale is multiplied with `backoff`. The count of good steps starts again at 0.
- If so, the weights take the step. After `interval` good steps in a row, the scale is multiplied with `growth`, and the count starts again at 0.

Return the scale that each step uses, the scale after the last step in the same list at its end, the number of skipped steps, and how many good steps in a row there are at the end.
--- paper
[Mixed Precision Training](https://arxiv.org/abs/1710.03740) (2017)
--- notes
Skipping a step now and then does no harm. PyTorch's `GradScaler` begins with 65 536 and doubles after 2000 good steps. The format bfloat16 has the same range as 32 bits, only fewer digits, so it needs no scale at all.
--- numpy
def loss_scale(finite, scale, growth, backoff, interval):
    scales, good = [scale], 0
    for ok in finite:
        good = good + 1 if ok else 0
        if not ok: scale *= backoff
        elif good == interval: scale, good = scale * growth, 0
        scales.append(scale)
    return scales, len(finite) - finite.sum(), good
--- torch
def loss_scale(finite, scale, growth, backoff, interval):
    # In logarithms, each step adds one of three numbers
    t = torch.arange(1, len(finite) + 1)
    last = torch.where(finite, 0, t).cummax(0).values
    run = t - last  # good steps in a row, without starting again
    grows = finite & (run % interval == 0)
    change = torch.where(finite, torch.where(grows, math.log(growth), 0.0), math.log(backoff))
    return F.pad(change.cumsum(0), (1, 0)).exp() * scale, (~finite).sum(), run[-1] % interval
--- tests
[True, True, False, True], 8.0, 2.0, 0.5, 2
[False, False], 1024.0, 2.0, 0.5, 3
[j % 7 != 4 for j in range(30)], 65536.0, 2.0, 0.5, 3
b(60), 100.0, 1.5, 0.8, 2
=== Several Tasks With Uncertainty | medium | Deep Learning, Optimization | multitask_loss(losses: array, s: array, rate: float) -> tuple(float, array, array)
One network learns several tasks. How much should each count? Let it find out by itself: each task `i` has a number `s_i`, the logarithm of its noise, that is learned, too:

```math
L = \sum_i \frac{1}{2} \, e^{-s_i} L_i + \frac{1}{2} s_i
```

Return `L`, the weights `½ e^{−s_i}` of the tasks, and the new `s` after a step of gradient descent with the step size `rate`.
--- paper
[Multi-Task Learning Using Uncertainty to Weigh Losses for Scene Geometry and Semantics](https://arxiv.org/abs/1705.07115) (2017)
--- notes
A noisy task with a large loss gets a small weight. The second part stops all weights from going to 0. The best `s_i` is `ln L_i`, where each task contributes the same. Learning the logarithm instead of the noise itself means that nothing can be divided by 0.
--- numpy
def multitask_loss(losses, s, rate):
    weight = np.exp(-s) / 2
    return (weight * losses + s / 2).sum(), weight, s - rate * (0.5 - weight * losses)
--- torch
def multitask_loss(losses, s, rate):
    total = lambda s: ((losses / s.exp() + s) / 2).sum()
    gradient, value = torch.func.grad_and_value(total)(s)
    return value, torch.func.grad(lambda losses: ((losses / s.exp() + s) / 2).sum())(losses), s - rate * gradient
--- tests
[1, 4], [0, 0], 0.1
[2], [1], 1.0
u(0, 5, 4), n(4), 0.05
u(0, 20, 10), n(10), 0.5
=== Gradients That Fight Each Other | hard | Deep Learning, Optimization | gradient_surgery(gradients: array, orders: ints) -> tuple(array, int)
Two tasks pull the same weights in opposite directions. `gradients` has a row for each task.

For each task `i`, begin with its own gradient `g`. Go through all other tasks `j` in the order of row `i` of `orders`. If `g · gradients[j]` is below 0, remove from `g` what points against the other one:

```math
g \leftarrow g - \frac{g \cdot g_j}{|g_j|^2} \, g_j
```

where `g_j` is always the original gradient of task `j`. Return the sum of all changed gradients, and how often something was removed.
--- paper
[Gradient Surgery for Multi-Task Learning](https://arxiv.org/abs/2001.06782) (2020)
--- notes
After the projection, a small step for one task no longer hurts the other. With three or more tasks the order matters, so it is random in every step. The same idea helps in learning tasks one after the other without forgetting.
--- numpy
def gradient_surgery(gradients, orders):
    total, count = np.zeros(gradients.shape[1]), 0
    for g, order in zip(gradients, orders):
        g = g.copy()
        for j in order:
            other = gradients[j]
            if g @ other < 0:
                g -= (g @ other) / (other @ other) * other
                count += 1
        total += g
    return total, count
--- torch
def gradient_surgery(gradients, orders):
    unit = F.normalize(gradients, dim=1, eps=0)
    g, count = gradients, 0
    for others in orders.T:  # the next one of all tasks at the same time
        along = (g * unit[others]).sum(1, keepdim=True).clamp(max=0)
        count += (along < 0).sum()
        g = g - along * unit[others]
    return g.sum(0), count
--- tests
[[1, 0], [-1, 1]], [[1], [0]]
[[1, 1], [1, 0]], [[1], [0]]
n(4, 6), [[1, 2, 3], [3, 0, 2], [0, 1, 3], [2, 1, 0]]
n(3, 10), [[2, 1], [0, 2], [1, 0]]
=== Rare Classes Count More | medium | Deep Learning, Loss Function | class_balanced_loss(logits: array, labels: ints, counts: ints, beta: float) -> tuple(array, float)
One class has 5000 pictures, another one 20. Weighting by `1 / count` exaggerates: the 5000th picture of a cat shows little that is new. The effective number of `n` examples is `(1 − β^n) / (1 − β)`.

The weight of each class is `(1 − β) / (1 − β^count)`. Then scale all weights so that their sum is the number of classes. Return them, and the mean over all examples of the weight of the right class times the usual cross-entropy.
--- paper
[Class-Balanced Loss Based on Effective Number of Samples](https://arxiv.org/abs/1901.05555) (2019)
--- notes
With `β = 0` all classes weigh the same, and near 1 it becomes `1 / count`. Usual are 0.99 to 0.9999. Divide by the number of examples here, not by the sum of the weights, as PyTorch's own weighted mean does.
--- numpy
def class_balanced_loss(logits, labels, counts, beta):
    weights = (1 - beta) / (1 - beta ** counts)
    weights *= len(counts) / weights.sum()
    z = logits - logits.max(axis=1, keepdims=True)
    loss = np.log(np.exp(z).sum(axis=1)) - z[np.arange(len(z)), labels]
    return weights, (weights[labels] * loss).mean()
--- torch
def class_balanced_loss(logits, labels, counts, beta):
    weights = F.normalize(1 / (1 - beta ** counts.double()), p=1, dim=0) * len(counts)
    return weights, F.cross_entropy(logits, labels, weight=weights, reduction="sum") / len(labels)
--- tests
[[1, 0], [0, 0]], [0, 1], [100, 1], 0.9
[[2, 1, 0]], [2], [10, 10, 10], 0.99
n(12, 4), i(0, 4, 12), [5000, 800, 120, 20], 0.999
n(30, 8), i(0, 8, 30), [2 ** j for j in range(8)], 0.95
=== Margins Between Faces | medium | Deep Learning, Loss Function, Computer Vision | arcface(x: array, centers: array, labels: ints, margin: float, scale: float) -> tuple(array, float)
A model that recognizes faces has to work for people whom it has never seen. So faces of one person should lie close together, with a gap to all others.

Compute the cosine between each row of `x` and each row of `centers`, one for each person. For the right person, replace `cos θ` by `cos(θ + margin)`. Multiply everything with `scale`.

Return this matrix, and the mean cross-entropy with it as the logits. All `θ + margin` stay below π.
--- paper
[ArcFace: Additive Angular Margin Loss for Deep Face Recognition](https://arxiv.org/abs/1801.07698) (2018)
--- notes
`cos(θ + m) = cos θ cos m − sin θ sin m` avoids computing the angle, whose derivative is infinite at 0. The right answer is made harder on purpose, so the network has to be better than just right. Without the scale, usually 64, the logits would be at most 1, and the softmax never sure.
--- numpy
def arcface(x, centers, labels, margin, scale):
    unit = lambda a: a / np.linalg.norm(a, axis=1, keepdims=True)
    cos, rows = unit(x) @ unit(centers).T, np.arange(len(x))
    right = cos[rows, labels]
    cos[rows, labels] = right * np.cos(margin) - np.sqrt(np.maximum(1 - right ** 2, 0)) * np.sin(margin)
    z = scale * cos
    top = z.max(axis=1)
    return z, (top + np.log(np.exp(z - top[:, None]).sum(axis=1)) - z[rows, labels]).mean()
--- torch
def arcface(x, centers, labels, margin, scale):
    cos = F.cosine_similarity(x[:, None], centers, dim=2)
    angle = cos.clamp(-1, 1).acos() + margin * F.one_hot(labels, len(centers))
    z = scale * angle.cos()
    return z, F.cross_entropy(z, labels)
--- tests
[[1, 0]], [[1, 1], [0, 1]], [0], 0.5, 1.0
[[1, 1], [0, 2]], [[1, 0], [0, 1]], [0, 1], 0.2, 4.0
(np.abs(np.array(n(8, 5))) + 0.1).round(2).tolist(), (np.abs(np.array(n(4, 5))) + 0.1).round(2).tolist(), i(0, 4, 8), 0.5, 16.0
(np.abs(np.array(n(16, 12))) + 0.1).round(2).tolist(), (np.abs(np.array(n(6, 12))) + 0.1).round(2).tolist(), i(0, 6, 16), 0.3, 32.0
=== A Queue of Negatives | medium | Deep Learning, Self-Supervised Learning | moco(queries: array, keys: array, queue: array, place: int, temperature: float) -> tuple(float, array, int)
Learn from pictures without labels: two versions of the same picture should look alike, and different from all others. "All others" need a huge batch, or a queue of old results.

1. Make all rows of `queries` and `keys` length 1. Those of `queue` have it already.
2. The logits for query `i` are first `queries[i] · keys[i]`, and then its products with all rows of the queue, all divided by the temperature. The right answer is the first one. The loss is the mean cross-entropy.
3. Write the new keys into the queue, beginning at the row `place`, and go on at the top after the end. The size of the queue is a multiple of the number of keys, and so is `place`.

Return the loss, the new queue, and the next place.
--- paper
[Momentum Contrast for Unsupervised Visual Representation Learning](https://arxiv.org/abs/1911.05722) (2019)
--- notes
The keys come from a second network, a slow average of the first. If it changed quickly, the old keys in the queue would no longer fit. The loss is computed before the new keys go in, or each query would find its own key among the negatives.
--- numpy
def moco(queries, keys, queue, place, temperature):
    unit = lambda a: a / np.linalg.norm(a, axis=1, keepdims=True)
    q, k = unit(queries), unit(keys)
    z = np.concatenate([(q * k).sum(axis=1, keepdims=True), q @ queue.T], axis=1) / temperature
    top = z.max(axis=1)
    loss = (top + np.log(np.exp(z - top[:, None]).sum(axis=1)) - z[:, 0]).mean()
    queue = queue.copy()
    queue[place:place + len(k)] = k
    return loss, queue, (place + len(k)) % len(queue)
--- torch
def moco(queries, keys, queue, place, temperature):
    q, k = F.normalize(queries, dim=1), F.normalize(keys, dim=1)
    right = torch.einsum("nc,nc->n", q, k) / temperature
    others = (q @ queue.T / temperature).logsumexp(1)
    where = (torch.arange(len(k)) + place) % len(queue)
    return F.softplus(others - right).mean(), queue.index_copy(0, where, k), int(where[-1] + 1) % len(queue)
--- tests
[[2, 0]], [[3, 0]], [[0, 1], [1, 0]], 1, 1.0
[[1, 1], [0, 1]], [[1, 0], [0, 5]], [[1, 0], [0, 1]], 0, 0.5
n(4, 6), n(4, 6), (lambda a: (a / np.linalg.norm(a, axis=1, keepdims=True)).round(6).tolist())(np.array(n(12, 6))), 4, 0.2
n(5, 8), n(5, 8), (lambda a: (a / np.linalg.norm(a, axis=1, keepdims=True)).round(6).tolist())(np.array(n(20, 8))), 15, 0.07
=== Learn From Unlabeled Pictures | medium | Deep Learning, Self-Supervised Learning | fixmatch(labeled: array, labels: ints, weak: array, strong: array, threshold: float, weight: float) -> tuple(float, float, float)
Labels are expensive, and pictures are cheap. With FixMatch, 40 labeled pictures can be enough.

All inputs are logits: `labeled` for pictures with `labels`, `weak` for unlabeled pictures that were hardly changed, and `strong` for the same ones, heavily changed.

- For each unlabeled picture, the softmax of `weak` gives a guess: the most likely class. It counts only if its probability is at least `threshold`.
- The loss for unlabeled pictures is the cross-entropy of `strong` with the guesses, added up for those that count, and divided by the number of **all** unlabeled pictures.

Return the mean cross-entropy of the labeled pictures plus `weight` times this loss, the loss itself, and the share of guesses that count.
--- paper
[FixMatch: Simplifying Semi-Supervised Learning with Consistency and Confidence](https://arxiv.org/abs/2001.07685) (2020)
--- notes
Dividing by all pictures makes the second part grow by itself: at first hardly any guess is sure enough, and later most are. The guess is a fixed target, so no gradient flows through `weak`. Without the threshold (0.95), the network would learn its own mistakes.
--- numpy
def fixmatch(labeled, labels, weak, strong, threshold, weight):
    def cross_entropy(z, labels):
        z = z - z.max(axis=1, keepdims=True)
        return np.log(np.exp(z).sum(axis=1)) - z[np.arange(len(z)), labels]
    p = np.exp(weak - weak.max(axis=1, keepdims=True))
    p /= p.sum(axis=1, keepdims=True)
    sure = p.max(axis=1) >= threshold
    loss = (sure * cross_entropy(strong, p.argmax(axis=1))).mean()
    return cross_entropy(labeled, labels).mean() + weight * loss, loss, sure.mean()
--- torch
def fixmatch(labeled, labels, weak, strong, threshold, weight):
    chance, guess = weak.softmax(1).max(1)
    target = torch.where(chance >= threshold, guess, -100)
    loss = F.cross_entropy(strong, target, ignore_index=-100, reduction="sum") / len(weak)
    return F.cross_entropy(labeled, labels) + weight * loss, loss, (target >= 0).double().mean()
--- tests
[[1, 0]], [0], [[3, 0], [0.5, 0]], [[1, 0], [1, 0]], 0.9, 1.0
[[0, 0]], [1], [[0, 1]], [[1, 0]], 0.5, 2.0
n(4, 3), i(0, 3, 4), (3 * np.array(n(20, 3))).round(2).tolist(), n(20, 3), 0.8, 1.0
n(8, 6), i(0, 6, 8), (4 * np.array(n(40, 6))).round(2).tolist(), n(40, 6), 0.9, 0.5
=== Learn a New Task Without Forgetting | medium | Deep Learning, Transfer Learning | elastic_weights(x: array, labels: array, old: array, w: array, strength: float) -> tuple(array, float, array)
A network that learns task B forgets task A. Keep those weights near their old values that mattered for A.

The model for task A is logistic regression with the weights `old`: `p = sigmoid(x · old)`, and `labels` are 0 or 1. The importance of weight `j` is the diagonal of the Fisher information: the mean over all examples of the **squared** gradient of the log-likelihood,

```math
F_j = \frac{1}{n} \sum_i \left( (y_i - p_i) \, x_{ij} \right)^2
```

While learning task B, the loss gets the extra part `strength / 2 · Σ F_j (w_j − old_j)²`. Return `F`, this penalty for the current weights `w`, and its gradient.
--- paper
[Overcoming catastrophic forgetting in neural networks](https://arxiv.org/abs/1612.00796) (2016)
--- notes
`F` is large where a small change of the weight would change the predictions a lot. Unimportant weights stay free for the new task. Square the gradient of each example before taking the mean: at the end of training the mean gradient itself is about 0.
--- numpy
def elastic_weights(x, labels, old, w, strength):
    p = 1 / (1 + np.exp(-x @ old))
    fisher = (((labels - p)[:, None] * x) ** 2).mean(axis=0)
    return fisher, strength / 2 * (fisher * (w - old) ** 2).sum(), strength * fisher * (w - old)
--- torch
def elastic_weights(x, labels, old, w, strength):
    loss = lambda w, a, y: F.binary_cross_entropy_with_logits(a @ w, y)
    fisher = torch.vmap(torch.func.grad(loss), in_dims=(None, 0, 0))(old, x, labels).square().mean(0)
    penalty = lambda w: strength / 2 * (fisher @ (w - old).square())
    return fisher, penalty(w), torch.func.grad(penalty)(w)
--- tests
[[1, 0], [0, 2]], [1, 0], [0, 0], [1, 1], 2.0
[[1], [3]], [0, 1], [0.5], [2.5], 1.0
n(20, 5), [float(v) for v in i(0, 2, 20)], n(5), n(5), 10.0
n(50, 8), [float(v) for v in i(0, 2, 50)], n(8), n(8), 400.0
=== Adapters Between Frozen Layers | medium | Deep Learning, Transfer Learning | adapter(x: array, layers: arrays, down: arrays, up: arrays) -> tuple(array, int, float)
Adapt a large model by training only tiny parts of it. After each frozen layer `h = relu(x · layer)` comes an adapter: a narrow passage with a way around it,

```math
x = h + \operatorname{relu}(h \cdot down) \cdot up
```

Return the output after all layers, the number of weights in the adapters, and their share of all weights.
--- paper
[Parameter-Efficient Transfer Learning for NLP](https://arxiv.org/abs/1902.00751) (2019)
--- notes
With `up` at 0, the model begins exactly as it was. A task then needs a file of a few megabytes instead of a whole model. LoRA later moved the narrow passage beside the weights, where it can be added into them, so that nothing gets slower in use.
--- numpy
def adapter(x, layers, down, up):
    for w, d, u in zip(layers, down, up):
        h = np.maximum(x @ w, 0)
        x = h + np.maximum(h @ d, 0) @ u
    small = sum(a.size for a in down + up)
    return x, small, small / (small + sum(w.size for w in layers))
--- torch
def adapter(x, layers, down, up):
    blocks = []
    for w, d, u in zip(layers, down, up):
        block = nn.ModuleList([nn.Linear(*a.shape, bias=False) for a in (w, d, u)])
        for part, a in zip(block, (w, d, u)): part.weight = nn.Parameter(a.T)
        block[0].requires_grad_(False)
        blocks.append(block)
    for layer, narrow, wide in blocks:
        h = layer(x).relu()
        x = h + wide(narrow(h).relu())
    count = lambda trained: sum(p.numel() for p in nn.ModuleList(blocks).parameters() if p.requires_grad or not trained)
    return x.detach(), count(True), count(True) / count(False)
--- tests
[[1, 2]], [[[1, 0], [0, 1]]], [[[1], [1]]], [[[0.5, 0]]]
[[1, -1]], [[[1, 1], [0, 1]]], [[[-1], [0]]], [[[3, 3]]]
n(5, 6), [n(6, 8), n(8, 8)], [n(8, 2), n(8, 2)], [n(2, 8), n(2, 8)]
n(4, 10), [n(10, 12), n(12, 12), n(12, 5)], [n(12, 3), n(12, 3), n(5, 2)], [n(3, 12), n(3, 12), n(2, 5)]
=== Train as if the Weights Were Small | medium | Deep Learning, Quantization | fake_quantize(w: array, x: array, y: array, bits: int, rate: float) -> tuple(array, array)
A model will later run with few bits. If it already feels the rounding in training, it learns to live with it.

With the step `s = max|w| / (2^{bits − 1} − 1)`, the rounded weights are `q = round(w / s) · s`. The model is `x · q`, and its loss the mean of `(x · q − y)²`. The derivative of rounding is 0 nearly everywhere, so just pretend that it is 1 (the straight-through estimator, with `s` as a constant): the gradient for `q` is used for `w`.

Return `q`, and `w` after a step of gradient descent with the step size `rate`. No number is exactly between two steps.
--- paper
[Quantization and Training of Neural Networks for Efficient Integer-Arithmetic-Only Inference](https://arxiv.org/abs/1712.05877) (2017)
--- notes
Small changes add up in `w` until a number jumps to the next step, so the exact weights have to be kept. In PyTorch it is one line: `w + (q − w).detach()`. Its value is `q`, and its gradient that of `w`. Vector quantization and networks with one bit use the same trick.
--- numpy
def fake_quantize(w, x, y, bits, rate):
    s = np.abs(w).max() / (2 ** (bits - 1) - 1)
    q = np.round(w / s) * s
    return q, w - rate * 2 / len(x) * x.T @ (x @ q - y)
--- torch
def fake_quantize(w, x, y, bits, rate):
    p = w.clone().requires_grad_(True)
    s = w.abs().amax() / (2 ** (bits - 1) - 1)
    q = p + ((p / s).round() * s - p).detach()
    F.mse_loss(x @ q, y).backward()
    return q.detach(), w - rate * p.grad
--- tests
[3, 0.8], [[1, 0], [0, 1]], [3, 1], 3, 0.1
[1, -0.3], [[1, 1]], [0], 2, 0.5
n(6), n(15, 6), n(15), 4, 0.05
n(12), n(30, 12), n(30), 3, 0.1
=== Merge a Convolution With Its Normalization | medium | Deep Learning, Computer Vision, Quantization | fuse(kernel: array, offset: array, mean: array, variance: array, gamma: array, beta: array, eps: float, x: array) -> tuple(array, array, array)
After training, batch normalization only multiplies and adds fixed numbers. The convolution before it can do that itself, and the layer is saved.

`kernel` has the shape `(outputs, inputs, height, width)`, and all others a number for each output. The normalization computes `gamma · (z − mean) / √(variance + eps) + beta`.

Return the new kernel, the new offset, and the output of the new convolution alone for the image `x` with the shape `(inputs, height, width)`, without padding. As usual in networks, the kernel isn't flipped.
--- notes
With `f = gamma / √(variance + eps)`: the kernel becomes `f · kernel`, and the offset `f · (offset − mean) + beta`. This is done before a model is quantized or put on a phone. RepVGG goes further and merges three parallel branches into a single convolution.
--- paper
[RepVGG: Making VGG-style ConvNets Great Again](https://arxiv.org/abs/2101.03697) (2021)
--- numpy
def fuse(kernel, offset, mean, variance, gamma, beta, eps, x):
    f = gamma / np.sqrt(variance + eps)
    kernel, offset = kernel * f[:, None, None, None], f * (offset - mean) + beta
    windows = np.lib.stride_tricks.sliding_window_view(x, kernel.shape[2:], axis=(1, 2))
    return kernel, offset, np.einsum("oiab,ircab->orc", kernel, windows) + offset[:, None, None]
--- torch
def fuse(kernel, offset, mean, variance, gamma, beta, eps, x):
    def layer(x, kernel=kernel, offset=offset):
        return F.batch_norm(F.conv2d(x, kernel, offset), mean, variance, gamma, beta, eps=eps)
    # What it does with zeros is the offset, and what it adds for each single input the kernel
    outputs, inputs, h, w = kernel.shape
    new_offset = layer(torch.zeros(1, inputs, h, w))[0, :, 0, 0]
    probes = torch.eye(inputs * h * w).view(-1, inputs, h, w)
    new_kernel = (layer(probes)[:, :, 0, 0] - new_offset).T.reshape(kernel.shape)
    return new_kernel, new_offset, layer(x[None])[0]
--- tests
[[[[2]]]], [1], [1], [4], [3], [5], 0.0, [[[1, 2]]]
[[[[1, 1]]], [[[0, 1]]]], [0, 0], [1, 2], [1, 1], [1, 2], [0, 1], 0.0, [[[1, 2, 3]]]
n(4, 3, 3, 3), n(4), n(4), u(0.1, 2, 4), n(4), n(4), 0.00001, n(3, 6, 7)
n(6, 2, 1, 5), n(6), n(6), u(0.1, 3, 6), n(6), n(6), 0.001, n(2, 4, 9)
=== How Sure Is the Network? | medium | Deep Learning, Uncertainty | uncertainty(logits: array) -> tuple(array, array, array)
Ask the same network several times with dropout turned on, or ask several networks. `logits` has the shape `(models, examples, classes)`.

With the softmax of each, return for each example

- the total uncertainty: the entropy of the mean probabilities,
- the part from the data: the mean of the entropies of all models,
- the part from the model: the difference of both.

Use natural logarithms.
--- paper
[Dropout as a Bayesian Approximation: Representing Model Uncertainty in Deep Learning](https://arxiv.org/abs/1506.02142) (2015)
--- notes
If every model says "50 to 50", the example itself is unclear, and more data won't help. If each is sure of something else, nobody has seen anything like it: that is where a label is worth the most. The difference is the mutual information between the answer and the model, and never negative.
--- numpy
def uncertainty(logits):
    p = np.exp(logits - logits.max(axis=2, keepdims=True))
    p /= p.sum(axis=2, keepdims=True)
    entropy = lambda p: -(p * np.log(p)).sum(axis=-1)
    total, data = entropy(p.mean(axis=0)), entropy(p).mean(axis=0)
    return total, data, total - data
--- torch
def uncertainty(logits):
    log = logits.log_softmax(2)
    mean = log.logsumexp(0) - math.log(len(logits))
    model = F.kl_div(mean.expand_as(log), log, log_target=True, reduction="none").sum(2).mean(0)
    total = torch.distributions.Categorical(logits=mean).entropy()
    return total, total - model, model
--- tests
[[[0, 0]], [[0, 0]]]
[[[3, 0], [1, 0]], [[0, 3], [1, 0]]]
n(5, 6, 4)
(3 * np.array(n(10, 8, 5))).round(2).tolist()
=== Honest Probabilities by Temperature | medium | Deep Learning, Uncertainty, Optimization | fit_temperature(logits: array, labels: ints, rounds: int) -> tuple(float, float, float)
Modern networks are too sure of themselves. A single number, fitted on data that wasn't used for training, helps: divide all logits by the temperature `T`.

With `a = 1 / T`, the mean cross-entropy of `a · logits` has a single lowest point. Begin with `a = 1`, and take `rounds` steps of Newton's method, `a ← a − L' / L''`. With the probabilities `p = softmax(a · z)`:

```math
L' = \frac{1}{n} \sum_i \left( \sum_c p_{ic} z_{ic} - z_{i, y_i} \right)
\qquad
L'' = \frac{1}{n} \sum_i \left( \sum_c p_{ic} z_{ic}^2 - \Big( \sum_c p_{ic} z_{ic} \Big)^2 \right)
```

Return `T`, and the loss before and after.
--- paper
[On Calibration of Modern Neural Networks](https://arxiv.org/abs/1706.04599) (2017)
--- notes
The order of the classes doesn't change, so the accuracy stays exactly the same. The derivatives are a mean and a variance of the logits under the model's own probabilities. The loss is convex in `a`, but not in `T`, which is why we look for `a`.
--- numpy
def fit_temperature(logits, labels, rounds):
    rows, a = np.arange(len(labels)), 1.0
    def softmax(z):
        p = np.exp(z - z.max(axis=1, keepdims=True))
        return p / p.sum(axis=1, keepdims=True)
    loss = lambda a: -np.log(softmax(a * logits)[rows, labels]).mean()
    for _ in range(rounds):
        p = softmax(a * logits)
        mean = (p * logits).sum(axis=1)
        a -= (mean - logits[rows, labels]).mean() / ((p * logits ** 2).sum(axis=1) - mean ** 2).mean()
    return 1 / a, loss(1.0), loss(a)
--- torch
def fit_temperature(logits, labels, rounds):
    loss = lambda a: F.cross_entropy(a * logits, labels)
    slope = torch.func.grad(loss)
    a = torch.ones(())
    for _ in range(rounds):
        a = a - slope(a) / torch.func.grad(slope)(a)
    return 1 / a, loss(torch.ones(())), loss(a)
--- tests
[[2, 0], [2, 0], [2, 0]], [0, 0, 1], 1
[[1, 0], [0, 2], [1, 0]], [0, 1, 1], 3
n(40, 3), [int(np.argmax(r)) if j % 3 else j % 2 for j, r in enumerate(np.random.RandomState(1).randn(40, 3))], 4
(lambda z: [z.round(2).tolist(), [int(r.argmax()) if j % 4 else j % 5 for j, r in enumerate(z)]])(1.5 * np.array(n(80, 5)))[0], [j % 5 for j in range(80)], 1
=== Start as the Identity | medium | Deep Learning, Normalization | layer_scale(x: array, weights: arrays, scales: array, target: array) -> tuple(array, array)
Very deep networks are easier to train if each block does nothing at first. Each block computes

```math
x \leftarrow x + \lambda_l \odot \tanh(x \, W_l)
```

where `λ_l`, row `l` of `scales`, has a number for each column. All of them begin with 0 or a tiny value.

Return the output, and the gradients of `½ Σ (output − target)²` with respect to `scales`.
--- paper
[Going deeper with Image Transformers](https://arxiv.org/abs/2103.17239) (2021)
--- notes
With all `λ` at 0, the output is the input, and the gradient reaches every block without any loss. The weights get no gradient in the first step, but the `λ` do. ReZero does the same with one number for each block, and some models don't need normalization any more.
--- numpy
def layer_scale(x, weights, scales, target):
    inputs, branches = [], []
    for w, s in zip(weights, scales):
        inputs.append(x)
        branches.append(np.tanh(x @ w))
        x = x + s * branches[-1]
    back, gradients = x - target, []
    for w, s, h in zip(weights[::-1], scales[::-1], branches[::-1]):
        gradients.append((back * h).sum(axis=0))
        back = back + (back * s * (1 - h ** 2)) @ w.T
    return x, gradients[::-1]
--- torch
def layer_scale(x, weights, scales, target):
    def forward(scales):
        y = x
        for w, s in zip(weights, scales): y = torch.addcmul(y, s, (y @ w).tanh())
        return y
    return forward(scales), torch.func.grad(lambda s: (forward(s) - target).square().sum() / 2)(scales)
--- tests
[[1, 0]], [[[1, 0], [0, 1]]], [[0, 0]], [[0, 0]]
[[1], [2]], [[[1]], [[0.5]]], [[1], [0]], [[0], [1]]
n(5, 4), [n(4, 4) for _ in range(3)], (0.1 * np.array(n(3, 4))).round(3).tolist(), n(5, 4)
n(8, 6), [n(6, 6) for _ in range(8)], (0.3 * np.array(n(8, 6))).round(3).tolist(), n(8, 6)
=== Pixels From Channels | medium | Deep Learning, Computer Vision | pixel_shuffle(x: array, r: int) -> tuple(array, array)
Make an image larger without inventing numbers. A network computes `r²` times as many channels, and these become the new pixels.

`x` has the shape `(channels · r², height, width)`. In the result, with the shape `(channels, height · r, width · r)`, the pixel `(c, y · r + i, x · r + j)` is channel `c · r² + i · r + j` of the pixel `(y, x)`.

Return it, and also the way back: `x` seen as a large image with `channels · r²` channels, where each `r` × `r` square becomes `r²` channels in the same order. `height` and `width` are multiples of `r`.
--- paper
[Real-Time Single Image and Video Super-Resolution Using an Efficient Sub-Pixel Convolutional Neural Network](https://arxiv.org/abs/1609.05158) (2016)
--- notes
Reshape to `(c, r, r, h, w)`, move the axes to `(c, h, r, w, r)`, and reshape again. Unlike a transposed convolution, it makes no checkerboard patterns from overlaps, and all of the work happens in the small image. The way back is how some networks make images smaller without losing anything.
--- numpy
def pixel_shuffle(x, r):
    c, h, w = x.shape
    large = x.reshape(c // r ** 2, r, r, h, w).transpose(0, 3, 1, 4, 2).reshape(c // r ** 2, h * r, w * r)
    small = x.reshape(c, h // r, r, w // r, r).transpose(0, 2, 4, 1, 3).reshape(c * r ** 2, h // r, w // r)
    return large, small
--- torch
def pixel_shuffle(x, r):
    return F.pixel_shuffle(x, r), F.pixel_unshuffle(x, r)
--- tests
[[[1, 2], [3, 4]], [[5, 6], [7, 8]], [[9, 10], [11, 12]], [[13, 14], [15, 16]]], 2
[[[1, 2], [3, 4]]], 1
n(8, 4, 6), 2
n(18, 3, 6), 3
=== Shuffle Between Groups | medium | Deep Learning, Computer Vision | group_shuffle(x: array, kernels: arrays) -> tuple(array, float)
A convolution in groups is cheap: each group of channels only looks at itself. But then the groups never talk to each other, so mix them afterwards.

`x` has the shape `(channels, height, width)`. There are `g` groups of neighboring channels, all of the same size, and group `k` has the kernel `kernels[k]` with the shape `(outputs, channels / g, 3, 3)`. Use a padding of 1 with zeros. Put the outputs of all groups together, `g · outputs` channels, and shuffle: first the first channel of every group, then the second of every group, and so on.

Return the result, and how many times fewer weights this has than one convolution without groups, with the same number of channels.
--- paper
[ShuffleNet: An Extremely Efficient Convolutional Neural Network for Mobile Devices](https://arxiv.org/abs/1707.01083) (2017)
--- notes
The shuffle is three steps: reshape to `(g, outputs, …)`, swap the first two axes, and flatten. After two such layers, every output has seen every input. With as many groups as channels, this is a depthwise convolution.
--- numpy
def group_shuffle(x, kernels):
    parts, padded = np.split(x, len(kernels)), []
    for part, kernel in zip(parts, kernels):
        windows = np.lib.stride_tricks.sliding_window_view(np.pad(part, ((0, 0), (1, 1), (1, 1))), (3, 3), axis=(1, 2))
        padded.append(np.einsum("oiab,ircab->orc", kernel, windows))
    y = np.stack(padded, axis=1).reshape(-1, *x.shape[1:])
    return y, len(y) * len(x) * 9 / sum(kernel.size for kernel in kernels)
--- torch
def group_shuffle(x, kernels):
    g = len(kernels)
    y = F.conv2d(x, torch.cat(kernels), padding=1, groups=g)
    return F.channel_shuffle(y[None], g)[0], g
--- tests
[[[1, 2]], [[3, 4]]], [[[[[0, 0, 0], [0, 1, 0], [0, 0, 0]]], [[[0, 0, 0], [0, 2, 0], [0, 0, 0]]]], [[[[0, 0, 0], [0, 1, 0], [0, 0, 0]]], [[[0, 0, 0], [0, 3, 0], [0, 0, 0]]]]]
[[[1]], [[2]]], [[[[[1, 1, 1], [1, 1, 1], [1, 1, 1]], [[0, 0, 0], [0, 2, 0], [0, 0, 0]]]]]
n(6, 5, 4), [n(4, 2, 3, 3) for _ in range(3)]
n(8, 6, 6), [n(2, 2, 3, 3) for _ in range(4)]
=== Wide in the Middle | hard | Deep Learning, Computer Vision | inverted_residual(x: array, expand: array, depthwise: array, reduce: array, stride: int) -> tuple(array, int)
Networks for phones do the expensive thing only where it is cheap. `x` has the shape `(channels, height, width)`:

1. **Expand:** a 1 × 1 convolution with the matrix `expand`, of the shape `(wide, channels)`, then `relu6`, which limits numbers to the range from 0 to 6.
2. **Filter:** each of the `wide` channels with its own 3 × 3 filter from `depthwise`, with padding 1 and the given stride, then `relu6`.
3. **Reduce:** a 1 × 1 convolution with `reduce`, of the shape `(outputs, wide)`, without an activation.

If the stride is 1 and there are as many outputs as channels, add `x`. Return the result, and the number of multiplications: for each step the outputs' height times width times the number of weights.
--- paper
[MobileNetV2: Inverted Residuals and Linear Bottlenecks](https://arxiv.org/abs/1801.04381) (2018)
--- notes
Usual blocks are narrow in the middle, and this one is wide, since a filter for each single channel costs little. The last step has no ReLU: with few channels, it would destroy too much. The way around connects the narrow ends, which saves memory.
--- numpy
def inverted_residual(x, expand, depthwise, reduce, stride):
    relu6 = lambda a: np.clip(a, 0, 6)
    y = relu6(np.einsum("wc,chx->whx", expand, x))
    work = expand.size * x[0].size
    windows = np.lib.stride_tricks.sliding_window_view(np.pad(y, ((0, 0), (1, 1), (1, 1))), (3, 3), axis=(1, 2))[:, ::stride, ::stride]
    y = relu6(np.einsum("whxab,wab->whx", windows, depthwise))
    work += (depthwise.size + reduce.size) * y[0].size
    y = np.einsum("ow,whx->ohx", reduce, y)
    return y + x if stride == 1 and y.shape == x.shape else y, work
--- torch
def inverted_residual(x, expand, depthwise, reduce, stride):
    convolutions = [(expand[:, :, None, None], {}), (depthwise[:, None], {"padding": 1, "stride": stride, "groups": len(depthwise)}), (reduce[:, :, None, None], {})]
    y, work = x[None], 0
    for n, (kernel, options) in enumerate(convolutions):
        y = F.conv2d(y, kernel, **options)
        work += kernel.numel() * y.shape[2] * y.shape[3]
        if n < 2: y = F.relu6(y)
    return y[0] + (x if stride == 1 and len(reduce) == len(x) else 0), work
--- tests
[[[1, 2]]], [[1], [4]], [[[0, 0, 0], [0, 1, 0], [0, 0, 0]], [[0, 0, 0], [0, 1, 1], [0, 0, 0]]], [[1, 0.5]], 1
[[[1, 2], [3, 4]]], [[1]], [[[0, 0, 0], [0, 1, 0], [0, 1, 0]]], [[1], [2]], 2
n(3, 6, 6), n(12, 3), n(12, 3, 3), n(3, 12), 1
n(4, 7, 5), n(8, 4), n(8, 3, 3), n(6, 8), 2
=== Pyramid of Features | medium | Deep Learning, Computer Vision | feature_pyramid(levels: arrays, sides: arrays) -> arrays
Small objects need fine pictures, and knowing what they are needs deep layers, whose pictures are coarse. Bring both together.

`levels` are the outputs of a network from fine to coarse, each with the shape `(channels, height, width)`, where the next one has half the height and width. `sides[i]` is a matrix with the shape `(size, channels of level i)`, a 1 × 1 convolution that gives all levels the same number of channels.

Begin with the coarsest level: `p = side · level`. Going to finer ones, `p` is the level's own `side · level` plus the `p` before, with each pixel repeated twice in both directions. Return all `p` in the order of `levels`.
--- paper
[Feature Pyramid Networks for Object Detection](https://arxiv.org/abs/1612.03144) (2016)
--- notes
Large objects are then found in the coarse levels and small ones in the fine levels, all with the same small network. The real one adds a 3 × 3 convolution to each level, against the edges from repeating. A U-Net is built in the same way, but puts the channels next to each other instead of adding them.
--- numpy
def feature_pyramid(levels, sides):
    result = []
    for level, side in zip(levels[::-1], sides[::-1]):
        p = np.einsum("oc,chw->ohw", side, level)
        if result: p += result[-1].repeat(2, axis=1).repeat(2, axis=2)
        result.append(p)
    return result[::-1]
--- torch
def feature_pyramid(levels, sides):
    own = [F.conv2d(level[None], side[:, :, None, None]) for level, side in zip(levels, sides)]
    # Every level is the sum of itself and all coarser ones, made as large as itself
    return [sum(F.interpolate(p, size=own[i].shape[2:], mode="nearest") for p in own[i:])[0] for i in range(len(own))]
--- tests
[[[[1, 2], [3, 4]]], [[[10]]]], [[[1]], [[2]]]
[[[[1, 0], [0, 1]], [[1, 1], [1, 1]]], [[[5]]]], [[[1, 1]], [[1]]]
[n(3, 8, 8), n(5, 4, 4), n(6, 2, 2)], [n(4, 3), n(4, 5), n(4, 6)]
[n(2, 16, 8), n(4, 8, 4), n(4, 4, 2), n(8, 2, 1)], [n(3, 2), n(3, 4), n(3, 4), n(3, 8)]
=== Mask by Shape and by Place | hard | Deep Learning, Computer Vision, Attention | cbam(x: array, w1: array, w2: array, kernel: array) -> tuple(array, array, array)
Tell a network what to look at, and where. `x` has the shape `(channels, height, width)`.

1. **What:** for each channel, take the mean and the largest number over all pixels. Send both vectors `v` through the same small network, `relu(v · w1) · w2`, add up the two results, and apply the sigmoid. Multiply each channel with its number.
2. **Where:** for each pixel of the new `x`, take the mean and the largest number over all channels: an image with two channels, in this order. Filter it with `kernel`, which has the shape `(2, k, k)` with `k` odd, padding `k // 2` with zeros and one output, and apply the sigmoid. Multiply each pixel with its number.

Return the result, the channel numbers and the picture of the pixel numbers.
--- paper
[CBAM: Convolutional Block Attention Module](https://arxiv.org/abs/1807.06521) (2018)
--- notes
Squeeze and excitation is only the first half, with only the mean. The mean says how much there is of something, and the maximum that it is there at all. Both parts add very few weights, and the picture of the second one shows what the network looks at.
--- numpy
def cbam(x, w1, w2, kernel):
    sigmoid = lambda a: 1 / (1 + np.exp(-a))
    network = lambda v: np.maximum(v @ w1, 0) @ w2
    what = sigmoid(network(x.mean(axis=(1, 2))) + network(x.max(axis=(1, 2))))
    x = x * what[:, None, None]
    half = kernel.shape[1] // 2
    image = np.pad(np.stack([x.mean(axis=0), x.max(axis=0)]), ((0, 0), (half, half), (half, half)))
    where = sigmoid(np.einsum("cab,chwab->hw", kernel, np.lib.stride_tricks.sliding_window_view(image, kernel.shape[1:], axis=(1, 2))))
    return x * where, what, where
--- torch
def cbam(x, w1, w2, kernel):
    flat = x.flatten(1)
    both = torch.stack([flat.mean(1), flat.amax(1)])
    what = ((both @ w1).relu() @ w2).sum(0).sigmoid()
    x = torch.einsum("chw,c->chw", x, what)
    image = torch.cat([x.mean(0, keepdim=True), x.amax(0, keepdim=True)])
    where = F.conv2d(image[None], kernel[None], padding="same")[0, 0].sigmoid()
    return x * where, what, where
--- tests
[[[1, 3]], [[0, 0]]], [[1], [1]], [[0, 1]], [[[0]], [[1]]]
[[[1, 2], [3, 4]]], [[1]], [[-1]], [[[1]], [[0]]]
n(6, 5, 5), n(6, 2), n(2, 6), n(2, 3, 3)
n(8, 7, 9), n(8, 3), n(3, 8), n(2, 7, 7)
=== Teach With the Right Word or Its Own? | medium | Deep Learning, Natural Language Processing | scheduled_sampling(start: int, targets: ints, embeddings: array, w: array, u: array, out: array, chances: array, share: float) -> tuple(float, ints)
A network that writes text sees the right words in training, but later only its own. So sometimes give it its own word already in training.

Begin with the state `h = 0` and the word `start`. In each step `t`:

1. `h = tanh(embeddings[word] · w + h · u)`, and the logits are `h · out`.
2. The loss is the cross-entropy with `targets[t]`.
3. The next word is `targets[t]` if `chances[t] < share`, and otherwise the word with the highest logit.

Return the mean loss, and the words that went in.
--- paper
[Scheduled Sampling for Sequence Prediction with Recurrent Neural Networks](https://arxiv.org/abs/1506.03099) (2015)
--- notes
With `share = 1` this is teacher forcing, the usual way: fast to learn, but a single mistake later leads to a place it has never seen. The share falls slowly during training. Transformers rarely use it, since they need all inputs at once to train in parallel.
--- numpy
def scheduled_sampling(start, targets, embeddings, w, u, out, chances, share):
    h, word, loss, words = np.zeros(len(u)), start, 0, []
    for target, chance in zip(targets, chances):
        words.append(word)
        h = np.tanh(embeddings[word] @ w + h @ u)
        z = h @ out
        loss += np.log(np.exp(z - z[target]).sum())
        word = target if chance < share else z.argmax()
    return loss / len(targets), words
--- torch
def scheduled_sampling(start, targets, embeddings, w, u, out, chances, share):
    cell = nn.RNNCell(w.shape[0], w.shape[1], bias=False)
    cell.weight_ih, cell.weight_hh = nn.Parameter(w.T), nn.Parameter(u.T)
    h, words, logits = torch.zeros(1, len(u)), [torch.tensor(start)], []
    for target, own in zip(targets, chances >= share):
        h = cell(embeddings[words[-1]][None], h)
        logits.append(h[0] @ out)
        words.append(logits[-1].argmax() if own else target)
    return F.cross_entropy(torch.stack(logits), targets).detach(), words[:-1]
--- tests
0, [1, 0], [[1, 0], [0, 1]], [[1, 0], [0, 1]], [[0, 0], [0, 0]], [[1, 0], [0, 1]], [0.2, 0.9], 0.5
1, [1], [[1], [2]], [[1]], [[1]], [[1, -1]], [0.5], 1.0
2, i(0, 5, 8), n(5, 3), n(3, 4), n(4, 4), n(4, 5), u(0, 1, 8), 0.5
0, i(0, 9, 20), n(9, 6), n(6, 7), n(7, 7), n(7, 9), u(0, 1, 20), 0.3
