# NLP From the Beginning
From cleaning a text to building the parts of a language model. Each section uses what the one before has shown, so start at the top. You need basic Python, and NumPy or PyTorch.

## Clean and split a text
clean-a-tweet
split-a-text-into-words
where-does-a-sentence-end
cut-words-down-to-their-stem
text-from-a-wiki-page
turn-texts-into-numbers

## Compare words
word-error-rate
fix-a-typo
names-that-sound-the-same
names-that-are-almost-equal

## Count words
word-count-dictionary
bag-of-words
groups-of-neighboring-words
zipf-s-law
tf-idf-from-scratch
bm25-search
words-that-belong-together
more-than-chance

## Classify and summarize without a network
spam-filter-with-naive-bayes
not-bad-at-all
which-language-is-it
keywords-between-the-small-words
keywords-with-textrank
find-texts-that-mean-the-same
topics-of-a-collection-of-texts

## Guess the next word
bigram-probabilities-with-add-one-smoothing
mix-short-and-long-memories
stupid-backoff
kneser-ney-smoothing
perplexity-of-a-text

## Words as vectors
which-words-are-near-each-other
pairs-to-learn-words-from
learn-a-word-from-its-neighbors
word2vec-with-negative-sampling
softmax-in-a-tree
glove-loss
vectors-from-parts-of-words
king-minus-man-plus-woman
remove-a-prejudice-from-word-vectors
a-dictionary-by-turning-a-space

## Sentences as vectors
a-simple-vector-for-a-sentence
how-far-is-one-text-from-another
one-vector-for-a-whole-text
has-this-been-asked-before
the-same-sentence-twice

## Tags and trees
most-likely-hidden-states
teach-a-tagger-by-counting
read-names-from-tags
only-tags-that-make-sense
loss-of-a-conditional-random-field
parse-a-sentence-with-a-stack
parse-with-a-grammar
the-way-between-two-words
who-did-what

## Networks that read one word at a time
pad-sequences-into-a-batch
recurrent-network-with-backpropagation-through-time
read-texts-of-different-lengths
lstm-layer
gru-layer
read-in-both-directions
filters-that-look-for-phrases
mix-the-layers-of-a-language-model

## Translate
which-word-is-which
translate-with-two-networks
additive-attention
attention-by-multiplication
copy-or-write
beam-search

## Pieces of words
a-text-as-bytes
train-a-byte-pair-encoding
tokenize-with-byte-pair-encoding
merges-with-dropout
train-a-wordpiece-vocabulary
wordpiece-tokenizer
cut-a-text-at-its-most-likely-pieces
show-a-text-while-it-is-written

## Transformers
scaled-dot-product-attention
padding-masks-from-lengths
causal-masking
multi-head-attention
look-at-another-text
sinusoidal-positional-encoding
groups-of-distances
rotary-position-embedding
layer-normalization
transformer-encoder-block
attention-for-long-documents

## Learn from texts without labels
hide-words-for-bert
two-texts-for-bert
fill-gaps-of-several-words
spot-the-replaced-words

## Write a text
sample-with-temperature-top-k-and-top-p
min-p-sampling
neither-dull-nor-strange
say-it-only-once
no-phrase-twice
likely-but-not-the-same-again
beams-that-differ
answer-only-in-the-allowed-form

## Use it
read-a-long-document-in-pieces
find-the-answer-in-a-text
classes-that-were-never-trained
sentences-for-a-summary

## Measure it
do-two-people-agree
how-many-names-were-found
score-an-answer
who-is-meant-by-she
bleu-score
rouge-1-and-rouge-2
rouge-l-score
words-in-the-right-order
compare-characters-instead-of-words
compare-meanings-with-bertscore
always-the-same-answer
