=== Solve Equations With LU Decomposition | medium | Maths for ML, Linear Algebra | lu_solve(a: array, b: array) -> tuple(array, float)
Solve `a · x = b` by elimination. In column `k`, find the row from `k` on whose number in this column has the largest absolute value, and swap it with row `k`. Then subtract multiples of row `k` from the rows below, so that column `k` becomes 0 there. In the end, `a` is a triangle, and `x` can be found from the last number to the first.

Return `x` and the determinant of `a`: the product of the triangle's diagonal, times −1 for each swap of two different rows. `a` is square, and there is exactly one solution.
--- notes
Without swapping, a tiny number on the diagonal would blow up all rounding errors, and a 0 would stop everything. If the multiples are kept, they are the matrix `L`, and further right sides need only `n²` steps instead of `n³`. That is why libraries never compute an inverse to solve equations.
--- numpy
def lu_solve(a, b):
    a, x, n, det = a.copy(), b.copy(), len(a), 1.0
    for k in range(n):
        p = k + np.abs(a[k:, k]).argmax()
        if p != k:
            a[[k, p]], x[[k, p]] = a[[p, k]], x[[p, k]]
            det = -det
        det *= a[k, k]
        factor = a[k + 1:, k] / a[k, k]
        a[k + 1:] -= np.outer(factor, a[k])
        x[k + 1:] -= factor * x[k]
    for k in range(n - 1, -1, -1):
        x[k] = (x[k] - a[k, k + 1:] @ x[k + 1:]) / a[k, k]
    return x, det
--- torch
def lu_solve(a, b):
    p, l, u = torch.linalg.lu(a)
    y = torch.linalg.solve_triangular(l, p.T @ b[:, None], upper=False, unitriangular=True)
    return torch.linalg.solve_triangular(u, y, upper=True)[:, 0], torch.linalg.det(p) * u.diagonal().prod()
--- tests
[[0, 2], [1, 1]], [4, 3]
[[2, 1], [4, 5]], [3, 9]
n(5, 5), n(5)
n(12, 12), n(12)
=== Cholesky Decomposition | medium | Maths for ML, Linear Algebra | cholesky(a: array, b: array) -> tuple(array, array, float)
A symmetric matrix that is positive definite, such as a covariance matrix, is the product `L · Lᵀ`, where `L` is a lower triangle with positive numbers on its diagonal. Column by column:

```math
L_{jj} = \sqrt{A_{jj} - \sum_{k < j} L_{jk}^2}
\qquad
L_{ij} = \frac{1}{L_{jj}} \left( A_{ij} - \sum_{k < j} L_{ik} L_{jk} \right) \quad i > j
```

Return `L`, the solution `x` of `a · x = b`, and the logarithm of the determinant of `a`, which is `2 Σ ln L_jj`. Don't use a finished function for the decomposition.
--- notes
It takes half the work of LU, and needs no swaps. The density of a normal distribution needs exactly these three things. And `L` times independent normal numbers gives numbers with the covariance `a`. If a square root of a negative number comes up, the matrix wasn't positive definite, which is the fastest way to check it.
--- numpy
def cholesky(a, b):
    n = len(a)
    L = np.zeros((n, n))
    for j in range(n):
        rest = a[j:, j] - L[j:, :j] @ L[j, :j]
        L[j:, j] = rest / np.sqrt(rest[0])
    y, x = np.zeros(n), np.zeros(n)
    for i in range(n): y[i] = (b[i] - L[i, :i] @ y[:i]) / L[i, i]
    for i in reversed(range(n)): x[i] = (y[i] - L[i + 1:, i] @ x[i + 1:]) / L[i, i]
    return L, x, 2 * np.log(np.diag(L)).sum()
--- torch
def cholesky(a, b):
    L = torch.linalg.cholesky(a)
    return L, torch.cholesky_solve(b[:, None], L)[:, 0], torch.logdet(a)
--- tests
[[4, 2], [2, 5]], [2, 5]
[[1, 0], [0, 9]], [3, 9]
(lambda m: (m @ m.T / 8 + np.eye(4)).round(3).tolist())(np.array(n(4, 8))), n(4)
(lambda m: (m @ m.T / 20 + np.eye(10)).round(3).tolist())(np.array(n(10, 20))), n(10)
=== QR Decomposition With Reflections | hard | Maths for ML, Linear Algebra | householder(a: array) -> tuple(array, array)
Write `a`, which has at least as many rows as columns, as `Q · R`: the columns of `Q` have length 1 and are at right angles to each other, and `R` is an upper triangle.

For each column `k`, a mirror turns the part of it from row `k` on, `x`, into a multiple of the first axis:

```math
v = x + \operatorname{sign}(x_1) \, |x| \, e_1
\qquad
H = I - 2 \, \frac{v v^T}{v^T v}
```

Apply `H` to the rows from `k` on. The product of all mirrors is `Q`. The result is only unique up to signs, so at the end, change the sign of columns of `Q` and rows of `R` so that the diagonal of `R` is positive.

Return `Q` with as many columns as `a`, and the square matrix `R`. The columns of `a` don't depend on each other.
--- notes
Gram-Schmidt loses the right angles when columns are nearly parallel, and mirrors never do. The sign in `v` avoids subtracting two nearly equal numbers. With `Q` and `R`, a linear regression is just the triangle `R w = Qᵀ y`, without squaring the condition number as `XᵀX` would.
--- numpy
def householder(a):
    m, n = a.shape
    r, q = a.copy(), np.eye(m)
    for k in range(n):
        v = r[k:, k].copy()
        v[0] += (1 if v[0] >= 0 else -1) * np.linalg.norm(v)
        if v @ v == 0: continue
        r[k:] -= 2 / (v @ v) * np.outer(v, v @ r[k:])
        q[:, k:] -= 2 / (v @ v) * np.outer(q[:, k:] @ v, v)
    sign = np.where(np.diag(r) < 0, -1, 1)
    return q[:, :n] * sign, np.triu(r[:n]) * sign[:, None]
--- torch
def householder(a):
    q, r = torch.linalg.qr(a)
    sign = r.diagonal().sign()
    return q * sign, r * sign[:, None]
--- tests
[[3, 1], [4, 2]]
[[1, 0], [0, 2], [0, 0]]
n(6, 4)
n(15, 8)
=== All Eigenvalues With Jacobi Rotations | hard | Maths for ML, Linear Algebra | jacobi_eigenvalues(a: array, sweeps: int) -> tuple(array, float)
Turn a symmetric matrix step by step, until only its diagonal is left. For the pair `p < q`, the rotation that makes `a[p][q]` zero has

```math
\theta = \frac{a_{qq} - a_{pp}}{2 \, a_{pq}}
\qquad
t = \frac{\operatorname{sign}(\theta)}{|\theta| + \sqrt{\theta^2 + 1}}
\qquad
c = \frac{1}{\sqrt{t^2 + 1}}
\qquad
s = t \, c
```

with sign(0) = 1. Replace `a` by `Jᵀ · a · J`, where `J` is the identity, except `J[p][p] = J[q][q] = c`, `J[p][q] = s` and `J[q][p] = −s`. Skip a pair if `a[p][q]` is below `1e-15` in absolute value. One sweep takes all pairs in the order (0, 1), (0, 2), …, (1, 2), ….

There are enough sweeps to get exact eigenvalues. Return them in ascending order, and the ratio of the largest to the smallest in absolute value: the condition number.
--- notes
Each rotation removes `2 a_pq²` from the sum of the squares beside the diagonal, and nothing comes back in total. After a few sweeps, the rest shrinks quadratically. The product of all `J` has the eigenvectors in its columns. The condition number says how much an error in `b` can grow when solving `a · x = b`, and also how slow gradient descent is.
--- numpy
def jacobi_eigenvalues(a, sweeps):
    a, n = a.copy(), len(a)
    for _ in range(sweeps):
        for p in range(n):
            for q in range(p + 1, n):
                if abs(a[p, q]) < 1e-15: continue
                theta = (a[q, q] - a[p, p]) / (2 * a[p, q])
                t = (1 if theta >= 0 else -1) / (abs(theta) + np.sqrt(theta ** 2 + 1))
                c = 1 / np.sqrt(t ** 2 + 1)
                turn = np.array([[c, t * c], [-t * c, c]])
                a[:, [p, q]] = a[:, [p, q]] @ turn
                a[[p, q]] = turn.T @ a[[p, q]]
    values = np.sort(np.diag(a))
    return values, np.abs(values).max() / np.abs(values).min()
