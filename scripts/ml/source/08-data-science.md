=== Welch's T-Test | easy | Data Science, Statistics | welch(a: array, b: array) -> tuple(float, float)
Do two groups have different means? Welch's test doesn't assume that both vary equally. With the means, the variances `s²` (divided by one less than the size) and the sizes `n` of both groups:

```math
t = \frac{\bar a - \bar b}{\sqrt{s_a^2/n_a + s_b^2/n_b}}
\qquad
\nu = \frac{(s_a^2/n_a + s_b^2/n_b)^2}{\frac{(s_a^2/n_a)^2}{n_a - 1} + \frac{(s_b^2/n_b)^2}{n_b - 1}}
```

Return `t` and the degrees of freedom `ν`.
--- notes
`s²/n` is the squared uncertainty of a mean, and those of independent groups add up. So `t` says how many of its own standard errors the difference is away from 0. The degrees of freedom tell which t-distribution to compare it with.
--- numpy
def welch(a, b):
    va, vb = a.var(ddof=1) / len(a), b.var(ddof=1) / len(b)
    t = (a.mean() - b.mean()) / np.sqrt(va + vb)
    return t, (va + vb) ** 2 / (va ** 2 / (len(a) - 1) + vb ** 2 / (len(b) - 1))
--- torch
def welch(a, b):
    errors = torch.stack([a.var() / len(a), b.var() / len(b)])
    sizes = torch.tensor([len(a) - 1.0, len(b) - 1.0])
    return (a.mean() - b.mean()) / errors.sum().sqrt(), errors.sum() ** 2 / (errors ** 2 / sizes).sum()
--- tests
[1, 2, 3], [2, 4, 6]
[5, 6, 7, 8], [5, 6, 7, 9]
n(20), n(35)
u(0, 100, 8), u(20, 60, 12)
n(200), n(150)
=== Bootstrap Confidence Interval | medium | Data Science, Statistics | bootstrap(x: array, picks: ints, level: float) -> tuple(float, float)
How sure can we be about a median? Draw new samples from the sample, and look at how much their medians vary.

Each row of `picks` has the positions in `x` that make up one new sample. Compute the median of each. Then return the two values between which the share `level` of them is, with equally many below and above: the `(1 − level) / 2` quantile and the `(1 + level) / 2` quantile, with linear interpolation between neighbors.
--- notes
`x[picks]` makes all samples at once. The method needs no formula for the uncertainty, which is why it also works for medians, ratios or whole models. The median of an even number of values is the mean of the two in the middle: `torch.median` takes the lower one instead, but `quantile(0.5)` is right.
--- numpy
def bootstrap(x, picks, level):
    medians = np.median(x[picks], axis=1)
    return np.quantile(medians, [(1 - level) / 2, (1 + level) / 2])
--- torch
def bootstrap(x, picks, level):
    medians = x[picks].quantile(0.5, dim=1)
    return medians.quantile(torch.tensor([(1 - level) / 2, (1 + level) / 2]))
--- tests
[1, 2, 10], [[0, 1, 2], [0, 0, 1], [2, 2, 1]], 0.5
[4, 8], [[0, 1], [0, 0], [1, 1], [1, 0]], 0.9
n(15), i(0, 15, 100, 15), 0.95
n(20), i(0, 20, 200, 20), 0.8
u(0, 50, 9), i(0, 9, 51, 9), 0.99
=== Permutation Test | medium | Data Science, Statistics | permutation_test(a: array, b: array, orders: ints) -> float
If a new version of a page changes nothing, it doesn't matter who saw which one. So mix the groups and see how often chance alone makes a difference as large as the real one.

Put `a` and `b` behind each other. Each row of `orders` is a new order of all these values: the first `len(a)` of them are the new group a, and the others the new group b. Count the rows for which the absolute difference of the means is at least that of the real groups, minus `1e-9` for rounding. Return `(count + 1) / (rows + 1)`.
--- notes
The result is a p-value without any assumption about the distribution. The `+ 1` counts the real order as one of the possible ones, so the result is never 0. If the sum of group a is known, the sum of group b is the rest, which saves half of the work.
--- numpy
def permutation_test(a, b, orders):
    values = np.concatenate([a, b])
    real = abs(a.mean() - b.mean())
    mixed = values[orders]
    difference = np.abs(mixed[:, :len(a)].mean(axis=1) - mixed[:, len(a):].mean(axis=1))
    return (np.sum(difference >= real - 1e-9) + 1) / (len(orders) + 1)
--- torch
def permutation_test(a, b, orders):
    values = torch.cat([a, b])
    first = values[orders[:, :len(a)]].sum(1)
    difference = (first / len(a) - (values.sum() - first) / len(b)).abs()
    count = (difference >= (a.mean() - b.mean()).abs() - 1e-9).sum()
    return (count + 1) / (len(orders) + 1)
--- tests
[1, 2], [5, 6], [[0, 1, 2, 3], [2, 3, 0, 1], [0, 2, 1, 3]]
[1, 1], [1, 2], [[3, 0, 1, 2], [0, 1, 2, 3]]
n(8), n(6), [perm(14) for _ in range(100)]
n(5), (np.array(n(10)) + 1).round(2).tolist(), [perm(15) for _ in range(200)]
u(0, 1, 12), u(0.2, 1.2, 12), [perm(24) for _ in range(99)]
=== Sample Size of an A/B Test | medium | Data Science, Statistics | sample_size(rate: float, lift: float, alpha: float, power: float) -> int
A page turns the share `rate` of its visitors into customers. How many visitors does each of two versions need, to notice a change to `rate + lift`?

```math
n = \frac{(z_{1-\alpha/2} + z_{power})^2 \, (p_1(1-p_1) + p_2(1-p_2))}{(p_1 - p_2)^2}
```

`p₁` is the old and `p₂` the new rate, and `z_q` is the point below which the share `q` of the standard normal distribution lies. Round up to a whole number.
--- notes
Python has the quantiles in `statistics.NormalDist().inv_cdf`, and PyTorch in `torch.special.ndtri`. The size grows with 1 over the square of the change: to see one half as large, you need four times as many visitors.
--- numpy
from statistics import NormalDist

def sample_size(rate, lift, alpha, power):
    z = NormalDist().inv_cdf(1 - alpha / 2) + NormalDist().inv_cdf(power)
    new = rate + lift
    return math.ceil(z ** 2 * (rate * (1 - rate) + new * (1 - new)) / lift ** 2)
--- torch
def sample_size(rate, lift, alpha, power):
    z = torch.special.ndtri(torch.tensor([1 - alpha / 2, power])).sum()
    rates = torch.tensor([rate, rate + lift])
    return math.ceil(z ** 2 * (rates * (1 - rates)).sum() / lift ** 2)
