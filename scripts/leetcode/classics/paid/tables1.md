# game-play-analysis-ii
Each row says on which day a player logged in, with which device, and how many games they played then.

For each player, find the device of their first login.
# game-play-analysis-iii
Each row says on which day a player logged in, with which device, and how many games they played then.

For each player and each day on which they logged in, find how many games they had played by the end of that day, `games_played_so_far`.
# median-employee-salary
Each row has the salary of an employee of a company.

Sort the salaries of each company, and equal ones by `id`. Return the rows in the middle: one for an odd number of employees, and two for an even one.
# find-median-given-frequency-of-numbers
Each number is there `frequency` times.

Find the median of all of them: the one in the middle when they are sorted, or the average of the two in the middle. Round it to one decimal.
# winning-candidate
Each row of `Vote` is one vote for a candidate.

Find the name of the candidate with the most votes. There is always exactly one.
# get-highest-answer-rate-question
Each row says that a user was shown a question, answered it or skipped it. `answer_id` is only there for answers.

The answer rate of a question is how often it was answered divided by how often it was shown. Find the question with the highest rate, as `survey_log`. If several have it, take the one with the smallest `question_id`.
# find-cumulative-salary-of-an-employee
Each row has what an employee earned in a month of 2020.

For each month in which an employee worked, add the salary of that month and of the two months before it, where a month without work counts as 0. Leave out the last month of each employee.

Sort by `id`, and then from the latest month to the earliest.
# count-student-number-in-departments
Each student belongs to a department.

Find the number of students of every department, also of those without any. Sort by `student_number` from the largest, and then by `dept_name`.
# friend-requests-i-overall-acceptance-rate
One table has requests to become friends, and the other the requests that were accepted. The same two people can be there several times.

Divide the number of different accepted pairs, sender and receiver, by the number of different requested pairs. An accepted one counts even if its request isn't there. Round it to 2 decimals as `accept_rate`, which is 0 without any requests.
# consecutive-available-seats
The seats of a row are numbered, and `free` is 1 for those that nobody has.

Find all free seats that have a free seat next to them. Sort by `seat_id`.
# shortest-distance-in-a-plane
Each row is a point.

Find the shortest distance between any two of them, in a straight line and rounded to 2 decimals, as `shortest`.
# shortest-distance-in-a-line
Each row is a point on a line. There are at least two.

Find the shortest distance between any two of them, as `shortest`.
# second-degree-follower
In each row, `follower` follows `followee`. Nobody follows themself.

Find everybody who follows somebody and is followed by somebody, and how many follow them, as `num`. Sort by `follower`.
# average-salary-departments-vs-company
One table has what employees were paid and when, and the other their departments.

For each month and department, compare the average payment in the department with that of the whole company in the same month. `comparison` is `higher`, `lower` or `same`, and `pay_month` looks like `2017-03`.
# students-report-by-geography
Each row has a student and the continent they are from: America, Asia or Europe. Two can have the same name.

Return three columns, one per continent, each with its names from the top in the order of the alphabet. Where a column has no more names, it has `null`. America always has at least as many students as each of the others.
# product-sales-analysis-ii
Each row of `Sales` says how many of a product were sold in a year, and for how much each.

Find for each product that was sold how many were sold in total, as `total_quantity`.
# project-employees-ii
`Project` says who works on which project.

Find the projects with the most employees. There can be several.
# project-employees-iii
`Project` says who works on which project.

For each project, find the employees with the most years of experience. There can be several.
# sales-analysis-i
Each row of `Sales` is a sale, where `price` is what was paid for all of it.

Find the sellers whose sales have the highest sum of prices. There can be several.
# sales-analysis-ii
Each row of `Sales` says who bought a product, and from whom.

Find the buyers who bought the product with the name `S8`, but never the one with the name `iPhone`.
# game-play-analysis-v
Each row says on which day a player logged in, with which device, and how many games they played then. The first of these days is when the player installed the game.

For each such day `install_dt`, find how many players installed the game, as `installs`. `Day1_retention` is the share of them who logged in on the next day, too, rounded to 2 decimals.
# unpopular-books
Each order has a number of copies of one book.

