# Is a Model Needed at All?
easy | ML Engineering, Problem Framing
A shop wants to warn about orders that arrive late. Today, nothing warns anybody. What do you build first?
+ A simple rule, and a way to measure how good it is
- A deep network, since it can be made smaller later
- A platform for features, so that models come faster
- A labelling team, since no model works without labels
> A rule such as "the parcel hasn't moved for two days" can be live this week. It shows whether warnings help at all, and every later model has to beat it.

# What Should It Predict?
medium | ML Engineering, Problem Framing
A video app trains its ranking to predict clicks. Clicks rise, and people leave the app sooner. What is the most likely reason?
+ Clicks reward loud titles, not videos people like
- The model is too small for the number of videos
- Clicks are too rare to learn anything from them
- The learning rate was too high at the end of training
> A model gets good at exactly what it is told. Better goals are close to what matters, such as time watched, finished videos and "not interested", often combined.

# Labels That Arrive Late
medium | ML Engineering, Labels
Whether a payment was fraud is known after up to 90 days, when the owner complains. You train on all payments up to yesterday. What goes wrong?
+ Recent fraud is labelled as honest
- Recent payments are counted several times
- Old payments have no labels any more
- The classes become perfectly balanced
> No complaint *yet* isn't the same as no fraud. Leave the newest weeks out, or model the delay. And use faster signals, such as the checks by hand, for monitoring.

# Nobody Checked the Rejected Ones
hard | ML Engineering, Labels
A bank only learns who pays back among those who got a loan. It trains its next model on these people. What is the problem?
+ It knows nothing about people like the rejected ones
- It has too many people who didn't pay back
- The labels of the accepted people are random
- None, as rejected people never become customers
> The old model chose the training data of the new one. This is selection bias. Giving a loan to a few rejected people by chance costs money, and is the only clean way to learn about them.

# The Model Trains Its Successor
medium | ML Engineering, Recommender Systems
A recommender learns from clicks on what it has shown itself. What happens after many rounds, if nothing is done?
+ A few popular items get shown more and more
- The model forgets which items are popular
- Every item is shown equally often in the end
- Clicks become independent of the order
> It is a feedback loop: what isn't shown gets no clicks, and what gets no clicks isn't shown. Showing some items by chance, and correcting for the position, break it.

# Several Pictures of One Patient
easy | ML Engineering, Evaluation
You detect pneumonia in X-ray pictures. Many patients have several pictures. How do you split the data?
+ All pictures of a patient go to the same side
- At random, so that both sides are alike
- By file name, to be able to repeat it
- By diagnosis, one for training and one for the test
> With the same patient on both sides, the model can recognize the bones instead of the illness. The test then looks far better than a new hospital will.

# Mean of the Whole Table
medium | ML Engineering, Data Leakage
Somebody fills gaps with the mean of a column, computed on all rows, and splits into training and test afterwards. What is wrong?
+ The test rows have influenced the training rows
- The mean is wrong if there are any gaps
- Gaps must never be filled before training
- The split is no longer random afterwards
> Everything that is *learned* from data, means and scales included, belongs after the split, and only looks at the training part. A pipeline that is fitted as a whole does this by itself.

# The Best of a Hundred
medium | ML Engineering, Evaluation
You try 100 settings, take the one with the best score on the validation data, and report this score. What should you expect in real use?
+ A bit less, since the best one was also lucky
- A bit more, since it then sees more data
- Exactly the same, if the data was split at random
- Nothing can be said before the release
> Choosing the maximum also chooses luck. That is why there is a third part, the test data, which is used once, after all decisions.

# 99.8 Percent Right
easy | ML Engineering, Metrics
2 of 1,000 payments are fraud. A model is right in 99.8% of all cases. What does this tell you?
+ Nothing, since "never fraud" is as good
- It finds nearly all of the fraud
- It is wrong about two of the honest payments
- It is ready for its release
> With rare classes, look at precision and recall, or at how much money is saved with the number of cases that people can check.

