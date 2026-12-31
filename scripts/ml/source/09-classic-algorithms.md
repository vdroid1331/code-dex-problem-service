=== Random Forest Vote | medium | Machine Learning, Ensemble | forest_predict(x: array, trees: list, count: int) -> tuple(ints, array)
A random forest asks many decision trees, each of which was trained on other rows and features, and lets them vote.

Each tree is a list of nodes, beginning with its root. A node `[feature, limit, left, right]` sends a row to the node at position `left` if `x[feature] ≤ limit`, or else to `right`. A leaf is `[-1, label, 0, 0]`.

There are `count` different labels. Return for each row of `x` the label with the most votes (the smallest one if several have as many), and the share of trees that voted for each label, as a matrix with a row for each row of `x`.
--- notes
A single deep tree learns the noise of its data by heart. Trees that make different errors cancel them out in a vote, which is why each of them only sees a part of the data. The shares are a rough measure of how sure the forest is.
--- numpy
def forest_predict(x, trees, count):
    votes = np.zeros((len(x), count))
    for i, row in enumerate(x):
        for tree in trees:
            node = tree[0]
            while node[0] >= 0:
                node = tree[node[2] if row[node[0]] <= node[1] else node[3]]
            votes[i, int(node[1])] += 1
    return votes.argmax(axis=1), votes / len(trees)
--- torch
def forest_predict(x, trees, count):
    votes, rows = torch.zeros(len(x), count), torch.arange(len(x))
    for tree in trees:
        table = torch.tensor(tree, dtype=torch.float64)
        at = torch.zeros(len(x), dtype=torch.long)
        # All rows go down at once. Those at a leaf stay there
        for _ in tree:
            feature, limit, left, right = table[at].T
            inside = feature >= 0
            smaller = x[rows, feature.long().clamp(min=0)] <= limit
            at = torch.where(inside, torch.where(smaller, left, right).long(), at)
        votes[rows, table[at, 1].long()] += 1
    return votes.argmax(1), votes / len(trees)
--- tests
[[1, 5], [3, 2]], [[[0, 2, 1, 2], [-1, 0, 0, 0], [-1, 1, 0, 0]], [[1, 4, 1, 2], [-1, 1, 0, 0], [-1, 0, 0, 0]]], 2
[[0.5], [2]], [[[-1, 1, 0, 0]], [[0, 1, 1, 2], [-1, 0, 0, 0], [-1, 2, 0, 0]]], 3
n(20, 3), [[[a % 3, 0.1 * a, 1, 2], [-1, a % 4, 0, 0], [(a + 1) % 3, -0.2, 3, 4], [-1, (a + 1) % 4, 0, 0], [-1, (a + 2) % 4, 0, 0]] for a in range(7)], 4
n(30, 5), [[[int(a % 5), 0.0, 1, 2], [int((a + 2) % 5), 0.3, 3, 4], [-1, a % 3, 0, 0], [-1, 1, 0, 0], [-1, 2, 0, 0]] for a in range(11)], 3
=== Anomalies With an Isolation Forest | hard | Machine Learning, Ensemble | isolation_scores(x: array, trees: list, size: int) -> array
Whoever stands far away from all others is quickly alone when an area is cut at random. So each tree of this forest cuts at random features and limits until a point is alone, and counts the cuts.

A node `[feature, limit, left, right]` of a tree sends a row to position `left` if `x[feature] < limit`, or else to `right`. A leaf `[-1, n, 0, 0]` had `n` training points that weren't separated any further. The path length of a row is the number of cuts until its leaf, plus `c(n)`, the average number of cuts that `n` points would still need:

```math
c(n) = 2 \left( \ln(n - 1) + 0.5772156649 \right) - \frac{2 (n - 1)}{n}
\qquad c(2) = 1, \quad c(1) = c(0) = 0
```

