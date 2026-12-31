=== Pairwise Euclidean Distances | easy | Machine Learning, Linear Algebra | pairwise_distances(a: array, b: array) -> array
Matrix `a` has shape `(m, d)` and matrix `b` has shape `(n, d)`. Each row is a point.

Return a matrix of shape `(m, n)` with the Euclidean distance between each point of `a` and each point of `b`. Try it without a loop.
--- notes
Broadcasting does it: `a[:, None] - b[None]` has shape `(m, n, d)`. With large inputs, `|x|² + |y|² − 2x·y` needs far less memory, but rounding can make it slightly negative, so clip it at 0 before the root.
--- numpy
def pairwise_distances(a, b):
    return np.sqrt(((a[:, None] - b[None]) ** 2).sum(-1))
--- torch
def pairwise_distances(a, b):
    return torch.cdist(a, b)
--- tests
[[0, 0], [3, 4]], [[0, 0], [6, 8]]
[[1, 2, 3]], [[1, 2, 3], [4, 6, 3]]
n(5, 3), n(4, 3)
n(1, 8), n(7, 8)
n(20, 2), n(15, 2)
=== Cosine Similarity Matrix | easy | Machine Learning, Linear Algebra | cosine_similarity(a: array, b: array) -> array
The cosine similarity of two vectors is their dot product, divided by the product of their lengths.

Return a matrix with the similarity of each row of `a`, shape `(m, d)`, to each row of `b`, shape `(n, d)`. If a row has only zeros, its similarity to everything is 0.
--- notes
Divide each row by its length once, then a single matrix product gives all pairs. A row of zeros has length 0: replace that by 1 before dividing.
--- numpy
def cosine_similarity(a, b):
    def unit(x):
        length = np.linalg.norm(x, axis=1, keepdims=True)
        return x / np.where(length == 0, 1, length)
    return unit(a) @ unit(b).T
--- torch
def cosine_similarity(a, b):
    return F.cosine_similarity(a[:, None], b[None], dim=-1)
--- tests
[[1, 0], [1, 1]], [[2, 0], [0, 3]]
[[1, 2], [0, 0]], [[-1, -2]]
n(4, 6), n(5, 6)
n(1, 3), n(1, 3)
n(12, 10), n(9, 10)
=== Standardize the Columns | easy | Machine Learning, Statistics | standardize(x: array) -> array
Each row of `x` is a sample, and each column a feature. Shift and scale every column so that its mean is 0 and its standard deviation is 1. Divide by the number of rows for the variance, not by one less.

A column in which all values are the same becomes all zeros.
--- notes
Subtract the mean and divide by the standard deviation along axis 0. Replace a deviation of 0 by 1, so that constant columns give 0 instead of a division by zero. In practice, mean and deviation come from the training data and are used again for new data.
--- numpy
def standardize(x):
    std = x.std(axis=0)
    return (x - x.mean(axis=0)) / np.where(std == 0, 1, std)
--- torch
def standardize(x):
    std = x.std(dim=0, correction=0)
    return (x - x.mean(dim=0)) / torch.where(std == 0, 1.0, std)
--- tests
[[1, 10], [2, 10], [3, 10]]
[[0, 4], [2, 8]]
n(8, 3)
n(1, 4)
u(-100, 100, 25, 5)
=== One-Hot Encoding | easy | Machine Learning | one_hot(labels: ints, classes: int) -> ints
Turn each label into a row with `classes` numbers: 1 at the position of the label, and 0 everywhere else.

Labels are between 0 and `classes - 1`.
--- notes
Row `k` of the identity matrix is the encoding of label `k`, so indexing that matrix with all labels is enough.
--- numpy
def one_hot(labels, classes):
    return np.eye(classes, dtype=int)[labels]
--- torch
def one_hot(labels, classes):
    return F.one_hot(labels, classes)
--- tests
[2, 0, 1], 3
[1, 1], 4
i(0, 6, 12), 6
[0], 1
i(0, 10, 30), 10
=== Covariance Matrix | easy | Statistics, Linear Algebra | covariance(x: array) -> array
Each row of `x`, shape `(n, d)`, is a sample. Return the sample covariance matrix of shape `(d, d)`, which divides by `n - 1`:

```math
\Sigma = \frac{1}{n-1} \sum_{i=1}^{n} (x_i - \bar{x})(x_i - \bar{x})^\top
```

There are at least two samples.
--- notes
Subtract the mean of each column. Then `centered.T @ centered` is the sum of the outer products of all rows.
--- numpy
def covariance(x):
    centered = x - x.mean(axis=0)
    return centered.T @ centered / (len(x) - 1)
--- torch
def covariance(x):
    return torch.atleast_2d(torch.cov(x.T))
--- tests
[[1, 2], [3, 6]]
[[1, 0], [0, 1], [1, 1]]
n(10, 4)
n(2, 3)
n(40, 5)
=== Largest Eigenvalue by Power Iteration | medium | Linear Algebra, Optimization | power_iteration(a: array, steps: int) -> float
`a` is a symmetric matrix. Find an estimate of its eigenvalue with the largest absolute value:

1. Start with a vector of ones, divided by its length.
2. Repeat `steps` times: multiply `a` with the vector, and divide the result by its length.
3. Return the Rayleigh quotient `v · (a v)` of the final vector `v`.
--- notes
Each multiplication stretches the part of the vector along the dominant eigenvector more than any other part, so the direction converges to it. How fast depends on the ratio of the two largest absolute eigenvalues. PageRank and spectral normalization work this way.
--- numpy
def power_iteration(a, steps):
    v = np.ones(len(a)) / np.sqrt(len(a))
    for _ in range(steps):
        v = a @ v
        v /= np.linalg.norm(v)
    return v @ a @ v
--- torch
def power_iteration(a, steps):
    v = F.normalize(torch.linalg.matrix_power(a, steps) @ torch.ones(len(a)), dim=0)
    return v @ a @ v
--- tests
[[2, 0], [0, 1]], 1
[[2, 1], [1, 3]], 50
[[4, 1, 0], [1, 3, 1], [0, 1, 2]], 0
[[4, 1, 0], [1, 3, 1], [0, 1, 2]], 5
[[-6, 1, 0], [1, 2, 1], [0, 1, 2]], 40
=== Principal Component Analysis | medium | Machine Learning, Linear Algebra | pca(x: array, k: int) -> array
Project the samples in the rows of `x` onto the `k` directions in which they vary the most.

- Subtract the mean of every column first.
- Order the directions by variance, the largest first.
- A direction and its opposite are equally good. Choose the one whose entry with the largest absolute value is positive.

Return a matrix of shape `(n, k)`.
--- notes
The directions are the eigenvectors of the covariance matrix, or equivalently the right singular vectors of the centered data. The SVD avoids squaring the data, which is more exact. Without the rule about signs, two correct programs could give opposite columns.
--- numpy
def pca(x, k):
    x = x - x.mean(axis=0)
    values, vectors = np.linalg.eigh(x.T @ x)
    vectors = vectors[:, ::-1][:, :k]
    largest = vectors[np.abs(vectors).argmax(axis=0), np.arange(k)]
    return x @ (vectors * np.sign(largest))
--- torch
def pca(x, k):
    x = x - x.mean(dim=0)
    directions = torch.linalg.svd(x, full_matrices=False).Vh[:k]
    largest = directions.gather(1, directions.abs().argmax(dim=1, keepdim=True))
    return x @ (directions * largest.sign()).T
--- tests
[[1, 0], [2, 0], [6, 0]], 1
[[2, 1], [4, 3], [6, 4], [8, 8]], 2
n(10, 4), 2
n(30, 5), 3
n(12, 3), 1
=== Low-Rank Approximation | medium | Linear Algebra | low_rank(a: array, k: int) -> array
Find the matrix of rank `k` or less that is closest to `a`, measured by the sum of the squared differences.
--- notes
The theorem of Eckart, Young and Mirsky: keep the `k` largest singular values and set the others to 0. The idea is behind image compression, recommender systems and LoRA.
--- numpy
def low_rank(a, k):
    u, s, vt = np.linalg.svd(a, full_matrices=False)
    return (u[:, :k] * s[:k]) @ vt[:k]
