# More Than Half Earn Less Than Average
easy | Data Analysis, Statistics
In a company, the average salary is 60,000, and the median 42,000. What does this tell?
+ A few very high salaries pull the average up
- Half of the people earn more than 60,000
- One of the two numbers must be wrong
- Most people earn about 51,000
> The median is the one in the middle, and a few large values don't move it. For salaries, prices and times, it says more about a typical case.

# Which Number Is It?
easy | Data Analysis, Metrics
An app has 12,000 users on an average day, and 40,000 in a month. What is its stickiness, daily users divided by monthly users, in percent?
= 30 percent
> 12,000 / 40,000 = 0.3. Put simply, a typical user is there on 9 of 30 days.

# Yes, but of What?
easy | Data Analysis, Metrics
"The conversion rose from 2 to 3 percent." Which sentence is right?
+ It rose by 1 percentage point
- It rose by 1 percent
- It rose by 50 percentage points
- It rose by 33 percent
> The difference of two percentages is given in points. Compared with the 2 before, one more is half, so it also rose by 50 percent. Always say which of the two you mean.

# First More, Then Less
easy | Data Analysis, Metrics
The revenue rose by 25 percent, and then fell by 20 percent. By how many percent is it different from the beginning?
= 0 percent
> 1.25 · 0.8 = 1. Percentages are multiplied, and not added.

# What a P-Value Says
medium | Data Analysis, Experiments
An A/B test ends with a p-value of 0.03. What does it mean?
+ Without any difference, 3 percent of tests would look like this
- The new version is better with a probability of 97 percent
- The new version is 3 percent better
- The test was wrong with a probability of 3 percent
> It starts from the idea that there is no difference, and says how surprising the data would be then. It doesn't say how likely the idea is, or how large the effect is.

# Looking Every Morning
medium | Data Analysis, Experiments
A test should run for two weeks. Somebody looks at it every day, and stops as soon as the p-value is below 0.05. What is wrong?
+ Many looks lead to more false alarms
- Nothing, it saves time
- The p-value can only be computed at the end
- The groups get mixed up by looking
> Each look is another chance for a false alarm. Decide on the number of visitors before, or use a method that is made for looking early, such as sequential tests.

# Twenty Numbers
medium | Data Analysis, Experiments
A change has no effect at all. You compare 20 independent metrics, each at a level of 5 percent. How many of them will look significant on average?
= 1 metric
> 20 · 0.05 = 1. So decide on the one metric that counts before the test, or adjust the limits for the number of comparisons.

# Significant and Unimportant
medium | Data Analysis, Experiments
With 50 million visitors, a test finds a rise of the conversion from 2.000 to 2.004 percent, with a p-value of 0.001. What do you say?
+ It is probably real, but maybe not worth it
- It is a large effect, as the p-value is small
- It is chance, as the difference is small
- The test needs more visitors
> Very many visitors make tiny differences significant. Look at the size of the effect and its interval, and compare it with what the change costs.

# More Visitors Than Planned in One Group
hard | Data Analysis, Experiments
A test should send half of the visitors to each version. In the end, there are 50,000 in A and 47,500 in B. What do you do?
+ Look for a mistake, and don't trust the result
- Divide by the number of visitors, then it is fine
- Remove 2,500 visitors from A by chance
- Let it run longer, until it is even
> This is a sample ratio mismatch. Maybe version B loads so slowly that some leave before they are counted, and then those who stay are different people. No formula repairs that.

# New Is Interesting
medium | Data Analysis, Experiments
A new button gets many clicks in the first days, and then less and less. What is this called?
+ A novelty effect
- Survivorship bias
- Regression to the mean
- A Simpson paradox
> Regular users try whatever is new. Look at new users separately, or wait until the numbers are stable.

# Better in Each Group, Worse in All
hard | Data Analysis, Statistics
Treatment A heals more patients than B among the light cases, and also among the severe ones. But over all patients, B heals more. How is this possible?
+ A was mostly given to severe cases
- It isn't, one of the numbers is wrong
- B has fewer patients
- The healing rates were rounded
> This is Simpson's paradox. The severity influences both the choice of the treatment and the result. Here, the numbers of the groups are the ones to trust.

# Planes That Came Back
medium | Data Analysis, Statistics
Engineers see where planes that came back from a war were hit, and want to protect these places. Why is that wrong?
+ Planes that were hit elsewhere didn't come back
- The planes were hit by chance
- There are too few planes for a good number
- Protected places would be hit more often
> This is survivorship bias, and a famous story about Abraham Wald. The same mistake: asking only customers who stayed why they like the product.

# Ice Cream and Sunburn
easy | Data Analysis, Statistics
On days with more ice cream sold, more people get a sunburn. What is the best explanation?
+ Sunny weather leads to both
- Ice cream leads to sunburn
- Sunburn makes people buy ice cream
- It is chance
> Two things can move together because of a third one. An experiment, where chance decides who gets what, is the surest way to find a cause.

# The Best Salesperson Next Year
medium | Data Analysis, Statistics
The ten best of 500 salespeople get a prize. The next year, most of them are less good, though still above average. What is the most likely reason?
+ Part of their success was luck
- The prize made them lazy
- The others learned from them
- The targets were set too high
> This is regression to the mean. Whoever is at the very top was usually good and lucky. To find out what a prize does, one needs a group without it.

# Revenue Fell by 10 Percent
medium | Data Analysis, Cases
"The revenue fell by 10 percent this week. Why?" What do you do first?
+ Check that the data is complete
- Ask for a discount to get it back
- Build a model to predict next week
- Blame the last release
> Often, a part of the data is missing, or there was a holiday. After that, divide the revenue: visitors times conversion times amount per order, and each by country, device and channel, until you find the part that changed.

