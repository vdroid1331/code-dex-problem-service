# products-worth-over-invoices
Each invoice is for one product, and says how much of it is left to pay, was paid, was canceled and was refunded.

For each product, find the sums of these four over all its invoices, or 0 if it has none. Sort by `name`.
# number-of-calls-between-two-persons
Each row is a call between two different people, and either of them can be the one who called.

For each pair of people who had a call, find the number of their calls and how long these took together. The smaller id is `person1`.
# biggest-window-between-visits
Each row says on which day a user visited a shop.

Imagine that today is 2021-1-1. For each user, find the most days between one visit and the next one, where today counts as the one after the last. Sort by `user_id`.
# count-apples-and-oranges
A box has apples and oranges, and some boxes also have a chest with more of them. Several boxes can have the same kind of chest.

Find how many apples and how many oranges there are in all boxes together, with those in their chests.
# leetflex-banned-accounts
Each row says from when to when somebody used an account, and from which address.

An account is banned if it was used from two different addresses at the same moment, where the moments of login and logout count. Find the banned accounts.
# find-the-subtasks-that-did-not-execute
A task has `subtasks_count` parts, from 2 to 20, which are numbered from 1. `Executed` has those that are done.

Find all parts that aren't done.
# products-price-for-each-store
Each row has the price of a product in one of three stores.

Return one row per product, with its price in each store, or `null` where a store doesn't have it.
# grand-slam-titles
Each year has four large tennis tournaments, and each column has the id of the winner.

Find how many tournaments each player has won. Leave out those who never did.
# ad-free-sessions
`Playback` says from when to when a customer watched something, and `Ads` at which moment they saw an ad. Nobody watches two things at once.

Find all sessions without an ad, where the moments of start and end belong to the session.
# find-interview-candidates
Each contest has a gold, a silver and a bronze medal. The ids of the contests follow each other without gaps.

Find the users who won any medal in at least three contests in a row, or the gold medal in at least three contests, in a row or not.
# find-customers-with-positive-revenue-this-year
Each row has the revenue that a customer brought in a year. It can be negative.

Find the customers with a revenue above 0 in 2021.
# maximum-transaction-each-day
Each row is a payment, with its time.

For each day, find the payment with the largest amount, or all of them if there are several. Sort by `transaction_id`.
# league-statistics
Each match has the goals of the team at home and of its guest. The team with more goals gets 3 points, and with equal goals each gets 1.

For each team that played, find the number of its matches, its points, the goals it scored, `goal_for`, those scored against it, `goal_against`, and the difference of both, `goal_diff`. Sort by points from the highest, then by `goal_diff` from the highest, and then by `team_name`.
# suspicious-bank-accounts
A payment of the type `Creditor` puts money into an account, and `Debtor` takes some out. `max_income` is what an account should get in a month at most.

Find the accounts that got more than that in at least two months in a row.
# convert-date-format
Write each day in words, such as `Tuesday, April 12, 2022`: the day of the week, the month, the day without a zero in front, and the year.
# orders-with-maximum-quantity-above-average
Each row says how many of a product an order has.

The average of an order is taken over its products. Find the orders in which some product has a quantity above the averages of all orders, also its own.
# group-employees-of-the-same-salary
Employees with the same salary are a team if there are at least two of them. Others have no team. The teams are numbered from 1, beginning with the lowest salary.

Find the team of each employee who has one. Sort by `team_id`, and then by `employee_id`.
# page-recommendations-ii
One table has pairs of friends, in either order, and the other the pages that users like.

For each user, find the pages that at least one of their friends likes, but not they themself, and how many of their friends do, as `friends_likes`.
# leetcodify-friends-recommendations
`Listens` says which song a user heard on which day, and `Friendship` who are friends. The same row of `Listens` can be there twice.

Two users should get to know each other if they aren't friends, and heard at least three of the same songs on the same day. Return each of these pairs in both directions, but only once each.
# leetcodify-similar-friends
`Listens` says which song a user heard on which day, and `Friendship` who are friends, with the smaller id first. The same row of `Listens` can be there twice.

Find the pairs of friends who heard at least three of the same songs on the same day. The smaller id is `user1_id`.
# users-that-actively-request-confirmation-messages
Each row of `Confirmations` says when a user asked for a message, and whether they used it in time.