--- torch
def jacobi_eigenvalues(a, sweeps):
    return torch.linalg.eigvalsh(a), torch.linalg.cond(a, 2)
--- tests
[[2, 1], [1, 2]], 5
[[1, 0, 2], [0, 3, 0], [2, 0, 1]], 6
(lambda m: (m + m.T).round(2).tolist())(np.array(n(5, 5))), 10
(lambda m: (m + m.T).round(2).tolist())(np.array(n(9, 9))), 12
=== Pseudoinverse and Least Squares | medium | Maths for ML, Linear Algebra | pseudoinverse(a: array, b: array) -> tuple(array, array, int)
Not every matrix has an inverse, but every one has a pseudoinverse. With the singular value decomposition `a = U · diag(s) · Vᵀ`, it is `a⁺ = V · diag(1/s) · Uᵀ`, where all `s` that are at most `1e-10` times the largest one count as 0, and stay 0 instead of `1/s`.

Return `a⁺`, `x = a⁺ · b`, and the rank of `a`: how many of the `s` don't count as 0.
--- notes
If there are more equations than unknowns, `x` has the smallest error, as in linear regression. If there are fewer, it is the shortest of all exact solutions. Gradient descent that starts at 0 ends at the same one, which is part of why networks with far too many weights still work.
--- numpy
def pseudoinverse(a, b):
    u, s, vt = np.linalg.svd(a, full_matrices=False)
    keep = s > 1e-10 * s.max()
    inverse = vt[keep].T / s[keep] @ u[:, keep].T
    return inverse, inverse @ b, keep.sum()
--- torch
def pseudoinverse(a, b):
    inverse = torch.linalg.pinv(a, rtol=1e-10)
    return inverse, inverse @ b, torch.linalg.matrix_rank(a, rtol=1e-10)
--- tests
[[1, 0], [0, 0]], [3, 4]
[[1], [1], [1]], [1, 2, 6]
n(4, 7), n(4)
(np.array(i(-3, 4, 8, 3)) @ np.array(i(-3, 4, 3, 6))).tolist(), n(8)
=== Projection Onto a Subspace | easy | Maths for ML, Linear Algebra | project(a: array, b: array) -> tuple(array, array, float)
The columns of `a` don't depend on each other and span a plane (or a line, or a larger subspace). Find the point of it that is closest to `b`.

Return the projection matrix `P = a (aᵀ a)⁻¹ aᵀ`, the point `P · b`, and the distance from `b` to it.
--- notes
`b − P b` is at a right angle to every column of `a`: `aᵀ (b − P b) = 0`. That is all of linear regression in one picture. Projecting twice changes nothing, so `P² = P`, and its trace is the dimension of the subspace.
--- numpy
def project(a, b):
    p = a @ np.linalg.solve(a.T @ a, a.T)
    return p, p @ b, np.linalg.norm(b - p @ b)
--- torch
def project(a, b):
    q, _ = torch.linalg.qr(a)
    point = q @ (q.T @ b)
    return q @ q.T, point, torch.dist(b, point)
--- tests
[[1], [1]], [2, 0]
[[1, 0], [0, 1], [0, 0]], [1, 2, 3]
n(6, 2), n(6)
n(12, 5), n(12)
=== Directions That Change Nothing | medium | Maths for ML, Linear Algebra | null_space(a: ints) -> array
Return a basis of the null space of `a`: vectors `x` with `a · x = 0`, from which all others can be made. To make the answer unique, bring `a` into reduced row echelon form: each row starts with a 1, further right than in the row above, and is the only one with a number in that column. All other columns are free.

For each free column, in ascending order, one basis vector has a 1 there, a 0 in all other free columns, and in the column of each leading 1 the negative number that its row has in the free column. Return a matrix with a row for each basis vector, and an empty list if there are none.
--- notes
`x` and `x` plus any of these vectors give the same result, so a model with such a matrix can't tell its weights apart. The number of leading ones is the rank, and rank plus the number of basis vectors is the number of columns. With fractions instead of decimal numbers, there are no rounding errors about what is 0.
--- numpy
def null_space(a):
    from fractions import Fraction
    rows, width, pivots = [[Fraction(v) for v in row] for row in a.tolist()], a.shape[1], []
    for c in range(width):
        r = len(pivots)
        p = next((i for i in range(r, len(rows)) if rows[i][c]), None)
        if p is None: continue
        rows[r], rows[p] = rows[p], rows[r]
        rows[r] = [v / rows[r][c] for v in rows[r]]
        for i in range(len(rows)):
            if i != r: rows[i] = [v - rows[i][c] * w for v, w in zip(rows[i], rows[r])]
        pivots.append(c)
    basis = []
    for free in set(range(width)) - set(pivots):
        x = [0.0] * width
        x[free] = 1.0
        for row, p in zip(rows, pivots): x[p] = float(-row[free])
        basis.append((free, x))
    return [x for _, x in sorted(basis)]
--- torch
def null_space(a):
    a = a.double()
    rank = lambda m: int(torch.linalg.matrix_rank(m)) if m.shape[1] else 0
    ranks = [rank(a[:, :c]) for c in range(a.shape[1] + 1)]
    pivots = [c for c in range(a.shape[1]) if ranks[c + 1] > ranks[c]]
    basis = []
    for c in range(a.shape[1]):
        if c in pivots: continue
        x = torch.zeros(a.shape[1])
        x[c] = 1
        if pivots: x[pivots] = -torch.linalg.pinv(a[:, pivots]) @ a[:, c]
        basis.append(x)
    return basis
--- tests
[[1, 2], [2, 4]]
[[1, 0, 2], [0, 1, -3]]
[[1, 2], [3, 4]]
(np.array(i(-2, 3, 5, 2)) @ np.array(i(-2, 3, 2, 6))).tolist()
i(-3, 4, 3, 7)
=== Update an Inverse | medium | Maths for ML, Linear Algebra | update_inverse(inverse: array, u: array, v: array) -> tuple(array, float)
One new example comes in, and the matrix `A` becomes `A + u · vᵀ`. Computing the inverse again would take `n³` steps, but with the old inverse, `n²` are enough:

```math
(A + u v^T)^{-1} = A^{-1} - \frac{A^{-1} u \, v^T A^{-1}}{1 + v^T A^{-1} u}
```

Return the new inverse, and the factor by which the determinant changes, `1 + vᵀ A⁻¹ u`. It isn't 0.
--- notes
This is the Sherman-Morrison formula. Linear regression that learns from one example after the other, bandits, and optimizers such as BFGS all live from it. Compute the two vectors `A⁻¹u` and `vᵀA⁻¹` first: the order of the products decides between `n²` and `n³`.
--- numpy
def update_inverse(inverse, u, v):
    left, right = inverse @ u, v @ inverse
    factor = 1 + v @ left
    return inverse - np.outer(left, right) / factor, factor
--- torch
def update_inverse(inverse, u, v):
    a = torch.linalg.inv(inverse)
    new = a + torch.outer(u, v)
    return torch.linalg.inv(new), torch.linalg.det(new) / torch.linalg.det(a)
--- tests
[[1, 0], [0, 1]], [1, 0], [1, 0]
[[0.5, 0], [0, 0.25]], [1, 2], [2, 0]
(np.array(n(5, 5)) + 3 * np.eye(5)).round(2).tolist(), n(5), n(5)
(np.array(n(10, 10)) + 5 * np.eye(10)).round(2).tolist(), n(10), n(10)
=== Matrix Exponential | medium | Maths for ML, Linear Algebra, Calculus | matrix_exponential(a: array, squarings: int, terms: int) -> array
What `e^x` is for growing numbers, `e^A` is for systems of them: `x(t) = e^{At} x(0)` solves `x' = A x`. It is the endless sum `I + A + A²/2! + A³/3! + …`, which needs many terms if `A` is large. So make it small first:

1. `B = A / 2^squarings`.
2. Add up the first `terms` parts of the sum for `B`, beginning with `I`.
3. Square the result `squarings` times, because `e^A = (e^{A/2})²`.
--- notes
Applying `e` to each number is something else, and only the same for diagonal matrices. Each part comes from the one before: multiply with `B`, and divide by `k`. Turning in space, continuous state space models such as Mamba, and flows between distributions use it.
--- numpy
def matrix_exponential(a, squarings, terms):
    b = a / 2 ** squarings
    part = total = np.eye(len(a))
    for k in range(1, terms):
        part = part @ b / k
        total = total + part
    for _ in range(squarings):
        total = total @ total
    return total