# Good Order, Wrong Numbers
medium | ML Engineering, Metrics
An auction multiplies the predicted chance of a click by the price an advertiser pays. The model has an excellent AUC, but all its predictions are twice as high as they should be. Does it matter?
+ Yes, since here the value itself is used
- No, since the AUC shows that it is good
- No, since twice as high doesn't change any order
- Yes, since a good AUC needs right probabilities
> AUC only judges the order. A factor of two wouldn't matter if all ads were ranked by clicks alone. But budgets and bids for other goals rely on the value, so check the calibration.

# Offline Better, Online Worse
hard | ML Engineering, Evaluation
A new ranking is 4% better on the old logs, and loses in the A/B test. Which reason is the **least** likely?
+ The A/B test had real users
- The logs only contain what the old one showed
- Features are computed differently in the live system
- It answers more slowly, and people leave
> Real users are the point of the test. The other three are the usual suspects: biased logs, training-serving skew, and time. Also possible: the offline metric measures the wrong thing.

# Two Models, Which Is Better for Whom?
medium | ML Engineering, Evaluation
The new model is 1% better overall, and 9% worse for users on old phones, who are 3% of all. What do you do before a release?
+ Find out why, and decide on purpose
- Release it, because the average counts
- Throw it away, because nobody may lose
- Remove the old phones from the test
> An average hides small groups. Maybe a feature is missing on old phones, which is easy to repair. Or the old model stays for this group. In any case, somebody should decide it, not discover it later.

# How Many Labels for a Small Difference?
hard | ML Engineering, Statistics
Two models are right in about 90% of cases, and you want to see a difference of 1% reliably, on two separate samples. Roughly how many examples does each need?
+ About 15,000
- About 150
- About 600
- About 1,500
> The rule of thumb is `16 · p · (1 − p) / d²` = 16 · 0.09 / 0.0001 = 14,400 for each. Testing both on the *same* examples needs fewer, because only those count where they disagree.

# What Is a Feature Store For?
easy | ML Engineering, Features
What is the main reason to use a feature store?
+ Training and serving get the same features
- Models need less memory on the graphics card
- Labels can be made without any people
- Notebooks run faster with large tables
> It keeps one definition of each feature, gives training the values as they were at the time, and gives the live service the newest ones quickly. Other teams can use them again, too.

# Two Stores in One
medium | ML Engineering, Features
A feature store usually has an offline and an online part. Which one is which?
+ Offline has the whole history, online only the newest values
- Offline has the newest values, online the whole history
- Offline has the labels, online only the features
- Offline is the copy in case the online one fails
> Training reads millions of old rows at once, such as Parquet files in a warehouse. A request needs one row in a few milliseconds, such as from Redis.

# It Worked in the Notebook
medium | ML Engineering, Training-Serving Skew
A model is good in every offline test and bad from the first minute of its release. What do you check first?
+ Whether the live features equal the ones in training
- Whether the world has changed since the training
- Whether the model needs a few more epochs
- Whether the graphics card has the newest driver
> Bad from the *first* minute points to a difference between the two systems: another unit, another default, another order of columns. Drift takes days or weeks.

# The Safest Way to the Same Features
hard | ML Engineering, Training-Serving Skew
Which habit protects best against differences between the features in training and in the live service?
+ The live service logs its features, and training uses this log
- Two teams write the code, each in its best language
- The code for training is rewritten in a faster language
- The features are compared once, before the first release
> What is logged at the moment of the prediction can't be different, and can't know the future. The price: a new feature has to be logged for some weeks before it can be used.

# Which Drift Is It?
medium | ML Engineering, Drift
Since a new law, people with the same income and the same debts pay back their loans less often. What has changed?
+ How the answer depends on the inputs
- Only how often each input occurs
- Only the scale of the features
- Nothing, as the same people ask for loans
> The inputs look exactly as before, so a monitor that only watches them stays silent. This is *concept drift*; if only the inputs change, it's *covariate shift*. It takes labels to notice it, and new training data to repair it.

# The Alarm About the Inputs
medium | ML Engineering, Drift
The monitor says that the distribution of a feature has clearly changed. What do you do first?
+ Look whether the data is broken
- Train again at once with the newest data
- Turn the alarm off, if the model is good
- Go back to the version before
> Most "drift" is a bug: a new app version sends metres instead of kilometres. Training on broken data would make it permanent. If the change is real, check whether the quality suffers.