Return for each row the score `2^(−mean / c(size))`, where `mean` is its average path length over all trees, and `size` the number of points with which each tree was made.
--- paper
[Isolation Forest](https://doi.org/10.1109/ICDM.2008.17) (2008)
--- notes
Scores near 1 are anomalies, and those well below 0.5 are normal. Other methods describe what is normal first, and then look for what doesn't fit. This one doesn't need distances at all, so it stays fast with many rows and columns.
--- numpy
def isolation_scores(x, trees, size):
    def c(n):
        if n <= 2: return float(n == 2)
        return 2 * (np.log(n - 1) + 0.5772156649) - 2 * (n - 1) / n

    def path(row, tree):
        node, cuts = tree[0], 0
        while node[0] >= 0:
            node, cuts = tree[node[2] if row[node[0]] < node[1] else node[3]], cuts + 1
        return cuts + c(node[1])

    mean = np.array([np.mean([path(row, tree) for tree in trees]) for row in x])
    return 2 ** (-mean / c(size))
--- torch
def isolation_scores(x, trees, size):
    c = lambda n: 0.0 if n < 2 else 1.0 if n == 2 else 2 * (math.log(n - 1) + 0.5772156649) - 2 * (n - 1) / n

    def paths(tree, at, rows, cuts):
        # The number of cuts for all rows that come to a node
        feature, limit, left, right = tree[at]
        if feature < 0:
            return torch.full((len(rows),), cuts + c(limit))
        result, smaller = torch.empty(len(rows)), rows[:, feature] < limit
        result[smaller] = paths(tree, left, rows[smaller], cuts + 1)
        result[~smaller] = paths(tree, right, rows[~smaller], cuts + 1)
        return result

    mean = torch.stack([paths(tree, 0, x, 0) for tree in trees]).mean(0)
    return torch.exp2(-mean / c(size))
--- tests
[[1], [9]], [[[0, 5, 1, 2], [-1, 7, 0, 0], [-1, 1, 0, 0]]], 8
[[0, 0], [5, 5]], [[[0, 3, 1, 2], [-1, 3, 0, 0], [-1, 1, 0, 0]], [[1, 1, 1, 2], [-1, 2, 0, 0], [-1, 2, 0, 0]]], 4
n(20, 2), [[[a % 2, 0.3 * a - 1, 1, 2], [(a + 1) % 2, 0.1, 3, 4], [-1, 5 + a, 0, 0], [-1, 9, 0, 0], [-1, 1, 0, 0]] for a in range(6)], 32
n(15, 4), [[[a % 4, 0.5, 1, 2], [-1, 100, 0, 0], [(a + 1) % 4, -0.5, 3, 4], [-1, 2, 0, 0], [-1, 26, 0, 0]] for a in range(9)], 128
=== Local Outlier Factor | hard | Machine Learning, Clustering | outlier_factor(x: array, k: int) -> array
A distance of 5 is a lot in the city and little in the countryside. So compare how dense it is around a point with how dense it is around its neighbors.

`N(p)` are the `k` nearest other points of `p` by Euclidean distance, and `kdist(p)` is the distance to the farthest of them. Then:

```math
reach(p, o) = \max(kdist(o), |p - o|)
\qquad
density(p) = \frac{k}{\sum_{o \in N(p)} reach(p, o)}
\qquad
LOF(p) = \frac{1}{k} \sum_{o \in N(p)} \frac{density(o)}{density(p)}
```

Return the factor for each row of `x`. No two distances from a point are equal.
--- paper
[LOF: Identifying Density-Based Local Outliers](https://doi.org/10.1145/342009.335388) (2000)
--- notes
About 1 means that a point is as dense as its neighbors, and clearly more that it is an outlier. `reach` treats all points close to `o` the same, which keeps chance out of tiny distances.
--- numpy
def outlier_factor(x, k):
    distance = np.sqrt(((x[:, None] - x) ** 2).sum(axis=2))
    np.fill_diagonal(distance, np.inf)
    near = np.argsort(distance, axis=1)[:, :k]
    values = np.take_along_axis(distance, near, axis=1)
    density = k / np.maximum(values[:, -1][near], values).sum(axis=1)
    return density[near].mean(axis=1) / density
--- torch
def outlier_factor(x, k):
    distance = torch.cdist(x, x, compute_mode="donot_use_mm_for_euclid_dist").fill_diagonal_(math.inf)
    values, near = distance.topk(k, largest=False)
    # The neighbors as a matrix of 0 and 1
    links = torch.zeros_like(distance).scatter_(1, near, 1.0)
    reach = torch.maximum(values[:, -1], distance.fill_diagonal_(0))
    density = k / (links * reach).sum(1)
    return links @ density / k / density
--- tests
[[0], [1], [3], [20]], 2
[[0, 0], [1, 0.5], [0.3, 1.2], [6, 6]], 1
n(25, 2), 3
n(40, 4), 10
u(0, 10, 30, 3), 5
=== Linear Discriminant Analysis | hard | Machine Learning, Linear Algebra | discriminant(x: array, y: ints, count: int) -> array
Find the direction in which the classes are as far apart as possible, compared with how far each of them spreads.

With the mean `m_c` and the number `n_c` of rows of each of the `count` classes, and the mean `m` of all rows:

```math
S_W = \sum_c \sum_{x \in c} (x - m_c)(x - m_c)^T
\qquad
S_B = \sum_c n_c (m_c - m)(m_c - m)^T
```

Return the vector `w` of length 1 for which `wᵀ S_B w / wᵀ S_W w` is largest. Of the two possible signs, take the one for which the entry with the largest absolute value is positive.
--- notes
It is the eigenvector of `S_W⁻¹ S_B` with the largest eigenvalue. That matrix isn't symmetric, so use `eig`, or divide by the Cholesky factor of `S_W` on both sides to get one that is. PCA looks for the direction with the largest spread without knowing the classes, and can choose one that mixes them completely.
--- numpy
def discriminant(x, y, count):
    within, between = 0, 0
    for c in range(count):
        rows = x[y == c]
        centered, shift = rows - rows.mean(axis=0), rows.mean(axis=0) - x.mean(axis=0)
        within = within + centered.T @ centered
        between = between + len(rows) * np.outer(shift, shift)
    values, vectors = np.linalg.eig(np.linalg.solve(within, between))
    w = vectors[:, values.real.argmax()].real
    w /= np.linalg.norm(w)
    return w * np.sign(w[np.abs(w).argmax()])
--- torch
def discriminant(x, y, count):
    classes = F.one_hot(y, count).double()
    means = classes.T @ x / classes.sum(0)[:, None]
    spread = lambda z: z.T @ z
    lower = torch.linalg.cholesky(spread(x - means[y]))
    half = torch.linalg.solve_triangular(lower, (means[y] - x.mean(0)).T, upper=False)
    _, vectors = torch.linalg.eigh(half @ half.T)
    w = torch.linalg.solve_triangular(lower.T, vectors[:, -1:], upper=True)[:, 0]
    w = w / w.norm()
    return w * w[w.abs().argmax()].sign()
--- tests
[[0, 0], [1, 2], [4, 1], [6, 2]], [0, 0, 1, 1], 2
[[1, 1], [2, 1.5], [3, 3.5], [1, 3], [2, 4.5], [3, 5]], [0, 0, 0, 1, 1, 1], 2
(np.array(n(30, 3)) + 3 * np.array([[j % 3, 0, (j % 3) ** 2] for j in range(30)])).round(2).tolist(), [j % 3 for j in range(30)], 3
(np.array(n(40, 5)) + 2 * np.array([[j % 4, 1, 0, -(j % 4 == 2), 0] for j in range(40)])).round(2).tolist(), [j % 4 for j in range(40)], 4
=== Nonnegative Matrix Factorization | medium | Machine Learning, Linear Algebra | factorize(v: array, w: array, h: array, rounds: int) -> tuple(array, array)
Split a matrix without negative numbers, such as how often each word is in each text, into two smaller ones: `V ≈ W H`. As nothing can be subtracted, the parts often mean something, such as topics.

Repeat `rounds` times: first update `H`, and then `W` with the new `H`:

```math
H \leftarrow H \odot \frac{W^T V}{W^T W H}
\qquad
W \leftarrow W \odot \frac{V H^T}{W H H^T}
```

`⊙` and the division work on each number. Add `1e-9` to each denominator. Return `W` and `H`.
--- paper
[Algorithms for Non-negative Matrix Factorization](https://papers.nips.cc/paper/1861-algorithms-for-non-negative-matrix-factorization) (2000)
--- notes
This is gradient descent with a clever step size for each number: the step is chosen so that the subtraction disappears, and only a multiplication by something positive remains. So nothing can become negative, and the error never grows.
--- numpy
def factorize(v, w, h, rounds):
    for _ in range(rounds):
        h = h * (w.T @ v) / (w.T @ w @ h + 1e-9)
        w = w * (v @ h.T) / (w @ h @ h.T + 1e-9)
    return w, h
--- torch
def factorize(v, w, h, rounds):
    for _ in range(rounds):
        h = h * torch.einsum("ik,ij->kj", w, v) / (torch.einsum("ik,il,lj->kj", w, w, h) + 1e-9)
        w = w * torch.einsum("ij,kj->ik", v, h) / (torch.einsum("il,lj,kj->ik", w, h, h) + 1e-9)
    return w, h
--- tests
[[1, 2], [2, 4]], [[1], [1]], [[1, 1]], 1
[[1, 0], [0, 1]], [[1, 0.5], [0.5, 1]], [[1, 0.2], [0.2, 1]], 3
u(0, 5, 6, 8), u(0.1, 1, 6, 3), u(0.1, 1, 3, 8), 10
u(0, 1, 10, 5), u(0.1, 1, 10, 2), u(0.1, 1, 2, 5), 50
=== Independent Component Analysis | hard | Machine Learning, Statistics | separate(x: array, w: array, rounds: int) -> array
Two microphones record two people who speak at once. Find a direction that gives back a single voice.

First whiten `x`, which has a row for each moment: subtract the mean of each column, take the eigenvectors `E` and eigenvalues `D` of the covariance matrix (divided by the number of rows), and compute `z = x E D^(−1/2) Eᵀ`.

Then divide `w` by its length, and repeat `rounds` times:

```math
w \leftarrow \operatorname{mean}\left(z \tanh(z \cdot w)\right) - \operatorname{mean}\left(1 - \tanh^2(z \cdot w)\right) w
\qquad
w \leftarrow w / |w|
```

where the means go over all rows of `z`. Return `z · w` for each row.
--- notes
A sum of independent signals looks more like a normal distribution than each of them alone. So the direction in which the result looks least normal is a single source, and this step ("FastICA") finds it in a few rounds. Whitening makes the choice of the signs of the eigenvectors irrelevant, because each is used twice.
--- numpy
def separate(x, w, rounds):
    x = x - x.mean(axis=0)
    values, vectors = np.linalg.eigh(x.T @ x / len(x))
    z = x @ vectors / np.sqrt(values) @ vectors.T
    w = w / np.linalg.norm(w)
    for _ in range(rounds):
        y = np.tanh(z @ w)
        w = z.T @ y / len(z) - (1 - y ** 2).mean() * w
        w = w / np.linalg.norm(w)
    return z @ w
--- torch
def separate(x, w, rounds):
    u, _, vh = torch.linalg.svd(x - x.mean(0), full_matrices=False)
    z = u @ vh * math.sqrt(len(x))
    w = F.normalize(w, dim=0)
    for _ in range(rounds):
        y = (z @ w).tanh()
        w = F.normalize((z * y[:, None]).mean(0) - (1 - y.square()).mean() * w, dim=0)
    return z @ w
--- tests
[[1, 2], [2, 1], [3, 5], [0, 1]], [1, 0], 1
[[1, 0], [-1, 0], [0, 2], [0, -2], [1, 2]], [0.6, 0.8], 2
[[round(math.sin(t / 3) + 0.5 * ((t % 7) - 3), 3), round(0.4 * math.sin(t / 3) - ((t % 7) - 3), 3)] for t in range(60)], [1, 0.5], 5
n(50, 3), n(3), 8
=== Spectral Clustering | hard | Machine Learning, Clustering, Graph | spectral_split(w: array) -> bools
Split a network into two groups so that few and weak links are cut. `w[i][j]` is the strength of the link between `i` and `j`, and the matrix is symmetric.

With the sum `d` of each row, compute the normalized Laplacian

```math
L = I - D^{-1/2} \, W \, D^{-1/2}
```

take its eigenvector for the second smallest eigenvalue, and divide each number of it by `√d`. Nodes with the same sign as node 0 are in the first group. Return for each node whether it is in the first group.

Nobody has the sum 0, the second eigenvalue occurs once, and no number of the eigenvector is 0.
--- paper
[Normalized Cuts and Image Segmentation](https://doi.org/10.1109/34.868688) (2000)
--- notes
Finding the best cut exactly would take far too long. If a node may be in a group "a bit", the task becomes an eigenvector problem, and the signs give the groups. Unlike k-means, this finds groups of any shape, such as two rings.
--- numpy
def spectral_split(w):
    root = np.sqrt(w.sum(axis=1))
    _, vectors = np.linalg.eigh(np.eye(len(w)) - w / np.outer(root, root))
    second = vectors[:, 1] / root
    return second * second[0] > 0
--- torch
def spectral_split(w):
    # The same vector from the largest eigenvalues of the random walk on the network
    values, vectors = torch.linalg.eig(w / w.sum(1, keepdim=True))
    second = vectors[:, values.real.argsort(descending=True)[1]].real
    return second.sign() == second[0].sign()
--- tests
[[0, 1, 0.1, 0], [1, 0, 0, 0.1], [0.1, 0, 0, 1], [0, 0.1, 1, 0]]
[[0, 5, 1], [5, 0, 2], [1, 2, 0]]
(lambda a: (a + a.T).round(2).tolist())(np.array(u(0, 0.1, 10, 10)) + np.array([[(p < 4) == (q < 4) for q in range(10)] for p in range(10)]) * np.array(u(0.5, 1, 10, 10)))
(lambda a: (a + a.T).round(2).tolist())(np.array(u(0, 0.2, 14, 14)) + np.array([[(p % 2) == (q % 2) for q in range(14)] for p in range(14)]) * np.array(u(0.5, 1, 14, 14)))
=== Gradient Step of t-SNE | hard | Machine Learning, Dimensionality Reduction | tsne_step(p: array, y: array, rate: float) -> tuple(float, array)
Draw data with hundreds of columns as points on paper, so that neighbors stay neighbors.

`p[i][j]` says how much `i` and `j` are neighbors in the original data. The matrix is symmetric, its sum is 1, and its diagonal is 0. `y` has the points on the paper. Their closeness is

```math
q_{ij} = \frac{(1 + |y_i - y_j|^2)^{-1}}{\sum_{k \ne l} (1 + |y_k - y_l|^2)^{-1}}
\qquad q_{ii} = 0
```

The loss is the sum of `p_ij · ln(p_ij / q_ij)` over all pairs with `p_ij > 0`. Its gradient is

```math
\frac{\partial C}{\partial y_i} = 4 \sum_j (p_{ij} - q_{ij}) (y_i - y_j) (1 + |y_i - y_j|^2)^{-1}
```

Return the loss before the step, and the points after `y ← y − rate · gradient`.
--- paper
[Visualizing Data using t-SNE](https://jmlr.org/papers/v9/vandermaaten08a.html) (2008)
--- notes
On paper there is less room than in many dimensions. The heavy tail of `1 / (1 + d²)` allows points that aren't quite close to be much farther apart, which makes the well-known islands. The sizes of the islands and the distances between them mean little.
--- numpy
def tsne_step(p, y, rate):
    difference = y[:, None] - y
    close = 1 / (1 + (difference ** 2).sum(axis=2))
    np.fill_diagonal(close, 0)
    q = close / close.sum()
    some = p > 0
    loss = (p[some] * np.log(p[some] / q[some])).sum()
    gradient = 4 * (((p - q) * close)[:, :, None] * difference).sum(axis=1)
    return loss, y - rate * gradient
--- torch
def tsne_step(p, y, rate):
    y = y.clone().requires_grad_(True)
    i, j = torch.triu_indices(len(y), len(y), 1)
    logs = -torch.log1p((y[i] - y[j]).square().sum(1))
    logs = logs - (2 * logs.exp()).sum().log()
    loss = 2 * (torch.xlogy(p[i, j], p[i, j]) - p[i, j] * logs).sum()
    loss.backward()
    return loss.detach(), y.detach() - rate * y.grad
--- tests
[[0, 0.4, 0.1], [0.4, 0, 0], [0.1, 0, 0]], [[0, 0], [1, 0], [0, 2]], 1.0
[[0, 0.5], [0.5, 0]], [[1], [3]], 0.1
(lambda a: ((a + a.T) / (2 * a.sum())).tolist())(np.array(u(0, 1, 8, 8)) * (1 - np.eye(8))), n(8, 2), 0.5
(lambda a: ((a + a.T) / (2 * a.sum())).tolist())(np.array(u(0, 1, 15, 15)) * (1 - np.eye(15))), n(15, 2), 10.0
=== Perplexity of t-SNE | hard | Machine Learning, Dimensionality Reduction | neighbor_chances(x: array, perplexity: float) -> array
How wide is the neighborhood of a point? In t-SNE, each point gets its own width, so that all have about the same number of neighbors, the perplexity.

For each row `i`, find the `β > 0` for which

```math
p_{j|i} = \frac{e^{-\beta |x_i - x_j|^2}}{\sum_{k \ne i} e^{-\beta |x_i - x_k|^2}}
\qquad p_{i|i} = 0
```

has the entropy `−Σ p ln p = ln(perplexity)`. Return the matrix `(p_{j|i} + p_{i|j}) / 2n` with the number `n` of points.

The perplexity is above 1 and below `n − 1`. Be precise: search until `β` doesn't change any more.
--- paper
[Visualizing Data using t-SNE](https://jmlr.org/papers/v9/vandermaaten08a.html) (2008)
--- notes
The entropy falls while β grows, from `ln(n − 1)` down to 0, so bisection finds it. As nobody knows how large β is, search for its logarithm. Subtract the smallest distance first, or all powers may become 0.
--- numpy
def neighbor_chances(x, perplexity):
    n = len(x)
    distance = ((x[:, None] - x) ** 2).sum(axis=2)
    result = np.zeros((n, n))
    for i in range(n):
        others = np.arange(n) != i
        d = distance[i, others] - distance[i, others].min()
        low, high = -40.0, 40.0
        for _ in range(100):
            beta = np.exp((low + high) / 2)
            p = np.exp(-beta * d)
            p /= p.sum()
            entropy = -(p[p > 0] * np.log(p[p > 0])).sum()
            if entropy > np.log(perplexity): low = np.log(beta)
            else: high = np.log(beta)
        result[i, others] = p
    return (result + result.T) / (2 * n)
--- torch
def neighbor_chances(x, perplexity):
    # All rows at once
    n = len(x)
    d = (x[:, None] - x).square().sum(2) + torch.diag(torch.full((n,), math.inf))
    low, high = torch.full((n, 1), -40.0), torch.full((n, 1), 40.0)
    for _ in range(100):
        middle = (low + high) / 2
        logs = (-middle.exp() * d).log_softmax(1)
        entropy = -(logs.exp() * logs.nan_to_num(neginf=0.0)).sum(1, keepdim=True)
        wide = entropy > math.log(perplexity)
        low, high = torch.where(wide, middle, low), torch.where(wide, high, middle)
    p = logs.exp()
    return (p + p.T) / (2 * n)
--- tests
[[0], [1], [3], [7]], 2.0
[[0, 0], [1, 0], [0, 2], [5, 5], [6, 5.5]], 1.5
n(12, 3), 4.0
u(0, 100, 20, 5), 7.5
=== Forward-Backward Algorithm | hard | Machine Learning, Dynamic Programming | state_chances(start: array, move: array, emit: array, seen: ints) -> tuple(array, float)
The weather is hidden, but every day you see whether somebody carries an umbrella. How likely was each weather on each day, given all days, also the later ones?

`start[i]` is the probability of state `i` on the first day, `move[i][j]` that state `j` follows state `i`, and `emit[i][k]` that `k` is seen in state `i`. `seen` has what was seen on each day.

Return the probability of each state on each day, with a row for each day, and the natural logarithm of the probability of seeing exactly `seen`.
--- notes
`α` has the probabilities of a state together with everything seen so far, and `β` those of everything after it. Their product, divided by its sum, is the answer. In a long series both become too small for a computer, so divide each day by its sum. The logarithms of these sums add up to the second result.
--- numpy
def state_chances(start, move, emit, seen):
    days, states = len(seen), len(start)
    alpha, beta, scale = np.zeros((days, states)), np.ones((days, states)), np.zeros(days)
    for t, k in enumerate(seen):
        alpha[t] = (start if t == 0 else alpha[t - 1] @ move) * emit[:, k]
        scale[t] = alpha[t].sum()
        alpha[t] /= scale[t]
    for t in range(days - 2, -1, -1):
        beta[t] = move @ (emit[:, seen[t + 1]] * beta[t + 1]) / scale[t + 1]
    return alpha * beta, np.log(scale).sum()
--- torch
def state_chances(start, move, emit, seen):
    # The chances are the derivative of the logarithm by the logarithms of what was seen
    logs = emit.log()[:, seen].T.clone().requires_grad_(True)
    alpha = start.log() + logs[0]
    for row in logs[1:]:
        alpha = (alpha[:, None] + move.log()).logsumexp(0) + row
    total = alpha.logsumexp(0)
    total.backward()
    return logs.grad, total.detach()
--- tests
[0.5, 0.5], [[0.7, 0.3], [0.3, 0.7]], [[0.9, 0.1], [0.2, 0.8]], [0, 0]
[0.6, 0.4], [[0.7, 0.3], [0.4, 0.6]], [[0.5, 0.4, 0.1], [0.1, 0.3, 0.6]], [0, 1, 2]
prob(4), prob(4, 4), prob(4, 6), i(0, 6, 25)
prob(3), prob(3, 3), prob(3, 5), i(0, 5, 400)
=== Baskets With Apriori | medium | Machine Learning, Data Science | frequent_sets(baskets: list, least: int) -> list
Which things are often bought together? Each basket is a list of different whole numbers, one for each product.

Return all sets of products that are together in at least `least` baskets, each as `[products, count]`, with the products in ascending order. Smaller sets come first, and sets of the same size are in the order of their products. `least` is at least 1.
--- paper
[Fast Algorithms for Mining Association Rules](https://www.vldb.org/conf/1994/P487.PDF) (1994)
--- notes
If beer and chips are rare together, then beer, chips and bread are, too. So a set of 3 is only worth counting if all its pairs are frequent. That way, each size is built from the one before, and almost all of the many possible sets are never looked at.
--- numpy
def frequent_sets(baskets, least):
    baskets = [set(basket) for basket in baskets]
    options, result = [(item,) for item in sorted(set().union(*baskets))], []
    while options:
        counts = {items: sum(basket.issuperset(items) for basket in baskets) for items in options}
        kept = [items for items in options if counts[items] >= least]
        result += [[list(items), counts[items]] for items in kept]
        known = set(kept)
        # Join sets that only differ in the last product, if all smaller sets are frequent
        options = [a + (b[-1],) for i, a in enumerate(kept) for b in kept[i + 1:] if a[:-1] == b[:-1]]
        options = [items for items in options if all(part in known for part in itertools.combinations(items, len(items) - 1))]
    return result
--- check
def frequent_sets(baskets, least):
    # Depth first, with the baskets that have a set as the bits of a number
    where = collections.defaultdict(int)
    for i, basket in enumerate(baskets):
        for item in basket:
            where[item] |= 1 << i
    result = []
    def extend(items, bits, rest):
        for i, item in enumerate(rest):
            both = bits & where[item]
            if bin(both).count("1") >= least:
                result.append([items + [item], bin(both).count("1")])
                extend(items + [item], both, rest[i + 1:])
    extend([], (1 << len(baskets)) - 1, sorted(where))
    return sorted(result, key=lambda entry: (len(entry[0]), entry[0]))
--- tests
[[1, 2], [1, 3], [1, 2, 3]], 2
[[5, 4], [4], [6, 4, 5]], 1
[[item for item in range(8) if (basket * 7 + item * item * 3) % 5 < 2 or basket % 8 == item] for basket in range(30)], 5
[[item for item in range(6) if (basket >> item) % 2] or [0] for basket in range(64)], 8
[[1], [2], [3]], 2
=== Merge the Closest Clusters | medium | Machine Learning, Clustering | agglomerative(x: array, count: int, linkage: str) -> ints
Begin with every row of `x` as a cluster of its own. Then join the two closest clusters again and again, until `count` are left.

The distance of two clusters depends on `linkage`, with the Euclidean distances between a row of one and a row of the other: `"single"` is the smallest, `"complete"` the largest, and `"average"` the mean of all of them.

Return the cluster of each row. They are numbered by their first rows: row 0 is in cluster 0, the first row that isn't is in cluster 1, and so on. No two distances are ever equal.
--- notes
After joining `a` and `b`, the distance to any other cluster comes from the two old ones: the smaller, the larger, or their average weighted by the sizes. So the rows are never needed again. Single linkage finds long chains, and complete linkage makes round groups.
--- numpy
def agglomerative(x, count, linkage):
    d = np.sqrt(((x[:, None] - x) ** 2).sum(axis=2))
    np.fill_diagonal(d, np.inf)
    label, size = np.arange(len(x)), np.ones(len(x))
    for _ in range(len(x) - count):
        a, b = sorted(np.unravel_index(d.argmin(), d.shape))
        if linkage == "single": new = np.minimum(d[a], d[b])
        elif linkage == "complete": new = np.maximum(d[a], d[b])
        else: new = (size[a] * d[a] + size[b] * d[b]) / (size[a] + size[b])
        new[[a, b]] = np.inf
        d[a], d[:, a], d[b], d[:, b] = new, new, np.inf, np.inf
        size[a] += size[b]
        label[label == b] = a
    return np.unique(label, return_inverse=True)[1]
--- torch
def agglomerative(x, count, linkage):
    # Simply: compare all rows of all pairs of clusters each time
    clusters = [[i] for i in range(len(x))]
    distances = torch.cdist(x, x)
    measure = {"single": torch.min, "complete": torch.max, "average": torch.mean}[linkage]
    while len(clusters) > count:
        pairs = list(itertools.combinations(range(len(clusters)), 2))
        a, b = min(pairs, key=lambda pair: measure(distances[clusters[pair[0]]][:, clusters[pair[1]]]).item())
        clusters[a] += clusters.pop(b)
    result = torch.empty(len(x), dtype=torch.long)
    for i, rows in enumerate(sorted(clusters, key=min)):
        result[rows] = i
    return result
--- tests
[[0], [1], [5], [7], [20]], 3, "single"
[[0, 0], [10, 1], [0.5, 1], [9, 3]], 2, "complete"
n(20, 2), 4, "average"
n(18, 3), 3, "complete"
u(0, 10, 22, 2), 5, "single"
=== Newton's Method for Logistic Regression | medium | Machine Learning, Optimization | newton_logistic(x: array, y: bools, strength: float, rounds: int) -> array
Gradient descent only knows the slope. Newton's method also uses the curvature, and is done after a few steps.

Minimize over the weights `w`, beginning with zeros:

```math
-\sum_i \left( y_i \ln p_i + (1 - y_i) \ln(1 - p_i) \right) + \frac{\lambda}{2} |w|^2
\qquad p_i = \sigma(x_i \cdot w)
```

with λ = `strength`. In each round, solve `H s = g` with the gradient `g = Xᵀ(p − y) + λw` and the matrix of second derivatives `H = Xᵀ diag(p(1 − p)) X + λI`, and set `w ← w − s`. Return `w` after `rounds` rounds.
--- notes
Never compute the inverse of `H`: solving is faster and more precise. Close to the solution, the number of correct digits doubles in each round. For a few hundred features this beats everything else, but `H` has the square of the number of weights, so it is useless for a large network.
--- numpy
def newton_logistic(x, y, strength, rounds):
    w = np.zeros(x.shape[1])
    for _ in range(rounds):
        p = 1 / (1 + np.exp(-x @ w))
        gradient = x.T @ (p - y) + strength * w
        hessian = (x.T * (p * (1 - p))) @ x + strength * np.eye(len(w))
        w = w - np.linalg.solve(hessian, gradient)
    return w
--- torch
def newton_logistic(x, y, strength, rounds):
    def loss(w):
        return F.binary_cross_entropy_with_logits(x @ w, y.double(), reduction="sum") + strength / 2 * w @ w
    w = torch.zeros(x.shape[1])
    for _ in range(rounds):
        gradient = torch.func.grad(loss)(w)
        w = w - torch.linalg.solve(torch.func.hessian(loss)(w), gradient)
    return w
--- tests
[[1, 0], [0, 1], [1, 1]], [True, False, True], 1.0, 1
[[1, 2], [2, 1], [3, 0]], [False, True, True], 0.5, 5
n(30, 4), b(30), 0.1, 6
n(60, 8), b(60), 2.0, 3
=== Exact Shapley Values | hard | Machine Learning, Interpretability | shapley(x: array, background: array, w: array, v: array) -> array
Why did a model say no? Split its answer fairly among the features. The model here is

```math
f(x) = \sum_j w_j x_j + \sum_{j < k} v_{jk} \, x_j x_k
```

What is it worth to know a set `S` of features? `value(S)` is the mean of `f` over all rows of `background`, after setting the features in `S` to their numbers in `x`. The share of feature `j`, with `d` features in total, is

```math
\phi_j = \sum_{S \not\ni j} \frac{|S|! \, (d - |S| - 1)!}{d!} \left( value(S \cup \{j\}) - value(S) \right)
```

Return `φ`. There are at most 8 features. Only use the numbers above the diagonal of `v`.
--- paper
[A Unified Approach to Interpreting Model Predictions](https://arxiv.org/abs/1705.07874) (2017)
--- notes
It is the average of what `j` adds, over all orders in which features can become known. The shares always add up to `f(x)` minus the mean of `f` over the background. All sets are too many for more than about 20 features, so libraries take samples, or use the structure of trees.
--- numpy
def shapley(x, background, w, v):
    d = len(x)
    def value(bits):
        rows = np.where([bits >> j & 1 for j in range(d)], x, background)
        return (rows @ w + ((rows @ np.triu(v, 1)) * rows).sum(axis=1)).mean()
    values = [value(bits) for bits in range(1 << d)]
    phi = np.zeros(d)
    for j in range(d):
        for bits in range(1 << d):
            if bits >> j & 1: continue
            size = bin(bits).count("1")
            weight = math.factorial(size) * math.factorial(d - size - 1) / math.factorial(d)
            phi[j] += weight * (values[bits | 1 << j] - values[bits])
    return phi
--- torch
def shapley(x, background, w, v):
    # This model is simple enough for a formula: a pair shares its part equally
    v = v.triu(1)
    v = v + v.T
    mean = background.mean(0)
    pairs = v * (x[:, None] * x + x[:, None] * mean - mean[:, None] * x - background.T @ background / len(background)) / 2
    return w * (x - mean) + pairs.sum(1)
--- tests
[1, 2], [[0, 0]], [3, 1], [[0, 2], [0, 0]]
[1, 0, 2], [[1, 1, 1], [0, 2, 0]], [1, -1, 0.5], [[0, 1, 0], [0, 0, 3], [0, 0, 0]]
n(5), n(10, 5), n(5), n(5, 5)
n(7), n(6, 7), n(7), n(7, 7)
=== Prediction Intervals That Hold | medium | Machine Learning, Statistics | conformal(predicted: array, truth: array, new: array, level: float) -> array
A model says 42. How far off could that be? Conformal prediction gives a range that is right for the wanted share of cases, whatever the model and the data are like.

`predicted` and `truth` belong to `n` examples that the model didn't see in training. Sort the absolute errors. Take the one with the rank `⌈(n + 1) · level⌉`, where the smallest has rank 1. Return for each prediction in `new` the lowest and highest value of the range: the prediction minus and plus that error.

The rank is never larger than `n`.
--- notes
If the new example comes from the same source, its error is equally likely to have any rank among all `n + 1`, and that is the whole proof. The method can't make a bad model good: then the ranges are just wide.
--- numpy
def conformal(predicted, truth, new, level):
    errors = np.sort(np.abs(truth - predicted))
    error = errors[math.ceil((len(errors) + 1) * level) - 1]
    return np.stack([new - error, new + error], axis=1)
--- torch
def conformal(predicted, truth, new, level):
    error = (truth - predicted).abs().kthvalue(math.ceil((len(truth) + 1) * level)).values
    return new[:, None] + error * torch.tensor([-1.0, 1.0])
--- tests
[1, 2, 3], [1.5, 2, 5], [10], 0.5
[0, 0, 0, 0], [1, -2, 3, -4], [5, 6], 0.75
n(50), n(50), n(5), 0.9
u(0, 100, 200), u(0, 100, 200), u(0, 100, 10), 0.95
=== Successive Halving | medium | Machine Learning, Optimization | successive_halving(losses: array, budget: int, factor: int) -> tuple(int, int)
Which of many settings trains the best model? Don't train all of them to the end: give each a little time, and drop the bad ones.

`losses[i][t]` is the loss of setting `i` after `t + 1` rounds of training. Begin with all settings and `budget` rounds for each. Repeat: train every remaining setting until it has had `budget` rounds in total, keep the `⌊remaining / factor⌋` ones with the lowest loss at that moment (but at least one), and multiply `budget` by `factor`. Stop when one setting is left, or as soon as `budget` would be more than the number of columns.

If several settings are left then, take the one with the lowest loss after the last training. Return the chosen setting and the number of rounds of training that were used in total. Training goes on from where it stopped, so no round counts twice. No two losses are equal.
--- paper
[Hyperband: A Novel Bandit-Based Approach to Hyperparameter Optimization](https://arxiv.org/abs/1603.06560) (2016)
--- notes
Each stage costs about the same, because there are fewer settings with more rounds each. The danger is a setting that starts slowly and ends well. Hyperband runs this method several times with different first budgets to guard against it.
--- numpy
def successive_halving(losses, budget, factor):
    left, done, used = np.arange(len(losses)), 0, 0
    while len(left) > 1 and budget <= losses.shape[1]:
        used += len(left) * (budget - done)
        done = budget
        order = np.argsort(losses[left, done - 1])
        best = left[order[0]]
        left = left[order[:max(1, len(left) // factor)]]
        budget *= factor
    return (best if used else left[0]), used
--- torch
def successive_halving(losses, budget, factor):
    alive, trained = torch.ones(len(losses), dtype=torch.bool), torch.zeros(len(losses), dtype=torch.long)
    while alive.sum() > 1 and budget <= losses.shape[1]:
        trained[alive] = budget
        now = losses[:, budget - 1].masked_fill(~alive, math.inf)
        keep = max(1, int(alive.sum()) // factor)
        alive = now <= now.kthvalue(keep).values
        budget *= factor
    last = losses[torch.arange(len(losses)), trained - 1].masked_fill(~alive, math.inf)
    return last.argmin(), trained.sum()
--- tests
[[5, 4, 3, 2], [6, 3, 2, 1], [7, 6, 5, 4], [8, 7, 6, 5]], 1, 2
[[5, 1], [4, 3]], 1, 2
[[round((a * 7 % 9) / (t + 1) + a * 0.01 + 0.001 * t, 4) for t in range(27)] for a in range(9)], 1, 3
[[round(((a * 11) % 16 + 1) / (t + 2) + a * 0.013, 4) for t in range(10)] for a in range(16)], 2, 2
=== Regression Tree With the Best Split | medium | Machine Learning, Ensemble | regression_split(x: array, y: array, least: int) -> tuple(int, float, float)
A tree for numbers predicts the mean of the training rows in each leaf. Find the best first question of the form "is feature `j` at most `limit`?".

Try for each feature all limits in the middle between two neighboring different values. A split is only allowed if both sides have at least `least` rows. Take the one that lowers the sum of squared errors the most, compared with predicting the mean of all rows.

Return the feature, the limit, and by how much the sum gets smaller. There is always an allowed split, and no two are equally good.
--- notes
The sum of squared errors of a group is `Σy² − (Σy)² / n`. As `Σy²` is the same before and after, only `(Σy)² / n` of both sides matters. With running sums over the sorted rows, all limits of a feature take a single pass.
--- numpy
def regression_split(x, y, least):
    n, best = len(y), (-np.inf,)
    for j in range(x.shape[1]):
        order = np.argsort(x[:, j], kind="stable")
        values, sums = x[order, j], np.cumsum(y[order])
        for left in range(least, n - least + 1):
            if values[left - 1] == values[left]: continue
            gain = sums[left - 1] ** 2 / left + (sums[-1] - sums[left - 1]) ** 2 / (n - left) - sums[-1] ** 2 / n
            best = max(best, (gain, j, (values[left - 1] + values[left]) / 2))
    return best[1], best[2], best[0]
--- torch
def regression_split(x, y, least):
    error = lambda part: (part - part.mean()).square().sum().item()
    best = None
    for j, column in enumerate(x.T):
        values = column.unique()
        for limit in (values[1:] + values[:-1]) / 2:
            left = column <= limit
            if min(left.sum(), (~left).sum()) >= least:
                option = (error(y) - error(y[left]) - error(y[~left]), j, limit.item())
                best = option if best is None else max(best, option)
    return best[1], best[2], best[0]
--- tests
[[1], [2], [3], [4]], [1, 1.5, 5, 6], 1
[[1, 9], [2, 7], [3, 8]], [10, 0, 5], 1
n(30, 3), n(30), 5
i(0, 6, 40, 4), n(40), 3
=== Kernel Ridge Regression | medium | Machine Learning, Kernel | kernel_ridge(x: array, y: array, new: array, gamma: float, strength: float) -> array
Fit curves of any shape with a method for straight lines. The trick: only ever compare rows, with the kernel

```math
k(a, b) = e^{-\gamma |a - b|^2}
```

Solve `(K + λI) α = y`, where `K` has the kernel of all pairs of rows of `x`, and λ is `strength`. Return for each row of `new` the sum of `α_i · k(x_i, new)` over all rows of `x`.
--- notes
The kernel is an inner product in a space with infinitely many features, and nobody ever has to go there. The result equals the mean of a Gaussian process, if λ is the variance of the noise. The price: `K` grows with the square of the number of rows.
--- numpy
def kernel_ridge(x, y, new, gamma, strength):
    kernel = lambda a, b: np.exp(-gamma * ((a[:, None] - b) ** 2).sum(axis=2))
    alpha = np.linalg.solve(kernel(x, x) + strength * np.eye(len(x)), y)
    return kernel(new, x) @ alpha
--- torch
def kernel_ridge(x, y, new, gamma, strength):
    kernel = lambda a, b: torch.exp(-gamma * torch.cdist(a, b).square())
    lower = torch.linalg.cholesky(kernel(x, x) + strength * torch.eye(len(x)))
    return kernel(new, x) @ torch.cholesky_solve(y[:, None], lower)[:, 0]
--- tests
[[0], [1]], [1, 2], [[0.5]], 1.0, 0.1
[[0, 0], [1, 1], [2, 0]], [0, 1, 0], [[1, 0], [1, 1]], 0.5, 1.0
u(-3, 3, 25, 1), n(25), u(-3, 3, 10, 1), 2.0, 0.05
n(30, 4), n(30), n(8, 4), 0.1, 0.5
=== Train a Support Vector Machine With SMO | hard | Machine Learning, Kernel, Optimization | smo_steps(k: array, y: ints, limit: float, pairs: list) -> tuple(array, float)
The dual form of the support vector machine has one number `α` for each row, between 0 and `limit`, and the sum of `α · y` has to stay 0. So at least two must change at once, and for two there is a formula.

`k` has the kernel of all pairs of rows, and `y` has the classes 1 and −1. Begin with `α = 0`. For each pair `(i, j)` in `pairs`, with `f_i = Σ_l α_l y_l k_li` and `E_i = f_i − y_i`:

1. `η = k_ii + k_jj − 2 k_ij`. This is always above 0.
2. The range of the new `α_j`: from `max(0, α_j − α_i)` to `min(C, C + α_j − α_i)` if `y_i ≠ y_j`, or else from `max(0, α_i + α_j − C)` to `min(C, α_i + α_j)`, with `C` = `limit`.
3. The new `α_j` is `α_j + y_j (E_i − E_j) / η`, moved into the range.
4. The new `α_i` is `α_i + y_i y_j (old α_j − new α_j)`.

Return `α` and the value of the dual after all steps: `Σ α_i − ½ Σ_ij α_i α_j y_i y_j k_ij`.
--- paper
[Sequential Minimal Optimization: A Fast Algorithm for Training Support Vector Machines](https://www.microsoft.com/en-us/research/publication/sequential-minimal-optimization-a-fast-algorithm-for-training-support-vector-machines/) (1998)
--- notes
The offset of the machine cancels out in `E_i − E_j`, so it isn't needed here. Real implementations choose the pair with the largest violation. In the end most `α` are 0, and only the support vectors remain.
--- numpy
def smo_steps(k, y, limit, pairs):
    a = np.zeros(len(y))
    for i, j in pairs:
        error = k @ (a * y) - y
        eta = k[i, i] + k[j, j] - 2 * k[i, j]
        if y[i] != y[j]: low, high = max(0, a[j] - a[i]), min(limit, limit + a[j] - a[i])
        else: low, high = max(0, a[i] + a[j] - limit), min(limit, a[i] + a[j])
        new = min(max(a[j] + y[j] * (error[i] - error[j]) / eta, low), high)
        a[i] += y[i] * y[j] * (a[j] - new)
        a[j] = new
    v = a * y
    return a, a.sum() - v @ k @ v / 2
--- torch
def smo_steps(k, y, limit, pairs):
    # In terms of v = α · y: move along the line where the sum of v stays the same
    y = y.double()
    low, high = (limit * y).clamp(max=0), (limit * y).clamp(min=0)
    v = torch.zeros(len(y))
    for i, j in pairs:
        slope = (y - k @ v)[j] - (y - k @ v)[i]
        step = slope / (k[i, i] + k[j, j] - 2 * k[i, j])
        step = step.clamp(torch.maximum(low[j] - v[j], v[i] - high[i]), torch.minimum(high[j] - v[j], v[i] - low[i]))
        v[j] += step
        v[i] -= step
    return v * y, (v * y).sum() - v @ k @ v / 2
--- tests
[[1, 0], [0, 1]], [1, -1], 1.0, [[0, 1]]
[[2, 1, 0], [1, 2, 1], [0, 1, 2]], [1, -1, 1], 0.5, [[0, 1], [2, 1], [0, 2]]
(lambda a: (a @ a.T + np.eye(8)).round(4).tolist())(np.array(n(8, 3))), [1, -1, 1, 1, -1, -1, 1, -1], 1.0, [[p, (p + s) % 8] for s in (1, 3, 5) for p in range(8)]
(lambda a: (a @ a.T + np.eye(15)).round(4).tolist())(np.array(n(15, 4))), [1 if j % 3 else -1 for j in range(15)], 0.2, [[p, (p + s) % 15] for s in (1, 2, 7) for p in range(15)]