Find the users who asked for two messages within 24 hours. Exactly 24 hours count, too. What they did with the messages doesn't matter.
# strong-friendship
Each row is a pair of friends, with the smaller id first.

A friendship is strong if the two have at least three friends in common. Find all of these, with the number of friends in common, as `common_friend`. The smaller id is `user1_id`.
# all-the-pairs-with-the-maximum-number-of-common-followers
In each row, `follower_id` follows `user_id`.

Find the pairs of users with the most followers in common. There can be several. The smaller id is `user1_id`.
# first-and-last-call-on-the-same-day
Each row is a call between two people.

Find everybody for whom there was a day on which their first call and their last one were with the same person. It doesn't matter who called whom, and a single call on a day is both.
# find-cutoff-score-for-each-school
Each row of `Exam` says how many students got at least a score. A higher score never has more students.

Each school asks for a score, so that all who have it would fit into the school. It takes the one in `Exam` that lets the most students in, and the smallest of these if there are several. Find it for each school, or -1 if none fits.
# count-the-number-of-experiments
The platforms are `Android`, `IOS` and `Web`, and the experiments `Reading`, `Sports` and `Programming`.

For each of the nine combinations, find how many rows there are, or 0.
# the-number-of-seniors-and-juniors-to-join-the-company
A company has 70000 a month for new people. It first takes as many of `Senior` as it can pay, and then as many of `Junior` as it can pay from the rest.

Find how many of each it takes, also if that is 0.
# the-number-of-seniors-and-juniors-to-join-the-company-ii
A company has 70000 a month for new people. Beginning with the lowest salary, it first takes as many of `Senior` as it can pay, and then in the same way as many of `Junior` as it can pay from the rest. All salaries are different.

Find the ids of all that it takes.
# number-of-accounts-that-did-not-stream
`Subscriptions` says from when to when an account was paid for, and `Streams` on which day somebody watched something with it.

Each account has exactly one row in `Streams`. Of the accounts with a subscription in 2021, at least for a part of the year, count those that didn't watch something in 2021 before it ended: the day in `Streams` is in another year, or after `end_date`.
# low-quality-problems
Each problem has a number of likes and dislikes.

Find the problems for which fewer than 60% of these are likes. Sort by `problem_id`.
# accepted-candidates-from-the-interviews
Each candidate has an interview with several rounds, and each round has a score.

Find the candidates with at least two years of experience and more than 15 points in all rounds together.
# the-category-of-each-member-in-the-store
`Visits` says who came to a shop and when, and `Purchases` on which of these visits something was bought.

Take the percentage of visits of a member on which something was bought. From 80 on, the member is `Diamond`, from 50 on `Gold`, and below that `Silver`. Who never came is `Bronze`. Find this for each member.
# account-balance
Each row puts money into an account (`Deposit`) or takes some out (`Withdraw`). All accounts begin at 0 and never go below.

Find what is in the account after each of these. Sort by `account_id`, and then by `day`.
# the-winner-university
Two universities took the same exam. A student with a score of at least 90 is excellent.

The university with more excellent students wins. Return `New York University`, `California University`, or `No Winner` if both have the same number.
# the-number-of-rich-customers
Each row is a bill of a customer.

Find how many customers have at least one bill above 500.
# drop-type-1-orders-for-customers-with-type-0-orders
Orders have the type 0 or 1.

Find all orders, but leave out those of type 1 from customers who also have one of type 0.
# the-airport-with-the-most-traffic
Each row says how many flights went from an airport to another one.

Find the airport with the most flights, where those that leave and those that arrive both count. There can be several.
# build-the-equation
Each row is a part of an equation: `factor` times X to the power of `power`. Write them all in one string, from the highest power to the lowest, with `=0` at the end.

Each part begins with its sign, also with `+`. Power 1 is written without `^1`, and power 0 only as the number. An example is `+3X^2-4X+7=0`.
# the-number-of-passengers-in-each-bus-i
Buses and passengers come to a stop at different times. Everybody who is waiting takes the next bus, also if they come at the same time as the bus.

Find how many passengers each bus gets. Sort by `bus_id`.
# the-number-of-passengers-in-each-bus-ii
Buses and passengers come to a stop at different times. Each bus takes as many of those who are waiting as it has seats, and the rest go on waiting. Who comes at the same time as the bus can take it.