# No Labels for Three Months
hard | ML Engineering, Monitoring
The right answers only arrive after three months. Which signal is the **least** useful to notice problems earlier?
+ The loss on the training data
- The distribution of the predictions
- The share of missing values for each feature
- How often people overrule the model
> The training loss was fixed on the day of training and never changes again. The others move within hours. A small sample that people label at once is worth its money as well.

# Who Should Get the Alarm?
easy | ML Engineering, Monitoring
The monitoring sends 60 alarms a day, and nobody reads them any more. What is the best way out?
+ Only alarm if somebody has to act
- Send them to more people, so that one reads them
- Collect them in one mail each month
- Add a model that answers the alarms
> An alarm is a request to do something now. Everything else belongs on a dashboard. Combine alarms about the same thing, and wait until a problem has lasted a while.

# How Often to Train Again?
medium | ML Engineering, Retraining
How do you find out how often a model should be trained again?
+ See how fast old versions get worse on newer data
- Train each night, because newer data is always better
- Train again whenever somebody has a new idea
- Once a year, when the contract for the servers ends
> Train on data up to January and test on February, March, and so on. If it barely gets worse in six months, training each night is only expensive. For news or fraud, a day can matter.

# Trained Automatically, Released Automatically?
medium | ML Engineering, Retraining
A pipeline trains each night with new data and puts the result into use. What must be in between?
+ Checks of the data and the model, and a way back
- A person who reads the weights each morning
- A break of a day, so that the servers cool down
- A larger model, which checks the smaller one
> One night, half of the data will be missing, and training succeeds anyway. So check the amount and the ranges of the data, compare with the model in use, and keep the old one ready.

# What Has to Be Written Down?
easy | ML Engineering, Reproducibility
You want to build exactly the same model again in a year. What is the **least** important to save?
+ How long the training took
- The version of the data
- The settings and the seed
- The versions of the code and the libraries
> Code, data, settings and environment together make the model. A registry links them to the finished file, so that "which data was in there?" has an answer.

# The Same Seed, Another Result
hard | ML Engineering, Reproducibility
You train twice with the same seed, code and data on a graphics card, and the results differ slightly. Why?
+ Parallel sums are added in a changing order
- Seeds only work on the processor
- The card rounds differently when it is warm
- The seed is used up after the first training
> `(a + b) + c` and `a + (b + c)` differ in the last digits, and training makes small differences large. PyTorch can be told to use deterministic operations, which are often slower.

# Ask at Once or at Night?
easy | ML Engineering, Serving
A music service makes a list of 30 songs for each user every Monday. How should the model run?
+ For all users at night, and the lists are saved
- For each user, at the moment the app is opened
- On the phone of each user, every few minutes
- As a stream, for each song that is played
> If the answer doesn't depend on the last seconds, computing ahead is cheaper and simpler, and can't be too slow. A search, on the other hand, can't know its question the night before.

# What Waiting Together Brings
medium | ML Engineering, Serving
A service collects requests for up to 10 ms and sends them to the graphics card together. What is the trade?
+ More requests per second, and a bit more waiting
- Fewer requests per second, but better answers
- Less waiting for each, and more memory
- Better answers, and a bit more waiting for each
> The card does many things at the same time anyway. The answers stay the same. With little traffic, the 10 ms are a pure loss, so keep the limit low.

# Look at the Slowest Ones
easy | ML Engineering, Serving
The average answer takes 40 ms, and the 99th percentile 900 ms. A page asks the service 50 times. What do users feel?
+ Many pages are slow
- Nearly all pages are fast
- One of a hundred pages is slow
- Nothing, as the average is good
> The chance that all 50 calls avoid the slowest 1% is 0.99^50, or about 60%. So four of ten pages wait for at least one slow call.

# Where Did the Time Go?
medium | ML Engineering, Serving
Predictions take 200 ms, and the model itself 15 ms. What do you look at first?
+ How the features are loaded
- Whether the model can have fewer layers
- Whether 8 bits for each weight are enough
- Whether a larger graphics card is faster
> Even a model that takes no time would only save 15 ms. Typical culprits are ten calls in a row instead of one together, and large answers as JSON. Measure, then improve the largest part.

