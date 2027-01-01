# A Spam Filter From Start to End
track: Machine learning
level: easy
hours: 20
skills: text, baseline, evaluation, an API
From a folder full of messages to a service that says "spam", and says why.
---
The model is the smaller part. You learn to begin with something simple, to measure honestly, and to put it into a service.

**Not part of it:** a large network. If you like, compare one at the end.

**In an interview, you can talk about** which mistake is worse, how you chose the limit, and how you would notice that spam has changed.
## data: Data
read: classic-nlp
solve: clean-a-tweet, the-same-sentence-twice
- [ ] You use a public collection, and know its licence and where it comes from
- [ ] Messages that are there twice are only in one of the parts for training and testing
- [ ] You have read 50 messages yourself, and noted what you saw
## base: Something simple
read: how-a-model-learns
solve: bag-of-words, spam-filter-with-naive-bayes
- [ ] There is a rule without learning, such as "contains a link", with its result
- [ ] Naive Bayes, written by yourself, is better than it
- [ ] The result agrees with the one of a library
## measure: How good?
read: is-the-model-any-good, overfitting
solve: confusion-matrix, average-precision
- [ ] You say first which mistake is worse, and choose the limit by it
- [ ] Precision and recall are given, and not only how many are right
- [ ] The test part was used once
- [ ] You have looked at 20 wrong answers, and grouped them by reason
## better: Better
solve: tf-idf-from-scratch, train-a-logistic-regression
- [ ] You tried three ideas, one at a time, in a table with all results
- [ ] The best one is better by more than chance
> hint: Draw the test messages again with replacement, a thousand times, and see how much the result moves.
## serve: A service
read: from-the-notebook-to-production
- [ ] `POST /check` answers in less than 50 ms, with the words that mattered
- [ ] Training again is one command, and gives the same model
- [ ] The cleaning of text is the same code in training and in the service
- [ ] It writes down what it needs so that a change in the messages can be seen
