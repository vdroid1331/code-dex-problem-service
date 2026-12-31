=== GELU Activation | easy | Deep Learning | gelu(x: array, approximate: bool) -> array
GELU multiplies its input by the probability that a standard normal variable is smaller than it:

```math
\text{GELU}(x) = x \cdot \tfrac{1}{2}\left(1 + \text{erf}\left(\tfrac{x}{\sqrt{2}}\right)\right)
```

If `approximate` is true, use the version that GPT-2 has instead:

```math
\tfrac{1}{2} x \left(1 + \tanh\left(\sqrt{\tfrac{2}{\pi}}\,(x + 0.044715\,x^3)\right)\right)
```

`x` can have any shape.
--- paper
[Gaussian Error Linear Units](https://arxiv.org/abs/1606.08415) (2016)
--- notes
NumPy has no `erf`, but `math.erf` with `np.vectorize` does it. Unlike ReLU, GELU is smooth and slightly negative for small negative inputs, so neurons there still learn.
--- numpy
def gelu(x, approximate):
    if approximate:
        return 0.5 * x * (1 + np.tanh(np.sqrt(2 / np.pi) * (x + 0.044715 * x ** 3)))
    return 0.5 * x * (1 + np.vectorize(math.erf)(x / np.sqrt(2)))
--- torch
def gelu(x, approximate):
    return F.gelu(x, approximate="tanh" if approximate else "none")
--- tests
[-1, 0, 1], false
[-1, 0, 1], true
n(4, 5), false
n(2, 3, 4), true
u(-8, 8, 30), false
=== Softmax Without Overflow | easy | Deep Learning | softmax(x: array) -> array
Turn each row of `x` into probabilities:

```math
p_i = \frac{e^{x_i}}{\sum_j e^{x_j}}
```

The numbers can be as large as 100,000 or as small as -100,000, and the result has to be right for them, too.
--- notes
Subtracting the same number from all inputs of a row changes nothing in the result. With the maximum subtracted, the largest exponent is 0, so nothing overflows, and what becomes 0 is really that small.
--- numpy
def softmax(x):
    e = np.exp(x - x.max(axis=1, keepdims=True))
    return e / e.sum(axis=1, keepdims=True)
--- torch
def softmax(x):
    return x.softmax(dim=1)
--- tests
[[0, 1, 2]]
[[1000, 1000], [0, 1]]
n(5, 6)
[[-100000, -100001, 100000], [-100000, -100000, -100001]]
u(-50, 50, 12, 8)
=== Cross-Entropy From Logits | medium | Deep Learning | cross_entropy(logits: array, targets: ints, ignore: int, smoothing: float) -> float
`logits` has shape `(n, classes)`, and `targets` has the right class of each row. Return the average of the loss, which is the negative logarithm of the softmax probability of the right class.

- Rows whose target is `ignore` don't count, also not for the average. At least one row counts.
- With a `smoothing` of ε, the target is no longer a single class: the right one gets `1 − ε`, and then ε is shared equally by all classes, including the right one.

Logits can be very large.
--- paper
[Rethinking the Inception Architecture for Computer Vision](https://arxiv.org/abs/1512.00567) (2015), which introduced label smoothing
--- notes
Compute the logarithm of the softmax directly: `x − max − log Σ exp(x − max)`. Taking the logarithm of a probability that was rounded to 0 gives infinity. The smoothed loss is `(1 − ε)` times the usual one plus ε times the average of `−log p` over all classes.
--- numpy
def cross_entropy(logits, targets, ignore, smoothing):
    keep = targets != ignore
    logits, targets = logits[keep], targets[keep]
    logits = logits - logits.max(1, keepdims=True)
    log_p = logits - np.log(np.exp(logits).sum(1, keepdims=True))
    right = -log_p[np.arange(len(targets)), targets]
    return float(((1 - smoothing) * right - smoothing * log_p.mean(1)).mean())
--- torch
def cross_entropy(logits, targets, ignore, smoothing):
    return F.cross_entropy(logits, targets, ignore_index=ignore, label_smoothing=smoothing)
--- tests
[[2, 1, 0], [0, 0, 0]], [0, 2], -100, 0.0
[[2, 1, 0], [0, 0, 0]], [0, -100], -100, 0.1
n(8, 5), [0, 4, -100, 2, 1, -100, 3, 3], -100, 0.0
[[1000, 0], [0, 1000]], [1, 1], -1, 0.0
n(20, 10), i(0, 10, 20), 3, 0.2
=== Binary Cross-Entropy With Logits | easy | Deep Learning | bce_with_logits(logits: array, targets: array, positive_weight: float) -> float
For a logit `x` and a target `y` between 0 and 1, the loss is

```math
-\left(w\, y \ln \sigma(x) + (1 - y) \ln(1 - \sigma(x))\right)
```

where σ is the sigmoid and `w` is `positive_weight`. Return the average over all values. It has to be right for logits like 1000 and -1000, too.
--- notes
Use `ln σ(x) = −softplus(−x)` and `ln(1 − σ(x)) = −softplus(x)`. `np.logaddexp(0, x)` is the softplus `ln(1 + eˣ)`, and never overflows. A larger weight makes missing a rare positive sample more expensive.
--- numpy
def bce_with_logits(logits, targets, positive_weight):
    loss = positive_weight * targets * np.logaddexp(0, -logits) + (1 - targets) * np.logaddexp(0, logits)
    return float(loss.mean())
--- torch
def bce_with_logits(logits, targets, positive_weight):
    return F.binary_cross_entropy_with_logits(logits, targets, pos_weight=torch.tensor(positive_weight))
--- tests
[0, 2], [1, 1], 1.0
[1000, -1000], [0, 0], 1.0
n(10), u(0, 1, 10), 1.0
n(6, 3), [[1, 0, 1], [0, 0, 1], [1, 1, 1], [0, 0, 0], [1, 0, 0], [0, 1, 0]], 3.5
[-1000, 5], [1, 0], 2.0
=== Focal Loss | medium | Deep Learning, Computer Vision | focal_loss(logits: array, targets: ints, alpha: float, gamma: float) -> float
An object detector sees far more background than objects. The focal loss makes samples that are already easy count less. With `p` as the sigmoid of the logit and targets 0 or 1:

```math
p_t = \begin{cases} p & y = 1 \\ 1 - p & y = 0 \end{cases} \qquad
FL = -\alpha_t\,(1 - p_t)^\gamma \ln p_t
```

`alpha_t` is `alpha` for the target 1 and `1 − alpha` for 0. Return the average. Logits are between -30 and 30.
--- paper
[Focal Loss for Dense Object Detection](https://arxiv.org/abs/1708.02002) (2017)
--- notes
`s = 2y − 1` turns the target into a sign, and `p_t` is `sigmoid(s · x)`. Its logarithm is `−softplus(−s · x)`. With `gamma = 0` this is the weighted cross-entropy. With 2, a sample with `p_t = 0.9` counts 100 times less.
--- numpy
def focal_loss(logits, targets, alpha, gamma):
    x = logits * (2 * targets - 1)
    miss = 1 / (1 + np.exp(x))
    weight = np.where(targets == 1, alpha, 1 - alpha)
    return float((weight * miss ** gamma * np.logaddexp(0, -x)).mean())
--- torch
def focal_loss(logits, targets, alpha, gamma):
    y = targets.double()
    loss = F.binary_cross_entropy_with_logits(logits, y, reduction="none")
    return ((alpha * y + (1 - alpha) * (1 - y)) * (1 - torch.exp(-loss)) ** gamma * loss).mean()
--- tests
[2, -2], [1, 1], 0.25, 2.0
[0], [0], 0.25, 0.0
n(12), i(0, 2, 12), 0.25, 2.0
[10, -9], [0, 1], 0.5, 1.0
u(-15, 15, 50), i(0, 2, 50), 0.75, 1.5
=== Huber Loss | easy | Deep Learning, Optimization | huber_loss(predicted: array, target: array, delta: float) -> float
For a difference `d` between prediction and target, the loss is `½ d²` if `|d| <= delta`, and `delta · (|d| − ½ delta)` otherwise. Return the average.
--- notes
Close to the target it is smooth like the squared error. Far away it grows only linearly, so a few wild values don't dominate the training. Both parts have the same value and slope where they meet. Deep Q-learning uses it.
--- numpy
def huber_loss(predicted, target, delta):
    d = np.abs(predicted - target)
    return float(np.where(d <= delta, 0.5 * d ** 2, delta * (d - 0.5 * delta)).mean())
--- torch
def huber_loss(predicted, target, delta):
    return F.huber_loss(predicted, target, delta=delta)
--- tests
[1, 5], [1.5, 2], 1.0
[0, 2], [0, 0], 2.0
n(10), n(10), 0.5
n(4, 4), n(4, 4), 1.0
u(-20, 20, 40), u(-20, 20, 40), 3.0
=== Triplet Loss With Hard Negatives | medium | Deep Learning, Computer Vision | triplet_loss(embeddings: array, labels: ints, margin: float) -> float
Faces of the same person should be close to each other, and those of others far away. Each row of `embeddings` is an anchor once. For it, take

- the farthest row with the same label, and
- the nearest row with another label.

The loss of the anchor is `max(0, farthest − nearest + margin)`, with Euclidean distances. Return the average. Each label is there at least twice, and there are at least two different ones.
--- paper
[In Defense of the Triplet Loss for Person Re-Identification](https://arxiv.org/abs/1703.07737) (2017)
--- notes
Most random triplets are already right and teach nothing, so the hardest ones within the batch are chosen. With the matrix of all distances, mask out the rows with other labels for the maximum, and those with the same label for the minimum.
--- numpy
def triplet_loss(embeddings, labels, margin):
    distance = np.sqrt(((embeddings[:, None] - embeddings[None]) ** 2).sum(-1))
    same = labels[:, None] == labels[None]
    farthest = np.where(same, distance, -np.inf).max(1)
    nearest = np.where(same, np.inf, distance).min(1)
    return float(np.maximum(0, farthest - nearest + margin).mean())
--- torch
def triplet_loss(embeddings, labels, margin):
    losses = []
    for anchor, label in zip(embeddings, labels):
        distance = (embeddings - anchor).norm(dim=1)
        losses.append(F.relu(distance[labels == label].max() - distance[labels != label].min() + margin))
    return torch.stack(losses).mean()
--- tests
[[0], [1], [3], [5]], [0, 0, 1, 1], 0.5
[[0, 0], [0, 1], [9, 9], [9, 8]], [1, 1, 2, 2], 1.0
n(10, 4), [0, 1, 2, 0, 1, 2, 0, 1, 2, 2], 0.3
n(6, 2), [0, 0, 0, 1, 1, 1], 0.0
n(30, 8), [0, 1, 2, 3, 4] * 6, 0.2
=== Dice Loss | easy | Deep Learning, Computer Vision | dice_loss(predicted: array, target: array, smooth: float) -> float
Both inputs have shape `(n, height, width)`: probabilities of a mask for `n` images, and the right masks of 0 and 1. For each image,

```math
D = \frac{2 \sum p\,t + s}{\sum p + \sum t + s}
```

where `s` is `smooth`. Return the average of `1 − D` over the images.
--- paper
[V-Net: Fully Convolutional Neural Networks for Volumetric Medical Image Segmentation](https://arxiv.org/abs/1606.04797) (2016)
--- notes
It measures the overlap directly, so a small tumor in a large image counts as much as a big one. With the cross-entropy of each pixel, predicting only background would already look good. The smoothing term defines the loss for empty masks.
--- numpy
def dice_loss(predicted, target, smooth):
    overlap = (predicted * target).sum((1, 2))
    total = predicted.sum((1, 2)) + target.sum((1, 2))
    return float((1 - (2 * overlap + smooth) / (total + smooth)).mean())
--- torch
def dice_loss(predicted, target, smooth):
    p, t = predicted.flatten(1), target.flatten(1)
    dice = (2 * torch.einsum("ni,ni->n", p, t) + smooth) / (p.sum(1) + t.sum(1) + smooth)
    return 1 - dice.mean()
--- tests
[[[1, 0], [0.5, 0]]], [[[1, 0], [1, 0]]], 1.0
[[[0, 0]]], [[[0, 0]]], 1.0
u(0, 1, 2, 4, 4), [[[float(v) for v in i(0, 2, 4)] for _ in range(4)] for _ in range(2)], 0.5
u(0, 1, 1, 3, 5), [[[0.0] * 5] * 3], 0.1
u(0, 1, 5, 6, 6), [[[float(v) for v in i(0, 2, 6)] for _ in range(6)] for _ in range(5)], 1.0
=== Backpropagation Through Two Layers | medium | Deep Learning | gradients(x: array, y: ints, w1: array, b1: array, w2: array, b2: array) -> tuple(array, array, array, array)
A network classifies the rows of `x`:

```math
h = \text{ReLU}(x W_1 + b_1) \qquad \text{logits} = h W_2 + b_2
```

The loss is the average cross-entropy of the softmax of the logits, with the right classes `y`. Return the gradients of the loss for `w1`, `b1`, `w2` and `b2`. In PyTorch, try it without autograd.

ReLU has the derivative 0 at 0.
--- notes
Go backwards. For the logits, the gradient is `(softmax − one-hot) / n`. Multiply it with `hᵀ` for `W₂`, and sum it over the rows for `b₂`. Passed on to `h`, it is `gradient · W₂ᵀ`, set to 0 wherever ReLU was off. Then the same again for the first layer.
--- numpy
def gradients(x, y, w1, b1, w2, b2):
    z = x @ w1 + b1
    h = np.maximum(z, 0)
    logits = h @ w2 + b2
    p = np.exp(logits - logits.max(1, keepdims=True))
    p /= p.sum(1, keepdims=True)
    p[np.arange(len(y)), y] -= 1
    d2 = p / len(y)
    d1 = d2 @ w2.T * (z > 0)
    return x.T @ d1, d1.sum(0), h.T @ d2, d2.sum(0)
--- torch
def gradients(x, y, w1, b1, w2, b2):
    weights = [w.requires_grad_() for w in (w1, b1, w2, b2)]
    loss = F.cross_entropy(F.relu(x @ w1 + b1) @ w2 + b2, y)
    return torch.autograd.grad(loss, weights)
--- tests
[[1, 2]], [0], [[1, -1], [0, 1]], [0, 0], [[1, 0], [0, 1]], [0, 0]
[[1], [-1]], [0, 1], [[1, 2]], [0, 0.5], [[1, 0], [1, -1]], [0, 0]
n(5, 3), i(0, 3, 5), n(3, 4), n(4), n(4, 3), n(3)
n(1, 2), [1], n(2, 2), n(2), n(2, 2), n(2)
n(16, 6), i(0, 4, 16), n(6, 8), n(8), n(8, 4), n(4)
=== Build an Autograd Engine | hard | Deep Learning, Graph | backward(values: list, operations: list) -> list
Write the heart of PyTorch for single numbers. The first nodes of a graph have the given `values`. Each operation adds another node and names earlier ones by their position:

- `["add", a, b]`, `["mul", a, b]`
- `["pow", a, exponent]`, where the exponent is a number and not a node
- `["exp", a]`, `["tanh", a]`, `["relu", a]`

Return the derivative of the last node with respect to each of the first `values`. A node can be used several times, or not at all. ReLU has the derivative 0 at 0.
--- notes
Compute all nodes forwards and keep them. The last node has the derivative 1. Go backwards, and add to each input the derivative of the node times the local one: the chain rule. Adding instead of setting is what makes nodes work that are used more than once, such as in `x · x`. Each operation only refers to earlier nodes, so the reverse order is already right.
--- numpy
def backward(values, operations):
    nodes = list(values)
    forward = {
        "add": lambda a, b: nodes[a] + nodes[b], "mul": lambda a, b: nodes[a] * nodes[b], "pow": lambda a, k: nodes[a] ** k,
        "exp": lambda a: math.exp(nodes[a]), "tanh": lambda a: math.tanh(nodes[a]), "relu": lambda a: max(nodes[a], 0.0),
    }
    for name, *inputs in operations:
        nodes.append(forward[name](*inputs))
    grads = [0.0] * (len(nodes) - 1) + [1.0]
    for position in range(len(nodes) - 1, len(values) - 1, -1):
        (name, a, *rest), out, grad = operations[position - len(values)], nodes[position], grads[position]
        if name == "add":
            grads[a] += grad
            grads[rest[0]] += grad
        elif name == "mul":
            grads[a] += grad * nodes[rest[0]]
            grads[rest[0]] += grad * nodes[a]
        elif name == "pow":
            grads[a] += grad * rest[0] * nodes[a] ** (rest[0] - 1)
        elif name == "exp":
            grads[a] += grad * out
        elif name == "tanh":
            grads[a] += grad * (1 - out ** 2)
        elif nodes[a] > 0:
            grads[a] += grad
    return grads[:len(values)]
--- torch
def backward(values, operations):
    leaves = [torch.tensor(float(value), requires_grad=True) for value in values]
    nodes = list(leaves)
    for name, a, *rest in operations:
        if name == "add": nodes.append(nodes[a] + nodes[rest[0]])
        elif name == "mul": nodes.append(nodes[a] * nodes[rest[0]])
        elif name == "pow": nodes.append(nodes[a] ** rest[0])
        else: nodes.append(getattr(torch, name)(nodes[a]))
    nodes[-1].backward()
    return [0.0 if leaf.grad is None else leaf.grad.item() for leaf in leaves]
--- tests
[2.0, 3.0], [["mul", 0, 1], ["add", 2, 0]]
[3.0], [["mul", 0, 0]]
[0.5, -1.0, 2.0], [["mul", 0, 1], ["add", 3, 2], ["tanh", 4], ["pow", 5, 3], ["exp", 6]]
[1.0, 2.0, 3.0], [["relu", 0], ["pow", 1, -1], ["mul", 3, 4]]
[-0.5, 0.3, 0.8, 1.2], [["mul", 0, 1], ["relu", 4], ["add", 5, 2], ["mul", 6, 6], ["tanh", 7], ["exp", 3], ["mul", 8, 9], ["add", 10, 0], ["mul", 11, 6]]
=== Momentum and Nesterov Momentum | easy | Deep Learning, Optimization | momentum(w: array, gradients: array, rate: float, beta: float, nesterov: bool) -> array
Row `t` of `gradients` is the gradient at step `t`. The velocity `v` starts at 0. In each step:

```math
v \leftarrow \beta v + g
```

Then subtract `rate · v` from the weights, or with `nesterov`, `rate · (g + β v)`, with the new `v`. Return the weights after all steps.
--- notes
The velocity is a sum of all gradients in which older ones count less. In a narrow valley, the parts that jump from side to side cancel out, and those along the valley add up. Nesterov looks ahead to where the velocity is going to lead.
--- numpy
def momentum(w, gradients, rate, beta, nesterov):
    w, v = w.copy(), np.zeros_like(w)
    for g in gradients:
        v = beta * v + g
        w -= rate * (g + beta * v if nesterov else v)
    return w
--- torch
def momentum(w, gradients, rate, beta, nesterov):
    w = w.requires_grad_()
    optimizer = torch.optim.SGD([w], lr=rate, momentum=beta, nesterov=nesterov)
    for g in gradients:
        w.grad = g
        optimizer.step()
    return w
--- tests
[1, 1], [[1, 0], [1, 0]], 0.1, 0.9, false
[1, 1], [[1, 0], [1, 0]], 0.1, 0.9, true
n(4), n(10, 4), 0.05, 0.9, false
n(3), n(1, 3), 0.1, 0.5, true
n(6), n(40, 6), 0.01, 0.99, true
=== AdaGrad and RMSProp | easy | Deep Learning, Optimization | adaptive(w: array, gradients: array, rate: float, decay: float) -> array
Both optimizers divide each step by how large the gradients of that weight were so far. `s` starts at 0, and row `t` of `gradients` is the gradient at step `t`.

- If `decay` is 1, this is AdaGrad: add `g²` to `s`.
- Otherwise it is RMSProp: `s = decay · s + (1 − decay) · g²`.

Then subtract `rate · g / (√s + 1e-8)` from the weights. Return them after all steps.
--- notes
Each weight gets its own learning rate, which helps with features that are rarely there. The sum of AdaGrad only grows, so it learns more and more slowly. RMSProp forgets old gradients instead. Adam is RMSProp with momentum.
--- numpy
def adaptive(w, gradients, rate, decay):
    w, s = w.copy(), np.zeros_like(w)
    for g in gradients:
        s = s + g ** 2 if decay == 1 else decay * s + (1 - decay) * g ** 2
        w -= rate * g / (np.sqrt(s) + 1e-8)
    return w
--- torch
def adaptive(w, gradients, rate, decay):
    w = w.requires_grad_()
    optimizer = torch.optim.Adagrad([w], lr=rate, eps=1e-8) if decay == 1 else torch.optim.RMSprop([w], lr=rate, alpha=decay, eps=1e-8)
    for g in gradients:
        w.grad = g
        optimizer.step()
    return w
--- tests
[1, 1], [[2, 0.1], [2, 0.1]], 0.1, 1
[1, 1], [[2, 0.1], [2, 0.1]], 0.1, 0.9
n(4), n(12, 4), 0.05, 1
n(4), n(12, 4), 0.01, 0.99
n(5), n(50, 5), 0.02, 0.5
=== Adam and AdamW | medium | Deep Learning, Optimization | adam(w: array, gradients: array, rate: float, beta1: float, beta2: float, decay: float) -> array
Write the AdamW optimizer. Row `t` of `gradients` is the gradient at step `t`, counted from 1. `m` and `v` start at 0. In each step:

```math
\begin{aligned}
w &\leftarrow w - \eta \lambda w \\
m &\leftarrow \beta_1 m + (1 - \beta_1)\,g \qquad v \leftarrow \beta_2 v + (1 - \beta_2)\,g^2 \\
w &\leftarrow w - \eta \, \frac{m / (1 - \beta_1^t)}{\sqrt{v / (1 - \beta_2^t)} + 10^{-8}}
\end{aligned}
```

η is `rate` and λ is `decay`. With `decay = 0` this is Adam. Return the weights after all steps.
--- paper
[Adam: A Method for Stochastic Optimization](https://arxiv.org/abs/1412.6980) (2014) and [Decoupled Weight Decay Regularization](https://arxiv.org/abs/1711.05101) (2017)
--- notes
`m` and `v` start at 0, so at first they are too small. Dividing by `1 − βᵗ` corrects that, and the first step has the size of the learning rate. AdamW shrinks the weights directly. If the decay were added to the gradient, dividing by `√v` would weaken it for weights with large gradients.
--- numpy
def adam(w, gradients, rate, beta1, beta2, decay):
    m, v = np.zeros_like(w), np.zeros_like(w)
    for t, g in enumerate(gradients, 1):
        w = w - rate * decay * w
        m = beta1 * m + (1 - beta1) * g
        v = beta2 * v + (1 - beta2) * g ** 2
        w = w - rate * (m / (1 - beta1 ** t)) / (np.sqrt(v / (1 - beta2 ** t)) + 1e-8)
    return w
--- torch
def adam(w, gradients, rate, beta1, beta2, decay):
    w = w.requires_grad_()
    optimizer = torch.optim.AdamW([w], lr=rate, betas=(beta1, beta2), eps=1e-8, weight_decay=decay)
    for g in gradients:
        w.grad = g
        optimizer.step()
    return w
--- tests
[1, -1], [[0.5, 3]], 0.1, 0.9, 0.999, 0.0
[1, -1], [[0.5, 3], [0.5, -3]], 0.1, 0.9, 0.999, 0.1
n(4), n(20, 4), 0.01, 0.9, 0.999, 0.0
n(3), n(15, 3), 0.05, 0.8, 0.95, 0.01
n(6), n(60, 6), 0.02, 0.9, 0.99, 0.5
=== Lion Optimizer | easy | Deep Learning, Optimization | lion(w: array, gradients: array, rate: float, beta1: float, beta2: float, decay: float) -> array
This optimizer was found by a program that searched through thousands of update rules. `m` starts at 0. In each step, with the gradient `g` from the next row of `gradients`:

```math
\begin{aligned}
u &= \text{sign}(\beta_1 m + (1 - \beta_1)\, g) \\
w &\leftarrow w - \eta\,(u + \lambda w) \\
m &\leftarrow \beta_2 m + (1 - \beta_2)\, g
\end{aligned}
```

η is `rate` and λ is `decay`. The sign of 0 is 0. Return the weights after all steps.
--- paper
[Symbolic Discovery of Optimization Algorithms](https://arxiv.org/abs/2302.06675) (2023)
--- notes
Every weight moves by the same amount in each step, whatever the size of its gradient. It keeps only one moving average instead of the two of Adam, which saves memory for large models. The order matters: the update uses the old `m`.
--- numpy
def lion(w, gradients, rate, beta1, beta2, decay):
    m = np.zeros_like(w)
    for g in gradients:
        w = w - rate * (np.sign(beta1 * m + (1 - beta1) * g) + decay * w)
        m = beta2 * m + (1 - beta2) * g
    return w
--- torch
def lion(w, gradients, rate, beta1, beta2, decay):
    m = torch.zeros_like(w)
    for g in gradients:
        update = m.lerp(g, 1 - beta1).sign()
        w = w.mul(1 - rate * decay).sub(update, alpha=rate)
        m.lerp_(g, 1 - beta2)
    return w
--- tests
[1, 1], [[5, -0.01]], 0.1, 0.9, 0.99, 0.0
[1, 1], [[5, 0], [-5, 0]], 0.1, 0.9, 0.99, 0.1
n(4), n(20, 4), 0.01, 0.9, 0.99, 0.0
n(3), n(10, 3), 0.1, 0.5, 0.5, 0.2
n(6), n(50, 6), 0.02, 0.95, 0.98, 0.05
=== Clip Gradients by Their Norm | easy | Deep Learning, Optimization | clip_gradients(gradients: arrays, limit: float) -> tuple(arrays, float)
`gradients` has one array for each layer. Their global norm is the root of the sum of the squares of all numbers in all arrays.

If it is larger than `limit`, multiply all arrays by the same factor so that the norm becomes `limit`. Return the arrays, and the norm from before.
--- paper
[On the difficulty of training Recurrent Neural Networks](https://arxiv.org/abs/1211.5063) (2012)
--- notes
One factor for all layers keeps the direction of the step and only makes it shorter. Clipping each number by itself would change the direction. A sudden jump of this norm is one of the first signs that a training is going wrong.
--- numpy
def clip_gradients(gradients, limit):
    norm = np.sqrt(sum((g ** 2).sum() for g in gradients))
    factor = min(1.0, limit / norm) if norm > 0 else 1.0
    return [g * factor for g in gradients], norm
--- torch
def clip_gradients(gradients, limit):
    norm = torch.cat([g.flatten() for g in gradients]).norm()
    if norm > limit:
        gradients = [g / norm * limit for g in gradients]
    return gradients, norm
--- tests
[[3, 0], [[4]]], 1.0
[[0.3], [0.4]], 1.0
[n(3, 4), n(4), n(2)], 0.5
[[0, 0], [0]], 1.0
[n(5, 5), n(5), n(5, 2), n(2)], 2.0
=== Learning Rate With Warmup and Cosine Decay | easy | Deep Learning, Optimization | learning_rate(step: int, warmup: int, total: int, highest: float, lowest: float) -> float
Most language models are trained with this schedule. Return the learning rate at `step`, counted from 0:

- Before `warmup`, it grows in a straight line: `highest · (step + 1) / warmup`.
- From `warmup` to `total`, it falls from `highest` to `lowest` along half a cosine wave.
- From `total` on, it stays at `lowest`.
--- paper
[SGDR: Stochastic Gradient Descent with Warm Restarts](https://arxiv.org/abs/1608.03983) (2016), which introduced the cosine
--- notes
With the progress `p = (step − warmup) / (total − warmup)`, the second part is `lowest + ½ (highest − lowest)(1 + cos πp)`. The warmup keeps the first steps small, while the averages of Adam are still based on few gradients.
--- numpy
def learning_rate(step, warmup, total, highest, lowest):
    if step < warmup:
        return highest * (step + 1) / warmup
    if step >= total:
        return lowest
    progress = (step - warmup) / (total - warmup)
    return lowest + 0.5 * (highest - lowest) * (1 + math.cos(math.pi * progress))
--- check
def learning_rate(step, warmup, total, highest, lowest):
    first = np.linspace(0, highest, warmup + 1)[1:]
    second = lowest + (highest - lowest) * np.cos(np.linspace(0, np.pi / 2, total - warmup + 1)) ** 2
    return float(np.concatenate([first, second])[min(step, total)])
--- tests
0, 10, 100, 1.0, 0.1
55, 10, 100, 1.0, 0.1
9, 10, 100, 0.5, 0.0
10, 10, 100, 0.5, 0.0
99, 0, 100, 3.0, 1.0
500, 20, 100, 1.0, 0.2
=== Dropout | easy | Deep Learning | dropout(x: array, random: array, rate: float, training: bool) -> array
While training, dropout sets each value to 0 with the probability `rate`, and divides those that stay by `1 − rate`. Otherwise, it changes nothing.

So that the answer is always the same, the random numbers are given: `random` has the same shape as `x` with numbers between 0 and 1. A value is dropped if its number is smaller than `rate`. The rate is less than 1.
--- paper
[Dropout: A Simple Way to Prevent Neural Networks from Overfitting](https://jmlr.org/papers/v15/srivastava14a.html) (2014)
--- notes
Dividing by `1 − rate` while training ("inverted" dropout) keeps the expected value the same, so nothing has to be scaled later. Forgetting to turn it off for predictions is a popular mistake: `model.eval()` in PyTorch does that.
--- numpy
def dropout(x, random, rate, training):
    return x * (random >= rate) / (1 - rate) if training else x
--- torch
def dropout(x, random, rate, training):
    if not training:
        return x
    return x.masked_fill(random < rate, 0) / (1 - rate)
--- tests
[1, 2, 3, 4], [0.1, 0.6, 0.5, 0.9], 0.5, true
[1, 2, 3, 4], [0.1, 0.6, 0.5, 0.9], 0.5, false
n(4, 6), u(0, 1, 4, 6), 0.2, true
n(3, 3), u(0, 1, 3, 3), 0.0, true
n(10, 8), u(0, 1, 10, 8), 0.7, true
=== Batch Normalization | medium | Deep Learning | batch_norm(x: array, gamma: array, beta: array, mean: array, variance: array, momentum: float, training: bool) -> tuple(array, array, array)
`x` has shape `(n, d)`. While training:

1. Compute the mean and the variance of each column, and divide by `n` for the variance.
2. Update the running values: `mean = (1 − momentum) · mean + momentum · batch mean`. The running variance works the same, but with the variance of the batch divided by `n − 1`.
3. Normalize with the values of the batch: `(x − mean) / √(variance + 1e-5)`.

Otherwise, normalize with the running values, and leave them alone. In both cases, multiply by `gamma` and add `beta` at the end.

Return the result, and the running mean and variance.
--- paper
[Batch Normalization: Accelerating Deep Network Training by Reducing Internal Covariate Shift](https://arxiv.org/abs/1502.03167) (2015)
--- notes
A single sample has no batch when the model is used later, which is why the running averages exist. The odd detail that PyTorch divides by `n` in one place and by `n − 1` in the other is a classic source of small differences between frameworks.
--- numpy
def batch_norm(x, gamma, beta, mean, variance, momentum, training):
    if training:
        now, spread = x.mean(0), x.var(0)
        mean = (1 - momentum) * mean + momentum * now
        variance = (1 - momentum) * variance + momentum * x.var(0, ddof=1)
    else:
        now, spread = mean, variance
    return gamma * (x - now) / np.sqrt(spread + 1e-5) + beta, mean, variance
--- torch
def batch_norm(x, gamma, beta, mean, variance, momentum, training):
    return F.batch_norm(x, mean, variance, gamma, beta, training, momentum), mean, variance
--- tests
[[1, 2], [3, 6]], [1, 1], [0, 0], [0, 0], [1, 1], 0.1, true
[[1, 2], [3, 6]], [2, 1], [0, 1], [1, 2], [1, 4], 0.1, false
n(8, 3), n(3), n(3), n(3), u(0.5, 2, 3), 0.1, true
[[4], [4], [4]], [1], [0.5], [0], [1], 0.5, true
n(20, 5), n(5), n(5), n(5), u(0.5, 2, 5), 0.2, true
=== Backward Pass of Batch Normalization | hard | Deep Learning | batch_norm_backward(x: array, gamma: array, beta: array, gradient: array) -> tuple(array, array, array)
In the forward pass, each column of `x`, shape `(n, d)`, was normalized with the mean and variance of the batch, divided by `n`, and `eps = 1e-5`:

```math
\hat{x} = \frac{x - \mu}{\sqrt{\sigma^2 + \epsilon}} \qquad y = \gamma \hat{x} + \beta
```

`gradient` is the gradient of the loss for `y`. Return the gradients for `x`, `gamma` and `beta`. In PyTorch, try it without autograd.
--- paper
[Batch Normalization: Accelerating Deep Network Training by Reducing Internal Covariate Shift](https://arxiv.org/abs/1502.03167) (2015)
--- notes
`x` has an influence in three ways: directly, through the mean, and through the variance. With `g = gradient · γ / √(σ² + ε)`, all three together are `g − mean(g) − x̂ · mean(g · x̂)`, where the means are over the batch. So a gradient that moves or scales the whole column is removed, because normalizing would undo it anyway.
--- numpy
def batch_norm_backward(x, gamma, beta, gradient):
    std = np.sqrt(x.var(0) + 1e-5)
    normal = (x - x.mean(0)) / std
    g = gradient * gamma / std
    return g - g.mean(0) - normal * (g * normal).mean(0), (gradient * normal).sum(0), gradient.sum(0)
--- torch
def batch_norm_backward(x, gamma, beta, gradient):
    inputs = [value.requires_grad_() for value in (x, gamma, beta)]
    y = F.batch_norm(x, None, None, gamma, beta, training=True)
    return torch.autograd.grad(y, inputs, gradient)
--- tests
[[1], [2], [4]], [1], [0], [[1], [0], [0]]
[[1, 0], [3, 1]], [2, 1], [0, 0], [[1, 1], [2, -1]]
n(6, 3), n(3), n(3), n(6, 3)
n(4, 2), n(2), n(2), [[1, 1], [1, 1], [1, 1], [1, 1]]
n(20, 5), n(5), n(5), n(20, 5)
=== Layer Normalization | easy | Deep Learning, Natural Language Processing | layer_norm(x: array, gamma: array, beta: array) -> array
Normalize the last dimension of `x`, whatever its shape: subtract the mean, and divide by the root of the variance plus `1e-5`. The variance is divided by the number of values.

Then multiply by `gamma` and add `beta`, which both have the size of the last dimension.
--- paper
[Layer Normalization](https://arxiv.org/abs/1607.06450) (2016)
--- notes
Unlike batch normalization, every token is normalized by itself. So it doesn't matter how large the batch is or how long the other texts are, and training and prediction work the same. That is why transformers use it.
--- numpy
def layer_norm(x, gamma, beta):
    mean, variance = x.mean(-1, keepdims=True), x.var(-1, keepdims=True)
    return gamma * (x - mean) / np.sqrt(variance + 1e-5) + beta
--- torch
def layer_norm(x, gamma, beta):
    return F.layer_norm(x, gamma.shape, gamma, beta)
--- tests
[[1, 2, 3], [5, 5, 5]], [1, 1, 1], [0, 0, 0]
[[1, 3]], [2, 2], [1, 0]
n(2, 4, 5), n(5), n(5)
n(3), n(3), n(3)
n(3, 5, 8), n(8), n(8)
=== Group Normalization | medium | Deep Learning, Computer Vision | group_norm(x: array, groups: int) -> array
`x` has shape `(n, channels, height, width)`. Split the channels into `groups` of the same size, in order. For each image and group, subtract the mean of all its values, and divide by the root of their variance plus `1e-5`.

Return an array with the shape of `x`.
--- paper
[Group Normalization](https://arxiv.org/abs/1803.08494) (2018)
--- notes
Reshape to `(n, groups, -1)`, normalize the last dimension, and reshape back. With one group, it is layer normalization over the whole image, and with one channel in each group, instance normalization. It is used where batches have to be small, such as in detection and diffusion models.
--- numpy
def group_norm(x, groups):
    y = x.reshape(len(x), groups, -1)
    y = (y - y.mean(-1, keepdims=True)) / np.sqrt(y.var(-1, keepdims=True) + 1e-5)
    return y.reshape(x.shape)
--- torch
def group_norm(x, groups):
    return F.group_norm(x, groups)
--- tests
[[[[1]], [[3]], [[10]], [[30]]]], 2
[[[[1, 2]], [[3, 4]]]], 1
n(2, 6, 3, 3), 3
n(1, 4, 2, 2), 4
n(3, 8, 4, 4), 4
=== Convolution in Two Dimensions | medium | Deep Learning, Computer Vision | conv2d(x: array, kernels: array, bias: array, stride: int, padding: int) -> array
Write the layer behind all convolutional networks. `x` has shape `(n, in, height, width)`, `kernels` has `(out, in, k, k)`, and `bias` has one number for each output channel.

Add `padding` rows and columns of zeros on each side. Then slide each kernel over the image in steps of `stride`, and at each place, add up the products and the bias. As usual in deep learning, the kernel is not flipped.

The result has shape `(n, out, h, w)` with `h = (height + 2 · padding − k) // stride + 1`, and `w` accordingly.
--- notes
Two loops over the positions are enough if `np.einsum` or `np.tensordot` handles images and channels at once. `sliding_window_view` even gets rid of those two. Another way is im2col: copy all windows into the columns of a matrix, and the convolution becomes one matrix product.
--- numpy
def conv2d(x, kernels, bias, stride, padding):
    k = kernels.shape[-1]
    x = np.pad(x, ((0, 0), (0, 0), (padding, padding), (padding, padding)))
    windows = np.lib.stride_tricks.sliding_window_view(x, (k, k), axis=(2, 3))[:, :, ::stride, ::stride]
    return np.einsum("nihwab,oiab->nohw", windows, kernels, optimize=True) + bias[:, None, None]
--- torch
def conv2d(x, kernels, bias, stride, padding):
    return F.conv2d(x, kernels, bias, stride=stride, padding=padding)
--- tests
[[[[1, 2, 3], [4, 5, 6], [7, 8, 9]]]], [[[[1, 0], [0, 1]]]], [0], 1, 0
[[[[1, 2], [3, 4]]]], [[[[1]]], [[[2]]]], [0, 1], 1, 1
n(2, 3, 6, 5), n(4, 3, 3, 3), n(4), 2, 1
n(1, 1, 4, 4), n(1, 1, 4, 4), n(1), 3, 0
n(2, 3, 12, 12), n(5, 3, 5, 5), n(5), 2, 2
=== Size of a Convolutional Network | easy | Deep Learning, Computer Vision | network_size(size: int, channels: int, layers: list) -> list
A square image with `size` pixels per side and `channels` channels goes through some `layers`. Each is `[out, kernel, stride, padding]`: a convolution with a bias, with `out` output channels. If `out` is 0, it is a pooling layer, which has no parameters and keeps the channels.

Return three numbers for the end of the network: the length of a side of the output, the number of all parameters, and the receptive field. That is how many pixels in a row of the image one output pixel can see, if the edges are ignored.
--- notes
The side becomes `(size + 2p − k) // s + 1`, and a layer has `(k · k · in + 1) · out` parameters. The receptive field starts at 1 and grows by `(k − 1)` times the product of all strides before the layer. That is why strides make deep networks see a lot so quickly.
--- numpy
def network_size(size, channels, layers):
    parameters, field, jump = 0, 1, 1
    for out, kernel, stride, padding in layers:
        size = (size + 2 * padding - kernel) // stride + 1
        field += (kernel - 1) * jump
        jump *= stride
        if out:
            parameters += (kernel * kernel * channels + 1) * out
            channels = out
    return [size, parameters, field]
--- check
def network_size(size, channels, layers):
    weights = [channels]
    parameters = 0
    for out, kernel, stride, padding in layers:
        size = len(range(0, size + 2 * padding - kernel + 1, stride))
        if out:
            parameters += np.zeros((out, weights[-1], kernel, kernel)).size + out
            weights.append(out)
    # Backwards: how many pixels are needed for one, layer by layer
    field = 1
    for _, kernel, stride, _ in reversed(layers):
        field = (field - 1) * stride + kernel
    return [size, parameters, field]
--- tests
32, 1, [[1, 3, 1, 0]]
32, 3, [[8, 3, 1, 1], [0, 2, 2, 0]]
12, 1, [[32, 3, 1, 0], [0, 2, 2, 0], [64, 3, 1, 0], [10, 3, 1, 0]]
7, 1, [[1, 1, 1, 0]]
224, 3, [[64, 7, 2, 3], [0, 3, 2, 1]]
=== Max and Average Pooling | easy | Deep Learning, Computer Vision | pool2d(x: array, size: int, stride: int, kind: str) -> array
`x` has shape `(n, channels, height, width)`. Slide a window of `size × size` over each channel in steps of `stride`, and return the largest value of each window if `kind` is `"max"`, or the average if it is `"average"`. Windows that don't fit completely are left out.
--- notes
After `sliding_window_view` with steps of `stride`, only the last two dimensions have to be reduced. Pooling makes the image smaller and the result less sensitive to small shifts. Newer networks often use convolutions with a stride instead.
--- numpy
def pool2d(x, size, stride, kind):
    windows = np.lib.stride_tricks.sliding_window_view(x, (size, size), axis=(2, 3))[:, :, ::stride, ::stride]
    return windows.max((-2, -1)) if kind == "max" else windows.mean((-2, -1))
--- torch
def pool2d(x, size, stride, kind):
    return F.max_pool2d(x, size, stride) if kind == "max" else F.avg_pool2d(x, size, stride)
--- tests
[[[[1, 2, 3, 4], [5, 6, 7, 8]]]], 2, 2, "max"
[[[[1, 2, 3, 4], [5, 6, 7, 8]]]], 2, 1, "average"
n(2, 3, 7, 6), 3, 2, "max"
n(1, 2, 5, 5), 2, 3, "average"
n(2, 4, 12, 12), 3, 1, "max"
=== Transposed Convolution | medium | Deep Learning, Computer Vision | transposed_conv2d(x: array, kernel: array, stride: int, padding: int) -> array
This layer makes images larger. `x` has shape `(height, width)`, and `kernel` has `(k, k)`.

Each value of `x` puts a copy of the kernel, multiplied by that value, onto the output. The copy of the value at `(i, j)` starts at `(i · stride, j · stride)`, and where copies overlap, they are added. Finally, cut off `padding` rows and columns on each side.

The output has `(height − 1) · stride + k − 2 · padding` rows.
--- notes
It is the backward pass of a normal convolution, not its inverse. If the size of the kernel is no multiple of the stride, some pixels get more copies than others, which shows as a checkerboard pattern in generated images.
--- numpy
def transposed_conv2d(x, kernel, stride, padding):
    h, w = x.shape
    k = len(kernel)
    out = np.zeros(((h - 1) * stride + k, (w - 1) * stride + k))
    for i in range(h):
        for j in range(w):
            out[i * stride:i * stride + k, j * stride:j * stride + k] += x[i, j] * kernel
    return out[padding:out.shape[0] - padding, padding:out.shape[1] - padding]
--- torch
def transposed_conv2d(x, kernel, stride, padding):
    return F.conv_transpose2d(x[None, None], kernel[None, None], stride=stride, padding=padding)[0, 0]
--- tests
[[1, 2], [3, 4]], [[1, 1], [1, 1]], 2, 0
[[1, 2], [3, 4]], [[1, 0], [0, 1]], 1, 0
n(4, 3), n(3, 3), 2, 1
n(1, 1), n(4, 4), 3, 0
n(8, 8), n(4, 4), 2, 1
=== Depthwise Separable Convolution | medium | Deep Learning, Computer Vision | separable_conv(x: array, depthwise: array, pointwise: array) -> array
MobileNet splits a convolution into two cheap steps, so that it runs on phones. `x` has shape `(channels, height, width)`:

1. **Depthwise:** each channel has its own kernel, `depthwise[c]` of shape `(k, k)`, with `k` odd. Pad with zeros so that height and width stay the same.
2. **Pointwise:** output channel `o` is the sum of all channels, each multiplied by `pointwise[o][c]`.

Return the result of shape `(out, height, width)`. There is no bias, and no activation in between.
--- paper
[MobileNets: Efficient Convolutional Neural Networks for Mobile Vision Applications](https://arxiv.org/abs/1704.04861) (2017)
--- notes
The first step mixes neighbors but not channels, and the second one channels but not neighbors. Together they need about `1/out + 1/k²` of the work of a normal convolution, which is eight to nine times less for `k = 3`.
--- numpy
def separable_conv(x, depthwise, pointwise):
    k = depthwise.shape[-1]
    p = k // 2
    windows = np.lib.stride_tricks.sliding_window_view(np.pad(x, ((0, 0), (p, p), (p, p))), (k, k), axis=(1, 2))
    return np.einsum("oc,chwab,cab->ohw", pointwise, windows, depthwise, optimize=True)
--- torch
def separable_conv(x, depthwise, pointwise):
    deep = F.conv2d(x[None], depthwise[:, None], padding=depthwise.shape[-1] // 2, groups=len(x))
    return F.conv2d(deep, pointwise[:, :, None, None])[0]
--- tests
[[[1, 2], [3, 4]], [[1, 1], [1, 1]]], [[[2]], [[3]]], [[1, 1]]
[[[1, 2, 3]]], [[[0, 0, 0], [1, 0, 1], [0, 0, 0]]], [[1], [-1]]
n(3, 5, 4), n(3, 3, 3), n(2, 3)
n(1, 4, 4), n(1, 5, 5), n(1, 1)
n(4, 9, 9), n(4, 3, 3), n(6, 4)
=== Dilated Causal Convolution | medium | Deep Learning, Speech | causal_conv(x: array, kernels: arrays, dilations: list) -> array
WaveNet creates sound one sample at a time, so no output may depend on the future. `x` is a sequence. For each layer, with its `kernel` of size `k` and its dilation `d`:

```math
y_t = \sum_{i=0}^{k-1} \text{kernel}_i \cdot x_{t - i \cdot d}
```

Values before the start of the sequence are 0. After each layer, except for the last one, apply `tanh`. The output of a layer is the input of the next. Return the last output.
--- paper
[WaveNet: A Generative Model for Raw Audio](https://arxiv.org/abs/1609.03499) (2016)
--- notes
Add `(k − 1) · d` zeros at the front only, then sum up shifted copies. With dilations of 1, 2, 4, 8 and so on, the receptive field doubles with every layer. Mind that `F.conv1d` applies the kernel in the other direction.
--- numpy
def causal_conv(x, kernels, dilations):
    for layer, (kernel, d) in enumerate(zip(kernels, dilations)):
        if layer:
            x = np.tanh(x)
        y = np.zeros_like(x)
        for i, weight in enumerate(kernel):
            y[i * d:] += weight * x[:max(len(x) - i * d, 0)]
        x = y
    return x
--- torch
def causal_conv(x, kernels, dilations):
    for i, (kernel, d) in enumerate(zip(kernels, dilations)):
        x = F.conv1d(F.pad(x[None, None], ((len(kernel) - 1) * d, 0)), kernel.flip(0)[None, None], dilation=d)[0, 0]
        x = x.tanh() if i < len(kernels) - 1 else x
    return x
--- tests
[1, 2, 3, 4], [[1, 1]], [2]
[1, 0, 0, 0, 0], [[1, 0.5], [1, 0.5]], [1, 2]
n(12), [n(2), n(2), n(2)], [1, 2, 4]
n(3), [n(3)], [4]
n(60), [n(3), n(3), n(2), n(2)], [1, 3, 9, 18]
=== Residual Block | medium | Deep Learning, Computer Vision | residual_block(x: array, first: array, second: array, shortcut: array, stride: int) -> array
Residual networks made it possible to train more than a hundred layers. `x` has shape `(channels, height, width)`. The block computes

```math
y = \text{ReLU}(\text{conv}_2(\text{ReLU}(\text{conv}_1(x))) + s(x))
```

- `first` and `second` are kernels of shape `(out, in, 3, 3)`, used with a padding of 1 and without a bias. The first one uses the `stride`, the second one has a stride of 1.
- If `shortcut` is an empty list, `s(x) = x`. Otherwise it is a kernel of shape `(out, in, 1, 1)`, used with the same `stride` and no padding.

Batch normalization is left out.
--- paper
[Deep Residual Learning for Image Recognition](https://arxiv.org/abs/1512.03385) (2015)
--- notes
The block only has to learn the difference to its input, and doing nothing is easy: all weights at 0. The gradient also reaches early layers directly through the shortcut. The 1×1 convolution is only needed where the shape changes.
--- numpy
def residual_block(x, first, second, shortcut, stride):
    def conv(x, kernels, stride, padding):
        k = kernels.shape[-1]
        x = np.pad(x, ((0, 0), (padding, padding), (padding, padding)))
        windows = np.lib.stride_tricks.sliding_window_view(x, (k, k), axis=(1, 2))[:, ::stride, ::stride]
        return np.einsum("ihwab,oiab->ohw", windows, kernels, optimize=True)
    y = conv(np.maximum(conv(x, first, stride, 1), 0), second, 1, 1)
    return np.maximum(y + (conv(x, shortcut, stride, 0) if shortcut.size else x), 0)
--- torch
def residual_block(x, first, second, shortcut, stride):
    x = x[None]
    y = F.conv2d(F.relu(F.conv2d(x, first, stride=stride, padding=1)), second, padding=1)
    return F.relu(y + (F.conv2d(x, shortcut, stride=stride) if shortcut.numel() else x))[0]
--- tests
[[[1, -2]]], [[[[0, 0, 0], [0, 1, 0], [0, 0, 0]]]], [[[[0, 0, 0], [0, 2, 0], [0, 0, 0]]]], [], 1
[[[1, 2], [3, 4]]], [[[[0, 0, 0], [0, 1, 0], [0, 0, 0]]]], [[[[0, 0, 0], [0, 1, 0], [0, 0, 0]]]], [[[[0.5]]]], 2
n(2, 5, 5), n(2, 2, 3, 3), n(2, 2, 3, 3), [], 1
n(2, 6, 6), n(3, 2, 3, 3), n(3, 3, 3, 3), n(3, 2, 1, 1), 2
n(3, 9, 9), n(4, 3, 3, 3), n(4, 4, 3, 3), n(4, 3, 1, 1), 1
=== Squeeze and Excitation | easy | Deep Learning, Computer Vision | squeeze_excite(x: array, reduce: array, expand: array) -> array
This small block lets a network decide which channels matter for the current image. `x` has shape `(n, channels, height, width)`:

1. **Squeeze:** average each channel over all pixels, which gives `(n, channels)`.
2. **Excite:** multiply by the matrix `reduce`, shape `(channels, r)`, apply ReLU, multiply by `expand`, shape `(r, channels)`, and apply the sigmoid.
3. Multiply each channel of `x` by its number.
--- paper
[Squeeze-and-Excitation Networks](https://arxiv.org/abs/1709.01507) (2017)
--- notes
The only subtle part is the shape at the end: `(n, channels)` needs two more dimensions of size 1 to multiply every pixel. The block won the ImageNet competition of 2017, with less than 1% more computation.
--- numpy
def squeeze_excite(x, reduce, expand):
    hidden = np.maximum(x.mean((2, 3)) @ reduce, 0)
    gate = 1 / (1 + np.exp(-hidden @ expand))
    return x * gate[:, :, None, None]
--- torch
def squeeze_excite(x, reduce, expand):
    pooled = F.adaptive_avg_pool2d(x, 1)[:, :, 0, 0]
    gate = torch.sigmoid(F.relu(pooled @ reduce) @ expand)
    return torch.einsum("nchw,nc->nchw", x, gate)
--- tests
[[[[1, 3]], [[2, 2]]]], [[1], [0]], [[1, -1]]
[[[[-1]], [[1]]]], [[1], [0]], [[5, 5]]
n(2, 4, 3, 3), n(4, 2), n(2, 4)
n(1, 1, 2, 2), n(1, 3), n(3, 1)
n(3, 8, 5, 5), n(8, 4), n(4, 8)
=== Recurrent Network With Backpropagation Through Time | hard | Deep Learning, Natural Language Processing | rnn_gradients(x: array, target: array, w: array, u: array, v: array) -> tuple(array, array, array)
A recurrent network reads the rows of `x` one after the other. Its hidden state starts with zeros:

```math
h_t = \tanh(x_t W + h_{t-1} U) \qquad y = h_T V
```

Only the last state is used for the output `y`. The loss is `½ Σ (y − target)²`. Return the gradients for `w`, `u` and `v`. In PyTorch, try it without autograd.
--- paper
[Finding Structure in Time](https://doi.org/10.1207/s15516709cog1402_1) (1990), which introduced this network
--- notes
Keep all states. The gradient of the last state is `(y − target) Vᵀ`. Going back in time, multiply it by `1 − h²` for the tanh, and add its products with `x_t` and `h_{t−1}` to the gradients of `W` and `U`, which are shared by all steps. Then it goes to the state before through `Uᵀ`. That product is repeated for each step, which is why gradients vanish or explode.
--- numpy
def rnn_gradients(x, target, w, u, v):
    states = [np.zeros(len(u))]
    for row in x:
        states.append(np.tanh(row @ w + states[-1] @ u))
    error = states[-1] @ v - target
    dw, du = np.zeros_like(w), np.zeros_like(u)
    d = v @ error
    for t in range(len(x) - 1, -1, -1):
        d = d * (1 - states[t + 1] ** 2)
        dw += np.outer(x[t], d)
        du += np.outer(states[t], d)
        d = u @ d
    return dw, du, np.outer(states[-1], error)
--- torch
def rnn_gradients(x, target, w, u, v):
    weights = [weight.requires_grad_() for weight in (w, u, v)]
    h = torch.zeros(len(u))
    for row in x:
        h = torch.tanh(row @ w + h @ u)
    return torch.autograd.grad(((h @ v - target) ** 2).sum() / 2, weights)
--- tests
[[1]], [0], [[1]], [[1]], [[1]]
[[1], [0]], [1], [[0.5]], [[2]], [[1]]
n(5, 3), n(2), n(3, 4), n(4, 4), n(4, 2)
n(1, 2), n(1), n(2, 3), n(3, 3), n(3, 1)
n(20, 4), n(3), n(4, 5), [[v / 3 for v in row] for row in n(5, 5)], n(5, 3)
=== LSTM Layer | medium | Deep Learning, Natural Language Processing | lstm(x: array, w: array, u: array, b: array) -> tuple(array, array)
An LSTM has a second state, the cell `c`, which can keep things for a long time. `x` has shape `(steps, inputs)`, `w` has `(inputs, 4 · hidden)`, `u` has `(hidden, 4 · hidden)` and `b` has `4 · hidden` numbers.

In each step, `x_t W + h U + b` has four parts of the size `hidden`, in this order: the input gate `i`, the forget gate `f`, the candidate `g` and the output gate `o`. Apply `tanh` to `g` and the sigmoid to the others. Then:

```math
c \leftarrow f \odot c + i \odot g \qquad h \leftarrow o \odot \tanh(c)
```

Both states start with zeros. Return `h` after each step, shape `(steps, hidden)`, and the last `c`.
--- paper
[Long Short-Term Memory](https://doi.org/10.1162/neco.1997.9.8.1735) (1997)
--- notes
One matrix product computes all gates at once, and `np.split` separates them. The cell changes by adding, not by multiplying with a matrix, so gradients survive many steps if the forget gate is close to 1. That is why its bias often starts at 1.
--- numpy
def lstm(x, w, u, b):
    sigmoid = lambda z: 1 / (1 + np.exp(-z))
    h, c, states = np.zeros(len(u)), np.zeros(len(u)), []
    for row in x:
        i, f, g, o = np.split(row @ w + h @ u + b, 4)
        c = sigmoid(f) * c + sigmoid(i) * np.tanh(g)
        h = sigmoid(o) * np.tanh(c)
        states.append(h)
    return np.array(states), c
--- torch
def lstm(x, w, u, b):
    layer = nn.LSTM(len(w), len(u))
    state = {"weight_ih_l0": w.T, "weight_hh_l0": u.T, "bias_ih_l0": b, "bias_hh_l0": torch.zeros_like(b)}
    layer.load_state_dict(state)
    states, (_, c) = layer(x)
    return states, c[0]
--- tests
[[1], [0]], [[1, 1, 1, 1]], [[0, 0, 0, 0]], [0, 0, 0, 0]
[[1], [1]], [[0, 5, 1, 0]], [[1, 0, 0, 1]], [0, 0, 0, 0]
n(6, 3), n(3, 8), n(2, 8), n(8)
n(1, 2), n(2, 4), n(1, 4), n(4)
n(25, 4), n(4, 20), n(5, 20), n(20)
=== GRU Layer | medium | Deep Learning, Natural Language Processing | gru(x: array, w: array, u: array, b: array) -> array
A GRU does with two gates and one state what an LSTM does with three gates and two states. `x` has shape `(steps, inputs)`. `w`, `u` and `b` each have three parts one after the other: for the reset gate `r`, the update gate `z` and the candidate `n`. So `w` has shape `(3, inputs, hidden)`, `u` has `(3, hidden, hidden)` and `b` has `(3, hidden)`.

```math
\begin{aligned}
r &= \sigma(x_t W_r + h U_r + b_r) \qquad z = \sigma(x_t W_z + h U_z + b_z) \\
n &= \tanh(x_t W_n + r \odot (h U_n) + b_n) \\
h &\leftarrow (1 - z) \odot n + z \odot h
\end{aligned}
```

The state starts with zeros. Return it after each step, shape `(steps, hidden)`.
--- paper
[Learning Phrase Representations using RNN Encoder-Decoder for Statistical Machine Translation](https://arxiv.org/abs/1406.1078) (2014)
--- notes
The update gate decides how much of the old state stays, and the reset gate how much of it the candidate may see. Papers and frameworks differ in where the reset gate is applied, and in which way round `z` works. This is the version of PyTorch.
--- numpy
def gru(x, w, u, b):
    sigmoid = lambda v: 1 / (1 + np.exp(-v))
    h, states = np.zeros(u.shape[1]), []
    for row in x:
        r = sigmoid(row @ w[0] + h @ u[0] + b[0])
        z = sigmoid(row @ w[1] + h @ u[1] + b[1])
        candidate = np.tanh(row @ w[2] + r * (h @ u[2]) + b[2])
        h = (1 - z) * candidate + z * h
        states.append(h)
    return np.array(states)
--- torch
def gru(x, w, u, b):
    layer = nn.GRU(w.shape[1], w.shape[2])
    flat = lambda parts: torch.cat([part.T for part in parts])
    layer.load_state_dict({"weight_ih_l0": flat(w), "weight_hh_l0": flat(u), "bias_ih_l0": b.flatten(), "bias_hh_l0": torch.zeros(b.numel())})
    return layer(x)[0]
--- tests
[[1], [0]], [[[0]], [[0]], [[1]]], [[[0]], [[0]], [[1]]], [[0], [0], [0]]
[[1], [1]], [[[1]], [[5]], [[1]]], [[[0]], [[0]], [[0]]], [[0], [0], [0]]
n(5, 3), n(3, 3, 2), n(3, 2, 2), n(3, 2)
n(1, 2), n(3, 2, 3), n(3, 3, 3), n(3, 3)
n(25, 4), n(3, 4, 5), n(3, 5, 5), n(3, 5)
=== Additive Attention | medium | Deep Learning, Natural Language Processing | additive_attention(state: array, encoded: array, w: array, u: array, v: array) -> tuple(array, array)
This was the first attention: a translator looks at the words of the source that matter for the next word. `state` is the current state of the decoder, with `s` numbers. `encoded` has a row with `h` numbers for each of the `n` words.

```math
e_i = \tanh(\text{state}\, W + \text{encoded}_i\, U) \cdot v \qquad a = \text{softmax}(e) \qquad \text{context} = \sum_i a_i\, \text{encoded}_i
```

Return the context and the weights `a`.
--- paper
[Neural Machine Translation by Jointly Learning to Align and Translate](https://arxiv.org/abs/1409.0473) (2014)
--- notes
Before it, the whole sentence had to fit into one vector. A small network scores each word, instead of the dot product that transformers use later. The dot product won because it is a single matrix multiplication for all pairs.
--- numpy
def additive_attention(state, encoded, w, u, v):
    e = np.tanh(state @ w + encoded @ u) @ v
    a = np.exp(e - e.max())
    a /= a.sum()
    return a @ encoded, a
--- torch
def additive_attention(state, encoded, w, u, v):
    a = F.softmax((state @ w + encoded @ u).tanh() @ v, dim=0)
    return torch.einsum("n,nh->h", a, encoded), a
--- tests
[1], [[1, 0], [0, 1]], [[1]], [[1], [0]], [1]
[0, 0], [[1], [2], [3]], [[1], [1]], [[0]], [1]
n(3), n(5, 4), n(3, 6), n(4, 6), n(6)
n(2), n(1, 3), n(2, 2), n(3, 2), n(2)
n(8), n(20, 8), n(8, 10), n(8, 10), n(10)
=== Intersection Over Union Variants | medium | Computer Vision | box_iou(a: array, b: array, kind: str) -> array
A box is `[x1, y1, x2, y2]` with `x1 < x2` and `y1 < y2`. Compare row `i` of `a` with row `i` of `b`:

- `"iou"`: the area that both share, divided by the area that at least one of them covers.
- `"giou"`: the IoU, minus the share of the smallest box around both that neither of them covers.
- `"diou"`: the IoU, minus the squared distance of the centers, divided by the squared diagonal of the smallest box around both.
--- paper
[Generalized Intersection over Union](https://arxiv.org/abs/1902.09630) (2019) and [Distance-IoU Loss](https://arxiv.org/abs/1911.08287) (2019)
--- notes
Clip the width and height of the shared area at 0, or two boxes that are apart in both directions get a positive area. The IoU is 0 for all boxes that don't touch, so it can't tell a detector which way to go. The other two get better as the boxes come closer.
--- numpy
def box_iou(a, b, kind):
    area = lambda box: (box[:, 2] - box[:, 0]) * (box[:, 3] - box[:, 1])
    size = np.maximum(np.minimum(a[:, 2:], b[:, 2:]) - np.maximum(a[:, :2], b[:, :2]), 0)
    shared = size[:, 0] * size[:, 1]
    union = area(a) + area(b) - shared
    iou = shared / union
    around = np.maximum(a[:, 2:], b[:, 2:]) - np.minimum(a[:, :2], b[:, :2])
    if kind == "giou":
        whole = around[:, 0] * around[:, 1]
        return iou - (whole - union) / whole
    if kind == "diou":
        centers = (a[:, :2] + a[:, 2:] - b[:, :2] - b[:, 2:]) / 2
        return iou - (centers ** 2).sum(1) / (around ** 2).sum(1)
    return iou
--- torch
def box_iou(a, b, kind):
    ax1, ay1, ax2, ay2 = a.unbind(1)
    bx1, by1, bx2, by2 = b.unbind(1)
    shared = F.relu(torch.min(ax2, bx2) - torch.max(ax1, bx1)) * F.relu(torch.min(ay2, by2) - torch.max(ay1, by1))
    union = (ax2 - ax1) * (ay2 - ay1) + (bx2 - bx1) * (by2 - by1) - shared
    width, height = torch.max(ax2, bx2) - torch.min(ax1, bx1), torch.max(ay2, by2) - torch.min(ay1, by1)
    result = shared / union
    if kind == "giou":
        result = result - 1 + union / (width * height)
    if kind == "diou":
        x, y = (ax1 + ax2 - bx1 - bx2) / 2, (ay1 + ay2 - by1 - by2) / 2
        result = result - (x ** 2 + y ** 2) / (width ** 2 + height ** 2)
    return result
--- tests
[[0, 0, 2, 2]], [[1, 1, 3, 3]], "iou"
[[0, 0, 1, 1], [0, 0, 2, 2]], [[3, 0, 4, 1], [0, 0, 2, 2]], "giou"
[[x, y, x + w, y + h] for x, y, w, h in u(1, 5, 12, 4)], [[x, y, x + w, y + h] for x, y, w, h in u(1, 5, 12, 4)], "diou"
[[0, 0, 1, 1]], [[5, 5, 6, 6]], "iou"
[[x, y, x + w, y + h] for x, y, w, h in u(1, 9, 40, 4)], [[x, y, x + w, y + h] for x, y, w, h in u(1, 9, 40, 4)], "giou"
=== Non-Maximum Suppression | medium | Computer Vision | nms(boxes: array, scores: array, threshold: float) -> list
A detector finds the same object many times. Clean up its boxes `[x1, y1, x2, y2]`:

1. Take the box with the highest score that is left.
2. Remove all boxes whose IoU with it is larger than `threshold`.
3. Repeat until no box is left.

Return the positions of the boxes that were taken, in that order. All scores are different, and there are up to 1,000 boxes.
--- notes
Sort once by score, then compare the current box with all remaining ones in a single vectorized step. With several classes, people add a large offset to the boxes of each class, so that boxes of different classes never overlap.
--- numpy
def nms(boxes, scores, threshold):
    x1, y1, x2, y2 = boxes.T
    area = (x2 - x1) * (y2 - y1)
    order, kept = np.argsort(-scores), []
    while len(order):
        first, rest = order[0], order[1:]
        kept.append(int(first))
        w = np.maximum(np.minimum(x2[first], x2[rest]) - np.maximum(x1[first], x1[rest]), 0)
        h = np.maximum(np.minimum(y2[first], y2[rest]) - np.maximum(y1[first], y1[rest]), 0)
        shared = w * h
        order = rest[shared / (area[first] + area[rest] - shared) <= threshold]
    return kept
--- torch
def nms(boxes, scores, threshold):
    order = scores.argsort(descending=True)
    boxes = boxes[order]
    size = F.relu(torch.min(boxes[:, None, 2:], boxes[None, :, 2:]) - torch.max(boxes[:, None, :2], boxes[None, :, :2]))
    shared, area = size.prod(-1), (boxes[:, 2:] - boxes[:, :2]).prod(-1)
    overlaps = shared / (area[:, None] + area - shared) > threshold
    alive = torch.ones(len(boxes), dtype=torch.bool)
    for i in range(len(boxes)):
        if alive[i]:
            alive[i + 1:] &= ~overlaps[i, i + 1:]
    return order[alive]
--- tests
[[0, 0, 10, 10], [1, 1, 11, 11], [20, 20, 30, 30]], [0.9, 0.8, 0.7], 0.5
[[0, 0, 2, 2], [0, 0, 2, 2]], [0.1, 0.2], 0.9
[[x, y, x + 4, y + 4] for x, y in u(0, 12, 20, 2)], [v / 20 for v in perm(20)], 0.3
[[0, 0, 1, 1], [2, 2, 3, 3], [4, 4, 5, 5]], [0.3, 0.1, 0.2], 0.0
[[x, y, x + w, y + h] for x, y, w, h in u(3, 20, 150, 4)], [v / 150 for v in perm(150)], 0.4
=== Box Offsets of Faster R-CNN | easy | Computer Vision | decode_boxes(anchors: array, offsets: array, width: float, height: float) -> array
A detector doesn't predict boxes directly, but how to change fixed anchor boxes. Both boxes and anchors are `[x1, y1, x2, y2]`. An anchor has the center `(xa, ya)`, the width `wa` and the height `ha`. For its offsets `[tx, ty, tw, th]`, the predicted box has

```math
x = x_a + t_x w_a \qquad y = y_a + t_y h_a \qquad w = w_a e^{t_w} \qquad h = h_a e^{t_h}
```

for its center and size. Return the boxes as `[x1, y1, x2, y2]`, cut off at the edges of an image from `(0, 0)` to `(width, height)`.
--- paper
[Faster R-CNN: Towards Real-Time Object Detection with Region Proposal Networks](https://arxiv.org/abs/1506.01497) (2015)
--- notes
Dividing the shift by the size of the anchor and taking the logarithm of the scale means that the same offsets make sense for small and large objects. The exponential also keeps the size positive.
--- numpy
def decode_boxes(anchors, offsets, width, height):
    size = anchors[:, 2:] - anchors[:, :2]
    center = anchors[:, :2] + size / 2 + offsets[:, :2] * size
    half = size * np.exp(offsets[:, 2:]) / 2
    return np.clip(np.hstack([center - half, center + half]), 0, [width, height, width, height])
--- torch
def decode_boxes(anchors, offsets, width, height):
    x1, y1, x2, y2 = anchors.unbind(1)
    tx, ty, tw, th = offsets.unbind(1)
    x, y = (x1 + x2) / 2 + tx * (x2 - x1), (y1 + y2) / 2 + ty * (y2 - y1)
    w, h = (x2 - x1) * tw.exp(), (y2 - y1) * th.exp()
    boxes = [(x - w / 2).clamp(0, width), (y - h / 2).clamp(0, height), (x + w / 2).clamp(0, width), (y + h / 2).clamp(0, height)]
    return torch.stack(boxes, 1)
--- tests
[[10, 10, 20, 20]], [[0.1, 0, 0, 0]], 100.0, 100.0
[[0, 0, 10, 10]], [[-0.5, 0, 0.5, 0]], 12.0, 8.0
[[x, y, x + w, y + h] for x, y, w, h in u(5, 40, 10, 4)], n(10, 4), 64.0, 48.0
[[2, 2, 4, 8]], [[0, 0, 0, 0]], 50.0, 50.0
[[x, y, x + w, y + h] for x, y, w, h in u(5, 90, 40, 4)], n(40, 4), 128.0, 128.0
=== Resize an Image With Bilinear Interpolation | medium | Computer Vision | resize(image: array, height: int, width: int) -> array
Resize the `image`, shape `(H, W)`, to `(height, width)`. The center of output pixel `i` lies at the position

```math
y = (i + 0.5) \cdot \frac{H}{height} - 0.5
```

of the input, and in the same way for columns. Positions outside of the first and last pixel are moved to that pixel. The value is the weighted average of the four pixels around the position: in each direction, a pixel counts more the closer it is.
--- notes
Take the floor of the position for the first pixel, and the rest as the weight of the second one. Do it for all rows and columns at once with index arrays. The offsets of 0.5 matter: without them, the image moves a little to one side, which has spoiled many comparisons of models.
--- numpy
def resize(image, height, width):
    def positions(old, new):
        at = np.clip((np.arange(new) + 0.5) * old / new - 0.5, 0, old - 1)
        first = np.floor(at).astype(int)
        return first, np.minimum(first + 1, old - 1), at - first
    top, bottom, dy = positions(image.shape[0], height)
    left, right, dx = positions(image.shape[1], width)
    dy = dy[:, None]
    upper = image[top][:, left] * (1 - dx) + image[top][:, right] * dx
    lower = image[bottom][:, left] * (1 - dx) + image[bottom][:, right] * dx
    return upper * (1 - dy) + lower * dy
--- torch
def resize(image, height, width):
    return F.interpolate(image[None, None], size=(height, width), mode="bilinear", align_corners=False)[0, 0]
--- tests
[[0, 10], [20, 30]], 4, 4
[[1, 2, 3, 4]], 1, 2
n(5, 7), 8, 3
n(1, 1), 3, 3
n(12, 9), 17, 20
=== Swin Transformer Windows | medium | Computer Vision, Deep Learning | shifted_windows(x: array, size: int, shift: int) -> array
The Swin transformer computes attention only within small windows, and moves them in every second layer. `x` has shape `(height, width)`, and both are multiples of `size`.

1. Move the image up and to the left by `shift` pixels. What leaves on one side comes back on the other.
2. Cut it into windows of `size × size` pixels.

Return the windows, row by row, as an array of shape `(windows, size · size)`.
--- paper
[Swin Transformer: Hierarchical Vision Transformer using Shifted Windows](https://arxiv.org/abs/2103.14030) (2021)
--- notes
`np.roll` moves the image. Then reshape to `(rows, size, columns, size)` and swap the two middle dimensions, so that each window lies in one piece. Without the shift, pixels in different windows would never see each other. In the real model, a mask keeps pixels apart that only became neighbors by going around the edge.
--- numpy
def shifted_windows(x, size, shift):
    x = np.roll(x, (-shift, -shift), axis=(0, 1))
    h, w = x.shape
    return x.reshape(h // size, size, w // size, size).swapaxes(1, 2).reshape(-1, size * size)
--- torch
def shifted_windows(x, size, shift):
    x = x.roll((-shift, -shift), dims=(0, 1))
    return F.unfold(x[None, None], size, stride=size)[0].T
--- tests
[[1, 2, 3, 4], [5, 6, 7, 8]], 2, 0
[[1, 2, 3, 4], [5, 6, 7, 8]], 2, 1
n(6, 6), 3, 1
n(4, 4), 4, 2
n(12, 8), 4, 2
=== MixUp and CutMix | easy | Deep Learning, Computer Vision | mix_images(a: array, b: array, label_a: array, label_b: array, share: float, box: list) -> tuple(array, array)
Both methods make a new training image from two images of shape `(channels, height, width)`, and mix their labels in the same way.

- If `box` is empty, this is MixUp: the image is `share · a + (1 − share) · b`, and the label is mixed with the same `share`.
- Otherwise it is CutMix: `box` is `[top, left, bottom, right]`, where the last two are not included. The part of `a` in it is replaced by that of `b`. The label counts `a` by the share of the pixels that are still its own, and `share` is not used.

Return the image and the label.
--- paper
[mixup: Beyond Empirical Risk Minimization](https://arxiv.org/abs/1710.09412) (2017) and [CutMix](https://arxiv.org/abs/1905.04899) (2019)
--- notes
Copy `a` before writing into it. The network learns to be less sure between the classes, which makes it more robust. CutMix keeps every pixel natural, while MixUp gives images that look like ghosts.
--- numpy
def mix_images(a, b, label_a, label_b, share, box):
    if box:
        top, left, bottom, right = box
        image = a.copy()
        image[:, top:bottom, left:right] = b[:, top:bottom, left:right]
        share = 1 - (bottom - top) * (right - left) / (a.shape[1] * a.shape[2])
    else:
        image = share * a + (1 - share) * b
    return image, share * label_a + (1 - share) * label_b
--- torch
def mix_images(a, b, label_a, label_b, share, box):
    own = torch.full_like(a[0], share)
    if box:
        own = torch.ones_like(a[0])
        own[box[0]:box[2], box[1]:box[3]] = 0
    return torch.lerp(b, a, own.expand_as(a)), torch.lerp(label_b, label_a, own.mean())
--- tests
[[[1, 1], [1, 1]]], [[[3, 3], [3, 3]]], [1, 0], [0, 1], 0.75, []
[[[1, 1], [1, 1]]], [[[3, 3], [3, 3]]], [1, 0], [0, 1], 0.5, [0, 0, 1, 1]
n(3, 4, 5), n(3, 4, 5), [0, 1, 0], [1, 0, 0], 0.3, [1, 2, 4, 4]
n(1, 2, 2), n(1, 2, 2), [0, 1], [0, 1], 0.6, []
n(3, 8, 8), n(3, 8, 8), [0, 0, 1, 0], [1, 0, 0, 0], 0.9, [0, 3, 6, 8]
=== Knowledge Distillation | medium | Deep Learning | distillation_loss(student: array, teacher: array, labels: ints, temperature: float, alpha: float) -> float
A small network, the student, learns from a large one, the teacher. Both give logits of shape `(n, classes)`. The loss has two parts:

```math
L = \alpha\, T^2 \, KL\!\left(p^T_{teacher} \,\|\, p^T_{student}\right) + (1 - \alpha)\, CE(\text{student}, \text{labels})
```

- `p^T` is the softmax of the logits divided by the `temperature` `T`, and `KL(p ‖ q) = Σ p · ln(p / q)`.
- `CE` is the usual cross-entropy without a temperature.

Both parts are averaged over the rows.
--- paper
[Distilling the Knowledge in a Neural Network](https://arxiv.org/abs/1503.02531) (2015)
--- notes
A high temperature makes small probabilities visible: that a picture of a cat looks a bit like a dog, but not at all like a car, is what the student should learn. The gradients of the soft part shrink with `1/T²`, so `T²` makes up for it.
--- numpy
def distillation_loss(student, teacher, labels, temperature, alpha):
    def log_softmax(x):
        x = x - x.max(1, keepdims=True)
        return x - np.log(np.exp(x).sum(1, keepdims=True))
    p, q = log_softmax(teacher / temperature), log_softmax(student / temperature)
    soft = (np.exp(p) * (p - q)).sum(1).mean() * temperature ** 2
    hard = -log_softmax(student)[np.arange(len(labels)), labels].mean()
    return float(alpha * soft + (1 - alpha) * hard)
--- torch
def distillation_loss(student, teacher, labels, temperature, alpha):
    soft = F.kl_div((student / temperature).log_softmax(1), (teacher / temperature).softmax(1), reduction="batchmean")
    return alpha * temperature ** 2 * soft + (1 - alpha) * F.cross_entropy(student, labels)
--- tests
[[1, 2]], [[2, 1]], [0], 1.0, 1.0
[[1, 2], [0, 0]], [[1, 2], [3, 0]], [1, 0], 2.0, 0.5
n(6, 4), n(6, 4), i(0, 4, 6), 4.0, 0.7
n(3, 3), n(3, 3), [0, 1, 2], 3.0, 0.0
n(20, 10), n(20, 10), i(0, 10, 20), 2.5, 0.9
=== CTC Loss | hard | Deep Learning, Speech, Dynamic Programming | ctc_loss(log_probabilities: array, target: ints) -> float
A speech recognizer gives a row of logarithms of probabilities for each moment, shape `(time, symbols)`. Symbol 0 is the blank. To read a path of symbols, one per moment, first merge equal neighbors into one, then remove the blanks: `1 1 0 1 2 2` reads `1 1 2`.

The loss is the negative logarithm of the probability of the `target`: the sum of the probabilities of all paths that read as the target. The target has no blanks, and is short enough for at least one path.
--- paper
[Connectionist Temporal Classification](https://doi.org/10.1145/1143844.1143891) (2006)
--- notes
Put blanks between all symbols of the target and at both ends. The forward algorithm keeps the probability to be at each of these positions. A path can stay, go on by one, or skip a blank, but only if the symbols around it differ. Add probabilities with `logaddexp`, because their products get too small. The answer comes from the last two positions.
--- numpy
def ctc_loss(log_probabilities, target):
    symbols = np.zeros(2 * len(target) + 1, dtype=int)
    symbols[1::2] = target
    n = len(symbols)
    now = np.full(n, -np.inf)
    now[:2] = log_probabilities[0, symbols[:2]]
    for row in log_probabilities[1:]:
        before = now
        now = before.copy()
        now[1:] = np.logaddexp(now[1:], before[:-1])
        for i in range(3, n, 2):
            if symbols[i] != symbols[i - 2]:
                now[i] = np.logaddexp(now[i], before[i - 2])
        now = now + row[symbols]
    return float(-np.logaddexp.reduce(now[-2:]))
--- torch
def ctc_loss(log_probabilities, target):
    return F.ctc_loss(log_probabilities[:, None], target[None], [len(log_probabilities)], [len(target)], reduction="sum")
--- tests
np.log([[0.4, 0.6], [0.4, 0.6]]).round(4).tolist(), [1]
np.log([[0.2, 0.8], [0.5, 0.5], [0.3, 0.7]]).round(4).tolist(), [1, 1]
np.log(prob(8, 4)).round(4).tolist(), [1, 2, 2, 3]
np.log(prob(3, 3)).round(4).tolist(), [1, 2, 1]
np.log(prob(60, 10)).round(4).tolist(), i(1, 10, 25)
=== Temporal Ensembling With Averaged Weights | easy | Deep Learning, Optimization | ema_weights(history: array, decay: float) -> array
Many models are not tested with their last weights, but with a moving average of all of them. Row `t` of `history` has the weights after step `t`, counted from 1. The average `a` starts at 0:

```math
a_t = \beta\, a_{t-1} + (1 - \beta)\, w_t
```

β is `decay`. Because it starts at 0, `a` is too small at first. Return the average after the last step, divided by `1 − βᵗ` to correct that.
--- notes
The result is a weighted average of all rows, with the weight `(1 − β) βᵗ⁻ⁱ` for step `i`. These weights add up to `1 − βᵗ`, which is where the correction comes from. The average is less noisy than any single step, and diffusion models depend on it.
--- numpy
def ema_weights(history, decay):
    average = np.zeros(history.shape[1])
    for weights in history:
        average = decay * average + (1 - decay) * weights
    return average / (1 - decay ** len(history))
--- torch
def ema_weights(history, decay):
    power = decay ** torch.arange(len(history) - 1, -1, -1)
    return power @ history / power.sum()
--- tests
[[1, 2], [3, 4]], 0.5
[[5]], 0.9
n(10, 4), 0.9
n(5, 3), 0.0
n(60, 6), 0.99
=== Early Stopping | easy | Deep Learning | early_stopping(losses: array, patience: int, improvement: float) -> list
After each epoch, the loss on new data is measured. A loss is an improvement if it is lower than the best one so far by more than `improvement`. The first one always is. The training stops as soon as there were `patience` epochs in a row without an improvement.

Return `[last, best]`: the last epoch that ran, and the epoch with the last improvement, whose weights are kept. Epochs are counted from 0.
--- notes
Compare with the best loss, not with the one before: a loss that swings up and down improves in every second step without getting anywhere.
--- numpy
def early_stopping(losses, patience, improvement):
    best = 0
    for epoch, loss in enumerate(losses):
        if epoch and loss < losses[best] - improvement:
            best = epoch
        if epoch - best >= patience:
            return [epoch, best]
    return [len(losses) - 1, best]
--- expect
[4, 2]
[2, 2]
[5, 3]
[1, 0]
[3, 0]
--- tests
[5, 4, 3, 3.5, 3.2, 1], 2, 0.0
[3, 2, 1], 2, 0.0
[1, 0.9, 0.8, 0.5, 0.51, 0.52, 0.1], 2, 0.05
[1, 2, 3], 1, 0.0
[1, 0.95, 0.9, 0.85], 3, 0.5
=== Sharpness-Aware Minimization | medium | Deep Learning, Optimization | sam_step(w: array, a: array, b: array, rate: float, radius: float) -> array
Flat minima tend to work better on new data than sharp ones. One step of this optimizer:

1. Compute the gradient `g` at `w`.
2. Go uphill to the worst point nearby: `w + radius · g / |g|`.
3. Compute the gradient there, but apply it to the original weights: `w − rate · gradient`.

The loss is `mean((a @ w − b)²)`. The first gradient is not 0. Return the new weights.
--- paper
[Sharpness-Aware Minimization for Efficiently Improving Generalization](https://arxiv.org/abs/2010.01412) (2020)
--- notes
The gradient is `2/n · Aᵀ(Aw − b)`, needed at two places, so each step costs twice as much. In a sharp valley, the point uphill has a much larger gradient, which pushes the weights out of it.
--- numpy
def sam_step(w, a, b, rate, radius):
    gradient = lambda w: 2 * a.T @ (a @ w - b) / len(b)
    g = gradient(w)
    return w - rate * gradient(w + radius * g / np.linalg.norm(g))
--- torch
def sam_step(w, a, b, rate, radius):
    def gradient(point):
        point = point.detach().requires_grad_()
        return torch.autograd.grad(F.mse_loss(a @ point, b), point)[0]
    return w - rate * gradient(w + radius * F.normalize(gradient(w), dim=0))
--- tests
[1], [[1]], [0], 0.1, 0.5
[1, 0], [[1, 0], [0, 2]], [0, 0], 0.1, 0.0
n(3), n(8, 3), n(8), 0.05, 0.1
n(4), n(2, 4), n(2), 0.1, 1.0
n(6), n(30, 6), n(30), 0.01, 0.05
=== Capsule Squash and Routing | hard | Deep Learning, Computer Vision | route(votes: array, rounds: int) -> array
Capsules are small groups of neurons whose output is a vector. `votes` has shape `(lower, upper, d)`: what each lower capsule expects each upper one to be. The agreement `b`, shape `(lower, upper)`, starts at 0. In each round:

1. `c` is the softmax of each row of `b`: how a lower capsule splits its votes.
2. Upper capsule `j` gets `s = Σᵢ c[i][j] · votes[i][j]`, and its output is

```math
v = \frac{|s|^2}{1 + |s|^2} \cdot \frac{s}{|s|}
```

3. Add the dot product of `votes[i][j]` and `v[j]` to `b[i][j]`.

Return `v` after the last round, shape `(upper, d)`. No sum is exactly 0.
--- paper
[Dynamic Routing Between Capsules](https://arxiv.org/abs/1710.09829) (2017)
--- notes
"Squash" keeps the direction and makes the length something like a probability: short vectors go to 0, long ones to 1. Lower capsules whose votes fit the output send more to it in the next round. `np.einsum` makes the sums over the right dimensions readable.
--- numpy
def route(votes, rounds):
    b = np.zeros(votes.shape[:2])
    for _ in range(rounds):
        c = np.exp(b - b.max(1, keepdims=True))
        c /= c.sum(1, keepdims=True)
        s = np.einsum("ij,ijd->jd", c, votes)
        squared = (s ** 2).sum(1, keepdims=True)
        v = s * np.sqrt(squared) / (1 + squared)
        b += np.einsum("ijd,jd->ij", votes, v)
    return v
--- torch
def route(votes, rounds):
    b = torch.zeros(votes.shape[:2])
    for _ in range(rounds):
        s = (b.softmax(1)[..., None] * votes).sum(0)
        length = s.norm(dim=1, keepdim=True)
        v = F.normalize(s, dim=1) * length ** 2 / (1 + length ** 2)
        b = b + (votes * v).sum(-1)
    return v
--- tests
[[[3, 4], [0, 1]]], 1
[[[1, 0], [0, 1]], [[1, 0], [0, -0.5]]], 3
n(5, 3, 4), 3
n(1, 1, 2), 2
n(12, 4, 6), 5
