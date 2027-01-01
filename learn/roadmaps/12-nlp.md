# Natural Language Processing
12 weeks
From counting words to transformers. Each step builds what the next one improves.

## Words
### clean: Clean and split
read: classic-nlp
plan: NLP From the Beginning / Clean and split a text: 4
plan: NLP From the Beginning / Compare words: 2
Every later mistake is easier to understand if you know what came out of here.
### count: Count
plan: NLP From the Beginning / Count words: 5
Bag of words and tf-idf, by hand.

## Simple models
### classify: Classify without a network
after: clean, count
read: is-the-model-any-good
plan: NLP From the Beginning / Classify and summarize without a network: 4
Your baseline for everything that follows.
### guess: Guess the next word
after: count
plan: NLP From the Beginning / Guess the next word: 3
A language model with nothing but counters. What does it do with a sentence it has never seen?

## Vectors
### vectors: Words as vectors
after: classify, guess
read: text-into-numbers, how-a-model-learns
plan: NLP From the Beginning / Words as vectors: 6
plan: NLP From the Beginning / Sentences as vectors: 3
"King − man + woman", and what is wrong with it.
### tags: Tags and trees
after: classify
plan: NLP From the Beginning / Tags and trees: 4
Names, parts of speech, and who did what. Used less today, but still asked.

## Networks
### reading: One word at a time
after: vectors
plan: NLP From the Beginning / Networks that read one word at a time: 5
plan: NLP From the Beginning / Translate: 3
Here you see the problem that attention was invented for.
### pieces: Pieces of words
after: vectors
plan: NLP From the Beginning / Pieces of words: 4
Train a tokenizer. After that, many strange answers of models make sense.

## Transformers
### transformers: Transformers
after: reading, pieces
read: attention
plan: NLP From the Beginning / Transformers: 6
plan: NLP From the Beginning / Learn from texts without labels: 2
Write attention until you can do it without looking.

## Next
### write: Write a text
after: transformers
plan: NLP From the Beginning / Write a text: 4
Beams, sampling, temperature, and why it repeats itself.

## Use it
### use: Use it and measure it
after: write, tags
read: answers-from-your-own-documents
plan: NLP From the Beginning / Use it: 2
plan: NLP From the Beginning / Measure it: 5
build: spam-filter
BLEU, ROUGE and friends, and why you shouldn't trust them alone.

## Ready
### interview: Ready
after: use
read: how-to-solve-it-aloud
plan: NLP Interview: 15
The questions as they are asked. After that, go on with "Papers in NLP".
