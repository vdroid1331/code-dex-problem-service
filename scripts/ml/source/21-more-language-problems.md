=== Learn a Word From Its Neighbors | medium | Natural Language Processing, Backpropagation | cbow_step(inside: array, outside: array, context: ints, word: int, rate: float) -> tuple(float, array, array)
Word2Vec has two forms. This one, CBOW, hides a word and guesses it from its neighbors. Row `w` of `inside` is the vector of word `w` as a neighbor, and row `w` of `outside` its vector as the hidden word.

1. `h` is the mean of the rows of `inside` for the words in `context`. A word that is there twice counts twice.
2. The scores of all words are `outside · h`, and the loss is the cross-entropy with `word` as the right answer.
3. Compute the gradients of the loss for both matrices, and subtract them, multiplied by `rate`.

Return the loss before the step, and the new `inside` and `outside`.
--- paper
[Efficient Estimation of Word Representations in Vector Space](https://arxiv.org/abs/1301.3781) (2013)
--- notes
With `e` as the softmax minus 1 at the right word, the gradient for `outside` is the outer product of `e` and `h`, and that for `h` is `e · outside`. Each neighbor gets its share of the latter, so use `np.add.at` for repeated ones. CBOW is faster than the other form, skip-gram, but learns rare words less well, since their vectors are mixed into a mean.
--- numpy
def cbow_step(inside, outside, context, word, rate):
    h = inside[context].mean(axis=0)
    z = outside @ h
    e = np.exp(z - z.max())
    e /= e.sum()
    loss = -np.log(e[word])
    e[word] -= 1
    new = inside.copy()
    np.add.at(new, context, -rate * (e @ outside) / len(context))
    return loss, new, outside - rate * np.outer(e, h)
--- torch
def cbow_step(inside, outside, context, word, rate):
    inside, outside = inside.clone().requires_grad_(), outside.clone().requires_grad_()
    loss = F.cross_entropy(outside @ inside[context].mean(0), torch.tensor(word))
    a, b = torch.autograd.grad(loss, (inside, outside))
    return loss.detach(), (inside - rate * a).detach(), (outside - rate * b).detach()
--- tests
[[1, 0], [0, 1], [1, 1]], [[1, 0], [0, 1], [0, 0]], [0, 1], 2, 0.5
[[1], [2]], [[1], [-1]], [0, 0], 1, 0.1
n(8, 4), n(8, 4), [1, 5, 1, 7], 3, 0.2
n(20, 6), n(20, 6), i(0, 20, 6), 11, 1.0
=== Softmax in a Tree | medium | Natural Language Processing, Binary Tree, Math | tree_softmax(h: array, nodes: array) -> array
A softmax over a million words is slow. Put the words at the leaves of a binary tree instead, and find a word with some twenty yes-or-no decisions.

For `V` words, the inner nodes have the numbers 1 to `V − 1`, where node 1 is the root and row `i − 1` of `nodes` is the vector of node `i`. The children of node `i` are `2i`, on the left, and `2i + 1`, on the right. Word `w`, counted from 0, is the leaf with the number `V + w`.

At node `i`, the probability of going left is `σ(h · vector of i)`, with the sigmoid `σ`, and otherwise one goes right. The probability of a word is the product along its way from the root. Return the probabilities of all words. `V` is one more than the number of rows, and at least 2.
--- paper
[Hierarchical Probabilistic Neural Network Language Model](https://proceedings.mlr.press/r5/morin05a.html) (2005)
--- notes
All probabilities add up to 1 without ever computing a sum over all words, because both sides of each node do. In training, only the nodes on the way to the right word are needed. Word2Vec builds the tree with Huffman's code, so frequent words have short ways. Computing all of them, as here, is no faster than a softmax.
--- numpy
def tree_softmax(h, nodes):
    size = len(nodes) + 1
    p = np.ones(2 * size)
    left = 1 / (1 + np.exp(-nodes @ h))
    for i in range(1, size):
        p[2 * i], p[2 * i + 1] = p[i] * left[i - 1], p[i] * (1 - left[i - 1])
    return p[size:]
--- torch
def tree_softmax(h, nodes):
    size, result = len(nodes) + 1, []
    for w in range(size):
        leaf, total = size + w, torch.zeros(())
        while leaf > 1:
            sign = 1 if leaf % 2 == 0 else -1
            leaf //= 2
            total = total + F.logsigmoid(sign * (nodes[leaf - 1] @ h))
        result.append(total.exp())
    return torch.stack(result)
--- tests
[1, 0], [[0, 1], [1, 0], [-1, 0]]
[2], [[1], [-1]]
n(5), n(10, 5)
n(8), n(31, 8)
[0.5], [[1]]
=== Mix the Layers of a Language Model | easy | Natural Language Processing, Transfer Learning | mix_layers(layers: array, scores: array, scale: float, normalize: bool) -> array
The lower layers of a language model know more about grammar, and the upper ones more about meaning. ELMo lets each task choose its own mix. `layers` has the shape `(layers, words, size)`.

The weights of the layers are the softmax of `scores`. If `normalize` is true, first bring each layer to a mean of 0 and a variance of 1, over all its numbers together: subtract the mean, and divide by the square root of the variance plus `1e-12`. Return the sum of the layers with these weights, times `scale`.
--- paper
[Deep contextualized word representations](https://arxiv.org/abs/1802.05365) (2018)
--- notes
The task only learns one number for each layer and the scale, so a few examples are enough. This was one of the first models whose vectors depend on the sentence, so "bank" has a different one near "river". Taking the last layer of a large model as the vector of a text is often not the best choice, for the same reason.
--- numpy
def mix_layers(layers, scores, scale, normalize):
    w = np.exp(scores - scores.max())
    if normalize:
        layers = layers - layers.mean(axis=(1, 2), keepdims=True)
        layers = layers / np.sqrt((layers ** 2).mean(axis=(1, 2), keepdims=True) + 1e-12)
    return scale * np.tensordot(w / w.sum(), layers, axes=1)
--- torch
def mix_layers(layers, scores, scale, normalize):
    if normalize: layers = F.layer_norm(layers, layers.shape[1:], eps=1e-12)
    return scale * torch.einsum("l,lws->ws", scores.softmax(0), layers)
--- tests
[[[1, 0]], [[0, 2]]], [0, 0], 1.0, false
[[[1, 3]], [[0, 2]]], [1, 0], 2.0, true
n(3, 5, 4), n(3), 0.7, false
n(6, 8, 5), n(6), 1.5, true
=== Has This Been Asked Before? | medium | Natural Language Processing, Loss Function | duplicate_loss(a: array, b: array, margin: float) -> tuple(float, float)
A forum wants to find questions that were asked before. Row `i` of `a` and row `i` of `b` are the vectors of two questions that mean the same, and all other rows of `b` mean something else. There are at least two rows.

Compute the cosine similarity of each row of `a` with each of `b`. For row `i`, let `s` be the similarity with its partner, `m` the mean of those with all others, and `c` the largest one of these. The loss of the row is

```math
\max(0, \text{margin} - s + c) + \max(0, \text{margin} - s + m)
```

Return the mean loss, and the share of rows for which `s` is larger than `c`.
--- notes
The part with the hardest other question teaches the most, but is noisy at first. The mean is calm, and goes in the right direction from the beginning. After training, the vectors of all old questions are stored, and a new one is only compared with them. Danger: if another row of the batch happens to mean the same, too, the loss pushes it away.
--- numpy
def duplicate_loss(a, b, margin):
    unit = lambda x: x / np.linalg.norm(x, axis=1, keepdims=True)
    same = unit(a) @ unit(b).T
    s = np.diag(same).copy()
    m = (same.sum(axis=1) - s) / (len(a) - 1)
    np.fill_diagonal(same, -np.inf)
    c = same.max(axis=1)
    return (np.maximum(0, margin - s + c) + np.maximum(0, margin - s + m)).mean(), (s > c).mean()
--- torch
def duplicate_loss(a, b, margin):
    same = F.cosine_similarity(a[:, None], b, dim=2)
    size = len(a)
    others = same[~torch.eye(size, dtype=torch.bool)].reshape(size, size - 1)
    s = same.diagonal()
    loss = F.relu(margin - s + others.amax(1)) + F.relu(margin - s + others.mean(1))
    return loss.mean(), (s > others.amax(1)).double().mean()
--- tests
[[1, 0], [0, 1]], [[1, 0.2], [1, 1]], 0.25
[[1, 0], [0, 1], [1, 1]], [[1, 0], [0, 1], [-1, -1]], 0.5
n(8, 4), n(8, 4), 0.25
n(20, 6), n(20, 6), 0.1
=== Do Two People Agree? | easy | Natural Language Processing, Statistics | cohen_kappa(a: ints, b: ints) -> tuple(float, float)
Before a model can learn from labels, check if people agree on them. Two persons have labeled the same texts, with the classes 0, 1, 2, … But two who guess also agree sometimes. Cohen's kappa takes this into account:

```math
\kappa = \frac{p_o - p_e}{1 - p_e}
```

`p_o` is the share of texts with the same label. `p_e` is what chance would give: for each class, multiply the share of texts to which the first person gave it with the share of the second, and add these up. It is never 1 here.

Return `p_o` and `κ`.
--- notes
If 95 of 100 mails are no spam, two people who always say "no spam" agree fully without having read a single one. Kappa is 1 for perfect agreement, 0 for chance, and can be negative. Above 0.8 is considered good. If people only reach 0.6, the instructions are unclear, and no model can be expected to do better.
--- numpy
def cohen_kappa(a, b):
    size = max(a.max(), b.max()) + 1
    chance = np.bincount(a, minlength=size) @ np.bincount(b, minlength=size) / len(a) ** 2
    same = (a == b).mean()
    return same, (same - chance) / (1 - chance)
--- torch
def cohen_kappa(a, b):
    size = int(torch.max(a.max(), b.max())) + 1
    table = F.one_hot(a, size).double().T @ F.one_hot(b, size).double() / len(a)
    same, chance = table.trace(), table.sum(0) @ table.sum(1)
    return same, 1 - (1 - same) / (1 - chance)
--- tests
[0, 1, 1, 0], [0, 1, 0, 0]
[0, 0, 0, 1], [0, 0, 1, 0]
i(0, 3, 30), i(0, 3, 30)
[j % 5 for j in range(50)], [j % 5 if j % 7 else 0 for j in range(50)]
=== Keywords Between the Small Words | medium | Natural Language Processing, Hash Table, String | rake(text: str, stop: list) -> list
Important phrases seldom contain words such as "of" or "the". This simple idea finds keywords without any training. Make `text` small. Cut it at each of the characters `. , ; : ! ? ( )`, and split the parts at spaces. In each part, the words in `stop` separate phrases: a phrase is a longest group of words in a row that has none of them.

- The frequency of a word is how often it occurs in all phrases. Its degree is the sum of the lengths, in words, of the phrases of all these occurrences.
- The score of a word is its degree divided by its frequency, and that of a phrase the sum over its words.

Return each different phrase as `[phrase, score]`, in alphabetical order. The words of a phrase are joined by spaces.
--- notes
The method is called RAKE, for "rapid automatic keyword extraction". Words that like to be in long phrases get a high score, so "linear diophantine equations" beats "systems". One can swap the list of small words for that of another language. Its weakness is that a missing word in the list creates very long phrases with very high scores.
--- numpy
def rake(text, stop):
    stop, phrases = set(stop), []
    for part in re.split(r"[.,;:!?()]", text.lower()):
        for small, group in itertools.groupby(part.split(), key=lambda word: word in stop):
            if not small: phrases.append(tuple(group))
    frequency, degree = collections.Counter(), collections.Counter()
    for phrase in phrases:
        for word in phrase:
            frequency[word] += 1
            degree[word] += len(phrase)
    named = {" ".join(phrase): sum(degree[word] / frequency[word] for word in phrase) for phrase in phrases}
    return [[name, float(named[name])] for name in sorted(named)]
--- check
def rake(text, stop):
    for c in ".,;:!?()": text = text.replace(c, " . ")
    found, now = [], []
    for word in text.lower().split() + ["."]:
        if word == "." or word in stop:
            if now: found.append(now)
            now = []
        else: now.append(word)
    def score(word):
        lengths = [len(phrase) for phrase in found for other in phrase if other == word]
        return sum(lengths) / len(lengths)
    return sorted([name, float(sum(map(score, name.split())))] for name in {" ".join(phrase) for phrase in found})
--- tests
"Speed of light is the speed limit.", ["of", "is", "the"]
"Deep networks learn features (often good features), and shallow networks need good features.", ["and", "often", "need"]
"the of and", ["the", "of", "and"]
"Compatibility of systems of linear constraints over the set of natural numbers. Criteria of compatibility of a system of linear equations, strict inequations, and nonstrict inequations are considered.", ["of", "over", "the", "a", "and", "are"]
=== Not Bad at All | medium | Natural Language Processing, Simulation | sentiment(text: str, values: dict, stronger: dict, negations: list) -> float
Is a review positive? A list of words and a few rules already say a lot. Make `text` small and split it at spaces. `values` says how good or bad some words are. For each word in it, start with its value `v`:

1. If the word directly before is in `stronger`, move `v` away from 0 by the number there: add it to a positive `v`, and subtract it from a negative one. It can be negative itself, as for "slightly".
2. If one of the three words directly before is in `negations`, multiply `v` by −0.74.
3. If the text has the word `but`, look at the first one: multiply `v` by 0.5 if the word is before it, and by 1.5 if it is after it.

Let `s` be the sum. If it isn't 0, move it away from 0 by 0.292 for each `!` in the text, but for at most four. Marks stand alone, with spaces around them. Return

```math
\frac{s}{\sqrt{s^2 + 15}}
```
--- notes
These are the main rules of VADER, which was made for short messages. "Not good" isn't as bad as "good" is good, so the factor is −0.74 and not −1; it was measured with people. The result is always between −1 and 1. Such rules are fast and can be explained, but irony and new words need a model that was trained.
--- numpy
def sentiment(text, values, stronger, negations):
    words = text.lower().split()
    turn, s = words.index("but") if "but" in words else None, 0
    for i, word in enumerate(words):
        if word not in values: continue
        v = values[word]
        if i and words[i - 1] in stronger: v += math.copysign(1, v) * stronger[words[i - 1]]
        if any(before in negations for before in words[max(0, i - 3):i]): v *= -0.74
        if turn is not None: v *= 0.5 if i < turn else 1.5
        s += v
    if s: s += math.copysign(0.292 * min(4, words.count("!")), s)
    return s / math.sqrt(s * s + 15)
--- check
def sentiment(text, values, stronger, negations):
    words = ["", "", ""] + text.lower().split()
    total, factor = 0.0, 0.5 if "but" in words else 1.0
    for a, b, c, word in zip(words, words[1:], words[2:], words[3:]):
        if word == "but" and factor == 0.5: factor = 1.5
        elif word in values:
            size, sign = abs(values[word]) + stronger.get(c, 0), 1 if values[word] > 0 else -1
            if {a, b, c} & set(negations): size *= -0.74
            total += sign * size * factor
    if total > 0: total += 0.292 * min(4, text.count("!"))
    if total < 0: total -= 0.292 * min(4, text.count("!"))
    return total / (total ** 2 + 15) ** 0.5
--- tests
"This is very good !", {"good": 1.9, "bad": -2.5}, {"very": 0.293}, ["not", "never"]
"not bad at all", {"good": 1.9, "bad": -2.5}, {"very": 0.293}, ["not", "never"]
"The food was great but the service was very slow and never friendly ! ! !", {"great": 3.1, "slow": -1.2, "friendly": 2.2}, {"very": 0.293, "slightly": -0.293}, ["not", "never"]
"It is a film", {"good": 1.9}, {}, ["not"]
"never a really good idea and slightly bad ! ! ! ! ! !", {"good": 1.9, "bad": -2.5, "idea": 0.2}, {"really": 0.293, "slightly": -0.293}, ["not", "never"]
=== Names That Are Almost Equal | medium | Natural Language Processing, String | jaro_winkler(a: str, b: str) -> float
Is "Martha" the same person as "Marhta"? When joining two lists of people, this measure is a popular choice. The letters are compared as they are.

1. Go through `a` from left to right. Each letter matches the first equal letter of `b` that isn't matched yet, and whose position differs by at most `max(len(a), len(b)) // 2 − 1`, but never less than 0. Let `m` be the number of matches. If there are none, return 0.
2. Write down the matched letters of `a`, and those of `b`, each in the order of its text. Let `t` be half the number of places at which the two lists differ.
3. The similarity of Jaro is

```math
J = \frac{1}{3} \left( \frac{m}{|a|} + \frac{m}{|b|} + \frac{m - t}{m} \right)
```

4. People seldom make mistakes at the start. With `p` as the number of equal letters at the beginning of both, at most 4, return `J + 0.1 · p · (1 − J)`.
--- notes
It was developed for the census of the United States. Two equal texts have 1, and 0.9 is a typical limit for "probably the same". The edit distance counts changes, and so punishes long names more. For millions of names, first compare only those with the same sound code or the same first letter.
--- numpy
def jaro_winkler(a, b):
    reach = max(0, max(len(a), len(b)) // 2 - 1)
    used, first = [False] * len(b), []
    for i, c in enumerate(a):
        for j in range(max(0, i - reach), min(len(b), i + reach + 1)):
            if b[j] == c and not used[j]:
                used[j] = True
                first.append(c)
                break
    m = len(first)
    if not m: return 0.0
    second = [c for c, taken in zip(b, used) if taken]
    t = sum(x != y for x, y in zip(first, second)) / 2
    jaro = (m / len(a) + m / len(b) + (m - t) / m) / 3
    p = next((i for i, (x, y) in enumerate(zip(a[:4], b[:4])) if x != y), min(4, len(a), len(b)))
    return jaro + 0.1 * p * (1 - jaro)
--- check
def jaro_winkler(a, b):
    reach = max(max(len(a), len(b)) // 2 - 1, 0)
    pairs = {}
    for i in range(len(a)):
        free = [j for j in range(len(b)) if abs(i - j) <= reach and a[i] == b[j] and j not in pairs.values()]
        if free: pairs[i] = free[0]
    if not pairs: return 0.0
    m = len(pairs)
    wrong = sum(a[i] != b[j] for i, j in zip(sorted(pairs), sorted(pairs.values())))
    distance = 1 - (m / len(a) + m / len(b) + 1 - wrong / 2 / m) / 3
    p = 0
    while p < min(4, len(a), len(b)) and a[p] == b[p]: p += 1
    return 1 - distance * (1 - p / 10)
--- tests
"MARTHA", "MARHTA"
"DIXON", "DICKSONX"
"abc", "xyz"
"DWAYNE", "DUANE"
"".join(pick(["a", "b", "c", "d"], 20)), "".join(pick(["a", "b", "c", "d"], 24))
"a", "ab"
=== Words in the Right Order | medium | Natural Language Processing, Metric, Greedy | meteor(candidate: str, reference: str) -> float
METEOR scores a translation by its words and by their order. Make both texts small and split them at spaces.

1. Go through the candidate from left to right, and match each word with the first equal word of the reference that isn't matched yet, if there is one. Let `m` be the number of matches. If there are none, return 0.
2. With the precision `P = m / (words of the candidate)` and the recall `R = m / (words of the reference)`, compute

```math
F = \frac{10 \cdot P \cdot R}{R + 9P}
```

3. Matched words form a chunk if they are directly next to each other in both texts, in the same order. Let `c` be the number of chunks, each as long as possible. Return `F · (1 − 0.5 · (c / m)³)`.
--- paper
[METEOR: An Automatic Metric for MT Evaluation with Improved Correlation with Human Judgments](https://aclanthology.org/W05-0909/) (2005)
--- notes
The recall counts nine times as much as the precision, because missing content is worse than an additional word. Even a perfect translation doesn't get exactly 1, as it still has one chunk. The full version chooses the matches with the fewest crossings, and also matches words with the same stem or meaning. BLEU needs many sentences to be reliable, while this works for a single one.
--- numpy
def meteor(candidate, reference):
    a, b = candidate.lower().split(), reference.lower().split()
    places = collections.defaultdict(collections.deque)
    for j, word in enumerate(b): places[word].append(j)
    match = [places[word].popleft() if places[word] else None for word in a]
    m = sum(j is not None for j in match)
    if not m: return 0.0
    chunks = sum(j is not None and (i == 0 or match[i - 1] is None or match[i - 1] != j - 1) for i, j in enumerate(match))
    p, r = m / len(a), m / len(b)
    return 10 * p * r / (r + 9 * p) * (1 - 0.5 * (chunks / m) ** 3)
--- check
def meteor(candidate, reference):
    a, b = candidate.lower().split(), reference.lower().split()
    left, pairs = list(b), set()
    for i, word in enumerate(a):
        if word in left:
            j = left.index(word)
            left[j] = None
            pairs.add((i, j))
    if not pairs: return 0.0
    chunks = sum((i - 1, j - 1) not in pairs for i, j in pairs)
    return 10 * len(pairs) / (len(a) + 9 * len(b)) * (1 - (chunks / len(pairs)) ** 3 / 2)
--- tests
"the cat sat on the mat", "on the mat sat the cat"
"The cat sat", "the cat was sitting"
"yes", "no"
" ".join(pick(["a", "b", "c", "d", "e"], 20)), " ".join(pick(["a", "b", "c", "d", "f"], 25))
"it is good", "It is good"
=== Always the Same Answer | easy | Natural Language Processing, Metric, Hash Table | distinct_n(texts: list, longest: int) -> list
A chatbot that always says "I don't know" is never completely wrong, but nobody wants it. To notice this, measure how varied its answers are. For each `n` from 1 to `longest`, take all groups of `n` words in a row of all `texts`, and return the number of different groups divided by the number of all groups, or 0 if there are none.

Words are separated by spaces, and upper and lower case are the same. No group goes from one text to the next.
--- paper
[A Diversity-Promoting Objective Function for Neural Conversation Models](https://arxiv.org/abs/1510.03055) (2015)
--- notes
A value of 1 means that nothing is ever repeated. Compare only collections of the same size, because the more text there is, the more often words must repeat. Random words score very well, so another measure has to check the quality. A low value within a single text shows that the model is stuck in a loop.
--- numpy
def distinct_n(texts, longest):
    rows, result = [text.lower().split() for text in texts], []
    for n in range(1, longest + 1):
        groups = [tuple(row[i:i + n]) for row in rows for i in range(len(row) - n + 1)]
        result.append(len(set(groups)) / len(groups) if groups else 0.0)
    return result
--- check
def distinct_n(texts, longest):
    counts = [collections.Counter() for _ in range(longest)]
    for text in texts:
        words = text.lower().split()
        for start in range(len(words)):
            for n in range(1, min(longest, len(words) - start) + 1): counts[n - 1][" ".join(words[start:start + n])] += 1
    return [len(c) / max(1, c.total()) for c in counts] if longest else []
--- tests
["I don't know", "i don't know", "Maybe later"], 2
["yes", "no", "yes"], 3
[" ".join(pick(["we", "are", "here", "now", "today"], 8)) for _ in range(6)], 3
["a a a a a a", "b"], 4
