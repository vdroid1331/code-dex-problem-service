=== Sample With the EDM Sampler | hard | Generative AI, Deep Learning | edm_sample(x: array, data: array, steps: int, low: float, high: float, rho: float) -> array
Turn noise into data with few steps. The noise levels are

```math
\sigma_i = \left( high^{1/\rho} + \frac{i}{steps - 1} \left( low^{1/\rho} - high^{1/\rho} \right) \right)^{\rho}
\qquad i = 0, \dots, steps - 1
```

and at the end `σ_steps = 0`. Here the perfect denoiser is known: for a point `x` with noise level σ, `D(x, σ)` is the weighted mean of the rows of `data`, with the weights `softmax(−|x − row|² / 2σ²)`.

Go from `σ_i` to `σ_{i+1}` for each `i` with Heun's method:

1. `d = (x − D(x, σ_i)) / σ_i` and `x' = x + (σ_{i+1} − σ_i) · d`.
2. If `σ_{i+1} > 0`, compute `d'` in the same way from `x'` and `σ_{i+1}`, and use `x' = x + (σ_{i+1} − σ_i) · (d + d') / 2` instead.

`x` has a row for each sample, which already contains noise of the level `σ_0`. Return the samples after all steps. There are at least 2 steps.
--- paper
[Elucidating the Design Space of Diffusion-Based Generative Models](https://arxiv.org/abs/2206.00364) (2022)
--- notes
The path from noise to data is nearly straight at high noise, so large steps are fine there, and ρ (often 7) puts most of the steps at low noise. Heun's second look at the slope costs twice as much for a step, but the error shrinks so much faster that fewer runs of the network are needed.
--- numpy
def edm_sample(x, data, steps, low, high, rho):
    i = np.arange(steps)
    sigma = (high ** (1 / rho) + i / (steps - 1) * (low ** (1 / rho) - high ** (1 / rho))) ** rho
    sigma = np.append(sigma, 0)
    def slope(x, s):
        z = -((x[:, None] - data) ** 2).sum(axis=2) / (2 * s ** 2)
        p = np.exp(z - z.max(axis=1, keepdims=True))
        return (x - p @ data / p.sum(axis=1, keepdims=True)) / s
    for now, after in zip(sigma[:-1], sigma[1:]):
        d = slope(x, now)
        guess = x + (after - now) * d
        if after > 0:
            guess = x + (after - now) * (d + slope(guess, after)) / 2
        x = guess
    return x
--- torch
def edm_sample(x, data, steps, low, high, rho):
    sigma = torch.lerp(torch.tensor(high ** (1 / rho)), torch.tensor(low ** (1 / rho)), torch.linspace(0, 1, steps)) ** rho
    sigma = F.pad(sigma, (0, 1))
    denoise = lambda x, s: F.scaled_dot_product_attention(x / s, data / s, data, attn_mask=-(data / s).square().sum(1) / 2, scale=1.0)
    for a, b in itertools.pairwise(sigma):
        # The same step in terms of the ratio of the noise levels
        clean = denoise(x, a)
        guess = clean + b / a * (x - clean)
        if b > 0:
            guess = x + (b - a) / 2 * ((x - clean) / a + (guess - denoise(guess, b)) / b)
        x = guess
    return x
--- tests
[[3.0]], [[1], [-1]], 2, 0.5, 2.0, 1.0
[[1, 2], [-3, 0]], [[1, 1], [0, 0], [-1, 1]], 3, 0.1, 3.0, 7.0
(5 * np.array(n(6, 2))).round(2).tolist(), n(10, 2), 8, 0.02, 5.0, 7.0
(10 * np.array(n(4, 3))).round(2).tolist(), n(20, 3), 12, 0.05, 10.0, 5.0
=== Faster Diffusion With DPM-Solver++ | hard | Generative AI, Deep Learning | dpm_solver(x: array, alphas: array, sigmas: array, clean: array) -> array
An old prediction isn't worthless: together with the new one, it tells how the prediction changes.

A noisy picture is `x_t = α_t · picture + σ_t · noise`. The steps go from index 0 (much noise) to the last one. `clean[i]` is the network's prediction of the picture at step `i`, already computed for you, for `i` from 0 to `len(alphas) − 2`. With `λ_i = ln(α_i / σ_i)` and `h_i = λ_i − λ_{i−1}`, go from step `i − 1` to step `i`:

```math
x_i = \frac{\sigma_i}{\sigma_{i-1}} \, x_{i-1} - \alpha_i \left( e^{-h_i} - 1 \right) D_i
```

where `D_1 = clean[0]`, and for later steps, with `r = h_{i−1} / h_i`:

```math
D_i = \left( 1 + \frac{1}{2r} \right) clean_{i-1} - \frac{1}{2r} \, clean_{i-2}
```

Return `x` after the last step.
--- paper
[DPM-Solver++: Fast Solver for Guided Sampling of Diffusion Probabilistic Models](https://arxiv.org/abs/2211.01095) (2022)
--- notes
The linear part of the path has an exact solution, so only the network's prediction has to be approximated, here by a straight line through the last two. The first step is the same as DDIM. Good pictures need about 20 steps instead of 1000, at one run of the network each.
--- numpy
def dpm_solver(x, alphas, sigmas, clean):
    lam = np.log(alphas / sigmas)
    for i in range(1, len(alphas)):
        h, d = lam[i] - lam[i - 1], clean[i - 1]
        if i > 1:
            r = (lam[i - 1] - lam[i - 2]) / h
            d = (1 + 1 / (2 * r)) * clean[i - 1] - clean[i - 2] / (2 * r)
        x = sigmas[i] / sigmas[i - 1] * x - alphas[i] * np.expm1(-h) * d
    return x
--- torch
def dpm_solver(x, alphas, sigmas, clean):
    # x / σ only ever gets additions, so all steps fit into one sum
    ratio = alphas / sigmas
    h = ratio.log().diff()
    d = clean.clone()
    d[1:] += (clean[1:] - clean[:-1]) * (h[1:] / h[:-1] / 2).view(-1, *[1] * x.dim())
    return sigmas[-1] * (x / sigmas[0] + torch.tensordot(ratio.diff(), d, dims=1))
--- tests
[1, 2], [0.5, 0.8], [0.8660254, 0.6], [[0.5, 0.5]]
[1.0], [0.2, 0.6, 0.9], [0.9797959, 0.8, 0.4358899], [[0.3], [0.5]]
n(3, 4), [round(math.sin(a), 6) for a in np.linspace(0.05, 1.5, 9)], [round(math.cos(a), 6) for a in np.linspace(0.05, 1.5, 9)], n(8, 3, 4)
n(5), [round(math.sin(a), 6) for a in np.linspace(0.02, 1.4, 21)], [round(math.cos(a), 6) for a in np.linspace(0.02, 1.4, 21)], n(20, 5)
=== Consistency Models | medium | Generative AI, Deep Learning | consistency(x: array, noise: array, sigma: array, w: array, low: float, data: float) -> array
Go from noise to a picture in a single step. A consistency model gives the same picture for every point on the way from it to the noise.

It has to give back its input unchanged at the lowest noise level `low`. This is built in with

```math
f(x, \sigma) = c_{skip} \, x + c_{out} \, F(x)
\qquad
c_{skip} = \frac{data^2}{(\sigma - low)^2 + data^2}
\qquad
c_{out} = \frac{data \, (\sigma - low)}{\sqrt{data^2 + \sigma^2}}
```

Here the network is just `F(x) = tanh(x · w)`. Begin with `f(x, σ_0)`. For each further level `σ_i`, which get smaller, add noise again and repeat:

```math
x \leftarrow f\left( x + \sqrt{\sigma_i^2 - low^2} \cdot noise_i, \; \sigma_i \right)
```

where `noise[0]` is for `σ_1`. `x` has a row for each picture. Return the pictures after the last level.
--- paper
[Consistency Models](https://arxiv.org/abs/2303.01469) (2023)
--- notes
At `σ = low`, `c_skip` is 1 and `c_out` is 0, whatever the network does. One step is enough for a picture, and two or three make it better. In training, the outputs for two neighboring noise levels of the same picture are pulled together.
--- numpy
def consistency(x, noise, sigma, w, low, data):
    def f(x, s):
        skip = data ** 2 / ((s - low) ** 2 + data ** 2)
        out = data * (s - low) / np.sqrt(data ** 2 + s ** 2)
        return skip * x + out * np.tanh(x @ w)
    x = f(x, sigma[0])
    for s, z in zip(sigma[1:], noise):
        x = f(x + np.sqrt(s ** 2 - low ** 2) * z, s)
    return x
--- torch
def consistency(x, noise, sigma, w, low, data):
    extra = (sigma ** 2 - low ** 2).sqrt()
    skip = 1 / (1 + ((sigma - low) / data) ** 2)
    out = (sigma - low) / torch.hypot(torch.ones(()), sigma / data)
    for i in range(len(sigma)):
        if i > 0: x = torch.add(x, noise[i - 1] * extra[i])
        x = torch.addcmul(skip[i] * x, out[i], (x @ w).tanh())
    return x
--- tests
[[2.0]], [[[1.0]]], [2.0, 0.5], [[0.5]], 0.002, 0.5
[[1, 2]], [], [3.0], [[1, 0], [0, 1]], 0.1, 1.0
n(4, 3), n(3, 4, 3), [80.0, 10.0, 2.0, 0.5], n(3, 3), 0.002, 0.5
n(6, 5), n(2, 6, 5), [5.0, 1.0, 0.1], n(5, 5), 0.1, 0.7
=== Add a Condition With ControlNet | medium | Generative AI, Computer Vision, Deep Learning | control_net(x: array, condition: array, w: array, copy: array, zero_in: array, zero_out: array) -> tuple(array, array)
Make a finished image model follow a sketch, without damaging it. The old block `y = x + tanh(x · w)` stays as it is. A copy of it with the weights `copy`, which are trained, gets the condition, and its result is added:

```math
y = x + \tanh(x w) + c \cdot zero_{out}
\qquad
c = h + \tanh(h \cdot copy)
\qquad
h = x + condition \cdot zero_{in}
```

`zero_in` and `zero_out` are matrices that begin with zeros. Return `y`, and the gradient of the sum of all numbers in `y` with respect to `zero_out`.
--- paper
[Adding Conditional Control to Text-to-Image Diffusion Models](https://arxiv.org/abs/2302.05543) (2023)
--- notes
With zeros, the new part adds exactly nothing, so training begins with a model that still works. It learns anyway: the gradient of `zero_out` is the sum over all rows of `c`, for each column, and `c` isn't 0. After the first step, the other parts get gradients, too.
--- numpy
def control_net(x, condition, w, copy, zero_in, zero_out):
    h = x + condition @ zero_in
    c = h + np.tanh(h @ copy)
    y = x + np.tanh(x @ w) + c @ zero_out
    return y, np.repeat(c.sum(axis=0)[:, None], zero_out.shape[1], axis=1)
--- torch
def control_net(x, condition, w, copy, zero_in, zero_out):
    block = lambda x, w: x + torch.tanh(x @ w)
    zero_out = zero_out.clone().requires_grad_(True)
    y = block(x, w) + block(x + condition @ zero_in, copy) @ zero_out
    y.sum().backward()
    return y.detach(), zero_out.grad
--- tests
[[1, 2]], [[1]], [[1, 0], [0, 1]], [[1, 0], [0, 1]], [[0, 0]], [[0, 0], [0, 0]]
[[1, 0], [0, 1]], [[1], [2]], [[0.5, 0], [0, 0.5]], [[1, 0], [0, 1]], [[0.1, 0.2]], [[0.3, 0], [0, 0.1]]
n(5, 4), n(5, 3), n(4, 4), n(4, 4), n(3, 4), n(4, 4)
n(8, 6), n(8, 2), n(6, 6), n(6, 6), [[0] * 6] * 2, [[0] * 6] * 6
=== Feature-wise Modulation | easy | Computer Vision, Deep Learning | film(x: array, condition: array, w: array, b: array) -> array
Let a question change how a network looks at a picture. `x` has the shape `(batch, channels, height, width)`, and `condition` a row for each picture, such as the vector of a question.

Compute `condition · w + b`, which has twice as many numbers as there are channels. The first half are the factors γ and the second half the offsets β, one for each channel. Return `γ · x + β`.
--- paper
[FiLM: Visual Reasoning with a General Conditioning Layer](https://arxiv.org/abs/1709.07871) (2017)
--- notes
A factor can turn a channel off, turn it up, or turn it around. Two numbers for each channel are enough to change what a whole network does. The same trick guides the style of generated pictures and tells diffusion models the noise level.
--- numpy
def film(x, condition, w, b):
    gamma, beta = np.split(condition @ w + b, 2, axis=1)
    return gamma[:, :, None, None] * x + beta[:, :, None, None]
--- torch
def film(x, condition, w, b):
    gamma, beta = F.linear(condition, w.T, b).chunk(2, dim=1)
    return torch.einsum("bc,bchw->bchw", gamma, x) + beta[..., None, None]
--- tests
[[[[1, 2]]]], [[1]], [[2, 1]], [0, 0.5]
[[[[1]], [[2]]]], [[1, 1]], [[1, 0, 0, 1], [1, 1, 1, 0]], [0, 0, 0, 0]
n(3, 4, 5, 5), n(3, 6), n(6, 8), n(8)
n(2, 8, 4, 6), n(2, 3), n(3, 16), n(16)
=== Positions in Two Dimensions | medium | Computer Vision, Deep Learning | positions_2d(height: int, width: int, size: int) -> array
A vision transformer cuts a picture into a grid of patches. Tell it where each of them was.

For one dimension, the position `p` becomes a vector of `size / 2` numbers: with `ω_i = 10000^(−i / (size / 4))` for `i = 0, …, size/4 − 1`, first all `sin(p · ω_i)`, and then all `cos(p · ω_i)`. A patch in row `r` and column `c` gets the vector of `c`, followed by the vector of `r`.

Return a matrix with a row for each patch, row by row of the grid. `size` is a multiple of 4.
--- paper
[Masked Autoencoders Are Scalable Vision Learners](https://arxiv.org/abs/2111.06377) (2021)
--- notes
Numbering the patches from 0 on works, too, but hides that a patch is as close to the one below as to the one beside it. Compute all rows and columns with `meshgrid` or `indices`, and then both halves with the same function.
--- numpy
def positions_2d(height, width, size):
    omega = 10000.0 ** (-np.arange(size // 4) / (size // 4))
    rows, columns = np.indices((height, width)).reshape(2, -1, 1)
    encode = lambda p: np.concatenate([np.sin(p * omega), np.cos(p * omega)], axis=1)
    return np.concatenate([encode(columns), encode(rows)], axis=1)
--- torch
def positions_2d(height, width, size):
    omega = torch.logspace(0, -4, size // 4 + 1)[:-1]
    waves = lambda n: torch.view_as_real(torch.polar(torch.ones(n, len(omega)), torch.outer(torch.arange(n).double(), omega))).flip(-1).mT.flatten(1)
    return torch.cat([waves(width).repeat(height, 1), waves(height).repeat_interleave(width, 0)], dim=1)
--- tests
1, 2, 4
2, 2, 8
3, 5, 12
8, 8, 32
=== GraphSAGE | medium | Graph, Deep Learning | graph_sage(x: array, neighbors: list, w: array, pool: array) -> array
Learn how to combine a node with its neighbors, instead of learning a vector for each node. Then the network also works for nodes that it has never seen.

`x` has a row for each node, and `neighbors[i]` the sampled neighbors of node `i`, which may contain a node several times or be empty. For each node:

1. Take the largest value of each column of `relu(x_j · pool)` over its neighbors `j`, or zeros if it has none.
2. Put its own row `x_i` and this vector next to each other, and multiply with `w`.
3. Apply `relu`, and divide by the length of the result, but at least by `1e-12`.
--- paper
[Inductive Representation Learning on Large Graphs](https://arxiv.org/abs/1706.02216) (2017)
--- notes
Taking a fixed number of random neighbors keeps the work small, even if a node has millions of them. The maximum doesn't depend on the order or the number of neighbors, and neither would a mean.
--- numpy
def graph_sage(x, neighbors, w, pool):
    hidden = np.maximum(x @ pool, 0)
    around = np.array([hidden[part].max(axis=0) if part else np.zeros(pool.shape[1]) for part in neighbors])
    y = np.maximum(np.concatenate([x, around], axis=1) @ w, 0)
    return y / np.maximum(np.linalg.norm(y, axis=1, keepdims=True), 1e-12)
--- torch
def graph_sage(x, neighbors, w, pool):
    owner = torch.tensor([i for i, part in enumerate(neighbors) for _ in part], dtype=torch.long)
    source = torch.tensor([j for part in neighbors for j in part], dtype=torch.long)
    messages = F.relu(x[source] @ pool)
    # Nothing is below 0, so zeros as the start don't change a maximum
    around = torch.zeros(len(x), pool.shape[1]).scatter_reduce(0, owner[:, None].expand_as(messages), messages, "amax")
    return F.normalize(F.relu(torch.hstack([x, around]) @ w), dim=1)
--- tests
[[1, 0], [0, 1], [1, 1]], [[1, 2], [0], []], [[1, 0], [0, 1], [1, 1], [0, 1]], [[1, 0], [0, 1]]
[[1], [2]], [[1], [0]], [[3], [4]], [[1]]
n(8, 4), [i(0, 8, 3) for _ in range(8)], n(9, 6), n(4, 5)
n(15, 6), [i(0, 15, j % 4) if j % 4 else [] for j in range(15)], n(10, 8), n(6, 4)
=== Graph Isomorphism Network | medium | Graph, Deep Learning | gin(x: array, edges: list, eps: array, w: arrays, graph: ints) -> array
Which graph network can tell the most graphs apart? One that adds up the neighbors, instead of taking their mean or maximum.

`edges` has pairs of nodes, which are connected in both directions. In each layer `l`, every node gets

```math
h_i \leftarrow \operatorname{relu}\left( \left( (1 + \epsilon_l) \, h_i + \sum_{j \in N(i)} h_j \right) W_l \right)
```

beginning with the rows of `x`. For the result, add up the rows of all nodes of each graph, where `graph[i]` is the graph of node `i`. Do this for `x` itself and after each layer, and put all these sums next to each other. Return a matrix with a row for each graph.
--- paper
[How Powerful are Graph Neural Networks?](https://arxiv.org/abs/1810.00826) (2018)
--- notes
A mean can't see the difference between two equal neighbors and three. A sum can, and so the network is as powerful as a classic test for equal graphs that colors nodes round by round. Several graphs of a batch are simply one large graph without edges between them.
--- numpy
def gin(x, edges, eps, w, graph):
    adjacent, member = np.zeros((len(x), len(x))), np.eye(graph.max() + 1)[graph].T
    for a, b in edges:
        adjacent[a, b] = adjacent[b, a] = 1
    parts = [member @ x]
    for e, matrix in zip(eps, w):
        x = np.maximum(((1 + e) * x + adjacent @ x) @ matrix, 0)
        parts.append(member @ x)
    return np.concatenate(parts, axis=1)
--- torch
def gin(x, edges, eps, w, graph):
    a, b = torch.tensor(edges).T
    source, target = torch.cat([a, b]), torch.cat([b, a])
    readout = lambda h: torch.zeros(int(graph.max()) + 1, h.shape[1]).index_add(0, graph, h)
    parts = [readout(x)]
    for e, matrix in zip(eps, w):
        x = F.relu(x.mul(1 + e).index_add(0, target, x[source]) @ matrix)
        parts.append(readout(x))
    return torch.hstack(parts)
--- tests
[[1], [1], [1]], [[0, 1], [1, 2]], [0.0], [[[1]]], [0, 0, 0]
[[1, 0], [0, 1], [1, 1]], [[0, 1]], [0.5, 0], [[[1, 1], [0, 1]], [[1, 0], [-1, 1]]], [0, 0, 1]
n(10, 3), [[j, (j + 1) % 5] for j in range(5)] + [[5, 6], [6, 7], [5, 8], [8, 9]], [0.1, -0.2], [n(3, 4), n(4, 4)], [0] * 5 + [1] * 5
n(12, 5), [[a, b] for a in range(12) for b in range(a) if a // 4 == b // 4 and (a + b) % 3], [0.3], [n(5, 6)], [j // 4 for j in range(12)]
=== Walks of Node2Vec | medium | Graph, Machine Learning | walk_chances(edges: list, before: int, now: int, p: float, q: float) -> array
Treat walks through a network like sentences, and word2vec learns vectors for the nodes. How the walk goes on depends on where it came from.

The walk came from `before` and is at `now`. For each neighbor `x` of `now`, the weight is `1/p` if `x` is `before`, 1 if `x` is a neighbor of `before`, and `1/q` otherwise. `edges` has pairs of nodes, connected in both directions.

Return the probability of each node to be the next one: the weights divided by their sum, and 0 for nodes that aren't neighbors of `now`. The nodes are numbered from 0, and the largest number is in an edge.
--- paper
[node2vec: Scalable Feature Learning for Networks](https://arxiv.org/abs/1607.00653) (2016)
--- notes
A small `q` drives the walk away from where it was, so nodes of the same community meet. A large `q` keeps it near, which shows the role of a node, such as being a center.
--- numpy
def walk_chances(edges, before, now, p, q):
    size = np.max(edges) + 1
    near = np.zeros((size, size), dtype=bool)
    for a, b in edges:
        near[a, b] = near[b, a] = True
    weights = np.where(near[before], 1, 1 / q)
    weights[before] = 1 / p
    weights = weights * near[now]
    return weights / weights.sum()
--- torch
def walk_chances(edges, before, now, p, q):
    around = collections.defaultdict(set)
    for a, b in edges:
        around[a].add(b)
        around[b].add(a)
    weights = torch.zeros(max(around) + 1)
    for x in around[now]:
        weights[x] = 1 / p if x == before else 1.0 if x in around[before] else 1 / q
    return F.normalize(weights, p=1, dim=0)
--- tests
[[0, 1], [1, 2], [0, 2], [1, 3]], 0, 1, 2.0, 0.5
[[0, 1], [1, 2]], 0, 1, 1.0, 1.0
[[a, b] for a in range(10) for b in range(a) if (a * b + a) % 3 == 1 or b == a - 1], 4, 5, 4.0, 0.25
[[a, b] for a in range(16) for b in range(a) if (a * 5 + b * 3) % 4 == 0 or b == a - 1], 9, 8, 0.5, 2.0
=== Twin Delayed DDPG | hard | Reinforcement Learning, Deep Learning | td3_targets(next_states: array, rewards: array, ended: bools, actor: array, critics: arrays, noise: array, sigma: float, clip: float, gamma: float) -> tuple(array, array)
Learning with continuous actions tends to believe in values that are far too good. TD3 has three cures, and two of them are in the targets.

For each row of `next_states`:

1. The actor chooses `a = tanh(state · actor)`. Add noise: `noise · sigma`, limited to the range from `−clip` to `clip`. Then limit the action itself to the range from −1 to 1.
2. Each critic is a vector that rates `state` and `action` next to each other: `Q = critic · [state, action]`. Take the smaller of the two values.
3. The target is `reward + gamma · Q`, or just the reward if the game has `ended`.

Return the targets and the chosen actions.
--- paper
[Addressing Function Approximation Error in Actor-Critic Methods](https://arxiv.org/abs/1802.09477) (2018)
--- notes
An actor looks for the action with the best value, so it finds exactly the errors that are too high. The minimum of two critics takes them back. The noise makes similar actions have similar values, so a narrow peak can't be exploited. The third cure is to train the actor less often than the critics.
--- numpy
def td3_targets(next_states, rewards, ended, actor, critics, noise, sigma, clip, gamma):
    actions = np.tanh(next_states @ actor) + np.clip(noise * sigma, -clip, clip)
    actions = np.clip(actions, -1, 1)
    both = np.concatenate([next_states, actions], axis=1)
    q = np.minimum(both @ critics[0], both @ critics[1])
    return rewards + gamma * ~ended * q, actions
--- torch
def td3_targets(next_states, rewards, ended, actor, critics, noise, sigma, clip, gamma):
    actions = ((next_states @ actor).tanh() + (noise * sigma).clamp(-clip, clip)).clamp(-1, 1)
    q = (torch.hstack([next_states, actions]) @ torch.stack(critics).T).amin(1)
    return torch.where(ended, rewards, rewards + gamma * q), actions
--- tests
[[1, 0], [0, 1]], [1, 2], [False, True], [[1], [2]], [[1, 0, 1], [0, 1, 2]], [[1], [-3]], 0.2, 0.5, 0.9
[[0.5]], [0], [False], [[3]], [[1, 1], [1, -1]], [[4]], 0.5, 1.0, 1.0
n(10, 4), n(10), b(10), n(4, 2), [n(6), n(6)], n(10, 2), 0.2, 0.3, 0.99
n(20, 6), n(20), b(20), n(6, 3), [n(9), n(9)], n(20, 3), 0.5, 0.5, 0.95
=== Learn From Failure With Hindsight | medium | Reinforcement Learning | relabel(states: array, goals: array, future: ints, reach: float) -> tuple(array, array)
A robot arm misses its goal again and again and never gets a reward. But it did reach some place. So pretend that this was the goal.

`states` has the `n + 1` places of an attempt with `n` steps, and `goals[t]` the goal at step `t`. The reward of step `t` is 0 if the distance of `states[t + 1]` to the goal is less than `reach`, or else −1.

For each step `t`, compute the reward for the original goal, and also for the new goal `states[future[t]]`, a place that was reached at that time or later. Return both reward vectors: first the original, and then the relabeled one.
--- paper
[Hindsight Experience Replay](https://arxiv.org/abs/1707.01495) (2017)
--- notes
Both versions go into the memory, and the network gets the goal as an input. It first learns to reach places by accident, and then to reach any place on purpose. This only works with methods that can learn from what other policies did, such as DQN or DDPG.
--- numpy
def relabel(states, goals, future, reach):
    reward = lambda goal: np.where(np.linalg.norm(states[1:] - goal, axis=1) < reach, 0, -1)
    return reward(goals), reward(states[future])
--- torch
def relabel(states, goals, future, reach):
    options = torch.stack([goals, states[future]])
    near = (options - states[1:]).square().sum(2) < reach ** 2
    return tuple(near.long() - 1)
--- tests
[[0, 0], [1, 0], [2, 0]], [[5, 5], [2, 0.05]], [2, 2], 0.1
[[0], [3], [1]], [[3], [3]], [1, 2], 1.0
n(16, 2), n(15, 2), [int(min(t + 1 + t % 3, 15)) for t in range(15)], 1.2
u(0, 5, 31, 3), u(0, 5, 30, 3), [int(min(t + 1 + (t * 7) % 5, 30)) for t in range(30)], 1.5
=== Conservative Q-Learning | medium | Reinforcement Learning, Deep Learning | cql_loss(q: array, actions: ints, targets: array, alpha: float) -> tuple(float, float)
Learn only from recorded data, without ever trying anything. The danger: an action that nobody has tried may look wonderful, and nothing in the data says otherwise.

`q` has a row for each recorded step and a column for each action, `actions[i]` is what was done, and `targets[i]` the value that Q-learning wants for it. Return

- the usual loss: half the mean of `(q[i, actions[i]] − targets[i])²`,
- the whole loss: the usual one plus `alpha` times the mean of `ln Σ_a e^(q[i, a]) − q[i, actions[i]]`.
--- paper
[Conservative Q-Learning for Offline Reinforcement Learning](https://arxiv.org/abs/2006.04779) (2020)
--- notes
The new part is the cross-entropy with the recorded action as the right answer. It pushes the values of all actions down and those of recorded ones up. So the learned values are rather too low than too high, and the policy stays with what the data knows.
--- numpy
def cql_loss(q, actions, targets, alpha):
    chosen, most = q[np.arange(len(q)), actions], q.max(axis=1)
    usual = ((chosen - targets) ** 2).mean() / 2
    total = most + np.log(np.exp(q - most[:, None]).sum(axis=1))
    return usual, usual + alpha * (total - chosen).mean()
--- torch
def cql_loss(q, actions, targets, alpha):
    usual = F.mse_loss(q.gather(1, actions[:, None])[:, 0], targets) / 2
    return usual, usual + alpha * F.cross_entropy(q, actions)
--- tests
[[1, 2], [0, 0]], [0, 1], [1.5, 1], 1.0
[[5, 1, 1]], [0], [5], 0.5
n(16, 4), i(0, 4, 16), n(16), 0.1
(50 * np.array(n(32, 6))).round(1).tolist(), i(0, 6, 32), n(32), 5.0
=== Distributional Learning With C51 | hard | Reinforcement Learning, Deep Learning | project_returns(next_prob: array, rewards: array, ended: bools, gamma: float, low: float, high: float) -> array
Don't only learn the average return of an action, but how likely each return is. "Always 5" and "0 or 10" aren't the same.

A distribution is a row of probabilities for `n` fixed values ("atoms") `z_j`, evenly spaced from `low` to `high`. `next_prob` has a row for each step: the distribution of the next state for its best action.

After a step, atom `z_j` becomes `reward + gamma · z_j`, or just `reward` if the game has `ended`, limited to the range from `low` to `high`. That is usually between two atoms. So share its probability among both, more for the nearer one: with `b = (value − low) / spacing`, the atom `⌊b⌋` gets the share `1 − (b − ⌊b⌋)` and the next one gets the rest.

Return the new distributions.
--- paper
[A Distributional Perspective on Reinforcement Learning](https://arxiv.org/abs/1707.06887) (2017)
--- notes
A common mistake: if `b` is a whole number and the code uses the floor and the ceiling of `b` with the shares `ceil − b` and `b − floor`, both are 0, and probability disappears. The network is then trained with the cross-entropy to these distributions.
--- numpy
def project_returns(next_prob, rewards, ended, gamma, low, high):
    count = next_prob.shape[1]
    z = np.linspace(low, high, count)
    value = np.clip(rewards[:, None] + gamma * ~ended[:, None] * z, low, high)
    b = (value - low) / (high - low) * (count - 1)
    lower = np.minimum(np.floor(b).astype(int), count - 2)
    share, rows = b - lower, np.arange(len(b))[:, None]
    result = np.zeros_like(next_prob)
    np.add.at(result, (rows, lower), next_prob * (1 - share))
    np.add.at(result, (rows, lower + 1), next_prob * share)
    return result
--- torch
def project_returns(next_prob, rewards, ended, gamma, low, high):
    count = next_prob.shape[1]
    z = torch.linspace(low, high, count)
    value = (rewards[:, None] + gamma * (~ended)[:, None] * z).clamp(low, high)
    # The share of each pair of atoms falls linearly with their distance
    share = (1 - (value[:, :, None] - z).abs() * (count - 1) / (high - low)).clamp(min=0)
    return torch.einsum("ij,ijk->ik", next_prob, share)
--- tests
[[0.5, 0.5, 0]], [1], [False], 0.5, 0.0, 2.0
[[0.2, 0.3, 0.5], [1, 0, 0]], [0.5, 1], [False, True], 1.0, -1.0, 1.0
prob(8, 11), n(8), b(8), 0.9, -3.0, 3.0
prob(16, 51), u(-12, 12, 16), b(16), 0.99, -10.0, 10.0
=== Curiosity by Distillation | medium | Reinforcement Learning, Deep Learning | novelty(states: array, target: array, start: array, rate: float) -> tuple(array, array)
In some games the first reward comes after a hundred right moves. So reward an agent for seeing something new.

`target` is a random matrix that never changes, and a second one, beginning with `start`, learns to imitate it. The bonus for a state `s` (a row of `states`) is the mean of the squares of `s · second − s · target`. After each state, in their order, take one step of gradient descent for its bonus with the step size `rate`, so the bonus of a state is computed before learning from it.

Return the bonuses divided by their standard deviation (over all of them, divided by the count), and the second matrix after all states.
--- paper
[Exploration by Random Network Distillation](https://arxiv.org/abs/1810.12894) (2018)
--- notes
The imitation is good for states that were seen often and bad for new ones, so its error measures novelty. The gradient is `2/k · sᵀ (s · second − s · target)`, where `k` is the number of outputs. Predicting the next picture instead would fail in front of a noisy TV, which is always new.
--- numpy
def novelty(states, target, start, rate):
    second, bonus = start.copy(), []
    for s in states:
        error = s @ (second - target)
        bonus.append((error ** 2).mean())
        second -= rate * 2 / len(error) * np.outer(s, error)
    return np.array(bonus) / np.std(bonus), second
--- torch
def novelty(states, target, start, rate):
    second, bonus = start.clone().requires_grad_(True), []
    optimizer = torch.optim.SGD([second], lr=rate)
    for s in states:
        loss = F.mse_loss(s @ second, s @ target)
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()
        bonus.append(loss.detach())
    bonus = torch.stack(bonus)
    return bonus / bonus.std(correction=0), second.detach()
--- tests
[[1, 0], [1, 0], [0, 1]], [[1], [2]], [[0], [0]], 0.25
[[1], [2]], [[1, 1]], [[0, 3]], 0.1
n(12, 4), n(4, 5), n(4, 5), 0.1
n(30, 6), n(6, 8), n(6, 8), 0.05
=== Best Arm by Thompson Sampling | medium | Reinforcement Learning, Statistics | thompson(normals: array, results: list) -> tuple(ints, array)
You have several ads and want to show the one that people click on most, while you still find out which one that is. Choose each ad as often as it is likely to be the best.

For each ad, count its clicks and its misses, both beginning with 1: `a` and `b`. Its click rate has the mean `m = a / (a + b)` and the variance `m (1 − m) / (a + b + 1)`. In round `t`, draw a guess for each ad `k`: `m + normals[t][k] · √variance`. Show the ad with the highest guess (the first one if several are equal).

The outcome is the next number of `results[k]`, which has the outcomes of ad `k` in the order in which it is shown: 1 for a click, or else 0. Return the ad for each round, and the means `m` of all ads at the end.
--- notes
An ad with few tries has a wide range, so its guess is sometimes very high, and it gets another chance. The more tries it has, the narrower the range, and bad ads die out by themselves. The exact version draws from a beta distribution, and here a normal one with the same mean and variance stands in for it.
--- numpy
def thompson(normals, results):
    arms = normals.shape[1]
    a, b, chosen = np.ones(arms), np.ones(arms), []
    for row in normals:
        m = a / (a + b)
        arm = (m + row * np.sqrt(m * (1 - m) / (a + b + 1))).argmax()
        click = results[arm][chosen.count(arm)]
        chosen.append(arm)
        a[arm] += click
        b[arm] += 1 - click
    return chosen, a / (a + b)
--- torch
def thompson(normals, results):
    counts, chosen = torch.ones(normals.shape[1], 2), []
    queues = [iter(part) for part in results]
    for row in normals:
        beta = torch.distributions.Beta(counts[:, 0], counts[:, 1])
        arm = int((beta.mean + row * beta.stddev).argmax())
        counts[arm, 1 - next(queues[arm])] += 1
        chosen.append(arm)
    return chosen, counts[:, 0] / counts.sum(1)
--- tests
[[0.5, -1], [0.1, 0.2], [0, 0]], [[0, 1, 1], [1, 1, 0]]
[[1, 1.5, 2], [0, 0, 0]], [[1, 1], [0, 0], [0, 1]]
n(40, 3), [i(0, 2, 40), [int(j % 4 > 0) for j in range(40)], i(0, 2, 40)]
n(100, 5), [[int(j % 5 <= k) for j in range(100)] for k in range(5)]
=== Kolmogorov-Arnold Layer | hard | Deep Learning, Math | kan_layer(x: array, grid: array, coefficients: array, degree: int) -> array
In a normal network, the weights are learned and the functions between them are fixed. Here it is the other way round: each connection learns a function of its own, and nodes only add.

`grid` has ascending numbers `t`. From them, build the B-splines, which are bumps that overlap:

```math
B_{i,0}(x) = 1 \text{ if } t_i \le x < t_{i+1}, \text{ or else } 0
```

```math
B_{i,d}(x) = \frac{x - t_i}{t_{i+d} - t_i} B_{i,d-1}(x) + \frac{t_{i+d+1} - x}{t_{i+d+1} - t_{i+1}} B_{i+1,d-1}(x)
```

up to `d = degree`, which leaves `len(grid) − degree − 1` of them. `coefficients` has the shape `(outputs, inputs, splines)`. Return for each row of `x` and each output `o` the sum over all inputs `j` and splines `i` of `coefficients[o][j][i] · B_i(x_j)`.
--- paper
[KAN: Kolmogorov-Arnold Networks](https://arxiv.org/abs/2404.19756) (2024)
--- notes
Each degree needs one spline fewer, so slices of the arrays do it for all inputs at once. A spline is 0 nearly everywhere, so a change of one coefficient only changes the function nearby. The learned functions can be drawn, and sometimes read as a formula.
--- numpy
def kan_layer(x, grid, coefficients, degree):
    x, t = x[..., None], grid
    b = ((x >= t[:-1]) & (x < t[1:])).astype(float)
    for d in range(1, degree + 1):
        left = (x - t[:-d - 1]) / (t[d:-1] - t[:-d - 1])
        right = (t[d + 1:] - x) / (t[d + 1:] - t[1:-d])
        b = left * b[..., :-1] + right * b[..., 1:]
    return np.einsum("nji,oji->no", b, coefficients)
--- torch
def kan_layer(x, grid, coefficients, degree):
    t = grid.tolist()
    @functools.lru_cache(None)
    def spline(i, d):
        if d == 0:
            return ((x >= t[i]) & (x < t[i + 1])).double()
        return (x - t[i]) / (t[i + d] - t[i]) * spline(i, d - 1) + (t[i + d + 1] - x) / (t[i + d + 1] - t[i + 1]) * spline(i + 1, d - 1)
    b = torch.stack([spline(i, degree) for i in range(len(t) - degree - 1)], dim=-1)
    return b.flatten(1) @ coefficients.flatten(1).T
--- tests
[[0.5], [1.5]], [0, 1, 2, 3], [[[1, 2]]], 1
[[1.2, 0.3]], [0, 1, 2, 3, 4], [[[1, 0], [2, 1]], [[0, 1], [1, 1]]], 2
u(-1, 1, 10, 3), np.linspace(-2.2, 2.2, 12).round(3).tolist(), n(4, 3, 8), 3
u(-1, 1, 6, 5), np.linspace(-1.5, 1.5, 9).round(4).tolist(), n(2, 5, 6), 2
=== Private Training With DP-SGD | medium | Deep Learning, Optimization | private_step(w: array, x: array, y: array, limit: float, sigma: float, noise: array, rate: float) -> tuple(array, int)
A model may remember a single patient. Make sure that no example can have more than a small influence, and hide that in noise.

The model is the linear regression `x · w` with the loss `(x_i · w − y_i)²` for example `i`:

1. Compute the gradient of each example on its own.
2. Divide it by `max(1, length / limit)`, where `length` is its Euclidean norm.
3. Add them all up, and add `sigma · limit · noise`.
4. Divide by the number of examples, and take a step against it with the step size `rate`.

Return the new weights, and how many gradients were longer than `limit`.
--- paper
[Deep Learning with Differential Privacy](https://arxiv.org/abs/1607.00133) (2016)
--- notes
Clipping the sum of all gradients wouldn't help, since one example could still dominate it. The noise fits the limit: whether somebody was in the data changes the sum by at most `limit`, and the noise is about as large. For real networks, `vmap` computes the separate gradients.
--- numpy
def private_step(w, x, y, limit, sigma, noise, rate):
    gradients = 2 * (x @ w - y)[:, None] * x
    length = np.linalg.norm(gradients, axis=1)
    clipped = gradients / np.maximum(1, length / limit)[:, None]
    total = clipped.sum(axis=0) + sigma * limit * noise
    return w - rate * total / len(x), (length > limit).sum()
--- torch
def private_step(w, x, y, limit, sigma, noise, rate):
    loss = lambda w, a, b: (a @ w - b).square()
    gradients = torch.vmap(torch.func.grad(loss), in_dims=(None, 0, 0))(w, x, y)
    clipped = torch.renorm(gradients, 2, 0, limit)
    count = (gradients.norm(dim=1) > limit).sum()
    return w - rate * (clipped.mean(0) + sigma * limit * noise / len(x)), count
--- tests
[0, 0], [[1, 0], [0, 1]], [1, 0.1], 1.0, 0.0, [0, 0], 1.0
[1], [[1], [2]], [1.5, 0], 2.0, 0.5, [1], 0.1
n(5), n(20, 5), n(20), 1.0, 1.1, n(5), 0.1
n(8), n(40, 8), n(40), 5.0, 0.7, n(8), 0.5
=== Federated Averaging | medium | Deep Learning, Optimization | federated_round(w: array, x: arrays, y: arrays, chosen: ints, epochs: int, rate: float) -> array
Phones train a shared keyboard model, and nobody's texts ever leave a phone.

`x[k]` and `y[k]` are the examples of phone `k`, and the model is the linear regression `x · w` with the mean of `(x_i · w − y_i)²` as its loss. Each phone in `chosen` begins with the shared weights `w` and takes `epochs` steps of gradient descent on all of its own examples, with the step size `rate`.

Return the new shared weights: the average of the weights of these phones, where a phone counts as much as it has examples.
--- paper
[Communication-Efficient Learning of Deep Networks from Decentralized Data](https://arxiv.org/abs/1602.05629) (2016)
--- notes
With a single step on each phone, this is exactly gradient descent on all of their data. More steps save slow and expensive messages, but the phones drift apart if their data differs a lot. The updates can still give something away, so real systems add encryption and noise.
--- numpy
def federated_round(w, x, y, chosen, epochs, rate):
    total, count = 0, 0
    for k in chosen:
        local = w.copy()
        for _ in range(epochs):
            local -= rate * 2 / len(x[k]) * x[k].T @ (x[k] @ local - y[k])
        total, count = total + len(x[k]) * local, count + len(x[k])
    return total / count
--- torch
def federated_round(w, x, y, chosen, epochs, rate):
    results, sizes = [], []
    for k in chosen.tolist():
        local = w.clone().requires_grad_(True)
        optimizer = torch.optim.SGD([local], lr=rate)
        for _ in range(epochs):
            optimizer.zero_grad()
            F.mse_loss(x[k] @ local, y[k]).backward()
            optimizer.step()
        results.append(local.detach())
        sizes.append(len(x[k]))
    return torch.tensor(sizes, dtype=torch.float64) @ torch.stack(results) / sum(sizes)
--- tests
[0], [[[1]], [[1], [2]]], [[1], [2, 4]], [0, 1], 1, 0.1
[1, 1], [[[1, 0]], [[0, 1]], [[1, 1]]], [[2], [3], [0]], [0, 2], 2, 0.25
n(4), [n(5, 4), n(9, 4), n(3, 4)], [n(5), n(9), n(3)], [2, 0, 1], 5, 0.05
n(6), [n(4 + 3 * c, 6) for c in range(5)], [n(4 + 3 * c) for c in range(5)], [1, 3, 4], 10, 0.02
=== Add Gradients in a Ring | medium | Deep Learning, Simulation | ring_all_reduce(gradients: array) -> tuple(array, int)
Several graphics cards train together, and each needs the sum of all gradients. Sending everything to one of them would make it the bottleneck. In a ring, all of them send equally much.

Row `d` of `gradients` belongs to device `d`, and is cut into `n` equal parts, where `n` is the number of devices. Everybody sends to device `d + 1`, and the last one to device 0. All sending in a step happens at the same time:

1. **Add:** in step `s = 0, …, n − 2`, device `d` sends its part `(d − s) mod n`, and the receiver adds it to its own part.
2. **Spread:** in step `s = 0, …, n − 2`, device `d` sends its part `(d + 1 − s) mod n`, and the receiver replaces its own part.

Return what all devices have after the first phase, as a matrix, and how many numbers each device has sent in both phases together. The second phase then gives everybody the sum.
--- paper
[Horovod: fast and easy distributed deep learning in TensorFlow](https://arxiv.org/abs/1802.05799) (2018)
--- notes
After the first phase, device `d` has the complete sum of part `(d + 1) mod n`, and incomplete sums of the others. Each device sends `2 (n − 1) / n` times the size of the gradient. That is nearly the same for 4 and for 400 devices.
--- numpy
def ring_all_reduce(gradients):
    n = len(gradients)
    parts = gradients.reshape(n, n, -1).copy()
    d = np.arange(n)
    for s in range(n - 1):
        part = (d - s) % n
        parts[(d + 1) % n, part] += parts[d, part]
    return parts.reshape(n, -1), 2 * (n - 1) * parts.shape[2]
--- torch
def ring_all_reduce(gradients):
    # Part p starts at device p and collects what it meets on its way
    n = len(gradients)
    parts = gradients.unflatten(1, (n, -1)).clone()
    for p in range(n):
        way = [(p + step) % n for step in range(n)]
        parts[way, p] = parts[way, p].cumsum(0)
    return parts.flatten(1), 2 * (gradients.shape[1] - gradients.shape[1] // n)
--- tests
[[1, 2], [3, 4]]
[[1, 0, 0], [0, 1, 0], [1, 1, 1]]
n(4, 12)
n(7, 21)
=== Less Memory With Checkpoints | hard | Deep Learning, Dynamic Programming | checkpoints(sizes: ints, limit: int) -> int
Training needs the output of every layer twice: forward, and again on the way back. To save memory, keep only some of them, and compute the others again when they are needed.

Layer `i` has the output size `sizes[i]`. Choose which layers to keep. The last one is always kept. This cuts the network into pieces, each ending with a kept layer. On the way back, the outputs of one piece at a time are computed again. So the memory needed is the sum of all kept sizes, plus the largest sum of the sizes that aren't kept within one piece.

Every layer that isn't kept is computed twice. Return the smallest number of such layers for which the memory is at most `limit`, or −1 if there is no way.
--- paper
[Training Deep Nets with Sublinear Memory Cost](https://arxiv.org/abs/1604.06174) (2016)
--- notes
Try every possible largest sum `m` of a piece: there are at most `n²` of them. For each one, dynamic programming finds the best choice: `best[i][k]` is the smallest sum of kept sizes, if layer `i` is kept and `k` layers so far aren't. With equal sizes, keeping every `√n`-th layer needs only about `2√n` instead of `n`.
--- numpy
def checkpoints(sizes, limit):
    n, sums = len(sizes), np.concatenate([[0], np.cumsum(sizes)])
    answer = n + 1
    for most in {int(sums[b] - sums[a]) for a in range(n) for b in range(a, n)}:
        best = np.full((n + 1, n + 1), np.inf)  # after layer i - 1 was kept, with k others dropped
        best[0, 0] = 0
        for i in range(1, n + 1):
            for j in range(i):  # the kept one before
                if sums[i - 1] - sums[j] > most: continue
                dropped = i - 1 - j
                best[i, dropped:] = np.minimum(best[i, dropped:], best[j, :n + 1 - dropped] + sizes[i - 1])
        fits = np.flatnonzero(best[n] + most <= limit)
        if len(fits): answer = min(answer, int(fits[0]))
    return answer if answer <= n else -1
--- check
def checkpoints(sizes, limit):
    # All possible choices, from few dropped layers to many. Bit i is set if layer i is dropped
    n, sizes = len(sizes), sizes.tolist()
    for dropped in range(n):
        for choice in itertools.combinations(range(n - 1), dropped):
            choice, piece, most = set(choice), 0, 0
            for i, size in enumerate(sizes):
                piece = piece + size if i in choice else 0
                most = max(most, piece)
            if sum(size for i, size in enumerate(sizes) if i not in choice) + most <= limit: return dropped
    return -1
--- tests
[1, 1, 1, 1], 3
[4, 1, 1], 10
[5, 3, 8, 2, 7, 1], 14
[5, 5], 9
i(1, 20, 12), 70
i(1, 9, 14), 30
[1, 1, 1, 1, 1, 1, 1, 1, 1], 5
=== Decision Transformer | medium | Reinforcement Learning, Generative AI | decision_tokens(rewards: array, states: array, actions: array, wr: array, ws: array, wa: array, context: int) -> tuple(array, array)
Treat a game as a text: "I want 100 points. I see this. I do that." A language model can then continue it with a good action.

`rewards` has a number for each step, and `states` and `actions` a row. The return-to-go of a step is the sum of all rewards from this step to the end. Turn it into a vector by multiplying with the vector `wr`, the state by `states[t] · ws`, and the action by `actions[t] · wa`.

Return the returns-to-go of all steps, and the input of the model for the last `context` steps: the three vectors of each step, one below the other in the order return, state, action. If there are fewer steps, put rows of zeros in front, so that there are always `3 · context` rows.
--- paper
[Decision Transformer: Reinforcement Learning via Sequence Modeling](https://arxiv.org/abs/2106.01345) (2021)
--- notes
Stacking the three along a new axis and then flattening gives the right order. For playing, start with the return that you want to have, and subtract each reward that you get. No value function or policy gradient is needed.
--- numpy
def decision_tokens(rewards, states, actions, wr, ws, wa, context):
    togo = np.cumsum(rewards[::-1])[::-1]
    tokens = np.stack([togo[:, None] * wr, states @ ws, actions @ wa], axis=1).reshape(-1, len(wr))
    tokens = tokens[-3 * context:]
    return togo, np.vstack([np.zeros((3 * context - len(tokens), len(wr))), tokens])
--- torch
def decision_tokens(rewards, states, actions, wr, ws, wa, context):
    togo = rewards.sum() - rewards.cumsum(0) + rewards
    result = torch.zeros(3 * context, len(wr))
    steps = min(context, len(rewards))
    for place, values in enumerate((torch.outer(togo, wr), states @ ws, actions @ wa)):
        result[3 * (context - steps) + place::3] = values[-steps:]
    return togo, result
--- tests
[1, 0, 2], [[1], [2], [3]], [[1], [0], [1]], [1, 0], [[0, 1]], [[1, 1]], 2
[5], [[1, 2]], [[3]], [2], [[1], [1]], [[1]], 2
n(10), n(10, 4), n(10, 2), n(6), n(4, 6), n(2, 6), 5
n(6), n(6, 3), n(6, 3), n(8), n(3, 8), n(3, 8), 9
=== Natural Gradient of TRPO | hard | Reinforcement Learning, Optimization, Linear Algebra | natural_step(gradient: array, fisher: array, limit: float, rounds: int) -> tuple(array, array)
How far can a policy change without falling apart? Measure the change by how different its behavior gets, and not by the weights.

`fisher` is the symmetric matrix `F`, for which a step `s` changes the behavior by about `½ sᵀ F s`. The best direction is `x = F⁻¹ · gradient`. In real networks `F` is much too large to store, but `F · v` can be computed for any vector `v`. So find `x` with `rounds` rounds of conjugate gradients, beginning with `x = 0`, `r = p = gradient`:

```math
\alpha = \frac{r \cdot r}{p \cdot F p}
\qquad
x \leftarrow x + \alpha p
\qquad
r' = r - \alpha F p
\qquad
p \leftarrow r' + \frac{r' \cdot r'}{r \cdot r} \, p
```

Return `x`, and the step `√(2 · limit / (xᵀ F x)) · x`, whose change is exactly `limit`. The rounds are never more than the size of `F`, and `r` never becomes 0 before the last round.
--- paper
[Trust Region Policy Optimization](https://arxiv.org/abs/1502.05477) (2015)
--- notes
After as many rounds as `F` has rows, the solution would be exact. Ten are usually enough, even for millions of weights. TRPO then makes the step smaller until the real result gets better. PPO was invented later to avoid all of this.
--- numpy
def natural_step(gradient, fisher, limit, rounds):
    x, r, p = np.zeros_like(gradient), gradient.copy(), gradient.copy()
    for _ in range(rounds):
        fp = fisher @ p
        alpha = r @ r / (p @ fp)
        x = x + alpha * p
        new = r - alpha * fp
        p = new + new @ new / (r @ r) * p
        r = new
    return x, np.sqrt(2 * limit / (x @ fisher @ x)) * x
--- torch
def natural_step(gradient, fisher, limit, rounds):
    # The same x: the best one among all combinations of g, Fg, F²g, …
    basis = [F.normalize(gradient, dim=0)]
    for _ in range(rounds - 1):
        v = fisher @ basis[-1]
        for _ in range(2):  # twice for precision
            for u in basis: v = v - (u @ v) * u
        basis.append(F.normalize(v, dim=0))
    q = torch.stack(basis, dim=1)
    x = q @ torch.linalg.solve(q.T @ fisher @ q, q.T @ gradient)
    return x, x * (2 * limit / (x @ fisher @ x)).sqrt()
--- tests
[1, 2], [[2, 0], [0, 1]], 0.01, 1
[1, 0], [[2, 1], [1, 3]], 0.5, 2
n(8), (lambda a: (a.T @ a / 10 + np.eye(8)).round(3).tolist())(np.array(n(20, 8))), 0.01, 4
n(20), (lambda a: (a.T @ a / 20 + np.eye(20)).round(3).tolist())(np.array(n(30, 20))), 0.05, 10
