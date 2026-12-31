# Train Better Networks
Why doesn't it learn? Initialization, optimizers, learning rates, large batches and regularization, in the order in which you would try them.

## Healthy from the start
how-signals-survive-in-deep-networks
initialize-weights-like-kaiming-he
orthogonal-initialization
start-as-the-identity
residual-block

## Optimizers
momentum-and-nesterov-momentum
adagrad-and-rmsprop
adam-and-adamw
decoupled-or-not
lion-optimizer
weight-updates-of-muon
look-ahead-then-step-back
sharpness-aware-minimization

## Learning rates
learning-rate-with-warmup-and-cosine-decay
one-cycle-learning-rate
smaller-steps-for-early-layers

## Large batches and little memory
large-batches-in-small-pieces
huge-batches-with-lars-and-lamb
grow-and-shrink-the-loss-scale
less-memory-with-checkpoints
clip-gradients-by-their-norm

## Against overfitting
dropout
label-smoothing
networks-of-random-depth
drop-whole-blocks
two-dropouts-should-agree
mixup-and-cutmix
early-stopping

## Averages of weights
temporal-ensembling-with-averaged-weights
average-the-weights-at-the-end
merge-models

## Several goals at once
several-tasks-with-uncertainty
gradients-that-fight-each-other
rare-classes-count-more
