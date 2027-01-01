# Design Video Recommendations
hard | Machine Learning Systems, Search
read: [People You May Know at LinkedIn](https://www.linkedin.com/blog/engineering/recommendations/building-a-large-scale-recommendation-system-people-you-may-know), [Two towers at Snapchat](https://eng.snap.com/embedding-based-retrieval), [Real-time actions at Pinterest](https://medium.com/pinterest-engineering/how-pinterest-leverages-realtime-user-actions-in-recommendation-to-boost-homefeed-engagement-volume-165ae2e8cde8)

Design the first page of a video app: whoever opens it sees 20 videos that were chosen for them. Cover the whole way, from what people did yesterday to the list on the screen.

- 100 million people open the page 5 times a day.
- There are 50 million videos, and 500,000 new ones each day.
- The list is there within 200 milliseconds.
- What somebody has just watched already counts for the next list.
- New videos and new users get a fair chance.

## Estimates
How many lists are needed per second on average? | 1e8 * 5 / 1e5 | per second
Each list ranks 500 candidates. How many scores are that per second? | 1e8 * 5 / 1e5 * 500 / 1e6 | million per second
Each video has a vector of 128 numbers with 4 bytes each. How much memory do all vectors need? | 5e7 * 128 * 4 / 1e9 | GB

## Checklist
- Asks what the page should achieve, and doesn't just predict clicks
- Starts with something simple, such as what is popular, to compare with
- Splits the work into finding candidates, ranking them and final rules
- Says where the labels come from, and that the position influences them
- Splits training and test by time
- Gets the same features in training and when a list is made
- Uses what the user did in the last minutes
- Has a way to show new videos and learn about them
- Tests offline first, then with an A/B test, with numbers that must not get worse
- Watches inputs, predictions and quality, and can go back to the old model

## Answer
### Requirements
The goal is that people come back, which takes months to measure. So we predict what can be seen today: does somebody watch at least half of the video, like it, or press "not interested"? A weighted sum of these is the score. The weights are a decision of the product, and get tested.

Before any model, we show the most popular videos for each country and language. Every model has to beat this.

### Estimates
- 100 million × 5 / 100,000 = 5,000 lists per second, and about 15,000 at the peak
- × 500 candidates = 2.5 million scores per second
- 50 million × 512 bytes = 25.6 GB of vectors, which fit in the memory of one server. We keep several copies.

Ranking all 50 million for each list would be 100,000 times as much work. This is why there are stages.

### API
- `GET /home?after=` returns 20 videos, with an ID for this list
- `POST /events` with `{ listId, videoId, position, type, seconds }` for shown, started, watched, liked and hidden, several at once

### Data
- **Events** go into a log, and from there to the warehouse. What was *shown* without a click is as important as the clicks.
- **Features online:** the last 50 videos of a user and counters for each video, updated within seconds, in Redis
- **Features offline:** the same with the whole history. For training, we save the features as they were when the list was made.
- **Vectors:** an index for the nearest neighbors, built again each night, with new videos added in between

### Drawing
```mermaid
flowchart TD
  U[App] --> H[Home page]
  H --> C[Find 500 candidates]
  C --> I[(Index of vectors)]
  C --> R[Rank them]
  F[(Features online)] --> R
  R --> L[Rules for the list]
  L --> H
  U --> E[[Events]]
  E --> F
  E --> W[(Warehouse)]
  W --> T[Training each day]
  T --> M[(Model registry)]
  M --> R
```

### Deep dives
**Find candidates.** Several sources work at the same time: videos near the user's vector from a model with two towers, new videos from channels they follow, what is popular nearby, and a few by chance. The two towers compute the vectors of videos ahead, so only the one of the user is needed live. This stage is judged by its recall: what it misses is gone.

**Rank.** One network gets features of the user, the video and both together, and has an output for each goal. It learns from lists of the last weeks. We test on the days after. Since videos at the top get more clicks anyway, the position is an input in training, and always the same in use.

**Rules.** Nothing that was seen already, at most two videos from a channel, and two of the 20 places for new videos. These places also give us data that the model didn't choose itself.

**New users and videos.** A new user gets popular videos for their language, and the list changes after the first two or three they watch. A new video has a vector from its title, picture and sound before anybody has clicked.

**Release.** A model must be better offline, then run as a shadow, and then in an A/B test for two weeks. Time watched should rise. Complaints, hidden videos and loading time mustn't get worse.

### Trade-offs
- **Lists made at night** would be cheap, but don't know what was watched a minute ago. We keep one for each user for when the ranking is too slow.
- **More candidates** make the list slightly better and the ranking slower. We measure from where on it stops paying off.
- **More of the same** wins each single click, and bores people after some weeks. So variety has a place in the rules, even if the offline test doesn't reward it.

=====
# Design Fraud Detection for Payments
hard | Machine Learning Systems, Payments
read: [A primer by Stripe](https://stripe.com/en-mx/guides/primer-on-machine-learning-for-fraud-protection), [From shallow to deep learning at Lyft](https://eng.lyft.com/from-shallow-to-deep-learning-in-fraud-9dafcbcef743), [Releases and shadows at PayPal](https://medium.com/paypal-tech/machine-learning-model-ci-cd-and-shadow-platform-8c4f44998c78)

Design the part of a payment service that decides, for each payment with a card, whether it is accepted, declined or checked by a person.

- 50 million payments a day, and five times the average at the peak.
- One of 1,000 payments is fraud, with 80 euros on average.
- The decision takes at most 100 milliseconds.
- Whether it was fraud is known after up to 90 days, when the owner of the card complains.
- 50 people can check payments by hand.

## Estimates
How many payments come per second at the peak? | 5e7 / 1e5 * 5 | per second
How much money is lost per day if nobody stops fraud? | 5e7 / 1e3 * 80 / 1e6 | million euros
Each person checks 200 payments a day. What share of all payments can be checked by hand? | 50 * 200 / 5e7 * 100 | percent

## Checklist
- Weighs the cost of fraud against the cost of declining honest people
- Starts with rules, and keeps them next to the model
- Deals with labels that come weeks later
- Names useful features, such as sums over the last minutes and hours
- Makes sure that features only know the past
- Explains how features are updated and read within milliseconds
- Measures precision and recall or money, not accuracy
- Says what happens if the model or the features aren't there
- Handles that declined payments never get a label
- Expects that criminals change what they do, and trains often
- Saves why each decision was made

## Answer
### Requirements
Two mistakes cost money: accepted fraud, and honest customers who are declined and never come back. For each payment, we compare the expected loss with the cost of a decline or a check. So we need true probabilities, not only an order.

If the service is broken, payments go on: rules decide, and small amounts pass.

### Estimates
- 50 million / 100,000 = 500 per second, and 2,500 at the peak
- 50,000 cases of fraud × 80 euros = 4 million euros a day
- 50 × 200 = 10,000 checks by hand, or 0.02% of all payments

The last number shapes the design. People can only see the most doubtful ones, and the rest has to be automatic.

### API
- `POST /decisions` with the payment returns `{ decision, score, reasons, version }`. The same payment sent twice gets the same answer.
- `POST /labels` takes complaints and the results of checks

### Data
- `decisions(paymentId, features, score, threshold, decision, modelVersion, at)`, never changed, for training and for questions later
- **Online features** for each card, device, address and shop: number and sum of payments in the last minute, hour and day
- `labels(paymentId, isFraud, source, at)`. A payment without a complaint only counts as honest after 90 days.

### Drawing
```mermaid
flowchart TD
  P[Payment] --> D[Decision service]
  D --> F[(Online features)]
  D --> R[Rules]
  D --> M[Model]
  D --> K[[All decisions]]
  K --> S[Stream that counts]
  S --> F
  D --> Q[[Checks by hand]]
  Q --> L[(Labels)]
  C[Complaints] --> L
  K --> T[Training]
  L --> T
  T --> M
```

### Deep dives
**Features.** Most fraud shows in the speed: ten payments in a minute, five cards on one phone, a new country an hour after the last one. A stream keeps these counters. For training, we don't compute them again, but use those that were saved with the decision. So they can't know the future, and can't differ from the live ones.

**Model and threshold.** Boosted trees are strong on such tables, and take a few milliseconds. Honest payments are far more common, so we train on a part of them and correct the probabilities afterwards. The payment is declined if `score × amount` is higher than what a wrong decline costs. A band below goes to people, just as wide as they can handle.

**Labels.** Results of checks arrive within a day, complaints within 90. We train on everything that is old enough, and use the fast labels to notice new tricks. About one in a thousand payments that would be declined is accepted by chance, up to a small amount. It's the only way to see whether we still decline the right ones.

**New tricks.** After a wave of fraud, somebody writes a rule within minutes, and the model learns it with the next training. Links between cards, devices and addresses find groups that look harmless one by one.

**When something fails.** Features have 30 milliseconds. After that, the model works with the rest and has learned with such gaps. If the model is missing, rules decide.

### Trade-offs
- **Trees or a network?** Trees are fast, easy to explain and good with few cases. A network can read the whole order of events, and pays off with much more data.
- **Ask the customer** for a code instead of declining. This saves honest payments, but some give up. So only for the doubtful ones.
- **Explanations** help support and honest customers. Too much detail helps criminals, so the customer only hears that the bank should be called.

=====
# Design the Ranking of Ads
hard | Machine Learning Systems, Real Time
read: [Ads at LinkedIn](https://engineering.linkedin.com/blog/2022/challenges-and-practical-lessons-from-building-a-deep-learning-b), [Ads at Snapchat](https://eng.snap.com/machine-learning-snap-ad-ranking), [Online and offline at Pinterest](https://medium.com/pinterest-engineering/handling-online-offline-discrepancy-in-pinterest-ads-ranking-system-8fd662da4c2d)

Design how a social network chooses which ad somebody sees. Companies say what a click is worth to them, and only pay if somebody clicks. The model predicts how likely that is.

- 2 billion ads are shown per day, and the peak is three times the average.
- There are 1 million ads, and each request can choose among some thousand that fit.
- 1% of the ads shown are clicked. A click pays 50 cents on average.
- The ad is there within 100 milliseconds.
- Clicks count within minutes, as new ads start all the time.

## Estimates
How many ads are chosen per second at the peak? | 2e9 / 1e5 * 3 / 1e3 | thousand per second
How much is earned per day? | 2e9 * 0.01 * 0.5 / 1e6 | million euros
Each ad that is shown saves 1 KB for training. How much are 30 days? | 2e9 * 1e3 * 30 / 1e12 | TB

## Checklist
- Ranks by the chance of a click times the bid
- Explains why the probabilities themselves have to be right
- Measures the calibration and the log loss, not only the AUC
- Splits into choosing ads that fit, a quick model and a good one
- Handles features with millions of values, such as IDs
- Joins clicks with what was shown, although they come later
- Keeps the model new within hours
- Leaves room for new ads
- Protects users from bad ads, and doesn't only look at money
- Respects budgets, and doesn't show the same ad all the time

## Answer
### Requirements
Each ad gets the value `chance of a click × bid`. The highest wins, and pays just enough to stay ahead of the second. If the chance is 20% too high for some ads, these win too often, and the others lose money. So the probability itself has to be right.

Users matter as well. We subtract something for ads that people hide or report.

### Estimates
- 2 billion / 100,000 × 3 = 60,000 per second at the peak
- 2 billion × 1% × 0.50 = 10 million euros a day, so 1% better means 100,000 euros a day
- 2 billion × 1 KB × 30 = 60 TB for training

With so much money, even small gains pay for large models. But 60,000 requests with some thousand ads each leave no time for a large model on all of them.

### API
- `POST /ads` with the user, the place and the page returns the ads, each with a signed ID
- `GET /click/{signed ID}` counts the click and opens the page of the ad

### Data
- `shown(id, userId, adId, place, features, prediction, modelVersion, at)` as a stream
- `clicks(id, at)` is joined with it. What isn't clicked within 30 minutes counts as not clicked.
- Ads with bid, budget and target group, in the memory of each server
- Counters for the clicks of each ad, and for each pair of user and company

### Drawing
```mermaid
flowchart TD
  A[App] --> S[Ad service]
  S --> G[Ads that fit]
  G --> Q[Quick model]
  Q --> M[Good model]
  M --> B[Auction and budget]
  B --> A
  A --> E[[Shown and clicked]]
  E --> J[Join them]
  J --> T[Training every hour]
  T --> M
  J --> N[(Counters)]
  N --> M
```

### Deep dives
**Three stages.** An index finds some thousand ads for this user and place. A quick model keeps 200, and the good one scores these. The quick one learns to imitate the good one, so that it doesn't throw away what would have won.

**The model.** Most of what it knows is in IDs: user, ad, company, place. Each gets a vector from a large table, and rare ones share a place by a hash. On top, there are crosses of features and a few layers. The table is the large part, and is spread over several servers.

**Right probabilities.** We train on all clicks and a part of the rest, and correct for it. Every hour, we compare the predicted with the real clicks, for each place and each kind of device. A small last step moves the scores back if they drift.

**Clicks come later.** Waiting 30 minutes makes labels better, and the model older. Purchases take days. For them, a second model guesses how many are still to come.

**Always new.** Training goes on every hour from the last state, and each day there is a full one in case something went wrong. A new ad has no clicks, so the model relies on its text, picture and company. A small share of places goes to ads that it is unsure about.

### Trade-offs
- **Fresh or safe?** A model that changes every hour can also break every hour. Each has to pass a check on the last hour before it is used.
- **Long waits for clicks** give better labels and older models. 30 minutes cover nearly all clicks.
- **Money now or users later?** More ads earn more today. We keep a small group of users without the newest ads for months, to see what it costs in the long run.

=====
# Design the Arrival Time of a Delivery
medium | Machine Learning Systems, Maps
read: [DeepETA at Uber](https://www.uber.com/en-GB/blog/deepeta-how-uber-predicts-arrival-times/), [Better ETAs at DoorDash](https://doordash.engineering/2024/03/12/improving-etas-with-multi-task-models-deep-learning-and-probabilistic-forecasts/), [Reliability at Lyft](https://eng.lyft.com/eta-estimated-time-of-arrival-reliability-at-lyft-d4ca2720bda8)

Design how an app for food shows when an order will arrive: before somebody orders, and again and again until the food is there.

- 5 million orders a day, most of them within four hours in the evening.
- Before they order, people look at 20 restaurants, each with a time.
- On the way, the time is updated every 30 seconds.
- Being late is worse than being early.

## Estimates
How many times for restaurants are shown per day? | 5e6 * 20 / 1e6 | million
A delivery is on its way for 20 minutes. How many updates does it get? | 20 * 60 / 30 | updates
80% of the orders come within 4 hours. How many orders are that per second? | 5e6 * 0.8 / (4 * 3600) | per second

## Checklist
- Splits the time into cooking, waiting for a driver and driving
- Starts with a simple estimate to compare with
- Uses a map for the route, and a model for what the map doesn't know
- Predicts a range or a high percentile, not just the average
- Explains why late is worse than early in the training
- Uses live data, such as open orders, traffic and weather
- Only uses what was known at the moment of the prediction
- Measures how often the promise is kept, also by city and hour
- Notices days that are different, such as rain or a holiday
- Keeps the time from jumping on the screen

## Answer
### Requirements
People plan with this time, and the service uses it to choose drivers. Both need something different: the customer a promise that is kept, and the planning the most likely time. So we predict a distribution, and each takes what they need.

Our first version is the mean for this restaurant and hour, plus the time of the map. Each model is compared with it.

### Estimates
- 5 million × 20 = 100 million times for restaurants
- 20 × 60 / 30 = 40 updates for each delivery, or 200 million a day
- 4 million / 14,400 = about 280 orders per second in the evening

Together that is some thousand predictions per second, which a small model can do without any special hardware.

### API
- `GET /restaurants?near=` has a time for each
- `GET /orders/{id}/live` stays open and sends new times
- `POST /predict` is for other services, with up to 100 orders at once

### Data
- `steps(orderId, step, at)`: ordered, accepted, ready, picked up, delivered. These are the labels.
- Live numbers for each restaurant: open orders, and how long the last ones took
- Live numbers for each area: free drivers, speed on the roads, rain
- `predictions(orderId, at, features, low, middle, high)`, to compare with what really happened

### Drawing
```mermaid
flowchart TD
  A[App] --> O[Orders]
  O --> P[Arrival times]
  P --> R[Route from the map]
  P --> F[(Live numbers)]
  P --> M[Model]
  O --> E[[Steps of orders]]
  D[Position of drivers] --> E
  E --> F
  E --> W[(Warehouse)]
  W --> T[Training each day]
  T --> M
```

### Deep dives
**Parts.** Cooking, waiting for a driver, driving and the way to the door each have other reasons. We predict each part, so that we also know what was wrong. When the food is picked up, only driving is left, and the time gets more exact.

**Map and model.** The map knows the roads and the traffic, but not the parking or the stairs. So the model predicts the difference to the time of the map. If the model is missing, the map is still a good answer.

**A promise.** With the loss for the 80th percentile, being late costs four times as much as being early, and the result is kept in 8 of 10 cases. We show a range such as "25 to 35 minutes". The planning uses the middle.

**Only the past.** "Open orders in the restaurant" has to be the number at the time of the prediction. We use the saved one. The labels have a catch, too: cancelled orders never arrive, and many were cancelled because they were late.

**On the screen.** A new prediction every 30 seconds can jump up and down. We only change the time if the difference is over two minutes, and say why if it gets later.

### Trade-offs
- **Early promises** sell more, and disappoint more. An A/B test has to look at the next orders too, not only at this one.
- **One model for all cities** knows more, and one for each fits better. We take one with the city as a feature, and check each city on its own.
- **Train every day?** Live numbers already carry most of what is new. Training each week would do, but the daily one also finds new restaurants.