--- tests
0.1, 0.02, 0.05, 0.8
0.5, 0.1, 0.05, 0.9
0.03, 0.003, 0.01, 0.8
0.2, -0.05, 0.1, 0.95
0.7, 0.01, 0.05, 0.8
=== Two-Proportion Z-Test | easy | Data Science, Statistics | proportions_test(successes: ints, totals: ints) -> tuple(float, float)
Version A had `successes[0]` customers among `totals[0]` visitors, and version B `successes[1]` among `totals[1]`. With the rate `p` of both together:

```math
z = \frac{p_B - p_A}{\sqrt{p(1-p)\left(\frac{1}{n_A} + \frac{1}{n_B}\right)}}
```

Return `z` and the two-sided p-value: the probability that a standard normal number is at least as far from 0 as `z`.
--- notes
The p-value is `2 · (1 − Φ(|z|))`, which is the same as `erfc(|z| / √2)`. That form stays precise when it is tiny, where `1 − Φ` would be rounded to 0.
--- numpy
def proportions_test(successes, totals):
    a, b = successes / totals
    p = successes.sum() / totals.sum()
    z = (b - a) / np.sqrt(p * (1 - p) * (1 / totals).sum())
    return z, math.erfc(abs(z) / math.sqrt(2))
--- torch
def proportions_test(successes, totals):
    rates, p = successes / totals, successes.sum() / totals.sum()
    z = (rates[1] - rates[0]) / (p * (1 - p) * (1 / totals).sum()).sqrt()
    return z, 2 * torch.special.ndtr(-z.abs())
--- tests
[10, 20], [100, 100]
[50, 50], [200, 200]
[120, 165], [2400, 2500]
[900, 800], [1000, 1000]
[3, 9], [40, 45]
=== Chi-Square Test of Independence | easy | Data Science, Statistics | chi_square(table: array) -> tuple(float, int)
`table[i][j]` says how often row `i` and column `j` came together, such as the plan and the country of customers. If both had nothing to do with each other, each field would be the sum of its row times the sum of its column, divided by the sum of everything.

Return the sum of `(seen − expected)² / expected` over all fields, and the degrees of freedom `(rows − 1) · (columns − 1)`. No row or column has only zeros.
--- notes
The expected table is the outer product of the two sums, divided by the total. The larger the result is compared with the degrees of freedom, the less it looks like chance.
--- numpy
def chi_square(table):
    expected = np.outer(table.sum(axis=1), table.sum(axis=0)) / table.sum()
    rows, columns = table.shape
    return ((table - expected) ** 2 / expected).sum(), (rows - 1) * (columns - 1)
--- torch
def chi_square(table):
    # The same in another form: the sum of seen² / expected, minus the total
    total = table.sum()
    share = table / table.sum(1, keepdim=True) * (table / table.sum(0, keepdim=True))
    return total * (share.sum() - 1), (table.shape[0] - 1) * (table.shape[1] - 1)
--- tests
[[10, 20], [20, 10]]
[[5, 5, 5], [10, 10, 10]]
i(1, 50, 3, 4)
i(1, 200, 5, 2)
i(5, 30, 6, 6)
=== Fewer Visitors With CUPED | medium | Data Science, Statistics | cuped(before: array, during: array, treated: bools) -> tuple(float, float)
Some customers always buy more than others. That noise hides the effect of an experiment, but we know it from the time before.

`before` has what each customer spent before the experiment, `during` what they spent in it, and `treated` who saw the new version. Compute over all customers

```math
\theta = \frac{\operatorname{cov}(before, during)}{\operatorname{var}(before)}
\qquad
y = during - \theta \, (before - \overline{before})
```

Return the mean of `y` of the treated customers minus that of the others, and how much smaller the variance became: `1 − var(y) / var(during)`, over all customers.
--- notes
The correction has the mean 0, and who was treated has nothing to do with the time before, so the estimate stays right. The variance shrinks by the square of the correlation between before and during. With a correlation of 0.7, half as many visitors are enough.
--- numpy
def cuped(before, during, treated):
    theta = np.cov(before, during, ddof=0)[0, 1] / before.var()
    y = during - theta * (before - before.mean())
    return y[treated].mean() - y[~treated].mean(), 1 - y.var() / during.var()
--- torch
def cuped(before, during, treated):
    centered = before - before.mean()
    y = during - (centered @ during) / (centered @ centered) * centered
    weights = torch.where(treated, 1 / treated.sum(), -1 / (~treated).sum())
    return weights @ y, torch.corrcoef(torch.stack([before, during]))[0, 1] ** 2
--- tests
[1, 2, 3, 4], [2, 3, 5, 8], [False, True, False, True]
[10, 0, 5, 5], [12, 1, 9, 6], [True, True, False, False]
u(0, 100, 30), u(0, 100, 30), [j % 2 == 0 for j in range(30)]
n(50), n(50), [j % 3 == 0 for j in range(50)]
list(range(20)), [2 * j + j % 3 for j in range(20)], [j < 7 for j in range(20)]
=== Adjust P-Values for Many Tests | medium | Data Science, Statistics | adjust(p: array, method: str) -> array
Whoever tests 100 useless ideas finds about 5 that look good at the level 0.05. So p-values of many tests have to be adjusted. With `m` tests, sorted from the smallest p-value (rank 1) to the largest:

- `"bonferroni"`: `min(1, p · m)`
- `"holm"`: `p · (m − rank + 1)`, but never less than the result of a smaller p-value, and at most 1
- `"bh"` (Benjamini and Hochberg): `p · m / rank`, but never more than the result of a larger p-value, and at most 1

Return the adjusted values in the original order.
--- notes
Sort, multiply, take a running maximum or minimum, and put everything back. For `"bh"` the running minimum goes from the end to the beginning. The first two limit the chance of even one false alarm, and the last one the share of false alarms among everything that was found, which lets more real effects through.
--- numpy
def adjust(p, method):
    m, order = len(p), np.argsort(p, kind="stable")
    ranks, values = np.arange(1, m + 1), p[order]
    if method == "bonferroni": values = values * m
    if method == "holm": values = np.maximum.accumulate(values * (m - ranks + 1))
    if method == "bh": values = np.minimum.accumulate((values * m / ranks)[::-1])[::-1]
    result = np.empty(m)
    result[order] = np.minimum(values, 1)
    return result
--- torch
def adjust(p, method):
    m = len(p)
    if method == "bonferroni":
        return (p * m).clamp(max=1)
    values, order = p.sort(stable=True)
    if method == "holm":
        values = (values * torch.arange(m, 0, -1)).cummax(0).values
    else:
        values = (values * m / torch.arange(1, m + 1)).flip(0).cummin(0).values.flip(0)
    return values.clamp(max=1)[order.argsort()]
--- tests
[0.01, 0.04, 0.03], "bh"
[0.01, 0.04, 0.03], "holm"
[0.2, 0.01, 0.5, 0.004], "bonferroni"
u(0, 0.1, 20), "bh"
u(0, 0.1, 20), "holm"
u(0, 1, 9), "bh"
=== Kaplan-Meier Survival Curve | medium | Data Science, Statistics | kaplan_meier(times: ints, left: bools) -> tuple(ints, array)
How long do customers stay? Some have left after `times[i]` months, which is where `left[i]` is true. The others are still here after `times[i]` months, and nobody knows for how much longer.