--- torch
def low_rank(a, k):
    values, vectors = torch.linalg.eigh(a.T @ a)
    v = vectors[:, -k:]
    return a @ v @ v.T
--- tests
[[3, 0], [0, 1]], 1
[[1, 2], [2, 4]], 1
n(5, 4), 2
n(6, 8), 3
n(4, 4), 4
=== Gram-Schmidt Orthogonalization | medium | Linear Algebra | gram_schmidt(a: array) -> array
The columns of `a`, shape `(m, n)` with `m >= n`, are linearly independent. Turn them into orthonormal columns: each has length 1, and all are perpendicular to each other.

Go from left to right. From each column, subtract its projections onto the columns that are already done, then divide it by its length.
--- notes
This gives the matrix Q of a QR decomposition in which the diagonal of R is positive. Subtracting the projections one after the other from what is left ("modified" Gram-Schmidt) is much less sensitive to rounding than computing all of them from the original column.
--- numpy
def gram_schmidt(a):
    q = a.copy()
    for j in range(a.shape[1]):
        for k in range(j):
            q[:, j] -= (q[:, k] @ q[:, j]) * q[:, k]
        q[:, j] /= np.linalg.norm(q[:, j])
    return q
--- torch
def gram_schmidt(a):
    q, r = torch.linalg.qr(a)
    return q * r.diagonal().sign()
--- tests
[[3, 1], [4, 2]]
[[1, 1], [0, 1], [0, 1]]
n(4, 4)
n(8, 3)
n(3, 1)
=== Confusion Matrix | easy | Machine Learning, Statistics | confusion_matrix(truth: ints, predicted: ints, classes: int) -> ints
Return a matrix of shape `(classes, classes)`. The number in row `i` and column `j` says how many samples of class `i` were predicted as class `j`.
--- notes
`truth * classes + predicted` gives each cell its own number, so counting these numbers fills the whole matrix at once. `np.add.at` works, too, but `matrix[truth, predicted] += 1` counts repeated pairs only once.
--- numpy
def confusion_matrix(truth, predicted, classes):
    return np.bincount(truth * classes + predicted, minlength=classes ** 2).reshape(classes, classes)
--- torch
def confusion_matrix(truth, predicted, classes):
    matrix = torch.zeros(classes, classes, dtype=torch.int64)
    return matrix.index_put_((truth, predicted), torch.ones_like(truth), accumulate=True)
--- tests
[0, 1, 1, 0], [0, 1, 0, 0], 2
[2, 2, 1], [2, 0, 1], 3
i(0, 4, 40), i(0, 4, 40), 4
[1], [0], 5
i(0, 3, 100), i(0, 3, 100), 3
=== Macro F1 Score | easy | Machine Learning, Statistics | macro_f1(truth: ints, predicted: ints, classes: int) -> float
For each class, the F1 score is

```math
F_1 = \frac{2\,TP}{2\,TP + FP + FN}
```

where TP counts the samples of the class that were found, FP those wrongly given to it, and FN those of it that were missed. If all three are 0, the score of that class is 0.

Return the average over all classes, each with the same weight.
--- notes
`2TP + FP + FN` is the number of predictions of the class plus the number of its samples. Macro averages treat rare classes like common ones, which is why they are popular for unbalanced data. The micro average over all classes would be the accuracy.
--- numpy
def macro_f1(truth, predicted, classes):
    scores = []
    for c in range(classes):
        hits = ((truth == c) & (predicted == c)).sum()
        total = (truth == c).sum() + (predicted == c).sum()
        scores.append(2 * hits / total if total else 0.0)
    return float(np.mean(scores))
--- torch
def macro_f1(truth, predicted, classes):
    a, b = F.one_hot(truth, classes), F.one_hot(predicted, classes)
    return (2 * (a * b).sum(0) / (a + b).sum(0).clamp(min=1)).mean()
--- tests
[0, 0, 1, 1], [0, 1, 1, 1], 2
[0, 1, 2], [0, 1, 1], 4
i(0, 3, 30), i(0, 3, 30), 3
[1, 1, 1], [0, 0, 0], 2
i(0, 5, 80), i(0, 5, 80), 5
=== ROC AUC With Ties | medium | Machine Learning, Statistics | roc_auc(labels: ints, scores: array) -> float
`labels` are 0 or 1, and `scores` say how sure a model is that the label is 1.

The area under the ROC curve is the probability that a random positive sample has a higher score than a random negative one. An equal score counts as one half. Return it.

There is at least one sample of each label, and up to 2,000 samples.
--- notes
Comparing all pairs works for small inputs. For large ones, sort and use ranks: the sum of the ranks of the positives, minus `p(p+1)/2`, divided by the number of pairs. Equal scores share the average of their ranks. This is the Mann-Whitney U statistic.
--- numpy
def roc_auc(labels, scores):
    _, group, counts = np.unique(scores, return_inverse=True, return_counts=True)
    ranks = (np.cumsum(counts) - (counts - 1) / 2)[group]
    p = labels.sum()
    return float((ranks[labels == 1].sum() - p * (p + 1) / 2) / (p * (len(labels) - p)))
--- torch
def roc_auc(labels, scores):
    difference = scores[labels == 1][:, None] - scores[labels == 0][None]
    return ((difference.sign() + 1) / 2).mean()
--- tests
[0, 0, 1, 1], [0.1, 0.4, 0.35, 0.8]
[1, 0, 1], [0.5, 0.5, 0.7]
[0, 1] + i(0, 2, 30), pick([0.1, 0.2, 0.3, 0.4, 0.5], 32)
[1, 1, 0], [0.1, 0.2, 0.9]
[0, 1] + i(0, 2, 398), u(0, 1, 400)
=== Average Precision | medium | Machine Learning, Statistics | average_precision(labels: ints, scores: array) -> float
Sort the samples by their score, the highest first. All scores are different. At each sample with label 1, the precision is the share of positives among all samples up to there.

Return the average of these precisions over all positives. There is at least one.
--- notes
After sorting, a running sum of the labels tells how many positives there are up to each position. Only positions with a positive count. Search engines and object detectors are compared with the mean of this value over many queries or classes.
--- numpy
def average_precision(labels, scores):
    found = labels[np.argsort(-scores)]
    precision = np.cumsum(found) / np.arange(1, len(found) + 1)
    return float((precision * found).sum() / found.sum())
--- torch
def average_precision(labels, scores):
    ranks = torch.sort((scores[None] >= scores[:, None]).sum(1)[labels == 1]).values
    return (torch.arange(1, len(ranks) + 1) / ranks).mean()
--- tests
[1, 0, 1], [0.9, 0.8, 0.7]
[0, 0, 1], [0.3, 0.2, 0.1]
[1] + i(0, 2, 19), [x / 100 for x in perm(20)]
[0, 1, 1, 0], [0.1, 0.9, 0.8, 0.2]
[1] + i(0, 2, 149), [x / 1000 for x in perm(150)]
=== Ranking Quality With NDCG | medium | Machine Learning, Statistics | ndcg_at_k(relevance: ints, k: int) -> float
A search engine returned some documents. `relevance[i]` says how relevant the one at position `i` is, from 0 for not at all. The discounted cumulative gain of the first `k` positions is

```math
DCG@k = \sum_{i=1}^{k} \frac{2^{rel_i} - 1}{\log_2(i + 1)}
```

Divide it by the DCG that the best order of the same documents would have. If no document is relevant, return 0. `k` can be larger than the number of documents.
--- notes
The best order is by relevance, the highest first. The logarithm makes a good result at the top worth more than the same one further down, and the division makes queries comparable.
--- numpy
def ndcg_at_k(relevance, k):
    def dcg(values):
        values = values[:k]
        return ((2.0 ** values - 1) / np.log2(np.arange(len(values)) + 2)).sum()
    best = dcg(np.sort(relevance)[::-1])
    return float(dcg(relevance) / best) if best > 0 else 0.0
--- torch
def ndcg_at_k(relevance, k):
    gains = 2.0 ** relevance - 1
    discounts = 1 / torch.log2(torch.arange(len(gains)) + 2.0)
    discounts[k:] = 0
    best = (gains.sort(descending=True).values * discounts).sum()
    return (gains * discounts).sum() / best if best > 0 else 0.0
