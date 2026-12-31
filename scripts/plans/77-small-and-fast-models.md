# Small and Fast Models
Make a network fit on a phone: distill, prune, quantize, and choose layers that cost less.

## Teach a small network
knowledge-distillation

## Remove what isn't needed
lottery-tickets-by-pruning
remove-whole-channels
prune-weights-with-wanda

## Fewer bits
quantize-weights-to-8-bits
train-as-if-the-weights-were-small
move-outliers-with-smoothquant
quantize-with-gptq
one-bit-weights-of-bitnet

## Cheaper layers
depthwise-separable-convolution
shuffle-between-groups
wide-in-the-middle
merge-a-convolution-with-its-normalization
low-rank-approximation

## Cheaper language models
grouped-query-attention
one-step-with-a-key-value-cache
multi-head-latent-attention
speculative-decoding
predict-several-tokens-at-once-with-medusa
