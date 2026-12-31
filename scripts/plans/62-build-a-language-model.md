# Build a Language Model
From a text to a model that answers: tokens, attention, the parts of Llama, training with feedback, fast generation, and search for facts.

## Tokens
train-a-byte-pair-encoding
tokenize-with-byte-pair-encoding
wordpiece-tokenizer

## Attention
scaled-dot-product-attention
multi-head-attention
sinusoidal-positional-encoding
transformer-encoder-block

## Modern parts
rotary-position-embedding
attention-with-linear-biases
rmsnorm-and-swiglu
grouped-query-attention
mixture-of-experts
causal-attention-in-linear-time
selective-state-space-model
parameters-of-a-language-model
multi-head-latent-attention
scale-the-context-with-yarn
rwkv-time-mixing
retention-instead-of-attention

## Training
perplexity-of-a-text
learning-rate-with-warmup-and-cosine-decay
adam-and-adamw
weight-updates-of-muon
low-rank-adaptation
weight-decomposed-low-rank-adaptation
loss-mask-for-instruction-tuning
compute-optimal-training
learn-multiple-tokens-ahead
merge-models

## Learning from feedback
reward-model-loss
direct-preference-optimization
loss-of-proximal-policy-optimization
group-relative-policy-optimization
preferences-without-pairs-kto
simple-preference-losses

## Writing text fast
sample-with-temperature-top-k-and-top-p
beam-search
one-step-with-a-key-value-cache
memory-of-a-key-value-cache
speculative-decoding
attention-block-by-block
quantize-weights-to-8-bits
one-bit-weights-of-bitnet
min-p-sampling
contrastive-decoding
find-a-watermark
attention-sinks
predict-several-tokens-at-once-with-medusa
attention-in-a-ring

## Search and scores
bm25-search
retrieve-documents-with-maximal-marginal-relevance
combine-search-results
bleu-score
rouge-l-score
late-interaction-of-colbert

## Serve many users
continuous-batching
reuse-the-memory-of-earlier-prompts

## Smaller models
quantize-with-gptq
move-outliers-with-smoothquant
prune-weights-with-wanda