--- tests
[3, 2, 0, 1], 4
[0, 1], 1
i(0, 4, 12), 5
[0, 0, 0], 3
i(0, 5, 30), 100
=== Expected Calibration Error | medium | Machine Learning, Statistics | calibration_error(confidence: array, correct: ints, bins: int) -> float
A model that is 80% sure should be right in 80% of the cases. To measure how far it is from that:

1. Split the range from 0 to 1 into `bins` equal parts. A part contains its upper end but not its lower one, so with 10 bins, 0.3 belongs to the third.
2. In each part, take the difference between the average confidence and the share of correct answers.
3. Return the average of the absolute differences, weighted by how many samples are in each part.

All confidences are larger than 0.
--- notes
`ceil(confidence * bins) - 1` finds the part. Empty parts count for nothing. Rounding can put a value at an edge into the wrong part, so take care of it, for example by rounding the product first. Modern networks are usually too sure of themselves, and temperature scaling is the simplest cure.
--- numpy
def calibration_error(confidence, correct, bins):
    part = np.ceil(np.round(confidence * bins, 9)).astype(int) - 1
    error = 0.0
    for b in range(bins):
        inside = part == b
        if inside.any():
            error += inside.mean() * abs(confidence[inside].mean() - correct[inside].mean())
    return error
--- torch
def calibration_error(confidence, correct, bins):
    part = torch.ceil(torch.round(confidence * bins, decimals=9)).long() - 1
    sums = torch.zeros(bins).index_add_(0, part, confidence - correct)
    return sums.abs().sum() / len(confidence)
--- tests
[0.9, 0.8, 0.3], [1, 0, 0], 10
[0.6, 0.6, 0.6, 0.6], [1, 1, 1, 0], 5
u(0.01, 1, 40), i(0, 2, 40), 10
[0.3, 0.6, 1.0], [0, 1, 1], 10
u(0.01, 1, 200), i(0, 2, 200), 15
=== Linear Regression in Closed Form | easy | Machine Learning, Linear Algebra | linear_regression(x: array, y: array) -> array
Find the weights and the intercept that minimize the sum of the squared errors of `x @ w + b`, compared to `y`.

`x` has shape `(n, d)`, with more rows than columns, and the columns are independent. Return an array with the `d` weights, followed by the intercept.
--- notes
Add a column of ones for the intercept. Then solve the normal equations `XᵀX w = Xᵀy`. `np.linalg.lstsq` does it without squaring the matrix, which is more exact. Never compute the inverse for this.
--- numpy
def linear_regression(x, y):
    x = np.column_stack([x, np.ones(len(x))])
    return np.linalg.solve(x.T @ x, x.T @ y)
--- torch
def linear_regression(x, y):
    x = torch.cat([x, torch.ones(len(x), 1)], dim=1)
    return torch.linalg.lstsq(x, y[:, None]).solution[:, 0]
--- tests
[[1], [2], [3]], [3, 5, 7]
[[0, 1], [1, 0], [1, 1], [2, 1]], [1, 2, 3, 4.5]
n(20, 3), n(20)
n(50, 1), n(50)
n(40, 6), n(40)
=== Ridge Regression | easy | Machine Learning, Linear Algebra | ridge(x: array, y: array, strength: float) -> array
Return the weights `w` that minimize

```math
\lVert Xw - y \rVert^2 + \lambda \lVert w \rVert^2
```

where λ is `strength`, which is larger than 0. There is no intercept. `x` can have more columns than rows.
--- notes
Setting the gradient to zero gives `(XᵀX + λI) w = Xᵀy`. Adding λ to the diagonal makes the matrix invertible, even with more columns than rows, and pulls the weights towards 0.
--- numpy
def ridge(x, y, strength):
    return np.linalg.solve(x.T @ x + strength * np.eye(x.shape[1]), x.T @ y)
--- torch
def ridge(x, y, strength):
    # The same as least squares with one more row for each weight
    d = x.shape[1]
    a = torch.cat([x, strength ** 0.5 * torch.eye(d)])
    return torch.linalg.lstsq(a, torch.cat([y, torch.zeros(d)])[:, None]).solution[:, 0]
--- tests
[[1], [2]], [2, 4], 1.0
[[1, 0], [0, 1]], [3, 5], 0.5
n(15, 4), n(15), 2.0
n(3, 6), n(3), 0.1
n(30, 5), n(30), 10.0
=== Linear Regression by Gradient Descent | easy | Machine Learning, Optimization | gradient_descent(x: array, y: array, rate: float, steps: int) -> array
Train `x @ w + b` with gradient descent on the mean squared error. Start with all weights and the bias at 0. In each of the `steps`, compute both gradients from the same predictions, then subtract `rate` times the gradient.

Return an array with the weights, followed by the bias.
--- notes
The gradient of the mean squared error is `2/n · Xᵀ(Xw + b − y)` for the weights, and twice the mean error for the bias. A common mistake is to update the weights first and then use them for the gradient of the bias.
--- numpy
def gradient_descent(x, y, rate, steps):
    w, b = np.zeros(x.shape[1]), 0.0
    for _ in range(steps):
        error = x @ w + b - y
        w -= rate * 2 * x.T @ error / len(y)
        b -= rate * 2 * error.mean()
    return np.append(w, b)
--- torch
def gradient_descent(x, y, rate, steps):
    p = torch.zeros(x.shape[1] + 1, requires_grad=True)
    for _ in range(steps):
        loss = F.mse_loss(x @ p[:-1] + p[-1], y)
        gradient, = torch.autograd.grad(loss, p)
        with torch.no_grad():
            p -= rate * gradient
    return p
--- tests
[[1], [2]], [2, 4], 0.1, 1
[[1], [2], [3]], [2, 4, 6], 0.05, 100
n(12, 3), n(12), 0.1, 20
n(8, 2), n(8), 0.01, 0
n(30, 4), n(30), 0.05, 150
=== Train a Logistic Regression | medium | Machine Learning, Optimization | logistic_regression(x: array, y: ints, rate: float, steps: int) -> array
Train a classifier for the labels 0 and 1 that predicts the probability `sigmoid(x @ w + b)`. Minimize the average cross-entropy with gradient descent, from all zeros, for `steps` steps with the learning rate `rate`.

Return an array with the weights, followed by the bias.
--- notes
The derivatives of the sigmoid and of the logarithm cancel each other, and the gradient is as simple as that of linear regression: `Xᵀ(p − y) / n`.
--- numpy
def logistic_regression(x, y, rate, steps):
    w, b = np.zeros(x.shape[1]), 0.0
    for _ in range(steps):
        error = 1 / (1 + np.exp(-(x @ w + b))) - y
        w -= rate * x.T @ error / len(y)
        b -= rate * error.mean()
    return np.append(w, b)
--- torch
def logistic_regression(x, y, rate, steps):
    layer = nn.Linear(x.shape[1], 1)
    nn.init.zeros_(layer.weight), nn.init.zeros_(layer.bias)
    optimizer = torch.optim.SGD(layer.parameters(), lr=rate)
    for _ in range(steps):
        optimizer.zero_grad()
        F.binary_cross_entropy_with_logits(layer(x)[:, 0], y.double()).backward()
        optimizer.step()
    return torch.cat([layer.weight[0], layer.bias])
--- tests
[[1], [-1]], [1, 0], 0.5, 1
[[0], [1], [2], [3]], [0, 0, 1, 1], 0.5, 50
n(20, 3), i(0, 2, 20), 0.3, 40
n(6, 2), [1, 1, 1, 1, 1, 1], 0.1, 10
n(50, 4), i(0, 2, 50), 1.0, 100
=== Lasso by Coordinate Descent | hard | Machine Learning, Optimization | lasso(x: array, y: array, strength: float, rounds: int) -> array
Minimize

```math
\frac{1}{2n} \lVert Xw - y \rVert^2 + \lambda \sum_j |w_j|
```

where λ is `strength`. Start with all weights at 0. In each of the `rounds`, go through the weights from first to last, and set each one to its best value while the others stay fixed.