Find how many passengers each bus gets. Sort by `bus_id`.
# order-two-columns-independently
Sort the numbers of the first column from the smallest, and those of the second from the largest, as if they had nothing to do with each other. Return them side by side, in this order.
# longest-winning-streak
Each row says whether a player had a `Win`, a `Draw` or a `Lose` on a day.

For each player, find the most wins in a row, without another result between them. That can be 0.
# the-change-in-global-rankings
Teams are ranked by their points from the highest, and by their name if they have the same.

Then the points of each team change by `points_change`, which can be negative. Find how many ranks each team goes up, as `rank_diff`, which is negative if it goes down.
# finding-the-topic-of-each-post
Each topic has one or more words. A post has a topic if one of these is a whole word in it, with capital letters or without.

For each post, return the ids of its topics, from the smallest and with commas between them, each only once. Without any topic, that is `Ambiguous!`.
# users-with-two-purchases-within-seven-days
Each row says on which day a user bought something.

Find the users with two purchases that are at most 7 days apart. Sort by `user_id`.
# number-of-times-a-driver-was-a-passenger
Each ride has a driver and a passenger, who are different people. Drivers can be passengers of others.

For each driver, find how many times they were a passenger, as `cnt`, also if that is 0.
# products-with-three-or-more-orders-in-two-consecutive-years
Each row is an order of a product.

Find the products that had at least three orders in a year, and also at least three in the next one.
# tasks-count-in-the-weekend
Each task was handed in on a day.

Find how many were handed in on a Saturday or a Sunday, as `weekend_cnt`, and how many on other days, as `working_cnt`.
# arrange-table-by-gender
The table has equally many users with `female`, `male` and `other`.

Return them in turns: `female`, `other`, `male`, and so on, and the users of each kind sorted by `user_id`. The order of the rows matters.
# the-first-day-of-the-maximum-recorded-degree-in-each-city
Each row has the temperature of a city on a day of 2022.

For each city, find the day with the highest one, and the first of them if there are several. Sort by `city_id`.
# product-sales-analysis-iv
Each sale is for some units of a product, and products have prices.

For each user, find the product on which they spent the most in total, or all of them if there are several.
# product-sales-analysis-v
Each sale is for some units of a product, and products have prices.

For each user with a sale, find how much they spent in total. Sort by `spending` from the highest, and then by `user_id`.
# all-the-matches-of-the-league
Every two teams play against each other twice, once at the place of each.

Return all matches.
# compute-the-rank-as-a-percentage
Within a department, the student with the highest mark has rank 1, and students with the same mark have the same rank. The next one has as many ranks before it as there are better students.

For each student, find `(rank - 1) * 100 / (students in the department - 1)`, rounded to 2 decimals. In a department with one student, it is 0.
# generate-the-invoice
Each row of `Purchases` says how many units of a product an invoice has.

Find the invoice with the highest total, and the one with the smallest `invoice_id` if there are several. Return each of its products with the quantity, and with the price for all units.
# calculate-the-influence-of-each-salesperson
Each customer belongs to a salesperson, and each sale to a customer.

For each salesperson, find the sum of all sales to their customers, or 0 if there are none.
# sort-the-olympic-table
Sort the countries by their gold medals from the most, then by silver, then by bronze, and then by name.
# employees-with-deductions
`needed_hours` is how long an employee has to work in a month. Each row of `Logs` says when somebody began and ended to work, in October 2022. The end can be on the next day.

Round each of these times up to whole minutes, and add them for each employee. Find those who worked less than they have to, also if they didn't work at all.
# customers-with-strictly-increasing-purchases
Each row is an order with its price.

Add the prices of each customer for every year, from the year of their first order to that of their last. A year without an order between those has the sum 0. Find the customers whose sums are larger every year.
# form-a-chemical-bond
Every element is a `Metal`, a `Nonmetal` or a `Noble` gas.

Find all pairs of a metal and a nonmetal.
# merge-overlapping-events-in-the-same-hall
Each row is an event in a hall, from `start_day` to `end_day`.

Join events of the same hall that have at least one day in common, again and again, until there are none. The same event can be there twice. Return what is left.
# concatenate-the-name-and-the-profession
Return each person with the first letter of their profession in parentheses after their name, such as `Alex(S)`. Sort by `person_id` from the largest.
# find-latest-salaries
Some rows are old, so an employee can be there several times. Salaries only ever grow.

