=== A Customer Stays Together | medium | ML Engineering, Greedy | group_folds(groups: list, k: int) -> list
Each row of a table belongs to a customer, and `groups[i]` is the customer of row `i`. If rows of the same customer are in training and in the test, the model recognizes the person, and the test looks better than it is.

Return the fold of each row, from 0 to `k - 1`. All rows of a customer are in the same fold, and folds should be about equally large:

1. Take the customers from the one with the most rows to the one with the fewest. If two have the same number, the smaller name comes first.
2. Put each into the fold that has the fewest rows so far. If several have the fewest, take the one with the lowest number.

There are at least `k` customers.
--- notes
Giving the largest groups out first is a simple rule that gets close to equal sizes: small groups at the end fill the gaps. `GroupKFold` in scikit-learn does the same.

Ask what is *new* when the model is used. A new customer? Then split by customer. A known customer on a new day? Then split by time. The same holds for several pictures of one patient, or several texts of one author.
--- numpy
def group_folds(groups, k):
    sizes = collections.Counter(groups)
    rows, fold_of = [0] * k, {}
    for group in sorted(sizes, key=lambda group: (-sizes[group], group)):
        fold = rows.index(min(rows))
        fold_of[group] = fold
        rows[fold] += sizes[group]
    return [fold_of[group] for group in groups]
--- check
def group_folds(groups, k):
    left, heap, result = sorted(set(groups)), [(0, fold) for fold in range(k)], [None] * len(groups)
    while left:
        group = max(left, key=lambda name: (groups.count(name), -left.index(name)))
        left.remove(group)
        size, fold = heapq.heappop(heap)
        members = [i for i, name in enumerate(groups) if name == group]
        for i in members: result[i] = fold
        heapq.heappush(heap, (size + len(members), fold))
    return result
--- expect
[0, 1, 0, 1, 0, 1]
[0, 1, 2, 0]
--- tests
["ann", "bob", "ann", "cleo", "ann", "bob"], 2
["d", "a", "b", "d"], 3
["x", "y"], 2
pick(["a", "b", "c", "d", "e", "f", "g"], 60), 3
["c" + str(int(v)) for v in np.abs(np.array(n(200)) * 9)], 5
=== Only Learn From the Past | medium | ML Engineering, Time Series | time_folds(times: list, horizon: int, folds: int, size: int) -> list
A model should say on a day whether something happens within the next `horizon` days. So the right answer to a row from day `t` is only known on day `t + horizon`.

Test the model as it will be used: several times, each time on a window of `size` days that comes after everything it has learned from. The windows lie directly one after the other, and the last one ends with the largest day in `times`. A window from `start` to `end` contains the days after `start`, up to and including `end`. For it, the model may learn from the rows whose answer was known on day `start` at the latest.

Return for each window, from the oldest to the newest, `[train, test]` with the positions of the rows, each in increasing order. `times` can be in any order.
--- notes
A random split lets the model learn from tomorrow to predict yesterday. It looks great, and fails on the first real day.

The `horizon` is the part that is often forgotten. A row from yesterday with the label "left within 30 days" can't have a label yet. Leaving out the rows just before the test is called a gap, a purge or an embargo. Several windows also tell whether a model is good in general or was lucky with one month.
--- numpy
def time_folds(times, horizon, folds, size):
    times, result = np.array(times), []
    for left in range(folds, 0, -1):
        start = times.max() - left * size
        train = np.flatnonzero(times + horizon <= start)
        test = np.flatnonzero((times > start) & (times <= start + size))
        result.append([train.tolist(), test.tolist()])
    return result
--- check
def time_folds(times, horizon, folds, size):
    last = max(times)
    result = [[[], []] for _ in range(folds)]
    for i, time in enumerate(times):
        age = (last - time) // size
        for fold in range(folds):
            if folds - 1 - fold == age: result[fold][1].append(i)
            if last - (folds - fold) * size - time >= horizon: result[fold][0].append(i)
    return result
--- expect
[[[0, 1, 2], [5, 6]], [[0, 1, 2, 3, 4], [7, 8]]]
[[[1], [0]]]
--- tests
[1, 2, 3, 4, 5, 6, 7, 8, 9], 2, 2, 2
[10, 1, 8], 3, 1, 2
[1, 2, 3], 5, 1, 1
i(0, 60, 40), 7, 3, 10
i(0, 30, 50), 0, 4, 5
=== What Was Known at That Time | medium | ML Engineering, Binary Search | point_in_time(events: list, features: list, max_age: int) -> list
To train a model, each event needs the features as they were when it happened, not as they are today.

Each event is `[key, time]`. Each feature is `[key, known_at, value]`, in any order, and no key has two values of the same moment. For each event, return the value with the same key and the latest `known_at` that isn't after `time`. Return `None` for an event without one, and also if the value was already older than `max_age` at that moment (`time - known_at > max_age`).

There can be many events, so don't go through all features for each of them.
--- notes
This is a *point-in-time join*, and the main job of a feature store. In pandas, it is `merge_asof`. Joining with the newest value instead gives the model a look at the future: "number of complaints" from today explains very well who left last month.

Use the time at which a value was **known**, not the time it is about. The revenue of Monday might arrive on Tuesday at noon.

`max_age` belongs there, too. If the job that computes a feature stopped three weeks ago, the online system will see nothing, and training should see the same.
--- numpy
def point_in_time(events, features, max_age):
    history = collections.defaultdict(list)
    for key, known_at, value in features: history[key].append((known_at, value))
    for values in history.values(): values.sort(key=lambda item: item[0])
    times = {key: [known_at for known_at, _ in values] for key, values in history.items()}
    result = []
    for key, time in events:
        i = np.searchsorted(times.get(key, []), time, side="right") - 1
        fits = i >= 0 and time - times[key][i] <= max_age
        result.append(history[key][i][1] if fits else None)
    return result
--- check
def point_in_time(events, features, max_age):
    result = []
    for key, time in events:
        usable = [(time - known, value) for name, known, value in features if name == key and 0 <= time - known <= max_age]
        result.append(min(usable, key=lambda item: item[0])[1] if usable else None)
    return result
--- expect
[1, 5, null]
["gold", null]
--- tests
[["ann", 10], ["ann", 20], ["bob", 5]], [["ann", 15, 5], ["ann", 8, 1], ["bob", 6, 9]], 100
[["a", 7], ["a", 30]], [["a", 7, "gold"]], 20
[["x", 1]], [], 5
[[pick(["a", "b", "c"], 1)[0], t] for t in i(0, 200, 40)], [[name, 4 * t + int(t % 3), t] for name in ["a", "b"] for t in perm(45)], 6
[["k" + str(t % 5), t] for t in i(0, 900, 300)], [["k" + str(t % 7), t, t * 2] for t in perm(900)], 50
=== Sums That Don't Count Themselves | medium | ML Engineering, Sliding Window | trailing_sums(events: list, window: int) -> list
"How much has this card paid in the last hour?" is a good feature to find fraud, if it doesn't contain the payment itself.

Each event is `[key, time, amount]`. For each, return the sum of the amounts of the same key with a time in `[time - window, time)`: from `time - window` up to, but without, `time`. So events of the same key at the same moment don't count either. Without any, the sum is 0. `events` can be in any order, and the answers belong in the same one.
--- notes
Sort each key by time. Then two positions only move forward: everything before the first is too old, and everything from the second on isn't in the past. The difference of two running sums is the answer.

Why leave out the same moment? When the card is checked, nobody knows yet what else happens in this millisecond. If training saw it and the live system doesn't, the feature has two meanings. This is *training-serving skew*.
--- numpy
def trailing_sums(events, window):
    places = collections.defaultdict(list)
    for i, (key, _, _) in enumerate(events): places[key].append(i)
    result = [0] * len(events)
    for rows in places.values():
        rows.sort(key=lambda i: events[i][1])
        times = np.array([events[i][1] for i in rows])
        sums = [0, *itertools.accumulate(events[i][2] for i in rows)]
        first = np.searchsorted(times, times - window, side="left")
        last = np.searchsorted(times, times, side="left")
        for i, a, b in zip(rows, first, last): result[i] = sums[b] - sums[a]
    return result
--- check
def trailing_sums(events, window):
    return [sum(amount for name, past, amount in events if name == key and time - window <= past < time) for key, time, _ in events]
