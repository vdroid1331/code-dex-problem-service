# Solutions for steps 8 to 45 of the course, which only comes with those of the first seven. Read by course.py.

# === 8
def attention_scores(q, k, num_heads):
    split = lambda x: x.unflatten(-1, (num_heads, -1)).transpose(1, 2)  # (B, H, S, d_h)
    return split(q) @ split(k).mT / math.sqrt(q.shape[-1] // num_heads)
# === 9
def softmax(x):
    x = np.array(x, dtype=float)
    weights = np.exp(x - x.max(axis=-1, keepdims=True))
    return weights / weights.sum(axis=-1, keepdims=True)
# === 10
def apply_causal_mask(scores, mask_value=-1e9):
    keep = np.tri(scores.shape[-1], dtype=bool)
    return np.where(keep, scores, mask_value)
# === 11
def causal_gqa(q, k, v):
    b, heads, s, d = q.shape
    groups = k.shape[1]
    # One more axis for the heads of a group, so that they share k and v without copies
    query = q.float().reshape(b, groups, heads // groups, s, d)
    scores = query @ k.float().unsqueeze(2).mT / math.sqrt(d)
    later = torch.ones(s, s, dtype=torch.bool).triu(1)
    weights = scores.masked_fill(later, -math.inf).softmax(-1)
    return (weights @ v.float().unsqueeze(2)).reshape(q.shape).to(q.dtype)
# === 12
def linear_layer_forward(X, W, b):
    return [[sum(x * weights[j] for x, weights in zip(row, W)) + b[j] for j in range(len(b))] for row in X]
# === 13
def xavier_initialization(W, fan_in, fan_out):
    limit = math.sqrt(6 / (fan_in + fan_out))
    return [[round((2 * value - 1) * limit, 4) for value in row] for row in W]
# === 14
def rmsnorm(x, g, epsilon):
    v = x.float()
    return (v / (v.square().mean(-1, keepdim=True) + epsilon).sqrt() * g.float()).to(x.dtype)
# === 15
def gelu(x):
    x = np.array(x, dtype=float)
    return x / 2 * (1 + np.vectorize(math.erf, otypes=[float])(x / math.sqrt(2)))
# === 16
def mlp_forward(inputs, weights, biases):
    outputs = []
    for w, b in zip(weights, biases):
        inputs = torch.tanh(w @ inputs + b)
        outputs.append(inputs)
    return inputs, outputs
# === 17
def parameter_matched_swiglu(x, w_g, w_v, w_o, base_params):
    d, largest = w_g.shape
    h = min(largest, max(1, math.floor(base_params / (3 * d) + 0.5)))
    z = x.float()
    y = (F.silu(z @ w_g[:, :h].float()) * (z @ w_v[:, :h].float())) @ w_o[:h].float()
    return {"output": y.to(x.dtype), "hidden_width": h, "parameter_count": 3 * d * h}
# === 18
def dropout(x, p=0.5, rng=None):
    x = np.array(x, dtype=float)
    random = np.random.random(x.shape) if rng is None else rng.random(x.shape)
    pattern = (random < 1 - p) / (1 - p)
    return x * pattern, pattern
# === 19
def flop_estimator(matmuls, attention_flops=0):
    forward = sum(2 * b * d * k for b, d, k in matmuls) + attention_flops
    return {"forward_flops": forward, "backward_flops": 2 * forward, "total_flops": 3 * forward}
# === 20
def bigram_probabilities(tokens):
    vocab = sorted(set(tokens))
    ids = [vocab.index(token) for token in tokens]
    counts = np.zeros((len(vocab), len(vocab)), dtype=int)
    np.add.at(counts, (ids[:-1], ids[1:]), 1)
    probabilities = (counts + 1) / (counts.sum(axis=1, keepdims=True) + len(vocab))
    return {"vocab": vocab, "counts": counts, "probabilities": probabilities}
# === 21
def cross_entropy_loss(y_true, y_pred):
    return float(-np.log(np.array(y_pred)[np.arange(len(y_true)), y_true]).mean())
# === 22
def finite_difference_derivative(coefficients, x, h):
    def f(x):
        value = 0.0
        for coefficient in reversed(coefficients):
            value = value * x + coefficient
        return float(value)
    return f(x), f(x + h), (f(x + h) - f(x)) / h
# === 23
def build_expression_graph(leaves, operations):
    nodes = [{"id": leaf["id"], "data": float(leaf["data"]), "grad": 0.0, "op": "", "parents": []} for leaf in leaves]
    data = {node["id"]: node["data"] for node in nodes}
    for step in operations:
        left, right = data[step["left"]], data[step["right"]]
        data[step["id"]] = left + right if step["op"] == "+" else left * right
        nodes.append({"id": step["id"], "data": data[step["id"]], "grad": 0.0, "op": step["op"], "parents": [step["left"], step["right"]]})
    return nodes, nodes[-1]["id"]
# === 24
def topological_sort(nodes, output_id):
    parents = {node["id"]: node["parents"] for node in nodes}
    needed, stack = set(), [output_id]
    while stack:
        node = stack.pop()
        if node not in needed:
            needed.add(node)
            stack += parents[node]
    order, left = [], [node["id"] for node in nodes if node["id"] in needed]
    while left:
        ready = next(node for node in left if all(parent in order for parent in parents[node]))
        order.append(ready)
        left.remove(ready)
    return order
# === 25
def reverse_mode_autodiff(leaves, operations, output_id):
    values = {leaf["id"]: float(leaf["value"]) for leaf in leaves}
    steps = {step["id"]: step for step in operations}

    def forward(node):
        if node not in values:
            inputs = [forward(parent) for parent in steps[node]["parents"]]
            values[node] = {"add": sum, "mul": math.prod, "tanh": lambda x: float(np.tanh(x[0]))}[steps[node]["op"]](inputs)
        return values[node]

    gradients = {}

    def backward(node, gradient):
        gradients[node] = gradient
        if node not in steps:
            return
        op, parents = steps[node]["op"], steps[node]["parents"]
        for i, parent in enumerate(parents):
            local = 1.0 if op == "add" else values[parents[1 - i]] if op == "mul" else 1 - values[node] ** 2
            backward(parent, gradient * local)

    output = forward(output_id)
    backward(output_id, 1.0)
    return output, {leaf["id"]: gradients[leaf["id"]] for leaf in leaves if leaf["id"] in gradients}
# === 26
def shared_path_gradient_accumulation(leaves, operations, output_id):
    values = {leaf["id"]: float(leaf["value"]) for leaf in leaves}
    steps = {step["id"]: step for step in operations}
    order, seen = [], set()

    def visit(node):
        if node in seen:
            return
        seen.add(node)
        for parent in steps[node]["parents"] if node in steps else []:
            visit(parent)
        if node in steps:
            inputs = [values[parent] for parent in steps[node]["parents"]]
            values[node] = {"add": sum, "mul": math.prod, "tanh": lambda x: float(np.tanh(x[0]))}[steps[node]["op"]](inputs)
        order.append(node)

    visit(output_id)
    gradients = {node: 0.0 for node in order}
    gradients[output_id] = 1.0
    # From the end, so that a gradient is complete before it goes further
    for node in reversed(order):
        if node not in steps:
            continue
        op, parents = steps[node]["op"], steps[node]["parents"]
        for i, parent in enumerate(parents):
            local = 1.0 if op == "add" else values[parents[1 - i]] if op == "mul" else 1 - values[node] ** 2
            gradients[parent] += gradients[node] * local
    return {leaf["id"]: gradients[leaf["id"]] for leaf in leaves if leaf["id"] in gradients}
# === 27
def local_vjp(operation, inputs, output, upstream_gradient):
    g = float(upstream_gradient)
    if operation == "add":
        return [g, g]
    if operation == "mul":
        return [g * inputs[1], g * inputs[0]]
    return [g * (1 - output * output)]
# === 28
def exp_power_backward(x, exponent, upstream_gradient):
    x, u = float(x), float(upstream_gradient)
    exp = float(np.exp(x))
    # Without the check, 0 to the power of -1 would fail
    power_gradient = u * exponent * x ** (exponent - 1) if exponent != 0 else 0.0
    return exp, u * exp, x ** exponent, power_gradient
# === 29
def autodiff_gradient_check(leaves, operations, output_id, h):
    steps = {step["id"]: step for step in operations}
    start = {leaf["id"]: float(leaf["value"]) for leaf in leaves}

    def forward(node, values):
        """The value of a node, and its derivative for each leaf below it."""
        if node not in steps:
            return values[node], {node: 1.0}
        inputs = [forward(parent, values) for parent in steps[node]["parents"]]
        if steps[node]["op"] == "tanh":
            value = float(np.tanh(inputs[0][0]))
            locals_ = [1 - value ** 2]
        else:
            (a, _), (b, _) = inputs
            value, locals_ = (a + b, [1.0, 1.0]) if steps[node]["op"] == "add" else (a * b, [b, a])
        return value, {leaf: slope * local for (_, slopes), local in zip(inputs, locals_) for leaf, slope in slopes.items()}

    before, slopes = forward(output_id, start)
    analytic = {leaf: slopes[leaf] for leaf in start if leaf in slopes}
    numerical = {leaf: (forward(output_id, {**start, leaf: start[leaf] + h})[0] - before) / h for leaf in analytic}
    return analytic, numerical, max(abs(analytic[leaf] - numerical[leaf]) for leaf in analytic)
# === 30
def batch_generator(X, y, batch_size, seed=42, drop_last=False):
    X, y = np.array(X), np.array(y)
    order = np.random.default_rng(seed).permutation(len(X))
    for start in range(0, len(X), batch_size):
        batch = order[start:start + batch_size]
        if len(batch) == batch_size or not drop_last:
            yield X[batch], y[batch]
# === 31
def sgd_training_step(inputs, targets, weights, bias, learning_rate):
    w, b = weights.detach(), bias.detach()
    p = torch.tanh(inputs @ w + b)
    slope = 2 * (p - targets) * (1 - p ** 2)  # for the sum before tanh
    dw, db = inputs.T @ slope, slope.sum()
    new_w, new_b = w - learning_rate * dw, b - learning_rate * db
    after = (torch.tanh(inputs @ new_w + new_b) - targets).square().sum()
    return (p - targets).square().sum(), after, new_w, new_b, dw, db
# === 32
def train_tiny_micrograd_mlp(inputs, targets, weights, biases, learning_rate, steps):
    weights, biases = [w.detach().clone() for w in weights], [b.detach().clone() for b in biases]

    def forward():
        layers = [inputs]
        for w, b in zip(weights, biases):
            layers.append(torch.tanh(layers[-1] @ w.T + b))
        return layers, (layers[-1][:, 0] - targets).square().sum()

    history = []
    for _ in range(steps):
        layers, loss = forward()
        history.append(loss)
        gradient = 2 * (layers[-1] - targets[:, None])
        for i in reversed(range(len(weights))):
            slope = gradient * (1 - layers[i + 1] ** 2)
            gradient = slope @ weights[i]  # with the weights before the update
            weights[i] = weights[i] - learning_rate * slope.T @ layers[i]
            biases[i] = biases[i] - learning_rate * slope.sum(0)
    layers, loss = forward()
    return layers[-1][:, 0], loss, weights, biases, history
# === 33
def adam_step(param, grad, m, v, t, lr=1e-3, beta1=0.9, beta2=0.999, eps=1e-8):
    param, grad, m, v = (np.array(value, dtype=float) for value in (param, grad, m, v))
    m = beta1 * m + (1 - beta1) * grad
    v = beta2 * v + (1 - beta2) * grad ** 2
    step = m / (1 - beta1 ** t) / (np.sqrt(v / (1 - beta2 ** t)) + eps)
    return param - lr * step, m, v
# === 34
def adamw_step(w, m, v, grad, lr=1e-3, beta1=0.9, beta2=0.999, weight_decay=0.01, eps=1e-8):
    w, m, v, grad = (np.array(value, dtype=float) for value in (w, m, v, grad))
    m = beta1 * m + (1 - beta1) * grad
    v = beta2 * v + (1 - beta2) * grad ** 2
    return {"new_w": w - lr * m / (np.sqrt(v) + eps) - lr * weight_decay * w, "new_m": m, "new_v": v}
# === 35
def warmup_decay_schedule(base_lr, warmup_steps, total_steps, current_step):
    if current_step < warmup_steps:
        return round(base_lr * current_step / warmup_steps, 6)
    return round(base_lr * (total_steps - current_step) / (total_steps - warmup_steps), 6)
# === 36
def cosine_annealing_schedule(base_lr, min_lr, total_steps, current_step):
    return min_lr + 0.5 * (base_lr - min_lr) * (1 + math.cos(math.pi * current_step / total_steps))
# === 37
def wsd_learning_rate(total_steps, warmup_steps, stable_steps, peak_learning_rate, final_ratio):
    d = total_steps - warmup_steps - stable_steps
    warmup = torch.arange(1, warmup_steps + 1, dtype=torch.float64) / max(warmup_steps, 1)
    stable = torch.ones(stable_steps, dtype=torch.float64)
    p = torch.arange(d, dtype=torch.float64) / (d - 1) if d > 1 else torch.ones(1, dtype=torch.float64)
    decay = final_ratio + (1 - final_ratio) * (1 + torch.cos(math.pi * p)) / 2
    return peak_learning_rate * torch.cat([warmup, stable, decay])
# === 38
def clip_gradients(g, max_norm):
    g = np.array(g, dtype=float)
    norm = np.sqrt((g ** 2).sum())
    return g * (max_norm / norm) if norm > max_norm else g
# === 39
def gradient_accumulation_step(param, microbatch_inputs, microbatch_targets, lr):
    w = param.detach().clone().requires_grad_(True)  # so that the old gradient stays out
    rows = sum(len(x) for x in microbatch_inputs)
    for x, y in zip(microbatch_inputs, microbatch_targets):
        ((x @ w - y).square().sum() / rows).backward()
    return {"full_grad": w.grad, "new_param": w.detach() - lr * w.grad}
# === 40
def memory_accountant(param_shapes, param_bytes_per_element, grad_bytes_per_element, activation_shapes,
                      activation_bytes_per_element, optimizer, optimizer_bytes_per_element):
    params, activations = sum(map(math.prod, param_shapes)), sum(map(math.prod, activation_shapes))
    result = {
        "parameters": params * param_bytes_per_element,
        "gradients": params * grad_bytes_per_element,
        "activations": activations * activation_bytes_per_element,
        "optimizer_state": params * {"sgd": 0, "adagrad": 1, "adam": 2}[optimizer] * optimizer_bytes_per_element,
    }
    return {**result, "total": sum(result.values())}
# === 41
def perplexity(prob_distributions, actual_tokens):
    logs = [math.log(row[token]) for row, token in zip(prob_distributions, actual_tokens)]
    return round(math.exp(-sum(logs) / len(logs)), 4)
# === 42
def conditional_perplexity(logits, target_ids, response_mask):
    losses = -logits.log_softmax(-1).gather(-1, target_ids[..., None])[..., 0][response_mask].double()
    mean = losses.mean().item() if len(losses) else 0.0
    return {"negative_log_likelihood": mean, "perplexity": math.exp(mean), "selected_token_count": len(losses)}
# === 43
def multiple_choice_likelihood(logits, token_ids, continuation_mask):
    logs = logits.log_softmax(-1).gather(-1, token_ids[..., None])[..., 0]
    scores = logs.masked_fill(~continuation_mask, 0).sum(-1)
    best = scores == scores.max(-1, keepdim=True).values
    return {"choice_scores": scores, "predicted_indices": best.int().argmax(-1)}
# === 44
def kv_cache_decode_step(query, new_key, new_value, key_cache, value_cache, num_query_heads, num_kv_heads):
    keys = torch.cat([key_cache, new_key[:, :, None]], dim=2)
    values = torch.cat([value_cache, new_value[:, :, None]], dim=2)
    b, _, d = query.shape
    q = query.float().reshape(b, num_kv_heads, num_query_heads // num_kv_heads, d)
    weights = (q @ keys.float().mT / math.sqrt(d)).softmax(-1)
    output = (weights @ values.float()).reshape(query.shape).to(query.dtype)
    return {"output": output, "new_key_cache": keys, "new_value_cache": values}
# === 45
def speculative_sampling(draft_tokens, draft_probabilities, target_probabilities, acceptance_random_values, residual_random_value):
    q, p = draft_probabilities.double(), target_probabilities.double()
    for i, token in enumerate(draft_tokens.tolist()):
        chance = min(1.0, (p[i, token] / q[i, token]).item()) if q[i, token] > 0 else float(p[i, token] > 0)
        if acceptance_random_values[i].double().item() < chance:
            continue
        residual = (p[i] - q[i]).clamp(min=0)
        above = (residual.cumsum(0) / residual.sum() > residual_random_value).nonzero()
        choice = above[0] if len(above) else residual.nonzero()[-1]
        return {"tokens": torch.cat([draft_tokens[:i], choice]), "accepted_count": i, "rejected_at": i}
    return {"tokens": draft_tokens.clone(), "accepted_count": len(draft_tokens), "rejected_at": None}