Imagine that today is 2019-06-23. Find the books of which fewer than 10 copies were ordered within the last year, also those without any orders. Leave out books that became available less than a month ago.
# new-users-daily-count
Each row is something that a user did on a day: `login`, `logout`, and others.

Imagine that today is 2019-06-30. For each day of the last 90 days, find how many users logged in for the first time ever, as `user_count`. Leave out days without any.
# highest-grade-for-each-student
Each row has the grade of a student in a course.

For each student, find the highest grade and its course. If several courses have it, take the one with the smallest `course_id`. Sort by `student_id`.
# reported-posts
Each row is something that a user did with a post. For a report, `extra` has the reason.

Imagine that today is 2019-07-05. For each reason, find how many different posts were reported for it yesterday.
# active-businesses
Each row says how often an event of some type happened at a business.

The average of a type is taken over all businesses that have it. Find the businesses with more than one type of event that happened more often there than its average.
# user-purchase-platform
Each row says what a user spent on a day on the `desktop` or on the `mobile` site.

For each day in the table, return three rows: for `desktop`, `mobile` and `both`. They have the number of users who used only the desktop, only the phone, or both on that day, and the total that these users spent. Without any such users, both numbers are 0.
# reported-posts-ii
`Actions` has what users did with posts. For a report, `extra` has the reason. `Removals` has the posts that were removed.

For each day with posts that were reported as `spam`, take the percentage of these posts that were removed at any time. Return the average of all these days, rounded to 2 decimals. A post that was reported several times on a day counts once.
# user-activity-for-the-past-30-days-ii
Each row is something that a user did in a session. A session belongs to one user.

Take all sessions with any activity in the 30 days up to and with 2019-07-27. Find how many each user with such a session had on average, rounded to 2 decimals. Without any, it is 0.
# article-views-ii
Each row says that somebody looked at an article on a day.

Find everybody who looked at more than one article on the same day, as `id`. Sort by `id`.
# market-analysis-ii
Users sell and buy items, and each user has a favorite brand.

For each user, find whether the second item that they sold, by date, is of their favorite brand: `yes` or `no`. For users who sold fewer than two, it is `no`. Nobody sells two items on the same day.
# immediate-food-delivery-i
Each row is an order, with the day on which the customer would like to have it. That is the day of the order or later.

Find the percentage of orders that should come on the same day, rounded to 2 decimals.
# tournament-winners
Each player belongs to a group, and each match is between two players of the same group.

The winner of a group is the player with the most points in all matches together. If several have the most, it is the one with the smallest `player_id`. Find the winner of each group.
# monthly-transactions-ii
`Transactions` has payments that were `approved` or `declined`. `Chargebacks` has those that were taken back, and when. Declined ones can be there, too.

For each month and country, find the number and the sum of the approved payments, and the number and the sum of the chargebacks. A chargeback counts for the month in which it happened. Leave out rows with only zeros. A month looks like `2019-05`.
# team-scores-in-football-tournament
Each match has the goals of its two teams. The team with more goals gets 3 points and the other 0. If both have the same number, each gets 1.

Find the points of all teams as `num_points`, also of those that didn't play. Sort by points from the highest, and then by `team_id`.
# report-contiguous-dates
Every day, one task runs. The days on which it failed are in one table, and those on which it succeeded in the other.

Find all stretches of days in 2019 with the same result, as long as possible. `period_state` is `failed` or `succeeded`, and a stretch goes from `start_date` to `end_date`, with both. Sort by `start_date`.
# number-of-comments-per-post
A row without a `parent_id` is a post, and others are comments on the post with that id. The same post or comment can be there several times, but counts once.

Find the number of comments of each post. Sort by `post_id`.
# page-recommendations
One table has pairs of friends, in either order, and the other the pages that users like.

Find the pages that friends of user 1 like, but not those that user 1 already likes. Each is there only once.
# all-people-report-to-the-given-manager
Each employee has a manager, and the head of the company, whose id is 1, is their own.

