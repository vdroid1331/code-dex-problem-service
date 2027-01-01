# How a Model Learns
Machine learning
One loop behind everything from a straight line to a language model.
quiz: what-backpropagation-computes, batches-of-two, the-loss-explodes-at-the-peak
---
A model is a function with knobs. Learning means: turn the knobs until the mistakes are small. That needs three things: a **model**, a **loss** that says how wrong it is, and a way to **improve**.

## The smallest example

Predict a price from an area with one line, `price = w · area + b`. The loss is the average squared mistake:

```math
L(w, b) = \frac{1}{n} \sum_{i=1}^{n} (w x_i + b - y_i)^2
```

The **gradient** says for each knob: if you turn it up a little, how much does the loss go up? So turn it the other way:

```math
w \leftarrow w - \eta \frac{\partial L}{\partial w}
```

`\(\eta\)` is the learning rate: how large the step is.

```python
for step in range(1000):
    error = w * x + b - y
    w -= rate * 2 * (error * x).mean()
    b -= rate * 2 * error.mean()
```

That's the whole loop. A large network has billions of knobs instead of two, but does the same.

## The learning rate

```chart
{"type": "line", "title": "Loss after so many steps", "labels": ["0", "10", "20", "30", "40"], "series": [{"name": "Too small", "values": [100, 92, 85, 78, 72]}, {"name": "Good", "values": [100, 35, 14, 8, 6]}, {"name": "Too large", "values": [100, 60, 75, 110, 160]}]}
```

Too small, and it takes forever. Too large, and it jumps over the valley and out of it. It's the first knob to try, in steps of ten: 0.1, 0.01, 0.001.

## Small batches

Computing the gradient over all data for a single step is slow. So take 32 or 256 examples at random. The direction is a bit wrong each time, but you can take a thousand steps instead of one.

**Adam** keeps an average of the last gradients, and gives each knob its own step size. It is a good start for networks.

## Backpropagation

A network is a chain of functions. The chain rule goes through it from the back to the front, and reuses what it has already computed. So all gradients together cost only about as much as two or three forward passes.

## Before you blame the model

Can it learn 10 examples by heart? If it can't, there's a mistake in the code, not too little data. Are the inputs on a similar scale? Is the loss at the start what you expect from guessing?
