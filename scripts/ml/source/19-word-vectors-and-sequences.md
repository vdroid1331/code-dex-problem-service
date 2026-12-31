=== Which Words Are Near Each Other? | easy | Natural Language Processing, Counting | cooccurrence(ids: ints, size: int, window: int) -> array
Word vectors begin with counting neighbors. `ids` is a text as numbers, all below `size`. For each two positions with a distance `d` from 1 to `window`, add `1 / d` for these two words, in both directions.

Return the matrix, where `[i][j]` belongs to the words `i` and `j`.
--- notes
For each distance, the pairs are `ids[:-d]` and `ids[d:]`. `np.add.at` adds up repeated places, while `counts[a, b] += 1 / d` would count them only once. If a word is its own neighbor, both directions fall on the same cell. GloVe uses exactly these weights: a direct neighbor says more than one that is five words away.
--- numpy
def cooccurrence(ids, size, window):
    counts = np.zeros((size, size))
    for d in range(1, min(window, len(ids) - 1) + 1):
        np.add.at(counts, (ids[:-d], ids[d:]), 1 / d)
    return counts + counts.T
--- torch
def cooccurrence(ids, size, window):
    place = torch.arange(len(ids))
    distance = (place[:, None] - place).abs()
    weights = torch.where((distance > 0) & (distance <= window), 1 / distance.clamp(min=1), 0.0).double()
    words = F.one_hot(ids, size).double()
    return words.T @ weights @ words
--- tests
[0, 1, 2, 1], 3, 2
[0, 0, 1], 2, 1
i(0, 6, 40), 6, 4
i(0, 10, 100), 10, 7
[2, 1], 3, 5
=== Pairs to Learn Words From | medium | Natural Language Processing, Sampling | training_pairs(ids: ints, chances: array, limit: float, window: int) -> ints
Word2Vec learns from pairs of neighbors. But "the" is a neighbor of everything and teaches little. So first remove many of the frequent words. The word at position `t` stays if `chances[t]` is smaller than

```math
\sqrt{\text{limit} / f}
```

where `f` is the share of this word in the original text. Then go through what is left from left to right. For each word, make a pair with each word at most `window` places before or after it, also from left to right.

