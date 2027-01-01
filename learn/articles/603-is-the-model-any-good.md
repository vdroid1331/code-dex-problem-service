# Is the Model Any Good?
Machine learning
Why 99.8 percent right can be useless, and which number to use instead.
quiz: 99-8-percent-right, eighty-frauds-fifty-alarms, same-mae-higher-rmse, good-order-wrong-numbers
---
Of 1,000 payments, 2 are fraud. A "model" that always says "fine" is right in 99.8 percent, and finds nothing. So first ask: **which mistake is expensive?**

## Four boxes

| | It was fraud | It was fine |
|---|---|---|
| **Alarm** | Found (TP) | False alarm (FP) |
| **No alarm** | Missed (FN) | Fine (TN) |

```math
\text{precision} = \frac{TP}{TP + FP} \qquad \text{recall} = \frac{TP}{TP + FN}
```

- **Precision:** how many of the alarms are real? It matters if an alarm costs something, such as a blocked card.
- **Recall:** how many of the real ones are found? It matters if a miss is terrible, such as an illness.

You can't have both for free. Most models return a number from 0 to 1, and **you** choose from where on it's an alarm. Lower the line: more recall, less precision. What a miss and a false alarm cost decides where it goes.

**F1** is the harmonic mean of both, and low if one of them is low.

## Without a line

- **ROC AUC:** the probability that a random positive one gets a higher score than a random negative one. 0.5 is guessing.
- **Precision-recall curve:** better if the positives are rare. ROC AUC can look great there, while most alarms are false.

## Numbers instead of classes

| Measure | In words | Use it if |
|---|---|---|
| MAE | The average distance | All mistakes count the same per unit |
| RMSE | Large mistakes weigh more | One huge mistake is worse than many small ones |
| MAPE | In percent | Values are never near zero |

## Can you believe the number itself?

If a model says 90 percent, it should be right in 9 of 10 such cases. That is **calibration**. A model can sort perfectly and still be far too sure of itself. It matters as soon as somebody computes with the number.

## Always compare

With what? With "always the most frequent", "same as yesterday", and a simple model. If your network beats the average by one percent, you need a good reason to run it. And look at groups: an average of 95 percent can hide 60 percent for one language.
