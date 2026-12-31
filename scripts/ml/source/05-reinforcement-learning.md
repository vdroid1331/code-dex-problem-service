=== Discounted Returns | easy | Reinforcement Learning | discounted_returns(rewards: array, done: bools, gamma: float) -> array
An agent played one or more games in a row. `rewards[t]` is what it got in step `t`, and `done[t]` is true if a game ended with that step. The return of a step is the sum of all rewards from there to the end of the same game, where each later one counts less:

```math
G_t = r_t + \gamma\, r_{t+1} + \gamma^2 r_{t+2} + \dots
```

The last game may be unfinished. Then sum up to the last reward. There are up to 100,000 steps.
--- notes
Go backwards: `G = r + γ · G`, starting again from 0 wherever a game ended. Adding up all later rewards for each step would be quadratic.
--- numpy
def discounted_returns(rewards, done, gamma):
    result, g = np.empty_like(rewards), 0.0
    for t in range(len(rewards) - 1, -1, -1):
        g = rewards[t] + gamma * g * (not done[t])
        result[t] = g
    return result
--- torch
def discounted_returns(rewards, done, gamma):
    result, start = [], 0
    ends = [i + 1 for i in torch.nonzero(done).flatten().tolist()]
    for end in sorted({*ends, len(rewards)}):
        part = rewards[start:end]
        distance = torch.arange(len(part))[None] - torch.arange(len(part))[:, None]
        result.append(torch.where(distance >= 0, gamma ** distance.clamp(min=0).double(), 0.0) @ part)
        start = end
    return torch.cat(result)
--- tests
[1, 1, 1], [false, false, true], 0.5
[1, 2, 3, 4], [false, true, false, false], 0.9
n(12), b(12), 0.99
[5], [true], 0.0
n(1500), [t % 97 == 96 for t in range(1500)], 0.95
=== Value Iteration | medium | Reinforcement Learning, Dynamic Programming | value_iteration(transitions: array, rewards: array, gamma: float, tolerance: float) -> tuple(array, ints)
In a small world, everything is known: `transitions[s][a][n]` is the probability to get from state `s` to state `n` with action `a`, and `rewards[s][a]` is the average reward for it. Find the best thing to do in each state.

Start with the value 0 for all states. In each round, compute for all states at once

```math
Q(s, a) = R(s, a) + \gamma \sum_{n} P(n \mid s, a)\, V(n) \qquad V(s) \leftarrow \max_a Q(s, a)
```

Stop when no value changed by `tolerance` or more in a round. Return the values, and for each state the action with the largest `Q` computed from them. The smallest number wins if several are equal.
--- notes
`transitions @ values` gives the expected value of the next state for all states and actions at once. Each round makes the error at least `γ` times smaller, so it always ends for `γ < 1`. Compute `Q` once more with the final values for the actions.
--- numpy
def value_iteration(transitions, rewards, gamma, tolerance):
    values = np.zeros(len(rewards))
    while True:
        new = (rewards + gamma * transitions @ values).max(1)
        change = np.abs(new - values).max()
        values = new
        if change < tolerance:
            return values, (rewards + gamma * transitions @ values).argmax(1)
--- torch
def value_iteration(transitions, rewards, gamma, tolerance):
    values, change = torch.zeros(len(rewards)), float("inf")
    q = lambda: rewards + gamma * torch.einsum("san,n->sa", transitions, values)
    while change >= tolerance:
        old, values = values, q().amax(1)
        change = (values - old).abs().max()
    return values, q().argmax(1)
--- tests
[[[1, 0], [0, 1]], [[0, 1], [1, 0]]], [[0, 1], [2, 0]], 0.5, 0.001
[[[1]]], [[3]], 0.9, 0.01
prob(4, 3, 4), n(4, 3), 0.9, 0.0001
prob(3, 2, 3), n(3, 2), 0.0, 0.1
prob(12, 4, 12), n(12, 4), 0.95, 0.00001
=== Evaluate a Policy | medium | Reinforcement Learning, Linear Algebra | evaluate_policy(transitions: array, rewards: array, policy: array, gamma: float) -> array
How good is it to follow a given policy? `policy[s][a]` is the probability to choose action `a` in state `s`, `transitions[s][a][n]` that to get to state `n` with it, and `rewards[s][a]` is the average reward. The values satisfy

```math
V(s) = \sum_a \pi(a \mid s) \left(R(s, a) + \gamma \sum_n P(n \mid s, a)\, V(n)\right)
```