# The Card Is Bored
medium | ML Engineering, Training
During training, the graphics card is busy 25% of the time. What is the most likely reason?
+ The data arrives too slowly
- The model has too many layers
- The learning rate is too low
- The loss function is too simple
> The card waits for pictures that the processor still has to open and turn. More workers, data prepared ahead, and larger files instead of a million small ones help.

# Too Large for One Card
hard | ML Engineering, Distributed Training
A model with its gradients fits on one card, but training takes three weeks. You get eight cards. What is the simplest way?
+ A copy on each card, which share the gradients
- A few layers on each card, one after the other
- Each matrix is cut and spread over all cards
- Eight trainings, and the best one wins
> This is data parallelism, and the first choice while the model fits. Cutting the model is only needed when it doesn't, and costs more exchange between the cards.

# Eight Cards, Eight Times the Batch
hard | ML Engineering, Distributed Training
You go from one card with batches of 64 to eight cards with 64 each, and change nothing else. The model ends up worse. What is the usual fix?
+ A higher learning rate, with a warm-up
- A lower learning rate, without a warm-up
- Another seed on each of the cards
- Fewer epochs, since each step sees more data
> The real batch is now 512, and there are only an eighth of the steps. Scaling the rate with the batch, and starting slowly, makes up for it. It stops working for very large batches.

# What Is Rounded to 8 Bits?
medium | ML Engineering, Serving
You store the weights of a model with 8 bits instead of 32. What do you have to do before the release?
+ Measure the quality again, also for small groups
- Train it again from the beginning
- Nothing, as the results stay exactly the same
- Cut the number of its layers by four
> It needs a quarter of the memory and is often faster, and usually loses little. Usually. A few layers can be sensitive, and some cases suffer more than the average.

# Shadow, Canary or A/B?
medium | ML Engineering, Releases
You want to know whether a new model survives the real traffic, without any user seeing its answers. What do you use?
+ A shadow
- A canary
- An A/B test
- A rollback
> A shadow gets a copy of each request, and its answers are only saved. A canary already answers a few users. An A/B test measures whether users do better.

# Canary or A/B Test?
medium | ML Engineering, Releases
What is the difference between a canary and an A/B test?
+ One looks for damage, the other for benefits
- One is only for models, the other for pages
- One needs two versions, the other only one
- One takes weeks, the other only minutes
> A canary with 1% of the traffic asks: does it crash, is it slow? This takes minutes or hours. Whether people buy more needs a fixed split and enough users, often for weeks.

# The Way Back
easy | ML Engineering, Releases
At night, the new model makes nonsense. What should have been prepared?
+ A switch back to the old version
- A script that trains the old model again
- A list of people who know the model
- A larger server for the new model
> Going back has to take seconds, without training or building anything. The old model stays loaded or ready, with the features it needs. Look for the reason afterwards.

# It Doesn't Fit the Old Features
hard | ML Engineering, Releases
The new model needs a feature in euros, which used to be in cents. Both models run for two weeks. What is the safest way?
+ A new feature with a new name
- Change the feature and release the model at once
- Let the old model divide by 100
- Change it at night, when there is little traffic
> A feature with a changed meaning breaks everybody who uses it, and going back becomes impossible. With a new name, both versions work at the same time, and the old one is deleted when nobody reads it.

# A File That Runs Code
medium | ML Engineering, Security
Why shouldn't you load a model as a pickle file from a stranger?
+ Loading it can run any code
- It is larger than other formats
- It only works with old versions of Python
- Its weights are rounded to 16 bits
> Pickle can contain instructions, not only data. Formats such as safetensors only have numbers. Loading `.pt` files with `weights_only=True` in PyTorch also helps.

# Delete My Data
hard | ML Engineering, Privacy
A customer wants their data deleted. Which place is forgotten most often?
+ Copies made for training
- The table with the customers
- The login of the customer
- The newsletter they get
> Exports, features, logs and labelled sets were copied from the source long ago. So keep a record of what was made from what, and delete copies after a fixed time. Whether models need new training is a question for lawyers, too.