Find everybody else who reports to the head, directly or through others. There are at most three managers between them.
# find-the-start-and-end-number-of-continuous-ranges
Find all ranges of ids in the table that follow each other without a gap, as long as possible. A single id is a range, too. Return where each starts and ends, sorted by `start_id`.
# weather-type-in-each-country
Each row has the weather of a country on a day, as a number.

Take the average of each country in November 2019. The weather is `Cold` if it is at most 15, `Hot` if it is at least 25, and `Warm` otherwise. Leave out countries without any rows in that month.
# find-the-team-size
Each employee belongs to a team.

For each employee, find how many people are in their team, with themself.
# running-total-for-different-genders
A women's team (`F`) and a men's team (`M`) play against each other. Each row has the points that somebody made for their team on a day.

For each team and each of its days, find how many points it has in total up to then. Sort by `gender`, and then by `day`.
# ads-performance
Each row says whether a user clicked an ad, looked at it, or ignored it.

The `ctr` of an ad is the percentage of clicks among all that clicked it or looked at it, rounded to 2 decimals, or 0 if nobody did either. Find it for each ad. Sort by `ctr` from the highest, and then by `ad_id`.
# number-of-transactions-per-visit
`Visits` says on which day a user was at a bank, and `Transactions` what they did there. A user only does something on days when they are there.

For each number of transactions, find how many visits had exactly that many. Go from 0 up to the largest number that there is, also with numbers that no visit had. Sort by `transactions_count`.
# students-with-invalid-departments
Find all students whose department isn't in the table `Departments`.
# activity-participants
Each friend takes part in one of the activities.

Find the activities that have neither the most participants nor the fewest.
# number-of-trusted-contacts-of-a-customer
`Contacts` has the people whom customers trust, and `Invoices` what they have to pay.

For each invoice, find the name of the customer, the price, how many contacts the customer has, and how many of these are customers of the shop, too, which means that their email is in `Customers`. Sort by `invoice_id`.
# get-the-second-most-recent-activity
Each row says what a user did, and from when to when. Nobody does two things at the same time.

For each user, find the second to last thing that they did. If there is only one, return that.
# total-sales-amount-by-year
Each product was sold from `period_start` to `period_end`, with both, for `average_daily_sales` per day. All of this was in the years 2018 to 2020.

For each product and year, find how much it made, as `total_amount`. The year is a text. Sort by `product_id`, and then by `report_year`.
# customers-who-bought-products-a-and-b-but-not-c
Each order is for one product.

Find the customers who bought the products `A` and `B`, but not `C`. Sort by `customer_id`.
# find-the-quiet-students-in-all-exams
Each row of `Exam` has the points of a student in an exam.

Find the students who took at least one exam and never had the highest or the lowest score of an exam. Sort by `student_id`.
# npv-queries
`NPV` has a value for some ids and years.

For each row of `Queries`, find the value, or 0 if there is none.
# create-a-session-bar-chart
Each session took some seconds.

Count the sessions that took less than 5 minutes, from 5 to less than 10, from 10 to less than 15, and more. Return a row for each of these groups, also with 0. Their names in `bin` are `[0-5>`, `[5-10>`, `[10-15>` and `15 or more`.
# evaluate-boolean-expression
Variables have names and values. An expression compares two of them.

For each expression, find whether it is right: `value` is `true` or `false`, as text.
# apples-oranges
Each row says how many `apples` or `oranges` were sold on a day. Both are there for every day.

For each day, find how many more apples than oranges were sold, as `diff`, which can be negative. Sort by `sale_date`.
# active-users
Users can log in several times on a day.

Find those who logged in on at least five days in a row. Sort by `id`.
# rectangles-area
Two points are opposite corners of an upright rectangle.

For each pair of points whose rectangle has an area above 0, return their ids, with the smaller one as `p1`, and the area. Sort by area from the largest, then by `p1`, and then by `p2`.
# calculate-salaries
Each row has the salary of an employee. The tax of a company depends on its highest salary: nothing if that is below 1000, 24% if it is from 1000 to 10000, and 49% if it is more.