No column of `x` is all zeros.
--- notes
With the others fixed, let `ρ = xⱼ · (y − Xw + xⱼwⱼ) / n` and `z = |xⱼ|² / n`. The best value is `ρ` pulled towards 0 by λ ("soft threshold"), divided by `z`: `sign(ρ) · max(|ρ| − λ, 0) / z`. So weights that help little become exactly 0, unlike with ridge regression. Keep the residual up to date instead of computing it anew for each weight.
--- numpy
def lasso(x, y, strength, rounds):
    n, d = x.shape
    w, residual = np.zeros(d), y.copy()
    for _ in range(rounds):
        for j in range(d):
            residual += x[:, j] * w[j]
            rho = x[:, j] @ residual / n
            w[j] = np.sign(rho) * max(abs(rho) - strength, 0) / (x[:, j] @ x[:, j] / n)
            residual -= x[:, j] * w[j]
    return w
--- torch
def lasso(x, y, strength, rounds):
    n, d = x.shape
    gram, target, w = x.T @ x / n, x.T @ y / n, torch.zeros(d)
    for _ in range(rounds):
        for j in range(d):
            rho = target[j] - gram[j] @ w + gram[j, j] * w[j]
            w[j] = F.softshrink(rho, strength) / gram[j, j]
    return w
--- tests
[[1, 0], [0, 1]], [3, 0.5], 0.5, 1
[[1, 2], [2, 1], [3, 3]], [1, 2, 3], 0.1, 100
n(20, 5), n(20), 0.05, 30
n(10, 3), n(10), 5.0, 5
n(40, 8), n(40), 0.1, 50
=== K-Nearest Neighbors | easy | Machine Learning | knn_predict(points: array, labels: ints, queries: array, k: int) -> ints
For each row of `queries`, find the `k` rows of `points` with the smallest Euclidean distance, and return the label that is most common among them. If several are, return the smallest of these labels.

No two points are equally far from a query.
--- notes
There is no training: all work happens when predicting. The root in the distance doesn't change the order, so it can be left out. `np.bincount(...).argmax()` returns the first of several maxima, which is the smallest label.
--- numpy
def knn_predict(points, labels, queries, k):
    distances = ((queries[:, None] - points[None]) ** 2).sum(-1)
    nearest = np.argsort(distances, axis=1)[:, :k]
    return np.array([np.bincount(labels[row]).argmax() for row in nearest])
--- torch
def knn_predict(points, labels, queries, k):
    nearest = torch.cdist(queries, points).topk(k, largest=False).indices
    return F.one_hot(labels)[nearest].sum(1).argmax(1)
--- tests
[[0], [1], [5], [6]], [0, 0, 1, 1], [[0.4], [5.7]], 3
[[0, 0], [1, 1], [3, 3]], [2, 1, 0], [[0.1, 0]], 2
n(30, 2), i(0, 3, 30), n(8, 2), 5
n(10, 4), i(0, 2, 10), n(5, 4), 1
n(60, 3), i(0, 5, 60), n(20, 3), 7
=== K-Means Clustering | medium | Machine Learning, Unsupervised Learning | k_means(points: array, centers: array, steps: int) -> array
Improve the `centers` for `steps` rounds. In each round:

1. Give every point to its nearest center. If two are equally near, take the one with the smaller index.
2. Move each center to the average of its points. A center without points stays where it is.

Return the final centers.
--- notes
This is Lloyd's algorithm. Neither step can make the sum of squared distances larger, so it always converges, but maybe not to the best solution. That is why good starting points matter, see k-means++.
--- numpy
def k_means(points, centers, steps):
    centers = centers.copy()
    for _ in range(steps):
        nearest = ((points[:, None] - centers[None]) ** 2).sum(-1).argmin(1)
        for c in range(len(centers)):
            if (nearest == c).any():
                centers[c] = points[nearest == c].mean(0)
    return centers
--- torch
def k_means(points, centers, steps):
    for _ in range(steps):
        member = F.one_hot(((points[:, None] - centers[None]) ** 2).sum(-1).argmin(1), len(centers)).double()
        count = member.sum(0)[:, None]
        centers = torch.where(count > 0, member.T @ points / count.clamp(min=1), centers)
    return centers
--- tests
[[0], [2], [10], [12]], [[0], [10]], 1
[[0, 0], [0, 2], [8, 8], [8, 6]], [[0, 0], [1, 1]], 5
n(30, 2), n(3, 2), 10
[[0], [1]], [[0], [100]], 3
n(80, 3), n(5, 3), 15
=== Gaussian Naive Bayes | medium | Machine Learning, Statistics | gaussian_nb(x: array, y: ints, queries: array) -> ints
Train a naive Bayes classifier: within each class, every feature follows its own normal distribution, independent of the others.

- Use the mean of each class, and its variance divided by the number of its samples, plus `1e-9`.
- The probability of a class before seeing the features is its share of the samples.

Return the most probable class for each row of `queries`. Classes are 0, 1, 2 and so on, and each has at least two samples.
--- notes
Add logarithms instead of multiplying probabilities, which would become 0 with many features. For each class: `log prior − ½ Σ (log 2πσ² + (x − μ)² / σ²)`. The small number keeps the variance of a constant feature from being 0.
--- numpy
def gaussian_nb(x, y, queries):
    scores = []
    for c in range(y.max() + 1):
        mean, variance = x[y == c].mean(0), x[y == c].var(0) + 1e-9
        likelihood = -0.5 * (np.log(2 * np.pi * variance) + (queries - mean) ** 2 / variance).sum(1)
        scores.append(np.log((y == c).mean()) + likelihood)
    return np.argmax(scores, axis=0)
--- torch
def gaussian_nb(x, y, queries):
    scores = []
    for c in range(int(y.max()) + 1):
        own = x[y == c]
        normal = torch.distributions.Normal(own.mean(0), (own.var(0, correction=0) + 1e-9).sqrt())
        scores.append(normal.log_prob(queries).sum(1) + math.log(len(own) / len(x)))
    return torch.stack(scores).argmax(0)
--- tests
[[1], [2], [8], [9]], [0, 0, 1, 1], [[3], [7]]
[[0, 0], [1, 1], [5, 0], [6, 1]], [0, 0, 1, 1], [[5, 1], [0, 1], [2, 0]]
n(30, 3), [0, 0, 1, 1, 2, 2] + i(0, 3, 24), n(12, 3)
n(8, 2), [0, 0, 0, 0, 0, 0, 1, 1], n(6, 2)
n(80, 5), [0, 0, 1, 1, 2, 2, 3, 3] + i(0, 4, 72), n(30, 5)
=== Spam Filter With Naive Bayes | medium | Machine Learning, Natural Language Processing | spam_probability(messages: list, labels: list, message: str) -> float
Each of the `messages` is a text of words with spaces between them, and its label is 1 for spam and 0 for others. Both kinds are there.

Return the probability that a new `message` is spam, with the multinomial naive Bayes model:

- The probability of a word in a class is `(count + 1) / (total + V)`: how often the word is in the messages of the class, the number of all words in them, and the number `V` of different words in all `messages`.
- Words that are in none of the `messages` are ignored.
- The probability of a class before reading the message is its share of the messages.
--- notes
Sum up logarithms for each class. The difference `d` of the two sums becomes a probability with the sigmoid `1 / (1 + e^(−d))`. Adding 1 to each count (Laplace smoothing) keeps one unknown word from making a class impossible.
--- numpy
def spam_probability(messages, labels, message):
    known = {word for text in messages for word in text.split()}
    score = {}
    for c in (0, 1):
        words = [word for text, label in zip(messages, labels) if label == c for word in text.split()]
        counts = collections.Counter(words)
        score[c] = math.log(labels.count(c) / len(labels)) + sum(
            math.log((counts[word] + 1) / (len(words) + len(known))) for word in message.split() if word in known)
    return 1 / (1 + math.exp(score[0] - score[1]))
--- check
def spam_probability(messages, labels, message):
    from fractions import Fraction
    vocabulary = sorted(set(" ".join(messages).split()))
    joint = []
    for c in (0, 1):
        text = " ".join(m for m, l in zip(messages, labels) if l == c).split()
        p = Fraction(sum(l == c for l in labels), len(labels))
        for word in message.split():
            if word in vocabulary:
                p *= Fraction(text.count(word) + 1, len(text) + len(vocabulary))
        joint.append(p)
    return float(joint[1] / sum(joint))