# Leave Out the Gender, Then It's Fair
medium | ML Engineering, Fairness
A model for loans doesn't get the gender of the applicants. Is it fair to all genders now?
+ Not necessarily, since other features reveal it
- Yes, since it can't know the gender
- Yes, if the training data was large enough
- No, since a model without it is always worse
> Job, name of the school or part-time work tell a lot. So compare the results for each group. For this check, you need the very feature that the model doesn't get.

# Tune What First?
medium | ML Engineering, Training
You have time for 50 trainings with six settings. What usually finds good ones faster than a grid?
+ Random values for all settings at once
- All combinations of two values each
- One setting after the other, until each is best
- The settings of a paper, without any changes
> Usually only one or two settings matter. A grid tries the same few values of those again and again, and random search a new one each time. Stopping bad trainings early saves even more.

# More Data or a Better Model?
medium | ML Engineering, Training
How do you find out whether more labelled data would help?
+ Train with 25, 50 and 100%, and look at the curve
- Ask how much data other companies have
- Train for longer, and see if the loss falls
- Count the parameters, and take ten times as many
> If the quality still rises clearly from 50 to 100%, more data is likely to help. If it is flat, look for better features, cleaner labels or another model.

# Five Wrong Labels in a Hundred
medium | ML Engineering, Labels
About 5% of your labels are wrong. Where does it hurt the most?
+ In the test data
- In the training data
- In the validation data, and only there
- Nowhere, as it is the same everywhere
> A model can often see past some noise in training. But with 5% mistakes in the test, a perfect model gets 95%, and you can't tell two good ones apart. So clean the test first.

# People Disagree
easy | ML Engineering, Labels
Two experts label the same 200 mails as rude or not, and often disagree. What do you do first?
+ Make the instructions clearer
- Throw away everything they disagree about
- Always believe the older one
- Train on both labels, and hope
> If people can't agree on what is meant, no model can learn it. Talk about the cases, write down rules with examples, and measure the agreement again, such as with Cohen's kappa.

# Rare Cases, Made Common
medium | ML Engineering, Features
To balance the classes, you copy rare rows until both are equally frequent, and split into training and test afterwards. What happens?
+ Copies of the same row are on both sides
- The training no longer has rare rows
- The test has fewer rows than before
- Nothing bad, since both parts are balanced
> The model remembers the copies. Split first and then only change the training part. The test keeps the real frequencies, or its precision means nothing.

# A Number for Each Postcode
medium | ML Engineering, Features
Postcodes have 30,000 different values. Each is replaced by the mean of the answer for it. What is the danger?
+ Rare postcodes give away their own answer
- The model can no longer learn from postcodes
- The table gets 30,000 new columns
- The means are larger than the postcodes
> With one row in a postcode, the mean *is* its answer. So compute it without the row itself, in folds, and pull rare ones towards the overall mean.

# Trees or a Network?
easy | ML Engineering, Model Choice
You have a table with 50,000 rows and 40 columns of numbers and categories. What do you try first, after a simple baseline?
+ Gradient-boosted trees
- A transformer, trained from the beginning
- A convolutional network
- A language model with the table as text
> On tables of this size, boosted trees are hard to beat, train in minutes, and cope with gaps and different scales. Networks shine with pictures, texts, sounds and very large data.

# Why a Simple One First?
easy | ML Engineering, Model Choice
Why begin with a logistic regression, even if you expect a large model to win?
+ It tests the way from data to release
- It is always better on data that is new
- It doesn't need any features
- It can't overfit in any case
> Most mistakes are in the data and the path around the model. A simple one finds them in a day. And the large one has to show how much better it really is for its price.

# A Wide Search, Then a Close Look
medium | ML Engineering, Recommender Systems
Why do recommenders first find some hundred candidates and then rank them with another model?
+ The good model is too slow for millions of items
- The first model is better at the exact order
- Two models can be trained with half of the data
- Users want to choose between two lists
> The first stage has to miss little, and can be rough: two towers and a search for near vectors. The second looks at each pair of user and item in detail, and takes care of the order.