For each month `t` in which somebody left, let `n` be the number of customers with `times ≥ t`, and `d` the number of those who left at `t`. The share that is still there after `t` is the share before, times `1 − d / n`, beginning with 1.

Return these months in ascending order, and the share after each.
--- notes
Leaving out those who are still here would make customers look less loyal, and counting them as gone, too. Here they count as long as they were seen, and then disappear from `n` without lowering the curve.
--- numpy
def kaplan_meier(times, left):
    months = np.unique(times[left])
    n = (times[:, None] >= months).sum(axis=0)
    d = ((times[:, None] == months) & left[:, None]).sum(axis=0)
    return months, np.cumprod(1 - d / n)
--- torch
def kaplan_meier(times, left):
    share, months, shares = 1.0, [], []
    for t in sorted(set(times[left].tolist())):
        share *= 1 - (left & (times == t)).sum().item() / (times >= t).sum().item()
        months.append(t)
        shares.append(share)
    return months, shares
--- tests
[1, 2, 2, 3], [True, True, False, True]
[5, 3, 5, 8], [False, True, True, False]
i(1, 13, 40), b(40)
i(1, 100, 60), b(60)
[4, 4, 4, 2, 9], [True, True, True, True, True]
=== Forecast With Holt-Winters | medium | Data Science, Time Series | holt_winters(y: array, season: int, alpha: float, beta: float, gamma: float, steps: int) -> array
Forecast sales that have a trend and a season that repeats every `season` values. Keep a level `l`, a trend `b`, and one number `s` for each part of the season.

Begin with `l` as the mean of the first season, `b` as the mean of the second season minus that of the first, divided by `season`, and `s[i] = y[i] − l` for the first season. Then for each `t` from `season` on, with `s` being the number for this part of the season, and the old values on the right:

```math
\begin{aligned}
l' &= \alpha (y_t - s) + (1 - \alpha)(l + b) \\
b' &= \beta (l' - l) + (1 - \beta) b \\
s' &= \gamma (y_t - l') + (1 - \gamma) s
\end{aligned}
```

Return the forecast for the next `steps` values: `l + h · b + s` for the `h`-th one, with the `s` of its part of the season. There are at least two full seasons.
--- notes
Each of the three is an average in which old values count less and less. A larger α follows sudden changes faster, but also follows noise. In spite of its age, this is hard to beat for a single short series.
--- numpy
def holt_winters(y, season, alpha, beta, gamma, steps):
    level = y[:season].mean()
    trend = (y[season:2 * season].mean() - level) / season
    s = y[:season] - level
    for t in range(season, len(y)):
        i, old = t % season, level
        level = alpha * (y[t] - s[i]) + (1 - alpha) * (level + trend)
        trend = beta * (level - old) + (1 - beta) * trend
        s[i] = gamma * (y[t] - level) + (1 - gamma) * s[i]
    h = np.arange(1, steps + 1)
    return level + h * trend + s[(len(y) + h - 1) % season]
--- torch
def holt_winters(y, season, alpha, beta, gamma, steps):
    # In the form with the error of the last forecast
    start = y[:season].mean()
    level, trend = start, (y[season:2 * season].mean() - start) / season
    seasons = list(y[:season] - start)
    for value in y[season:]:
        s = seasons.pop(0)
        error = value - (level + trend + s)
        level = level + trend + alpha * error
        trend = trend + alpha * beta * error
        seasons.append(s + gamma * (1 - alpha) * error)
    return torch.stack([level + h * trend + seasons[(h - 1) % season] for h in range(1, steps + 1)])
--- tests
[1, 3, 2, 4, 3, 5], 2, 0.5, 0.5, 0.5, 2
[10, 20, 30, 10, 20, 30], 3, 0.3, 0.1, 0.2, 4
u(0, 100, 48), 12, 0.2, 0.05, 0.3, 14
u(0, 10, 30), 7, 0.6, 0.2, 0.9, 5
n(25), 4, 0.1, 0.9, 0.4, 9
=== Autocorrelation and Partial Autocorrelation | hard | Data Science, Time Series | correlogram(y: array, lags: int) -> tuple(array, array)
Does today depend on last week? The autocorrelation at lag `k` compares a series with itself, `k` steps later. With `z = y − mean(y)`:

```math
r_k = \frac{\sum_{t=k}^{n-1} z_t z_{t-k}}{\sum_t z_t^2}
```

The partial autocorrelation at lag `k` only has what the lags between don't explain: solve

```math
\sum_{j=1}^{k} r_{|i-j|} \, \phi_j = r_i \qquad \text{for } i = 1, \dots, k
```

and take the last number, `φ_k`. Return `r₁ … r_lags` and the partial ones for the same lags.
--- notes
Solving a new system for each lag works, but Durbin and Levinson found a faster way: `φ_kk = (r_k − Σ φ_j r_{k−j}) / (1 − Σ φ_j r_j)`, with the numbers φ of the lag before, which are then updated with it. In a series where each value only depends on the one before, the partial ones are about 0 from lag 2 on, while the normal ones fade slowly.
--- numpy
def correlogram(y, lags):
    z = y - y.mean()
    r = np.array([z[k:] @ z[:len(z) - k] for k in range(lags + 1)]) / (z @ z)
    partial, phi = [], np.zeros(0)
    for k in range(1, lags + 1):
        last = (r[k] - phi @ r[1:k][::-1]) / (1 - phi @ r[1:k])
        phi = np.append(phi - last * phi[::-1], last)
        partial.append(last)
    return r[1:], partial
--- torch
def correlogram(y, lags):
    z = y - y.mean()
    r = torch.stack([(z[k:] * z[:len(z) - k]).sum() for k in range(lags + 1)]) / (z ** 2).sum()
    partial = []
    for k in range(1, lags + 1):
        steps = torch.arange(k)
        partial.append(torch.linalg.solve(r[(steps[:, None] - steps).abs()], r[1:k + 1])[-1])
    return r[1:], torch.stack(partial)
--- tests
[1, 2, 3, 4, 5], 2
[1, -1, 1, -1, 1, 0], 2
n(40), 6
np.cumsum(n(60)).round(2).tolist(), 10
[j % 7 for j in range(50)], 8
=== Fit an Autoregressive Model | medium | Data Science, Time Series | autoregression(y: array, order: int, steps: int) -> array
Predict a series from its own past: `y_t = c + w₁ y_{t−1} + … + w_p y_{t−p}`, where `p` is `order`.

Find `c` and the weights with the smallest sum of squared errors over all `t` that have `p` values before them. Then return the forecast for the next `steps` values, in which each one is used for those after it.
--- notes
This is a linear regression whose features are the series itself, shifted. `sliding_window_view` or `unfold` makes them without a loop. Forecasts far ahead go to the mean of the series if it is stable, because the errors of the past fade.
--- numpy
def autoregression(y, order, steps):
    windows = np.lib.stride_tricks.sliding_window_view(y, order)[:-1]
    x = np.column_stack([np.ones(len(windows)), windows])
    w = np.linalg.lstsq(x, y[order:], rcond=None)[0]
    values = list(y)
    for _ in range(steps):
        values.append(w[0] + w[1:] @ values[-order:])
    return values[len(y):]