--- tests
["win money now", "meet me now"], [1, 0], "win money"
["free offer", "lunch today", "free lunch"], [1, 0, 0], "free unknown"
["buy cheap pills", "cheap flights buy now", "see you at lunch", "project notes attached", "buy lunch"], [1, 1, 0, 0, 0], "buy cheap lunch now"
["a b", "c d", "a c"], [0, 0, 1], "x y z"
[" ".join(pick(["cash", "prize", "team", "report", "click", "hello"], 8)) for _ in range(20)], [0, 1] + i(0, 2, 18), "click cash prize team team"
=== Best Split of a Decision Tree | medium | Machine Learning | best_split(x: array, y: ints) -> list
A decision tree splits its samples by one feature: those with `x[feature] <= threshold` go to the left, the others to the right. The Gini impurity of a group is

```math
G = 1 - \sum_c p_c^2
```

where the `p` are the shares of the classes in it. Find the split with the lowest average impurity of both sides, weighted by their sizes. Neither side may be empty.

Thresholds are halfway between two neighboring different values of a feature. If several splits are equally good (up to `1e-9`), take the one with the smallest feature, then the smallest threshold.

Return `[feature, threshold, impurity]`. At least one feature has two different values.
--- notes
For each feature, sort the samples and move them from right to left one at a time while keeping the counts of the classes. That takes `O(n log n)` per feature instead of `O(n²)`. This is the step that CART repeats for each node.
--- numpy
def best_split(x, y):
    n, classes = len(y), y.max() + 1
    best = None
    for feature in range(x.shape[1]):
        order = np.argsort(x[:, feature], kind="stable")
        values = x[order, feature]
        left = np.cumsum(np.eye(classes)[y[order]], axis=0)
        right = left[-1] - left
        for k in range(1, n):
            if values[k] == values[k - 1]:
                continue
            impurity = (k - (left[k - 1] ** 2).sum() / k + (n - k) - (right[k - 1] ** 2).sum() / (n - k)) / n
            if best is None or impurity < best[2] - 1e-9:
                best = [feature, float((values[k - 1] + values[k]) / 2), float(impurity)]
    return best
--- check
def best_split(x, y):
    gini = lambda group: 1 - sum(np.mean(group == c) ** 2 for c in set(group.tolist()))
    splits = []
    for feature in range(x.shape[1]):
        values = np.unique(x[:, feature])
        for threshold in (values[1:] + values[:-1]) / 2:
            left = x[:, feature] <= threshold
            splits.append((round(left.mean() * gini(y[left]) + (~left).mean() * gini(y[~left]), 9), feature, threshold))
    impurity, feature, threshold = min(splits)
    return [feature, threshold, impurity]
--- tests
[[1], [2], [3], [4]], [0, 0, 1, 1]
[[1, 5], [2, 1], [3, 6], [4, 2]], [0, 1, 0, 1]
u(0, 5, 20, 3), i(0, 3, 20)
[[1, 1], [1, 2], [1, 2]], [1, 1, 1]
[[float(v) for v in i(0, 6, 4)] for _ in range(60)], i(0, 4, 60)
=== One Round of AdaBoost | medium | Machine Learning, Ensemble Learning | adaboost_round(weights: array, truth: ints, predicted: ints) -> tuple(float, array)
AdaBoost trains weak classifiers one after the other, and gives more weight to the samples that were wrong so far. Labels and predictions are -1 or 1.

1. The error is the sum of the `weights` of the wrong predictions, divided by the sum of all weights. It is larger than 0 and less than 1.
2. The say of this classifier is `alpha = ½ · ln((1 − error) / error)`.
3. Multiply each weight by `exp(−alpha · truth · predicted)`, then divide all by their sum.

Return `alpha` and the new weights.
--- notes
`truth · predicted` is 1 where the classifier was right and -1 where it was wrong, so one formula covers both. After the update, the wrong samples together have exactly half of the weight. So the next classifier can't just repeat this one.
--- numpy
def adaboost_round(weights, truth, predicted):
    error = weights[truth != predicted].sum() / weights.sum()
    alpha = 0.5 * np.log((1 - error) / error)
    weights = weights * np.exp(-alpha * truth * predicted)
    return alpha, weights / weights.sum()
--- torch
def adaboost_round(weights, truth, predicted):
    wrong = truth != predicted
    p = weights / weights.sum()
    error = p[wrong].sum()
    # What was wrong gets half of the weight, and so does the rest
    return -0.5 * torch.logit(error), torch.where(wrong, p / (2 * error), p / (2 * (1 - error)))
--- tests
[0.25, 0.25, 0.25, 0.25], [1, 1, -1, -1], [1, -1, -1, -1]
[0.5, 0.3, 0.2], [1, -1, 1], [1, 1, 1]
u(0.1, 1, 10), [1, -1] * 5, [1, 1, -1, -1, 1, -1, 1, 1, 1, -1]
[1.0, 1.0], [1, 1], [1, -1]
u(0.1, 1, 40), [1] * 40, [-1, 1] + pick([-1, 1], 38)
=== Gradient Boosting With Stumps | hard | Machine Learning, Ensemble Learning | boost(x: array, y: array, rounds: int, rate: float) -> array
Fit a gradient boosting model for the squared error on one feature:

1. The first prediction for every sample is the average of `y`.
2. In each round, compute the residuals `y - prediction`. Find the split `x <= threshold` for which predicting the average residual on both sides has the smallest sum of squared errors. Thresholds are halfway between neighboring values of `x`, and among equally good ones (up to `1e-9`) the smallest is taken.
3. Add `rate` times these averages to the predictions.

All values of `x` are different, and there are at least two. Return the final predictions, in the order of `x`.
--- notes
For the squared error, the residuals are the negative gradient, so each stump is a step of gradient descent in the space of predictions. Minimizing the squared error of a split is the same as maximizing `L²/nₗ + R²/nᵣ`, with the sums `L` and `R` of the residuals on both sides. Prefix sums give all splits at once.
--- numpy
def boost(x, y, rounds, rate):
    order = np.argsort(x)
    y, n = y[order], len(y)
    prediction = np.full(n, y.mean())
    k = np.arange(1, n)
    for _ in range(rounds):
        residual = y - prediction
        left = np.cumsum(residual)[:-1]
        right = residual.sum() - left
        gain = left ** 2 / k + right ** 2 / (n - k)
        split = int(np.argmax(gain >= gain.max() - 1e-9))
        prediction[:split + 1] += rate * left[split] / k[split]
        prediction[split + 1:] += rate * right[split] / (n - k[split])
    result = np.empty(n)
    result[order] = prediction
    return result
--- torch
def boost(x, y, rounds, rate):
    prediction = torch.full_like(y, y.mean())
    values = x.sort().values
    for _ in range(rounds):
        residual, best = y - prediction, (float("inf"), None)
        for threshold in (values[1:] + values[:-1]) / 2:
            side = (x <= threshold).double()
            step = side * (side @ residual / side.sum()) + (1 - side) * ((1 - side) @ residual / (1 - side).sum())
            error = ((residual - step) ** 2).sum().item()
            if error < best[0] - 1e-9:
                best = (error, step)
        prediction = prediction + rate * best[1]
    return prediction
--- tests
[1, 2, 3, 4], [1, 1, 5, 5], 1, 1.0
[3, 1, 2], [9, 0, 3], 2, 0.5
[float(v) for v in perm(12)], n(12), 5, 0.3
[1, 2], [4, 4.5], 0, 0.1
[float(v) for v in perm(40)], n(40), 20, 0.1
=== Train a Perceptron | easy | Machine Learning | perceptron(x: array, y: ints, rounds: int) -> array
Labels are -1 or 1. Start with all weights and the bias at 0. In each of the `rounds`, go through the samples in order. If `y * (w · x + b) <= 0`, the sample is on the wrong side: add `y * x` to the weights and `y` to the bias.

Return the weights, followed by the bias.
--- notes
Unlike with gradient descent on all data, each sample changes the weights at once. If a line can separate the classes, the perceptron finds one after a limited number of mistakes. If not, it never settles.
--- numpy
def perceptron(x, y, rounds):
    x = np.column_stack([x, np.ones(len(x))])
    w = np.zeros(x.shape[1])
    for _ in range(rounds):
        for row, label in zip(x, y):
            if label * (w @ row) <= 0:
                w += label * row
    return w