Find what each employee keeps, rounded to a whole number, as `salary`.
# sales-by-day-of-the-week
Each order is for some units of an item, and items have categories.

For each category, find how many units were ordered on each day of the week, over all weeks, or 0. There is one column per day. Sort by category.
# friendly-movies-streamed-last-month
One table says what was on TV on which day, and the other what it is. `Kids_content` is `Y` for things that children can watch.

Find the titles of all movies, with the `content_type` `Movies`, for children that were on TV in June 2020. Each title is there only once.
# countries-you-can-safely-invest-in
The first three digits of a phone number say which country it is from. Each call is between two people.

Find the countries whose calls took longer on average than all calls. A call counts for the country of the caller and for that of the other person.
# customer-order-frequency
Each order is for some units of a product, and products have prices.

Find the customers who spent at least 100 in June 2020, and also at least 100 in July 2020.
# the-most-recent-three-orders
A customer has at most one order per day.

For each customer, find their last three orders, or all if there are fewer. Sort by `customer_name`, then by `customer_id`, and then from the latest order to the earliest.
# fix-product-name-format
The names of products were typed by hand, so they can have spaces around them and any mix of capital letters.

For each product and month, find how often it was sold. Write the names without these spaces and in lowercase, and the month like `2000-01` in the column `sale_date`. Sort by `product_name`, and then by `sale_date`.
# the-most-recent-orders-for-each-product
Nobody orders the same product twice on a day.

For each product that was ordered, find the orders of the last day on which it was. Sort by `product_name`, then by `product_id`, and then by `order_id`.
# bank-account-summary
Each user begins with some `credit`. In a transaction, `paid_by` gives money to `paid_to`.

For each user, find what they have after all transactions. `credit_limit_breached` is `Yes` if that is below 0, and `No` otherwise.
# unique-orders-and-customers-per-month
Look only at orders with an invoice above 20.

For each month that has any, find the number of orders and the number of different customers. A month looks like `2020-09`.
# warehouse-manager
`Warehouse` says how many units of a product are where, and `Products` how large a unit is.

For each warehouse, find how much space all its units take together: width, length and height multiplied for each unit.
# the-most-frequently-ordered-products-for-each-customer
Nobody orders the same product twice on a day.

For each customer with at least one order, find the products that they ordered most often. There can be several.
# sellers-with-no-sales
Each order was sold by a seller on a day.

Find the names of all sellers who sold nothing in 2020. Sort by `seller_name`.
# find-the-missing-ids
Find all numbers from 1 to the largest `customer_id` that no customer has, as `ids`. The largest one is at most 100. Sort by `ids`.
# all-valid-triplets-that-can-represent-a-country
Three schools each have a table of their students. Within a school, all names are different.

Each school sends one student. Find all groups of three in which no two have the same name or the same id. Return their names, with the one from `SchoolA` as `member_A`, and so on.
# hopper-company-queries-i
A company offers rides. `Drivers` says when each driver joined, `Rides` when somebody asked for a ride, and `AcceptedRides` which of these a driver took.

For each month of 2020, find how many drivers there were at its end, and how many rides that were asked for in it were accepted. Return a row for each month from 1 to 12, sorted by `month`.
# hopper-company-queries-ii
A company offers rides. `Drivers` says when each driver joined, `Rides` when somebody asked for a ride, and `AcceptedRides` which of these a driver took.

For each month of 2020, find the percentage of drivers who took at least one ride that was asked for in it, among all who had joined by its end. Round it to 2 decimals. Without any drivers, it is 0. Return a row for each month from 1 to 12, sorted by `month`.
# hopper-company-queries-iii
A company offers rides. `Drivers` says when each driver joined, `Rides` when somebody asked for a ride, and `AcceptedRides` which of these a driver took.

Look at three months in a row, in 2020: January to March, February to April, and so on until October to December. For each, add the distances of all accepted rides that were asked for in these months, and divide by 3. Do the same with the durations. Round both to 2 decimals. `month` is the number of the first of the three. Sort by it.