--- torch
def autoregression(y, order, steps):
    windows = y.unfold(0, order, 1)[:-1]
    center, target = windows.mean(0), y[order:].mean()
    w = torch.linalg.solve((windows - center).T @ (windows - center), (windows - center).T @ (y[order:] - target))
    for _ in range(steps):
        y = torch.cat([y, (target + (y[-order:] - center) @ w)[None]])
    return y[-steps:]
--- tests
[1, 2, 4, 8, 16], 1, 2
[1, 0, 2, 1, 3, 1], 1, 3
n(40), 3, 5
u(0, 10, 60), 5, 10
[1, 1, 2, 3, 5, 8, 14, 21, 35], 2, 4
=== Dynamic Time Warping | medium | Data Science, Time Series, Dynamic Programming | dtw(a: array, b: array, window: int) -> float
Two people say the same word, but one of them speaks more slowly. Compare two series so that one may stretch or shrink in time.

A path pairs values: it begins with `(a[0], b[0])` and ends with the last value of both. Each step goes on by one in `a`, in `b`, or in both. The cost is the sum of `|a[i] − b[j]|` over all pairs of the path, and only pairs with `|i − j| ≤ window` are allowed.

Return the smallest cost. The lengths differ by at most `window`.
--- notes
`cost[i][j] = |a[i] − b[j]| + min(cost[i−1][j], cost[i][j−1], cost[i−1][j−1])`, as with the edit distance of two texts. The window makes it faster and keeps a path from matching the beginning of one with the end of the other.
--- numpy
def dtw(a, b, window):
    cost = np.full((len(a) + 1, len(b) + 1), np.inf)
    cost[0, 0] = 0
    for i in range(1, len(a) + 1):
        for j in range(max(1, i - window), min(len(b), i + window) + 1):
            cost[i, j] = abs(a[i - 1] - b[j - 1]) + min(cost[i - 1, j], cost[i, j - 1], cost[i - 1, j - 1])
    return cost[-1, -1]
--- torch
def dtw(a, b, window):
    # From the end, and with a cache instead of a table
    @functools.lru_cache(None)
    def best(i, j):
        if i >= len(a) or j >= len(b) or abs(i - j) > window:
            return math.inf
        here = abs(a[i] - b[j]).item()
        if i == len(a) - 1 and j == len(b) - 1:
            return here
        return here + min(best(i + 1, j), best(i, j + 1), best(i + 1, j + 1))
    return best(0, 0)
--- tests
[1, 2, 3], [1, 2, 2, 3], 1
[1, 5, 1], [1, 1, 5], 2
n(20), n(20), 3
n(25), n(18), 25
u(0, 5, 30), u(0, 5, 30), 0
=== Rank Correlations | medium | Data Science, Statistics | rank_correlations(x: array, y: array) -> tuple(float, float)
Two measures of whether `y` grows with `x`, no matter if along a straight line:

- **Spearman:** the usual correlation, but of the ranks. The smallest value has rank 1, and equal values share the mean of their ranks.
- **Kendall (τ-b):** look at all pairs of points. `C` pairs have the same order in `x` and `y`, `D` the opposite one. With the `P` pairs in total, the `X` pairs with equal `x` and the `Y` pairs with equal `y`, it is `(C − D) / √((P − X)(P − Y))`.

Return both. Neither `x` nor `y` has only equal values.
--- notes
The shared rank is the number of smaller values, plus half of the equal ones, plus one half: `(x[:, None] > x).sum(1) + ((x[:, None] == x).sum(1) + 1) / 2`. For Kendall, the signs of all differences say everything: the product of the signs in `x` and `y` is 1, −1 or 0.
--- numpy
def rank_correlations(x, y):
    rank = lambda v: (v[:, None] > v).sum(axis=1) + ((v[:, None] == v).sum(axis=1) + 1) / 2
    spearman = np.corrcoef(rank(x), rank(y))[0, 1]
    dx, dy = np.sign(x[:, None] - x), np.sign(y[:, None] - y)
    return spearman, (dx * dy).sum() / np.sqrt((dx ** 2).sum() * (dy ** 2).sum())
--- torch
def rank_correlations(x, y):
    def ranks(v):
        _, group, sizes = v.unique(return_inverse=True, return_counts=True)
        return (sizes.cumsum(0) - (sizes - 1) / 2)[group]
    spearman = torch.corrcoef(torch.stack([ranks(x), ranks(y)]))[0, 1]
    i, j = torch.combinations(torch.arange(len(x))).T
    a, b = (x[i] - x[j]).sign(), (y[i] - y[j]).sign()
    return spearman, (a * b).sum() / ((a != 0).sum() * (b != 0).sum()).sqrt()
--- tests
[1, 2, 3, 4], [1, 4, 9, 16]
[1, 2, 2, 3], [3, 1, 2, 2]
n(30), n(30)
i(0, 5, 25), i(0, 5, 25)
u(0, 1, 40), i(0, 3, 40)
=== Weight of Evidence | medium | Data Science, Statistics | weight_of_evidence(groups: ints, bad: bools, count: int) -> tuple(array, float)
Banks turn a category, such as a profession, into a number that says how risky it is. `groups[i]` is the category of customer `i`, from 0 to `count − 1`, and `bad[i]` says whether they failed to pay.

For each category, let `g` be its share of all good customers, and `b` its share of all bad ones. Add 0.5 to the number of good and of bad customers in every category first, also for the totals, so that no share is 0. Return `ln(g / b)` for each category, and the information value: the sum of `(g − b) · ln(g / b)`.
--- notes
A positive number means less risk than average. The information value adds up how much a feature tells: below 0.02 it is of no use, and above 0.5 it is suspiciously good, perhaps because it already knows the answer.
--- numpy
def weight_of_evidence(groups, bad, count):
    b = np.bincount(groups, weights=bad, minlength=count) + 0.5
    g = np.bincount(groups, weights=~bad, minlength=count) + 0.5
    g, b = g / g.sum(), b / b.sum()
    evidence = np.log(g / b)
    return evidence, ((g - b) * evidence).sum()
--- torch
def weight_of_evidence(groups, bad, count):
    table = torch.full((count, 2), 0.5).index_put((groups, bad.long()), torch.ones(len(groups)), accumulate=True)
    logs = (table / table.sum(0)).log()
    evidence = logs[:, 0] - logs[:, 1]
    return evidence, (logs.exp() @ torch.tensor([1.0, -1.0])) @ evidence
