# A Case: Review This Pull Request
medium | Software Engineering, Code Review
A colleague in their second month asks for your review. It's called "Add coupons", and there are no tests. This is the important part:

```python
def apply_coupon(order_id, code):
    order = db.query(f"SELECT * FROM orders WHERE id = {order_id}")
    coupon = db.query(f"SELECT * FROM coupons WHERE code = '{code}'")
    if coupon.used < coupon.max_uses:
        order.total = order.total - order.total * coupon.percent / 100
        db.update("coupons", coupon.id, used=coupon.used + 1)
        db.update("orders", order.id, total=order.total)
    return order.total
```

Write your review as the colleague would get it: what has to change before it's merged and why, what is only a proposal, and what you say first.
* Begins with something that is good or a question about the goal, and is about the code and not the person
* Finds the SQL injection through the code of the coupon, and shows how it's done right
* Finds that two requests at the same time can use the coupon more often than allowed
* Finds that the same coupon can be applied twice to one order, or to an order of somebody else
* Asks what happens with a code that doesn't exist, or has expired
* Mentions a transaction, as the coupon can count as used without the order being changed
* Says which tests are missing, with two or three examples
* Separates what is necessary from what is taste
> **First:** "Nice that all of it is in one function, that makes it easy to follow. I have four points that should change before we merge, and two ideas. Shall we look at the one about concurrency together?"
> **Has to change.** (1) `code` comes from the user and goes directly into the SQL, so `' OR '1'='1` would be a valid coupon. With `WHERE code = ?`, the database gets the value separately. (2) Two people can use the last coupon at the same time, as both read `used` before one of them writes. One statement does both: `UPDATE coupons SET used = used + 1 WHERE id = ? AND used < max_uses`, and it only counts if a row was changed. (3) Nothing stops me from calling it ten times for the same order, or for the order of somebody else. Save the coupon in the order, and check who it belongs to. (4) Without a transaction, a crash between the two updates costs the customer the coupon.
> **Cases:** an unknown code is an exception today, and a page with "500". What about expired ones, and about amounts that aren't a whole number of cents?
> **Tests I would like to see:** an unknown code, a used-up one, and the same one twice for one order.
> **Only ideas:** keep the original total and the discount separately, so that an invoice can show both. And the name `percent_off` would say which direction it goes.
> Eight points at once are a lot in the second month. So the two most important ones are at the top, and the offer to do it together is worth more than the list.

# A Case: The Number on the Dashboard Is Wrong
medium | Software Engineering, Debugging
The dashboard says that there were 1,204 orders yesterday. The accounting team counts 1,187. It was right until last week, and nobody has changed the dashboard. Your manager asks you to find out why.

Write down how you go about it, step by step: what you ask, what you look at, which causes you suspect and how you would rule each one out.
* Asks first what both numbers count: which day in which time zone, and whether canceled orders are included
* Compares the lists of orders, and looks at the 17 that are only in one of them
* Looks for what the 17 have in common, before reading code
* Asks what has changed since last week, also in other systems
* Names several causes, each with a way to check it
* Changes only one thing at a time, and writes down what was ruled out
* Says how the repair is checked, also for the days in between
* Tells the people concerned in the meantime which number is right
> **What is counted?** "Yesterday" in UTC and in India are different days, and "order" can mean paid, or only made. Ten minutes with both teams save a day.
> **Get the 17.** Don't compare two sums, compare two lists of order numbers. Then look at the ones that are only in the dashboard: same country? same hour? same kind of payment? If all are between 0:00 and 5:30, it's the time zone. If each number is there twice, it's a join.
> **What has changed?** The dashboard hasn't, so what it reads has. Look at the releases, migrations and settings since the last right day. Perhaps there's a second payment provider, and orders with two attempts to pay now have two rows.
> **Check the guess:** it has to explain all 17, and why it began last week. Count the orders with two payments: 17? Then it's found. If it only explains 15, go on.
> **Repair it** with a `COUNT(DISTINCT order_id)` or a better join, write a test with an order that was paid at the second attempt, and calculate all days since the change again.
> **Say it early:** "Accounting is right. We are looking for 17 that were counted too often. Please don't use the dashboard for decisions today." An honest sentence in the first hour is better than a perfect report in the evening.

# A Case: Nobody Understands This Function
medium | Software Engineering, Clean Code, Testing
You have to add a new kind of customer to `calculatePrice`. The function has 400 lines, eleven parameters, no tests, and the person who wrote it has left. It works, and each order goes through it.

