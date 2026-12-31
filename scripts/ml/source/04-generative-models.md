=== Noise Schedules of Diffusion Models | easy | Generative AI, Deep Learning | noise_schedule(steps: int, kind: str) -> array
A diffusion model destroys an image step by step with noise, and learns to undo it. How much of the image is left after step `t` is

```math
\bar\alpha_t = \prod_{s=1}^{t} (1 - \beta_s)
```

- `"linear"`: the β go in equal steps from 0.0001 to 0.02.
- `"cosine"`: with `f(t) = cos²((t / steps + 0.008) / 1.008 · π / 2)`, let `β_t = 1 − f(t) / f(t − 1)`, but at most 0.999.

Return ᾱ for the steps 1 to `steps`. There are at least two steps.
--- paper
[Denoising Diffusion Probabilistic Models](https://arxiv.org/abs/2006.11239) (2020) and [Improved Denoising Diffusion Probabilistic Models](https://arxiv.org/abs/2102.09672) (2021)
--- notes
`np.cumprod` gives the products. With the linear schedule, small images are nearly pure noise long before the end, so many steps are wasted. The cosine destroys them more evenly. The limit of 0.999 only matters for the last step.
--- numpy
def noise_schedule(steps, kind):
    if kind == "linear":
        beta = np.linspace(0.0001, 0.02, steps)
    else:
        f = np.cos((np.arange(steps + 1) / steps + 0.008) / 1.008 * np.pi / 2) ** 2
        beta = np.minimum(1 - f[1:] / f[:-1], 0.999)
    return np.cumprod(1 - beta)
--- torch
def noise_schedule(steps, kind):
    if kind == "linear":
        return torch.exp(torch.log1p(-torch.linspace(0.0001, 0.02, steps)).cumsum(0))
    f = lambda t: math.cos((t / steps + 0.008) / 1.008 * math.pi / 2) ** 2
    beta = [min(1 - f(t) / f(t - 1), 0.999) for t in range(1, steps + 1)]
    return (1 - torch.tensor(beta)).cumprod(0)
--- tests
4, "linear"
4, "cosine"
2, "linear"
50, "cosine"
1000, "linear"
=== Add Noise to an Image | easy | Generative AI, Deep Learning | add_noise(x: array, noise: array, alpha_bar: array, t: ints) -> tuple(array, array)
To train a diffusion model, no one runs through all steps. A noisy image for any step can be made at once. `x` and `noise` have shape `(n, channels, height, width)`, and image `i` gets the noise of step `t[i]`, a position in `alpha_bar`:

```math
x_t = \sqrt{\bar\alpha_t}\, x + \sqrt{1 - \bar\alpha_t}\, \epsilon
```

Some models don't predict the noise ε, but the velocity `v = √ᾱ ε − √(1 − ᾱ) x`. Return the noisy images and `v`.
--- paper
[Denoising Diffusion Probabilistic Models](https://arxiv.org/abs/2006.11239) (2020) and [Progressive Distillation for Fast Sampling of Diffusion Models](https://arxiv.org/abs/2202.00512) (2022)
--- notes
Pick `alpha_bar[t]` and give it the shape `(n, 1, 1, 1)`, so that each image is multiplied by its own number. The two factors are the sine and cosine of an angle, so the noisy image and the velocity are the two vectors turned by it. That is why both can be computed back from `x_t` and `v`.
--- numpy
def add_noise(x, noise, alpha_bar, t):
    a = alpha_bar[t][:, None, None, None]
    signal, sigma = np.sqrt(a), np.sqrt(1 - a)
    return signal * x + sigma * noise, signal * noise - sigma * x
--- torch
def add_noise(x, noise, alpha_bar, t):
    angle = torch.acos(alpha_bar[t].sqrt())
    turn = lambda a, b: torch.einsum("n,nchw->nchw", angle.cos(), a) + torch.einsum("n,nchw->nchw", angle.sin(), b)
    return turn(x, noise), turn(noise, -x)
--- tests
[[[[1]]]], [[[[2]]]], [0.75, 0.25], [1]
[[[[1, 0]]], [[[1, 0]]]], [[[[0, 1]]], [[[0, 1]]]], [0.9, 0.36], [0, 1]
n(3, 2, 2, 2), n(3, 2, 2, 2), [0.9, 0.7, 0.4, 0.1], [3, 0, 2]
n(1, 1, 3, 3), n(1, 1, 3, 3), [0.5], [0]
n(4, 3, 5, 5), n(4, 3, 5, 5), [0.99, 0.8, 0.5, 0.2, 0.05], [4, 1, 1, 3]
=== One Denoising Step of DDPM | medium | Generative AI, Deep Learning | ddpm_step(x: array, predicted: array, noise: array, beta: array, t: int) -> array
Go back one step from a noisy image `x` at step `t`, a position in `beta`. `predicted` is the noise that the model sees in it. With `α = 1 − β` and `ᾱ` as the product of all α up to `t`:

1. Estimate the clean image, and limit it to -1 to 1:

```math
\hat x_0 = \frac{x - \sqrt{1 - \bar\alpha_t}\, \hat\epsilon}{\sqrt{\bar\alpha_t}}
```

2. Mix it with `x`:

```math
\mu = \frac{\sqrt{\bar\alpha_{t-1}}\, \beta_t}{1 - \bar\alpha_t} \hat x_0 + \frac{\sqrt{\alpha_t}\,(1 - \bar\alpha_{t-1})}{1 - \bar\alpha_t} x
```

3. Add `σ · noise`, with `σ² = β_t (1 − ᾱ_{t−1}) / (1 − ᾱ_t)`.

For `t = 0`, use `ᾱ_{−1} = 1`. All arrays except `beta` have the same shape.
--- paper
[Denoising Diffusion Probabilistic Models](https://arxiv.org/abs/2006.11239) (2020)
--- notes
In the last step, the variance becomes 0 and `μ` is just the estimate, without a special case. Limiting the estimate keeps small mistakes from adding up over a thousand steps. The other form of the formula, which works directly with the noise, is the same without this limit.
--- numpy
def ddpm_step(x, predicted, noise, beta, t):
    alpha_bar = np.cumprod(1 - beta)
    now, before = alpha_bar[t], alpha_bar[t - 1] if t else 1.0
    clean = np.clip((x - np.sqrt(1 - now) * predicted) / np.sqrt(now), -1, 1)
    mean = (np.sqrt(before) * beta[t] * clean + np.sqrt(1 - beta[t]) * (1 - before) * x) / (1 - now)
    return mean + np.sqrt(beta[t] * (1 - before) / (1 - now)) * noise
--- torch
def ddpm_step(x, predicted, noise, beta, t):
    bars = torch.cat([torch.ones(1), (1 - beta).cumprod(0)])
    before, now = bars[t], bars[t + 1]
    clean = (x / now.sqrt() - (1 / now - 1).sqrt() * predicted).clamp(-1, 1)
    # The product of two bell curves: precisions add up
    alpha = 1 - beta[t]
    if t == 0:
        return clean
    variance = 1 / (alpha / beta[t] + 1 / (1 - before))
    mean = variance * (alpha.sqrt() / beta[t] * x + before.sqrt() / (1 - before) * clean)
    return mean + variance.sqrt() * noise
--- tests
[0.5], [0.2], [1], [0.1, 0.2], 1
[0.5], [0.2], [1], [0.1, 0.2], 0
n(3, 3), n(3, 3), n(3, 3), np.linspace(0.01, 0.2, 10).round(3).tolist(), 6
n(2, 4), n(2, 4), n(2, 4), [0.02, 0.05, 0.1], 2
n(3, 6, 6), n(3, 6, 6), n(3, 6, 6), np.linspace(0.0001, 0.02, 200).round(6).tolist(), 150
=== Fast Sampling With DDIM | medium | Generative AI, Deep Learning | ddim_sample(x: array, w: array, b: array, alpha_bar: array, steps: ints) -> array
DDPM needs a thousand steps for one image. DDIM can leave most of them out. The noise predictor here is simple: `ε = x @ w + b · t`, where `x` has shape `(n, d)` and `t` is the current step.

`steps` has the steps that are used, from the noisiest one down, as positions in `alpha_bar`. For each step `t` and the next one `s`:

```math
\hat x_0 = \frac{x - \sqrt{1 - \bar\alpha_t}\, \epsilon}{\sqrt{\bar\alpha_t}} \qquad x \leftarrow \sqrt{\bar\alpha_s}\, \hat x_0 + \sqrt{1 - \bar\alpha_s}\, \epsilon
```

After the last step, use `ᾱ_s = 1`, so the result is the last `x̂₀`.
--- paper
[Denoising Diffusion Implicit Models](https://arxiv.org/abs/2010.02502) (2020)
--- notes
Remove the predicted noise completely, then put the same noise back, but only as much as belongs to the next step. No random numbers are involved, so the same start always gives the same image, and one can move smoothly between two images. 20 to 50 steps are often enough.
--- numpy
def ddim_sample(x, w, b, alpha_bar, steps):
    levels = np.append(alpha_bar[steps], 1.0)
    for i, t in enumerate(steps):
        noise = x @ w + b * t
        clean = (x - np.sqrt(1 - levels[i]) * noise) / np.sqrt(levels[i])
        x = np.sqrt(levels[i + 1]) * clean + np.sqrt(1 - levels[i + 1]) * noise
    return x
--- torch
def ddim_sample(x, w, b, alpha_bar, steps):
    # x / sqrt(alpha_bar) moves in a straight line along the noise
    sigma = torch.cat([((1 - alpha_bar[steps]) / alpha_bar[steps]).sqrt(), torch.zeros(1)])
    scale = torch.cat([alpha_bar[steps].sqrt(), torch.ones(1)])
    y = x / scale[0]
    for i, t in enumerate(steps):
        y = y + (sigma[i + 1] - sigma[i]) * (scale[i] * y @ w + b * t)
    return y
--- tests
[[1]], [[0.5]], [0], [0.8, 0.5], [1, 0]
[[1, 0]], [[0, 1], [1, 0]], [0, 0], [0.9, 0.6, 0.2], [2]
n(3, 2), n(2, 2), [0.01, -0.02], np.linspace(0.98, 0.05, 20).round(3).tolist(), [18, 12, 6, 0]
n(1, 3), n(3, 3), [0, 0, 0.1], [0.9, 0.7, 0.5, 0.3], [3, 2, 1, 0]
n(8, 4), [[v / 3 for v in row] for row in n(4, 4)], [0.001, 0, -0.001, 0.002], np.linspace(0.995, 0.02, 100).round(4).tolist(), [90, 80, 60, 45, 30, 20, 10, 5, 0]
=== Classifier-Free Guidance | easy | Generative AI, Deep Learning | guided_noise(conditional: array, unconditional: array, scale: float, rescale: float) -> array
To make an image follow its description more closely, the model predicts the noise twice: with the description and without it. Both predictions have shape `(n, d)`.

1. Go from the one without in the direction of the other: `guided = unconditional + scale · (conditional − unconditional)`.
2. A large `scale` makes images too bright. So compute for each row the standard deviations (dividing by `d`) of `conditional` and `guided`, and `matched = guided · std(conditional) / std(guided)`.
3. Return `rescale · matched + (1 − rescale) · guided`.
--- paper
[Classifier-Free Diffusion Guidance](https://arxiv.org/abs/2207.12598) (2022) and [Common Diffusion Noise Schedules and Sample Steps are Flawed](https://arxiv.org/abs/2305.08891) (2023)
--- notes
With a scale of 1 the description is used as it is, and larger values exaggerate it: less variety, but closer to the text. While training, the description is left out for some images, so one model learns both. A "negative prompt" simply takes the place of the prediction without a description.
--- numpy
def guided_noise(conditional, unconditional, scale, rescale):
    guided = unconditional + scale * (conditional - unconditional)
    factor = conditional.std(1, keepdims=True) / guided.std(1, keepdims=True)
    return guided * (rescale * factor + 1 - rescale)
--- torch
def guided_noise(conditional, unconditional, scale, rescale):
    guided = torch.lerp(unconditional, conditional, scale)
    matched = guided * conditional.std(1, correction=0, keepdim=True) / guided.std(1, correction=0, keepdim=True)
    return torch.lerp(guided, matched, rescale)
--- tests
[[1, 2]], [[0, 0]], 3.0, 0.0
[[1, 2]], [[0, 0]], 3.0, 1.0
n(4, 6), n(4, 6), 7.5, 0.7
n(2, 3), n(2, 3), 1.0, 0.5
n(10, 16), n(10, 16), 5.0, 0.3
=== Flow Matching | medium | Generative AI, Deep Learning | flow_matching(noise: array, data: array, t: array, w: array, b: array, steps: int) -> tuple(float, array)
Newer image models learn to move noise to images along straight lines. `noise` and `data` have shape `(n, d)`, and `t` has `n` numbers between 0 and 1. The model here is simple: `v(x, t) = x @ w + b · t`.

**Training:** put each sample on the line at its time, `x = (1 − t) · noise + t · data`. The model should predict the direction of the line, `data − noise`. The loss is the average of the squared differences over all numbers.

**Sampling:** start with `noise` at time 0, and take `steps` steps of the size `h = 1 / steps`: `x ← x + h · v(x, time)`, with the time at the start of the step.

Return the loss, and the samples.
--- paper
[Flow Matching for Generative Modeling](https://arxiv.org/abs/2210.02747) (2022) and [Rectified Flow](https://arxiv.org/abs/2209.03003) (2022)
--- notes
There is no noise schedule and no product of α. Sampling is Euler's method for a differential equation, and the straighter the paths, the fewer steps it needs. Lines of different pairs cross, so the model learns the average direction, and the real paths still bend.
--- numpy
def flow_matching(noise, data, t, w, b, steps):
    t = t[:, None]
    x = (1 - t) * noise + t * data
    loss = ((x @ w + b * t - (data - noise)) ** 2).mean()
    x = noise
    for i in range(steps):
        x = x + (x @ w + b * i / steps) / steps
    return loss, x
--- torch
def flow_matching(noise, data, t, w, b, steps):
    model = lambda x, t: x @ w + torch.outer(t, b)
    loss = F.mse_loss(model(noise + t[:, None] * (data - noise), t), data - noise)
    x = noise.clone()
    for time in torch.arange(steps) / steps:
        x += model(x, time.expand(len(x)).double()) / steps
    return loss, x
--- tests
[[0]], [[1]], [0.5], [[1]], [0], 2
[[0, 1]], [[2, 1]], [0], [[0, 0], [0, 0]], [2, 0], 4
n(5, 3), n(5, 3), u(0, 1, 5), n(3, 3), n(3), 8
n(1, 2), n(1, 2), [1], n(2, 2), n(2), 1
n(20, 4), n(20, 4), u(0, 1, 20), n(4, 4), n(4), 50
=== Adaptive Layer Norm of Diffusion Transformers | medium | Generative AI, Deep Learning | dit_block(x: array, condition: array, modulation: array, bias: array, w: array) -> array
A diffusion transformer tells each layer the time step and the description through its normalization. `x` has shape `(tokens, d)`, and `condition` has `c` numbers.

1. Compute `SiLU(condition) @ modulation + bias`, where `modulation` has shape `(c, 3d)`. Split it into three parts of the size `d`, in this order: shift, scale and gate. `SiLU(z) = z · sigmoid(z)`.
2. Normalize each token: subtract the mean, and divide by the root of the variance plus `1e-6`.
3. Return `x + gate · ((normalized · (1 + scale) + shift) @ w)`.
--- paper
[Scalable Diffusion Models with Transformers](https://arxiv.org/abs/2212.09748) (2022)
--- notes
The same three vectors are used for all tokens. At the start of the training `modulation` and `bias` are 0, so the gate is closed and each block does nothing. This "adaLN-Zero" works better than giving the condition to the model as additional tokens, and is cheaper.
--- numpy
def dit_block(x, condition, modulation, bias, w):
    shift, scale, gate = np.split(condition / (1 + np.exp(-condition)) @ modulation + bias, 3)
    normal = (x - x.mean(1, keepdims=True)) / np.sqrt(x.var(1, keepdims=True) + 1e-6)
    return x + gate * ((normal * (1 + scale) + shift) @ w)
--- torch
def dit_block(x, condition, modulation, bias, w):
    shift, scale, gate = (F.silu(condition) @ modulation + bias).chunk(3)
    normal = F.layer_norm(x, x.shape[1:], eps=1e-6)
    return x + gate * ((torch.addcmul(shift, normal, 1 + scale)) @ w)
--- tests
[[1, 3]], [0], [[1, 1, 1, 1, 1, 1]], [0, 0, 0, 0, 1, 1], [[1, 0], [0, 1]]
[[1, 3], [2, 0]], [2], [[1, 0, 0, 0, 1, 0]], [0, 0, 0, 0, 0, 0], [[1, 0], [0, 1]]
n(4, 3), n(5), n(5, 9), n(9), n(3, 3)
n(1, 2), n(2), [[0] * 6, [0] * 6], [0] * 6, n(2, 2)
n(16, 6), n(8), n(8, 18), n(18), n(6, 6)
=== Variational Autoencoder | medium | Generative AI, Deep Learning | vae_loss(x: array, mean: array, log_variance: array, noise: array, w: array, beta: float) -> tuple(array, float)
A variational autoencoder describes each input by a bell curve and draws a point from it, from which the input should be rebuilt. For the `n` rows of `x`, the encoder gave `mean` and `log_variance`, both of shape `(n, z)`.

1. Draw a point with the given `noise`: `z = mean + exp(log_variance / 2) · noise`.
2. The decoder computes the logits `z @ w`, and the sigmoid of them should be `x`, whose values are between 0 and 1.
3. For each row, add up the binary cross-entropy of all its values, plus `beta` times the KL divergence from a standard normal distribution:

```math
-\frac{1}{2} \sum_j \left(1 + \ln \sigma_j^2 - \mu_j^2 - \sigma_j^2\right)
```

Return `z`, and the average loss of the rows.
--- paper
[Auto-Encoding Variational Bayes](https://arxiv.org/abs/1312.6114) (2013) and [beta-VAE](https://openreview.net/forum?id=Sy2fzU9gl) (2017)
--- notes
Drawing a random number has no gradient. Moving the randomness into `noise` makes `z` a normal function of the mean and variance: the "reparameterization trick". The KL part keeps all the bell curves close to the same place, so that new points can be drawn from there later.
--- numpy
def vae_loss(x, mean, log_variance, noise, w, beta):
    z = mean + np.exp(log_variance / 2) * noise
    logits = z @ w
    rebuild = (np.logaddexp(0, logits) - x * logits).sum(1)
    kl = -0.5 * (1 + log_variance - mean ** 2 - np.exp(log_variance)).sum(1)
    return z, (rebuild + beta * kl).mean()
--- torch
def vae_loss(x, mean, log_variance, noise, w, beta):
    curve = torch.distributions.Normal(mean, (log_variance / 2).exp())
    z = curve.loc + curve.scale * noise
    rebuild = F.binary_cross_entropy_with_logits(z @ w, x, reduction="sum")
    kl = torch.distributions.kl_divergence(curve, torch.distributions.Normal(0.0, 1.0)).sum()
    return z, (rebuild + beta * kl) / len(x)
--- tests
[[1, 0]], [[1]], [[0]], [[0]], [[2, -2]], 1.0
[[1], [0]], [[0], [0]], [[0], [0]], [[1], [1]], [[1]], 1.0
u(0, 1, 4, 5), n(4, 2), n(4, 2), n(4, 2), n(2, 5), 0.5
u(0, 1, 1, 3), n(1, 2), n(1, 2), n(1, 2), n(2, 3), 0.0
u(0, 1, 16, 10), n(16, 4), n(16, 4), n(16, 4), n(4, 10), 4.0
=== Losses of Generative Adversarial Networks | easy | Generative AI, Deep Learning | gan_losses(real: array, fake: array, kind: str) -> tuple(float, float)
Two networks play against each other. The discriminator gives a number to each image, high if it looks real. The generator makes `fake` images that should get high numbers, too. From the numbers for `real` and `fake` images, return the average loss of the discriminator and that of the generator:

- `"standard"`: with the sigmoid σ, the discriminator has `mean(−ln σ(real)) + mean(−ln(1 − σ(fake)))`, and the generator `mean(−ln σ(fake))`.
- `"hinge"`: `mean(max(0, 1 − real)) + mean(max(0, 1 + fake))`, and `−mean(fake)`.
- `"wasserstein"`: `mean(fake) − mean(real)`, and `−mean(fake)`.

There can be another number of real images than of fake ones, and numbers can be very large.
--- paper
[Generative Adversarial Networks](https://arxiv.org/abs/1406.2661) (2014), [Wasserstein GAN](https://arxiv.org/abs/1701.07875) (2017) and [Geometric GAN](https://arxiv.org/abs/1705.02894) (2017)
--- notes
`−ln σ(x) = ln(1 + e⁻ˣ)`. The generator could also minimize `ln(1 − σ(fake))`, as in the theory, but then it learns almost nothing while its images are still bad. The other two losses were found because the standard one can stop giving gradients when the discriminator is too good.
--- numpy
def gan_losses(real, fake, kind):
    if kind == "standard":
        return np.logaddexp(0, -real).mean() + np.logaddexp(0, fake).mean(), np.logaddexp(0, -fake).mean()
    if kind == "hinge":
        return np.maximum(0, 1 - real).mean() + np.maximum(0, 1 + fake).mean(), -fake.mean()
    return fake.mean() - real.mean(), -fake.mean()
--- torch
def gan_losses(real, fake, kind):
    if kind == "standard":
        loss = F.binary_cross_entropy_with_logits
        return loss(real, torch.ones_like(real)) + loss(fake, torch.zeros_like(fake)), loss(fake, torch.ones_like(fake))
    if kind == "hinge":
        return F.relu(1 - real).mean() + F.relu(1 + fake).mean(), -fake.mean()
    return -(real.mean() - fake.mean()), -fake.mean()
--- tests
[2, 0], [0, -2], "standard"
[2, 0], [0, -2], "hinge"
n(8), n(6), "wasserstein"
[900, -900], [800], "standard"
n(40), n(50), "hinge"
=== Gradient Penalty | hard | Generative AI, Deep Learning | gradient_penalty(real: array, fake: array, mix: array, w1: array, b1: array, w2: array, weight: float) -> float
A Wasserstein GAN needs a critic that doesn't change too fast. To get there, the length of its gradient is pulled towards 1. The critic is `f(x) = tanh(x @ w1 + b1) @ w2`, where `w2` is a vector.

1. For each pair of rows, take a point between them: `x = mix · real + (1 − mix) · fake`, with one number in `mix` for each pair.
2. Compute the gradient of `f` with respect to `x`, for each row.
3. Return `weight` times the average of `(length of the gradient − 1)²`.

In PyTorch, try autograd: `torch.autograd.grad` with `create_graph=True` is what a real training needs.
--- paper
[Improved Training of Wasserstein GANs](https://arxiv.org/abs/1704.00028) (2017)
--- notes
By the chain rule, the gradient for a row is `((1 − tanh²(z)) · w2) @ w1ᵀ`. In PyTorch, the gradient of the sum over all rows gives the gradients of each row, because they don't depend on each other. The training then needs the gradient of this gradient, for the weights.
--- numpy
def gradient_penalty(real, fake, mix, w1, b1, w2, weight):
    x = mix[:, None] * real + (1 - mix[:, None]) * fake
    gradient = ((1 - np.tanh(x @ w1 + b1) ** 2) * w2) @ w1.T
    return float(weight * ((np.linalg.norm(gradient, axis=1) - 1) ** 2).mean())
--- torch
def gradient_penalty(real, fake, mix, w1, b1, w2, weight):
    x = torch.lerp(fake, real, mix[:, None]).requires_grad_()
    out = torch.tanh(x @ w1 + b1) @ w2
    gradient, = torch.autograd.grad(out.sum(), x, create_graph=True)
    return weight * ((gradient.norm(dim=1) - 1) ** 2).mean()
--- tests
[[1]], [[-1]], [0.5], [[2]], [0], [1], 10.0
[[0, 0]], [[0, 0]], [0.3], [[1, 0], [0, 1]], [0, 0], [3, 4], 1.0
n(5, 3), n(5, 3), u(0, 1, 5), n(3, 4), n(4), n(4), 10.0
n(1, 2), n(1, 2), [1], n(2, 3), n(3), n(3), 5.0
n(20, 6), n(20, 6), u(0, 1, 20), n(6, 8), n(8), n(8), 10.0
=== Frechet Inception Distance | medium | Generative AI, Linear Algebra, Statistics | frechet_distance(a: array, b: array) -> float
How good are generated images? Describe the real and the generated ones by features, here the rows of `a` and `b`. Then compare the two clouds of points as if they were bell curves, with the means μ and the covariance matrices Σ (divided by `n − 1`):

```math
|\mu_a - \mu_b|^2 + \text{tr}\left(\Sigma_a + \Sigma_b - 2\,(\Sigma_a \Sigma_b)^{1/2}\right)
```

The square root of a matrix `M` is the matrix `S` with `S · S = M`.
--- paper
[GANs Trained by a Two Time-Scale Update Rule Converge to a Local Nash Equilibrium](https://arxiv.org/abs/1706.08500) (2017)
--- notes
Only the trace of the root is needed: the sum of the roots of the eigenvalues of `Σa Σb`. They are real and not negative, apart from rounding, so take the real part and clip at 0. No matrix root has to be computed. The result depends on the number of images, so only compare values made with the same number.
--- numpy
def frechet_distance(a, b):
    ca, cb = np.atleast_2d(np.cov(a.T)), np.atleast_2d(np.cov(b.T))
    roots = np.sqrt(np.maximum(np.linalg.eigvals(ca @ cb).real, 0))
    return float(((a.mean(0) - b.mean(0)) ** 2).sum() + np.trace(ca) + np.trace(cb) - 2 * roots.sum())
--- torch
def frechet_distance(a, b):
    ca, cb = torch.cov(a.T).view(a.shape[1], -1), torch.cov(b.T).view(a.shape[1], -1)
    values, vectors = torch.linalg.eigh(ca)
    root = vectors * values.clamp(min=0).sqrt() @ vectors.T
    inner = torch.linalg.eigvalsh(root @ cb @ root).clamp(min=0).sqrt().sum()
    return F.mse_loss(a.mean(0), b.mean(0), reduction="sum") + ca.trace() + cb.trace() - 2 * inner
--- tests
[[0], [2]], [[1], [5]]
[[0, 0], [2, 0], [0, 2], [2, 2]], [[1, 1], [3, 1], [1, 3], [3, 3]]
n(20, 3), n(25, 3)
n(8, 2), n(8, 2)
n(80, 6), n(90, 6)
=== Vector Quantization of VQ-VAE | medium | Generative AI, Deep Learning | vector_quantize(x: array, codebook: array, beta: float) -> tuple(ints, array, float, array)
To turn images into tokens, each vector is replaced by the closest one of a fixed list. `x` has shape `(n, d)` and `codebook` has `(k, d)`.

1. For each row of `x`, find the closest row of the codebook (Euclidean distance). The first one wins if several are equally close.
2. The loss is `mean((q − x)²) + beta · mean((q − x)²)` over all numbers, where `q` are the chosen rows. The first part only trains the codebook, the second only `x`.
3. The gradient of the loss with respect to `x` therefore comes from the second part alone.

Return the positions, `q`, the loss, and that gradient.
--- paper
[Neural Discrete Representation Learning](https://arxiv.org/abs/1711.00937) (2017)
--- notes
In PyTorch, `detach()` says which side a part must not train. The gradient is `2 · beta · (x − q) / (n · d)`. Choosing the closest row has no gradient of its own, so the one of the decoder is simply copied from `q` to `x`: `x + (q − x).detach()`.
--- numpy
def vector_quantize(x, codebook, beta):
    distance = ((x[:, None] - codebook[None]) ** 2).sum(-1)
    index = distance.argmin(1)
    q = codebook[index]
    return index, q, (1 + beta) * ((q - x) ** 2).mean(), 2 * beta * (x - q) / x.size
--- torch
def vector_quantize(x, codebook, beta):
    x = x.requires_grad_()
    index = torch.cdist(x.detach(), codebook).argmin(1)
    q = codebook[index]
    loss = F.mse_loss(q, x.detach()) + beta * F.mse_loss(x, q.detach())
    return index, q, loss, torch.autograd.grad(loss, x)[0]
--- tests
[[1, 1], [4, 5]], [[0, 0], [5, 5]], 0.25
[[1]], [[0], [2]], 1.0
n(8, 3), n(5, 3), 0.25
n(2, 2), n(1, 2), 0.5
n(40, 4), n(16, 4), 0.25
=== Coupling Layer of a Normalizing Flow | medium | Generative AI, Deep Learning | coupling(x: array, s: array, t: array, inverse: bool) -> tuple(array, array)
A normalizing flow turns images into noise with steps that can be undone exactly. `x` has shape `(n, 2d)`, and `s` and `t` have shape `(d, d)`. Split each row into a first half `a` and a second half `b`:

```math
a' = a \qquad b' = b \odot \exp(\tanh(a S)) + a T
```

If `inverse` is true, undo this step instead. Return the new rows, and for each row the logarithm of the absolute determinant of the Jacobian matrix of what you computed.
--- paper
[Density Estimation Using Real NVP](https://arxiv.org/abs/1605.08803) (2016)
--- notes
`a` stays the same, so the scale and the shift can be computed again and undone, however complicated they are. The Jacobian matrix is triangular, and its determinant is the product of the scales. Its logarithm is the sum of `tanh(a S)`, negative for the inverse. The next layer swaps the halves.
--- numpy
def coupling(x, s, t, inverse):
    a, b = np.split(x, 2, axis=1)
    scale, shift = np.tanh(a @ s), a @ t
    if inverse:
        return np.hstack([a, (b - shift) * np.exp(-scale)]), -scale.sum(1)
    return np.hstack([a, b * np.exp(scale) + shift]), scale.sum(1)
--- torch
def coupling(x, s, t, inverse):
    d = len(s)
    def step(row):
        a, b = row[:d], row[d:]
        scale, shift = torch.tanh(a @ s), a @ t
        return torch.cat([a, (b - shift) / scale.exp() if inverse else b * scale.exp() + shift])
    jacobians = [torch.autograd.functional.jacobian(step, row) for row in x]
    return torch.stack([step(row) for row in x]), torch.stack([torch.linalg.slogdet(j)[1] for j in jacobians])
--- tests
[[1, 2]], [[1]], [[3]], false
[[1, 7.28325]], [[1]], [[3]], true
n(5, 4), n(2, 2), n(2, 2), false
n(3, 6), n(3, 3), n(3, 3), true
n(10, 8), n(4, 4), n(4, 4), false
=== Sampling With Langevin Dynamics | medium | Generative AI, Probability | langevin(x: array, noise: array, means: array, weights: array, step: float) -> array
Many generative models only know the score of a distribution: the gradient of the logarithm of its density. That is enough to draw samples from it. Here, the distribution is a mixture of bell curves with variance 1: component `k` has the center `means[k]`, of `d` numbers, and the share `weights[k]`. Its score is

```math
s(x) = \sum_k r_k(x)\,(\mu_k - x) \qquad r_k(x) = \frac{w_k\, e^{-|x - \mu_k|^2 / 2}}{\sum_j w_j\, e^{-|x - \mu_j|^2 / 2}}
```

Start with the rows of `x`, shape `(n, d)`. `noise` has shape `(steps, n, d)`. In each step:

```math
x \leftarrow x + \tfrac{1}{2} \eta\, s(x) + \sqrt{\eta}\, \epsilon_t
```

with η as `step`. Return the points after all steps. They may be very far from all centers.
--- paper
[Generative Modeling by Estimating Gradients of the Data Distribution](https://arxiv.org/abs/1907.05600) (2019)
--- notes
`r` is a softmax over `ln w − |x − μ|²/2`, so subtract the maximum first. The score pulls points uphill, and the noise keeps them from all ending on the peaks. Between far peaks the points rarely change sides, which is why real models begin with a lot of noise and lower it slowly.
--- numpy
def langevin(x, noise, means, weights, step):
    for e in noise:
        away = means[None] - x[:, None]
        logits = np.log(weights) - (away ** 2).sum(-1) / 2
        r = np.exp(logits - logits.max(1, keepdims=True))
        r /= r.sum(1, keepdims=True)
        x = x + step / 2 * np.einsum("nk,nkd->nd", r, away) + np.sqrt(step) * e
    return x
--- torch
def langevin(x, noise, means, weights, step):
    for e in noise:
        x = x.detach().requires_grad_()
        density = torch.logsumexp(weights.log() - ((x[:, None] - means) ** 2).sum(-1) / 2, dim=1)
        score, = torch.autograd.grad(density.sum(), x)
        x = x + step / 2 * score + step ** 0.5 * e
    return x
--- tests
[[1]], [[[0]]], [[0]], [1], 0.5
[[0]], [[[0]], [[1]]], [[-1], [3]], [0.5, 0.5], 0.1
n(4, 2), n(6, 4, 2), n(3, 2), [0.2, 0.3, 0.5], 0.1
[[500, -300]], n(3, 1, 2), n(2, 2), [0.9, 0.1], 0.2
n(10, 3), n(30, 10, 3), n(4, 3), [0.25, 0.25, 0.25, 0.25], 0.05
=== Min-SNR Loss Weights | easy | Generative AI, Deep Learning | min_snr_weights(alpha_bar: array, gamma: float, kind: str) -> array
The steps of a diffusion model disagree about how to change the weights, so the easy ones get less influence. How easy a step is, is its ratio of signal to noise:

```math
SNR = \frac{\bar\alpha}{1 - \bar\alpha}
```

The weight of the loss is

- `min(SNR, γ) / SNR` if the model predicts the noise (`"noise"`),
- `min(SNR, γ)` if it predicts the clean image (`"image"`),
- `min(SNR, γ) / (SNR + 1)` if it predicts the velocity (`"velocity"`).

Return the weights for all values of `alpha_bar`, which are between 0 and 1.
--- paper
[Efficient Diffusion Training via Min-SNR Weighting Strategy](https://arxiv.org/abs/2303.09556) (2023)
--- notes
All three weights mean the same loss on the clean image, only written for what the model predicts. The usual γ is 5. Steps with nearly no noise have a huge ratio, and would otherwise dominate the training of a model that predicts images.
--- numpy
def min_snr_weights(alpha_bar, gamma, kind):
    snr = alpha_bar / (1 - alpha_bar)
    return np.minimum(snr, gamma) / {"noise": snr, "image": 1, "velocity": snr + 1}[kind]
--- torch
def min_snr_weights(alpha_bar, gamma, kind):
    snr = alpha_bar.logit().exp()
    weight = snr.clamp(max=gamma)
    return weight if kind == "image" else weight / snr if kind == "noise" else weight * (1 - alpha_bar)
--- tests
[0.9, 0.5], 5.0, "noise"
[0.9, 0.5], 5.0, "image"
u(0.01, 0.99, 10), 5.0, "velocity"
[0.001, 0.999], 1.0, "noise"
u(0.01, 0.99, 50), 3.0, "image"
=== Merge Two Models by Spherical Interpolation | easy | Generative AI, Linear Algebra | slerp(a: array, b: array, t: float) -> array
Between two noises, a straight line goes through points that are too short, and the images there look flat. Go along the arc instead. For each pair of rows, with the angle Ω between them:

```math
\frac{\sin((1 - t)\,\Omega)}{\sin \Omega}\, a + \frac{\sin(t\,\Omega)}{\sin \Omega}\, b
```

If the cosine of the angle is larger than 0.9995 in absolute value, use the straight line `(1 − t) · a + t · b` for that pair, because the sine is almost 0. No row is zero.
--- paper
[Animating Rotation with Quaternion Curves](https://doi.org/10.1145/325165.325242) (1985)
--- notes
The cosine is the dot product divided by both lengths. Clip it before `arccos`, because rounding can make it larger than 1. The same formula is used in games to turn objects smoothly, and by people who merge the weights of two language models.
--- numpy
def slerp(a, b, t):
    cosine = (a * b).sum(1) / np.linalg.norm(a, axis=1) / np.linalg.norm(b, axis=1)
    straight = np.abs(cosine) > 0.9995
    angle = np.where(straight, 1.0, np.arccos(np.clip(cosine, -1, 1)))
    first = np.where(straight, 1 - t, np.sin((1 - t) * angle) / np.sin(angle))
    second = np.where(straight, t, np.sin(t * angle) / np.sin(angle))
    return first[:, None] * a + second[:, None] * b
--- torch
def slerp(a, b, t):
    rows = []
    for x, y in zip(a, b):
        cosine = F.cosine_similarity(x, y, dim=0)
        if cosine.abs() > 0.9995:
            rows.append(torch.lerp(x, y, t))
        else:
            angle = torch.acos(cosine)
            rows.append((torch.sin((1 - t) * angle) * x + torch.sin(t * angle) * y) / torch.sin(angle))
    return torch.stack(rows)
--- tests
[[1, 0]], [[0, 1]], 0.5
[[1, 1], [2, 0]], [[2, 2], [0, 1]], 0.25
n(5, 4), n(5, 4), 0.3
n(2, 3), n(2, 3), 1.0
n(20, 8), n(20, 8), 0.7