--- torch
def matrix_exponential(a, squarings, terms):
    b, identity = a / 2 ** squarings, torch.eye(len(a))
    total = identity
    for k in range(terms - 1, 0, -1):  # from the inside out
        total = identity + b @ total / k
    return torch.linalg.matrix_power(total, 2 ** squarings)
--- tests
[[0, 1], [0, 0]], 0, 3
[[0, -1], [1, 0]], 2, 4
n(4, 4), 6, 12
(np.array(n(7, 7)) * 2).round(2).tolist(), 8, 14
=== Three Sizes of a Matrix | easy | Maths for ML, Linear Algebra | matrix_norms(a: array) -> tuple(float, float, float)
How large is a matrix? Return three answers, all from its singular values `s`:

- the Frobenius norm, `√(Σ s²)`,
- the spectral norm, the largest `s`,
- the nuclear norm, `Σ s`.
--- notes
The Frobenius norm is also the root of the sum of all squares, and is what weight decay makes smaller. The spectral norm is the most that a vector can get longer, which matters for stable training. The nuclear norm is what to make small when you want a matrix of low rank, like `|x|` for vectors with many zeros.
--- numpy
def matrix_norms(a):
    s = np.linalg.svd(a, compute_uv=False)
    return np.sqrt((s ** 2).sum()), s.max(), s.sum()
--- torch
def matrix_norms(a):
    return tuple(torch.linalg.matrix_norm(a, kind) for kind in ("fro", 2, "nuc"))
--- tests
[[3, 0], [0, 4]]
[[1, 1], [1, 1]]
n(5, 3)
n(10, 20)
=== Derivatives With Dual Numbers | medium | Maths for ML, Calculus | dual_numbers(steps: list, x: float) -> tuple(float, float)
Compute a value and its derivative in a single pass forward. Each number carries its derivative along.

Begin with the value `x` and the derivative 1. Each step is a list with a name, and changes the current value `y`:

- `["add", c]` and `["mul", c]`: `y + c` and `y · c`
- `["pow", c]`: `y` to the power of the whole number `c ≥ 1`
- `["sin"]`, `["exp"]`, `["tanh"]`
- `["times_x"]`: `y · x`, where `x` is the original number
- `["div_x"]`: `y / x`

Return the last value, and its derivative with respect to `x`.
--- notes
The chain rule in each step: `sin` turns `(y, d)` into `(sin y, cos y · d)`, and the product rule makes `(y · x, d · x + y)`. This is forward mode, with one pass for each input. Backpropagation is reverse mode, with one pass for each output, so it is the better one for a single loss and a million weights.
--- numpy
def dual_numbers(steps, x):
    y, d = x, 1.0
    for name, *c in steps:
        if name == "add": y = y + c[0]
        elif name == "mul": y, d = y * c[0], d * c[0]
        elif name == "pow": y, d = y ** c[0], c[0] * y ** (c[0] - 1) * d
        elif name == "sin": y, d = np.sin(y), np.cos(y) * d
        elif name == "exp": y, d = np.exp(y), np.exp(y) * d
        elif name == "tanh": y, d = np.tanh(y), (1 - np.tanh(y) ** 2) * d
        elif name == "times_x": y, d = y * x, d * x + y
        elif name == "div_x": y, d = y / x, (d * x - y) / x ** 2
    return y, d
--- torch
def dual_numbers(steps, x):
    def f(x):
        y = x
        for name, *c in steps:
            if name in ("add", "mul", "pow"): y = getattr(y, name)(c[0])
            elif name.endswith("_x"): y = y * x if name == "times_x" else y / x
            else: y = getattr(torch, name)(y)
        return y
    x = torch.tensor(x)
    return torch.func.jvp(f, (x,), (torch.ones_like(x),))
--- tests
[["pow", 2], ["add", 1]], 3.0
[["sin"], ["times_x"]], 1.0
[["mul", 0.5], ["exp"], ["add", -1], ["div_x"], ["tanh"]], 1.7
[["pow", 3], ["mul", -0.2], ["sin"], ["times_x"], ["exp"], ["div_x"], ["add", 2], ["pow", 2]], -1.3
=== Jacobian of a Small Network | medium | Maths for ML, Calculus | network_jacobian(x: array, w1: array, w2: array) -> tuple(array, array)
A network turns the vector `x` into `y = softmax(w2 · tanh(w1 · x))`, where the matrices are on the left.

Its Jacobian has the derivative of `y[i]` with respect to `x[j]` in row `i` and column `j`. It is the product of the Jacobians of all parts, from the last one to the first. That of the softmax is `diag(y) − y · yᵀ`, and that of tanh is diagonal.

Return `y` and the Jacobian.
--- notes
In numbers: `(diag(y) − y yᵀ) · w2 · diag(1 − h²) · w1`. Multiplying from the left is backpropagation, and from the right it is forward mode. The columns of the result add up to 0, since the probabilities always add up to 1.
--- numpy
def network_jacobian(x, w1, w2):
    h = np.tanh(w1 @ x)
    z = w2 @ h
    y = np.exp(z - z.max())
    y /= y.sum()
    return y, (np.diag(y) - np.outer(y, y)) @ (w2 * (1 - h ** 2)) @ w1
--- torch
def network_jacobian(x, w1, w2):
    f = lambda x: (w2 @ (w1 @ x).tanh()).softmax(0)
    return f(x), torch.func.jacrev(f)(x)
--- tests
[0, 0], [[1, 0], [0, 1]], [[1, 0], [0, 1]]
[1], [[0.5], [1]], [[1, 0], [0, 1]]
n(4), n(6, 4), n(3, 6)
n(10), n(8, 10), n(7, 8)
=== Curvature Without the Hessian | hard | Maths for ML, Calculus | hessian_vector(x: array, y: array, w: array, v: array) -> tuple(array, float)
The matrix of all second derivatives of a loss, the Hessian `H`, has `n²` numbers. For a million weights that is too much, but `H · v` can be found without it.

The loss of logistic regression is the mean over all rows of `ln(1 + e^{z}) − y · z`, with `z = x · w`. With `p = 1 / (1 + e^{−z})`, its Hessian is

```math
H = \frac{1}{n} \, X^T \operatorname{diag}(p (1 - p)) \, X
```

Return `H · v` without computing `H`, and the curvature in this direction, `(v · H v) / (v · v)`.
--- notes
Multiply from the right: first `X v`, a vector, then the weights, then `Xᵀ`. For any network, `H v` is the derivative of `gradient(w + t v)` with respect to `t`, which costs about as much as two gradients. With power iteration it gives the sharpest direction, and it is never negative here because the loss is convex.
--- numpy
def hessian_vector(x, y, w, v):
    p = 1 / (1 + np.exp(-x @ w))
    hv = x.T @ (p * (1 - p) * (x @ v)) / len(x)
    return hv, v @ hv / (v @ v)
--- torch
def hessian_vector(x, y, w, v):
    loss = lambda w: F.binary_cross_entropy_with_logits(x @ w, y)
    _, hv = torch.func.jvp(torch.func.grad(loss), (w,), (v,))
    return hv, hv @ v / v.square().sum()
--- tests
[[1, 0], [0, 2]], [1, 0], [0, 0], [1, 1]
[[1], [3]], [0, 1], [0.5], [2]
n(20, 4), [float(v) for v in i(0, 2, 20)], n(4), n(4)
n(50, 9), [float(v) for v in i(0, 2, 50)], n(9), n(9)
=== Gradients of Matrix Formulas | medium | Maths for ML, Calculus, Linear Algebra | matrix_gradients(a: array, x: array, b: array) -> tuple(array, array, array, array)
Work these out on paper, and then write them down in one line each. `a` is a square matrix whose determinant is above 0, and not symmetric. Return the gradients of

1. `xᵀ · a · x` with respect to `x`,
2. `xᵀ · a · x` with respect to `a`,
3. `|a · x − b|²` with respect to `a`,
4. `ln det a` with respect to `a`.
--- notes
The results: `(a + aᵀ) x`, `x xᵀ`, `2 (a x − b) xᵀ` and `(a⁻¹)ᵀ`. A gradient always has the shape of what it is for, and this alone often leaves only one possible order of the factors. A frequent mistake is `2 a x` for the first one, which is only true if `a` is symmetric.
--- numpy
def matrix_gradients(a, x, b):
    return (a + a.T) @ x, np.outer(x, x), 2 * np.outer(a @ x - b, x), np.linalg.inv(a).T
