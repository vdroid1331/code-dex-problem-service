# Build an LLM from Scratch
45 small steps from counting words to a model that writes: the open course by TensorTonic (MIT license), with a judge.

## Tokens and embeddings
word-count-dictionary
train-a-bpe-tokenizer
apply-ranked-bpe-merges
pad-sequences-into-a-batch
one-hot-encoding-llm-course
sinusoidal-positional-encoding-llm-course
rotary-position-embeddings

## Attention
batched-attention-scores
numerically-stable-softmax
causal-masking
causal-grouped-query-attention

## The transformer block
linear-layer-forward-pass
xavier-initialization
rmsnorm-forward-pass
gelu-activation-llm-course
multi-layer-perceptron-forward-pass
parameter-matched-swiglu-block
dropout-in-training-mode
training-flop-estimator

## Loss and gradients
bigram-probabilities-with-add-one-smoothing
cross-entropy-loss
finite-difference-derivative
scalar-expression-graph
topological-sort-of-a-computation-graph
reverse-mode-autodiff
shared-path-gradient-accumulation
local-vector-jacobian-rules
backward-rules-for-exponentials-and-powers
gradient-check-of-an-autodiff-graph

## Training
shuffled-mini-batch-generator
one-full-sgd-training-step
train-a-tiny-mlp
adam-optimizer-step
adamw-with-decoupled-weight-decay
warmup-and-linear-decay-schedule
cosine-annealing-schedule
warmup-stable-decay-schedule
gradient-clipping-by-global-norm
gradient-accumulation-equivalence
mixed-precision-training-memory

## Generation and evaluation
perplexity
conditional-perplexity
multiple-choice-scoring-by-likelihood
attention-decode-step-with-a-kv-cache
exact-speculative-sampling