For each employee, return the row with their latest salary. Sort by `emp_id`.
# count-artist-occurrences-on-spotify-ranking-list
Each row is a track in a list of the best ones.

Find how many tracks each artist has in it, as `occurrences`. Sort by that from the most, and then by `artist`.
# immediate-food-delivery-iii
Each row is an order, with the day on which the customer would like to have it. That is the day of the order or later.

For each day with orders, find the percentage of them that should come on the same day, rounded to 2 decimals. Sort by `order_date`.
# bikes-last-time-used
Each row says from when to when a bike was used.

For each bike, find when it was last used, which is the latest `end_time`. Sort from the latest to the earliest.
# find-active-users
Each row is something that a user bought.

Find the users with two purchases that are at most 7 days apart. Two on the same day count, too.
# consecutive-transactions-with-increasing-amounts
A customer has at most one transaction per day.

Find all stretches of at least three days in a row on which a customer had a transaction every day, each larger than the one before. Make them as long as possible, and return their first and last day. Sort by `customer_id`, then by the first day, and then by the last.
# popularity-percentage
Each row is a pair of friends. The same pair can also be there the other way around, but counts once.

For each user, find the percentage of all users who are their friends, rounded to 2 decimals. Sort by `user1`.
# count-occurrences-in-text
Each row is a file with its text.

Find in how many files the word `bull` is there, with a space on both sides, and the same for `bear`. So `bullet` or `bull.` don't count, and neither does a word at the very beginning or end.
# customers-with-maximum-number-of-transactions-on-consecutive-days
A customer has at most one transaction per day.

Take the longest stretch of days in a row on which each customer had one. Find the customers with the longest of all. Sort by `customer_id`.
# flight-occupancy-and-waitlist-analysis
Each passenger booked a flight. When it is full, all others have to wait.

For each flight, find how many passengers have a seat, and how many are waiting. Sort by `flight_id`.
# status-of-flight-tickets
Each passenger booked a flight at some time. The first ones get the seats, and when the flight is full, all others have to wait.

For each passenger, return `Confirmed` or `Waitlist` as `Status`. Sort by `passenger_id`.
# election-results
Each person has one vote. If they choose several candidates, each of these gets an equal share of it. Who chose nobody has `null`. Nobody chooses the same one twice.

Find the candidate with the most votes, or all of them if there are several. Sort by `candidate`.
# total-traveled-distance
Each ride of a user has a distance.

For each user, find the sum of the distances as `traveled distance`, or 0 without any rides. Sort by `user_id`.
# highest-salaries-difference
Each row has the salary of somebody in a department.

Find the difference between the highest salary in `Marketing` and the highest in `Engineering`, without a sign, as `salary_difference`. Both departments have somebody.
# rolling-average-steps
Each row says how many steps a user took on a day.

For each day of a user that has rows for the two days before it, too, find the average of the three, rounded to 2 decimals, as `rolling_average`. Leave out other days. Sort by `user_id`, and then by `steps_date`.
# calculate-orders-within-each-interval
Each row has the number of orders in a minute. The minutes are numbered from 1, and there are 6, 12, 18 or more of them.

Minutes 1 to 6 are interval 1, minutes 7 to 12 interval 2, and so on. Find the number of orders of each interval. Sort by `interval_no`.
# market-analysis-iii
Sellers have a favorite brand, and items have a brand.

For each seller, count the different items that they sold and that aren't of their favorite brand. Find the seller with the most, or all of them if there are several. Sort by `seller_id`.
# symmetric-coordinates
Two rows belong together if the `X` of each is the `Y` of the other. A row doesn't belong to itself, but to another one that is the same if both numbers are equal.

Find all different points that belong to another and have `X <= Y`. Sort by `X`, and then by `Y`.
# find-peak-calling-hours-for-each-city
Each row is a call, with its time and city.

For each city, find the hour of the day with the most calls, over all days, or all such hours if there are several, and the number of calls. Sort by the hour from the latest, and then by the city from the end of the alphabet.
# calculate-compressed-mean
Each row says that `order_occurrences` orders have `item_count` items each.

Find the average number of items of an order, rounded to 2 decimals.
# find-third-transaction
Each row says what a user spent, and when.