--- torch
def perceptron(x, y, rounds):
    signed = torch.cat([x, torch.ones(len(x), 1)], 1) * y[:, None]
    w = torch.zeros(signed.shape[1])
    for row in signed.repeat(rounds, 1):
        w = w + row * (row @ w <= 0)
    return w
--- tests
[[1, 1], [-1, -1]], [1, -1], 3
[[2], [1], [-1]], [1, -1, -1], 2
n(15, 2), pick([-1, 1], 15), 5
n(6, 3), [1] * 6, 1
n(40, 4), pick([-1, 1], 40), 10
=== Support Vector Machine With Pegasos | medium | Machine Learning, Optimization | svm(x: array, y: ints, strength: float, rounds: int) -> array
Train a linear support vector machine without a bias. Labels are -1 or 1, and it minimizes

```math
\frac{\lambda}{2} \lVert w \rVert^2 + \frac{1}{n} \sum_i \max(0,\ 1 - y_i\, w \cdot x_i)
```

with λ as `strength`. Start with zeros. Go through all samples in order, `rounds` times. For the sample of step `t`, counted from 1 over all rounds:

- The learning rate is `1 / (λ t)`.
- If `y * (w · x) < 1` before the step, then `w = (1 − rate · λ) w + rate · y · x`. Otherwise only `w = (1 − rate · λ) w`.

Return the weights.
--- notes
This is stochastic subgradient descent. The hinge loss only pulls at samples that are on the wrong side or too close to the border, and those end up as the support vectors. The first step always replaces the zeros completely, because `rate · λ` is 1.
--- numpy
def svm(x, y, strength, rounds):
    w, t = np.zeros(x.shape[1]), 0
    for _ in range(rounds):
        for row, label in zip(x, y):
            t += 1
            rate = 1 / (strength * t)
            inside = label * (w @ row) < 1
            w = (1 - rate * strength) * w + (rate * label * row if inside else 0)
    return w
--- torch
def svm(x, y, strength, rounds):
    w = torch.zeros(x.shape[1], requires_grad=True)
    t = 0
    for _ in range(rounds):
        for row, label in zip(x, y):
            t += 1
            loss = strength / 2 * w @ w + F.relu(1 - label * (w @ row))
            gradient, = torch.autograd.grad(loss, w)
            w = (w - gradient / (strength * t)).detach().requires_grad_()
    return w
--- tests
[[1, 0], [-1, 0]], [1, -1], 0.5, 1
[[2, 1], [1, 3], [-1, -2]], [1, 1, -1], 0.1, 5
n(12, 3), pick([-1, 1], 12), 0.1, 4
n(5, 2), [1, 1, -1, -1, 1], 1.0, 1
n(40, 5), pick([-1, 1], 40), 0.05, 5
=== Responsibilities of a Gaussian Mixture | medium | Machine Learning, Unsupervised Learning, Statistics | responsibilities(points: array, shares: array, means: array, variances: array) -> array
A mixture of `k` normal distributions produced the `points`, shape `(n, d)`. Component `j` has the share `shares[j]`, the mean `means[j]` and the same variance `variances[j]` in every direction.

This is the E-step of the EM algorithm: return a matrix of shape `(n, k)` with the probability that each point came from each component. Every row adds up to 1, even for points that are far away from everything.
--- notes
Work with logarithms: `log share − d/2 · log(2πσ²) − |x − μ|² / 2σ²`. For far points, all densities would round to 0, and 0/0 is not a number. Subtract the largest logarithm of each row before taking the exponential, as in a stable softmax.
--- numpy
def responsibilities(points, shares, means, variances):
    d = points.shape[1]
    distance = ((points[:, None] - means[None]) ** 2).sum(-1)
    log = np.log(shares) - d / 2 * np.log(2 * np.pi * variances) - distance / (2 * variances)
    p = np.exp(log - log.max(1, keepdims=True))
    return p / p.sum(1, keepdims=True)
--- torch
def responsibilities(points, shares, means, variances):
    normal = torch.distributions.Normal(means, variances[:, None].sqrt())
    return (normal.log_prob(points[:, None]).sum(-1) + shares.log()).softmax(1)
--- tests
[[0], [1], [4]], [0.5, 0.5], [[0], [4]], [1, 1]
[[1, 1]], [0.2, 0.8], [[0, 0], [2, 2]], [1, 1]
n(10, 3), [0.2, 0.3, 0.5], n(3, 3), [0.5, 1, 2]
[[1000], [-1000]], [0.5, 0.5], [[0], [1]], [1, 1]
n(30, 2), [0.1, 0.2, 0.3, 0.4], n(4, 2), [0.3, 0.6, 1, 1.5]
=== Density-Based Clustering | hard | Machine Learning, Unsupervised Learning | dbscan(points: array, radius: float, minimum: int) -> list
DBSCAN finds clusters of any shape. Two points are neighbors if their distance is at most `radius`, and each point is its own neighbor, too.

- A point with at least `minimum` neighbors is a core point.
- Core points that are neighbors belong to the same cluster.
- Another point joins the cluster of a core point that is its neighbor. If there are several, it joins the cluster with the smallest number.
- The rest is noise.

Number the clusters from 0, in the order of their first core point. Return the number for each point, and -1 for noise.
--- notes
Go through the points in order. An unvisited core point starts a new cluster, and a search from there reaches all its core points and their neighbors. Points that aren't core get a number, but the search doesn't go on from them. Because clusters are found in order, the first number that a border point gets is the smallest.
--- numpy
def dbscan(points, radius, minimum):
    near = ((points[:, None] - points[None]) ** 2).sum(-1) <= radius ** 2 + 1e-12
    core = near.sum(1) >= minimum
    labels, clusters = [-1] * len(points), 0
    for start in range(len(points)):
        if not core[start] or labels[start] != -1:
            continue
        labels[start], waiting = clusters, [start]
        while waiting:
            for other in np.flatnonzero(near[waiting.pop()]):
                if labels[other] == -1:
                    labels[other] = clusters
                    if core[other]:
                        waiting.append(other)
        clusters += 1
    return labels
--- check
def dbscan(points, radius, minimum):
    near = np.linalg.norm(points[:, None] - points[None], axis=-1) <= radius + 1e-9
    core = near.sum(1) >= minimum
    reach = near & core[:, None] & core[None]
    for _ in range(len(points)):
        reach = reach | (reach.astype(int) @ reach.astype(int) > 0)
    roots = [int(np.flatnonzero(row)[0]) if c else None for row, c in zip(reach, core)]
    number = {root: i for i, root in enumerate(sorted({root for root in roots if root is not None}))}
    return [min([number[roots[j]] for j in np.flatnonzero(near[i] & core)] if not core[i] else [number[roots[i]]], default=-1) for i in range(len(points))]
--- tests
[[0], [1], [2], [10], [11], [12], [50]], 1.5, 3
[[0, 0], [0, 1], [5, 5]], 1.0, 2
u(0, 10, 40, 2), 1.5, 4
[[0], [5], [10]], 1.0, 2
u(0, 10, 120, 2), 0.9, 4
=== Silhouette Score | medium | Machine Learning, Unsupervised Learning | silhouette(points: array, labels: ints) -> float
How well do clusters fit? For each point, let `a` be its average distance to the other points of its cluster, and `b` the smallest average distance to the points of another cluster. Its score is

```math
s = \frac{b - a}{\max(a, b)}
```

A point that is alone in its cluster has the score 0. Return the average score of all points. There are at least two clusters, numbered from 0 without gaps, and no two points are at the same place.
--- notes
With the matrix of all distances and a one-hot matrix of the clusters, one product gives the sum of distances from each point to each cluster. For its own cluster, divide by the size minus one, because the distance of a point to itself doesn't count.
--- numpy
def silhouette(points, labels):
    distances = np.sqrt(((points[:, None] - points[None]) ** 2).sum(-1))
    scores = []
    for i, own in enumerate(labels):
        same = labels == own
        if same.sum() == 1:
            scores.append(0.0)
            continue
        a = distances[i, same].sum() / (same.sum() - 1)
        b = min(distances[i, labels == c].mean() for c in range(labels.max() + 1) if c != own)
        scores.append((b - a) / max(a, b))
    return float(np.mean(scores))