--- tests
[0, 0, 1, 1], [True, False, False, False], 2
[0, 1, 2, 2], [True, True, False, False], 3
i(0, 5, 60), b(60), 5
i(0, 3, 20), b(20), 6
i(0, 10, 200), [j % 5 == 0 for j in range(200)], 10
=== Target Encoding Without Leaks | medium | Data Science, Machine Learning | target_encoding(groups: ints, y: array, folds: ints, smoothing: float) -> array
Replace a category with many values, such as a city, by the average target of its rows. If a row's own target were in there, a model could read off the answer. So for each row, only use rows of the other folds:

```math
\frac{sum + smoothing \cdot mean}{count + smoothing}
```

`sum` and `count` are over the rows with the same category in other folds, and `mean` is the average target of all rows in other folds. `folds[i]` is the fold of row `i`. There are at least two folds, and `smoothing` is above 0.
--- notes
Rare categories are pulled to the overall mean, because an average over two rows means little. A category that no other fold has gets exactly that mean. Without the folds, a category with a single row would be its own target.
--- numpy
def target_encoding(groups, y, folds, smoothing):
    result = np.empty(len(y))
    for fold in np.unique(folds):
        inside, outside = folds == fold, folds != fold
        size = groups.max() + 1
        sums = np.bincount(groups[outside], weights=y[outside], minlength=size)
        counts = np.bincount(groups[outside], minlength=size)
        encoded = (sums + smoothing * y[outside].mean()) / (counts + smoothing)
        result[inside] = encoded[groups[inside]]
    return result
--- torch
def target_encoding(groups, y, folds, smoothing):
    other = (folds[:, None] != folds).double()
    same = other * (groups[:, None] == groups)
    mean = other @ y / other.sum(1)
    return (same @ y + smoothing * mean) / (same.sum(1) + smoothing)
--- tests
[0, 0, 1, 1], [1, 0, 1, 1], [0, 1, 0, 1], 1.0
[0, 1, 0, 1, 2], [10, 20, 30, 40, 50], [0, 0, 1, 1, 1], 0.5
i(0, 6, 50), u(0, 10, 50), [j % 5 for j in range(50)], 3.0
i(0, 20, 40), b(40), [j % 4 for j in range(40)], 10.0
i(0, 3, 12), n(12), [j % 2 for j in range(12)], 0.1
=== Has the Data Changed? | medium | Data Science, Statistics | drift(old: array, new: array, bins: int) -> tuple(float, float)
A model was trained with `old` data and now sees `new` data. Two numbers tell how different both are:

- **Population stability index:** cut the line at the quantiles `1/bins, 2/bins, …` of `old`, with linear interpolation. A value that equals a cut belongs to the bin above. With the shares `p` of `old` and `q` of `new` in each bin, but at least 0.0001 each, it is the sum of `(q − p) · ln(q / p)`.
- **Kolmogorov-Smirnov distance:** the largest difference, over all `v`, between the share of `old` that is at most `v` and that of `new`.

Return both.
--- notes
`searchsorted` finds the bins, and also the shares below each value. The largest difference can only be at one of the values, so there is no need to look elsewhere. An index above 0.2 is a common reason to train a model again.
--- numpy
def drift(old, new, bins):
    cuts = np.quantile(old, np.arange(1, bins) / bins)
    share = lambda x: np.maximum(np.bincount(np.searchsorted(cuts, x, side="right"), minlength=bins) / len(x), 1e-4)
    p, q = share(old), share(new)
    points = np.concatenate([old, new])
    below = lambda x: np.searchsorted(np.sort(x), points, side="right") / len(x)
    return ((q - p) * np.log(q / p)).sum(), np.abs(below(old) - below(new)).max()
--- torch
def drift(old, new, bins):
    cuts = old.quantile(torch.arange(1, bins) / bins)
    share = lambda x: ((x[:, None] >= cuts).sum(1)[:, None] == torch.arange(bins)).double().mean(0).clamp(min=1e-4)
    p, q = share(old), share(new)
    points = torch.cat([old, new])[:, None]
    distance = ((old <= points).double().mean(1) - (new <= points).double().mean(1)).abs().max()
    return ((q - p) * (q.log() - p.log())).sum(), distance
--- tests
[1, 2, 3, 4], [3, 4, 5, 6], 2
[1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 7], 3
n(100), n(80), 10
u(0, 1, 60), u(0.3, 1.5, 90), 5
i(0, 10, 50), i(0, 8, 50), 4
=== Outliers by the Median | easy | Data Science, Statistics | outliers(x: array, limit: float) -> ints
One wrong value of a million moves the mean and the standard deviation so much that it looks normal itself. The median doesn't care.

Compute the median `m` of `x`, and the median `d` of all `|x − m|`. Return the positions of all values with `0.6745 · |x − m| / d > limit`, in ascending order. `d` is not 0.
--- notes
`d` is the median absolute deviation. For normal numbers it is 0.6745 standard deviations, so the factor makes the result comparable with the usual z-score. Up to half of all values could be wrong before it breaks.
--- numpy
def outliers(x, limit):
    distance = np.abs(x - np.median(x))
    return np.flatnonzero(0.6745 * distance / np.median(distance) > limit)
--- torch
def outliers(x, limit):
    distance = (x - x.quantile(0.5)).abs()
    return (0.6745 * distance > limit * distance.quantile(0.5)).nonzero().flatten()
--- tests
[1, 2, 3, 2, 100], 3.5
[10, 12, 11, 13, 50, 12, -40], 3.5
n(50), 1.5
[*n(30), 9, -12], 3.5
u(0, 1, 40), 1.0
=== Mann-Whitney U Test | medium | Data Science, Statistics | mann_whitney(a: array, b: array) -> tuple(float, float)
Are the values of one group usually larger than those of the other? This test only looks at the order, so it also works for waiting times with a few extreme values.

`U` is the number of pairs in which the value of `a` is larger than that of `b`, where equal ones count as one half. If both groups are alike, it is about normally distributed. With `N = n_a + n_b`, and the number `t` of times that each different value occurs in both groups together:

```math
\mu = \frac{n_a n_b}{2}
\qquad
\sigma^2 = \frac{n_a n_b}{12} \left( N + 1 - \frac{\sum (t^3 - t)}{N (N - 1)} \right)
```

Return `U` and `z = (U − μ) / σ`. Not all values are equal.
--- notes
Comparing all pairs is simple. With ranks it is faster: `U` is the sum of the ranks of `a`, minus `n_a (n_a + 1) / 2`. And `U / (n_a · n_b)` is the area under the ROC curve: the chance that a random value of `a` beats one of `b`.
--- numpy
def mann_whitney(a, b):
    u = (a[:, None] > b).sum() + (a[:, None] == b).sum() / 2
    pairs, total = len(a) * len(b), len(a) + len(b)
    t = np.unique(np.concatenate([a, b]), return_counts=True)[1].astype(float)
    variance = pairs / 12 * (total + 1 - (t ** 3 - t).sum() / (total * (total - 1)))
    return u, (u - pairs / 2) / np.sqrt(variance)