For each user, take the third transaction. Return it if it is larger than both before it. Sort by `user_id`.
# find-expensive-cities
Each row is a home with its price.

Find the cities whose homes cost more on average than all homes. Sort by `city`.
# manager-of-the-largest-department
Each employee has a department and a position, which is `Manager` for one of them.

Find the name of the manager of the department with the most employees, or of all of them if there are several. Sort by `dep_id`.
# class-performance
Each student has the scores of three assignments.

Add the three for each student. Find the difference between the highest sum and the lowest.
# loan-types
Each row is a loan of a user.

Find the users who have a loan of the type `Refinance` and also one of the type `Mortgage`. Sort by `user_id`.
# top-three-wineries
Each row has points for a winery. The same one can be there several times.

Add the points of each winery in each country. Return one row per country with its best three, each with its points, such as `HillTop (92)`. Wineries with equal points come in the order of their names. If there is no second one, write `No second winery`, and without a third one `No third winery`. Sort by `country`.
# friday-purchases-i
Each row says what a user spent on a day of November 2023.

For each Friday of that month on which somebody bought something, find the total. The first Friday is in week 1 of the month, the second in week 2, and so on. Sort by `week_of_month`.
# friday-purchases-ii
Each row says what a user spent on a day of November 2023.

For each of the four Fridays of that month, find the total, or 0 if nobody bought anything. The first is in week 1 of the month, the second in week 2, and so on. Sort by `week_of_month`.
# viewers-turned-streamers
In a session, a user is a `Viewer` or a `Streamer`.

Take all users whose first session was as a viewer. Find how many sessions they had as a streamer, and leave out those without any. Sort by this number from the largest, and then by `user_id` from the largest.
# pizza-toppings-cost-analysis
A pizza has three different toppings.

Return all possible pizzas with what their toppings cost together, rounded to 2 decimals. Write the toppings in the order of the alphabet with commas between them, such as `Basil,Onion,Salami`. Sort by the cost from the highest, and then by `pizza`.
# find-candidates-for-data-scientist-position
Each row is something that a candidate can do.

Find the candidates who know all of `Python`, `Tableau` and `PostgreSQL`. Sort by `candidate_id`.
# maximize-items
A store has 500000 square feet. The items of each type, `prime_eligible` and `not_prime`, are only stored as a full set, with one of each.

First, store as many full sets of the prime items as possible, and then as many full sets of the others as fit into the rest. For both types, find how many items are stored, which can be 0 for `not_prime`. Sort by `item_count` from the largest.
# classifying-triangles-by-lengths
Each row has three lengths.

Return the kind of triangle that they make: `Equilateral` with three equal sides, `Isosceles` with two, and `Scalene` with none. If no triangle has these sides, it is `Not A Triangle`.
# binary-tree-nodes
Each row is a node `N` of a binary tree and its parent `P`, which is `null` for the root.

Return for each node whether it is the `Root`, a `Leaf` without any children, or an `Inner` one. Sort by `N`.
# top-percentile-fraud
Each row is a claim with a score that says how suspicious it is.

For each state, find the claims in the top 5%. These are the ones for which the share of the state's other claims with a higher score is at most 0.05. Sort by `state`, then by `fraud_score` from the highest, and then by `policy_id`.
# snaps-analysis
Each row of `Activities` says how long a user spent on sending (`send`) or on opening (`open`) pictures, and `Age` has their age group.

For each group, find the percentage of the time that went into each of the two, rounded to 2 decimals.
# employees-project-allocation
Each row of `Project` is the work that an employee does for a project, and employees have teams.

Find the rows with a workload above the average of all rows of the employee's team. Sort by `employee_id`, and then by `project_id`.
# friends-with-no-mutual-friends
Each row is a pair of friends.

Find all pairs who have no friend in common. Sort by `user_id1`, and then by `user_id2`.
# find-all-unique-email-domains
The domain of an email is what comes after the `@`.

Find all domains that end with `.com`, and how many emails each has. Sort by `email_domain`.
# user-activities-within-time-bounds
In a session, a user is a `Viewer` or a `Streamer`.

Find the users who had two sessions of the same type with at most 12 hours between the end of one and the start of the other. Sort by `user_id`.
# calculate-trapping-rain-water
Each row is a bar with the width 1, and they stand next to each other in the order of `id`.