--- torch
def matrix_gradients(a, x, b):
    quadratic = lambda x, a: x @ a @ x
    return (*torch.func.grad(quadratic, argnums=(0, 1))(x, a),
            torch.func.grad(lambda a: (a @ x - b).square().sum())(a), torch.func.grad(torch.logdet)(a))
--- tests
[[2, 1], [0, 1]], [1, 2], [1, 1]
[[1, 0], [0, 4]], [1, 0], [0, 1]
(np.array(n(4, 4)) + 4 * np.eye(4)).round(2).tolist(), n(4), n(4)
(np.array(n(8, 8)) + 7 * np.eye(8)).round(2).tolist(), n(8), n(8)
=== Valley, Peak or Saddle? | easy | Maths for ML, Calculus | critical_points(hessians: array) -> tuple(list, array)
At these points of a function, the gradient is 0. `hessians` has the symmetric matrix of second derivatives for each of them. Say what each point is, by the eigenvalues of its matrix:

- `"minimum"` if all are above `1e-9`, `"maximum"` if all are below `−1e-9`,
- `"saddle"` if there is one above `1e-9` and one below `−1e-9`,
- `"unclear"` otherwise.

Return the words, and the smallest eigenvalue of each.
--- notes
If all eigenvalues of a random matrix had to be positive by chance, this would become less likely with each dimension. So in large networks, nearly all points with a gradient of 0 are saddles, and the direction of the most negative eigenvalue leads out of them.
--- numpy
def critical_points(hessians):
    names = []
    values = np.linalg.eigvalsh(hessians)
    for low, high in zip(values[:, 0], values[:, -1]):
        names.append("minimum" if low > 1e-9 else "maximum" if high < -1e-9 else "saddle" if low < -1e-9 and high > 1e-9 else "unclear")
    return names, values[:, 0]
--- torch
def critical_points(hessians):
    values = torch.linalg.eigvals(hessians).real
    up, down, size = (values > 1e-9).sum(1), (values < -1e-9).sum(1), values.shape[1]
    kind = torch.where(up == size, 0, torch.where(down == size, 1, torch.where((up > 0) & (down > 0), 2, 3)))
    return [["minimum", "maximum", "saddle", "unclear"][k] for k in kind], values.amin(1)
--- tests
[[[2, 0], [0, 3]], [[1, 0], [0, -1]]]
[[[-2, 0], [0, -3]], [[1, 0], [0, 0]]]
(lambda m: (m + m.transpose(0, 2, 1)).round(2).tolist())(np.array(n(6, 3, 3)))
[(m @ m.T).round(3).tolist() if j % 2 else (-m @ m.T - np.eye(4)).round(3).tolist() for j in range(6) for m in [np.array(n(4, 9))]]
=== How Fast Does Gradient Descent Get There? | medium | Maths for ML, Optimization, Linear Algebra | descent_rate(a: array, start: array, steps: int) -> tuple(float, float, float)
Gradient descent on `½ wᵀ a w`, where `a` is symmetric and all eigenvalues are above 0, multiplies the part of `w` along each eigenvector with `1 − rate · λ` in every step.

Return

- the best step size, `2 / (λ_min + λ_max)`,
- the factor by which the error shrinks at least in each step with it, `(κ − 1) / (κ + 1)`, where `κ = λ_max / λ_min`,
- the loss after `steps` steps with this step size, from `start`.
--- notes
With a step size above `2 / λ_max`, everything explodes. The steepest direction limits the step size, and the flattest one then takes forever: this ratio `κ` is why standardized inputs, batch normalization, momentum and Adam help. Momentum turns `κ` into `√κ`.
--- numpy
def descent_rate(a, start, steps):
    values, vectors = np.linalg.eigh(a)
    rate = 2 / (values[0] + values[-1])
    parts = (vectors.T @ start) * (1 - rate * values) ** steps
    return rate, (values[-1] - values[0]) / (values[-1] + values[0]), (values * parts ** 2).sum() / 2
--- torch
def descent_rate(a, start, steps):
    values = torch.linalg.eigvalsh(a)
    rate, k = 2 / (values.min() + values.max()), torch.linalg.cond(a)
    w = start.clone().requires_grad_(True)
    optimizer = torch.optim.SGD([w], lr=float(rate))
    for _ in range(steps):
        optimizer.zero_grad()
        (w @ a @ w / 2).backward()
        optimizer.step()
    return rate, (k - 1) / (k + 1), (w @ a @ w / 2).detach()
--- tests
[[1, 0], [0, 3]], [1, 1], 1
[[2, 0], [0, 2]], [3, 4], 1
(lambda m: (m @ m.T / 6 + np.eye(4)).round(3).tolist())(np.array(n(4, 6))), n(4), 5
(lambda m: (m @ m.T / 9 + np.eye(7) / 2).round(3).tolist())(np.array(n(7, 9))), n(7), 12
=== Step Size by Line Search | medium | Maths for ML, Optimization | line_search(w: array, x: array, y: array, shrink: float, c: float) -> tuple(array, int)
Don't guess the step size: try a large one, and make it smaller until the loss really goes down.

The loss `f` is the mean of `ln(1 + e^{−y_i (x_i · w)})` over all rows, where `y` has the numbers −1 and 1. With the gradient `g` at `w`, begin with the step size `t = 1`, and multiply it with `shrink` as long as

```math
f(w - t \, g) > f(w) - c \, t \, |g|^2
```

Return the new weights `w − t · g`, and how often the step size was made smaller.
--- notes
A straight line down the slope would promise `t · |g|²`. We are content with the part `c` of it, such as 0.0001. This rule by Armijo makes sure that every step helps, without knowing anything about the function. With noisy batches it doesn't work well, so deep learning uses schedules instead.
--- numpy
def line_search(w, x, y, shrink, c):
    loss = lambda w: np.logaddexp(0, -y * (x @ w)).mean()
    g = -(y / (1 + np.exp(y * (x @ w)))) @ x / len(x)
    t, count = 1.0, 0
    while loss(w - t * g) > loss(w) - c * t * (g @ g):
        t, count = t * shrink, count + 1
    return w - t * g, count
--- torch
def line_search(w, x, y, shrink, c):
    f = lambda w: F.soft_margin_loss(x @ w, y)
    g, start = torch.func.grad_and_value(f)(w)
    sizes = shrink ** torch.arange(60.0)
    losses = torch.vmap(lambda t: f(w - t * g))(sizes)
    count = int((losses <= start - c * sizes * g.square().sum()).int().argmax())
    return w - sizes[count] * g, count
--- tests
[0, 0], [[1, 0], [0, 1]], [1, -1], 0.5, 0.1
[0], [[6], [8], [-2]], [1, 1, 1], 0.5, 0.5
n(4), (5 * np.array(n(20, 4))).round(2).tolist(), [1 if v else -1 for v in b(20)], 0.7, 0.3
n(6), (12 * np.array(n(30, 6))).round(2).tolist(), [1 if v else -1 for v in b(30)], 0.5, 0.4
=== Direction of L-BFGS | hard | Maths for ML, Optimization | lbfgs_direction(gradient: array, s: array, y: array) -> array
Newton's method needs the inverse of all second derivatives. L-BFGS guesses its effect from the last few steps: `s[i]` is how the weights changed in step `i`, and `y[i]` how the gradient changed. The last row is the newest.

With `ρ_i = 1 / (y_i · s_i)`:

1. `q = gradient`. For `i` from the newest to the oldest: `α_i = ρ_i · (s_i · q)`, and `q = q − α_i · y_i`.
2. `r = γ · q`, with `γ = (s · y) / (y · y)` of the newest step.
3. For `i` from the oldest to the newest: `β = ρ_i · (y_i · r)`, and `r = r + s_i · (α_i − β)`.