Return the exact values, not an approximation by many rounds. γ is less than 1.
--- notes
Average over the actions first: `P'` with `P'(s, n) = Σ π(a|s) P(n|s, a)`, and `R'` in the same way. Then `V = R' + γ P' V`, so `(I − γ P') V = R'` is a system of linear equations. Improving the policy with these values and repeating is policy iteration, which needs only a few rounds.
--- numpy
def evaluate_policy(transitions, rewards, policy, gamma):
    p = np.einsum("sa,san->sn", policy, transitions)
    return np.linalg.solve(np.eye(len(p)) - gamma * p, (policy * rewards).sum(1))
--- torch
def evaluate_policy(transitions, rewards, policy, gamma):
    p = (policy[:, :, None] * transitions).sum(1)
    values = torch.zeros(len(p))
    for _ in range(3000):
        values = (policy * rewards).sum(1) + gamma * p @ values
    return values
--- tests
[[[0, 1]], [[1, 0]]], [[1], [0]], [[1], [1]], 0.5
[[[1, 0], [0, 1]], [[0, 1], [0, 1]]], [[0, 1], [2, 2]], [[0.5, 0.5], [1, 0]], 0.9
prob(5, 3, 5), n(5, 3), prob(5, 3), 0.95
prob(2, 2, 2), n(2, 2), prob(2, 2), 0.0
prob(20, 4, 20), n(20, 4), prob(20, 4), 0.98
=== Q-Learning and SARSA | medium | Reinforcement Learning | q_learning(states: int, actions: int, steps: list, rate: float, gamma: float, sarsa: bool) -> array
An agent doesn't know the rules of its world and learns from what happens. All values of a table `Q` with `states` rows and `actions` columns start at 0. Each of the `steps` is `[s, a, r, n, b, done]`: in state `s` it chose action `a`, got the reward `r`, came to state `n`, and chose action `b` there. If `done` is 1, the game ended, and what comes after doesn't count.

For each step, in order:

```math
Q(s, a) \leftarrow Q(s, a) + \eta\,\left(r + \gamma\, X - Q(s, a)\right)
```