Write down how you make the change without breaking anything, and how much of the function you improve along the way.
* Doesn't rewrite it at once, and can say why
* First writes tests that pin down what it does today, mistakes included
* Gets cases for them from real orders
* Takes small steps with a commit for each, and separates rebuilding from changing the behavior
* Changes only the part that is needed for the new kind of customer
* Proposes a safe way into production, such as calculating both ways and comparing
* Talks with the team about what is found, such as behavior that looks wrong
> **Why not rewrite it?** 400 lines contain rules that nobody has written down elsewhere: "customers from before 2019 pay no shipping". A rewrite forgets half of them, and one finds out through the invoices.
> **Pin it down.** Take 500 real orders of the last months without names, run them through the function, and save the results. This is a *characterization test*: it doesn't say what is right, only what is. Look at the coverage to find the branches that none of them reaches, and add cases.
> **Small steps.** Pull out one part with a name, such as `shippingFor(customer, weight)`, run the 500, commit. Only rebuild where the new kind of customer belongs. After that, it's one small change, with tests of its own.
> **If I find something odd**, such as a discount that is applied twice, I don't repair it quietly. Somebody has perhaps relied on it. It gets a ticket and a question to the people who know the prices.
> **Into production:** for some days, calculate with the old and the new version, charge the old one, and log each difference. If there are none, switch over and delete the old one.
> **How much?** Leave it better than you have found it, but the task was a new kind of customer. Ten lines around it, and not all 400.

# A Case: From a Sentence to a Plan
medium | Software Engineering, Teamwork
"Users should be able to delete their account." This is all that is in the ticket, and your team wants to know by tomorrow how long it takes. The product is a shop with orders, reviews and a newsletter.

Write down your questions, how you divide the work into parts that can each be delivered, and your estimate.
* Asks why it is needed, and until when, for example because of a law
* Asks what has to stay, such as invoices, and what happens to reviews
* Asks whether it can be undone, and for how long
* Thinks of other places: newsletter, payment provider, logs, backups, open orders
* Divides the work into small parts, each of which is useful or can be tested alone
* Gives a range and says what it depends on, and not one number
* Says what could be left out of a first version
> **Questions first.** Is it about the law on privacy? Then there's a deadline, and a duty to tell others who got the data. Invoices have to be kept for years in most countries, so "delete everything" is wrong. Do reviews vanish, or stay as "former customer"? What if an order is on its way?
> **A proposal instead of only questions:** the account is locked at once, and deleted after 14 days. Until then, one can change one's mind. Orders stay without a name where the law allows it, and reviews stay without one.
> **Parts:** (1) a button that asks for the password and creates the request, and support does the rest by hand. This alone fulfills the law. (2) A job that deletes after 14 days, with a log of what was done. (3) The newsletter and the payment provider. (4) The mail before and after. (5) A way back in the 14 days.
> **Estimate:** part 1 in 2 to 3 days, everything in 8 to 15. The largest risk is part 3, as I don't know yet whether the provider has an API for it. Give me half a day for this question, and the range becomes smaller.
> **Not in the first version:** choosing what is deleted, and a file with all data to take along. This is another ticket, and probably the next one somebody asks for.

# A Case: Friday, 17:40
hard | Software Engineering, Operations, Teamwork
You have released a change, and wanted to go home. At 17:40, an alarm says that 30% of the payments fail. Your manager is on a plane, and the colleague who knows the payment code best is on vacation.

Write down what you do in the next hour, what you write to whom, and what happens on Monday.
* First stops the damage, for example by going back, and looks for the cause later
* Checks whether the release is the cause at all, by comparing the times
* Tells others early that there is a problem, and who is working on it
* Gets help, and doesn't feel ashamed of it
* Gives updates at fixed times, also without news
* Checks that it's really over, and with numbers
* Thinks of the customers whose payment has failed or was charged without an order
* Proposes a review without blame, with two or three measures that have an owner
> **17:42.** When did it begin? At 17:31, and the release was at 17:30. That's enough: back to the version before. I don't look for the cause while customers can't pay.
> **17:45**, in the channel for incidents: "30% of the payments have failed since 17:31. Probably our release, I'm rolling back. I'm in charge until somebody else says so. Next message at 18:00." Support can now answer customers.
> **17:50.** The rollback is running. If it doesn't help within five minutes, I call the person on duty, and then the colleague on vacation: once, with a clear question. Nobody would be angry about this.
> **18:00.** "Rolled back at 17:52. Errors are at 0.2% again, as before. I'll watch it until 18:30." Then look at the 20 minutes: who was charged without getting an order? Make a list for support, and send these people a mail.
> **Monday.** Write down the times and what happened, without "X should have". The question is why the system allowed it: no test for this provider, no alarm before 30%, and a release to 100% at once. Measures with a name and a date: a test with the sandbox of the provider, releases first to 5%, an alarm at 2%.
> And about "no releases on a Friday": the better goal is that a release is so small and going back so quick that the day doesn't matter. Until this is true, the rule is a good one.