Return the pairs as rows `[word, neighbor]`. There is always at least one.
--- paper
[Distributed Representations of Words and Phrases and their Compositionality](https://arxiv.org/abs/1310.4546) (2013)
--- notes
The words are removed first, so the window reaches further in the original text. That is on purpose. For a large text, the limit is about 0.00001, and a word that makes up 1 % of it is kept only in 3 of 100 cases. It makes training several times faster, and the vectors of rare words better.
--- numpy
def training_pairs(ids, chances, limit, window):
    share = np.bincount(ids)[ids] / len(ids)
    kept = ids[chances < np.sqrt(limit / share)]
    return np.array([[kept[i], kept[j]] for i in range(len(kept))
                     for j in range(max(0, i - window), min(len(kept), i + window + 1)) if j != i])
--- torch
def training_pairs(ids, chances, limit, window):
    share = (ids[:, None] == ids).double().mean(1)
    kept = ids[chances.square() * share < limit]
    place = torch.arange(len(kept))
    distance = (place[:, None] - place).abs()
    return kept[torch.nonzero((distance > 0) & (distance <= window))]
--- tests
[0, 1, 0, 2, 0, 3], [0.9, 0.5, 0.2, 0.3, 0.8, 0.1], 0.1, 1
[4, 5, 6], [0.1, 0.2, 0.3], 1.0, 2
i(0, 5, 40), u(0, 1, 40), 0.05, 2
i(0, 12, 80), u(0, 1, 80), 0.03, 3
=== Vectors From Parts of Words | medium | Natural Language Processing, Hash Function | word_vector(word: str, smallest: int, largest: int, table: array) -> array
FastText can give a vector to a word it has never seen, because it learns vectors for parts of words. Write the word between `<` and `>`. Its pieces are all groups of `smallest` to `largest` characters in a row, and the whole `<word>`. Each different piece counts once.

There are too many pieces for a table with a row for each, so several share one. The row of a piece is its hash modulo the number of rows. The hash is FNV-1a: start with 2166136261, and for each byte of the piece, first XOR the hash with the byte, then multiply with 16777619 and keep the lowest 32 bits.

Return the mean of the rows of all pieces.
--- paper
[Enriching Word Vectors with Subword Information](https://arxiv.org/abs/1607.04606) (2016)
--- notes
"where" has the pieces `<wh`, `whe`, `her`, `ere` and `re>`. The marks make a difference between the word "her", which is `<her>`, and the piece in the middle. Languages with many endings, such as Finnish or Turkish, gain most. Usual are pieces of 3 to 6 characters and two million rows.
--- numpy
def word_vector(word, smallest, largest, table):
    word = f"<{word}>"
    pieces = {word[i:i + n] for n in range(smallest, largest + 1) for i in range(len(word) - n + 1)} | {word}
    def row(piece):
        h = 2166136261
        for byte in piece.encode(): h = (h ^ byte) * 16777619 % 2 ** 32
        return h % len(table)
    return table[[row(piece) for piece in pieces]].mean(axis=0)
--- torch
def word_vector(word, smallest, largest, table):
    word = "<" + word + ">"
    pieces = {word[i:j] for i in range(len(word)) for j in range(i + smallest, min(i + largest, len(word)) + 1)}
    pieces.add(word)
    uses = torch.zeros(len(table))
    for piece in pieces:
        h = functools.reduce(lambda h, byte: ((h ^ byte) * 0x01000193) & 0xffffffff, piece.encode(), 0x811c9dc5)
        uses[h % len(table)] += 1
    return uses @ table / uses.sum()
--- tests
"her", 3, 3, [[1, 0], [0, 1], [2, 2]]
"a", 3, 6, [[1], [2], [3], [4], [5]]
"where", 3, 6, n(50, 4)
"banana", 2, 3, n(17, 5)
"internationalization", 3, 6, n(100, 8)
=== King Minus Man Plus Woman | easy | Natural Language Processing, Linear Algebra | analogy(vectors: array, a: int, b: int, c: int) -> int
"Man" is to "king" as "woman" is to …? Good word vectors know it. Row `w` of `vectors` belongs to word `w`. Bring all rows to the length 1. Then find the word whose vector has the largest cosine similarity with

```math
v_b - v_a + v_c
```

The words `a`, `b` and `c` themselves don't count. Return the number of the word.
--- paper
[Linguistic Regularities in Continuous Space Word Representations](https://aclanthology.org/N13-1090/) (2013)
--- notes
As all rows have the length 1, the largest dot product is enough, and the length of the target doesn't matter. Without the exception, the answer would often be `b` or `c` itself, which shows that part of the magic is simply that similar words are near each other. Set their scores to minus infinity.
--- numpy
def analogy(vectors, a, b, c):
    v = vectors / np.linalg.norm(vectors, axis=1, keepdims=True)
    scores = v @ (v[b] - v[a] + v[c])
    scores[[a, b, c]] = -np.inf
    return int(scores.argmax())
--- torch
def analogy(vectors, a, b, c):
    v = F.normalize(vectors, dim=1)
    scores = F.cosine_similarity(v, (v[b] - v[a] + v[c])[None])
    return scores.index_fill(0, torch.tensor([a, b, c]), -2).argmax()
--- tests
[[1, 0.1], [1, 1], [0.1, 1], [-1, 1], [0.5, -1]], 0, 1, 2
[[3, 0, 0], [3, 3, 0], [0, 0, 2], [0, 1, 1], [1, 1, 1]], 0, 1, 2
n(30, 5), 3, 17, 8
n(100, 10), 50, 4, 99
n(60, 3), 1, 2, 3
=== A Simple Vector for a Sentence | medium | Natural Language Processing, Linear Algebra | sentence_vectors(vectors: array, sentences: list, frequency: array, a: float) -> array
A mean of word vectors is hard to beat, if two small things are done right. `sentences` has lists of word numbers, `vectors` a row for each word, and `frequency` how likely each word is in any text.

1. Multiply the vector of each word `w` by `a / (a + frequency[w])`, and take the mean over all words of the sentence. A word that is there twice counts twice.
2. All sentences point a little in the same direction, which says nothing about their meaning. This is the first right singular vector `u` of the matrix with a row for each sentence. Remove it from each row: `x − (x · u) u`.

Return the matrix.
--- paper
[A Simple but Tough-to-Beat Baseline for Sentence Embeddings](https://openreview.net/forum?id=SyK00v5xx) (2017)
--- notes
The weight is close to 1 for rare words and close to 0 for "the". It has the same effect as removing stop words, but without a list. The sign of `u` doesn't matter, since it appears twice. In use, `u` comes from many sentences once, and is then kept. A usual `a` is 0.001.
--- numpy
def sentence_vectors(vectors, sentences, frequency, a):
    weighted = vectors * (a / (a + frequency))[:, None]
    x = np.array([weighted[words].mean(axis=0) for words in sentences])
    u = np.linalg.svd(x, full_matrices=False)[2][0]
    return x - np.outer(x @ u, u)
--- torch
def sentence_vectors(vectors, sentences, frequency, a):
    x = torch.stack([(a / (a + frequency[words])) @ vectors[words] / len(words) for words in map(torch.tensor, sentences)])
    u = torch.linalg.eigh(x.T @ x)[1][:, -1:]
    return x - x @ u @ u.T
--- tests
[[1, 0], [0, 1], [1, 1]], [[0, 1], [2]], [0.5, 0.1, 0.1], 0.1
[[2, 0, 1], [0, 1, 0], [1, 1, 1]], [[0], [1, 1, 2], [2, 0]], [0.01, 0.2, 0.05], 0.01
n(20, 6), [i(0, 20, k) for k in (4, 7, 2, 9, 5)], prob(20), 0.05
n(40, 10), [i(0, 40, k) for k in (12, 3, 8, 6, 15, 1, 9, 10)], prob(40), 0.01
=== Remove a Prejudice From Word Vectors | medium | Natural Language Processing, Linear Algebra | neutralize(vectors: array, pairs: list, neutral: ints) -> tuple(array, array)
Vectors learn prejudices from texts: "programmer" may be closer to "he" than to "she". If this difference is a direction, it can be removed.

`pairs` has numbers of words such as `[he, she]`. The direction is the mean of `vectors[second] − vectors[first]` over all pairs, divided by its length. For each different word in `neutral`, remove the part of its vector along this direction, and bring the rest to the length 1. All other words stay as they are.

Return the new vectors, and for each word in `neutral` its cosine similarity with the direction **before** the change.
--- paper
[Man is to Computer Programmer as Woman is to Homemaker? Debiasing Word Embeddings](https://arxiv.org/abs/1607.06520) (2016)
--- notes
Afterwards, "programmer" is equally far from "he" and "she", if these two only differ along the direction. The similarity before is a measure of the prejudice. Later work showed that it is mostly hidden, not gone: words with the same prejudice are still neighbors, so a classifier can find it again.
--- numpy
def neutralize(vectors, pairs, neutral):
    first, second = np.array(pairs).T
    direction = (vectors[second] - vectors[first]).mean(axis=0)
    direction /= np.linalg.norm(direction)
    v = vectors[neutral]
    along = v @ direction
    rest = v - np.outer(along, direction)
    result = vectors.copy()
    result[neutral] = rest / np.linalg.norm(rest, axis=1, keepdims=True)
    return result, along / np.linalg.norm(v, axis=1)
--- torch
def neutralize(vectors, pairs, neutral):
    pairs = torch.tensor(pairs)
    direction = F.normalize((vectors[pairs[:, 1]] - vectors[pairs[:, 0]]).sum(0), dim=0)
    away = torch.eye(len(direction)) - torch.outer(direction, direction)
    changed = F.normalize(vectors[neutral] @ away, dim=1)
    return vectors.index_copy(0, neutral, changed), F.cosine_similarity(vectors[neutral], direction[None])
--- tests
[[1, 0], [-1, 0], [0.6, 0.8]], [[0, 1]], [2]
[[1, 0, 1], [0, 1, 1], [2, 0, 0], [0, 2, 1], [1, 2, 2]], [[0, 1], [2, 3]], [4]
n(12, 5), [[0, 1], [2, 3], [4, 5]], [7, 9, 11]
n(30, 8), [[3, 1], [20, 4]], [10, 0, 25, 13]
=== How Far Is One Text From Another? | medium | Natural Language Processing, Optimization | relaxed_distance(a: array, b: array, share_a: array, share_b: array) -> float
"Obama speaks in Illinois" and "The president greets the press in Chicago" have no important word in common, but nearly the same meaning. The Word Mover's Distance asks how far the words of one text must travel to become the other. It is slow to compute, but there is a fast lower bound.

Rows of `a` and `b` are the vectors of the words, and `share_a` and `share_b` how much of its text each word makes up. A trip costs the Euclidean distance. If each word may go completely to its nearest word in the other text, the cost for `a` is the sum over its words of the share times this smallest distance. The same goes for `b`.

Return the larger one of both sums.
--- paper
[From Word Embeddings To Document Distances](https://proceedings.mlr.press/v37/kusnerb15.html) (2015)
--- notes
The exact distance also demands that each word receives as much as it has. Leaving out one of the two demands can only make it cheaper, so both sums are at most as large as the exact one, and the larger is closer to it. A search uses this to skip most texts, and computes the exact distance only for the rest.
--- numpy
def relaxed_distance(a, b, share_a, share_b):
    cost = np.sqrt(((a[:, None] - b) ** 2).sum(axis=2))
    return max(share_a @ cost.min(axis=1), share_b @ cost.min(axis=0))
--- torch
def relaxed_distance(a, b, share_a, share_b):
    cost = torch.cdist(a, b, compute_mode="donot_use_mm_for_euclid_dist")
    return torch.maximum((cost.amin(1) * share_a).sum(), (cost.amin(0) * share_b).sum())
--- tests
[[0, 0], [3, 4]], [[0, 0]], [0.5, 0.5], [1]
[[1, 0]], [[1, 1], [4, 4]], [1], [0.75, 0.25]
n(5, 3), n(7, 3), prob(5), prob(7)
n(20, 10), n(12, 10), prob(20), prob(12)
=== One Vector for a Whole Text | easy | Natural Language Processing, Deep Learning | compare_texts(states: array, lengths: ints, kind: str) -> array
BERT returns a vector for each token, but to compare texts, each needs a single one. `states` has the shape `(texts, tokens, size)`. Text `i` only has `lengths[i]` real tokens, at least one. The others were filled in and must not count. `kind` says how to join them:

- `first`: take the vector of the first token.
- `mean`: the mean over the real tokens.
- `max`: the largest value of the real tokens, for each of the `size` numbers.

Return the cosine similarity of each text with each other one.
--- paper
[Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks](https://arxiv.org/abs/1908.10084) (2019)
--- notes
Forgetting the lengths is a common mistake: then the result for a text depends on how long the others in its batch are. The mean works best in most cases. Without further training on pairs of sentences, all of them are surprisingly bad.
--- numpy
def compare_texts(states, lengths, kind):
    real = (np.arange(states.shape[1]) < lengths[:, None])[:, :, None]
    if kind == "first": v = states[:, 0]
    elif kind == "mean": v = (states * real).sum(axis=1) / lengths[:, None]
    else: v = np.where(real, states, -np.inf).max(axis=1)
    v = v / np.linalg.norm(v, axis=1, keepdims=True)
    return v @ v.T
--- torch
def compare_texts(states, lengths, kind):
    join = {"first": lambda x: x[0], "mean": lambda x: x.mean(0), "max": lambda x: x.amax(0)}[kind]
    v = F.normalize(torch.stack([join(x[:length]) for x, length in zip(states, lengths)]), dim=1)
    return v @ v.T
--- tests
[[[1, 0], [3, 4]], [[0, 2], [9, 9]]], [2, 1], "mean"
[[[1, 0], [3, 4]], [[0, 2], [9, 9]]], [2, 1], "max"
[[[1, 0], [3, 4]], [[0, 2], [9, 9]]], [2, 1], "first"
n(5, 7, 6), [7, 3, 1, 5, 2], "mean"
n(5, 7, 6), [2, 7, 4, 1, 6], "max"
=== The Same Sentence Twice | medium | Natural Language Processing, Self-Supervised Learning, Loss Function | sentence_loss(a: array, b: array, hard: array, temperature: float) -> tuple(float, float)
Teach a network which sentences mean the same. Row `i` of `a` and `b` are vectors of two that do, and row `i` of `hard` one that looks similar, but means something else.

For each `a_i`, compute the cosine similarities with all rows of `b` and all rows of `hard`, and divide them by `temperature`. The right answer is `b_i`. Return the mean cross-entropy, and the share of rows for which `b_i` has the highest similarity of all.
--- paper
[SimCSE: Simple Contrastive Learning of Sentence Embeddings](https://arxiv.org/abs/2104.08821) (2021)
--- notes
All other sentences of the batch are wrong answers for free. The surprising part of the paper: for `a` and `b`, one can send the same sentence through the network twice, and only the dropout differs. With labeled data, a contradiction such as "There are no dogs" is the hard one. The usual temperature of 0.05 makes the loss care about the closest mistakes.
--- numpy
def sentence_loss(a, b, hard, temperature):
    unit = lambda x: x / np.linalg.norm(x, axis=1, keepdims=True)
    z = unit(a) @ np.vstack([unit(b), unit(hard)]).T / temperature
    z -= z.max(axis=1, keepdims=True)
    right = np.arange(len(a))
    return (np.log(np.exp(z).sum(axis=1)) - z[right, right]).mean(), (z.argmax(axis=1) == right).mean()
--- torch
def sentence_loss(a, b, hard, temperature):
    z = F.cosine_similarity(a[:, None], torch.cat([b, hard]), dim=2) / temperature
    right = torch.arange(len(a))
    return F.cross_entropy(z, right), (z.argmax(1) == right).double().mean()
--- tests
[[1, 0], [0, 1]], [[1, 0.1], [0.2, 1]], [[1, 1], [-1, 0]], 0.5
[[1, 0]], [[0, 1]], [[1, 1]], 1.0
n(6, 8), n(6, 8), n(6, 8), 0.2
n(16, 5), n(16, 5), n(16, 5), 0.05
=== A Dictionary by Turning a Space | medium | Natural Language Processing, Linear Algebra | align_languages(source: array, target: array, words: array) -> tuple(array, ints)
Word vectors of two languages have nearly the same shape, only turned. So a few known translations are enough to find thousands of others.

Row `i` of `source` and of `target` are the vectors of a word and of its translation. Find the orthogonal matrix `W`, so `W · Wᵀ = I`, for which `source · W` is closest to `target` by the sum of squared differences. With the singular value decomposition `sourceᵀ · target = U · S · Vᵀ`, it is `W = U · Vᵀ`.

Then translate the vectors in `words`: multiply them with `W`, and return for each the number of the row of `target` with the largest cosine similarity. Return `W` and these numbers.
--- paper
[Offline bilingual word vectors, orthogonal transformations and the inverted softmax](https://arxiv.org/abs/1702.03859) (2017)
--- notes
This is the orthogonal Procrustes problem. An orthogonal matrix turns and mirrors, but doesn't stretch, so distances within the language stay as they are. That protects from learning too much from few examples. Later work even found the turn without any known translation, with two networks that play against each other.
--- numpy
def align_languages(source, target, words):
    u, _, vt = np.linalg.svd(source.T @ target)
    w = u @ vt
    unit = target / np.linalg.norm(target, axis=1, keepdims=True)
    return w, (words @ w @ unit.T).argmax(axis=1)
--- torch
def align_languages(source, target, words):
    m = source.T @ target
    # The polar decomposition is a second way to the same matrix
    values, vectors = torch.linalg.eigh(m.T @ m)
    w = m @ vectors @ torch.diag(values.rsqrt()) @ vectors.T
    return w, F.cosine_similarity((words @ w)[:, None], target, dim=2).argmax(1)
--- tests
[[1, 0], [0, 1]], [[0, 1], [-1, 0]], [[2, 0.1]]
[[1, 0], [1, 1], [0, 2]], [[1, 0.1], [1, -1], [0.1, -2]], [[0, 1], [1, 0]]
n(20, 4), n(20, 4), n(6, 4)
n(40, 6), n(40, 6), n(10, 6)
=== Teach a Tagger by Counting | hard | Natural Language Processing, Probability, Dynamic Programming | tag_words(examples: list, sentence: str, k: float) -> list
Is "book" a noun or a verb? It depends on its neighbors. `examples` has sentences such as `"the/DET dog/NOUN barks/VERB"`. Learn from them how likely tags follow each other, and how likely each tag has a word:

- `p(first tag = t) = (sentences that begin with t + k) / (sentences + k · T)`
- `p(t after s) = (how often t directly follows s + k) / (how often any tag follows s + k · T)`
- `p(word w for t) = (how often t has w + k) / (how often t occurs + k · (V + 1))`

`T` is the number of different tags, and `V` of different words in the examples. An unknown word has the count 0.

Return the tags for `sentence` with the largest product of all these probabilities. Only one is the best.
--- notes
This is a hidden Markov model, but the states aren't hidden in training, so counting is enough. The Viterbi algorithm finds the best tags without trying all: for each tag, only the best way to get there matters. Use sums of logarithms, as products of many probabilities become 0. About 95 % of the words get the right tag, but always choosing the most frequent tag of each word already gets 90 %.
--- numpy
def tag_words(examples, sentence, k):
    rows = [[word.rsplit("/", 1) for word in example.split()] for example in examples]
    first, follows, has = collections.Counter(), collections.Counter(), collections.Counter()
    after, total = collections.Counter(), collections.Counter()
    for row in rows:
        first[row[0][1]] += 1
        for word, tag in row:
            has[tag, word] += 1
            total[tag] += 1
        for (_, s), (_, t) in zip(row, row[1:]):
            follows[s, t] += 1
            after[s] += 1
    tags, v = sorted(total), len({word for row in rows for word, _ in row})
    word_score = lambda t, w: math.log((has[t, w] + k) / (total[t] + k * (v + 1)))
    words = sentence.split()
    best = {t: (math.log((first[t] + k) / (len(rows) + k * len(tags))) + word_score(t, words[0]), [t]) for t in tags}
    for w in words[1:]:
        best = {t: max((score + math.log((follows[s, t] + k) / (after[s] + k * len(tags))) + word_score(t, w), path + [t])
                       for s, (score, path) in best.items()) for t in tags}
    return max(best.values())[1]
--- check
def tag_words(examples, sentence, k):
    rows = [[tuple(w.rsplit("/", 1)) for w in e.split()] for e in examples]
    pairs = [p for row in rows for p in row]
    tags, words = sorted({t for _, t in pairs}), {w for w, _ in pairs}
    starts, steps = [row[0][1] for row in rows], [(a[1], b[1]) for row in rows for a, b in zip(row, row[1:])]
    sentence = sentence.split()
    def chance(path):
        p = (starts.count(path[0]) + k) / (len(rows) + k * len(tags))
        for s, t in zip(path, path[1:]): p *= (steps.count((s, t)) + k) / (sum(a == s for a, _ in steps) + k * len(tags))
        for w, t in zip(sentence, path): p *= (pairs.count((w, t)) + k) / (sum(b == t for _, b in pairs) + k * (len(words) + 1))
        return p
    return list(max(itertools.product(tags, repeat=len(sentence)), key=chance))
--- tests
["the/DET dog/NOUN barks/VERB", "a/DET cat/NOUN sleeps/VERB", "dogs/NOUN bark/VERB"], "the cat barks", 0.1
["i/PRON book/VERB a/DET flight/NOUN", "the/DET book/NOUN is/VERB old/ADJ", "you/PRON read/VERB the/DET book/NOUN"], "you book the flight", 0.1
["time/NOUN flies/VERB fast/ADV", "fruit/NOUN flies/NOUN like/VERB bananas/NOUN", "birds/NOUN fly/VERB like/PREP planes/NOUN"], "fruit flies like planes", 0.5
["i/PRON book/VERB a/DET flight/NOUN", "the/DET old/ADJ book/NOUN is/VERB old/ADJ", "you/PRON read/VERB the/DET new/ADJ book/NOUN"], "the new xylophone is new", 0.05
["she/PRON can/AUX can/VERB the/DET can/NOUN", "we/PRON can/AUX run/VERB", "the/DET can/NOUN can/AUX leak/VERB"], "the can can run", 0.2
=== Read Names From Tags | medium | Natural Language Processing, String | entities(words: list, tags: list) -> list
A network that looks for names gives each word a tag: `B-PER` begins a person, `I-PER` continues it, and `O` is outside. Other kinds, such as `LOC`, work the same way. Collect the names.

A name begins at each `B-`, and also at an `I-` if the word before has the tag `O` or another kind, or if there is none. It goes on with every `I-` of the same kind.

Return `[kind, start, end, text]` for each name in order, where `end` is the position after its last word, and `text` its words joined by spaces.
--- notes
Networks do produce impossible tags, such as `O I-PER`. There are two traditions: treat them as a beginning, like here, or ignore them. The scores of a model can differ by some percent only because of this, so it should be stated. The `B-` is needed for two names of the same kind directly after each other.
--- numpy
def entities(words, tags):
    result, last = [], "O"
    for i, tag in enumerate(tags):
        if tag != "O":
            if tag[0] == "I" and last[2:] == tag[2:]: result[-1][2] = i + 1
            else: result.append([tag[2:], i, i + 1])
        last = tag
    return [item + [" ".join(words[item[1]:item[2]])] for item in result]
--- check
def entities(words, tags):
    def begins(i): return tags[i] != "O" and (tags[i][0] == "B" or i == 0 or tags[i - 1][2:] != tags[i][2:])
    result = []
    for i in filter(begins, range(len(tags))):
        end = next((j for j in range(i + 1, len(tags)) if begins(j) or tags[j] == "O"), len(tags))
        result.append([tags[i][2:], i, end, " ".join(words[i:end])])
    return result
--- tests
["Ada", "Lovelace", "lived", "in", "London"], ["B-PER", "I-PER", "O", "O", "B-LOC"]
["Paris", "Rome", "and", "New", "York"], ["B-LOC", "B-LOC", "O", "I-LOC", "I-LOC"]
["Bank", "of", "India", "Mumbai", "x"], ["B-ORG", "I-ORG", "I-ORG", "I-LOC", "O"]
[f"w{j}" for j in range(30)], pick(["O", "O", "B-PER", "I-PER", "I-PER", "B-LOC", "I-LOC"], 30)
["nothing", "here"], ["O", "O"]
=== Loss of a Conditional Random Field | hard | Natural Language Processing, Deep Learning, Dynamic Programming | crf_loss(scores: array, transitions: array, tags: ints) -> tuple(float, array)
A tagger that decides about each word alone may write `I-PER` after `B-LOC`. A conditional random field scores the whole sequence instead. `scores[t][k]` is the score of tag `k` for word `t`, from a network, and `transitions[j][k]` the score for tag `k` directly after tag `j`. The score of a sequence `y` is

```math
s(y) = \sum_{t} \text{scores}[t][y_t] + \sum_{t > 0} \text{transitions}[y_{t-1}][y_t]
```

Its probability is the softmax over **all** possible sequences. Return the negative logarithm of the probability of `tags`, and how likely each tag is for the last word, over all sequences.
--- paper
[Neural Architectures for Named Entity Recognition](https://arxiv.org/abs/1603.01360) (2016)
--- notes
There are `K` to the power of `n` sequences, but the forward algorithm needs only `n · K²` steps: `a[k]` is the logarithm of the sum over all beginnings that end with tag `k`. It is Viterbi with a sum instead of the maximum. Do it with logarithms and subtract the maximum before `exp`, or long sentences overflow.
--- numpy
def crf_loss(scores, transitions, tags):
    def log_sum(x):
        top = x.max(axis=0)
        return top + np.log(np.exp(x - top).sum(axis=0))
    a = scores[0]
    for row in scores[1:]: a = log_sum(a[:, None] + transitions) + row
    total = log_sum(a)
    own = scores[np.arange(len(tags)), tags].sum() + transitions[tags[:-1], tags[1:]].sum()
    return total - own, np.exp(a - total)
--- torch
def crf_loss(scores, transitions, tags):
    total = torch.zeros(1)
    for t, row in enumerate(scores): total = torch.logsumexp(total[:, None] + row + (transitions if t else 0), 0)
    own = scores.gather(1, tags[:, None]).sum() + sum(transitions[a, b] for a, b in zip(tags, tags[1:]))
    return torch.logsumexp(total, 0) - own, total.softmax(0)
--- tests
[[1, 0], [0, 1]], [[0, 0], [0, 0.5]], [0, 1]
[[2, 1, 0]], [[0, 0, 0], [0, 0, 0], [0, 0, 0]], [2]
n(8, 4), n(4, 4), i(0, 4, 8)
[[100 * v for v in row] for row in n(40, 5)], [[30 * v for v in row] for row in n(5, 5)], i(0, 5, 40)
=== Only Tags That Make Sense | medium | Natural Language Processing, Dynamic Programming | decode_tags(scores: array, tags: list) -> list
Find names without a trained layer for transitions. `scores[t][k]` is the score of `tags[k]` for word `t`. The tags are `O`, and `B-` and `I-` with kinds such as `PER`. A sequence is only allowed if each `I-` comes directly after a `B-` or `I-` of the same kind, so never at the start.

Return the allowed sequence of tags with the largest sum of scores. Only one is the best.
--- notes
It is the Viterbi algorithm with transitions of 0 or minus infinity. Simply repairing the best tags of each word afterwards can miss a better one: a weak `B-` can be worth it if a strong `I-` follows. The same trick forces a language model to write valid JSON.
--- numpy
def decode_tags(scores, tags):
    allowed = np.array([[b[0] != "I" or a[1:] == b[1:] for b in tags] for a in tags])
    penalty = np.where(allowed, 0, -np.inf)
    best = scores[0] + np.array([-np.inf if tag[0] == "I" else 0 for tag in tags])
    back = []
    for row in scores[1:]:
        options = best[:, None] + penalty
        back.append(options.argmax(axis=0))
        best = options.max(axis=0) + row
    path = [int(best.argmax())]
    for step in reversed(back): path.append(int(step[path[-1]]))
    return [tags[k] for k in reversed(path)]
--- check
def decode_tags(scores, tags):
    best = {None: (0.0, ())}
    for row in scores.tolist():
        new = {}
        for last, (total, path) in best.items():
            for tag, score in zip(tags, row):
                if tag.startswith("I-") and (last is None or last == "O" or last[2:] != tag[2:]): continue
                if tag not in new or new[tag][0] < total + score: new[tag] = (total + score, path + (tag,))
        best = new
    return list(max(best.values())[1])
--- tests
[[1, 0.8, 0], [0, 0.1, 2]], ["O", "B-PER", "I-PER"]
[[0, 0, 5], [1, 0, 0.5]], ["O", "B-LOC", "I-LOC"]
fine(8, 5), ["O", "B-PER", "I-PER", "B-LOC", "I-LOC"]
fine(30, 7), ["O", "B-PER", "I-PER", "B-LOC", "I-LOC", "B-ORG", "I-ORG"]
fine(12, 3), ["I-X", "O", "B-X"]
=== Translate With Two Networks | medium | Natural Language Processing, Deep Learning, Sequence Models | translate(source: ints, weights: weights, start: int, end: int, limit: int) -> list
One recurrent network reads a sentence into a vector, and a second one writes the translation from it. Both change their state for a token with the vector `e` like this:

```math
h \leftarrow \tanh(e \cdot W + h \cdot U)
```

1. The first network begins with a state of zeros and reads the tokens of `source`, with the vectors `weights["source"]` (a row for each token), and the matrices `weights["read_w"]` and `weights["read_u"]`.
2. The second begins with the last state of the first, and reads the token `start`, with the vectors `weights["target"]` and the matrices `weights["write_w"]` and `weights["write_u"]`.
3. The scores of the next token are `h · weights["out"]`. Write the one with the highest score, and read it as the next token. Stop after writing `end`, or `limit` tokens.

Return the written tokens, also `end` if it is there.
--- paper
[Sequence to Sequence Learning with Neural Networks](https://arxiv.org/abs/1409.3215) (2014)
--- notes
The real one had four LSTM layers. The authors found that it helps to read the sentence backwards, because then the first words, with which the writing begins, are the freshest in memory. A single vector for a long sentence was the bottleneck, which attention removed a year later.
--- numpy
def translate(source, weights, start, end, limit):
    h = np.zeros(len(weights["read_u"]))
    for token in source: h = np.tanh(weights["source"][token] @ weights["read_w"] + h @ weights["read_u"])
    token, result = start, []
    while len(result) < limit and token != end or not result:
        h = np.tanh(weights["target"][token] @ weights["write_w"] + h @ weights["write_u"])
        token = int((h @ weights["out"]).argmax())
        result.append(token)
    return result
--- torch
def translate(source, weights, start, end, limit):
    def step(h, vectors, token, name): return torch.tanh(weights[vectors][token] @ weights[name + "_w"] + h @ weights[name + "_u"])
    h = torch.zeros(weights["read_u"].shape[0])
    for token in source: h = step(h, "source", token, "read")
    result = [start]
    for _ in range(limit):
        h = step(h, "target", result[-1], "write")
        result.append((h @ weights["out"]).argmax().item())
        if result[-1] == end: break
    return result[1:]
--- tests
[0, 1], {"source": [[1], [2]], "read_w": [[1]], "read_u": [[0.5]], "target": [[1], [-1], [0.5]], "write_w": [[1]], "write_u": [[-1]], "out": [[1, -1, 0.5]]}, 2, 1, 4
[1], {"source": [[1], [-2]], "read_w": [[1]], "read_u": [[1]], "target": [[1], [-1]], "write_w": [[1]], "write_u": [[-0.5]], "out": [[1, -1]]}, 0, 1, 3
i(0, 8, 6), {"source": n(8, 4), "read_w": n(4, 6), "read_u": n(6, 6), "target": n(9, 4), "write_w": n(4, 6), "write_u": n(6, 6), "out": n(6, 9)}, 0, 1, 12
i(0, 20, 15), {"source": n(20, 5), "read_w": n(5, 8), "read_u": n(8, 8), "target": n(15, 5), "write_w": n(5, 8), "write_u": n(8, 8), "out": n(8, 15)}, 0, 1, 20
=== Attention by Multiplication | easy | Natural Language Processing, Deep Learning, Attention | luong_attention(state: array, states: array, w: array, combine: array, kind: str) -> tuple(array, array)
While translating, look back at the sentence. `state` is the state of the writing network, and `states` has a row for each word that was read. The score of word `i` is

- `states[i] · state`, if `kind` is `dot`
- `states[i] · w · state`, if `kind` is `general`

The softmax of the scores gives the weights of the words, and the context is the sum of the rows of `states` with these weights. Put the context and then `state` next to each other in one vector `v`. The new state is `tanh(v · combine)`.

Return the weights and the new state.
--- paper
[Effective Approaches to Attention-based Neural Machine Translation](https://arxiv.org/abs/1508.04025) (2015)
--- notes
The first attention, a year earlier, used a small network for each score. A dot product needs no weights, and is one matrix multiplication for the whole sentence. Transformers kept it, divided by the square root of the size. With `general`, the two networks may use different spaces.
--- numpy
def luong_attention(state, states, w, combine, kind):
    z = states @ (w @ state if kind == "general" else state)
    p = np.exp(z - z.max())
    p /= p.sum()
    return p, np.tanh(np.concatenate([p @ states, state]) @ combine)
--- torch
def luong_attention(state, states, w, combine, kind):
    z = torch.einsum("ij,jk,k->i", states, w if kind == "general" else torch.eye(len(state)), state)
    p = z.softmax(0)
    context = (p[:, None] * states).sum(0)
    return p, torch.tanh(combine.T @ torch.cat([context, state]))
--- tests
[1, 0], [[1, 0], [0, 1]], [[1, 0], [0, 1]], [[1], [0], [0], [1]], "dot"
[1, 0], [[1, 0], [0, 1]], [[0, 1], [2, 0]], [[1], [0], [0], [1]], "general"
n(5), n(8, 5), n(5, 5), n(10, 4), "general"
n(6), n(12, 6), n(6, 6), n(12, 6), "dot"
=== Read Texts of Different Lengths | medium | Natural Language Processing, Deep Learning, Sequence Models | read_batch(x: array, lengths: ints, w: array, u: array) -> tuple(array, array)
A batch is a rectangle, but texts aren't equally long. `x` has the shape `(texts, steps, inputs)`, and text `i` only has `lengths[i]` real steps, at least one. What comes after them was filled in.

A recurrent network starts with zeros and computes `h ← tanh(x_t · w + h · u)`. The state of a text must not change any more after its last real step.

Return the final state of each text, and the mean of its states over the real steps. Compute one step for all texts at once.
--- notes
In each step, a mask chooses between the new and the old state. The filled steps then cost time, but change nothing. PyTorch's `pack_padded_sequence` saves this time, and sorting texts by length helps, too. A model that gives another answer if the same text is in a batch with longer ones has a mistake exactly here.
--- numpy
def read_batch(x, lengths, w, u):
    h = np.zeros((len(x), len(u)))
    total = np.zeros_like(h)
    for t in range(x.shape[1]):
        real = (t < lengths)[:, None]
        h = np.where(real, np.tanh(x[:, t] @ w + h @ u), h)
        total += real * h
    return h, total / lengths[:, None]
--- torch
def read_batch(x, lengths, w, u):
    last, mean = [], []
    for row, length in zip(x, lengths):
        states = [torch.zeros(u.shape[0])]
        for step in row[:length]: states.append(torch.tanh(step @ w + states[-1] @ u))
        last.append(states[-1])
        mean.append(torch.stack(states[1:]).mean(0))
    return torch.stack(last), torch.stack(mean)
--- tests
[[[1], [1]], [[1], [5]]], [2, 1], [[1]], [[0.5]]
[[[1, 0], [0, 1], [9, 9]]], [2], [[1, 0], [0, 1]], [[0, 1], [1, 0]]
n(4, 6, 3), [6, 2, 4, 1], n(3, 5), n(5, 5)
n(8, 12, 4), [1, 12, 7, 3, 9, 5, 11, 2], n(4, 6), n(6, 6)
=== Filters That Look for Phrases | medium | Natural Language Processing, Deep Learning | text_cnn(x: array, filters: arrays, biases: arrays, out: array) -> array
"Not bad at all" is a good review, but no single word says so. Small filters that slide over the text can learn such phrases. `x` has a row for each word. `filters[k]` has the shape `(count, width, size)`: several filters, each of which looks at `width` words in a row.

1. At each place where a filter fits, multiply it with the words below it, number by number, and add everything up. Add the filter's number in `biases[k]`, and replace negative values by 0.
2. Of each filter, keep only the largest value over all places.
3. Put these values next to each other, group by group, and multiply the vector with `out`. Return the softmax.
--- paper
[Convolutional Neural Networks for Sentence Classification](https://arxiv.org/abs/1408.5882) (2014)
--- notes
Taking the maximum makes the result independent of the length of the text and of where the phrase is. It is also very fast, since all places can be computed at once. The original had widths of 3, 4 and 5 with 100 filters each, and was a surprisingly strong baseline for years.
--- numpy
def text_cnn(x, filters, biases, out):
    values = []
    for f, b in zip(filters, biases):
        places = np.stack([x[i:i + f.shape[1]] for i in range(len(x) - f.shape[1] + 1)])
        values.append(np.maximum(np.einsum("pws,cws->pc", places, f) + b, 0).max(axis=0))
    z = np.concatenate(values) @ out
    p = np.exp(z - z.max())
    return p / p.sum()
--- torch
def text_cnn(x, filters, biases, out):
    values = [F.conv1d(x.T[None], f.transpose(1, 2), b).relu().amax(2)[0] for f, b in zip(filters, biases)]
    return (torch.cat(values) @ out).softmax(0)
--- tests
[[1, 0], [0, 1], [1, 1]], [[[[1, 0], [0, 1]]]], [[0]], [[1, -1]]
[[1], [2], [-1]], [[[[1]], [[-1]]], [[[1], [1]]]], [[0, 0], [-1]], [[1, 0], [0, 1], [1, 1]]
n(9, 4), [n(3, 2, 4), n(2, 3, 4)], [n(3), n(2)], n(5, 3)
n(20, 6), [n(4, 3, 6), n(4, 4, 6), n(4, 5, 6)], [n(4), n(4), n(4)], n(12, 5)
=== Copy or Write? | medium | Natural Language Processing, Deep Learning, Attention | pointer_generator(vocabulary: array, attention: array, source: ints, gate: float, coverage: array) -> tuple(array, float, array)
A summary needs names that aren't in the vocabulary of the network. So let it copy words from the text. In each step it has

- `vocabulary`: the probability of each known word,
- `attention`: how much it looks at each place of the text, which adds up to 1,
- `source`: the number of the word at each place. Numbers from `len(vocabulary)` on are words that are only in this text,
- `gate`: the probability of writing instead of copying.

The probability of a word is `gate` times its value in `vocabulary` (0 if it isn't known), plus `1 − gate` times the attention on all places where it is. Return it for all numbers up to the largest one of either kind.

To keep it from repeating itself, `coverage` has the sum of the attention of all earlier steps. The extra loss is the sum over all places of the smaller one of `attention` and `coverage`. Return it second, and the new coverage third.
--- paper
[Get To The Point: Summarization with Pointer-Generator Networks](https://arxiv.org/abs/1704.04368) (2017)
--- notes
`np.add.at` adds the attention of a word that is in the text several times. The extra loss is large if the network looks again at what it has already covered, so it learns to go on. Large models still copy, but learn it by themselves: some of their attention heads do nothing else.
--- numpy
def pointer_generator(vocabulary, attention, source, gate, coverage):
    p = np.zeros(max(len(vocabulary), source.max() + 1))
    p[:len(vocabulary)] = gate * vocabulary
    np.add.at(p, source, (1 - gate) * attention)
    return p, np.minimum(attention, coverage).sum(), coverage + attention
--- torch
def pointer_generator(vocabulary, attention, source, gate, coverage):
    size = max(len(vocabulary), int(source.max()) + 1)
    copied = attention @ F.one_hot(source, size).double()
    written = F.pad(vocabulary, (0, size - len(vocabulary)))
    return torch.lerp(copied, written, gate), torch.stack([attention, coverage]).amin(0).sum(), attention + coverage
--- tests
[0.5, 0.3, 0.2], [0.6, 0.3, 0.1], [1, 3, 1], 0.8, [0, 0, 0]
[1.0, 0.0], [0.5, 0.5], [0, 1], 0.5, [0.7, 0.3]
prob(10), prob(8), i(0, 13, 8), 0.35, u(0, 2, 8)
prob(30), prob(25), i(0, 20, 25), 0.9, u(0, 0.1, 25)
=== Parse a Sentence With a Stack | medium | Natural Language Processing, Stack, Simulation | parse_actions(words: list, actions: list) -> list
In a dependency tree, each word hangs on another one: in "she eats fish", both others hang on "eats". A fast parser builds it with a stack in a single pass. The words have the numbers 1, 2, …, and 0 is the root. At first, the stack has only 0, and all words wait in order. The actions are:

- `shift`: put the next waiting word on the stack.
- `left`: the second word from the top hangs on the top one. Remove it.
- `right`: the top word hangs on the second one. Remove it.

All actions are possible, and 0 is never removed. Return for each word the number of the one it hangs on, or −1 if it has none yet.
--- paper
[A Fast and Accurate Dependency Parser using Neural Networks](https://aclanthology.org/D14-1082/) (2014)
--- notes
A sentence with `n` words needs exactly `2n` actions: each word is put on the stack once and removed once. The parser only has to learn which action is next, from the words at the top of the stack and the next ones. This way, only trees without crossing lines can be built. Other parsers score all pairs and look for the best tree.
--- numpy
def parse_actions(words, actions):
    heads, stack, waiting = [-1] * (len(words) + 1), [0], 1
    for action in actions:
        if action == "shift":
            stack.append(waiting)
            waiting += 1
        elif action == "left": heads[stack.pop(-2)] = stack[-1]
        else:
            word = stack.pop()
            heads[word] = stack[-1]
    return heads[1:]
--- expect
[2, 0, 2]
[2, -1, -1]
[2, 3, 0, 5, 3, 5]
[0, 1, 2, 3]
[4, 4, 4, 0]
--- tests
["she", "eats", "fish"], ["shift", "shift", "left", "shift", "right", "right"]
["the", "dog", "barks"], ["shift", "shift", "left"]
["my", "cat", "eats", "fresh", "fish", "daily"], ["shift", "shift", "left", "shift", "left", "shift", "shift", "left", "shift", "right", "right", "right"]
["a", "b", "c", "d"], ["shift"] * 4 + ["right"] * 4
["a", "b", "c", "d"], ["shift"] * 4 + ["left"] * 3 + ["right"]
=== Parse With a Grammar | hard | Natural Language Processing, Dynamic Programming, Tree | best_tree(words: list, rules: list, lexicon: list, start: str) -> tuple(str, float)
"I saw the man with the telescope": who has it? A grammar with probabilities finds the most likely structure. `rules` has items `[A, B, C, p]`: a part `A` consists of a `B` followed by a `C`, with the probability `p`. `lexicon` has items `[A, word, p]`: `A` is this word.

The probability of a tree is the product of all rules and words in it. Find the most likely tree that has `start` at the top, and all `words` in order. Write it as `(A word)` for a word, and as `(A left right)` for a rule, for example `(S (NP she) (VP sleeps))`.

Return the tree and its probability, or an empty text and 0 if there is none. Only one tree is the best.
--- notes
This is the CYK algorithm: for each piece of the sentence, from short to long, keep the best tree for each symbol, trying all places where it can be cut in two. That takes `n³` steps, times the number of rules. The rules must have exactly two parts, but every grammar can be rewritten this way.
--- numpy
def best_tree(words, rules, lexicon, start):
    n = len(words)
    table = collections.defaultdict(dict)
    def offer(i, j, symbol, p, tree):
        if p > table[i, j].get(symbol, (0, ""))[0]: table[i, j][symbol] = (p, tree)
    for i, word in enumerate(words):
        for symbol, known, p in lexicon:
            if known == word: offer(i, i + 1, symbol, p, f"({symbol} {word})")
    for size in range(2, n + 1):
        for i in range(n - size + 1):
            j = i + size
            for cut in range(i + 1, j):
                for a, b, c, p in rules:
                    if b in table[i, cut] and c in table[cut, j]:
                        (q, left), (r, right) = table[i, cut][b], table[cut, j][c]
                        offer(i, j, a, p * q * r, f"({a} {left} {right})")
    p, tree = table[0, n].get(start, (0.0, ""))
    return tree, p
--- check
def best_tree(words, rules, lexicon, start):
    @functools.lru_cache(None)
    def best(symbol, i, j):
        options = [(0.0, "")]
        if j - i == 1: options += [(p, f"({symbol} {words[i]})") for s, w, p in lexicon if s == symbol and w == words[i]]
        for a, b, c, p in rules:
            if a != symbol: continue
            for cut in range(i + 1, j):
                left, right = best(b, i, cut), best(c, cut, j)
                if left[0] and right[0]: options.append((p * left[0] * right[0], f"({a} {left[1]} {right[1]})"))
        return max(options, key=lambda option: option[0])
    p, tree = best(start, 0, len(words))
    return tree, p
--- tests
["she", "eats", "fish"], [["S", "NP", "VP", 1.0], ["VP", "V", "NP", 0.6]], [["NP", "she", 0.4], ["NP", "fish", 0.2], ["V", "eats", 0.5], ["VP", "eats", 0.1]], "S"
["fish", "she"], [["S", "NP", "VP", 1.0], ["VP", "V", "NP", 0.6]], [["NP", "she", 0.4], ["NP", "fish", 0.2], ["V", "eats", 0.5]], "S"
"i saw the man with the telescope".split(), [["S", "NP", "VP", 1.0], ["NP", "D", "N", 0.5], ["NP", "NP", "PP", 0.2], ["VP", "V", "NP", 0.6], ["VP", "VP", "PP", 0.3], ["PP", "P", "NP", 1.0]], [["NP", "i", 0.3], ["V", "saw", 0.7], ["D", "the", 0.9], ["N", "man", 0.4], ["N", "telescope", 0.1], ["P", "with", 0.6]], "S"
"i saw the man with the telescope".split(), [["S", "NP", "VP", 1.0], ["NP", "D", "N", 0.5], ["NP", "NP", "PP", 0.4], ["VP", "V", "NP", 0.6], ["VP", "VP", "PP", 0.1], ["PP", "P", "NP", 1.0]], [["NP", "i", 0.3], ["V", "saw", 0.7], ["D", "the", 0.9], ["N", "man", 0.4], ["N", "telescope", 0.1], ["P", "with", 0.6]], "S"
["time", "flies"], [["S", "N", "V", 0.8], ["S", "V", "N", 0.3]], [["N", "time", 0.5], ["V", "time", 0.1], ["N", "flies", 0.2], ["V", "flies", 0.3]], "S"
=== Which Word Is Which? | hard | Natural Language Processing, Probability, Hash Table | learn_translations(pairs: list, rounds: int) -> tuple(list, list, array)
From pairs of sentences alone, a machine can learn which words are translations of each other. `pairs` has items `[source, target]`, with words separated by spaces. Let `t(f | e)` be the probability that the source word `e` becomes the target word `f`. At first, all have the same value, 1 divided by the number of different target words. Then repeat `rounds` times, at least once:

1. For each pair of sentences, and each target word `f` in it, share one count among all source words `e` of its partner, in proportion to `t(f | e)`. A word that is there twice gets its share twice.
2. The new `t(f | e)` is the sum of all counts for `e` and `f`, divided by the sum of all counts for `e`.

Return all source words and all target words, both in alphabetical order, and the matrix of `t`, with a row for each source word.
--- paper
[The Mathematics of Statistical Machine Translation: Parameter Estimation](https://aclanthology.org/J93-2003/) (1993)
--- notes
"das Haus / the house" and "das Buch / the book" together show that "das" is "the": it explains both. Then "Haus" must be "house". This is expectation maximization, and here it always finds the best solution. IBM's five models were the basis of machine translation for twenty years, and their word pairs are still used to check translations.
--- numpy
def learn_translations(pairs, rounds):
    pairs = [(source.split(), target.split()) for source, target in pairs]
    sources, targets = (sorted({word for pair in pairs for word in pair[side]}) for side in (0, 1))
    row, column = ({word: i for i, word in enumerate(words)} for words in (sources, targets))
    pairs = [([row[e] for e in source], [column[f] for f in target]) for source, target in pairs]
    t = np.full((len(sources), len(targets)), 1 / len(targets))
    for _ in range(rounds):
        counts = np.zeros_like(t)
        for source, target in pairs:
            part = t[np.ix_(source, target)]
            np.add.at(counts, np.ix_(source, target), part / part.sum(axis=0))
        t = counts / counts.sum(axis=1, keepdims=True)
    return sources, targets, t
--- check
def learn_translations(pairs, rounds):
    pairs = [(a.split(), b.split()) for a, b in pairs]
    sources, targets = sorted(set(sum((a for a, _ in pairs), []))), sorted(set(sum((b for _, b in pairs), [])))
    t = {(e, f): 1 / len(targets) for e in sources for f in targets}
    for _ in range(rounds):
        counts = dict.fromkeys(t, 0.0)
        for a, b in pairs:
            for f in b:
                total = math.fsum(t[e, f] for e in a)
                for e in a: counts[e, f] += t[e, f] / total
        t = {(e, f): counts[e, f] / math.fsum(counts[e, g] for g in targets) for e, f in t}
    return sources, targets, [[t[e, f] for f in targets] for e in sources]
--- tests
[["das Haus", "the house"], ["das Buch", "the book"]], 1
[["das Haus", "the house"], ["das Buch", "the book"], ["ein Buch", "a book"]], 10
[["la casa", "the house"], ["casa verde", "green house"], ["la la", "the the"]], 3
[[" ".join(pick(["a", "b", "c", "d", "e"], 4)), " ".join(pick(["v", "w", "x", "y", "z"], 5))] for _ in range(8)], 5
=== Who Did What? | medium | Natural Language Processing, Tree | facts(words: list, heads: list, labels: list) -> list
Turn a parsed sentence into facts for a database. Word `i`, counted from 1, hangs on the word `heads[i − 1]`, or on none if this is 0, and `labels[i − 1]` says how:

- `nsubj` is the subject of the word it hangs on, and `obj` its object.
- `compound` belongs to the word it hangs on, which comes later: "New" hangs on "York".
- `conj` stands for "and": it does the same as the word it hangs on. If that one is a subject or an object, so is this one, for the same verb. This can go on over several words.

For each word that has at least one subject and one object, in the order of the sentence, return `[subject, verb, object]` for all its subjects, and for each of them all its objects, also in the order of the sentence. Write a subject or object together with the words that directly hang on it as `compound`, in the order of the sentence and joined by spaces.
--- notes
Follow `conj` upwards until another label appears: this gives the role and the verb. Such rules are the oldest way to extract facts, still easy to check and to repair. They break with passive sentences, where the subject is the one to whom something is done, so real systems have more rules, or ask a language model.
--- numpy
def facts(words, heads, labels):
    children = collections.defaultdict(list)
    for i, (head, label) in enumerate(zip(heads, labels), 1):
        name = [j for j in range(1, len(words) + 1) if heads[j - 1] == i and labels[j - 1] == "compound"] + [i]
        while label == "conj": head, label = heads[head - 1], labels[head - 1]
        children[head, label].append(" ".join(words[j - 1] for j in sorted(name)))
    return [[subject, words[verb - 1], other] for verb in range(1, len(words) + 1)
            for subject in children[verb, "nsubj"] for other in children[verb, "obj"]]
--- expect
[["Ann", "founded", "Acme Labs"]]
[["Ann", "likes", "tea"], ["Ann", "likes", "milk"], ["Bob", "likes", "tea"], ["Bob", "likes", "milk"]]
[]
[["cats", "eat", "fish"], ["dogs", "chase", "cats"]]
[["a", "sees", "b"], ["a", "sees", "c"], ["a", "sees", "d"]]
--- tests
["Ann", "founded", "Acme", "Labs"], [2, 0, 4, 2], ["nsubj", "root", "compound", "obj"]
["Ann", "and", "Bob", "likes", "tea", "and", "milk"], [4, 3, 1, 0, 4, 7, 5], ["nsubj", "cc", "conj", "root", "obj", "cc", "conj"]
["it", "rains"], [2, 0], ["nsubj", "root"]
["cats", "eat", "fish", "but", "dogs", "chase", "cats"], [2, 0, 2, 6, 6, 2, 6], ["nsubj", "root", "obj", "cc", "nsubj", "conj", "obj"]
["a", "sees", "b", "c", "d"], [2, 0, 2, 3, 4], ["nsubj", "root", "obj", "conj", "conj"]
=== The Way Between Two Words | medium | Natural Language Processing, Tree | word_path(words: list, heads: list, a: int, b: int) -> list
How are two names in a sentence related? Often, the shortest way between them in the tree has all that matters. Word `i`, counted from 1, hangs on the word `heads[i − 1]`, and exactly one word hangs on 0, which is no word.

Return the words on the way from word `a` to word `b`, including both. Put `^` before each step up, to the word that another one hangs on, and `v` before each step down, as items of their own: `["Ann", "^", "founded", "v", "Acme"]`.
--- notes
Collect the way from `a` up to the top. Then go up from `b` until one of these words appears: that is where both ways meet, the lowest common ancestor. In "Ann, who was born in Oslo, founded Acme", the way between Ann and Acme skips the birth. Classifiers for relations did much better with only these words.
--- numpy
def word_path(words, heads, a, b):
    up = [a]
    while heads[up[-1] - 1]: up.append(heads[up[-1] - 1])
    down = [b]
    while down[-1] not in up: down.append(heads[down[-1] - 1])
    result = [words[a - 1]]
    for i in up[1:up.index(down[-1]) + 1]: result += ["^", words[i - 1]]
    for i in down[-2::-1]: result += ["v", words[i - 1]]
    return result
--- check
def word_path(words, heads, a, b):
    links = collections.defaultdict(list)
    for i, head in enumerate(heads, 1):
        if head:
            links[i].append(("^", head))
            links[head].append(("v", i))
    queue, seen = collections.deque([(a, [words[a - 1]])]), {a}
    while queue:
        i, path = queue.popleft()
        if i == b: return path
        for sign, j in links[i]:
            if j not in seen:
                seen.add(j)
                queue.append((j, path + [sign, words[j - 1]]))
--- tests
["Ann", "founded", "Acme"], [2, 0, 2], 1, 3
["Ann", "born", "in", "Oslo", "founded", "Acme", "Labs"], [5, 1, 2, 3, 0, 7, 5], 4, 6
["the", "old", "dog"], [3, 3, 0], 3, 1
["a", "b", "c", "d", "e"], [2, 3, 4, 5, 0], 1, 4
["a"], [0], 1, 1
[f"w{j}" for j in range(1, 31)], [0] + [i(1, j) for j in range(2, 31)], 29, 30