# What the First Stage Is Judged By
hard | ML Engineering, Recommender Systems
Which number fits best to judge the stage that finds 500 candidates among 10 million items?
+ Recall among the 500
- Precision of the first 3
- Calibration of its scores
- Accuracy over all items
> What it misses can't come back. The order within the 500 is the work of the next stage, and its scores are thrown away.

# A New Item Without Clicks
medium | ML Engineering, Recommender Systems
A recommender only knows items by their ID. What happens to an item that was added today?
+ It is hardly ever shown
- It is always shown first
- It gets the average of all clicks
- It is shown to those who like new things
> This is the cold start. Features of the content, such as text, picture or price, give a first guess, and a few places for new items collect the first clicks.

# A Price for Mistakes
medium | ML Engineering, Decisions
Missing a broken part costs 200 euros, and checking a good one for nothing costs 10. The model gives true probabilities. From which probability on do you check?
= 5 percent
> Check if `p · 200 > 10`, where 10 is the price of a check, whatever it finds. So from 10 / 200 = 5% on, far from the usual 50%.

# How Many Are Checked for Nothing?
medium | ML Engineering, Metrics
100,000 payments come in a day, and 100 of them are fraud. The model finds 80 of these, and wrongly reports 1% of the honest ones. About what share of its reports is right?
+ 7%
- 80%
- 50%
- 99%
> 1% of 99,900 are 999 false reports, and 80 are right: 80 / 1,079 = 7.4%. With rare cases, even a tiny rate of false alarms drowns the right ones.

# Who Would Have Bought Anyway?
hard | ML Engineering, Causality
A shop has coupons for 1,000 customers. Who should get them to earn the most?
+ Those who change their mind the most
- Those who are the most likely to buy
- Those who are the least likely to buy
- Those who have spent the most so far
> Who buys anyway only costs money, and some never buy. This is *uplift*. It can only be learned if some customers got a coupon by chance, and others didn't.

# A Model in the App
medium | ML Engineering, Serving
What speaks for running a model on the phone instead of the server?
+ It works offline, and the data stays there
- It can be as large as on the server
- All users always have the newest version
- It is easier to see what it does
> There are no server costs and no delay of the network, either. In return, it has to be small, old versions live on for months, and you hardly see what goes wrong.

# Free for the Model That Waits
medium | ML Engineering, Costs
Trainings on cheap servers that can be taken away at any time cost a third. What does the training need for this?
+ To go on from its last checkpoint
- To finish within an hour
- To run without a graphics card
- To use the same server each time
> Then an interruption costs a few minutes. Save the optimizer and the position in the data, too, not only the weights. Serving users from such servers needs more care.

# The Service for Three Requests an Hour
easy | ML Engineering, Costs
A model on a graphics card of its own gets three requests an hour. Answers may take a minute. What is the best way to save?
+ Only start it when a request comes
- Collect requests for 10 milliseconds
- Cut the time of an answer in half
- Train a model that is twice as good
> The card costs the same whether it works or not. Starting it on demand takes a while to load the model, which is fine here. Several small models can also share a card.

# Test the Code or the Model?
medium | ML Engineering, Testing
Which test belongs into the CI that runs with each commit?
+ The model can learn ten rows by heart
- The model is trained with all of the data
- The model beats the one in use in an A/B test
- The users are happy with the answers
> A few rows and a few steps show within seconds whether shapes, loss and gradients work. Tests of the quality need the finished model, and run when a new one was trained.

# Same Meaning, Same Answer
medium | ML Engineering, Testing
You replace "Anna" by "Mehmet" in reviews and check that the predicted mood stays the same. What kind of test is this?
+ An invariance test
- A load test
- A regression test for old bugs
- A test of the training data
> It doesn't even need labels: the answer just mustn't change. Its counterpart is a test with a direction: "the food was *not* good" has to be worse than "the food was good".

# The Model Is Right, and Nobody Uses It
easy | ML Engineering, Problem Framing
A model predicts well which machines will break. After three months, the mechanics still ignore it. What was probably missing?
+ Talking with the mechanics first
- A few more percent of accuracy
- A dashboard with more charts
- A faster server for the predictions
> Maybe the warning comes too late to order parts, or doesn't say which part. What somebody will do differently with the prediction is the first question of a project, not the last.