Return the direction `−r`. All `y_i · s_i` are above 0.
--- notes
The real BFGS matrix is built by a chain of updates, `H ← (I − ρ s yᵀ) H (I − ρ y sᵀ) + ρ s sᵀ`, beginning with `γ I`. The two loops apply this chain to a vector without ever writing the matrix down. For smooth problems without noise it needs far fewer steps than Adam.
--- numpy
def lbfgs_direction(gradient, s, y):
    rho = 1 / (s * y).sum(axis=1)
    q, alpha = gradient.copy(), np.zeros(len(s))
    for i in reversed(range(len(s))):
        alpha[i] = rho[i] * (s[i] @ q)
        q -= alpha[i] * y[i]
    r = (s[-1] @ y[-1]) / (y[-1] @ y[-1]) * q
    for i in range(len(s)):
        r += s[i] * (alpha[i] - rho[i] * (y[i] @ r))
    return -r
--- torch
def lbfgs_direction(gradient, s, y):
    identity = torch.eye(len(gradient))
    h = (s[-1] @ y[-1]) / y[-1].square().sum() * identity
    for a, b in zip(s, y):
        rho = 1 / (a @ b)
        left = identity - rho * torch.outer(a, b)
        h = left @ h @ left.T + rho * torch.outer(a, a)
    return -h @ gradient
--- tests
[1, 1], [[1, 0]], [[2, 0]]
[1, 2], [[1, 0], [0, 1]], [[2, 0], [0, 4]]
n(5), *(lambda s, m: [s.tolist(), (s @ (m @ m.T + np.eye(5))).round(4).tolist()])(np.array(n(3, 5)), np.array(n(5, 5)))
n(9), *(lambda s, m: [s.tolist(), (s @ (m @ m.T / 4 + np.eye(9))).round(4).tolist()])(np.array(n(6, 9)), np.array(n(9, 9)))
=== The Best Point Under a Condition | medium | Maths for ML, Optimization, Linear Algebra | constrained_minimum(q: array, c: array, a: array, b: array) -> tuple(array, array)
Find the `x` that makes `½ xᵀ q x − c · x` as small as possible, among those with `a · x = b`. `q` is symmetric, and all its eigenvalues are above 0. The rows of `a` don't depend on each other.

With a Lagrange multiplier `λ` for each condition, the gradient of `½ xᵀ q x − c · x + λ · (a x − b)` has to be 0. This is one system of linear equations:

```math
\begin{pmatrix} q & a^T \\ a & 0 \end{pmatrix}
\begin{pmatrix} x \\ \lambda \end{pmatrix}
=
\begin{pmatrix} c \\ b \end{pmatrix}
```

Return `x` and `λ`.
--- notes
At the best point, the slope can only go against the conditions: it is a combination of the rows of `a`. `λ` is the price of a condition, how much the result would change if `b` grew by a little. PCA and the maximum margin of support vector machines are solved in the same way.
--- numpy
def constrained_minimum(q, c, a, b):
    system = np.block([[q, a.T], [a, np.zeros((len(a), len(a)))]])
    solution = np.linalg.solve(system, np.concatenate([c, b]))
    return solution[:len(c)], solution[len(c):]
--- torch
def constrained_minimum(q, c, a, b):
    # First the prices alone, then the point
    inverse = torch.linalg.inv(q)
    price = torch.linalg.solve(a @ inverse @ a.T, a @ inverse @ c - b)
    return inverse @ (c - a.T @ price), price
--- tests
[[1, 0], [0, 1]], [0, 0], [[1, 1]], [2]
[[2, 0], [0, 4]], [2, 4], [[1, 0]], [3]
(lambda m: (m @ m.T / 5 + np.eye(5)).round(3).tolist())(np.array(n(5, 5))), n(5), n(2, 5), n(2)
(lambda m: (m @ m.T / 9 + np.eye(9)).round(3).tolist())(np.array(n(9, 9))), n(9), n(4, 9), n(4)
=== Closest Probabilities | medium | Maths for ML, Optimization, Sorting | project_to_simplex(x: array) -> array
Return for each row of `x` the closest row of probabilities, by Euclidean distance: numbers that are at least 0 and add up to 1.

Sort the row in descending order, `u`. Find the largest `k` (counting from 1) with

```math
u_k > \frac{1}{k} \left( \sum_{j \le k} u_j - 1 \right)
```