--- torch
def silhouette(points, labels):
    member = F.one_hot(labels).double()
    sums, sizes = torch.cdist(points, points) @ member, member.sum(0)
    own = member.bool()
    a = sums[own] / (sizes[labels] - 1).clamp(min=1)
    b = (sums / sizes).masked_fill(own, float("inf")).min(1).values
    return ((b - a) / torch.maximum(a, b) * (sizes[labels] > 1)).mean()
--- tests
[[0], [1], [10], [11]], [0, 0, 1, 1]
[[0, 0], [3, 4], [6, 8]], [0, 0, 1]
n(20, 2), [0, 1, 2] + i(0, 3, 17)
[[0], [4], [1], [5]], [0, 0, 1, 1]
n(60, 3), [0, 1, 2, 3] + i(0, 4, 56)
=== PageRank | medium | Machine Learning, Graph | pagerank(links: list, pages: int, damping: float, steps: int) -> array
`links` has pairs `[from, to]` of the pages 0 to `pages - 1`, each at most once. Every page starts with the rank `1 / pages`. In each of the `steps`, all ranks are computed anew at the same time:

- Each page shares its rank equally among the pages it links to. A page without links shares it among all pages.
- The new rank is `(1 − damping) / pages`, plus `damping` times what the page received.
--- notes
Collect what each page gives away with `rank / links`, and add it up by target. The ranks of pages without links are summed once and spread evenly. This is power iteration on a matrix that is never written out, which is what made it possible for the whole web.
--- numpy
def pagerank(links, pages, damping, steps):
    links = np.array(links, dtype=int).reshape(-1, 2)
    out = np.bincount(links[:, 0], minlength=pages)
    rank = np.full(pages, 1 / pages)
    for _ in range(steps):
        received = np.bincount(links[:, 1], weights=rank[links[:, 0]] / out[links[:, 0]], minlength=pages)
        rank = (1 - damping) / pages + damping * (received + rank[out == 0].sum() / pages)
    return rank
--- torch
def pagerank(links, pages, damping, steps):
    matrix = torch.zeros(pages, pages)
    for a, b in links:
        matrix[b, a] = 1
    out = matrix.sum(0)
    matrix = torch.where(out > 0, matrix / out.clamp(min=1), 1 / pages)
    google = damping * matrix + (1 - damping) / pages
    return torch.linalg.matrix_power(google, steps) @ torch.full((pages,), 1 / pages)
--- tests
[[0, 1], [1, 0], [2, 0]], 3, 0.85, 1
[[0, 1], [1, 2]], 3, 0.85, 50
[[a, b] for a in range(8) for b in range(8) if a != b and (a * 3 + b * 5) % 4 == 0], 8, 0.85, 20
[], 4, 0.5, 3
[[a, (a * a + 1) % 30] for a in range(25)], 30, 0.9, 40
=== Matrix Factorization for Recommendations | medium | Machine Learning, Optimization | factorize(ratings: list, users: array, items: array, rate: float, strength: float, rounds: int) -> tuple(array, array)
A rating is `[user, item, stars]`. The model predicts the stars as the dot product of row `user` of `users` and row `item` of `items`.

Go through all ratings in order, `rounds` times. For each one, let `e` be the stars minus the prediction, and update both rows at the same time, from their old values:

```math
p \leftarrow p + \eta\,(e\,q - \lambda p) \qquad q \leftarrow q + \eta\,(e\,p - \lambda q)
```

where η is `rate` and λ is `strength`. Return both matrices.
--- notes
The trap is the second update: it needs the old row of the user, so keep a copy. Only known ratings are used, which is why this works even if most of the table is empty. It was a main part of the winning entries for the Netflix prize.
--- numpy
def factorize(ratings, users, items, rate, strength, rounds):
    users, items = users.copy(), items.copy()
    for _ in range(rounds):
        for user, item, stars in ratings:
            p, q = users[user].copy(), items[item].copy()
            error = stars - p @ q
            users[user] += rate * (error * q - strength * p)
            items[item] += rate * (error * p - strength * q)
    return users, items
--- torch
def factorize(ratings, users, items, rate, strength, rounds):
    users, items = users.requires_grad_(), items.requires_grad_()
    optimizer = torch.optim.SGD([users, items], lr=rate)
    for _ in range(rounds):
        for user, item, stars in ratings:
            p, q = users[user], items[item]
            loss = ((stars - p @ q) ** 2 + strength * (p @ p + q @ q)) / 2
            optimizer.zero_grad()
            loss.backward()
            optimizer.step()
    return users, items
--- tests
[[0, 0, 5]], [[1.0, 1.0]], [[1.0, 0.5]], 0.1, 0.0, 1
[[0, 0, 4], [0, 1, 1]], [[1.0]], [[1.0], [0.5]], 0.1, 0.1, 2
[[i(0, 5), i(0, 6), i(1, 6)] for _ in range(12)], n(5, 3), n(6, 3), 0.02, 0.1, 5
[[1, 1, 3]], n(2, 2), n(2, 2), 0.05, 0.5, 10
[[i(0, 8), i(0, 9), i(1, 6)] for _ in range(30)], n(8, 4), n(9, 4), 0.01, 0.05, 10
=== Mutual Information | medium | Statistics, Machine Learning | mutual_information(x: ints, y: ints) -> float
How much does knowing `x` tell about `y`? From the pairs `(x[i], y[i])`, estimate all probabilities by counting, and return

```math
I(X;Y) = \sum_{x,y} p(x,y) \ln \frac{p(x,y)}{p(x)\,p(y)}
```

Pairs that never occur add nothing. Values are not negative.
--- notes
Count the pairs in a table and divide by their number. The sums of the rows and columns are `p(x)` and `p(y)`, and their outer product is what the table would be if both were independent. Leave out cells with 0, because `0 · log 0` is not a number for the computer.
--- numpy
def mutual_information(x, y):
    joint = np.zeros((x.max() + 1, y.max() + 1))
    np.add.at(joint, (x, y), 1 / len(x))
    independent = joint.sum(1, keepdims=True) * joint.sum(0, keepdims=True)
    seen = joint > 0
    return float((joint[seen] * np.log(joint[seen] / independent[seen])).sum())
--- torch
def mutual_information(x, y):
    # H(x) + H(y) - H(x, y)
    def entropy(values):
        p = torch.unique(values, return_counts=True)[1] / len(values)
        return -(p * p.log()).sum()
    return entropy(x) + entropy(y) - entropy(x * (y.max() + 1) + y)
--- tests
[0, 0, 1, 1], [0, 0, 1, 1]
[0, 0, 1, 1], [0, 1, 0, 1]
i(0, 3, 30), i(0, 4, 30)
[0, 1, 2, 2], [1, 1, 0, 3]
i(0, 5, 200), i(0, 5, 200)
=== Isotonic Regression | hard | Machine Learning, Statistics | isotonic(y: array, weights: array) -> array
Find the sequence that never decreases and is closest to `y`, measured by the squared differences, each multiplied by its weight. All weights are larger than 0, and there are up to 5,000 values.

This is used to turn the scores of a classifier into probabilities.
--- notes
Pool adjacent violators: go from left to right and keep a stack of blocks with their average and weight. While the last block is lower than the one before, merge both into their weighted average. Each value is merged at most once, so it takes `O(n)`.
--- numpy
def isotonic(y, weights):
    blocks = []
    for value, weight in zip(y, weights):
        blocks.append([value, weight, 1])
        while len(blocks) > 1 and blocks[-2][0] > blocks[-1][0]:
            v2, w2, n2 = blocks.pop()
            v1, w1, n1 = blocks.pop()
            blocks.append([(v1 * w1 + v2 * w2) / (w1 + w2), w1 + w2, n1 + n2])
    return np.repeat([block[0] for block in blocks], [block[2] for block in blocks])