--- expect
[0, 10, 30, 0]
[7, 0, 0]
--- tests
[["a", 0, 10], ["a", 5, 20], ["a", 10, 1], ["b", 10, 4]], 10
[["a", 9, 1], ["a", 3, 3], ["a", 3, 4]], 6
[["a", 1, 5]], 3
[[pick(["a", "b", "c"], 1)[0], t, t % 9 + 1] for t in i(0, 100, 50)], 12
[["k" + str(t % 4), t // 3, t % 11] for t in perm(300)], 20
=== A Category Nobody Has Seen | easy | ML Engineering, Hash Table | encode_categories(train: list, new: list, min_count: int) -> list
A model needs numbers, and the real world always has one more category than the training data.

Learn from `train`: each category that is there at least `min_count` times gets a number, the most frequent one 2, the next 3, and so on. If two are equally frequent, the one that comes first in the alphabet is first. All other categories from `train` are *rare* and share the number 1. Number 0 is for what was never seen.

Return the numbers of the categories in `new`. `None` stands for a missing value, and is a category like all others: its name is `"<missing>"`.
--- notes
Without a place for the unknown, the service crashes on the day when the shop opens in a new country. Without a place for the rare, a category with two rows gets a weight of its own, which is only noise.

If the model never sees number 0 in training, it has learned nothing about it. That is why many give the unknown and the rare the same number, or turn a few random categories into "unknown" during training.

Save this table together with the model. Another order of the numbers, and the model speaks another language.
--- numpy
def encode_categories(train, new, min_count):
    name = lambda value: "<missing>" if value is None else value
    counts = collections.Counter(map(name, train))
    frequent = sorted((value for value in counts if counts[value] >= min_count), key=lambda value: (-counts[value], value))
    numbers = {value: 1 for value in counts} | {value: i + 2 for i, value in enumerate(frequent)}
    return [numbers.get(name(value), 0) for value in new]
--- check
def encode_categories(train, new, min_count):
    train = ["<missing>" if value is None else value for value in train]
    result = []
    for value in new:
        value = "<missing>" if value is None else value
        count = train.count(value)
        better = {other for other in train if (-train.count(other), other) < (-count, value)}
        result.append(0 if count == 0 else 1 if count < min_count else 2 + len(better))
    return result
--- expect
[2, 3, 1, 0]
[2, 3]
--- tests
["de", "in", "in", "fr", "in", "de"], ["in", "de", "fr", "us"], 2
[None, "a", None], [None, "a"], 1
["a", "b"], ["a", "b", "c"], 5
pick(["a", "b", "c", "d", None, "e"], 30), ["e", "d", "c", "b", "a", None, "z"], 4
["w" + str(abs(int(v))) for v in np.array(n(150)) * 6], ["w" + str(j) for j in range(20)], 8
=== Two Ways to the Same Feature | medium | ML Engineering, Testing | parity_report(offline: dict, online: dict) -> list
Training computes features in the data warehouse, and the live service computes them again in its own code. Find out where they differ, and why.

Both dictionaries have the features of some rows: `offline[row][feature]` is a number or `None`. Compare the rows and features that are in both. Two values `a` (offline) and `b` (online) have one of these causes, and the first that fits counts:

1. none, if both are `None`, or `|a - b| <= 1e-6 * max(1, |a|, |b|)`
2. `"missing"`, if only one of them is `None`
3. `"unit"`, if neither is 0 and `b / a` is one of 10, 100, 1000, 60, 3600 or 1 divided by one of these. It may be off by a millionth of this number
4. `"rounding"`, if `|a - b| < 0.01 * max(|a|, |b|)`
5. `"other"`

Return a list for each feature that differs somewhere, sorted by name: `[feature, rows compared, rows that differ, most frequent cause]`. If several causes are equally frequent, take the one that comes first in the list above.
--- notes
A model with the wrong features doesn't crash. It is just worse, and nobody knows why. So log the features of some live requests, compute them again offline for the same moment, and compare.

The cause saves the most time. "Unit" means that somebody has seconds and somebody else minutes. "Missing" is often a join that lost a row, or another default. "Rounding" might not matter at all.

It is better not to have two ways: one definition for both, as in a feature store.
--- numpy
def parity_report(offline, online):
    causes = ["missing", "unit", "rounding", "other"]
    factors = [10, 100, 1000, 60, 3600]
    factors += [1 / factor for factor in factors]

    def cause(a, b):
        if a is None or b is None: return None if a is b else "missing"
        if abs(a - b) <= 1e-6 * max(1, abs(a), abs(b)): return None
        if a and b and any(abs(b / a - factor) <= 1e-6 * factor for factor in factors): return "unit"
        return "rounding" if abs(a - b) < 0.01 * max(abs(a), abs(b)) else "other"

    compared, found = collections.Counter(), collections.defaultdict(collections.Counter)
    for row in offline.keys() & online.keys():
        for feature in offline[row].keys() & online[row].keys():
            compared[feature] += 1
            if (why := cause(offline[row][feature], online[row][feature])): found[feature][why] += 1
    return [[feature, compared[feature], sum(whys.values()), max(causes, key=lambda why: whys[why])] for feature, whys in sorted(found.items())]
--- check
def parity_report(offline, online):
    features = sorted({name for row in offline.values() for name in row})
    report = []
    for name in features:
        pairs = [(row[name], online[key][name]) for key, row in offline.items() if name in row and name in online.get(key, {})]
        tally = {"missing": 0, "unit": 0, "rounding": 0, "other": 0}
        for a, b in pairs:
            if a is None and b is None: continue
            if (a is None) != (b is None): tally["missing"] += 1; continue
            size = max(abs(a), abs(b))
            if abs(a - b) <= 1e-6 * max(1, size): continue
            ratio = b / a if a and b else 0
            if ratio > 0 and any(abs(value - factor) <= 1e-6 * factor for factor in (10, 60, 100, 1000, 3600) for value in (ratio, 1 / ratio)): tally["unit"] += 1
            elif abs(a - b) < size / 100: tally["rounding"] += 1
            else: tally["other"] += 1
        if sum(tally.values()):
            most = max(tally.values())
            report.append([name, len(pairs), sum(tally.values()), next(why for why in tally if tally[why] == most)])
    return report
--- expect
[["minutes", 2, 2, "unit"]]
[["age", 2, 1, "missing"]]
--- tests
{"1": {"minutes": 2, "age": 30}, "2": {"minutes": 5, "age": 41}}, {"1": {"minutes": 120, "age": 30}, "2": {"minutes": 300, "age": 41}}
{"1": {"age": None}, "2": {"age": 7}, "3": {"age": 1}}, {"1": {"age": None}, "2": {"age": None}}
{"1": {"a": 1}}, {"2": {"a": 2}}
{str(r): {"x": r + 1, "y": r * 1.5 + 1, "z": 100 + r, "w": None if r % 3 == 0 else r} for r in range(20)}, {str(r): {"x": (r + 1) * (1000 if r % 2 else 1), "y": r * 1.5 + (1 if r % 5 else 4), "z": 100.2 + r, "w": r} for r in range(3, 23)}
{str(r): {"a": r, "b": r} for r in range(1, 9)}, {str(r): {"a": r if r > 4 else -r, "b": [r, r * 1.004, r / 60, None][r % 4]} for r in range(1, 9)}
=== The Recall You Can Afford | medium | ML Engineering, Statistics, Sorting | recall_at_precision(labels: list, scores: list, target: float) -> list
People check each payment that the model calls fraud, and they stop trusting it if it is wrong too often. So at least a share `target` of what it reports has to be right (precision). How much of the fraud does it find then (recall)?

The model reports everything with `score >= threshold`, and each score that exists can be the threshold. Return `[recall, threshold]` for the best recall among those thresholds whose precision is at least `target`. If several have the same recall, take the highest threshold. Return `[0, None]` if none is precise enough.

`labels` are 1 for fraud and 0 for the others, and at least one is 1.
--- notes
Sort by score and count the right ones from the top. Rows with the same score can't be separated, so only the last row of each tie is a possible threshold. Forgetting this is the typical mistake: the result then depends on the order of the rows.

Precision goes up and down along the way, and recall only up. So the best threshold isn't the first one that fails, but the last one that is good enough.

"Recall at 90% precision" says more to the people who work with the result than an AUC. But it comes from few rows at the top, so give it with an interval.
--- numpy
def recall_at_precision(labels, scores, target):
    labels, scores = np.array(labels), np.array(scores, dtype=float)
    order = np.argsort(-scores, kind="stable")
    labels, scores = labels[order], scores[order]
    ends = np.flatnonzero(np.append(scores[1:] != scores[:-1], True))
    found = np.cumsum(labels)[ends]
    good = np.flatnonzero(found >= target * (ends + 1) - 1e-12)
    if len(good) == 0 or found[good[-1]] == 0: return [0, None]
    best = good[np.argmax(found[good])]
    return [float(found[best] / labels.sum()), float(scores[ends[best]])]
--- check
def recall_at_precision(labels, scores, target):
    best = [0, None]
    for threshold in sorted(set(scores), reverse=True):
        reported = [label for label, score in zip(labels, scores) if score >= threshold]
        if sum(reported) / len(reported) >= target - 1e-12 and sum(reported) / sum(labels) > best[0]:
            best = [sum(reported) / sum(labels), float(threshold)]
    return best
--- expect
[0.66666667, 0.7]
[0, null]
--- tests
[1, 0, 1, 0, 1], [0.9, 0.8, 0.7, 0.6, 0.5], 0.65
[0, 1], [0.9, 0.9], 0.9
[1, 1, 0], [0.5, 0.5, 0.1], 1.0
[1 if v < 0.3 else 0 for v in u(0, 1, 60)], u(0, 1, 60), 0.4
[int(v > 0.4) for v in u(0, 1, 80)], [round(v, 1) for v in u(0, 1, 80)], 0.6
=== Where to Draw the Line | medium | ML Engineering, Sorting, Statistics | best_threshold(scores: list, is_fraud: list, amounts: list, check: float, annoyed: float) -> list
A score says how likely a payment is fraud. At which score does stopping it pay off?

All payments with `score >= threshold` are stopped. For each of these:

- somebody has to look at it, which costs `check`
- if it is honest, a customer is annoyed, which costs `annoyed` as well
- if it is fraud, its amount is saved

Return `[threshold, gain]` with the largest gain of all thresholds that are scores of a payment. If several have the same gain, take the highest threshold. If stopping never earns anything, return `[None, 0]`.
--- notes
Each payment adds or costs a fixed amount, no matter what happens to the others. So sort by score, add up from the top, and look for the highest point, only at the end of each tie.

The usual 0.5 is the right threshold only if both mistakes cost the same and the scores are real probabilities. Here, the amounts decide, too: a model that finds the few large cases can be worth more than one with a better F1.

Choose the threshold on data that wasn't used for training, and again after each new model. Its scores mean something else.
--- numpy
def best_threshold(scores, is_fraud, amounts, check, annoyed):
    order = sorted(range(len(scores)), key=lambda i: -scores[i])
    best, gain = [None, 0], 0
    for place, i in enumerate(order):
        gain += (amounts[i] if is_fraud[i] else -annoyed) - check
        is_end = place + 1 == len(order) or scores[order[place + 1]] != scores[i]
        if is_end and gain > best[1] + 1e-9: best = [scores[i], gain]
    return best
--- check
def best_threshold(scores, is_fraud, amounts, check, annoyed):
    best = [None, 0]
    for threshold in sorted(set(scores), reverse=True):
        stopped = np.array(scores) >= threshold
        fraud = np.array(is_fraud, dtype=bool)
        gain = np.array(amounts)[stopped & fraud].sum() - check * stopped.sum() - annoyed * (stopped & ~fraud).sum()
        if gain > best[1] + 1e-9: best = [threshold, float(gain)]
    return best
--- expect
[0.6, 125.0]
[null, 0]
--- tests
[0.9, 0.8, 0.6, 0.2], [1, 0, 1, 0], [100, 50, 60, 10], 5.0, 20.0
[0.9, 0.3], [0, 1], [10, 12], 4.0, 30.0
[0.5, 0.5, 0.5], [1, 0, 0], [50, 1, 1], 1.0, 10.0
u(0, 1, 50), [int(v < 0.3) for v in u(0, 1, 50)], i(1, 200, 50), 3.0, 25.0
[round(v, 1) for v in u(0, 1, 70)], [int(v < 0.5) for v in u(0, 1, 70)], i(1, 90, 70), 8.0, 12.0
=== Honest Again After Sampling | easy | ML Engineering, Probability | correct_probabilities(p: array, train_rate: float, real_rate: float) -> array
Only one visitor in a thousand clicks. To train faster, somebody threw away most of those who didn't, so that in the training data a share `train_rate` has clicked. Now the model says 40% where 0.1% would be right.

Its order is still fine, and the probabilities can be repaired. Turn each `p` into odds `p / (1 - p)`, and multiply them by

```math
\frac{real / (1 - real)}{train / (1 - train)}
```

Then turn the odds back into a probability. `p` can also be exactly 0 or 1, which stays what it is. Both rates are between 0 and 1.
--- notes
By Bayes' theorem, the odds after seeing the features are the odds before, times what the features say. Sampling changed only the odds before. So one factor repairs everything, and multiplying by `real / train` instead is a mistake that one only notices with large probabilities.

Without a division by zero: `p * factor / (p * factor + 1 - p)`.

This matters wherever the number itself is used, such as `probability of a click × price` in an auction for ads. For a mere order, it changes nothing.
--- numpy
def correct_probabilities(p, train_rate, real_rate):
    factor = real_rate / (1 - real_rate) * (1 - train_rate) / train_rate
    return p * factor / (p * factor + 1 - p)
--- torch
def correct_probabilities(p, train_rate, real_rate):
    shift = math.log(real_rate / (1 - real_rate)) - math.log(train_rate / (1 - train_rate))
    return torch.sigmoid(torch.logit(p) + shift)
--- expect
[0.1, 0.5]
[0, 1]
--- tests
[0.5, 0.9], 0.5, 0.1
[0, 1], 0.3, 0.01
[0.2, 0.4, 0.6], 0.4, 0.4
u(0, 1, 20), 0.5, 0.001
u(0, 1, 4, 5), 0.05, 0.6
=== Better, or Just Lucky? | medium | ML Engineering, Statistics, Backtracking | compare_runs(a: list, b: list) -> list
Two models were trained and tested on the same splits of the data. `a[i]` and `b[i]` are their scores on split `i`, and higher is better. Is the difference real?

If both were equally good, each difference `b[i] - a[i]` could just as well have had the other sign. So go through all `2^n` ways to choose the signs, and count those where the mean is at least as far from 0 as the one that was observed (with a tolerance of `1e-12`). Their share is the p-value.

Return `[mean difference, p, verdict]`. The verdict is `"better"` or `"worse"` for model `b` if `p <= 0.05`, and `"no difference"` otherwise. There are at most 12 splits.
--- notes
Comparing the same splits is the important part. A hard split is hard for both, and in the differences this falls out. Comparing the two averages with their separate spreads would hide small but reliable improvements.

With 4 splits, the smallest possible p is 2 of 16, or 0.125. So with five-fold cross-validation (0.0625), no result can ever reach 0.05 with this test! Repeat with more splits, or be modest.

Strictly speaking, the scores aren't independent, since the training data overlaps. So take a p just under 0.05 with a grain of salt, above all after trying 30 models.
--- numpy
def compare_runs(a, b):
    differences = np.array(b) - np.array(a)
    signs = np.array(list(itertools.product([1, -1], repeat=len(a))))
    means = np.abs(signs @ differences) / len(a)
    mean = differences.mean()
    p = float((means >= abs(mean) - 1e-12).mean())
    return [float(mean), p, "no difference" if p > 0.05 else "better" if mean > 0 else "worse"]
--- check
def compare_runs(a, b):
    differences = [y - x for x, y in zip(a, b)]
    total, n = sum(differences), len(differences)
    def count(i, so_far):
        if i == n: return abs(so_far) >= abs(total) - 1e-11
        return count(i + 1, so_far + differences[i]) + count(i + 1, so_far - differences[i])
    p = count(0, 0) / 2 ** n
    return [total / n, p, ["no difference", "better", "worse"][0 if p > 0.05 else 1 if total > 0 else 2]]
--- expect
[0.1, 0.25, "no difference"]
[1.0, 0.03125, "better"]
--- tests
[0.5, 0.6, 0.7], [0.6, 0.7, 0.8]
[0, 0, 0, 0, 0, 0], [1, 1, 1, 1, 1, 1]
[0.8, 0.8], [0.8, 0.8]
[0.91, 0.88, 0.93, 0.9, 0.87, 0.92, 0.9, 0.89], [0.89, 0.87, 0.9, 0.86, 0.86, 0.88, 0.89, 0.86]
u(0.7, 0.8, 10), u(0.7, 0.82, 10)
=== The Gate Before the Release | medium | ML Engineering, Testing | release_gate(live: list, new: list, segments: list, latencies: list, rules: dict) -> list
Nobody should have to decide on a Friday evening whether a new model is good enough. Write the check that does.

`live[i]` and `new[i]` are 1 if the model in use and the new one were right about example `i`, and 0 otherwise. `segments[i]` is the group it belongs to. `latencies` are the milliseconds that the new model took for some requests. Return all reasons to stop the release, in this order, or an empty list:

1. `"overall"`, if the accuracy drops by more than `rules["drop"]`
2. `"segment: <name>"` for each segment with at least `rules["min_rows"]` examples in which it drops by more than `rules["segment_drop"]`, sorted by name
3. `"latency"`, if the 95th percentile is above `rules["p95"]`. This is the smallest time within which at least 95% of the requests were done

Compare with a tolerance of `1e-9`, so that a drop of exactly the allowed size is fine.
--- notes
The average hides a lot. A model that is better for the 95% who write English and much worse for the rest passes the first check, and that is what the second one is for. Without `min_rows`, a group of three people would stop every release.

Give *all* reasons, not only the first one, or people repair them one after the other.

Two things belong into a real gate as well: a handful of examples that must never go wrong, and an interval around the drop, because with 200 examples a drop of 1% is noise.
--- numpy
def release_gate(live, new, segments, latencies, rules):
    drop = np.array(live, dtype=float) - np.array(new, dtype=float)
    names, reasons = np.array(segments), []
    if drop.mean() > rules["drop"] + 1e-9: reasons.append("overall")
    for name in sorted(set(segments)):
        rows = drop[names == name]
        if len(rows) >= rules["min_rows"] and rows.mean() > rules["segment_drop"] + 1e-9: reasons.append(f"segment: {name}")
    place = (95 * len(latencies) + 99) // 100 - 1
    if sorted(latencies)[place] > rules["p95"] + 1e-9: reasons.append("latency")
    return reasons
--- check
def release_gate(live, new, segments, latencies, rules):
    reasons = []
    if (sum(live) - sum(new)) / len(live) > rules["drop"] + 1e-9: reasons += ["overall"]
    groups = {}
    for a, b, name in zip(live, new, segments): groups.setdefault(name, []).append(a - b)
    reasons += ["segment: " + name for name in sorted(groups) if len(groups[name]) >= rules["min_rows"] and sum(groups[name]) > (rules["segment_drop"] + 1e-9) * len(groups[name])]
    p95 = min(time for time in latencies if 100 * sum(other <= time for other in latencies) >= 95 * len(latencies))
    return reasons + ["latency"] * (p95 > rules["p95"] + 1e-9)
--- expect
["segment: hi"]
["overall", "latency"]
--- tests
[1, 1, 0, 0, 1, 1], [1, 1, 1, 1, 0, 1], ["en", "en", "en", "en", "hi", "hi"], [20, 30], {"drop": 0.01, "segment_drop": 0.05, "min_rows": 2, "p95": 100}
[1, 1], [0, 1], ["a", "b"], [50, 300, 60], {"drop": 0.1, "segment_drop": 0.1, "min_rows": 30, "p95": 200}
[1, 0, 1, 1], [1, 0, 0, 1], ["a", "a", "a", "a"], [10] * 95 + [999] * 5, {"drop": 0.25, "segment_drop": 0.25, "min_rows": 1, "p95": 10}
[int(v < 0.85) for v in u(0, 1, 200)], [int(v < 0.8) for v in u(0, 1, 200)], pick(["web", "ios", "android", "tv"], 200), i(5, 120, 80), {"drop": 0.02, "segment_drop": 0.05, "min_rows": 40, "p95": 110}
[int(v < 0.9) for v in u(0, 1, 90)], [int(v < 0.9) for v in u(0, 1, 90)], pick(["a", "b", "c"], 90), i(5, 120, 21), {"drop": 0.0, "segment_drop": 0.03, "min_rows": 10, "p95": 117}
=== Where Does It Fail? | medium | ML Engineering, Hash Table | weak_slices(rows: list, is_wrong: list, min_rows: int, factor: float) -> list
The model is wrong in 8% of all cases. But where? Each row is a dictionary with what is known about a case, such as `{"device": "phone", "country": "IN"}`, and `is_wrong[i]` is 1 if the model was wrong about row `i`.

A **slice** is all rows with the same value of one field, or with the same values of two different fields. Find the slices with at least `min_rows` rows whose share of mistakes is at least `factor` times that of all rows (with a tolerance of `1e-9`).

Leave out a slice of two fields if one of its two single fields is already in the result: it says nothing new. Return `[name, rows, mistakes]` for each. The name is `"country=IN"` or `"country=IN & device=phone"`, with the fields in alphabetical order. Sort by mistakes, the most first, and then by name. At least one row is wrong.
--- notes
This is the most useful hour after the first training. "More data" is expensive, and "more pictures taken at night" is a task.

With many fields, some slice is always bad by chance. `min_rows` helps, and so does a look at the rows themselves. Before you act, check the slice on new data.

The mistakes, not the share, decide the order here: repairing 5% of a large group helps more people than repairing a whole tiny one.
--- numpy
def weak_slices(rows, is_wrong, min_rows, factor):
    total = collections.defaultdict(lambda: [0, 0])
    for row, wrong in zip(rows, is_wrong):
        fields = sorted(f"{field}={value}" for field, value in row.items())
        for size in (1, 2):
            for names in itertools.combinations(fields, size):
                total[names][0] += 1
                total[names][1] += wrong
    limit = factor * sum(is_wrong) / len(rows)
    weak = {names for names, (count, wrong) in total.items() if count >= min_rows and wrong / count >= limit - 1e-9}
    kept = [names for names in weak if len(names) == 1 or not any((name,) in weak for name in names)]
    return sorted(([" & ".join(names), *total[names]] for names in kept), key=lambda item: (-item[2], item[0]))
--- check
def weak_slices(rows, is_wrong, min_rows, factor):
    pairs = sorted({(field, row[field]) for row in rows for field in row})
    overall = sum(is_wrong) / len(rows)
    def look(*wanted):
        inside = [wrong for row, wrong in zip(rows, is_wrong) if all(row.get(field) == value for field, value in wanted)]
        bad = len(inside) >= max(1, min_rows) and sum(inside) >= (factor * overall - 1e-9) * len(inside)
        return [" & ".join(f"{field}={value}" for field, value in wanted), len(inside), sum(inside)] if bad else None
    singles = {pair: look(pair) for pair in pairs}
    result = [found for found in singles.values() if found]
    for i, one in enumerate(pairs):
        for two in pairs[i + 1:]:
            if one[0] != two[0] and not singles[one] and not singles[two] and (found := look(one, two)): result.append(found)
    return sorted(result, key=lambda item: (-item[2], item[0]))
--- expect
[["device=phone", 2, 2]]
[["a=1 & b=1", 2, 2]]
--- tests
[{"device": "phone"}, {"device": "phone"}, {"device": "web"}, {"device": "web"}], [1, 1, 0, 0], 2, 1.5
[{"a": 1, "b": 1}, {"a": 1, "b": 1}, {"a": 1, "b": 2}, {"a": 1, "b": 2}, {"a": 2, "b": 1}, {"a": 2, "b": 1}], [1, 1, 0, 0, 0, 0], 2, 2.0
[{"x": "q"}, {"x": "r"}], [1, 0], 5, 1.0
[{"lang": a, "device": d, "night": v} for a, d, v in zip(pick(["en", "hi", "de"], 80), pick(["phone", "web"], 80), i(0, 2, 80))], [int(v < 0.25) for v in u(0, 1, 80)], 6, 1.4
[{"a": a, "b": b_, "c": c} for a, b_, c in zip(i(0, 4, 200), i(0, 4, 200), i(0, 3, 200))], [int(v < 0.2) for v in u(0, 1, 200)], 8, 1.7
=== Too Good to Be a Feature | medium | ML Engineering, Statistics, Sorting | leaky_features(table: dict, labels: list, limit: float) -> list
The model is right in 99.7% of all cases, and somebody is already planning the party. Look for a feature that knows the answer.

`table` has the values of each feature, as numbers or `None`, and `labels` are 0 or 1, both of which occur. A feature is suspicious for one of two reasons:

- **Its values:** among the rows where it isn't `None`, its AUC is at least `limit` or at most `1 - limit`. The AUC is the share of pairs of a 1 and a 0 in which the 1 has the larger value, and a tie counts half. If one of the two labels is missing among these rows, the AUC is 0.5.
- **Its gaps:** the same with a new feature that is 1 where the value is `None`, and 0 elsewhere.

Return `[name, reason, AUC]` for each suspicious feature, sorted by name, with the reason `"value"` or `"gap"`. If both are suspicious, only return `"value"`.
--- notes
Typical leaks: "date of cancellation" when predicting who cancels, the department that only treats the ill, or an id that grows with time. The second check finds what the first doesn't: nobody looks at a column that is mostly empty, but it may be filled only *after* the thing that should be predicted.

One feature with an AUC of 0.99 is not always a leak. But ask one question: would this value, exactly like this, be there at the moment of the prediction?

Ranks make the AUC fast: the sum of the ranks of all 1s, minus the smallest it can be, divided by the number of pairs.
--- numpy
def leaky_features(table, labels, limit):
    def auc(values, truth):
        ones, zeros = truth.sum(), len(truth) - truth.sum()
        if ones == 0 or zeros == 0: return 0.5
        ordered = np.sort(values)
        ranks = (np.searchsorted(ordered, values, side="left") + np.searchsorted(ordered, values, side="right") + 1) / 2
        return float((ranks[truth == 1].sum() - ones * (ones + 1) / 2) / (ones * zeros))

    truth, result = np.array(labels), []
    for name in sorted(table):
        gap = np.array([value is None for value in table[name]])
        values = np.array([0 if value is None else value for value in table[name]], dtype=float)
        for reason, score in (("value", auc(values[~gap], truth[~gap])), ("gap", auc(gap.astype(float), truth))):
            if score >= limit - 1e-9 or score <= 1 - limit + 1e-9:
                result.append([name, reason, score])
                break
    return result
--- check
def leaky_features(table, labels, limit):
    def auc(pairs):
        ones, zeros = [v for v, label in pairs if label], [v for v, label in pairs if not label]
        if not ones or not zeros: return 0.5
        return sum(1 if a > b else 0.5 if a == b else 0 for a in ones for b in zeros) / (len(ones) * len(zeros))
    result = []
    for name, values in sorted(table.items()):
        by_value = auc([(v, label) for v, label in zip(values, labels) if v is not None])
        by_gap = auc([(int(v is None), label) for v, label in zip(values, labels)])
        suspicious = [[name, reason, score] for reason, score in (("value", by_value), ("gap", by_gap)) if max(score, 1 - score) >= limit - 1e-9]
        result += suspicious[:1]
    return result
--- expect
[["cancelled_on", "gap", 0.0]]
[["id", "value", 1.0]]
--- tests
{"age": [30, 41, 35, 29], "cancelled_on": [7, 8, None, None]}, [1, 1, 0, 0], 0.95
{"id": [1, 2, 3, 4], "x": [1, 1, 1, 1]}, [0, 0, 1, 1], 0.99
{"a": [None, None, None]}, [0, 1, 1], 0.9
{"a": u(0, 1, 40), "b": [j + (20 if j % 3 == 0 else 0) for j in range(40)], "c": [None if j % 3 == 0 else 1 for j in range(40)], "d": [-1 if j % 3 == 0 else j for j in range(40)]}, [int(j % 3 == 0) for j in range(40)], 0.9
{"f" + str(j): i(0, 5, 30) for j in range(6)}, [int(v < 0.5) for v in u(0, 1, 30)], 0.6
=== An Alarm Nobody Learns to Ignore | hard | ML Engineering, Statistics, Simulation | drift_alerts(reference: dict, days: list, min_gap: float, patience: int) -> list
200 features are compared with the training data every day, and every day some of them look different by chance. After a week, nobody reads the messages. Build an alarm that only rings if it matters.

`reference[name]` has the values of a feature in training, and `days[d]` those of day `d`, as a dictionary of the features that arrived on this day. Compare them by the **gap** of Kolmogorov and Smirnov: the largest difference, over all `x`, between the shares of values that are at most `x`.

A feature is *off* on a day if its gap is larger than `min_gap` **and** larger than

```math
\sqrt{-\tfrac{1}{2} \ln \tfrac{0.025}{k}} \cdot \sqrt{\frac{n + m}{n \, m}}
```

with `n` values in training, `m` on this day, and `k` features that arrived on this day.

Report a feature when it has been off for `patience` days in a row, and then not again until it was fine for a day. Days on which a feature didn't arrive change nothing for it. Return the names for each day, sorted.
--- notes
Three filters, for three kinds of false alarm:

- The **formula** is for chance. It gets stricter with more features (the Bonferroni correction), or with 200 tests at 5%, ten would fail on every normal day.
- **`min_gap`** is for what is real but doesn't matter. With a million rows, a difference of 0.2% is "significant".
- **`patience`** is for a single strange day, such as a holiday.

To find the gap, only look at values that exist, since the shares change nowhere else. A feature that doesn't arrive at all deserves an alarm of its own.

Changed inputs don't have to hurt the model, and a model can get worse with the same inputs. So measure its quality too, as soon as the truth is known.
--- numpy
def drift_alerts(reference, days, min_gap, patience):
    known, streak, result = {name: np.sort(values) for name, values in reference.items()}, collections.Counter(), []
    for day in days:
        alerts = []
        for name, values in day.items():
            a, b = known[name], np.sort(values)
            points = np.concatenate([a, b])
            gap = np.abs(np.searchsorted(a, points, side="right") / len(a) - np.searchsorted(b, points, side="right") / len(b)).max()
            limit = math.sqrt(-0.5 * math.log(0.025 / len(day))) * math.sqrt((len(a) + len(b)) / (len(a) * len(b)))
            streak[name] = streak[name] + 1 if gap > max(min_gap, limit) else 0
            if streak[name] == patience: alerts.append(name)
        result.append(sorted(alerts))
    return result
--- check
def drift_alerts(reference, days, min_gap, patience):
    share = lambda values, x: sum(value <= x for value in values) / len(values)
    off = {name: [] for name in reference}
    result = [[] for _ in days]
    for d, day in enumerate(days):
        for name, values in day.items():
            old = reference[name]
            gap = max(abs(share(old, x) - share(values, x)) for x in {*old, *values})
            limit = (math.log(len(day) / 0.025) / 2 * (1 / len(old) + 1 / len(values))) ** 0.5
            off[name].append(gap > min_gap and gap > limit)
            last = off[name][-patience:]
            if len(last) == patience and all(last) and not (len(off[name]) > patience and off[name][-patience - 1]): result[d].append(name)
    return [sorted(names) for names in result]
--- expect
[[], ["a"], []]
[[], []]
--- tests
{"a": list(range(20))}, [{"a": list(range(50, 70))}] * 3, 0.1, 2
{"a": [1, 2, 3], "b": [1, 2, 3]}, [{"a": [9, 9]}, {"b": [7]}], 0.1, 1
{"x": list(range(30))}, [{"x": list(range(30, 60))}, {}, {"x": list(range(30, 60))}, {"x": list(range(30))}, {"x": list(range(40, 70))}, {"x": list(range(40, 70))}], 0.2, 2
{"a": n(60), "b": n(60), "c": u(0, 1, 60)}, [{"a": n(50), "b": (np.array(n(50)) + d / 2).round(2).tolist(), "c": u(0, 1 + d / 3, 50)} for d in range(7)], 0.15, 2
{"f" + str(j): i(0, 9, 80) for j in range(5)}, [{"f" + str(j): i(0, 9 + (j * d) % 7, 60) for j in range(5) if (j + d) % 4} for d in range(10)], 0.1, 1
=== One Incident, Not Twenty | easy | ML Engineering, Intervals | group_alarms(alarms: list, gap: int) -> list
Within ten minutes, the same problem sets off 20 alarms, and 20 phones ring. Turn them into incidents.

Each alarm is `[minute, service]`, in any order. Alarms belong to the same incident if each follows the one before by at most `gap` minutes, no matter from which service. Return `[first minute, last minute, services]` for each incident, from the earliest to the latest. The services are sorted, and each is there once.
--- notes
Sort by time, and start a new incident whenever the pause is too long. The gap is measured from the *last* alarm, not from the first, so an incident can last for hours.

One message for each incident, with all services that take part, says more than 20 messages: if the database is among them, start there.
--- numpy
def group_alarms(alarms, gap):
    incidents = []
    for minute, service in sorted(alarms):
        if incidents and minute - incidents[-1][1] <= gap:
            incidents[-1][1] = minute
            incidents[-1][2].add(service)
        else:
            incidents.append([minute, minute, {service}])
    return [[first, last, sorted(services)] for first, last, services in incidents]
--- check
def group_alarms(alarms, gap):
    minutes = sorted({minute for minute, _ in alarms})
    starts = [minute for i, minute in enumerate(minutes) if i == 0 or minute - minutes[i - 1] > gap]
    result = []
    for start, end in zip(starts, starts[1:] + [math.inf]):
        inside = [alarm for alarm in alarms if start <= alarm[0] < end]
        result.append([start, max(alarm[0] for alarm in inside), sorted({alarm[1] for alarm in inside})])
    return result
--- expect
[[1, 8, ["api", "db"]], [20, 20, ["api"]]]
[]
--- tests
[[1, "db"], [4, "api"], [20, "api"], [8, "api"]], 5
[], 3
[[5, "a"], [5, "b"], [6, "a"]], 0
[[m, pick(["api", "db", "web"], 1)[0]] for m in i(0, 300, 40)], 6
[[m, "s" + str(m % 5)] for m in i(0, 900, 120)], 8
=== A Registry That Can Go Back | medium | ML Engineering, Design, Stack | run_registry(actions: list) -> list
A model registry knows which version is in use, and how to get back when it turns out to be a bad idea at 3 in the morning. Play through a list of actions and return the answer to each:

- `["register", files, score]` saves a new version, trained with this list of files. Versions are numbered from 1. The answer is the number.
- `["promote", version]` puts a version into use, if it exists and none is in use, or if its score is higher than that of the one in use. The answer is `True` or `False`. Promoting the one that is in use is `False`.
- `["rollback"]` goes back to the version that was in use before, whatever its score is. The one that is left behind is blocked, and can't be promoted again. The answer is the version that is in use now, or `None` if there was no earlier one, and then nothing changes.
- `["current"]` answers with the version in use, or `None`.
- `["trained_with", file]` answers with all versions that were trained with this file, in increasing order.
--- notes
The versions in use are a stack: promoting puts one on top, and going back takes it off. It has to be quick and boring, without training anything again, which only works if the old version is still there, with its settings and its features.

`trained_with` is for the day on which somebody finds out that `orders-march.csv` was wrong, or that a person wants their data deleted. Without this link from data to models, the answer is "probably all of them".

Why block a version? Otherwise the nightly job sees its good score, and puts it into use again.
--- numpy
def run_registry(actions):
    versions, stack, blocked, answers = [], [], set(), []
    for name, *args in actions:
        if name == "register":
            versions.append((set(args[0]), args[1]))
            answer = len(versions)
        elif name == "promote":
            version = args[0]
            answer = 1 <= version <= len(versions) and version not in blocked and (not stack or versions[version - 1][1] > versions[stack[-1] - 1][1])
            if answer: stack.append(version)
        elif name == "rollback":
            answer = None
            if len(stack) > 1:
                blocked.add(stack.pop())
                answer = stack[-1]
        elif name == "current":
            answer = stack[-1] if stack else None
        else:
            answer = [i + 1 for i, (files, _) in enumerate(versions) if args[0] in files]
        answers.append(answer)
    return answers
--- check
def run_registry(actions):
    files, scores, current, before, bad, out = {}, {}, None, {}, [], []
    for action in actions:
        kind = action[0]
        if kind == "register":
            number = len(files) + 1
            files[number], scores[number] = action[1], action[2]
            out.append(number)
        elif kind == "promote":
            number = action[1]
            if number in scores and number not in bad and (current is None or scores[number] > scores[current]):
                before[number], current = current, number
                out.append(True)
            else: out.append(False)
        elif kind == "rollback":
            if current is None or before[current] is None: out.append(None)
            else:
                bad.append(current)
                current = before[current]
                out.append(current)
        elif kind == "current": out.append(current)
        else: out.append([number for number in files if action[1] in files[number]])
    return out
--- expect
[1, 2, true, true, 1, false, 1]
[null, false, null, 1, [1], []]
--- tests
[["register", ["a"], 0.8], ["register", ["a", "b"], 0.9], ["promote", 1], ["promote", 2], ["rollback"], ["promote", 2], ["current"]]
[["rollback"], ["promote", 3], ["current"], ["register", ["march"], 0.5], ["trained_with", "march"], ["trained_with", "april"]]
[["register", [], 0.5], ["promote", 1], ["rollback"], ["current"], ["promote", 1]]
[["register", ["f" + str(j % 3), "f" + str(j % 4)], j % 7 + j / 100] for j in range(12)] + [["promote", v] for v in [1, 3, 2, 5, 13, 0, 7, 12, 6]] + [["rollback"], ["current"], ["rollback"], ["promote", 7], ["promote", 12], ["trained_with", "f1"], ["rollback"], ["rollback"], ["rollback"], ["current"]]
[["register", [pick(["x", "y", "z"], 1)[0]], v] if j < 15 else ["promote", 1 + j % 16] if j % 3 else ["rollback"] for j, v in enumerate(u(0, 1, 60))] + [["current"], ["trained_with", "x"]]
=== A Shadow Nobody Sees | easy | ML Engineering, Statistics | shadow_report(live: list, shadow: list, limit: float) -> list
Before a new model answers anybody, let it run along as a shadow: it gets each real request, but only the old model's answer goes to the user.

`live` has the predictions of the model in use and `shadow` those of the new one for the same requests, in the same order. A prediction of the shadow is `None` if it crashed or took too long. Return `[failed, bias, disagree, worst]`:

- **failed:** the share of requests for which the shadow has no prediction
- **bias:** the mean of `shadow - live`, over the requests where it has one
- **disagree:** the share of those requests where the two differ by more than `limit`
- **worst:** the position of the request with the largest difference in either direction, the first one if there are several

If the shadow never had a prediction, the last three are `None`.
--- notes
A shadow finds what no test data shows: real requests with strange values, real load, and features that are computed differently online. And if it crashes, nobody notices. For that, it must not make the user wait, so call it after the answer is sent, or next to it with a time limit.

What it can't tell is whether users like the new answers better. They have never seen them. That takes an A/B test.

The worst case is there so that somebody looks at a real example. It explains more than an average.
--- numpy
def shadow_report(live, shadow, limit):
    places = [i for i, value in enumerate(shadow) if value is not None]
    failed = 1 - len(places) / len(live)
    if not places: return [failed, None, None, None]
    difference = np.array([shadow[i] - live[i] for i in places], dtype=float)
    return [failed, float(difference.mean()), float((np.abs(difference) > limit).mean()), places[int(np.argmax(np.abs(difference)))]]
--- check
def shadow_report(live, shadow, limit):
    pairs = [(b - a, i) for i, (a, b) in enumerate(zip(live, shadow)) if b is not None]
    count = len(pairs)
    largest = max((abs(d) for d, _ in pairs), default=0)
    return [
        sum(value is None for value in shadow) / len(shadow),
        sum(d for d, _ in pairs) / count if count else None,
        sum(abs(d) > limit for d, _ in pairs) / count if count else None,
        next((i for d, i in pairs if abs(d) == largest), None),
    ]
--- expect
[0.25, 1.0, 0.33333333, 3]
[1.0, null, null, null]
--- tests
[10, 20, 30, 40], [10, None, 30, 43], 1.0
[1, 2], [None, None], 0.5
[5, 5, 5], [4, 6, 5], 0.0
u(0, 1, 50), [None if j % 9 == 4 else v for j, v in enumerate(u(0, 1, 50))], 0.4
i(0, 100, 30), i(0, 100, 30), 25.0
=== One User, One Version | easy | ML Engineering, Hash Table | gets_new_version(users: list, experiment: str, share: int) -> list
Show the new model to `share` percent of the users. Who sees it must not change with each visit, and nobody wants to save a list with a million names.

For a user, compute `zlib.crc32` of the text `"<experiment>:<user>"` in UTF-8, and take it modulo 100. Those with a number below `share` get the new version. Return `True` or `False` for each user.
--- notes
The number of a user never changes, so everybody always sees the same. When the share grows from 5 to 20, those who had the new version keep it, as their number is still below.

The name of the experiment belongs in there. Otherwise, the same 5% of people would be the first to get *every* new thing, and two experiments at the same time couldn't be told apart.

Python's own `hash` doesn't work here: for texts, it is different in each process. Two servers would disagree about the same user.
--- numpy
def gets_new_version(users, experiment, share):
    import zlib
    return [zlib.crc32(f"{experiment}:{user}".encode()) % 100 < share for user in users]
--- check
def gets_new_version(users, experiment, share):
    table = []
    for byte in range(256):
        for _ in range(8): byte = byte >> 1 ^ (0xEDB88320 if byte & 1 else 0)
        table.append(byte)
    def checksum(text):
        value = 0xFFFFFFFF
        for byte in text.encode(): value = value >> 8 ^ table[(value ^ byte) & 255]
        return value ^ 0xFFFFFFFF
    return [checksum(experiment + ":" + user) % 100 in range(share) for user in users]
--- tests
["ann", "bob", "cleo", "dan"], "new-ranking", 50
["ann", "bob", "cleo", "dan"], "new-ranking", 80
["ann", "bob"], "x", 0
["ann", "bob", "zoë"], "x", 100
["user" + str(j) for j in range(60)], "search-v2", 20
["user" + str(j) for j in range(60)], "search-v3", 20
=== More Traffic, Step by Step | medium | ML Engineering, Simulation | roll_out(steps: list, checks: list, max_ratio: float, min_requests: int) -> list
A new version first gets 1% of the traffic, then 5%, and so on. Write the program that decides when to go on and when to stop.

`steps` are the shares, such as `[1, 5, 25, 100]`, and it starts with the first. Then `checks` arrive one after another: `[old_requests, old_errors, new_requests, new_errors]`, counted since the last check. Add up the numbers of the current step, and then decide:

1. If the new version has fewer than `min_requests` at this step, wait.
2. If its error rate is more than `max_ratio` times that of the old one, or more than `max_ratio` times 0.001 if the old one's is lower than that, stop the release: the share is 0 from now on, whatever comes.
3. Otherwise go to the next step, and start counting from zero. At the last step, stay there and keep counting.

Return the share after each check. The old version always has requests.
--- notes
This is a *canary release*. Most bad versions show it with 1% of the traffic, and then 99% of the users never notice.

Compare with the old version *at the same time*, not with yesterday. If the database is slow, both have errors, and the new one isn't to blame.

Without the lowest rate of 0.001, an old version with no errors at all would stop the new one at its first. Without `min_requests`, one error among three requests would.

For models, errors aren't enough: they answer nonsense with status 200. So also compare how their predictions are spread, and the clicks or purchases.
--- numpy
def roll_out(steps, checks, max_ratio, min_requests):
    step, counts, shares, stopped = 0, np.zeros(4), [], False
    for check in checks:
        if not stopped:
            counts += check
            old_requests, old_errors, new_requests, new_errors = counts
            if new_requests >= min_requests:
                allowed = max_ratio * max(old_errors / old_requests, 0.001)
                if new_errors / max(new_requests, 1) > allowed + 1e-12: stopped = True
                elif step + 1 < len(steps): step, counts = step + 1, np.zeros(4)
        shares.append(0 if stopped else steps[step])
    return shares
--- check
def roll_out(steps, checks, max_ratio, min_requests):
    def after(rest, left, seen):
        if not rest: return []
        seen = seen + [rest[0]]
        sums = [sum(column) for column in zip(*seen)]
        if sums[2] < min_requests: return [left[0]] + after(rest[1:], left, seen)
        rate = sums[3] / sums[2] if sums[2] else 0
        if rate > max_ratio * max(sums[1] / sums[0], 1 / 1000) + 1e-12: return [0] * len(rest)
        if len(left) > 1: return [left[1]] + after(rest[1:], left[1:], [])
        return [left[0]] + after(rest[1:], left, seen)
    return after(checks, steps, [])
--- expect
[5, 5, 100]
[0, 0]
--- tests
[1, 5, 100], [[9900, 99, 100, 1], [500, 5, 30, 0], [900, 9, 70, 1]], 2.0, 100
[1, 100], [[1000, 0, 50, 1], [1000, 0, 50, 0]], 2.0, 10
[10], [[100, 1, 10, 0], [100, 1, 10, 9]], 3.0, 15
[1, 5, 25, 50, 100], [[int(a), int(a * 0.02), int(c), int(c * 0.02)] for a, c in zip(i(500, 900, 12), i(20, 200, 12))], 1.5, 120
[1, 2, 5, 10, 20, 50, 100], [[800, int(e), int(c), int(f)] for e, c, f in zip(i(0, 30, 14), i(10, 90, 14), i(0, 4, 14))], 2.0, 60
=== Wait a Moment for More | medium | ML Engineering, Simulation, Queue | dynamic_batches(arrivals: list, max_size: int, max_wait: int, base: int, each: int) -> list
A graphics card needs almost as long for one picture as for eight. So it pays to let a request wait a little, in case others come.

`arrivals` are the milliseconds at which requests arrive, in increasing order. They are served in this order by one card. It starts the next batch as soon as it is free and one of these is true:

- `max_size` requests are waiting
- the oldest one has been waiting for `max_wait`
- there is nobody left to wait for, because all requests have arrived, including the last one

The batch has the oldest requests, at most `max_size`, among those that have arrived by this moment, including exactly at it. It takes `base + each * size` milliseconds. Return `[start, size]` for each batch.
--- notes
For each batch, the moment is the later of two: when the card is free, and when waiting ends. Waiting ends with the arrival of request number `max_size`, with the patience for the oldest, or with the last arrival of all, whichever is first.

Under load, the card is never free early, so batches fill up by themselves and `max_wait` doesn't matter. It only costs time when there is little to do. That is why a few milliseconds are enough.

Language models do it differently, since their answers are of different lengths: a new request joins a running batch at the next word. See "Continuous Batching".
--- numpy
def dynamic_batches(arrivals, max_size, max_wait, base, each):
    batches, first, free = [], 0, 0
    while first < len(arrivals):
        full = arrivals[first + max_size - 1] if first + max_size <= len(arrivals) else math.inf
        start = max(free, min(full, arrivals[first] + max_wait, arrivals[-1]))
        arrived = int(np.searchsorted(arrivals, start, side="right"))
        size = min(max_size, arrived - first)
        batches.append([start, size])
        free = start + base + each * size
        first += size
    return batches
--- check
def dynamic_batches(arrivals, max_size, max_wait, base, each):
    batches, waiting, left, free, now = [], [], list(arrivals), 0, 0
    while waiting or left:
        while left and left[0] <= now: waiting.append(left.pop(0))
        if waiting and now >= free and (len(waiting) >= max_size or now - waiting[0] >= max_wait or not left):
            size = min(max_size, len(waiting))
            batches.append([now, size])
            waiting, free = waiting[size:], now + base + each * size
        now += 1
    return batches
--- expect
[[3, 3], [25, 1]]
[[10, 1], [20, 1]]
--- tests
[0, 1, 3, 25], 3, 10, 5, 1
[0, 20], 8, 10, 2, 1
[5, 5, 5, 5, 5], 2, 100, 4, 3
sorted(i(0, 300, 40)), 4, 12, 9, 2
sorted(i(0, 100, 60)), 8, 5, 10, 1
=== Long Next to Long | medium | ML Engineering, Dynamic Programming, Sorting | least_padding(lengths: list, max_batch: int, max_cells: int) -> list
Texts of different lengths become one rectangle: all are filled up to the longest one of the batch. What is filled costs time, and teaches nothing.

Put texts with these lengths into batches. A batch has at most `max_batch` texts, and at most `max_cells` cells, which are its number of texts times its longest length. Each text fits on its own. Return `[cells in all batches, number of batches]` for the smallest possible number of cells, and among those ways the one with the fewest batches.
--- notes
Sort by length first. If two batches mix long and short texts, swapping them so that one has the long ones never costs more. So only neighbors share a batch, and the question is where to cut: `best[i]` is the least for the first `i` texts, and the last batch has the texts from `j` to `i`.

Python compares lists from left to right, so adding up `[cells, batches]` also decides between equal ways.

In training, always having similar lengths in a batch is a little too orderly. Common practice is to mix, take some thousand texts, sort only these, cut them into batches, and mix the batches.
--- numpy
def least_padding(lengths, max_batch, max_cells):
    lengths = sorted(lengths)
    best = [(0, 0)]
    for end in range(1, len(lengths) + 1):
        options = []
        for size in range(1, min(max_batch, end) + 1):
            cells = size * lengths[end - 1]
            if cells > max_cells: break
            options.append((best[end - size][0] + cells, best[end - size][1] + 1))
        best.append(min(options))
    return list(best[-1])
--- check
def least_padding(lengths, max_batch, max_cells):
    lengths = tuple(sorted(lengths, reverse=True))
    @functools.lru_cache(None)
    def solve(i):
        if i == len(lengths): return (0, 0)
        ways = []
        for j in range(i + 1, min(len(lengths), i + max_batch) + 1):
            if (j - i) * lengths[i] <= max_cells:
                cells, batches = solve(j)
                ways.append((cells + (j - i) * lengths[i], batches + 1))
        return min(ways)
    return list(solve(0))
--- expect
[24, 2]
[15, 1]
--- tests
[2, 10, 2, 10], 2, 100
[5, 5, 5], 8, 20
[7], 1, 7
i(1, 40, 30), 4, 100
i(1, 9, 100), 16, 64
=== The Model Answers Too Late | easy | ML Engineering, Simulation | answer_in_time(reads: dict, needed: list, model_ms: int, budget: int) -> list
A shop has 80 milliseconds to decide about a payment, and then takes whatever is there. `reads` has for each feature how many milliseconds loading it takes, or `None` if its service is down. All loads start together at 0.

- The model can start when all features in `needed` are there, and takes `model_ms`. If it is done after at most `budget` milliseconds, its answer counts.
- Features that aren't needed are nice to have: they are used if they are there when the model starts.
- If the model can't be done in time, a simple rule answers, and gives up at once if a needed feature is down. Otherwise, it answers at the last moment at which the model could still have been started.

Return `[who, when, features]` with `"model"` or `"rule"`, the millisecond of the answer, and the sorted names of the features that the model used. For the rule, this list is empty. `needed` can be empty, and `model_ms` is never larger than `budget`.
--- notes
Loading at the same time makes the wait as long as the *slowest* load, not as long as all of them together.

The rule doesn't wait until the budget is used up. Once it is too late to start the model, waiting changes nothing any more. And a load that nobody waits for has to be canceled, or under stress the work piles up.

Decide before the launch which answer is given without the model. "Let small payments pass, and check large ones by hand" is a product decision, not one of the code.
--- numpy
def answer_in_time(reads, needed, model_ms, budget):
    times = [reads[name] for name in needed]
    if None in times: return ["rule", 0, []]
    start = max(times, default=0)
    if start + model_ms > budget: return ["rule", budget - model_ms, []]
    return ["model", start + model_ms, sorted(name for name, time in reads.items() if time is not None and time <= start)]
--- check
def answer_in_time(reads, needed, model_ms, budget):
    if any(reads[name] is None for name in needed): return ["rule", 0, []]
    for now in range(budget - model_ms + 1):
        there = [name for name in sorted(reads) if reads[name] is not None and reads[name] <= now]
        if set(needed) <= set(there): return ["model", now + model_ms, there]
    return ["rule", now, []]
--- expect
["model", 50, ["card", "user"]]
["rule", 60, []]
--- tests
{"user": 10, "card": 30, "history": 70}, ["user", "card"], 20, 80
{"user": 10, "card": 65}, ["user", "card"], 20, 80
{"user": None, "card": 5}, ["user"], 20, 80
{"user": None, "card": 0, "x": 3}, [], 20, 80
{"a": 60, "b": None, "c": 60, "d": 61}, ["a"], 20, 80
=== How Many Machines? | easy | ML Engineering, Math | machines_needed(users: int, per_day: float, peak: float, seconds: float, workers: int, full: float, spare: int) -> int
"We have 3 million users. What do we need?" Work it out.

- Each user makes `per_day` requests a day. In the busiest hour, there are `peak` times as many per second as on average.
- A request keeps one worker busy for `seconds`, and a machine has `workers` of them.
- Plan them to be busy only for a share `full` of the time, or queues get long.
- At least one machine is needed for the traffic, and `spare` more, in case some fail.

Return the number of machines. Before rounding up, subtract `1e-9`, so that 4.0000000001 is still 4.
--- notes
Requests per second, times the seconds each takes, is the number of requests in progress at the same time. This is *Little's law*, and it is all you need: busy workers = rate × time.

Why not plan with 100%? Requests don't come evenly. At 90%, the wait is already about nine times as long as the work itself, and it explodes from there. 60 to 70% is usual.

In an interview, say the numbers that you assume, round generously, and check the order of magnitude: 3 million users with 10 requests each are 350 per second, not 30,000.
--- numpy
def machines_needed(users, per_day, peak, seconds, workers, full, spare):
    busy = users * per_day / 86400 * peak * seconds
    return max(1, math.ceil(busy / (workers * full) - 1e-9)) + spare
--- check
def machines_needed(users, per_day, peak, seconds, workers, full, spare):
    at_peak = users * per_day * peak / (24 * 60 * 60)
    one_can_do = workers * full / seconds
    low, high = 1, 10 ** 9
    while low < high:
        middle = (low + high) // 2
        if at_peak / one_can_do <= middle + 1e-9: high = middle
        else: low = middle + 1
    return low + spare
--- expect
13
2
--- tests
3000000, 10.0, 3.0, 0.05, 8, 0.6, 2
100, 1.0, 2.0, 0.1, 4, 0.5, 1
86400, 1.0, 4.0, 1.0, 1, 1.0, 0
50000000, 4.5, 2.5, 0.2, 16, 0.7, 3
1200000, 33.0, 5.0, 0.012, 2, 0.65, 1
=== The Budget for Errors | medium | ML Engineering, Sliding Window | should_page(minutes: list, target: float, long: int, short: int, burn: float) -> list
"99.9% of all requests work" allows one error in a thousand. Errors use up this budget, and the question is how fast. At a **burn rate** of 1, the budget lasts exactly for the time it was made for. At 14.4, a budget for 30 days is gone after two.

Each minute has `[requests, errors]`. The burn rate of some minutes is their share of errors, divided by the allowed share `1 - target`. Without any requests, it is 0.

For each minute, say whether to wake somebody up: `True` if the burn rate is at least `burn` in the last `long` minutes **and** in the last `short` minutes, both including this one (with a tolerance of `1e-9`). At the beginning, take the minutes that exist.
--- notes
Each of the two windows alone is a bad alarm. The long one makes sure that it matters: two bad minutes don't wake anybody. But it also keeps ringing for an hour after everything is fine. The short one ends the alarm as soon as the errors stop.

Running sums make each window one subtraction.

Alarms about the budget are about what users notice. "The CPU is at 95%" isn't: maybe it just does its work.
--- numpy
def should_page(minutes, target, long, short, burn):
    sums = np.vstack([[0, 0], np.cumsum(np.array(minutes, dtype=float), axis=0)])
    ends = np.arange(1, len(minutes) + 1)

    def is_fast(size):
        requests, errors = (sums[ends] - sums[np.maximum(ends - size, 0)]).T
        share = np.divide(errors, requests, out=np.zeros(len(ends)), where=requests > 0)
        return share / (1 - target) >= burn - 1e-9

    return (is_fast(long) & is_fast(short)).tolist()
--- check
def should_page(minutes, target, long, short, burn):
    result = []
    for end in range(1, len(minutes) + 1):
        rates = []
        for size in (long, short):
            part = minutes[max(0, end - size):end]
            requests = sum(minute[0] for minute in part)
            rates.append(sum(minute[1] for minute in part) / requests / (1 - target) if requests else 0)
        result.append(min(rates) >= burn - 1e-9)
    return result
--- expect
[false, true, false]
[false, false]
--- tests
[[100, 0], [100, 50], [100, 0]], 0.99, 3, 1, 10.0
[[0, 0], [0, 0]], 0.9, 5, 2, 1.0
[[10, 1]], 0.9, 60, 5, 1.0
[[int(a), int(a * (0.3 if 12 < j < 30 else 0.005))] for j, a in enumerate(i(50, 400, 60))], 0.99, 20, 4, 6.0
[[int(a), int(c)] for a, c in zip(i(0, 30, 80), i(0, 2, 80))] , 0.95, 12, 3, 1.0
=== Each Worker Gets a Part | easy | ML Engineering, Distributed Training | worker_batches(order: list, workers: int, rank: int, batch: int, drop_last: bool) -> list
Four graphics cards train the same model together, and each should see other rows. `order` has the rows of this epoch, mixed in the same way on all of them.

If the number of rows isn't divisible by `workers`, every worker must still have equally many, or the others would wait for it forever. So fill up `order` with rows from its beginning, again and again if needed, until it is divisible. Then each worker takes every `workers`-th row, beginning with its number `rank`, and cuts its rows into batches of size `batch`. With `drop_last`, a last batch that isn't full is left out.

Return the batches of worker `rank`.
--- notes
This is what `DistributedSampler` and `DataLoader` do in PyTorch. After each batch, the cards exchange their gradients, and nobody goes on before all have sent theirs. One worker with one batch less, and the whole training stands still without an error message.

All have to mix in the same way, so the seed is `seed + epoch`, and the same everywhere. Forgetting `set_epoch` is a popular mistake: then every epoch has the same order.

For the test, filling up is a problem, because some rows count twice. So count each row once there, or test on one card.
--- numpy
def worker_batches(order, workers, rank, batch, drop_last):
    length = -(-len(order) // workers) * workers
    mine = np.resize(order, length)[rank::workers].tolist()
    batches = [mine[i:i + batch] for i in range(0, len(mine), batch)]
    return batches[:-1] if drop_last and len(batches[-1]) < batch else batches
--- check
def worker_batches(order, workers, rank, batch, drop_last):
    rows, place = [], rank
    while place // workers * workers < len(order):
        rows.append(order[place % len(order)])
        place += workers
    batches = []
    for row in rows:
        if not batches or len(batches[-1]) == batch: batches.append([])
        batches[-1].append(row)
    return [part for part in batches if len(part) == batch or not drop_last]
--- expect
[[3, 4], [5]]
[[9]]
--- tests
[3, 1, 4, 1, 5], 2, 0, 2, False
[7, 8, 9], 4, 2, 1, True
[1], 3, 2, 2, False
perm(50), 4, 3, 5, True
perm(41), 6, 5, 3, False
=== How Often to Save? | medium | ML Engineering, Simulation | training_time(steps: int, step_s: int, save_every: int, save_s: int, crashes: list, restart_s: int) -> list
A training runs for three weeks, and machines fail. After a crash, it goes on from the last checkpoint. Saving often costs time, and saving rarely costs more when something breaks.

The training has `steps` steps of `step_s` seconds. After every `save_every` steps it saves, which takes `save_s`, but not after the last step, when it is done. `crashes` are seconds since the beginning, in increasing order. What is running at this moment is lost, and a step or a checkpoint that ends exactly then is complete. Then it takes `restart_s` until it goes on with the step after the last complete checkpoint, or from the beginning. A crash during a restart makes it start again with the full `restart_s`. Crashes after the end don't count.

Return `[seconds until the end, steps that were done more than once]`. A step counts each time it is done again, and steps that weren't completed don't count.
--- notes
Go from crash to crash: see how much is complete by then, and start again from the last checkpoint.

How often is best? If saving takes `s` seconds and there is a crash every `m` seconds on average, the best pause between two checkpoints is about the square root of `2 · s · m` (Young's formula). With one minute to save and a crash a day, that is every 53 minutes.

Write a checkpoint to another place first and rename it at the end. A crash while saving would otherwise leave half a file, and destroy the last good one. And save more than the weights: the optimizer, the position in the data and the state of the random numbers.
--- numpy
def training_time(steps, step_s, save_every, save_s, crashes, restart_s):
    time, saved, completed = 0, 0, 0
    crashes = collections.deque(crashes)
    while True:
        done = saved
        while True:
            is_late = lambda: crashes and time > crashes[0]
            time += step_s
            if is_late(): break
            done += 1
            completed += 1
            if done == steps: return [time, completed - steps]
            if done % save_every == 0:
                time += save_s
                if is_late(): break
                saved = done
        time = crashes.popleft() + restart_s
        while crashes and crashes[0] < time: time = crashes.popleft() + restart_s
--- check
def training_time(steps, step_s, save_every, save_s, crashes, restart_s):
    begin, saved, extra = 0, 0, 0
    block = save_every * step_s + save_s
    for crash in [*crashes, math.inf]:
        if crash < begin:
            begin = crash + restart_s
            continue
        left = steps - saved
        end = begin + left * step_s + (left - 1) // save_every * save_s
        if end <= crash: return [end, extra]
        blocks, rest = divmod(crash - begin, block)
        extra += min(rest // step_s, save_every)
        saved += blocks * save_every
        begin = crash + restart_s
--- expect
[11, 0]
[22, 1]
--- tests
5, 2, 3, 1, [], 10
5, 2, 3, 1, [10], 8
4, 5, 10, 3, [7, 9], 4
200, 7, 20, 30, [300, 310, 900, 1500, 9000], 60
1000, 3, 25, 11, sorted(i(0, 5000, 9)), 40
=== Does It Fit on the Card? | easy | ML Engineering, Math | training_memory(parameters: float, weight_bytes: int, optimizer_states: int, state_bytes: int, trained: float, activations: float, card: float) -> list
Before you rent graphics cards, work out whether the model fits. All sizes are in GB (`10^9` bytes), and `parameters` are in billions, so a billion parameters with 2 bytes each are 2 GB.

- The weights need `weight_bytes` for each parameter.
- Only a share `trained` of the parameters is trained. With LoRA, this is less than 1%. Each of these has a gradient with `weight_bytes`, and `optimizer_states` numbers with `state_bytes` each. Adam has two.
- `activations` is what the calculations in between need, for the whole batch.

Return `[GB in total, number of cards]` with memory `card` each. All of it can be split evenly, but on each card only 90% can be used. Before rounding up, subtract `1e-9`.
--- notes
A model with 7 billion parameters in 16 bits has 14 GB, which fits on a card with 24. Training all of it with Adam in 32 bits needs 14 + 14 + 56 = 84 GB, and the activations come on top. So "I can run it" says little about "I can train it".

What helps, in this order: train fewer parameters (LoRA), smaller batches with gradients added up, checkpoints of activations, optimizer states in 8 bits, and only then more cards. Frozen weights can also have 4 bits, which is QLoRA.

Splitting evenly is what ZeRO and FSDP do for weights, gradients and optimizer states.
--- numpy
def training_memory(parameters, weight_bytes, optimizer_states, state_bytes, trained, activations, card):
    for_training = trained * (weight_bytes + optimizer_states * state_bytes)
    total = parameters * (weight_bytes + for_training) + activations
    return [total, math.ceil(total / (0.9 * card) - 1e-9)]
--- check
def training_memory(parameters, weight_bytes, optimizer_states, state_bytes, trained, activations, card):
    learning = parameters * trained
    parts = [parameters * weight_bytes, learning * weight_bytes] + [learning * state_bytes] * optimizer_states + [activations]
    cards = 1
    while sum(parts) > cards * card * 9 / 10 + 1e-7: cards += 1
    return [sum(parts), cards]
--- expect
[90.0, 5]
[15.1, 1]
--- tests
7.0, 2, 2, 4, 1.0, 6.0, 24.0
7.0, 2, 2, 4, 0.01, 0.4, 24.0
1.0, 4, 0, 4, 0.0, 0.5, 5.0
70.0, 2, 2, 4, 1.0, 60.0, 80.0
13.0, 2, 1, 4, 0.5, 11.5, 16.0
=== Clicks at the Top Say Less | medium | ML Engineering, Recommender Systems, Statistics | true_interest(log: list, looked_at: list, clip: float) -> list
Whatever is at the top gets clicks, because it is at the top. A model that learns from these clicks learns its own order, and keeps it forever.

Each entry of `log` is `[item, position, clicked]`, for one item that was shown to one person. `looked_at[position]` is the probability that somebody even looks at this position. So count a click with the weight `1 / looked_at[position]`, but at most `clip`, and divide the sum of the weights by how often the item was shown.

Return `[item, estimate]` for each item, sorted by name.
--- notes
If 1 of 10 people looks at position 8, then each click there stands for ten that would have come at the top. Weighting by one over the probability (*inverse propensity scoring*) makes the estimate right on average. It doesn't have to be at most 1 for a single item.

Without `clip`, a single lucky click at position 50 counts as much as a hundred at the top. Cutting the weights makes the result a little wrong, and much steadier. This trade of bias against variance is always there.

Where does `looked_at` come from? From a small share of the traffic in which the order is random, or in which two neighbors are swapped.
--- numpy
def true_interest(log, looked_at, clip):
    shown, clicks = collections.Counter(), collections.Counter()
    for item, position, clicked in log:
        shown[item] += 1
        if clicked: clicks[item] += min(clip, 1 / looked_at[position])
    return [[item, clicks[item] / shown[item]] for item in sorted(shown)]
--- check
def true_interest(log, looked_at, clip):
    weight = np.minimum(1 / np.array(looked_at), clip)
    result = []
    for item in sorted({entry[0] for entry in log}):
        rows = np.array([[position, clicked] for name, position, clicked in log if name == item])
        result.append([item, float((weight[rows[:, 0]] * rows[:, 1]).mean())])
    return result
--- expect
[["a", 0.5], ["b", 2.0]]
[["x", 3.0]]
--- tests
[["a", 0, 1], ["a", 0, 0], ["b", 1, 1], ["b", 1, 0]], [1.0, 0.25], 10.0
[["x", 0, 1]], [0.1], 3.0
[["a", 2, 0]], [1.0, 0.5, 0.2], 5.0
[[name, p, int(c < 0.3)] for name, p, c in zip(pick(["a", "b", "c", "d"], 80), i(0, 5, 80), u(0, 1, 80))], [1.0, 0.6, 0.4, 0.2, 0.05], 8.0
[["i" + str(v % 9), v % 6, int(v % 4 == 0)] for v in perm(200)], [0.9, 0.7, 0.5, 0.3, 0.2, 0.1], 100.0
=== From Thousands to Ten | medium | ML Engineering, Recommender Systems, Greedy | final_list(scores: list, seller: list, blocked: list, k: int, most: int, fresh: list) -> list
The model has scored thousands of items. What the user sees still has to follow the rules of the shop. Build the list of `k` items, whose numbers are their positions in `scores`:

1. Go from the highest score to the lowest, and with the same score from the lower number to the higher. Skip what is in `blocked`, such as items that were bought already.
2. Take at most `most` items from the same `seller[i]`.
3. If there are fewer than `k` at the end, fill up with the items that were skipped because of their seller, in the same order as before.
4. If none of the chosen items is in `fresh`, replace the last one by the best item from `fresh` that isn't blocked, no matter who sells it. If there is none, leave the list as it is.

Return the numbers, in order.
--- notes
Nearly every recommender has these stages: fast models find some hundreds of candidates among millions, a large one scores them, and rules like these come last. The rules aren't a weakness of the model. It looks at each item alone and can't know that ten similar phones make a bad page.

The place for something new is *exploration*. An item that is never shown gets no clicks, and without clicks the model never finds out that it is good.

Apply the rules in the test, too. Otherwise, you measure a list that nobody will ever see.
--- numpy
def final_list(scores, seller, blocked, k, most, fresh):
    blocked, fresh = set(blocked), set(fresh)
    order = [int(i) for i in np.argsort(-np.array(scores, dtype=float), kind="stable") if int(i) not in blocked]
    chosen, skipped, count = [], [], collections.Counter()
    for i in order:
        if len(chosen) == k: break
        if count[seller[i]] < most:
            chosen.append(i)
            count[seller[i]] += 1
        else:
            skipped.append(i)
    chosen += skipped[:k - len(chosen)]
    if chosen and not fresh & set(chosen):
        best = next((i for i in order if i in fresh), None)
        if best is not None: chosen[-1] = best
    return chosen
--- check
def final_list(scores, seller, blocked, k, most, fresh):
    order = sorted(set(range(len(scores))) - set(blocked), key=lambda i: (-scores[i], i))
    nth = lambda i: [j for j in order if seller[j] == seller[i]].index(i)
    result = ([i for i in order if nth(i) < most] + [i for i in order if nth(i) >= most])[:k]
    new = [i for i in order if i in fresh]
    if result and new and not any(i in new for i in result): result = result[:-1] + new[:1]
    return result
--- expect
[0, 1, 3]
[2, 1]
--- tests
[0.9, 0.8, 0.7, 0.6], ["a", "b", "a", "c"], [], 3, 1, [1]
[0.9, 0.5, 0.8], ["a", "a", "a"], [0], 2, 1, []
[1, 2, 3], ["a", "b", "c"], [], 2, 5, [0]
u(0, 1, 60), pick(["a", "b", "c", "d"], 60), perm(60)[:15], 10, 2, perm(60)[:4]
i(0, 9, 80), ["s" + str(v) for v in i(0, 25, 80)], perm(80)[:30], 12, 1, perm(80)[:2]
=== Rules That Vote | medium | ML Engineering, Probability | vote_labels(votes: ints, trust: array, prior: float) -> array
Nobody has time to label 100,000 mails. But experts can write rules, such as "has the word lottery: spam". Each is often wrong, and together they aren't bad.

`votes[i, j]` is what rule `j` says about mail `i`: 1 for spam, -1 for no spam, and 0 if it says nothing. `trust[j]` is the probability that rule `j` is right when it speaks, and `prior` the share of spam in all mails. If the rules make their mistakes independently, the log-odds add up:

```math
\ln \frac{prior}{1 - prior} + \sum_j votes_{ij} \ln \frac{trust_j}{1 - trust_j}
```

Return the probability of spam for each mail: the sigmoid of this sum.
--- notes
A rule that is right in half of the cases has the weight 0, and one that is mostly wrong has a negative one: its vote counts for the opposite. Counting votes equally would throw this away.

This is *weak supervision*, known from Snorkel. A normal model is then trained on these probabilities. It learns more than the rules know, because it also sees the words that no rule mentions.

The weak point is "independently". Three rules about the same word are one opinion, counted three times. And the trust of a rule has to come from somewhere: a few hundred mails labelled by hand, or how often the rules agree with each other.
--- numpy
def vote_labels(votes, trust, prior):
    odds = np.log(prior / (1 - prior)) + votes @ np.log(trust / (1 - trust))
    return 1 / (1 + np.exp(-odds))
--- torch
def vote_labels(votes, trust, prior):
    right = torch.where(votes == 1, trust, torch.where(votes == -1, 1 - trust, torch.ones_like(trust))).prod(1) * prior
    wrong = torch.where(votes == 1, 1 - trust, torch.where(votes == -1, trust, torch.ones_like(trust))).prod(1) * (1 - prior)
    return right / (right + wrong)
--- expect
[0.9, 0.5]
[0.2]
--- tests
[[1, 0], [1, -1]], [0.9, 0.9], 0.5
[[0, 0, 0]], [0.6, 0.7, 0.8], 0.2
[[1, 1], [-1, -1], [1, -1]], [0.5, 0.3], 0.5
i(-1, 2, 12, 4), u(0.55, 0.95, 4), 0.1
i(-1, 2, 20, 6), u(0.3, 0.9, 6), 0.4
=== Ask About What Confuses You | easy | ML Engineering, Sorting | next_to_label(probabilities: array, groups: list, n: int, per_group: int) -> list
Labels cost money, so only ask for those that teach the model something. `probabilities[i, c]` is how likely the model thinks it is that example `i` has class `c`.

The **margin** of an example is its highest probability minus the second highest. A small one means that the model can't decide. Choose up to `n` examples with the smallest margins, but at most `per_group` with the same `groups[i]`, because ten almost equal pictures teach no more than one. If two have the same margin, the lower number is first. Margins count as the same if they are equal after rounding to 9 digits.

Return the numbers of the examples, in the order in which they were chosen.
--- notes
This is *active learning*. With the same number of labels, it often gets as good as random examples with twice as many, above all when one class is rare.

Two warnings. First, the chosen examples are no fair sample any more, so never use them to test the model. Take random ones for that. Second, a model only doubts what it knows: it can be very sure and wrong about something it has never seen. So always add some random examples, too.
--- numpy
def next_to_label(probabilities, groups, n, per_group):
    ordered = np.sort(probabilities, axis=1)
    margins = np.round(ordered[:, -1] - ordered[:, -2], 9)
    chosen, count = [], collections.Counter()
    for i in np.argsort(margins, kind="stable").tolist():
        if len(chosen) < n and count[groups[i]] < per_group:
            chosen.append(i)
            count[groups[i]] += 1
    return chosen
--- check
def next_to_label(probabilities, groups, n, per_group):
    def margin(row):
        first, second = heapq.nlargest(2, row.tolist())
        return round(first - second, 9)
    order = sorted((margin(row), i) for i, row in enumerate(probabilities))
    chosen = []
    while order and len(chosen) < n:
        _, i = order.pop(0)
        if sum(groups[j] == groups[i] for j in chosen) < per_group: chosen.append(i)
    return chosen
--- expect
[1, 2]
[2, 0]
--- tests
[[0.9, 0.1], [0.5, 0.5], [0.6, 0.4]], ["a", "b", "c"], 2, 1
[[0.6, 0.4, 0.0], [0.6, 0.3, 0.1], [0.4, 0.3, 0.3]], ["x", "x", "y"], 3, 1
[[1, 0], [0, 1]], ["a", "a"], 5, 5
prob(40, 3), pick(["a", "b", "c", "d", "e"], 40), 12, 3
prob(60, 5), ["v" + str(j // 4) for j in range(60)], 20, 1
=== What If We Had Shown Something Else? | hard | ML Engineering, Reinforcement Learning, Statistics | evaluate_policy(log: list, policy: dict, clip: float) -> list
A shop has shown banners by chance for a month. Would a new way to choose them have earned more? Find out without showing anything to anybody.

Each entry of `log` is `[context, action, probability, reward]`: in this context, the old system chose this banner with this probability, and it earned this much. `policy[context]` has the probability of each banner in the new way. A banner that is missing there is never shown.

The weight of an entry is the probability of its banner in the new way, divided by the one in the log, but at most `clip`. Return three numbers:

1. **IPS:** the mean of `weight * reward` over all entries
2. **SNIPS:** the sum of `weight * reward`, divided by the sum of the weights, or 0 if this is 0
3. **Effective entries:** the square of the sum of the weights, divided by the sum of their squares, or 0 if this is 0
--- notes
The log contains what the new way would have done, only with other frequencies. The weights turn these into the right ones: what the new way would show twice as often counts twice. This is *off-policy evaluation*.

IPS is right on average (without `clip`), and jumps around a lot. SNIPS divides by the weights that there really were instead of the number of entries, which takes much of the jumping away for a little bias.

The third number is the most honest one. If 100,000 entries are only worth 40, the new way is too different from the old one, and no formula helps.

All of this needs an old system with some chance in it, and its probability in the log. Write it down from the first day. It can't be added later.
--- numpy
def evaluate_policy(log, policy, clip):
    weights = np.array([min(clip, policy.get(context, {}).get(action, 0) / probability) for context, action, probability, _ in log])
    rewards = np.array([entry[3] for entry in log], dtype=float)
    total = weights.sum()
    if total == 0: return [0.0, 0.0, 0.0]
    earned = (weights * rewards).sum()
    return [float(earned / len(log)), float(earned / total), float(total ** 2 / (weights ** 2).sum())]
--- check
def evaluate_policy(log, policy, clip):
    earned = total = squares = 0.0
    for context, action, probability, reward in log:
        if context not in policy or action not in policy[context]: continue
        weight = policy[context][action] / probability
        if weight > clip: weight = clip
        earned += weight * reward
        total += weight
        squares += weight * weight
    return [earned / len(log), earned / total if total else 0.0, total * total / squares if squares else 0.0]
--- expect
[2.0, 2.0, 1.0]
[0, 0, 0]
--- tests
[["web", "a", 0.5, 1], ["web", "b", 0.5, 2]], {"web": {"b": 1.0}}, 10.0
[["web", "a", 0.5, 1]], {"app": {"a": 1.0}}, 10.0
[["x", "a", 0.1, 5], ["x", "b", 0.9, 1]], {"x": {"a": 0.9, "b": 0.1}}, 4.0
[[c, a, [0.5, 0.3, 0.2]["abc".index(a)], r] for c, a, r in zip(pick(["web", "app"], 60), pick(["a", "b", "c"], 60), i(0, 5, 60))], {"web": {"a": 0.1, "b": 0.1, "c": 0.8}, "app": {"a": 1.0}}, 100.0
[["u" + str(j % 4), "b" + str(v), 0.25, j % 3] for j, v in enumerate(i(0, 4, 90))], {"u0": {"b0": 1.0}, "u1": {"b1": 0.5, "b2": 0.5}, "u2": {"b" + str(v): 0.25 for v in range(4)}}, 3.0