Find how much water stays between them after rain.
# find-trending-hashtags
Each tweet has exactly one hashtag, which begins with `#`.

Find the three that were used the most in February 2024, and how often. Sort by that from the most, and then by the hashtag from the end of the alphabet.
# find-trending-hashtags-ii
A tweet of February 2024 can have several hashtags, which begin with `#`.

Find the three that were used the most, and how often. Sort by that from the most, and then by the hashtag from the end of the alphabet.
# find-bursty-behavior
Each row is a post of a user on a day.

Look only at 2024-02-01 to 2024-02-28, which are exactly four weeks. For each user, take the most posts in any 7 days in a row, and the average number per week. Find the users for whom the first is at least twice the second. Sort by `user_id`.
# friday-purchase-iii
Each row of `Purchases` says what a user spent on a day of November 2023, and `Users` which membership they have.

For each of the four Fridays of that month, and for both `Premium` and `VIP`, find the total, or 0. The first Friday is in week 1 of the month, the second in week 2, and so on. Sort by `week_of_month`, and then by `membership`.
# find-longest-calls
Each call is `incoming` or `outgoing`, and took some seconds.

For each of the two types, find the three longest calls, with the first name of the person. Write how long they took as hours, minutes and seconds, such as `00:05:30`. Sort by `type`, then by the duration, and then by `first_name`, all from the largest.
# server-utilization-time
Each row says when a server started or stopped.

Add how long all servers were running, from each start to the next stop of the same server. Return the total in days, rounded down.
# consecutive-available-seats-ii
The seats of a row are numbered, and `free` is 1 for those that nobody has.

Find the longest stretch of free seats next to each other, with its first and last seat and its length, or all of them if there are several. Sort by `first_seat_id`.
# invalid-tweets-ii
A tweet can't have more than 140 characters, more than 3 mentions, which begin with `@`, or more than 3 hashtags, which begin with `#`.

Find the tweets that break any of these rules. Sort by `tweet_id`.
# employee-task-duration-and-concurrent-tasks
Each row says from when to when an employee worked on a task. They can work on several at once, but that time counts only once.

For each employee, find how long they worked, in hours and rounded down, and on how many tasks at once at the most. Sort by `employee_id`.
# calculate-parking-fees-and-duration
Each row says from when to when a car was in a parking lot, and what that cost. A car is only in one at a time.

For each car, find what it paid in total, what it paid per hour on average, rounded to 2 decimals, and the lot in which it was for the longest time in total. Sort by `car_id`.
# second-day-verification
Each user signs up with an email, and gets texts about it. `Verified` means that they confirmed it.

Find the users who confirmed it on the day after they signed up. Sort by `user_id`.
# find-top-scoring-students
Students and courses each belong to a major.

Find the students who took all courses of their major, each with the grade `A`. Sort by `student_id`.
# find-top-scoring-students-ii
Students and courses each belong to a major, and some of its courses are mandatory.

Find the students for whom all of these are true:

- They took all mandatory courses of their major, each with the grade `A`.
- They took at least two other courses of their major, each with `A` or `B`.
- The average `GPA` of all their courses, also outside of their major, is at least 2.5.

Sort by `student_id`.
# find-cities-in-each-state
Return one row per state, with all its cities in one text, in the order of the alphabet and with a comma and a space between them. Sort by `state`.
# bitwise-user-permissions-analysis
Each binary digit of `permissions` stands for something that a user may do.

Find a number with those that every user has, `common_perms`, and one with those that at least one user has, `any_perms`.
# year-on-year-growth-rate
Each row says how much was spent on a product, and when.

For each product and each year with a row, find the total of that year, that of the year before, and by how many percent it grew, rounded to 2 decimals. If the year before has no rows, the last two are `null`. Sort by `product_id`, and then by `year`.
# customer-purchasing-behavior-analysis
Each transaction is for a product, and products have a category.

For each customer, find

- the sum of the amounts, the number of transactions, and the average amount,
- the number of different categories,
- the category with the most transactions, or if there are several, the one with the latest transaction,
- a score: 10 for each transaction, plus the sum divided by 100.

Round the sum, the average and the score to 2 decimals. Sort by `loyalty_score` from the highest, and then by `customer_id`.
# ceo-subordinate-hierarchy
Each employee has a manager, except for the head of the company, who has `null`.

