# Learned by Heart: Overfitting
Machine learning
Why a perfect score on your own data is bad news, and how to split data honestly.
quiz: bad-on-both-sides, mean-of-the-whole-table, several-pictures-of-one-patient, 990-features-of-noise
---
A student who learned last year's answers by heart gets 100 percent in the old test, and fails in the new one. Models do the same.

| On training data | On new data | It's called | Try |
|---|---|---|---|
| Bad | Bad | Underfitting | A stronger model, better features, train longer |
| Good | Bad | Overfitting | More data, a simpler model, regularization |
| Good | Good | What you want | Check that nothing leaked |

```chart
{"type": "line", "title": "Errors after each round of training", "unit": "%", "labels": ["1", "2", "3", "4", "5", "6", "7", "8"], "series": [{"name": "Error on training data", "values": [40, 28, 22, 18, 15, 13, 12, 11]}, {"name": "Error on new data", "values": [42, 31, 24, 21, 20, 22, 25, 29]}]}
```

With more training (from left to right), the first line always falls. The second turns around. Stop there: that is **early stopping**.

## Three parts

- **Training:** the model learns from it.
- **Validation:** you choose with it, such as how deep the tree is.
- **Test:** you look at it **once**, at the end.

Whoever looks at the test set ten times and keeps the best, has trained on it. With little data, use cross-validation: five parts, and each is the validation set once.

## Leaks

The model is 99 percent right, and fails in real life. Usually it knew something that it couldn't know:

- Something from **after** the event: "number of reminders" predicts who doesn't pay.
- The mean of the **whole** table was used to fill gaps, test rows included. Fit everything on the training part only.
- The same patient is in both parts. Split by patient, not by picture.
- A random split of data with a time. Train on the past, test on the future.

If a result is too good, don't celebrate. Look for the leak.

## Regularization

Make complicated solutions expensive. **L2** adds the sum of squared weights to the loss, and keeps all of them small. **L1** adds their absolute values, and sets many to exactly zero. Dropout turns random parts of a network off during training, so that none can rely on a single one.