--- torch
def isotonic(y, weights):
    # The answer at i is the largest over all starts, of the smallest over all ends, of the average in between
    zero = torch.zeros(1)
    total, weight = torch.cat([zero, (y * weights).cumsum(0)]), torch.cat([zero, weights.cumsum(0)])
    n = len(y)
    start, end = torch.arange(n)[:, None], torch.arange(1, n + 1)[None]
    average = ((total[end] - total[start]) / (weight[end] - weight[start])).masked_fill(end <= start, float("inf"))
    smallest = average.flip(1).cummin(1).values.flip(1)
    return smallest.masked_fill(end <= start, -float("inf")).max(0).values
--- tests
[1, 3, 2, 4], [1, 1, 1, 1]
[5, 1], [1, 3]
n(20), u(0.5, 2, 20)
[3, 2, 1], [1, 1, 1]
n(400), u(0.1, 3, 400)
=== Gaussian Process Regression | hard | Machine Learning, Statistics, Linear Algebra | gaussian_process(x: array, y: array, queries: array, scale: float, noise: float) -> tuple(array, array)
A Gaussian process predicts a value and also how unsure it is. Use the kernel

```math
k(a, b) = \exp\left(-\frac{(a - b)^2}{2\,\ell^2}\right)
```

with ℓ as `scale`. The measured values `y` at the positions `x` have noise with the variance `noise`. With `K` as the kernel between all `x`, and `k*` between the `x` and a query:

```math
\mu = k_*^\top (K + \sigma^2 I)^{-1} y \qquad v = 1 - k_*^\top (K + \sigma^2 I)^{-1} k_*
```

Return the means and the variances for all `queries`.
--- notes
Solve the linear systems instead of inverting the matrix. It is symmetric and positive, so a Cholesky decomposition is the fastest and most stable way: with `L⁻¹k*`, the variance is 1 minus its squared length. The cost grows with the cube of the number of measurements.
--- numpy
def gaussian_process(x, y, queries, scale, noise):
    kernel = lambda a, b: np.exp(-(a[:, None] - b[None]) ** 2 / (2 * scale ** 2))
    k = kernel(x, x) + noise * np.eye(len(x))
    cross = kernel(x, queries)
    solved = np.linalg.solve(k, cross)
    return solved.T @ y, 1 - (cross * solved).sum(0)
--- torch
def gaussian_process(x, y, queries, scale, noise):
    kernel = lambda a, b: torch.exp(-torch.cdist(a[:, None], b[:, None]) ** 2 / (2 * scale ** 2))
    factor = torch.linalg.cholesky(kernel(x, x) + noise * torch.eye(len(x)))
    v = torch.linalg.solve_triangular(factor, kernel(x, queries), upper=False)
    w = torch.linalg.solve_triangular(factor, y[:, None], upper=False)
    return (v.T @ w)[:, 0], 1 - (v ** 2).sum(0)
--- tests
[0], [2], [0, 1], 1.0, 0.0
[0, 1], [1, -1], [0.5], 1.0, 0.1
n(8), n(8), n(5), 0.5, 0.1
[0, 3], [1, 2], [100], 1.0, 0.01
u(-5, 5, 25), n(25), u(-6, 6, 15), 1.5, 0.05
=== Kalman Filter | medium | Statistics, Machine Learning | kalman_filter(measured: array, start: float, variance: float, drift: float, noise: float) -> array
A value moves slowly, and is measured with noise. Its first estimate is `start`, with the given `variance`. For each of the `measured` values:

1. **Predict:** the estimate stays, and its variance grows by `drift`.
2. **Correct:** the gain is `K = variance / (variance + noise)`. The estimate moves by `K` times the difference between the measurement and the estimate, and the variance is multiplied by `1 − K`.

Return the estimate after each measurement.
--- notes
The gain says whom to trust: close to 1 if the own estimate is unsure, close to 0 if the measurement is noisy. The result is the best mix of both, weighted by how certain they are. The gain doesn't depend on the measurements, so it could be computed in advance.
--- numpy
def kalman_filter(measured, start, variance, drift, noise):
    estimates, estimate = [], start
    for value in measured:
        variance += drift
        gain = variance / (variance + noise)
        estimate += gain * (value - estimate)
        variance *= 1 - gain
        estimates.append(estimate)
    return np.array(estimates)
--- torch
def kalman_filter(measured, start, variance, drift, noise):
    # With precisions, which are one over the variance: they simply add up
    result, estimate = [], torch.tensor(start)
    for value in measured:
        prior = 1 / (variance + drift)
        posterior = prior + 1 / noise
        estimate = (prior * estimate + value / noise) / posterior
        variance = 1 / posterior
        result.append(estimate)
    return torch.stack(result)
--- tests
[1, 1, 1], 0.0, 1.0, 0.0, 1.0
[5, 6], 4.0, 2.0, 1.0, 1.0
n(15), 0.0, 1.0, 0.1, 0.5
[10], 0.0, 100.0, 0.0, 0.1
n(60), 1.0, 0.5, 0.01, 2.0
=== Most Likely Hidden States | hard | Machine Learning, Dynamic Programming | viterbi(start: array, transition: array, emission: array, observed: ints) -> ints
A hidden Markov model is in one of several states, which can't be seen. `start[s]` is the probability to begin in state `s`, `transition[s][r]` to go from `s` to `r`, and `emission[s][o]` to show the output `o` in state `s`.

Return the most likely sequence of states for the `observed` outputs, of which there are up to 200. No probability is 0, and there is only one best sequence.
--- notes
The Viterbi algorithm: for each time and state, keep the logarithm of the probability of the best path that ends there, and where it came from. Then follow these pointers back from the best final state. Products of hundreds of probabilities can round to 0, so add logarithms.
--- numpy
def viterbi(start, transition, emission, observed):
    transition, emission = np.log(transition), np.log(emission)
    best = np.log(start) + emission[:, observed[0]]
    came_from = []
    for output in observed[1:]:
        paths = best[:, None] + transition
        came_from.append(paths.argmax(0))
        best = paths.max(0) + emission[:, output]
    states = [int(best.argmax())]
    for pointers in reversed(came_from):
        states.append(int(pointers[states[-1]]))
    return np.array(states[::-1])
--- torch
def viterbi(start, transition, emission, observed):
    # Forward and backward: the best path through each state at each time
    a, e = transition.log(), emission.log()[:, observed].T
    n = len(observed)
    forward, backward = torch.zeros(n, len(start)), torch.zeros(n, len(start))
    forward[0] = start.log() + e[0]
    for t in range(1, n):
        forward[t] = (forward[t - 1][:, None] + a).max(0).values + e[t]
    for t in range(n - 2, -1, -1):
        backward[t] = (a + e[t + 1] + backward[t + 1]).max(1).values
    return (forward + backward).argmax(1)
--- tests
[0.6, 0.4], [[0.7, 0.3], [0.4, 0.6]], [[0.5, 0.4, 0.1], [0.1, 0.3, 0.6]], [0, 1, 2]
[0.5, 0.5], [[0.9, 0.1], [0.2, 0.8]], [[0.8, 0.2], [0.3, 0.7]], [1, 1, 0]
fine(3), fine(3, 3), fine(3, 4), i(0, 4, 12)
prob(2), prob(2, 2), prob(2, 3), [2]
fine(5), fine(5, 5), fine(5, 40), i(0, 40, 200)
=== Fold Indices for Cross-Validation | easy | Machine Learning | k_fold(samples: int, folds: int) -> list
Split the samples 0 to `samples - 1` into `folds` groups of neighbors, in order. If they can't all have the same size, the first groups have one more.

Return a list with a pair `[train, test]` for each fold: `test` is the group, and `train` all other samples in order.
--- notes
`divmod(samples, folds)` gives the size of a group, and how many groups need one more. Every sample is tested exactly once, so the average over all folds uses the whole data without testing on what was trained.
--- numpy
def k_fold(samples, folds):
    size, extra = divmod(samples, folds)
    result, start = [], 0
    for fold in range(folds):
        end = start + size + (fold < extra)
        result.append([[*range(start), *range(end, samples)], list(range(start, end))])
        start = end
    return result
--- check
def k_fold(samples, folds):
    everything = np.arange(samples)
    return [[np.setdiff1d(everything, test), test] for test in np.array_split(everything, folds)]
--- tests
5, 2
3, 3
17, 5
8, 4
50, 7