`X` is `Q(n, b)` if `sarsa` is true, and otherwise the largest value in row `n`. η is `rate`. Return the table.
--- paper
[Q-Learning](https://doi.org/10.1007/BF00992698) (1992)
--- notes
Q-learning learns about the best policy, even while the agent tries out random things. SARSA learns about what the agent really does, including its random mistakes, so it prefers paths further away from a cliff.
--- numpy
def q_learning(states, actions, steps, rate, gamma, sarsa):
    q = np.zeros((states, actions))
    for s, a, r, n, b, done in steps:
        following = 0 if done else q[n, b] if sarsa else q[n].max()
        q[s, a] += rate * (r + gamma * following - q[s, a])
    return q
--- torch
def q_learning(states, actions, steps, rate, gamma, sarsa):
    q = torch.zeros(states, actions)
    for s, a, r, n, b, done in steps:
        target = r + (1 - done) * gamma * (q[n, b] if sarsa else q[n].max())
        q[s, a] = torch.lerp(q[s, a], target if torch.is_tensor(target) else torch.tensor(target), rate)
    return q
--- tests
2, 2, [[0, 1, 1.0, 1, 0, 0], [1, 0, 2.0, 0, 0, 0]], 0.5, 0.9, false
2, 2, [[0, 1, 1.0, 1, 0, 0], [1, 0, 2.0, 0, 0, 0]], 0.5, 0.9, true
3, 2, [[int(i(0, 3, 1)[0]), int(i(0, 2, 1)[0]), float(u(-1, 1, 1)[0]), int(i(0, 3, 1)[0]), int(i(0, 2, 1)[0]), int(i(0, 2, 1)[0])] for _ in range(20)], 0.1, 0.99, false
1, 1, [[0, 0, 1.0, 0, 0, 1]], 1.0, 0.5, true
6, 4, [[int(i(0, 6, 1)[0]), int(i(0, 4, 1)[0]), float(u(-1, 1, 1)[0]), int(i(0, 6, 1)[0]), int(i(0, 4, 1)[0]), int(i(0, 5, 1)[0] == 0)] for _ in range(200)], 0.3, 0.9, true
=== Multi-Armed Bandit With UCB1 | easy | Reinforcement Learning, Probability | ucb1(rewards: array, c: float) -> list
A player stands in front of several slot machines, and wants to find the best one without wasting too many coins. `rewards[a][k]` is what machine `a` pays the `k`-th time it is played.

First play each machine once, in order. Then always choose the one with the largest

```math
\text{average}_a + c \sqrt{\frac{\ln t}{n_a}}
```

where `t` is the number of all plays so far, and `n` how often this machine was played. The smallest number wins if several are equal. Stop when a machine that has no rewards left is chosen.

Return how often each machine was played.
--- paper
[Finite-time Analysis of the Multiarmed Bandit Problem](https://doi.org/10.1023/A:1013689704352) (2002)
--- notes
The second part is large for machines that were rarely played: optimism when unsure. It grows slowly for all machines that are left alone, so no one is given up for good. The same idea leads the tree search of AlphaGo.
--- numpy
def ucb1(rewards, c):
    count, total = np.ones(len(rewards), dtype=int), rewards[:, 0].copy()
    while True:
        a = int(np.argmax(total / count + c * np.sqrt(np.log(count.sum()) / count)))
        if count[a] == rewards.shape[1]:
            return count.tolist()
        total[a] += rewards[a, count[a]]
        count[a] += 1
--- torch
def ucb1(rewards, c):
    averages = rewards.cumsum(1) / torch.arange(1, rewards.shape[1] + 1)
    count = [1] * len(rewards)
    while True:
        t = sum(count)
        scores = [averages[a, k - 1].item() + c * math.sqrt(math.log(t) / k) for a, k in enumerate(count)]
        best = scores.index(max(scores))
        if count[best] == rewards.shape[1]:
            return count
        count[best] += 1
--- tests
[[1, 1, 1], [0, 0, 0]], 1.0
[[0.5, 0.5, 0.5, 0.5], [0.6, 0.6, 0.6, 0.6]], 2.0
u(0, 1, 4, 30), 1.0
u(0, 1, 3, 1), 1.0
u(0, 1, 6, 200), 1.414
=== Targets of Deep Q-Networks | medium | Reinforcement Learning, Deep Learning | dqn_loss(q: array, target_next: array, online_next: array, actions: ints, rewards: array, done: bools, gamma: float, double: bool) -> float
DQN learned to play Atari games from pixels. For a batch of `n` steps, all networks give a row with a value for each action: `q` for the current states, and for the next states `target_next`, from an old copy of the network, and `online_next`, from the current one.

The target of a step is `r + γ · X`, or only `r` if the game was `done`:

- Normally, `X` is the largest value in the row of `target_next`.
- With `double`, the best action is chosen with `online_next`, but its value is taken from `target_next`.

Return the average Huber loss between the value in `q` of the action that was taken and the target: `½ d²` if `|d| <= 1`, otherwise `|d| − ½`. No two values in a row are equal.
--- paper
[Playing Atari with Deep Reinforcement Learning](https://arxiv.org/abs/1312.5602) (2013) and [Deep Reinforcement Learning with Double Q-learning](https://arxiv.org/abs/1509.06461) (2015)
--- notes
The maximum of noisy estimates is too large on average, and these errors add up over time. Double DQN lets one network choose and the other judge. The old copy keeps the target from running away while the network follows it. In a real training, no gradient goes through the target.
--- numpy
def dqn_loss(q, target_next, online_next, actions, rewards, done, gamma, double):
    rows = np.arange(len(q))
    best = (online_next if double else target_next).argmax(1)
    target = rewards + gamma * target_next[rows, best] * ~done
    d = np.abs(q[rows, actions] - target)
    return float(np.where(d <= 1, 0.5 * d ** 2, d - 0.5).mean())
--- torch
def dqn_loss(q, target_next, online_next, actions, rewards, done, gamma, double):
    if double:
        value = target_next.gather(1, online_next.argmax(1, keepdim=True))[:, 0]
    else:
        value = target_next.amax(1)
    target = rewards + gamma * value.masked_fill(done, 0)
    return F.smooth_l1_loss(q.gather(1, actions[:, None])[:, 0], target)
--- tests
[[1, 2]], [[3, 4]], [[5, 0]], [0], [1], [false], 0.5, false
[[1, 2]], [[3, 4]], [[5, 0]], [0], [1], [false], 0.5, true
n(8, 4), n(8, 4), n(8, 4), i(0, 4, 8), n(8), b(8), 0.99, true
n(2, 2), n(2, 2), n(2, 2), [0, 1], [5, -5], [true, true], 0.9, false
n(32, 6), n(32, 6), n(32, 6), i(0, 6, 32), n(32), b(32), 0.99, false
=== Generalized Advantage Estimation | medium | Reinforcement Learning, Deep Learning | gae(rewards: array, values: array, done: bools, gamma: float, trace: float) -> tuple(array, array)
How much better was an action than expected? `rewards` and `done` have one entry for each of `T` steps. `values` has `T + 1` entries, the last one for the state after the last step. `done[t]` says that a game ended with step `t`, so the next value doesn't count.

```math
\delta_t = r_t + \gamma V_{t+1} - V_t \qquad A_t = \delta_t + \gamma\lambda\, A_{t+1}
```

λ is `trace`, and `A` starts again from 0 behind the end of a game. Return the advantages, and the returns `A + V` for all `T` steps.
--- paper
[High-Dimensional Continuous Control Using Generalized Advantage Estimation](https://arxiv.org/abs/1506.02438) (2015)
--- notes
Go backwards with one running value. `λ = 0` trusts the values and only looks one step ahead, `λ = 1` only trusts the real rewards, which are noisy. 0.95 is the usual middle. Both the next value and the next advantage must be cut at the end of a game.
--- numpy
def gae(rewards, values, done, gamma, trace):
    advantages, last = np.empty_like(rewards), 0.0
    for t in range(len(rewards) - 1, -1, -1):
        goes_on = 1.0 - done[t]
        delta = rewards[t] + gamma * values[t + 1] * goes_on - values[t]
        last = delta + gamma * trace * goes_on * last
        advantages[t] = last
    return advantages, advantages + values[:-1]
--- torch
def gae(rewards, values, done, gamma, trace):
    # A = delta + c * next A is a system of linear equations
    goes_on = (~done).double()
    delta = rewards + gamma * goes_on * values[1:] - values[:-1]
    link = torch.diag(gamma * trace * goes_on[:-1], 1)
    advantages = torch.linalg.solve(torch.eye(len(rewards)) - link, delta)
    return advantages, advantages + values[:-1]
--- tests
[1, 1], [0, 0, 0], [false, false], 0.5, 1.0
[1, 1], [0.5, 0.5, 2], [true, false], 0.9, 0.9
n(12), n(13), b(12), 0.99, 0.95
n(5), n(6), [false] * 5, 0.9, 0.0
n(300), n(301), [t % 50 == 49 for t in range(300)], 0.99, 0.95
=== Policy Gradient With a Baseline | medium | Reinforcement Learning, Deep Learning | policy_gradient(states: array, actions: ints, returns: array, w: array, normalize: bool) -> array
The policy is a softmax: in the state `x`, a row of `states`, the probability of each action is `softmax(x @ w)`. `actions` and `returns` say what was done, and how well it went.

REINFORCE makes good actions more likely. Return the gradient with respect to `w` of the average, over the steps, of

```math
-\ln \pi(a_t \mid x_t) \cdot A_t
```

Here `A` is the return minus the average of all returns. If `normalize` is true, also divide it by the standard deviation (dividing by `n`) plus `1e-8`. In PyTorch, try it without autograd.
--- paper
[Simple Statistical Gradient-Following Algorithms for Connectionist Reinforcement Learning](https://doi.org/10.1007/BF00992696) (1992)
--- notes
For a softmax, the gradient of `−ln π(a)` for the logits is `probabilities − one-hot`. Multiply each row by `A / n`, and then by `xᵀ`. Subtracting the average doesn't change the expected gradient, but makes it much less noisy: otherwise every action that was tried gets more likely if all returns are positive.
--- numpy
def policy_gradient(states, actions, returns, w, normalize):
    advantage = returns - returns.mean()
    if normalize:
        advantage = advantage / (returns.std() + 1e-8)
    logits = states @ w
    p = np.exp(logits - logits.max(1, keepdims=True))
    p /= p.sum(1, keepdims=True)
    p[np.arange(len(actions)), actions] -= 1
    return states.T @ (p * advantage[:, None]) / len(actions)
--- torch
def policy_gradient(states, actions, returns, w, normalize):
    w = w.requires_grad_()
    advantage = returns - returns.mean()
    if normalize:
        advantage = advantage / (returns.std(correction=0) + 1e-8)
    policy = torch.distributions.Categorical(logits=states @ w)
    return torch.autograd.grad(-(policy.log_prob(actions) * advantage).mean(), w)[0]
--- tests
[[1], [1]], [0, 1], [1, 0], [[0, 0]], false
[[1, 0], [0, 1]], [0, 1], [3, 1], [[1, 0], [0, 1]], true
n(10, 4), i(0, 3, 10), n(10), n(4, 3), true
n(3, 2), [0, 0, 1], [2, 2, 2], n(2, 2), true
n(60, 6), i(0, 5, 60), n(60), n(6, 5), false
=== Loss of Proximal Policy Optimization | medium | Reinforcement Learning, Deep Learning, Generative AI | ppo_loss(logits: array, old: array, actions: ints, advantages: array, values: array, returns: array, clip: float, value_weight: float, entropy_weight: float) -> float
PPO trains robots and language models. For a batch of steps, `logits` has a row of the current policy for each, and `old` is the logarithm of the probability of the action when it was chosen.

```math
\rho = \frac{\pi(a)}{\pi_{old}(a)} \qquad
L = -\text{mean}\left(\min(\rho A,\ \text{clip}(\rho, 1 - \epsilon, 1 + \epsilon)\, A)\right) + c_v\, \text{mean}\left((V - G)^2\right) - c_e\, \text{mean}(H)
```

`A` are the `advantages`, used as they are, `V` the `values`, `G` the `returns` and `H = −Σ π ln π` is the entropy of the policy. ε is `clip`, and the last two numbers are the weights.
--- paper
[Proximal Policy Optimization Algorithms](https://arxiv.org/abs/1707.06347) (2017)
--- notes
As soon as the policy has moved too far in the direction it is pushed, the clipped part has no gradient any more, so the same data can be used for several updates. The minimum makes sure that a mistake can still be corrected. The entropy keeps the policy from becoming too sure too early.
--- numpy
def ppo_loss(logits, old, actions, advantages, values, returns, clip, value_weight, entropy_weight):
    logits = logits - logits.max(1, keepdims=True)
    log_p = logits - np.log(np.exp(logits).sum(1, keepdims=True))
    ratio = np.exp(log_p[np.arange(len(actions)), actions] - old)
    gain = np.minimum(ratio * advantages, np.clip(ratio, 1 - clip, 1 + clip) * advantages).mean()
    entropy = -(np.exp(log_p) * log_p).sum(1).mean()
    return float(-gain + value_weight * ((values - returns) ** 2).mean() - entropy_weight * entropy)
--- torch
def ppo_loss(logits, old, actions, advantages, values, returns, clip, value_weight, entropy_weight):
    policy = torch.distributions.Categorical(logits=logits)
    ratio = (policy.log_prob(actions) - old).exp()
    clipped = ratio.clamp(1 - clip, 1 + clip)
    loss = torch.maximum(-advantages * ratio, -advantages * clipped).mean()
    return loss + value_weight * F.mse_loss(values, returns) - entropy_weight * policy.entropy().mean()
--- tests
[[0, 0]], [-1], [0], [1], [1], [2], 0.2, 0.5, 0.0
[[1, 0], [0, 1]], [-1, -0.5], [0, 0], [1, -1], [0, 0], [0, 0], 0.1, 0.0, 0.1
n(8, 4), u(-2, -0.5, 8), i(0, 4, 8), n(8), n(8), n(8), 0.2, 0.5, 0.01
n(2, 3), u(-1, 0, 2), [2, 1], [0, 0], n(2), n(2), 0.2, 1.0, 0.5
n(50, 6), u(-3, -0.5, 50), i(0, 6, 50), n(50), n(50), n(50), 0.1, 0.5, 0.02
=== Prioritized Experience Replay | medium | Reinforcement Learning | prioritized_sample(errors: array, random: array, alpha: float, beta: float) -> tuple(ints, array)
An agent keeps old steps and learns from them again, more often from those that surprised it. `errors` has the last error of each step.

1. The priority of a step is `(|error| + 0.01)^alpha`, and its probability is that divided by the sum of all.
2. Each number of `random`, between 0 and 1, picks a step: the first one for which the running sum of the probabilities is larger than the number.
3. The picked steps get the weights `(n · probability)^(−beta)`, divided by the largest of the weights that were picked. `n` is the number of all steps.

Return the positions and the weights.
--- paper
[Prioritized Experience Replay](https://arxiv.org/abs/1511.05952) (2015)
--- notes
`np.searchsorted` with `side="right"` finds all positions at once. Real implementations keep the sums in a tree, so that changing a priority takes only `log n` steps. The weights make up for seeing some steps too often, which would otherwise change what is learned.
--- numpy
def prioritized_sample(errors, random, alpha, beta):
    p = (np.abs(errors) + 0.01) ** alpha
    p /= p.sum()
    index = np.minimum(np.searchsorted(np.cumsum(p), random, side="right"), len(p) - 1)
    weights = (len(p) * p[index]) ** -beta
    return index, weights / weights.max()
--- torch
def prioritized_sample(errors, random, alpha, beta):
    p = F.normalize((errors.abs() + 0.01) ** alpha, p=1, dim=0)
    index = (p.cumsum(0)[None] <= random[:, None]).sum(1).clamp(max=len(p) - 1)
    lowest = p[index].min()
    return index, (lowest / p[index]) ** beta
--- tests
[0.99, -2.99], [0.1, 0.5], 1.0, 1.0
[1, 2, 3], [0, 0.5, 0.99], 0.0, 0.5
n(20), u(0, 1, 8), 0.6, 0.4
[0], [0.7], 0.5, 0.5
n(500), u(0, 1, 40), 0.7, 0.9
=== Tree Search of AlphaZero | hard | Reinforcement Learning, Tree | puct_search(children: list, priors: list, values: array, simulations: int, c: float) -> list
AlphaZero thinks ahead with a tree of positions. Position 0 is the current one. `children[i]` lists the positions after each move from position `i`, `priors[i]` what the network thinks of these moves, and `values[i]` how good it considers position `i` for the player whose turn it is there. In each simulation:

1. Start at position 0. While the current position was visited before and has children, go to the child with the largest

```math
Q + c \cdot P \cdot \frac{\sqrt{N_{\text{parent}}}}{1 + N_{\text{child}}}
```

   `P` is the prior of the move and `N` counts visits. `Q` is the average value of the child for the player at the parent, and 0 if it was never visited. The first child wins if several are equal.

2. The value of the position where this ends is `values` of it. Go back up to position 0. Each position on the way gets one more visit and the value added to its sum. From one level to the next, the sign changes, because the players take turns.

Return how often each child of position 0 was visited.
--- paper
[Mastering Chess and Shogi by Self-Play with a General Reinforcement Learning Algorithm](https://arxiv.org/abs/1712.01815) (2017)
--- notes
Keep the sum of values of each position from the view of the player whose turn it is there. A parent then sees a child as `−sum / visits`. The number of visits is a better guide for the move than the value, because a single lucky look can't make it large. The network learns from these visits.
--- numpy
def puct_search(children, priors, values, simulations, c):
    visits, total = [0] * len(children), [0.0] * len(children)
    for _ in range(simulations):
        path = [0]
        while visits[path[-1]] and children[path[-1]]:
            parent = path[-1]
            def score(k):
                child = children[parent][k]
                quality = -total[child] / visits[child] if visits[child] else 0.0
                return quality + c * priors[parent][k] * math.sqrt(visits[parent]) / (1 + visits[child])
            path.append(children[parent][max(range(len(children[parent])), key=score)])
        value = float(values[path[-1]])
        for node in reversed(path):
            visits[node] += 1
            total[node] += value
            value = -value
    return [visits[child] for child in children[0]]
--- check
def puct_search(children, priors, values, simulations, c):
    n, w = collections.Counter(), collections.Counter()
    def simulate(node):
        # The value for the player to move at this node
        if n[node] == 0 or not children[node]:
            value = float(values[node])
        else:
            best, chosen = -math.inf, None
            for child, prior in zip(children[node], priors[node]):
                q = -w[child] / n[child] if n[child] else 0.0
                puct = q + c * prior * n[node] ** 0.5 / (n[child] + 1)
                if puct > best:
                    best, chosen = puct, child
            value = -simulate(chosen)
        n[node] += 1
        w[node] += value
        return value
    for _ in range(simulations):
        simulate(0)
    return [n[child] for child in children[0]]
--- tests
[[1, 2], [], []], [[0.5, 0.5], [], []], [0, -1, 1], 5, 1.0
[[1, 2], [3], [4], [], []], [[0.8, 0.2], [1], [1], [], []], [0, 0.1, 0.2, -0.9, 0.7], 10, 1.5
[[1, 2, 3], [4, 5], [6, 7], [8, 9]] + [[]] * 6, [[0.51, 0.27, 0.22], [0.63, 0.37], [0.45, 0.55], [0.29, 0.71]] + [[]] * 6, u(-1, 1, 10), 60, 1.25
[[1], []], [[1], []], [0.5, 0.5], 1, 1.0
[[4 * k + j for j in range(1, 5)] if k < 21 else [] for k in range(85)], [p if k < 21 else [] for k, p in enumerate(fine(85, 4))], u(-1, 1, 85), 400, 2.0
=== Temporal Differences With Eligibility Traces | medium | Reinforcement Learning | td_lambda(states: int, episodes: list, rate: float, gamma: float, trace: float) -> array
Learn how good each state is while walking through them. All values and all traces start at 0. Each episode is a list of steps `[s, r, n]`: from state `s`, the agent got the reward `r` and came to state `n`. An `n` of -1 is the end, with the value 0. The traces start at 0 again for each episode.

For each step:

```math
\begin{aligned}
\delta &= r + \gamma V(n) - V(s) \\
e(s) &\leftarrow e(s) + 1 \\
V &\leftarrow V + \eta\, \delta\, e \qquad e \leftarrow \gamma\lambda\, e
\end{aligned}
```

The last line is for all states at once. η is `rate` and λ is `trace`. Return the values.
--- paper
[Learning to Predict by the Methods of Temporal Differences](https://doi.org/10.1007/BF00115009) (1988)
--- notes
The trace remembers which states were visited lately, so a surprise is shared with all states that led to it, not only the last one. With `λ = 0` only the current state learns. Generalized advantage estimation is the same idea seen from the other direction.
--- numpy
def td_lambda(states, episodes, rate, gamma, trace):
    values = np.zeros(states)
    for episode in episodes:
        e = np.zeros(states)
        for s, r, n in episode:
            delta = r + gamma * (values[n] if n >= 0 else 0.0) - values[s]
            e[s] += 1
            values += rate * delta * e
            e *= gamma * trace
    return values
--- torch
def td_lambda(states, episodes, rate, gamma, trace):
    values = torch.zeros(states + 1)
    for episode in episodes:
        visited = []
        for t, (s, r, n) in enumerate(episode):
            visited.append(s)
            delta = r + gamma * values[n] - values[s]
            weight = (gamma * trace) ** torch.arange(t, -1, -1).double()
            values.index_add_(0, torch.tensor(visited), rate * delta * weight)
    return values[:-1]
--- tests
2, [[[0, 0.0, 1], [1, 1.0, -1]]], 0.5, 1.0, 1.0
2, [[[0, 0.0, 1], [1, 1.0, -1]], [[0, 0.0, 1], [1, 1.0, -1]]], 0.5, 1.0, 0.0
4, [[[s, float(r), n] for s, r, n in zip([0, 1, 2, 1, 3], u(-1, 1, 5), [1, 2, 1, 3, -1])] for _ in range(4)], 0.1, 0.9, 0.8
1, [[[0, 1.0, 0], [0, 1.0, 0], [0, 1.0, -1]]], 0.2, 0.9, 0.5
8, [[[s, float(r), n] for s, r, n in zip(p, u(-1, 1, 8), p[1:] + [-1])] for p in [perm(8) for _ in range(15)]], 0.2, 0.95, 0.7
=== Soft Actor-Critic Targets | hard | Reinforcement Learning, Deep Learning | sac_targets(mean: array, log_std: array, noise: array, w1: array, w2: array, rewards: array, done: bools, gamma: float, alpha: float) -> tuple(array, array)
Soft actor-critic learns to control robots, whose actions are real numbers. In the next state of each step, the policy gives a bell curve with `mean` and `log_std`, both of shape `(n, d)`.

1. Draw an action: `u = mean + exp(log_std) · noise`, then `a = tanh(u)`, so that it is between -1 and 1.
2. The logarithm of its probability density is the sum over the `d` numbers of

```math
-\frac{\epsilon^2}{2} - \ln\sigma - \frac{\ln 2\pi}{2} - \ln\left(1 - \tanh^2(u)\right)
```

3. Two critics judge the action: `a @ w1` and `a @ w2`, where both are vectors. Take the smaller value.
4. The target is `r + γ · (value − alpha · log-density)`, or only `r` if `done`.

Return the log-densities and the targets. `u` can be far from 0, where `1 − tanh²(u)` is rounded to 0.
--- paper
[Soft Actor-Critic: Off-Policy Maximum Entropy Deep Reinforcement Learning with a Stochastic Actor](https://arxiv.org/abs/1801.01290) (2018)
--- notes
`ln(1 − tanh²(u)) = 2 (ln 2 − u − softplus(−2u))` works for every `u`. That term comes from squeezing the bell curve into the range from -1 to 1. The agent gets an extra reward for being random, weighted by `alpha`, so it keeps exploring. The smaller of two critics avoids values that are too high.
--- numpy
def sac_targets(mean, log_std, noise, w1, w2, rewards, done, gamma, alpha):
    u = mean + np.exp(log_std) * noise
    squeeze = 2 * (np.log(2) - u - np.logaddexp(0, -2 * u))
    log_p = (-0.5 * noise ** 2 - log_std - 0.5 * np.log(2 * np.pi) - squeeze).sum(1)
    a = np.tanh(u)
    value = np.minimum(a @ w1, a @ w2) - alpha * log_p
    return log_p, rewards + gamma * value * ~done
--- torch
def sac_targets(mean, log_std, noise, w1, w2, rewards, done, gamma, alpha):
    curve = torch.distributions.Normal(mean, log_std.exp())
    u = curve.loc + curve.scale * noise
    change = torch.distributions.transforms.TanhTransform().log_abs_det_jacobian(u, u.tanh())
    log_p = (curve.log_prob(u) - change).sum(1)
    value = torch.stack([u.tanh() @ w1, u.tanh() @ w2]).amin(0) - alpha * log_p
    return log_p, torch.where(done, rewards, rewards + gamma * value)
--- tests
[[0]], [[0]], [[0]], [1], [2], [1], [false], 0.9, 0.2
[[0], [1]], [[0], [-1]], [[1], [1]], [1], [-1], [1, 2], [false, true], 0.9, 0.2
n(6, 3), n(6, 3), n(6, 3), n(3), n(3), n(6), b(6), 0.99, 0.2
[[60], [-45]], [[0], [0]], [[1], [0]], [1], [1], [0, 0], [false, false], 0.9, 0.1
n(30, 4), n(30, 4), n(30, 4), n(4), n(4), n(30), b(30), 0.98, 0.05
=== Gumbel-Softmax | medium | Reinforcement Learning, Generative AI, Deep Learning | gumbel_softmax(logits: array, random: array, temperature: float, hard: bool) -> array
How can a network learn through a random choice? For each row of `logits`, with numbers of `random` between 0 and 1:

1. Compute the noise `g = −ln(−ln(random))`.
2. Return the softmax of `(logits + g) / temperature`.

If `hard` is true, return a 1 for the largest value of each row and 0 for all others instead. No two are equal.
--- paper
[Categorical Reparameterization with Gumbel-Softmax](https://arxiv.org/abs/1611.01144) (2016)
--- notes
Taking the largest of `logits + g` picks each class exactly with its softmax probability, which is worth remembering for itself. The softmax makes a smooth version of this choice that has a gradient, and gets closer to 0 and 1 as the temperature falls. The hard version uses the gradient of the smooth one.
--- numpy
def gumbel_softmax(logits, random, temperature, hard):
    z = (logits - np.log(-np.log(random))) / temperature
    if hard:
        return np.eye(z.shape[1])[z.argmax(1)]
    e = np.exp(z - z.max(1, keepdims=True))
    return e / e.sum(1, keepdims=True)
--- torch
def gumbel_softmax(logits, random, temperature, hard):
    noise = torch.distributions.Gumbel(0.0, 1.0).icdf(random)
    soft = ((logits + noise) / temperature).softmax(1)
    return F.one_hot(soft.argmax(1), logits.shape[1]).double() if hard else soft
--- tests
[[0, 1]], [[0.5, 0.5]], 1.0, false
[[0, 1], [2, 0]], [[0.9, 0.1], [0.5, 0.5]], 1.0, true
n(5, 4), u(0.01, 0.99, 5, 4), 0.5, false
n(3, 2), u(0.01, 0.99, 3, 2), 0.01, false
n(20, 8), u(0.01, 0.99, 20, 8), 2.0, true
=== Quantile Regression DQN | hard | Reinforcement Learning, Deep Learning, Statistics | quantile_loss(predicted: array, target: array, kappa: float) -> float
Instead of the average return, an agent can learn the whole distribution of returns. For each of `n` steps, `predicted` has `k` numbers that should become quantiles: number `i` that of the level `τ = (i + 0.5) / k`. `target` has `m` samples of the return for each step.

For each pair, with `d = target − predicted`, the Huber loss is `½ d²` if `|d| <= κ`, otherwise `κ (|d| − ½ κ)`. The loss of the pair is

```math
\left|\tau_i - [d < 0]\right| \cdot \frac{\text{Huber}(d)}{\kappa}
```

where `[d < 0]` is 1 if `d` is negative and 0 otherwise. For each step, average over the samples and add up over the quantiles. Return the average over the steps.
--- paper
[Distributional Reinforcement Learning with Quantile Regression](https://arxiv.org/abs/1710.10044) (2017)
--- notes
Use an array of all pairs, shape `(n, k, m)`. For the level 0.9, being too low costs nine times as much as being too high, so the prediction moves up until 90% of the samples are below it. The agent then knows not only what to expect, but also how risky an action is.
--- numpy
def quantile_loss(predicted, target, kappa):
    k = predicted.shape[1]
    tau = (np.arange(k) + 0.5) / k
    d = target[:, None, :] - predicted[:, :, None]
    huber = np.where(np.abs(d) <= kappa, 0.5 * d ** 2, kappa * (np.abs(d) - 0.5 * kappa))
    return float((np.abs(tau[:, None] - (d < 0)) * huber / kappa).mean(2).sum(1).mean())
--- torch
def quantile_loss(predicted, target, kappa):
    total = 0.0
    k, m = predicted.shape[1], target.shape[1]
    for i in range(k):
        guess = predicted[:, i:i + 1].expand(-1, m)
        weight = torch.where(target < guess, 1 - (i + 0.5) / k, (i + 0.5) / k)
        total = total + (weight * F.huber_loss(guess, target, reduction="none", delta=kappa)).mean() / kappa
    return total
--- tests
[[0, 1]], [[1]], 1.0
[[0]], [[2, -2]], 1.0
n(4, 5), n(4, 3), 1.0
n(1, 1), n(1, 4), 0.5
n(16, 8), n(16, 8), 2.0