# A Tree of Numbers
medium | Data Analysis, Metrics
A shop has 200,000 visitors, 3 percent of them buy, and an average order is 50 dollars. The conversion rises to 3.3 percent. By how many dollars does the revenue grow?
= 30000 dollars
> Before: 200,000 · 0.03 · 50 = 300,000. After: 200,000 · 0.033 · 50 = 330,000. If factors are multiplied, 10 percent more in one is 10 percent more in all.

# A Number That Can Be Cheated
medium | Data Analysis, Metrics
A support team is measured only by how many tickets it closes. What should be measured with it?
+ How many tickets are opened again
- How many people are in the team
- How long the texts of the tickets are
- How many tickets there were last year
> Whatever is rewarded is what you get: here, tickets that are closed too early. A guardrail metric next to the goal shows such side effects.

# What a Customer Is Worth
medium | Data Analysis, Metrics
A customer pays 20 dollars each month, of which 75 percent is left after costs. Each month, 5 percent of the customers leave. What is a customer worth on average, in dollars?
= 300 dollars
> If 5 percent leave each month, a customer stays 1 / 0.05 = 20 months on average. 20 · 0.75 · 20 = 300. To win a customer, one should spend clearly less, and a third is a common rule.

# Small Loss, Every Month
medium | Data Analysis, Metrics
A service loses 10 percent of its customers each month. What part of today's customers is still there after 3 months, in percent, to one digit?
= 72.9 percent
> 0.9 · 0.9 · 0.9 = 0.729. Subtracting 3 times 10 would be wrong, because each month only loses 10 percent of those who are left.

# A Sample of Your Fans
easy | Data Analysis, Statistics
A newsletter asks its readers how often they want to get mails. Most say: more often. Why be careful?
+ Only those who like the newsletter open it and answer
- Questions in a newsletter are never honest
- There are too many answers
- Only percentages matter
> The sample isn't like the people you want to know about. Those who were annoyed have already left. What they do says more than what some of them answer.

# The Width of an Interval
medium | Data Analysis, Statistics
A survey with 400 people has an interval of ±5 points. How many people are needed for ±2.5 points?
= 1600 people
> The width falls with the square root of the number of people. Half the width needs four times as many.

# Outlier or Mistake
medium | Data Analysis, Data Quality
In a column with the age of customers, some are 0 and a few 142. What do you do?
+ Find out how these values came about
- Remove all customers with these values from the data
- Replace them by the average without telling anybody
- Leave them, since data shouldn't be changed
> 0 is often what a form stores for "no answer". Write down what you did and how many rows it affects, so that others can judge it.

# Which Chart?
easy | Data Analysis, Charts
You want to show how the revenue developed over 24 months. Which chart fits best?
+ A line chart
- A pie chart
- A scatter plot of revenue and customers
- A table with colors
> A line shows a development over time. Bars compare categories, and a scatter plot shows how two numbers are related.

# An Axis That Lies
easy | Data Analysis, Charts
A bar chart shows 98 and 100, and its axis starts at 97. What is the problem?
+ The second bar looks three times as long
- Bars may not have different lengths
- The axis should end at 100
- There is no problem, as the numbers are written below
> The length of a bar stands for its value, so its axis has to start at 0. For a line, another start is fine if it is easy to see.

# A Group That Is Too Young
hard | Data Analysis, Metrics
The retention after 90 days is 30 percent for users from January, and 5 percent for those from March. Today is April 10. What is the most likely reason?
+ Their 90 days aren't over yet
- The product got worse in March
- There were more users in March
- March has more days than February
> Only compare groups that had the same time. Leave numbers empty for those that are too young.

# Count Without Doubles
medium | Data Analysis, SQL
`visits` has one row for each visit. What does `count(DISTINCT user_id) / count(*)` show, as a decimal number?
+ The number of different users for each visit
- The average number of visits of a user
- The share of new users
- The share of visits without a user
> The average number of visits for a user is the other way around. Saying in words what one row is, and what is counted, prevents most mistakes.

# WHERE or HAVING
easy | Data Analysis, SQL
You want the cities with more than 100 orders, and count only orders above 10 dollars. Where do the two conditions go?
+ The amount into `WHERE`, the number of orders into `HAVING`
- Both into `WHERE`
- Both into `HAVING`
- The number of orders into `WHERE`, the amount into `HAVING`
> `WHERE` chooses rows before they are grouped, `HAVING` chooses groups after that.

# A LEFT JOIN That Isn't One
hard | Data Analysis, SQL
You want all customers, with their orders from 2026 if there are any. Why do customers without orders disappear here?

```sql
SELECT customers.name, orders.amount
FROM customers
LEFT JOIN orders ON orders.customer_id = customers.id
WHERE orders.year = 2026
```
+ The `WHERE` removes rows without an order
- A `LEFT JOIN` only keeps customers with orders
- `orders.amount` can't be `NULL`
- The tables are in the wrong order
> For a customer without orders, all columns of `orders` are `NULL`, and `NULL = 2026` isn't true. In the `ON`, the condition only decides which orders are joined.

# Predict or Explain
medium | Data Analysis, Cases
A model predicts well which customers will leave. Those who called the support are likely to leave. Should the company make calls harder?
+ No, calls are a sign and not the cause
- Yes, because the model is good
- Yes, but only for new customers
- No, because models can't predict people
> A good prediction doesn't say what happens if you change something. People call because something is broken. Repairing that is what helps.

# Too Good to Be True
hard | Data Analysis, Statistics
A model that should predict who will buy next month is right in 99.9 percent of cases in the test. One column is "number of invoices", as of today. What is wrong?
+ The column knows the future
- The model is too simple
- There are too few columns
- Nothing, it can be used
> This is a leak. On the day of the prediction, these invoices don't exist yet. Build each row only from what was known at that time.