and call the right side `τ`. The answer is `max(x − τ, 0)`.
--- notes
All numbers that stay above 0 are moved by the same `τ`, since the sum is the only thing that they share. This function is also called sparsemax: like softmax, it makes probabilities from any numbers, but many of them are exactly 0.
--- paper
[From Softmax to Sparsemax: A Sparse Model of Attention and Multi-Label Classification](https://arxiv.org/abs/1602.02068) (2016)
--- numpy
def project_to_simplex(x):
    u = -np.sort(-x, axis=1)
    k = np.arange(1, x.shape[1] + 1)
    level = (u.cumsum(axis=1) - 1) / k
    count = (u > level).sum(axis=1)
    return np.maximum(x - level[np.arange(len(x)), count - 1][:, None], 0)
--- torch
def project_to_simplex(x):
    # The right level is where the sum is 1. Halve the range until it is found
    low, high = x.amin(1, keepdim=True) - 1, x.amax(1, keepdim=True)
    for _ in range(100):
        middle = (low + high) / 2
        above = F.relu(x - middle).sum(1, keepdim=True) > 1
        low, high = torch.where(above, middle, low), torch.where(above, high, middle)
    return F.relu(x - high)
--- tests
[[0.5, 0.7], [2, 0]]
[[1, 1, 1]]
n(6, 5)
(3 * np.array(n(8, 12))).round(2).tolist()
=== Proximal Gradient Descent | medium | Maths for ML, Optimization | ista(x: array, y: array, penalty: float, steps: int) -> array
`|w|` has no derivative at 0, which is exactly where we want many weights to be. Split the loss `½ |x w − y|² + penalty · Σ |w_j|` into a smooth part, for gradient descent, and the rest, which is solved exactly.

With the step size `t = 1 / L`, where `L` is the largest eigenvalue of `xᵀ x`, begin with `w = 0` and repeat `steps` times:

```math
z = w - t \, x^T (x w - y)
\qquad
w_j = \operatorname{sign}(z_j) \max(|z_j| - t \cdot penalty, \; 0)
```
--- notes
The second formula is the exact answer to "stay near `z`, but pay for `|w|`". It sets small numbers to exactly 0, which ordinary gradient descent never does. With a bit of momentum (FISTA), far fewer steps are needed.
--- numpy
def ista(x, y, penalty, steps):
    t = 1 / np.linalg.eigvalsh(x.T @ x)[-1]
    w = np.zeros(x.shape[1])
    for _ in range(steps):
        z = w - t * x.T @ (x @ w - y)
        w = np.sign(z) * np.maximum(np.abs(z) - t * penalty, 0)
    return w
--- torch
def ista(x, y, penalty, steps):
    t = float(torch.linalg.matrix_norm(x, 2) ** -2)
    w = torch.zeros(x.shape[1])
    for _ in range(steps):
        gradient = torch.func.grad(lambda w: (x @ w - y).square().sum() / 2)(w)
        w = F.softshrink(w - t * gradient, t * penalty)
    return w
--- tests
[[1, 0], [0, 1]], [3, 0.5], 1.0, 1
[[2, 0], [0, 1]], [2, 3], 1.0, 2
n(20, 6), n(20), 3.0, 10
n(30, 12), n(30), 6.0, 40
=== Is the Patient Ill? | easy | Maths for ML, Probability | bayes_updates(prior: float, sensitivity: float, specificity: float, results: bools) -> array
A disease has the probability `prior`. A test finds an ill person with the probability `sensitivity`, and is negative for a healthy one with the probability `specificity`. The same patient is tested several times, and the tests don't influence each other.

Return the probability that the patient is ill after each result, where true means positive.
--- notes
With a rare disease (0.1 %) and a good test (99 %), a first positive result only means about 9 %: most positives come from the many healthy people. What was the posterior becomes the next prior. In odds it is even simpler: each positive result multiplies them with `sensitivity / (1 − specificity)`.
--- numpy
def bayes_updates(prior, sensitivity, specificity, results):
    p, answers = prior, []
    for positive in results:
        ill = p * (sensitivity if positive else 1 - sensitivity)
        healthy = (1 - p) * (1 - specificity if positive else specificity)
        p = ill / (ill + healthy)
        answers.append(p)
    return answers
--- torch
def bayes_updates(prior, sensitivity, specificity, results):
    ratio = torch.where(results, sensitivity / (1 - specificity), (1 - sensitivity) / specificity)
    return (torch.logit(torch.tensor(prior)) + ratio.log().cumsum(0)).sigmoid()
--- tests
0.001, 0.99, 0.99, [True]
0.5, 0.8, 0.9, [True, False]
0.02, 0.7, 0.95, [True, True, False, True]
0.3, 0.6, 0.55, b(20)
=== Maximum Likelihood and a Prior | easy | Maths for ML, Probability | estimate_coin(flips: bools, a: float, b: float) -> tuple(float, float, float, float)
A coin shows heads in some of the flips (true). How likely is heads? Return four answers:

1. **Maximum likelihood:** the share of heads.
2. **Maximum a posteriori:** with the prior Beta(a, b), the most likely value is `(heads + a − 1) / (n + a + b − 2)`.
3. The mean of the posterior, `(heads + a) / (n + a + b)`.
4. The variance of the posterior. For Beta(p, q) it is `p q / ((p + q)² (p + q + 1))`.

`a` and `b` are above 1.
--- notes
After three heads in a row, maximum likelihood says that tails is impossible. The prior works like `a − 1` heads and `b − 1` tails that were seen before. In the same way, weight decay is a normal prior for the weights of a network, and the L1 penalty a Laplace prior.
--- numpy
def estimate_coin(flips, a, b):
    n, heads = len(flips), flips.sum()
    p, q = heads + a, n - heads + b
    return heads / n, (p - 1) / (p + q - 2), p / (p + q), p * q / ((p + q) ** 2 * (p + q + 1))
--- torch
def estimate_coin(flips, a, b):
    heads = flips.double()
    posterior = torch.distributions.Beta(a + heads.sum(), b + (1 - heads).sum())
    return heads.mean(), posterior.mode, posterior.mean, posterior.variance
--- tests
[True, True, True], 2.0, 2.0
[True, False], 5.0, 1.5
b(30), 3.0, 7.0
[j % 5 == 0 for j in range(80)], 1.5, 1.5
=== Density of a Multivariate Normal Distribution | medium | Maths for ML, Probability, Linear Algebra | log_density(x: array, mean: array, covariance: array) -> tuple(array, array)
Return for each row of `x` its Mahalanobis distance to the mean, and the logarithm of the density:

```math
d = \sqrt{(x - \mu)^T \Sigma^{-1} (x - \mu)}
\qquad
\ln p(x) = -\frac{1}{2} \left( d^2 + k \ln 2 \pi + \ln \det \Sigma \right)
```

where `k` is the number of columns.
--- notes
`d` counts standard deviations, but in the shape of the cloud: a point can be close to the center and still be unusual, if it lies across the direction in which all others spread. For many dimensions the determinant itself becomes 0 or infinite, so use `slogdet` or the Cholesky decomposition.
--- numpy
def log_density(x, mean, covariance):
    d = x - mean
    squared = (d * np.linalg.solve(covariance, d.T).T).sum(axis=1)
    return np.sqrt(squared), -(squared + len(mean) * np.log(2 * np.pi) + np.linalg.slogdet(covariance)[1]) / 2
--- torch
def log_density(x, mean, covariance):
    normal = torch.distributions.MultivariateNormal(mean, covariance)
    white = torch.linalg.solve_triangular(normal.scale_tril, (x - mean).T, upper=False)
    return white.norm(dim=0), normal.log_prob(x)
--- tests
[[0, 0], [2, 0]], [0, 0], [[1, 0], [0, 1]]
[[1, 1], [1, -1]], [0, 0], [[1, 0.8], [0.8, 1]]
n(10, 3), n(3), (lambda m: (m @ m.T / 5 + np.eye(3)).round(3).tolist())(np.array(n(3, 5)))
n(20, 6), n(6), (lambda m: (m @ m.T / 9 + np.eye(6) / 2).round(3).tolist())(np.array(n(6, 9)))
=== When a Part Is Known | medium | Maths for ML, Probability, Linear Algebra | condition_normal(mean: array, covariance: array, known: ints, values: array) -> tuple(array, array)
Several quantities have a normal distribution together. Now some of them are measured: those with the positions `known` (in ascending order) have the `values`. What does that say about the others?

With `a` for the unknown and `b` for the known positions:

```math
\mu_{a|b} = \mu_a + \Sigma_{ab} \Sigma_{bb}^{-1} (values - \mu_b)
\qquad
\Sigma_{a|b} = \Sigma_{aa} - \Sigma_{ab} \Sigma_{bb}^{-1} \Sigma_{ba}
```

Return both, with the unknown positions in ascending order.
--- notes
The new mean is a linear regression from the known to the unknown. The new covariance doesn't depend on the values, only on what was measured, and it never grows. Gaussian processes and the Kalman filter are this one formula in different clothes.
--- numpy
def condition_normal(mean, covariance, known, values):
    rest = np.setdiff1d(np.arange(len(mean)), known)
    across = covariance[np.ix_(rest, known)]
    gain = np.linalg.solve(covariance[np.ix_(known, known)], across.T).T
    return mean[rest] + gain @ (values - mean[known]), covariance[np.ix_(rest, rest)] - gain @ across.T
--- torch
def condition_normal(mean, covariance, known, values):
    # In the inverse of the covariance, the block of the unknown is already the answer
    precision = torch.linalg.inv(covariance)
    rest = torch.tensor([i for i in range(len(mean)) if i not in known.tolist()])
    new = torch.linalg.inv(precision[rest][:, rest])
    return mean[rest] - new @ precision[rest][:, known] @ (values - mean[known]), new
--- tests
[0, 0], [[1, 0.5], [0.5, 1]], [1], [2]
[1, 2, 3], [[2, 0, 1], [0, 1, 0], [1, 0, 2]], [0], [3]
n(5), (lambda m: (m @ m.T / 7 + np.eye(5) / 2).round(3).tolist())(np.array(n(5, 7))), [0, 3], n(2)
n(9), (lambda m: (m @ m.T / 9 + np.eye(9) / 2).round(3).tolist())(np.array(n(9, 9))), [1, 2, 5, 8], n(4)
=== Entropy and Divergences | easy | Maths for ML, Probability, Information Theory | divergences(p: array, q: array) -> tuple(float, float, float, float)
`p` and `q` are probabilities for the same outcomes. Return, with natural logarithms and `0 · ln 0 = 0`:

- the entropy `H(p) = −Σ p ln p`,
- the cross-entropy `H(p, q) = −Σ p ln q`,
- the Kullback-Leibler divergence `KL(p ‖ q) = Σ p ln(p / q)`,
- the Jensen-Shannon divergence `½ KL(p ‖ m) + ½ KL(q ‖ m)`, with `m = (p + q) / 2`.

`q` is above 0 wherever `p` is.
--- notes
Cross-entropy is entropy plus KL divergence, and the entropy of the data doesn't depend on the model. So making the cross-entropy smaller is the same as making the divergence smaller. KL isn't symmetric and can be infinite. The last one is symmetric and at most `ln 2`.
--- numpy
def divergences(p, q):
    def kl(a, b):
        keep = a > 0
        return (a[keep] * np.log(a[keep] / b[keep])).sum()
    entropy, m = -kl(p, np.ones(len(p))), (p + q) / 2
    return entropy, entropy + kl(p, q), kl(p, q), (kl(p, m) + kl(q, m)) / 2
--- torch
def divergences(p, q):
    entropy = lambda a: torch.special.entr(a).sum()
    cross = -torch.xlogy(p, q).sum()
    return entropy(p), cross, cross - entropy(p), entropy((p + q) / 2) - (entropy(p) + entropy(q)) / 2
--- tests
[0.5, 0.5], [0.25, 0.75]
[1, 0], [0.5, 0.5]
prob(6), prob(6)
[0.0, 0.2, 0.0, 0.5, 0.3], prob(5)
=== Move Earth at the Lowest Cost | hard | Maths for ML, Probability, Optimization | sinkhorn(cost: array, a: array, b: array, epsilon: float, rounds: int) -> tuple(array, float)
Move one distribution into another. `cost[i][j]` is what it costs to move one unit from `i` to `j`. The plan `P[i][j]` says how much goes from `i` to `j`: its rows add up to `a`, and its columns to `b`.

A little entropy makes the best plan easy to find. With `K = e^{−cost / epsilon}`, begin with `v = 1` everywhere, and repeat `rounds` times:

```math
u = \frac{a}{K v}
\qquad
v = \frac{b}{K^T u}
```

Return the plan `P = diag(u) · K · diag(v)`, and what it costs in total, `Σ P · cost`.
--- paper
[Sinkhorn Distances: Lightspeed Computation of Optimal Transportation Distances](https://arxiv.org/abs/1306.0895) (2013)
--- notes
Each half step makes either the rows or the columns right, and slightly disturbs the other. The result is close to the Wasserstein distance, which says how far apart two distributions are even if they don't overlap, where the KL divergence is infinite. For a small `epsilon`, compute with logarithms, or `K` becomes 0.
--- numpy
def sinkhorn(cost, a, b, epsilon, rounds):
    k, v = np.exp(-cost / epsilon), np.ones(len(b))
    for _ in range(rounds):
        u = a / (k @ v)
        v = b / (k.T @ u)
    plan = u[:, None] * k * v
    return plan, (plan * cost).sum()
--- torch
def sinkhorn(cost, a, b, epsilon, rounds):
    f, g = torch.zeros(len(a)), torch.zeros(len(b))
    for _ in range(rounds):
        f = a.log() - torch.logsumexp(g - cost / epsilon, dim=1)
        g = b.log() - torch.logsumexp(f[:, None] - cost / epsilon, dim=0)
    plan = (f[:, None] + g - cost / epsilon).exp()
    return plan, (plan * cost).sum()
--- tests
[[0, 1], [1, 0]], [0.5, 0.5], [0.5, 0.5], 1.0, 1
[[0, 1], [1, 0]], [0.8, 0.2], [0.3, 0.7], 0.5, 20
u(0, 3, 4, 6), prob(4), prob(6), 0.5, 10
u(0, 2, 8, 7), prob(8), prob(7), 0.2, 50
=== Distance Between Two Samples | easy | Maths for ML, Probability, Sorting | wasserstein(x: array, y: array, p: int) -> float
In one dimension, the cheapest way to move one sample into another of the same size is simple: the smallest number goes to the smallest, the second to the second, and so on. Return

```math
\left( \frac{1}{n} \sum_i |x_{(i)} - y_{(i)}|^p \right)^{1/p}
```

where `x_(i)` is the `i`-th smallest number.
--- notes
Two paths that cross are never cheaper than the same without crossing. In more dimensions there is no order, so one takes many random directions, projects everything onto them, and averages this distance: the sliced Wasserstein distance.
--- numpy
def wasserstein(x, y, p):
    return (np.abs(np.sort(x) - np.sort(y)) ** p).mean() ** (1 / p)
--- torch
def wasserstein(x, y, p):
    q = torch.arange(len(x)) / max(len(x) - 1, 1)
    return torch.linalg.vector_norm(x.quantile(q) - y.quantile(q), p) / len(x) ** (1 / p)
--- tests
[3, 1], [2, 5], 1
[0, 0], [3, 4], 2
n(20), n(20), 1
n(50), u(-3, 3, 50), 3
=== Two Coins and No Labels | medium | Maths for ML, Probability | em_coins(heads: ints, flips: int, start: array, rounds: int) -> tuple(array, array)
Someone took one of two coins, each time with the same chance, flipped it `flips` times and wrote down the number of heads. Which coin it was, nobody wrote down. Find out how likely heads is for both.

Begin with the guesses in `start`, and repeat `rounds` times:

1. **E:** for each row of flips with `h` heads, the probability of each coin `c` is proportional to `θ_c^h · (1 − θ_c)^{flips − h}`.
2. **M:** the new `θ_c` is the expected number of heads of coin `c`, divided by the expected number of its flips, with these probabilities as weights.

Return both `θ`, and the probability of the first coin for each row from the last E step.
--- notes
If the labels were known, counting would be enough. If the coins were known, the labels could be guessed. EM does both in turn, and the likelihood never gets worse. It can still end in a poor place, so the start matters: with two equal guesses it never moves apart.
--- numpy
def em_coins(heads, flips, start, rounds):
    theta = start
    for _ in range(rounds):
        log = heads[:, None] * np.log(theta) + (flips - heads[:, None]) * np.log(1 - theta)
        weight = np.exp(log - log.max(axis=1, keepdims=True))
        weight /= weight.sum(axis=1, keepdims=True)
        theta = heads @ weight / (flips * weight.sum(axis=0))
    return theta, weight[:, 0]
--- torch
def em_coins(heads, flips, start, rounds):
    theta, heads = start, heads.double()
    for _ in range(rounds):
        # Only the difference of the log-odds counts
        weight = (torch.distributions.Binomial(flips, theta).log_prob(heads[:, None])).softmax(1)
        theta = (weight * heads[:, None] / flips).sum(0) / weight.sum(0)
    return theta, weight[:, 0]
--- tests
[5, 9, 8, 4, 7], 10, [0.6, 0.5], 1
[1, 9], 10, [0.4, 0.6], 3
i(0, 21, 15), 20, [0.3, 0.6], 10
i(5, 16, 10) + i(20, 38, 10), 40, [0.45, 0.55], 25
=== Random Walk Through a Distribution | medium | Maths for ML, Probability | metropolis(start: array, moves: array, chances: array, precision: array) -> tuple(array, float)
Draw samples from a distribution when you only know how likely two points are compared with each other, but not the sum of everything.

The density at `x` is proportional to `e^{−½ xᵀ · precision · x}`. For each step `t`, propose `x' = x + moves[t]`. Accept it if `chances[t] < p(x') / p(x)`, and otherwise stay at `x`.

Return the points after each step, and the share of accepted moves.
--- notes
A step to a more likely place is always accepted, one to a less likely place sometimes. A point where the walk stays counts again, and leaving it out would be wrong. Compare logarithms, since the densities themselves can become 0. Best is an acceptance of about a quarter in many dimensions, and nearly half in one.
--- numpy
def metropolis(start, moves, chances, precision):
    x, points, accepted = start, [], 0
    energy = lambda x: x @ precision @ x / 2
    for move, chance in zip(moves, chances):
        if np.log(chance) < energy(x) - energy(x + move):
            x = x + move
            accepted += 1
        points.append(x)
    return points, accepted / len(moves)
--- torch
def metropolis(start, moves, chances, precision):
    keep = torch.zeros(len(moves))
    normal = torch.distributions.MultivariateNormal(torch.zeros(len(start)), precision_matrix=precision)
    for t in range(len(moves)):
        x = start + keep[:t] @ moves[:t]
        keep[t] = chances[t] < (normal.log_prob(x + moves[t]) - normal.log_prob(x)).exp()
    return start + (keep[:, None] * moves).cumsum(0), keep.mean()
--- tests
[0], [[1], [1], [-1]], [0.5, 0.5, 0.9], [[1]]
[2, 0], [[-1, 0], [0, 3]], [0.9, 0.3], [[1, 0], [0, 1]]
n(2), n(30, 2), u(0.01, 1, 30), [[2, 0.5], [0.5, 1]]
n(4), n(60, 4), u(0.01, 1, 60), (lambda m: (m @ m.T / 6 + np.eye(4) / 2).round(3).tolist())(np.array(n(4, 6)))
=== Samples From Any Distribution | easy | Maths for ML, Probability | inverse_sampling(chances: array, rate: float, weights: array) -> tuple(array, ints)
A computer only gives even random numbers between 0 and 1: `chances`. Turn each of them into

- a number with the exponential distribution, whose cumulative distribution is `1 − e^{−rate · x}`: solve it for `x`,
- the position of one of the `weights` (not negative, and not adding up to 1), chosen in proportion to its weight: the first position where the running sum, divided by the total, is above the number.
--- notes
This works for every distribution whose cumulative function can be turned around: `x = −ln(1 − u) / rate`. For the second part, `searchsorted` on the running sum finds the place in `log n` steps. Weights of 0 are never chosen.
--- numpy
def inverse_sampling(chances, rate, weights):
    total = np.cumsum(weights)
    return -np.log1p(-chances) / rate, np.searchsorted(total, chances * total[-1], side="right")
--- torch
def inverse_sampling(chances, rate, weights):
    share = (weights / weights.sum()).cumsum(0)
    return torch.distributions.Exponential(rate).icdf(chances), (chances[:, None] >= share).sum(1)
--- tests
[0.5, 0.1], 2.0, [1, 3]
[0, 0.99], 1.0, [0, 2, 0, 2]
u(0, 0.99, 20), 0.3, u(0.1, 5, 6)
u(0, 0.99, 50), 4.0, u(0, 3, 15)
=== Importance Sampling | medium | Maths for ML, Probability | importance_estimate(x: array, mean: float, sigma: float, limit: float) -> tuple(float, float, float)
How likely is it that a standard normal number is above `limit`, say 4? From a million samples, only 30 would be. So draw them from another normal distribution, with `mean` and `sigma`, and correct for it.

`x` has samples of this other distribution `q`. With the weights `w_i = p(x_i) / q(x_i)`, where `p` is the standard normal density, return

- the estimate: the mean of `w_i` over all samples, where those that aren't above `limit` count as 0,
- the same with normalized weights: the sum of the `w_i` above `limit`, divided by the sum of all `w_i`,
- the effective number of samples, `(Σ w)² / Σ w²`.
--- notes
The best `q` puts its samples where both `p` and the thing in question are large. If a few weights are huge, the effective number is small, and the estimate can't be trusted. Learning in games from what an old policy did uses the same weights, and PPO limits them for this reason.
--- numpy
def importance_estimate(x, mean, sigma, limit):
    log = (((x - mean) / sigma) ** 2 - x ** 2) / 2 + np.log(sigma)
    w = np.exp(log)
    return (w * (x > limit)).mean(), w[x > limit].sum() / w.sum(), w.sum() ** 2 / (w ** 2).sum()
--- torch
def importance_estimate(x, mean, sigma, limit):
    N = torch.distributions.Normal
    log = N(0.0, 1.0).log_prob(x) - N(mean, sigma).log_prob(x)
    hit = x > limit
    share = log.softmax(0)
    return log.exp()[hit].sum() / len(x), share[hit].sum(), 1 / share.square().sum()
--- tests
[1, 3], 2.0, 1.0, 2.0
[4, 5, 3.5], 4.0, 1.0, 4.0
(np.array(n(50)) + 3).round(2).tolist(), 3.0, 1.0, 3.0
(np.array(n(100)) * 1.5 + 2).round(2).tolist(), 2.0, 1.5, 2.5
=== Where a Random Walk Ends | medium | Maths for ML, Probability, Linear Algebra | stationary(p: array, start: array, steps: int) -> tuple(array, array)
`p[i][j]` is the probability to go from the state `i` to `j`. Every state can be reached from every other, and also in the same number of steps.

Return the probabilities of all states after `steps` steps, from the probabilities `start`, and those after endless steps: the `π` with `π · p = π` whose numbers add up to 1.
--- notes
`π` is an eigenvector of `pᵀ` for the eigenvalue 1. Or solve the equations `(pᵀ − I) π = 0`, and replace one of them, which says nothing new, by `Σ π = 1`. How fast the start is forgotten depends on the second largest eigenvalue. PageRank and the noise at the end of a diffusion model are such ends.
--- numpy
def stationary(p, start, steps):
    system = p.T - np.eye(len(p))
    system[-1] = 1
    right = np.zeros(len(p))
    right[-1] = 1
    return start @ np.linalg.matrix_power(p, steps), np.linalg.solve(system, right)
--- torch
def stationary(p, start, steps):
    x = start
    for _ in range(steps): x = x @ p
    values, vectors = torch.linalg.eig(p.T)
    end = vectors[:, (values - 1).abs().argmin()].real
    return x, end / end.sum()
--- tests
[[0.9, 0.1], [0.5, 0.5]], [1, 0], 1
[[0.5, 0.5], [0.25, 0.75]], [0.5, 0.5], 2
prob(5, 5), prob(5), 3
prob(10, 10), prob(10), 2
=== Two Ways to a Gradient of Chance | hard | Maths for ML, Probability, Calculus | gradient_estimators(mean: float, sigma: float, noise: array) -> tuple(float, float, float, float)
How does the expected value of `f(x) = x³` change with the `mean` of the normal distribution from which `x` is drawn? The samples are `x_i = mean + sigma · noise_i`. There are two ways to estimate the derivative, and each gives a value for every sample:

1. **Reparameterization:** follow the sample, `f'(x_i)`.
2. **Score function:** weight how much more likely the sample becomes, `f(x_i) · (x_i − mean) / sigma²`.

Return the mean of the first, its variance over the samples (divided by their count), the mean of the second, and its variance.
--- notes
Both are right on average: the true answer is `3 (mean² + sigma²)`. But the second one varies far more, which is why autoencoders use the first. The second only needs values of `f`, not its derivative, so it also works for a game or for words: it is the policy gradient, also called REINFORCE.
--- numpy
def gradient_estimators(mean, sigma, noise):
    x = mean + sigma * noise
    path, score = 3 * x ** 2, x ** 3 * noise / sigma
    return path.mean(), path.var(), score.mean(), score.var()
--- torch
def gradient_estimators(mean, sigma, noise):
    path = torch.vmap(torch.func.grad(lambda m, z: (m + sigma * z) ** 3), in_dims=(None, 0))(torch.tensor(mean), noise)
    x = mean + sigma * noise
    log_density = lambda m, x: torch.distributions.Normal(m, sigma, validate_args=False).log_prob(x)
    score = x ** 3 * torch.vmap(torch.func.grad(log_density), in_dims=(None, 0))(torch.tensor(mean), x)
    return path.mean(), path.var(correction=0), score.mean(), score.var(correction=0)
--- tests
1.0, 1.0, [0, 1]
0.5, 2.0, [-1, 1]
-1.2, 0.5, n(50)
2.0, 1.5, n(200)
=== Bias and Variance | medium | Maths for ML, Statistics, Probability | bias_variance(predictions: array, truth: array, noise: float) -> tuple(float, float, float)
The same kind of model was trained on many samples of data. `predictions` has a row for each of these models, and a column for each point. `truth` has the true values, without noise, and `noise` is the variance of the measurements.

For each point, the bias is the difference between the mean prediction and the truth, and the variance is how much the predictions vary around their own mean (divided by the count). Return the mean over all points of the squared bias, that of the variance, and the expected squared error on new measurements, which is the sum of both and the noise.
--- notes
A simple model misses in the same way each time: bias. A flexible one follows every accident of its data: variance. Averaging many models removes variance only, which is why forests use deep trees, and boosting, which removes bias, uses small ones.
--- numpy
def bias_variance(predictions, truth, noise):
    bias = ((predictions.mean(axis=0) - truth) ** 2).mean()
    variance = predictions.var(axis=0).mean()
    return bias, variance, bias + variance + noise
--- torch
def bias_variance(predictions, truth, noise):
    error = (predictions - truth).square().mean()
    variance = predictions.var(dim=0, correction=0).mean()
    return error - variance, variance, error + noise
--- tests
[[1, 2], [3, 2]], [1, 1], 0.5
[[2], [2]], [0], 0.0
n(10, 6), n(6), 0.1
(np.array(n(40, 15)) + 1).round(2).tolist(), n(15), 1.0
=== Fourier Transform and Convolution | hard | Maths for ML, Math, Signal Processing | fourier_convolution(x: array, kernel: array) -> tuple(array, array)
Every signal is a sum of waves. How much of each wave with `k` periods is in it?

```math
X_k = \sum_{t=0}^{n-1} x_t \, e^{-2 \pi i \, k t / n}
```

Return the strength `|X_k|` for `k = 0, …, n − 1`, and the full convolution of `x` with `kernel`: the `n + m − 1` numbers `y_t = Σ_j kernel[j] · x[t − j]`, where `x` is 0 outside.

For the second part, use that a convolution is just a product of the transforms, if both are filled up with zeros to the length `n + m − 1`. Don't use a finished Fourier transform for the first.
--- notes
Written as a matrix, the transform takes `n²` steps. The fast version splits even and odd positions again and again, and needs `n log n`. For long filters, going there and back is much cheaper than sliding, which is how state space models handle sequences of many thousand steps.
--- numpy
def fourier_convolution(x, kernel):
    def transform(x, sign=-1):
        t = np.arange(len(x))
        return np.exp(sign * 2j * np.pi * np.outer(t, t) / len(x)) @ x
    size = len(x) + len(kernel) - 1
    fill = lambda a: np.pad(a, (0, size - len(a)))
    return np.abs(transform(x)), (transform(transform(fill(x)) * transform(fill(kernel)), 1) / size).real
--- torch
def fourier_convolution(x, kernel):
    m = len(kernel)
    return torch.fft.fft(x).abs(), F.conv1d(x[None, None], kernel.flip(0)[None, None], padding=m - 1)[0, 0]
--- tests
[1, 0, -1, 0], [1, 1]
[1, 2, 3], [0, 1]
n(16), n(5)
n(45), n(12)