--- torch
def mann_whitney(a, b):
    values = torch.cat([a, b])
    _, group, t = values.unique(return_inverse=True, return_counts=True)
    ranks = (t.cumsum(0) - (t - 1) / 2)[group]
    na, nb = len(a), len(b)
    u = ranks[:na].sum() - na * (na + 1) / 2
    # The variance of a sum of ranks, straight from the ranks
    variance = na * nb / (na + nb) * ranks.var()
    return u, (u - na * nb / 2) / variance.sqrt()
--- tests
[3, 4, 5], [1, 2, 3]
[1, 2, 2], [2, 3]
n(25), n(30)
i(0, 6, 20), i(1, 7, 25)
u(0, 100, 12), u(50, 120, 9)
=== Effects Without an Experiment | hard | Data Science, Statistics | treatment_effect(y: array, treated: bools, chance: array, y1: array, y0: array) -> tuple(float, float)
People who chose a training course themselves may be different from the others, so comparing averages is wrong. Two ways to correct it, with `chance[i]`, the probability that person `i` took the course, and `t = 1` for those who did:

- **Weighting:** the mean of `t · y / chance`, minus the mean of `(1 − t) · y / (1 − chance)`, where each mean is divided by the sum of its weights `t / chance` or `(1 − t) / (1 − chance)` instead of the number of people.
- **Doubly robust:** a model also predicts the result of each person with the course (`y1`) and without it (`y0`). Take the mean over all people of

```math
y_1 - y_0 + \frac{t (y - y_1)}{chance} - \frac{(1 - t)(y - y_0)}{1 - chance}
```

Return both estimates. All chances are between 0 and 1, but never exactly 0 or 1, and there are people of both kinds.
--- notes
Somebody who took the course although it was unlikely speaks for many similar people who didn't, so they count more. The second way is right if either the chances or the predictions are, which is where its name comes from.
--- numpy
def treatment_effect(y, treated, chance, y1, y0):
    a, b = treated / chance, (~treated) / (1 - chance)
    weighted = (a * y).sum() / a.sum() - (b * y).sum() / b.sum()
    return weighted, (y1 - y0 + a * (y - y1) - b * (y - y0)).mean()
--- torch
def treatment_effect(y, treated, chance, y1, y0):
    effect, sums = 0.0, []
    for person in range(len(y)):
        t, p = bool(treated[person]), chance[person]
        rest = (y[person] - y1[person]) / p if t else -(y[person] - y0[person]) / (1 - p)
        effect += (y1[person] - y0[person] + rest) / len(y)
    for group, p in ((treated, chance), (~treated, 1 - chance)):
        sums.append(torch.softmax(-p[group].log(), 0) @ y[group])
    return sums[0] - sums[1], effect
--- tests
[5, 3, 4, 1], [True, True, False, False], [0.5, 0.8, 0.5, 0.2], [5, 3, 5, 2], [4, 2, 4, 1]
[1, 2, 3], [True, False, True], [0.25, 0.5, 0.75], [1, 1, 1], [0, 0, 0]
n(40), b(40), u(0.1, 0.9, 40), n(40), n(40)
u(0, 10, 25), [j % 2 == 0 for j in range(25)], u(0.2, 0.8, 25), u(0, 10, 25), u(0, 10, 25)
n(12), [j < 3 for j in range(12)], u(0.05, 0.5, 12), n(12), n(12)
=== Kernel Density Estimate | easy | Data Science, Statistics | density(x: array, points: array) -> array
Draw a smooth curve instead of a histogram: put a small bell on every value of `x`, and add them up.

Let `h = 1.06 · s · n^(−1/5)`, with the standard deviation `s` of `x` (divided by `n − 1`) and its size `n`. Return at each of the `points` the mean over all values of `x` of the normal density with that value as its mean and the standard deviation `h`.
--- notes
The width `h` matters much more than the shape of the bell: too narrow shows noise, and too wide hides that there are two groups. This rule by Silverman fits well if the data is close to one bell.
--- numpy
def density(x, points):
    h = 1.06 * x.std(ddof=1) * len(x) ** -0.2
    z = (points[:, None] - x) / h
    return np.exp(-z ** 2 / 2).mean(axis=1) / (h * np.sqrt(2 * np.pi))
--- torch
def density(x, points):
    h = 1.06 * x.std() * len(x) ** -0.2
    logs = torch.distributions.Normal(x, h).log_prob(points[:, None])
    return (logs.logsumexp(1) - math.log(len(x))).exp()
--- tests
[1, 2, 3], [2, 5]
[0, 0, 10, 10], [0, 5, 10]
n(40), u(-3, 3, 20)
u(0, 100, 25), u(-10, 110, 15)
n(5), n(30)
=== Retention of Cohorts | medium | Data Science, Statistics | retention(users: ints, months: ints) -> array
Visit `i` was made by user `users[i]` in month `months[i]`, counted from 0. A user belongs to the cohort of the month of their first visit.

Return a square matrix with one row and column for each month from 0 to the largest one: `result[c][k]` is the share of cohort `c` that visited in month `c + k`. It is 0 for empty cohorts and for months after the largest one. Several visits of a user in one month count once.
--- notes
First find each user's first month (`np.minimum.at`), and then mark users and their age in months in a table of true and false, so that repeated visits don't matter. Column 0 is always 1 for cohorts that aren't empty. Rows that stay flat further right are what every product hopes for.
--- numpy
def retention(users, months):
    size, people = months.max() + 1, users.max() + 1
    first = np.full(people, size)
    np.minimum.at(first, users, months)
    seen = np.zeros((people, size), dtype=bool)
    seen[users, months - first[users]] = True
    result = np.zeros((size, size))
    for cohort in range(size):
        if (first == cohort).any(): result[cohort] = seen[first == cohort].mean(axis=0)
    return result
--- torch
def retention(users, months):
    size, visits = int(months.max()) + 1, collections.defaultdict(set)
    for user, month in zip(users.tolist(), months.tolist()):
        visits[user].add(month)
    result = torch.zeros(size, size)
    for seen in visits.values():
        for month in seen:
            result[min(seen), month - min(seen)] += 1
    return result / result[:, :1].clamp(min=1)
--- tests
[0, 1, 0, 0], [0, 0, 1, 1]
[0, 1, 2, 1, 2], [0, 1, 1, 2, 3]
i(0, 10, 40), i(0, 6, 40)
i(0, 40, 100), i(0, 12, 100)
[5, 5, 7], [2, 4, 4]
=== Fill Gaps From Similar Rows | medium | Data Science, Machine Learning | impute(x: array, known: bools, k: int) -> array
Some numbers in `x` are missing: those where `known` is false have no meaning. Fill each of them with what similar rows have.

The distance of two rows is the mean of the squared differences over the columns that both know. To fill column `j` of row `i`, take the `k` nearest other rows that know column `j`, and use the mean of their numbers. Only use numbers that were known from the beginning.