# A Case: Two Ways to Do It
medium | Software Engineering, Teamwork, Communication
Your team needs to send mails in the background. You want a message queue such as RabbitMQ, which you have used before. Your colleague wants a table in the database that a job reads every few seconds. There are about 2,000 mails a day. You have been discussing it for three days.

Write down how you come to a decision, what you would decide, and how you behave if it isn't yours.
* Describes the proposal of the colleague fairly, with its advantages
* Asks what is needed: how many, how fast, what may be lost
* Notices that 2,000 a day is very little
* Considers what each way costs to run, and not only to build
* Says when the decision should be looked at again
* Limits the time for it, and says who decides if there is no agreement
* Accepts the other decision, and supports it also in front of others
> **Write both down**, one page, and each describes the way of the *other* one. Then you notice what you have missed: my colleague's table needs no new server, and is in the same transaction as the order, so no mail is lost if the program crashes.
> **Look at the numbers.** 2,000 a day is one every 43 seconds. Even with a hundred times as many, a table with an index is bored. Mails may arrive some seconds later. So there is no reason for a queue, apart from the fact that I know it and like it.
> **What I'd decide:** the table. One more system means updates, backups, alarms, and somebody who understands it at three in the morning. Behind a function `sendLater(mail)`, we can exchange it later.
> **When to look again:** with more than 50 mails a second, or if other teams want to listen to the same messages. We write it down with the reasons, so that nobody has to discuss it again in a year without knowing them.
> **If we can't agree:** one hour, and then the person decides who will run it. This decision can be changed within a week, so a quick one is better than a perfect one.
> **And if it's not mine:** I've said what I think, and then I help to make it work. "I told you so" has never repaired anything.

# A Case: Your First Month
easy | Software Engineering, Teamwork
You begin in a new team. There are 300,000 lines of code, some documents that are out of date, and eight colleagues with little time. You'd like to be useful soon.

Write down what you do in the first day, the first week and the first month, and how you learn your way around in the code.
* Gets the program running on the first days, and improves the instructions where they're wrong
* Makes a very small change that goes all the way to the users in the first week
* Follows one thing through the system, such as a click, and doesn't read everything
* Writes questions down, tries for a limited time, and asks them together
* Talks with people about the product and the users, and not only about code
* Reads reviews and old incidents to learn what matters here
* Asks the manager what is expected after one month and after three
> **Day one.** Run the program and the tests. Each step that isn't in the README goes into it. This is the first pull request, and only a new person can write it, as all others have stopped seeing the holes.
> **Week one.** A tiny change that reaches the users: a text, a wrong color. It's not about the change. Afterwards, I know the way: branch, review, tests, release, and whom to ask for which.
> **Reading code.** Not from A to Z. I take one click, such as "pay", and follow it with the debugger from the button to the table, and draw it. Then the next one. `git log` shows which files change often: these are the important ones.
> **Asking.** Half an hour for myself, then ask: "I want to do X, I've tried Y, I think it's Z." I collect small questions for one meeting a day. And I write down the answers where the next one will look.
> **People.** Half an hour with each colleague: what are you working on, what annoys you, what should I know? And an hour with support, where one hears what users really ask.
> **Month one.** One small feature of my own, with help. And an open question to my manager: what would you like to see in three months, and how am I doing so far? Early is cheap, and after half a year it's a surprise.

# A Case: Explain Your Project in Five Minutes
medium | Software Engineering, Communication
"Tell me about a project from your resume." The interviewer is an engineer who doesn't know it. You have about five minutes, and afterwards there will be questions about details.

Choose one of your projects, and write down what you say. Take one that you can explain down to the last line.
* Says in one or two sentences what it is, and for whom, before naming any technology
* Makes clear what was their own part
* Explains one decision with what spoke for and against it
* Describes one real problem, how the cause was found, and what was changed
* Has at least one number, and can say how it was measured
* Says what they'd do differently today
* Ends with something the interviewer can ask about
> **An example, and not a text to learn by heart.** "I've built a site where one can practice coding: you write a solution, it runs on our side, and a second later you know whether it's right. I did it alone, so you can ask me about everything."
> **How it works, in three sentences.** "The page sends the code to a service that stores it and puts a job into a queue. A worker takes it, and runs it in a container without a network, and with a limit for memory and time. The result goes back to the page over a WebSocket."
> **A decision.** "I've put a queue in between. Without it, twenty people at once would start twenty compilers. The price is one more part that can fail, so each job can be run twice without doing harm."
> **A problem.** "Right solutions sometimes got 'wrong answer'. I saved the output of both, and saw that they'd run into the time limit, and the text was cut off. Now time, memory and wrong answers are told apart, and more than a hundred programs with known verdicts check this after each change."
> **What I'd do differently.** "I'd write these test programs on the first day. And I had six services before I needed two."
> Keep it to this. Whoever lists all libraries in five minutes has said nothing that one can ask about. And never claim what you can't explain: the second question always goes deeper.