Find everybody below the head, directly or through others. `hierarchy_level` is 1 for those who report to the head, 2 for those who report to them, and so on. `salary_difference` is their salary minus that of the head. Sort by `hierarchy_level`, and then by `subordinate_id`.
# premier-league-table-ranking
A team gets 3 points for each win and 1 for each draw.

Find the points of each team and its position. Teams with the same points have the same one, and the next team has as many positions before it as there are better teams. Sort by points from the highest, and then by `team_name`.
# premier-league-table-ranking-ii
A team gets 3 points for each win and 1 for each draw. Teams with the same points have the same position, and the next team has as many positions before it as there are better teams.

Find the points, the position and the tier of each team: `Tier 1` if the position is at most a third of the number of teams, rounded up, `Tier 2` if it is at most two thirds of it, rounded up, and `Tier 3` otherwise. Sort by points from the highest, and then by `team_name`.
# find-overlapping-shifts
Each row says from when to when an employee works, all on the same day.

Two shifts of an employee overlap if one ends after the other has begun, but not if one begins when the other ends. For each employee with any, find how many pairs of shifts overlap. Sort by `employee_id`.
# find-overlapping-shifts-ii
Each row says from when to when an employee works. Shifts that begin on different days don't overlap.

For each employee, find how many of their shifts there are at the same time at the most, and for how many minutes each pair of shifts overlaps, all pairs added. Without any overlaps, that is 1 and 0. Sort by `employee_id`.
# find-candidates-for-data-scientist-position-ii
Candidates have skills, each from 1 to 5, and projects need some, with an importance from 1 to 5.

A candidate can do a project if they have all of its skills. Their score is 100, plus 10 for each skill in which they are above the importance, and minus 5 for each in which they are below. For each project, find the candidate with the highest score, and the one with the smallest id if there are several. Leave out projects that nobody can do. Sort by `project_id`.
# calculate-product-final-price
Some categories have a discount, in percent.

Find what each product costs with the discount of its category, if there is one. Sort by `product_id`.
# find-top-performing-driver
Each vehicle has a driver, and each trip was made with a vehicle and got a rating from 1 to 5.

For each `fuel_type`, find the driver with the highest average rating of all trips with such vehicles, rounded to 2 decimals. If there are several, take the one with the longest total distance, and then the one with the fewest accidents. Return the average as `rating` and the total as `distance`. Sort by `fuel_type`.
# premier-league-table-ranking-iii
A team gets 3 points for each win and 1 for each draw. `goal_difference` is the goals that it scored, `goals_for`, minus those against it, `goals_against`.

In each season, teams are ranked by their points from the highest, then by the goal difference from the highest, and then by name. Find the points, the difference and the position of each team. Sort by `season_id`, then by `position`, and then by `team_name`.
# find-cities-in-each-state-ii
Look only at states with at least three cities, of which at least one begins with the same letter as the state.

For each of these, return all its cities in one text, in the order of the alphabet and with a comma and a space between them, and how many of them begin with that letter. Sort by this number from the largest, and then by `state`.
# second-highest-salary-ii
Each employee belongs to a department.

For each department, find everybody with the second highest salary, where equal salaries count as one. Sort by `emp_id`.
# books-with-null-ratings
A book without a rating has `null` there.

Find all books without one. Sort by `book_id`.
# first-letter-capitalization
Write the first letter of each word as a capital letter and all others in lowercase, and keep all spaces.

Return the text before and after that.
# team-dominance-by-pass-success
Players belong to teams, and each pass goes from one player to another at a time of the match, in minutes and seconds.

A team gets 1 point for each pass to a player of its own, and loses 1 for each pass that ends at the other team. Find its points in the first half, up to `45:00`, and in the second one. Leave out halves without a pass of the team. Sort by `team_name`, and then by `half_number`.
# longest-team-pass-streak
Players belong to teams, and each pass goes from one player to another at a time of the match, in minutes and seconds.

Look at the passes of each team in their order. Find the most in a row that got to a player of the same team. Leave out teams without any. Sort by `team_name`.
# find-products-with-three-consecutive-digits
Find all products whose name has exactly three digits in a row somewhere, without another digit before or after them. Sort by `product_id`.