Every pair of rows has a column that both know, every column is known in at least `k` other rows, and no two distances from a row are equal.
--- notes
With the mask as numbers `m`, and unknown numbers set to 0, all distances come from matrix products: `Σ (a − b)² = (a² · m) + (m · b²) − 2 a·b`, where each part only counts shared columns. The mean instead of the sum is important, or rows with few shared columns would look close.
--- numpy
def impute(x, known, k):
    result = x.copy()
    for i, j in np.argwhere(~known):
        both = known & known[i]
        distance = (((x - x[i]) ** 2) * both).sum(axis=1) / np.maximum(both.sum(axis=1), 1)
        distance[~known[:, j]] = np.inf
        distance[i] = np.inf
        result[i, j] = x[np.argsort(distance)[:k], j].mean()
    return result
--- torch
def impute(x, known, k):
    m = known.double()
    x = x * m
    distance = (x ** 2 @ m.T + m @ (x ** 2).T - 2 * x @ x.T) / (m @ m.T)
    distance.fill_diagonal_(math.inf)
    # One list of neighbors for each row and column
    options = distance[:, :, None].masked_fill(~known, math.inf)
    nearest = options.topk(k, dim=1, largest=False).indices
    return torch.where(known, x, x.gather(0, nearest.flatten(0, 1)).view(nearest.shape).mean(1))
--- tests
[[1, 2], [1.5, 0], [8, 9]], [[True, True], [True, False], [True, True]], 1
[[1, 5, 0], [2, 6, 7], [4, 5, 9], [9, 0, 1]], [[True, True, False], [True, True, True], [True, True, True], [True, False, True]], 2
n(12, 5), [[(a + 2 * c) % 7 != 0 for c in range(5)] for a in range(12)], 3
n(20, 6), [[(3 * a + c) % 5 != 0 for c in range(6)] for a in range(20)], 4
u(0, 9, 8, 4), [[a != c for c in range(4)] for a in range(8)], 1
=== Cut Clicks Into Visits | medium | Data Science, Sorting | sessions(users: ints, times: ints, pause: int) -> tuple(ints, float)
Click `i` was made by user `users[i]` at the minute `times[i]`. The clicks are in no particular order. A visit of a user ends when they do nothing for more than `pause` minutes, and their next click begins a new one.

Return how many visits each user had, for all users in ascending order, and the mean length of all visits in minutes, from the first click to the last. No user has two clicks at the same time.
--- notes
Sort by user, and then by time (`np.lexsort` takes the most important key last). A visit begins where the user changes or the gap is too long, and a running sum of these beginnings numbers all visits. In SQL, `LAG` and a running `SUM` do the same.
--- numpy
def sessions(users, times, pause):
    order = np.lexsort((times, users))
    u, t = users[order], times[order]
    new = np.append(True, (np.diff(u) != 0) | (np.diff(t) > pause))
    start = np.flatnonzero(new)
    end = np.append(start[1:], len(u)) - 1
    return np.unique(u[start], return_counts=True)[1], (t[end] - t[start]).mean()
--- torch
def sessions(users, times, pause):
    clicks = collections.defaultdict(list)
    for user, time in sorted(zip(users.tolist(), times.tolist())):
        visits = clicks[user]
        if visits and time - visits[-1][1] <= pause: visits[-1][1] = time
        else: visits.append([time, time])
    lengths = [end - start for visits in clicks.values() for start, end in visits]
    return [len(visits) for visits in clicks.values()], sum(lengths) / len(lengths)
--- tests
[1, 1, 1, 2], [0, 10, 100, 5], 30
[3, 1, 3], [50, 7, 20], 30
i(0, 6, 60), perm(600)[:60], 20
i(0, 15, 200), perm(5000)[:200], 60
=== Who Reacts to an Offer? | hard | Data Science, Machine Learning | uplift_curve(score: array, treated: bools, bought: bools) -> tuple(array, float)
A discount is wasted on people who buy anyway. An uplift model gives each person a `score` for how much the discount changes their mind. In a test, some people were `treated` with a discount, and some `bought`. How good is the model?

Sort all people by their score, highest first. After the first `k` people, with the numbers of treated ones `n_t` and others `n_c` among them, and those of buyers `b_t` and `b_c`:

```math
Q(k) = b_t - b_c \cdot \frac{n_t}{n_c}
```

where the second part is 0 if `n_c` is 0. Return `Q(1), …, Q(n)`, and the mean over all `k` of `Q(k) − Q(n) · k / n`. No two scores are equal.
--- notes
`Q(k)` estimates how many more people bought because of the discount if the first `k` get it. The straight line from 0 to `Q(n)` is what random choice would reach, so the second result is above 0 if the model is of any use. Nobody can be observed with and without the discount, which is why only groups can be compared.
--- numpy
def uplift_curve(score, treated, bought):
    order = np.argsort(-score)
    t, b = treated[order], bought[order]
    nt, nc = np.cumsum(t), np.cumsum(~t)
    q = np.cumsum(t & b) - np.cumsum(~t & b) * nt / np.maximum(nc, 1)
    n = len(q)
    return q, (q - q[-1] * np.arange(1, n + 1) / n).mean()
--- torch
def uplift_curve(score, treated, bought):
    first = (score[:, None] <= score).double()  # row k: those with at least the score of person k
    nt, nc = first @ treated.double(), first @ (~treated).double()
    bt, bc = first @ (treated & bought).double(), first @ (~treated & bought).double()
    q = (bt - torch.where(nc > 0, bc * nt / nc.clamp(min=1), 0.0))[score.argsort(descending=True)]
    return q, q.mean() - q[-1] * (len(q) + 1) / (2 * len(q))
--- tests
[0.9, 0.5, 0.1, 0.3], [True, False, True, False], [True, False, False, True]
[1, 2, 3], [False, True, True], [True, True, False]
[v / 40 for v in perm(40)], b(40), b(40)
[v / 100 for v in perm(100)], b(100), [j % 3 == 0 for j in range(100)]
=== Detect a Change With CUSUM | medium | Data Science, Time Series | cusum(x: array, mean: float, slack: float, limit: float) -> tuple(ints, array)
A machine should fill 500 grams, on average. A small shift can't be seen in a single package, but it adds up.

Keep two sums that begin with 0. For each value, one after the other:

```math
up \leftarrow \max(0, up + x - mean - slack)
\qquad
down \leftarrow \max(0, down + mean - slack - x)
```

If one of them is above `limit`, there is an alarm at this position: note it, and set both sums to 0. Return the positions of all alarms, and the larger of the two sums after each value, before it is set to 0.
--- notes
`slack` is usually half of the shift that you want to find. Smaller deviations are forgotten, since the sums can't go below 0. Compared with an alarm for single values, this one finds small and lasting shifts much sooner.
--- numpy
def cusum(x, mean, slack, limit):
    up, down, alarms, larger = 0.0, 0.0, [], []
    for i, value in enumerate(x):
        up = max(0, up + value - mean - slack)
        down = max(0, down + mean - slack - value)
        larger.append(max(up, down))
        if larger[-1] > limit:
            alarms.append(i)
            up = down = 0.0
    return alarms, larger
