=== Recognize Classes From a Few Examples | medium | Deep Learning, Few-Shot Learning | prototypes(support: array, labels: ints, queries: array, targets: ints) -> tuple(array, float, float)
A new class with only five pictures: too few to train on. But if a network already turns pictures into good vectors, the mean of the five is enough.

`support` has the vectors of the examples, and `labels` their classes `0, …, k − 1`, each of which appears. The prototype of a class is the mean of its vectors. The logits of a query are the negative **squared** Euclidean distances to all prototypes.

Return the softmax of these logits, the mean cross-entropy with `targets`, and the share of queries whose most likely class is right.
--- paper
[Prototypical Networks for Few-shot Learning](https://arxiv.org/abs/1703.05175) (2017)
--- notes
In training, each step plays the same game: pick a few classes at random, a few examples of each, and some queries. With squared distances this is a linear classifier whose weights are the prototypes, since `|x|²` is the same for every class.
--- numpy
def prototypes(support, labels, queries, targets):
    centers = np.stack([support[labels == c].mean(axis=0) for c in range(labels.max() + 1)])
    z = -((queries[:, None] - centers) ** 2).sum(axis=2)
    p = np.exp(z - z.max(axis=1, keepdims=True))
    p /= p.sum(axis=1, keepdims=True)
    return p, -np.log(p[np.arange(len(p)), targets]).mean(), (p.argmax(axis=1) == targets).mean()
--- torch
def prototypes(support, labels, queries, targets):
    one = F.one_hot(labels).double()
    centers = (one / one.sum(0)).T @ support
    z = 2 * queries @ centers.T - centers.square().sum(1)
    return z.softmax(1), F.cross_entropy(z, targets), (z.argmax(1) == targets).double().mean()
--- tests
[[0, 0], [2, 0], [0, 2]], [0, 0, 1], [[1, 0], [0, 1]], [0, 1]
[[1], [3]], [1, 0], [[1.5]], [0]
n(9, 4), [0, 1, 2] * 3, n(6, 4), i(0, 3, 6)
(0.6 * np.array(n(20, 8))).round(2).tolist(), [0, 1, 2, 3] * 5, (0.6 * np.array(n(12, 8))).round(2).tolist(), i(0, 4, 12)
=== Learn to Learn With MAML | hard | Deep Learning, Few-Shot Learning, Calculus | maml(w: array, xs: arrays, ys: arrays, queries: arrays, answers: arrays, inner: float, outer: float) -> tuple(array, array)
Find weights from which any new task can be learned in a single step.

The model is linear, `x · w`, and the loss `L` of a set the mean squared error. For each task `t`, with the set `xs[t]`, `ys[t]` to learn from, and `queries[t]`, `answers[t]` to check:

1. Take a step on the first set: `w_t = w − inner · ∇L(w)`.
2. Look at the loss of `w_t` on the second set.

The gradient of this loss with respect to the **original** `w` goes through the step, and so contains the second derivatives `H = 2/n · xᵀ x` of the first set:

```math
g_t = (I - inner \cdot H) \, \nabla L_{query}(w_t)
```

Return `w − outer · (mean of all g_t)`, and the loss on the second set for each task, before this last step.
--- paper
[Model-Agnostic Meta-Learning for Fast Adaptation of Deep Networks](https://arxiv.org/abs/1703.03400) (2017)
--- notes
Leaving out `H` is called first-order MAML: much cheaper, and in practice nearly as good. The result isn't good at any task by itself, but close to being good at all of them.
--- numpy
def maml(w, xs, ys, queries, answers, inner, outer):
    total, losses = 0, []
    for x, y, q, a in zip(xs, ys, queries, answers):
        fast = w - inner * 2 / len(x) * x.T @ (x @ w - y)
        error = q @ fast - a
        losses.append((error ** 2).mean())
        g = 2 / len(q) * q.T @ error
        total += g - inner * 2 / len(x) * x.T @ (x @ g)
    return w - outer * total / len(xs), losses
--- torch
def maml(w, xs, ys, queries, answers, inner, outer):
    loss = lambda w, x, y: F.mse_loss(x @ w, y)
    def task(w, x, y, q, a):
        return loss(w - inner * torch.func.grad(loss)(w, x, y), q, a)
    pairs = [torch.func.grad_and_value(task)(w, *sets) for sets in zip(xs, ys, queries, answers)]
    return w - outer * torch.stack([g for g, _ in pairs]).mean(0), [value for _, value in pairs]
--- tests
[0], [[[1]]], [[1]], [[[1]]], [[2]], 0.25, 0.1
[1, 0], [[[1, 0], [0, 1]]], [[0, 0]], [[[1, 1]]], [[1]], 0.5, 0.5
n(3), [n(5, 3), n(4, 3)], [n(5), n(4)], [n(6, 3), n(6, 3)], [n(6), n(6)], 0.1, 0.05
n(6), [n(10, 6) for _ in range(4)], [n(10) for _ in range(4)], [n(8, 6) for _ in range(4)], [n(8) for _ in range(4)], 0.05, 0.1
=== Features That Hide Where They Come From | medium | Deep Learning, Transfer Learning, Calculus | domain_gradients(x: array, labels: array, domains: array, w: array, a: array, b: array, strength: float) -> tuple(float, float, array)
There are labels for drawn digits, but not for photographed ones. Find features that solve the task, and from which nobody can tell which of the two worlds a picture is from.

The features are `h = tanh(x · w)`. Two parts look at them:

- the task: `sigmoid(h · a)`, with the mean binary cross-entropy against `labels`, only over examples with the domain 0,
- the judge: `sigmoid(h · b)`, with the mean binary cross-entropy against `domains` (0 or 1), over all examples.

The judge learns as usual, but its gradient changes its sign before it reaches `w`. Return both losses, and the gradient for `w`: that of the task minus `strength` times that of the judge.
--- paper
[Domain-Adversarial Training of Neural Networks](https://arxiv.org/abs/1505.07818) (2015)
--- notes
In PyTorch, it is a tiny layer that does nothing going forward, and multiplies with `−strength` going backward. Then one usual backward pass trains everything at once. It is the same game as in a GAN, but without taking turns.
--- numpy
def domain_gradients(x, labels, domains, w, a, b, strength):
    h, own = np.tanh(x @ w), domains == 0
    def part(rows, target, weights):
        z = h[rows] @ weights
        loss = (np.logaddexp(0, z) - target * z).mean()
        back = (1 / (1 + np.exp(-z)) - target)[:, None] * weights / len(z)
        return loss, x[rows].T @ (back * (1 - h[rows] ** 2))
    task, g1 = part(own, labels[own], a)
    judge, g2 = part(own | True, domains, b)
    return task, judge, g1 - strength * g2
--- torch
def domain_gradients(x, labels, domains, w, a, b, strength):
    class Reverse(torch.autograd.Function):
        @staticmethod
        def forward(ctx, x): return x.view_as(x)
        @staticmethod
        def backward(ctx, g): return -strength * g
    w = w.clone().requires_grad_(True)
    h = (x @ w).tanh()
    task = F.binary_cross_entropy_with_logits(h[domains == 0] @ a, labels[domains == 0])
    judge = F.binary_cross_entropy_with_logits(Reverse.apply(h) @ b, domains)
    (task + judge).backward()
    return task.detach(), judge.detach(), w.grad
--- tests
[[1], [2]], [1, 0], [0, 1], [[0]], [1], [1], 1.0
[[1, 0], [0, 1]], [1, 0], [0, 1], [[1, 0], [0, 1]], [1, 1], [0, 0], 0.5
n(10, 4), [float(v) for v in i(0, 2, 10)], [float(j % 2) for j in range(10)], n(4, 3), n(3), n(3), 0.3
n(30, 6), [float(v) for v in i(0, 2, 30)], [float(j % 3 == 0) for j in range(30)], n(6, 8), n(8), n(8), 1.0
=== Fool a Network, Then Teach It | medium | Deep Learning, Robustness, Calculus | adversarial(x: array, y: array, w: array, epsilon: float, step: float, rounds: int) -> tuple(array, array, array)
A change that nobody can see can turn a panda into a gibbon. Find such changes for a classifier that computes `z = x · w`, with labels `y` of −1 and 1, and the loss `ln(1 + e^{−y z})` for each row.

- **One step (FGSM):** `x + epsilon · sign(gradient of the loss with respect to x)`
- **Many steps (PGD):** begin with `x`. Repeat `rounds` times: add `step · sign(gradient)`, then limit every number to at most `epsilon` away from the original `x`, and to the range from 0 to 1, since these are pixels.

`sign(0)` is 0. Return the picture after one step (not limited to 0…1), the one after many steps, and the loss of each row for the second one, on which a robust network is then trained.
--- paper
[Towards Deep Learning Models Resistant to Adversarial Attacks](https://arxiv.org/abs/1706.06083) (2017)
--- notes
Many tiny changes, each in the bad direction, add up: with 100 000 pixels, a change of 1 % each is a lot. The sign uses the whole allowed range for each pixel. Training on such pictures costs as many extra passes as there are rounds, and some accuracy on normal pictures.
--- numpy
def adversarial(x, y, w, epsilon, step, rounds):
    direction = lambda x: np.sign(-(y / (1 + np.exp(y * (x @ w))))[:, None] * w)
    changed = x
    for _ in range(rounds):
        changed = changed + step * direction(changed)
        changed = np.clip(np.clip(changed, x - epsilon, x + epsilon), 0, 1)
    return x + epsilon * direction(x), changed, np.logaddexp(0, -y * (changed @ w))
--- torch
def adversarial(x, y, w, epsilon, step, rounds):
    loss = lambda x: F.soft_margin_loss(x @ w, y, reduction="none")
    direction = torch.func.grad(lambda x: loss(x).sum())
    delta = torch.zeros_like(x)
    for _ in range(rounds):
        delta = (delta + step * direction(x + delta).sign()).clamp(-epsilon, epsilon)
        delta = (x + delta).clamp(0, 1) - x
    return x + epsilon * direction(x).sign(), x + delta, loss(x + delta)
--- tests
[[0.5, 0.5]], [1], [1, -2], 0.1, 0.05, 1
[[0, 1], [0.3, 0.6]], [1, -1], [2, 0], 0.2, 0.15, 3
u(0, 1, 5, 6), [1 if v else -1 for v in b(5)], n(6), 0.1, 0.03, 5
u(0, 1, 12, 20), [1 if v else -1 for v in b(12)], n(20), 0.05, 0.02, 4
=== A Teacher Made of the Student | medium | Deep Learning, Self-Supervised Learning | mean_teacher(student: array, teacher: array, x: array, noisy: array, decay: float, rate: float, weight: float) -> tuple(float, array, array)
Two networks with the same form: the student learns, and the teacher is a slow average of the student. The student should say the same as the teacher, even when it sees a noisy picture. No labels are needed.

Both compute `softmax(x · weights)`. The teacher sees `x` and the student `noisy`.

1. The loss is `weight` times the mean squared difference between both results, over all examples and classes.
2. The student takes a step of gradient descent with the step size `rate`. No gradient reaches the teacher.
3. Then the teacher becomes `decay · teacher + (1 − decay) · student`, with the new student.

Return the loss, the new student and the new teacher.
--- paper
[Mean teachers are better role models: Weight-averaged consistency targets improve semi-supervised deep learning results](https://arxiv.org/abs/1703.01780) (2017)
--- notes
An average of many versions is better than each of them, so the student has something to learn from. The weight of this loss begins near 0, since at first the teacher knows nothing. BYOL, MoCo and DINO all have such a slow twin.
--- numpy
def mean_teacher(student, teacher, x, noisy, decay, rate, weight):
    def softmax(z):
        p = np.exp(z - z.max(axis=1, keepdims=True))
        return p / p.sum(axis=1, keepdims=True)
    p = softmax(noisy @ student)
    error = p - softmax(x @ teacher)
    g = 2 * weight / error.size * error
    student = student - rate * noisy.T @ (p * (g - (g * p).sum(axis=1, keepdims=True)))
    return weight * (error ** 2).mean(), student, decay * teacher + (1 - decay) * student
--- torch
def mean_teacher(student, teacher, x, noisy, decay, rate, weight):
    target = (x @ teacher).softmax(1)
    gradient, loss = torch.func.grad_and_value(lambda s: weight * F.mse_loss((noisy @ s).softmax(1), target))(student)
    student = student - rate * gradient
    return loss, student, torch.lerp(student, teacher, decay)
--- tests
[[1, 0]], [[0, 0]], [[1]], [[1]], 0.5, 1.0, 1.0
[[1, 0], [0, 1]], [[1, 0], [0, 1]], [[1, 0]], [[0, 1]], 0.9, 2.0, 1.0
n(4, 3), n(4, 3), n(8, 4), n(8, 4), 0.99, 0.5, 10.0
n(7, 5), n(7, 5), n(20, 7), n(20, 7), 0.9, 1.0, 50.0
=== Learn Without Labels Like DINO | hard | Deep Learning, Self-Supervised Learning, Computer Vision | dino(student: array, teacher: array, center: array, student_temperature: float, teacher_temperature: float, momentum: float) -> tuple(float, array)
Student and teacher see different parts of the same pictures, and the student should give the same answer. The danger is that both always say the same thing for every picture.

`teacher` has the logits for two large parts, with the shape `(2, pictures, size)`, and `student` for the same two and some small ones after them, `(parts, pictures, size)`.

- The teacher's probabilities are `softmax((teacher − center) / teacher_temperature)`, and the student's `softmax(student / student_temperature)`.
- The loss is the cross-entropy `−Σ p_teacher · ln p_student`, as the mean over all pictures and all pairs of a teacher part and a student part that are **not the same part**.
- The new center is `momentum · center + (1 − momentum) · (mean of teacher over parts and pictures)`.

Return the loss, computed with the old center, and the new center.
--- paper
[Emerging Properties in Self-Supervised Vision Transformers](https://arxiv.org/abs/2104.14294) (2021)
--- notes
Subtracting the center stops one output from winning for all pictures. The low temperature of the teacher (0.04, against 0.1) stops all outputs from being the same. Each alone would lead to the other failure. The attention of a network trained in this way finds the outlines of objects by itself.
--- numpy
def dino(student, teacher, center, student_temperature, teacher_temperature, momentum):
    def log_softmax(z):
        z = z - z.max(axis=-1, keepdims=True)
        return z - np.log(np.exp(z).sum(axis=-1, keepdims=True))
    p, q = np.exp(log_softmax((teacher - center) / teacher_temperature)), log_softmax(student / student_temperature)
    losses = [-(p[i] * q[j]).sum(axis=1).mean() for i in range(2) for j in range(len(q)) if i != j]
    return np.mean(losses), momentum * center + (1 - momentum) * teacher.mean(axis=(0, 1))
--- torch
def dino(student, teacher, center, student_temperature, teacher_temperature, momentum):
    p = ((teacher - center) / teacher_temperature).softmax(2)
    q = (student / student_temperature).log_softmax(2)
    pairs = -torch.einsum("ibk,jbk->ij", p, q) / p.shape[1]
    others = ~torch.eye(*pairs.shape, dtype=torch.bool)
    return pairs[others].mean(), torch.lerp(teacher.flatten(0, 1).mean(0), center, momentum)
--- tests
[[[1, 0]], [[0, 1]]], [[[1, 0]], [[0, 1]]], [0, 0], 1.0, 1.0, 0.5
[[[1, 0]], [[1, 0]], [[0, 0]]], [[[2, 0]], [[2, 0]]], [1, 0], 1.0, 0.5, 0.9
n(4, 3, 5), n(2, 3, 5), n(5), 0.5, 0.2, 0.9
n(6, 8, 10), n(2, 8, 10), n(10), 0.2, 0.1, 0.99
=== Pull Together Whatever Has the Same Label | medium | Deep Learning, Loss Function, Self-Supervised Learning | supervised_contrastive(x: array, labels: ints, temperature: float) -> float
Contrastive learning treats every other picture as different, even if both show a dog. With labels, all pictures of the same class can pull each other.

Make each row of `x` length 1, and let `s_{ij} = x_i · x_j / temperature`. For each row `i`, with `P(i)` as all other rows with the same label:

```math
L_i = -\frac{1}{|P(i)|} \sum_{p \in P(i)} \ln \frac{e^{s_{ip}}}{\sum_{a \ne i} e^{s_{ia}}}
```

Return the mean of `L_i` over all rows that have at least one partner. There is at least one such row.
--- paper
[Supervised Contrastive Learning](https://arxiv.org/abs/2004.11362) (2020)
--- notes
The sum over the partners is outside the logarithm, so each of them has to be close, not only the nearest. If every row has exactly one partner, this is the loss of SimCLR. Afterwards the last layer is thrown away, and a linear classifier is trained on the features before it.
--- numpy
def supervised_contrastive(x, labels, temperature):
    x = x / np.linalg.norm(x, axis=1, keepdims=True)
    s = x @ x.T / temperature
    losses = []
    for i in range(len(x)):
        others = np.arange(len(x)) != i
        partners = others & (labels == labels[i])
        if partners.any():
            top = s[i][others].max()
            losses.append(top + np.log(np.exp(s[i][others] - top).sum()) - s[i][partners].mean())
    return np.mean(losses)
--- torch
def supervised_contrastive(x, labels, temperature):
    x = F.normalize(x, dim=1)
    itself = torch.eye(len(x), dtype=torch.bool)
    log = (x @ x.T / temperature).masked_fill(itself, -torch.inf).log_softmax(1).masked_fill(itself, 0)
    same = (labels[:, None] == labels) & ~itself
    count = same.sum(1)
    return -((log * same).sum(1)[count > 0] / count[count > 0]).mean()
--- tests
[[1, 0], [1, 0], [0, 1]], [0, 0, 1], 1.0
[[2, 0], [0, 3], [1, 1]], [5, 5, 5], 0.5
n(8, 4), [0, 1, 0, 1, 2, 2, 0, 3], 0.5
n(20, 10), i(0, 4, 20), 0.1
=== Hide Words for BERT | medium | Deep Learning, Self-Supervised Learning, Natural Language Processing | mask_words(tokens: ints, special: ints, mask: int, pick: array, action: array, random: ints, share: float) -> tuple(ints, ints)
BERT learns language by filling gaps. Make them. For each position `t` of `tokens`:

- If the token is one of `special`, or `pick[t] >= share`, it stays as it is, and the answer for it is −100, which means "don't care".
- Otherwise the answer is the token itself. What the network sees there depends on `action[t]`: below 0.8 the token `mask`, from 0.8 to below 0.9 the token `random[t]`, and from 0.9 on the original token.

Return what goes in, and the answers.
--- paper
[BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding](https://arxiv.org/abs/1810.04805) (2018)
--- notes
The usual share is 0.15. If the gaps were always marked, the network could ignore all other positions, so it must not be sure that a word is right just because it is there. Later models hide whole words or longer pieces, which is harder and works better.
--- numpy
def mask_words(tokens, special, mask, pick, action, random, share):
    chosen = ~np.isin(tokens, special) & (pick < share)
    shown = np.where(action < 0.8, mask, np.where(action < 0.9, random, tokens))
    return np.where(chosen, shown, tokens), np.where(chosen, tokens, -100)
--- torch
def mask_words(tokens, special, mask, pick, action, random, share):
    seen, answers = tokens.clone(), torch.full_like(tokens, -100)
    for t in range(len(tokens)):
        if pick[t] < share and int(tokens[t]) not in special.tolist():
            answers[t] = tokens[t]
            if action[t] < 0.8: seen[t] = mask
            elif action[t] < 0.9: seen[t] = random[t]
    return seen, answers
--- tests
[1, 7, 8, 2], [1, 2], 3, [0, 0, 0.9, 0], [0, 0.5, 0, 0], [9, 9, 9, 9], 0.5
[5, 6, 7], [0], 4, [0.1, 0.1, 0.1], [0.79, 0.85, 0.95], [8, 9, 10], 0.15
[1] + i(5, 100, 28) + [2], [0, 1, 2], 3, u(0, 1, 30), u(0, 1, 30), i(5, 100, 30), 0.3
i(0, 50, 80), [0, 1, 2, 3], 4, u(0, 1, 80), u(0, 1, 80), i(5, 50, 80), 0.5
=== Hide Parts of a Sound | easy | Deep Learning, Augmentation | spec_augment(x: array, frequencies: ints, times: ints, replace: str) -> tuple(array, float)
Data augmentation makes many examples from one. For speech, the simplest way works very well: cover some stripes of the picture of the sound.

`x` has a row for each frequency and a column for each moment. `frequencies` has rows `[start, length]` of rows to hide, and `times` the same for columns. Stripes may overlap or go beyond the end.

Replace what is hidden with 0 if `replace` is `"zero"`, or with the mean of the original `x` if it is `"mean"`. Return the result, and the share of numbers that are hidden.
--- paper
[SpecAugment: A Simple Data Augmentation Method for Automatic Speech Recognition](https://arxiv.org/abs/1904.08779) (2019)
--- notes
The network can't rely on a single pitch or syllable any more. For pictures, the same idea is called Cutout or random erasing. Augmentation is only for training, and must not change what the right answer is.
--- numpy
def spec_augment(x, frequencies, times, replace):
    hidden = np.zeros(x.shape, dtype=bool)
    for start, length in frequencies: hidden[start:start + length] = True
    for start, length in times: hidden[:, start:start + length] = True
    return np.where(hidden, x.mean() if replace == "mean" else 0, x), hidden.mean()
--- torch
def spec_augment(x, frequencies, times, replace):
    def free(size, stripes):
        at = torch.arange(size)[:, None]
        return ~((at >= stripes[:, 0]) & (at < stripes.sum(1))).any(1)
    seen = torch.outer(free(x.shape[0], frequencies), free(x.shape[1], times)).double()
    fill = x.mean() if replace == "mean" else torch.tensor(0.0)
    return torch.lerp(fill.expand_as(x), x, seen), 1 - seen.mean()
--- tests
[[1, 2, 3], [4, 5, 6]], [[0, 1]], [[2, 1]], "zero"
[[1, 2], [3, 6]], [[1, 5]], [[0, 0]], "mean"
n(8, 20), [[1, 2], [5, 1]], [[3, 4], [15, 9]], "zero"
n(16, 40), [[0, 3], [2, 4]], [[10, 5], [30, 6], [33, 2]], "mean"
=== Ask Again From Another Side | easy | Deep Learning, Augmentation, Computer Vision | test_time_augmentation(images: array, kernel: array, w: array) -> tuple(array, ints)
Show the same picture to a finished network in several ways, and take the mean of its answers.

`images` has the shape `(images, height, width)`. The network filters a picture with the square `kernel` without padding (not flipped, as usual), applies ReLU, takes the mean over all pixels to get one number `f`, and has the logits `f · w`.

The four versions are the picture, its mirror image from left to right, the one from top to bottom, and both. Return the mean of the four softmax results for each picture, and the most likely class of each.
--- notes
It is an ensemble for free, without training a second network, but four times as slow. The mean is over probabilities, not logits. For tasks such as segmentation, each answer has to be turned back before taking the mean.
--- numpy
def test_time_augmentation(images, kernel, w):
    def network(x):
        windows = np.lib.stride_tricks.sliding_window_view(x, kernel.shape, axis=(1, 2))
        f = np.maximum((windows * kernel).sum(axis=(3, 4)), 0).mean(axis=(1, 2))
        z = np.outer(f, w)
        p = np.exp(z - z.max(axis=1, keepdims=True))
        return p / p.sum(axis=1, keepdims=True)
    p = np.mean([network(images[:, ::a, ::b]) for a in (1, -1) for b in (1, -1)], axis=0)
    return p, p.argmax(axis=1)
--- torch
def test_time_augmentation(images, kernel, w):
    # Turning the kernel gives the same mean as turning the picture
    kernels = torch.stack([kernel.flip(d) if d else kernel for d in ((), (0,), (1,), (0, 1))])
    f = F.conv2d(images[:, None], kernels[:, None]).relu().mean((2, 3))
    p = (f[..., None] * w).softmax(2).mean(1)
    return p, p.argmax(1)
--- tests
[[[1, 0], [0, 0]]], [[1]], [1, 0]
[[[1, 2], [3, 4]]], [[1, 0], [0, -1]], [2, 0, 1]
n(3, 6, 6), n(3, 3), n(4)
n(6, 8, 10), n(3, 3), (3 * np.array(n(5))).round(2).tolist()
=== Predict Several Answers at Once | hard | Deep Learning, Loss Function, Probability | mixture_density(outputs: array, y: array) -> tuple(float, array, array)
A usual network that could turn left or right around a tree predicts the mean, and hits the tree. Let it predict a whole distribution: a mixture of `k` normal ones.

Each row of `outputs` has `3k` numbers: first `k` logits of the weights `π` (use softmax), then the `k` means `μ`, then the logarithms of the `k` standard deviations `σ`. Return

- the loss, the mean over all rows of `−ln Σ_k π_k · N(y | μ_k, σ_k)`,
- the mean `Σ π_k μ_k` of each row,
- the variance of each row, `Σ π_k (σ_k² + μ_k²) − mean²`.
--- notes
Do everything with logarithms and `logsumexp`: far from all means, the densities are 0 for a computer, and the logarithm infinite. Predicting `ln σ` keeps `σ` above 0. World models and networks that draw handwriting have such an output.
--- numpy
def mixture_density(outputs, y):
    z, mean, log = np.split(outputs, 3, axis=1)
    peak = z.max(axis=1, keepdims=True)
    log_pi = z - peak - np.log(np.exp(z - peak).sum(axis=1, keepdims=True))
    terms = log_pi - log - np.log(2 * np.pi) / 2 - ((y[:, None] - mean) / np.exp(log)) ** 2 / 2
    top = terms.max(axis=1)
    pi = np.exp(log_pi)
    center = (pi * mean).sum(axis=1)
    return -(top + np.log(np.exp(terms - top[:, None]).sum(axis=1))).mean(), center, (pi * (np.exp(2 * log) + mean ** 2)).sum(axis=1) - center ** 2
--- torch
def mixture_density(outputs, y):
    from torch.distributions import Categorical, MixtureSameFamily, Normal
    z, mean, log = outputs.chunk(3, dim=1)
    mixture = MixtureSameFamily(Categorical(logits=z), Normal(mean, log.exp()))
    return -mixture.log_prob(y).mean(), mixture.mean, mixture.variance
--- tests
[[0, 0]  + [-1, 1] + [0, 0]], [1]
[[0, 2, 0]], [1]
n(6, 9), n(6)
(1.5 * np.array(n(20, 15))).round(2).tolist(), (4 * np.array(n(20))).round(2).tolist()
=== Read in Both Directions | medium | Deep Learning, Sequence Models | bidirectional(x: array, lengths: ints, w1: array, u1: array, w2: array, u2: array) -> tuple(array, array)
To understand a word, it helps to know what comes after it. Run one network from left to right and another from right to left.

`x` has the shape `(sequences, steps, features)`, and only the first `lengths[i]` steps of a sequence are real. Each network computes `h = tanh(x_t · w + h_before · u)` from `h = 0`, the first one with `w1` and `u1`. The second one, with `w2` and `u2`, begins at the last **real** step.

Return for each step both states next to each other, first the forward one, with zeros after the end of a sequence, and for each sequence the last states of both: the forward one at the last real step, and the backward one at step 0.
--- notes
The typical mistake is to turn the whole row around, including the padding: the second network then begins with zeros that aren't there. Such a network can't write text, as it would have to know the future. PyTorch's `pack_padded_sequence` takes care of the lengths.
--- numpy
def bidirectional(x, lengths, w1, u1, w2, u2):
    size = len(u1)
    states, last = np.zeros((*x.shape[:2], 2 * size)), np.zeros((len(x), 2 * size))
    for i, length in enumerate(lengths):
        for w, u, part, order in ((w1, u1, slice(size), range(length)), (w2, u2, slice(size, None), reversed(range(length)))):
            h = np.zeros(size)
            for t in order:
                h = np.tanh(x[i, t] @ w + h @ u)
                states[i, t, part] = h
            last[i, part] = h
    return states, last
--- torch
def bidirectional(x, lengths, w1, u1, w2, u2):
    rnn = nn.RNN(*w1.shape, bias=False, batch_first=True, bidirectional=True)
    for name, value in zip(("ih_l0", "hh_l0", "ih_l0_reverse", "hh_l0_reverse"), (w1, u1, w2, u2)):
        setattr(rnn, "weight_" + name, nn.Parameter(value.T.contiguous()))
    packed = nn.utils.rnn.pack_padded_sequence(x, lengths.cpu(), batch_first=True, enforce_sorted=False)
    states, last = rnn(packed)
    states, _ = nn.utils.rnn.pad_packed_sequence(states, batch_first=True, total_length=x.shape[1])
    return states.detach(), torch.cat([last[0], last[1]], dim=1).detach()
--- tests
[[[1], [2], [9]]], [2], [[1]], [[0]], [[1]], [[1]]
[[[1, 0], [0, 1]], [[1, 1], [0, 0]]], [2, 1], [[1], [0]], [[0.5]], [[0], [1]], [[0.5]]
n(3, 5, 4), [5, 2, 4], n(4, 3), n(3, 3), n(4, 3), n(3, 3)
n(5, 9, 3), [3, 9, 1, 7, 5], n(3, 6), n(6, 6), n(3, 6), n(6, 6)
=== What Does One Pixel See? | easy | Deep Learning, Computer Vision | receptive_field(layers: ints) -> array
How large is the part of the picture that a single number deep in a network depends on? `layers` has a row `[kernel, stride, dilation]` for each layer, from the input on.

Begin with the field `r = 1` and the jump `j = 1`, the distance in the picture between two neighboring numbers. For each layer:

```math
r \leftarrow r + (kernel - 1) \cdot dilation \cdot j
\qquad
j \leftarrow j \cdot stride
```

Return a row `[r, j]` after each layer.
--- notes
Two layers with 3 × 3 see as much as one with 5 × 5, with fewer weights and one more activation. Layers alone let the field grow slowly, a stride makes every later layer count more, and dilation does so without losing pixels. If objects are larger than the field, the network can't see them whole.
--- numpy
def receptive_field(layers):
    r = j = 1
    rows = []
    for kernel, stride, dilation in layers:
        r += (kernel - 1) * dilation * j
        j *= stride
        rows.append([r, j])
    return rows
--- torch
def receptive_field(layers):
    kernel, stride, dilation = layers.T
    jump = stride.cumprod(0)
    before = F.pad(jump[:-1], (1, 0), value=1)
    return torch.stack([1 + ((kernel - 1) * dilation * before).cumsum(0), jump], dim=1)
--- tests
[[3, 1, 1], [3, 1, 1]]
[[7, 2, 1], [3, 2, 1], [3, 1, 1]]
[[3, 1, 2 ** j] for j in range(8)]
[[3, 1, 1], [3, 1, 1], [2, 2, 1]] * 5
=== Remove Whole Channels | medium | Deep Learning, Model Compression, Computer Vision | prune_channels(first: array, second: array, keep: int) -> tuple(ints, array, array, float)
Setting single weights to 0 makes a file smaller, but hardly any computer faster. Removing whole channels does both.

`first` is the kernel of a convolution, `(channels, inputs, height, width)`, and `second` that of the next one, `(outputs, channels, height, width)`. The importance of a channel is the sum of the absolute values of its weights in `first`. Keep the `keep` most important channels, in their original order. No two have the same importance.

A channel that is gone is no longer an input of the next layer. Return the positions of the channels that stay, both smaller kernels, and the share of the weights of both layers that are saved.
--- paper
[Pruning Filters for Efficient ConvNets](https://arxiv.org/abs/1608.08710) (2016)
--- notes
Half of the channels in every layer means a quarter of the weights, because both sides of a kernel shrink. Afterwards the network is trained a little more. In a residual network, all layers that are added together have to lose the same channels.
--- numpy
def prune_channels(first, second, keep):
    importance = np.abs(first).sum(axis=(1, 2, 3))
    stay = np.sort(np.argsort(-importance)[:keep])
    a, b = first[stay], second[:, stay]
    return stay, a, b, 1 - (a.size + b.size) / (first.size + second.size)
--- torch
def prune_channels(first, second, keep):
    importance = first.flatten(1).norm(p=1, dim=1)
    stay = (importance >= importance.kthvalue(len(first) - keep + 1).values).nonzero()[:, 0]
    a, b = first.index_select(0, stay), second.index_select(1, stay)
    # Every channel has the same number of weights in both
    lost = (len(first) - keep) * (first[0].numel() + second[:, 0].numel())
    return stay, a, b, lost / (first.numel() + second.numel())
--- tests
[[[[1]]], [[[-3]]], [[[2]]]], [[[[1]], [[2]], [[3]]]], 2
[[[[1, 1]]], [[[0, -1]]]], [[[[5]], [[6]]], [[[7]], [[8]]]], 1
n(6, 3, 3, 3), n(4, 6, 3, 3), 3
n(12, 2, 3, 3), n(5, 12, 1, 1), 8
=== Remember Patterns With a Hopfield Network | medium | Deep Learning, Attention | hopfield(patterns: array, query: array, beta: float, steps: int) -> tuple(array, array)
Show a damaged picture to a memory, and get the whole one back. `patterns` has a stored pattern in each row. Beginning with `q = query`, each of the `steps` steps is

```math
q \leftarrow \operatorname{softmax}(\beta \cdot q \, X^T) \, X
```

where `X` are the patterns. The energy never grows:

```math
E(q) = -\frac{1}{\beta} \ln \sum_i e^{\beta \, x_i \cdot q} + \frac{1}{2} q \cdot q
```

Return the last `q`, and the energy of the query and after each step.
--- paper
[Hopfield Networks is All You Need](https://arxiv.org/abs/2008.02217) (2020)
--- notes
One step is exactly the attention of a transformer, with `β = 1/√d` and the patterns as keys and values. The old networks from 1982 could store about 0.14 patterns for each number, and this one exponentially many. A small `β` returns a mix of similar patterns.
--- numpy
def hopfield(patterns, query, beta, steps):
    q, energies = query, []
    for step in range(steps + 1):
        z = beta * patterns @ q
        top = z.max()
        total = np.exp(z - top).sum()
        energies.append(-(top + np.log(total)) / beta + q @ q / 2)
        if step < steps: q = np.exp(z - top) / total @ patterns
    return q, energies
--- torch
def hopfield(patterns, query, beta, steps):
    # A step is gradient descent on the energy with the step size 1
    energy = lambda q: -(beta * patterns @ q).logsumexp(0) / beta + q @ q / 2
    states = [query]
    for _ in range(steps): states.append(states[-1] - torch.func.grad(energy)(states[-1]))
    return states[-1], [energy(q) for q in states]
--- tests
[[1, 1], [-1, -1]], [1, 0], 1.0, 1
[[1, 0], [0, 1]], [1, 0], 4.0, 2
[[1 if v else -1 for v in b(8)] for _ in range(4)], n(8), 0.5, 3
[[1 if v else -1 for v in b(20)] for _ in range(10)], n(20), 0.3, 4
=== Autoencoder With Few Active Units | medium | Deep Learning, Autoencoder, Interpretability | sparse_autoencoder(x: array, encoder: array, decoder: array, offset: array, k: int) -> tuple(array, float, float)
What does a language model think? Its numbers each mean many things at once. An autoencoder with far more units, of which only a few may be active, pulls them apart.

1. `z = (x − offset) · encoder`. Keep only the `k` largest numbers of each row, and set the others to 0. If a kept one is below 0, it becomes 0, too.
2. Make each row of `decoder` length 1. The output is `z · decoder + offset`.

Return `z` after step 1, the share of the variance that is not explained, `Σ (output − x)² / Σ (x − column means)²`, and the share of units that aren't active for any row. No two numbers in a row are the same.
--- paper
[Scaling and evaluating sparse autoencoders](https://arxiv.org/abs/2406.04093) (2024)
--- notes
Choosing the `k` largest sets the sparsity directly, while a penalty on `|z|` also makes all active units smaller than they should be. Dead units are the main trouble, so some versions train them on what is left over. The rows of the decoder are the directions that can be read as ideas.
--- numpy
def sparse_autoencoder(x, encoder, decoder, offset, k):
    z = (x - offset) @ encoder
    limit = -np.sort(-z, axis=1)[:, k - 1:k]
    z = np.where(z >= limit, np.maximum(z, 0), 0)
    output = z @ (decoder / np.linalg.norm(decoder, axis=1, keepdims=True)) + offset
    return z, ((output - x) ** 2).sum() / ((x - x.mean(axis=0)) ** 2).sum(), (z == 0).all(axis=0).mean()
--- torch
def sparse_autoencoder(x, encoder, decoder, offset, k):
    values, where = ((x - offset) @ encoder).topk(k, dim=1)
    z = torch.zeros(len(x), encoder.shape[1]).scatter(1, where, values.relu())
    rest = x - offset - z @ F.normalize(decoder, dim=1)
    return z, rest.square().sum() / (x.var(dim=0, correction=0).sum() * len(x)), (z.amax(0) == 0).double().mean()
--- tests
[[1, 0], [0, 2]], [[1, 0, 0.5], [0, 1, 0.4]], [[2, 0], [0, 1], [1, 1]], [0, 0], 1
[[1, 2], [3, 1]], [[1, -1], [0, 1]], [[1, 0], [0, 1]], [1, 1], 2
n(8, 5), n(5, 12), n(12, 5), n(5), 3
n(15, 8), n(8, 40), n(40, 8), n(8), 4
=== Large Batches in Small Pieces | medium | Deep Learning, Optimization | accumulate(x: array, y: array, w: array, sizes: ints, rate: float, limit: float) -> tuple(array, float)
The batch that you want doesn't fit into memory. So cut it into pieces, add up the gradients, and take a single step. The result has to be the same as if it had been in one piece.

The model is `x · w`, with the mean of `(x · w − y)²` as its loss. `sizes` has the number of rows in each piece, from the top, and they aren't all the same. Then, if the norm of the whole gradient is above `limit`, scale it down to this norm, and take a step of gradient descent with the step size `rate`.

Return the new weights, and the norm before scaling. Don't work with more rows at a time than a piece has.
--- notes
The usual mistakes: taking the mean over the pieces, which is wrong if they have different sizes, limiting the gradient of each piece instead of the sum, and forgetting to divide at all. Batch normalization still sees only the small pieces, while layer normalization doesn't care.
--- numpy
def accumulate(x, y, w, sizes, rate, limit):
    total, start = np.zeros(len(w)), 0
    for size in sizes:
        part = slice(start, start + size)
        total += 2 * x[part].T @ (x[part] @ w - y[part]) / len(x)
        start += size
    norm = np.linalg.norm(total)
    return w - rate * total * (limit / norm if norm > limit else 1), norm
--- torch
def accumulate(x, y, w, sizes, rate, limit):
    p = nn.Parameter(w.clone())
    for a, b in zip(x.split(sizes.tolist()), y.split(sizes.tolist())):
        (F.mse_loss(a @ p, b) * len(a) / len(x)).backward()
    norm = p.grad.norm()
    p.grad *= (limit / norm).clamp(max=1)
    torch.optim.SGD([p], lr=rate).step()
    return p.detach(), norm
--- tests
[[1], [2], [3]], [1, 2, 6], [0], [1, 2], 0.1, 100.0
[[1, 0], [0, 1]], [3, 4], [0, 0], [1, 1], 1.0, 1.0
n(10, 4), n(10), n(4), [3, 3, 4], 0.1, 0.5
n(33, 7), n(33), n(7), [8, 8, 8, 8, 1], 0.2, 5.0
=== Look at the Picture in Several Sizes | easy | Deep Learning, Computer Vision | pyramid_pooling(x: array, levels: ints) -> array
A classifier needs a fixed number of inputs, but pictures have all sizes. Pool them into a fixed number of cells.

`x` has the shape `(channels, height, width)`. For each `n` in `levels`, cut the picture into `n` × `n` cells, and take the largest number of each cell for each channel. Row `i` of the cells goes from `⌊i · height / n⌋` to before `⌈(i + 1) · height / n⌉`, and the columns work in the same way, so cells may overlap.

Return one long list: for each level in order, for each channel, all cells row by row.
--- paper
[Spatial Pyramid Pooling in Deep Convolutional Networks for Visual Recognition](https://arxiv.org/abs/1406.4729) (2014)
--- notes
The length is `channels · Σ n²`, whatever the size of the picture. With the single level 1 it is global max pooling, which forgets where things are. In PyTorch, this rule for cells is `adaptive_max_pool2d`.
--- numpy
def pyramid_pooling(x, levels):
    _, h, w = x.shape
    edges = lambda size, n: [slice(i * size // n, -(-(i + 1) * size // n)) for i in range(n)]
    parts = []
    for n in levels:
        parts.append(np.array([[c[rows, columns].max() for rows in edges(h, n) for columns in edges(w, n)] for c in x]).ravel())
    return np.concatenate(parts)
--- torch
def pyramid_pooling(x, levels):
    return torch.cat([F.adaptive_max_pool2d(x, int(n)).flatten() for n in levels])
--- tests
[[[1, 2], [3, 4]]], [1, 2]
[[[1, 5, 2], [0, 3, 4], [7, 6, 8]]], [2]
n(3, 7, 5), [1, 2, 4]
n(4, 10, 13), [3, 6, 1]
=== The U in U-Net | hard | Deep Learning, Computer Vision | u_net(x: array, down: arrays, bottom: array, up: arrays) -> array
Label every pixel: that needs an overview and sharp edges at the same time. A U-Net goes down to see the whole, and back up with a bridge on each level.

`x` has the shape `(channels, height, width)`, and `height` and `width` can be halved often enough. All kernels have the shape `(outputs, inputs, 3, 3)` and are used with a padding of 1 with zeros and a ReLU after them.

1. For each kernel in `down`: apply it, keep the result as a bridge, and go on with its 2 × 2 max pooling.
2. Apply `bottom`.
3. For each kernel in `up`: repeat each pixel twice in both directions, put the last bridge that isn't used yet behind it (as more channels), and apply the kernel.

Return the result.
--- paper
[U-Net: Convolutional Networks for Biomedical Image Segmentation](https://arxiv.org/abs/1505.04597) (2015)
--- notes
Pooling loses where exactly something was, and the bridges bring it back. They are used in the opposite order, last in, first out. It was made for a few pictures of cells, and later became the network inside of most diffusion models.
--- numpy
def u_net(x, down, bottom, up):
    def layer(x, kernel):
        windows = np.lib.stride_tricks.sliding_window_view(np.pad(x, ((0, 0), (1, 1), (1, 1))), (3, 3), axis=(1, 2))
        return np.maximum(np.einsum("oiab,ircab->orc", kernel, windows), 0)
    bridges = []
    for kernel in down:
        x = layer(x, kernel)
        bridges.append(x)
        c, h, w = x.shape
        x = x.reshape(c, h // 2, 2, w // 2, 2).max(axis=(2, 4))
    x = layer(x, bottom)
    for kernel in up:
        x = layer(np.concatenate([x.repeat(2, axis=1).repeat(2, axis=2), bridges.pop()]), kernel)
    return x
--- torch
def u_net(x, down, bottom, up):
    layer = lambda x, kernel: F.conv2d(x, kernel, padding=1).relu()
    def level(x, n):
        if n == len(down): return layer(x, bottom)
        bridge = layer(x, down[n])
        inside = level(F.max_pool2d(bridge, 2), n + 1)
        return layer(torch.cat([F.interpolate(inside, scale_factor=2), bridge], dim=1), up[len(up) - 1 - n])
    return level(x[None], 0)[0]
--- tests
[[[1, 2], [3, 4]]], [], [[[[0, 0, 0], [0, 1, 0], [0, 0, 0]]]], []
[[[1, 2], [3, 4]]], [[[[[0, 0, 0], [0, 1, 0], [0, 0, 0]]]]], [[[[0, 0, 0], [0, 2, 0], [0, 0, 0]]]], [[[[[0, 0, 0], [0, 1, 0], [0, 0, 0]], [[0, 0, 0], [0, 1, 0], [0, 0, 0]]]]]
fine(2, 8, 8), [fine(3, 2, 3, 3), fine(4, 3, 3, 3)], fine(5, 4, 3, 3), [fine(3, 9, 3, 3), fine(2, 6, 3, 3)]
fine(1, 12, 8), [fine(4, 1, 3, 3), fine(4, 4, 3, 3)], fine(6, 4, 3, 3), [fine(4, 10, 3, 3), fine(2, 8, 3, 3)]