--- torch
def cusum(x, mean, slack, limit):
    # Without the reset, each sum is its running total minus the lowest total so far
    alarms, larger, start = [], torch.zeros(len(x)), 0
    while start < len(x):
        steps = torch.stack([x[start:] - mean - slack, mean - slack - x[start:]])
        totals = F.pad(steps.cumsum(1), (1, 0))
        sums = (totals - totals.cummin(1).values)[:, 1:].amax(0)
        over = (sums > limit).nonzero()
        end = start + int(over[0]) + 1 if len(over) else len(x)
        larger[start:end] = sums[:end - start]
        if len(over): alarms.append(end - 1)
        start = end
    return alarms, larger
--- tests
[1, 2, 3, 3, 0], 1.0, 0.5, 2.0
[5, 5, 4, 3, 2], 5.0, 0.0, 2.5
(np.array(n(60)) + np.array([0] * 30 + [1.5] * 30)).round(2).tolist(), 0.0, 0.5, 4.0
n(200), 0.1, 0.25, 3.0
=== Predict a Range With Quantile Loss | medium | Data Science, Machine Learning | quantile_loss(y: array, predicted: array, levels: array) -> tuple(array, array)
"Between 80 and 120, most likely 95" is more useful than "95". Train a model with one output for each quantile.

`predicted` has a row for each example and a column for each level in `levels`, such as 0.1, 0.5 and 0.9. The loss of a prediction `p` for the level `q` is `q · (y − p)` if `y ≥ p`, or else `(1 − q) · (p − y)`.

Return the mean loss of each level, and the share of examples for each level with `y ≤ p`.
--- notes
For `q = 0.9`, a prediction that is too low costs nine times as much as one that is too high. The cheapest prediction is then above 90 % of all values. The second result should be close to the levels, which is a quick check. For `q = 0.5` this is half of the absolute error, and its best prediction is the median.
--- numpy
def quantile_loss(y, predicted, levels):
    error = y[:, None] - predicted
    return np.maximum(levels * error, (levels - 1) * error).mean(axis=0), (error <= 0).mean(axis=0)
--- torch
def quantile_loss(y, predicted, levels):
    error = y[:, None] - predicted
    loss = levels * error + F.relu(-error)
    return loss.mean(0), (y[:, None] <= predicted).double().mean(0)
--- tests
[1, 2, 3], [[0, 2], [2, 2], [2, 4]], [0.1, 0.5]
[10], [[8, 10, 13]], [0.1, 0.5, 0.9]
n(30), n(30, 3), [0.05, 0.5, 0.95]
u(0, 50, 80), u(0, 50, 80, 5), [0.1, 0.25, 0.5, 0.75, 0.9]
=== Which Ad Gets the Credit? | hard | Data Science, Graph, Linear Algebra | attribution(paths: list, bought: bools, channels: int) -> array
A customer saw an ad on a website, then an email, then a video, and bought. How much did each of them contribute?

Each path has the numbers of the channels (from 0 to `channels − 1`) that a customer met, in order. Treat them as walks: each begins at the start, goes through its channels, and ends in "bought" or "lost". Count all steps, and compute from these the probability of each next place.

`p` is the probability of ending in "bought" when walking from the start by these probabilities. For each channel, compute the same after removing it: whoever would go there is lost. The removal effect of the channel is `1 − p_without / p`. Return the effects divided by their sum. Every channel occurs in a path, and somebody bought.
--- notes
With the matrix `Q` of the probabilities between the start and the channels, and the vector `b` of those of going straight to "bought", the chances `h` solve `h = Q h + b`: a linear system. Giving all credit to the last ad is simpler, but overrates ads that only reach people who had already decided.
--- numpy
def attribution(paths, bought, channels):
    counts = np.zeros((channels + 1, channels + 2))  # from the start or a channel to a channel, bought, lost
    for path, success in zip(paths, bought):
        places = [channels] + path
        for a, b in zip(places, path + [channels if success else channels + 1]):
            counts[a, b] += 1
    chances = counts / counts.sum(axis=1, keepdims=True)
    def success_rate(removed):
        q = np.zeros((channels + 1, channels + 1))
        q[:, :channels] = chances[:, :channels]
        if removed is not None: q[:, removed] = 0
        return np.linalg.solve(np.eye(channels + 1) - q, chances[:, channels])[channels]
    effects = np.array([1 - success_rate(c) / success_rate(None) for c in range(channels)])
    return effects / effects.sum()
--- torch
def attribution(paths, bought, channels):
    start, won, lost = channels, channels + 1, channels + 2
    table = torch.zeros(channels + 3, channels + 3)
    for path, success in zip(paths, bought.tolist()):
        way = torch.tensor([start, *path, won if success else lost])
        table.index_put_((way[:-1], way[1:]), torch.ones(len(way) - 1), accumulate=True)
    table[won, won] = table[lost, lost] = 1
    table = table / table.sum(1, keepdim=True)
    def success_rate(removed=None):
        t = table.clone()
        if removed is not None:
            t[removed] = 0
            t[removed, lost] = 1
        return torch.linalg.matrix_power(t, 2 ** 20)[start, won]
    effects = 1 - torch.stack([success_rate(c) for c in range(channels)]) / success_rate()
    return effects / effects.sum()
--- tests
[[0, 1], [0], [1]], [True, False, True], 2
[[0], [1, 0], [2], [0, 2]], [True, True, False, False], 3
[[int(v) for v in i(0, 4, 1 + j % 5)] for j in range(30)] + [[0], [1], [2], [3]], b(30) + [True, False, True, False], 4
[[int(v) for v in i(0, 7, 1 + j % 8)] for j in range(80)] + [[c] for c in range(7)], b(80) + [True] * 3 + [False] * 4, 7
=== How Unequal Is It? | easy | Data Science, Statistics | inequality(x: array) -> tuple(array, float)
Do a few customers bring in most of the money? Sort the amounts in ascending order. Return the share of the total that the first `i` of them have together, for `i = 1, …, n` (the Lorenz curve), and the Gini coefficient

```math
G = \frac{\sum_i \sum_j |x_i - x_j|}{2 n^2 \, \bar x}
```

No amount is negative, and at least one is above 0.
--- notes
The double sum isn't needed: with the sorted values, `G = Σ (2i − n − 1) · x_i / (n · Σ x)`, counting `i` from 1. If all have the same, `G` is 0. If one has everything, it is nearly 1.
--- numpy
def inequality(x):
    x, n = np.sort(x), len(x)
    curve = np.cumsum(x) / x.sum()
    return curve, ((2 * np.arange(1, n + 1) - n - 1) * x).sum() / (n * x.sum())
--- torch
def inequality(x):
    curve = x.sort().values.cumsum(0) / x.sum()
    return curve, (x[:, None] - x).abs().mean() / (2 * x.mean())
--- tests
[1, 3]
[5, 5, 5]
u(0, 100, 40)
(np.array(u(0, 1, 100)) ** 8).round(6).tolist()
