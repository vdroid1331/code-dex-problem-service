# A Case: Fewer Mistakes With Medicine
hard | Forward Deployed, Decomposition
A large hospital wants to use AI so that fewer mistakes happen with medicine. They ask you: "How would you begin?"

Write down how you take this apart: what you ask, which parts you see, what you do first, and what could go wrong.
* Asks where the mistakes happen: when prescribing, when preparing, or when giving it to the patient
* Asks how mistakes are counted today, and says what success would be, with a number
* Names those who decide or can stop it: doctors, nurses, pharmacy, data protection, and who runs the patient records
* Takes the problem apart into pieces that don't overlap, and chooses one with a reason
* Starts with something small that warns or proposes, while a person decides
* Mentions that too many warnings are ignored, and how to notice it
* Says what happens if the system is wrong or switched off
> **First ask.** What counts as a mistake, and who writes it down? Wrong dose, wrong patient, wrong time, or two medicines that don't go together? If mistakes are only reported voluntarily, more reports after the start could even be a good sign.
> **Take it apart.** The way of a medicine has steps: prescribe, check, prepare, give, observe. For each, ask how many mistakes happen there, how bad they are, and whether the data exists. Suppose that most of the serious ones are wrong doses for patients with weak kidneys. Then this is the first piece.
> **Begin small.** One ward, one kind of mistake, a rule with the latest blood values: no large model is needed for it. For four weeks it only writes down what it would have said, and two pharmacists judge it. Then it warns on the screen on which the dose is entered anyway.
> **What can go wrong.** If nine of ten warnings are useless, people click them away, including the tenth. So count how often a warning changes something. Old blood values are dangerous as well, so show their date. And without the system, everything must work as before.

# A Case: The Dispatchers Ignore It
medium | Forward Deployed, Adoption, Decomposition
A logistics company has had your system for planning routes for six months. Only 30% of the routes are planned with it, and the rest by hand as before. The director is disappointed, and wants to hear from you what happens now.

Write down how you find out the reason, and what you would do.
* Doesn't begin with a solution or a new feature
* Looks at numbers first: who uses it, who doesn't, since when, and for which routes
* Talks with dispatchers and watches them at work, including some who avoid it
* Has several possible reasons: wrong routes, clumsy to use, no trust, no benefit for the user, or fear for the job
* Says how to tell these reasons apart
* Tells the director a next step with a date and a number
* Says what would be the sign that the project should be changed or ended
> **The numbers.** 30% of all routes can mean two things: one branch uses it for everything, and two don't at all, or everybody uses it for the easy ones. Look also at routes that were planned with it and then changed by hand: what was changed?
> **The people.** Half a day each with two who use it and three who don't. "Show me how you plan tomorrow." Perhaps you see that the system doesn't know which driver has the key for which yard. Then they aren't stubborn, but right.
> **Possible reasons**, and how you recognize them. Wrong routes: many changes of the same kind. Clumsy: it's started and then left. No trust: nobody can see why it chose a route. No benefit: the director has better reports, and the dispatcher more work.
> **To the director:** "In two weeks, you'll get the three main reasons, with numbers, and the first one repaired in one branch. We'll measure it by routes that go out unchanged." And be honest: if the routes by hand are just as good, the system may only pay off for the night planning.

# A Case: Forty Percent Fewer Tickets in Two Weeks
medium | Forward Deployed, Scoping, AI Engineering
A startup with 50 people wants 40% fewer support tickets with the help of AI. They have 2,000 old tickets in a CSV file. The CEO wants to see a demo in two weeks.

Write down your plan for the two weeks, and what you tell the CEO about the 40%.
* Reads a good number of the tickets before choosing a technology
* Groups the tickets and counts them, to see which groups can be solved at all
* Chooses one or two groups for the demo, and says what is left out
* Keeps some tickets aside, to test with them
* Promises no 40%, but says how it will be measured
* Plans the way to a person if the system doesn't know the answer
* Mentions personal data in the tickets
* Has something to show after a few days, and not only at the end
> **Days 1 and 2: read.** 150 tickets by hand, sorted into groups. Perhaps 35% ask where their money is, 20% about the login, 15% for a receipt, and the rest is a mixture. First remove names and account numbers, or work where the tickets already are.
> **Day 3: decide together.** "Where is my money" needs a look into their system, not a clever text. Receipts could be a button, with no AI at all. For the demo: answers to login questions from the help pages, and the status of a payment from a test system.
> **Days 4 to 9: build.** A simple way through everything, with 100 tickets kept aside that nobody looks at while building. Show it to the support team on day 6. They know which answers would cause trouble.
> **The 40%.** "Of the 100 tickets we kept aside, 55 belong to the two groups, and 41 of those get a right answer. So 41% is the most that is possible, and some customers will still want a person. I expect 20 to 30%, and we'll know after four weeks with a tenth of all customers." It's less than they hoped for, and it can be believed.

# A Case: The Cold Chain
hard | Forward Deployed, Decomposition
A national company for refrigerated goods loses 6% of them because they spoil on the way. "Go", says the interviewer, and nothing else.

Write down how you take it apart, which data you would like to have, and what you would begin with.
* Asks what 6% means: of the weight or the value, for which goods, and who pays for it
* Follows the goods: field or factory, storage, loading, driving, unloading, shop
* Separates the causes, such as broken cooling, open doors, delays, or goods that were already bad
* Names data that probably exists, and its weaknesses
* Chooses the first step by its value and how soon it can be tried
* Thinks of the people who have to act: drivers, warehouse, shops
* Calculates roughly whether it's worth it
> **Ask.** 6% on average can be 1% for cheese and 20% for berries. And who notices it? If the shop reports it, the cause was perhaps three stations before.
> **Take it apart.** Spoiled = too warm for too long, or too old at the start. Too warm: the machine is broken, the door is open, the goods weren't cold when they were loaded, or there is a gap between truck and storage. Too old: waiting in the warehouse, or the wrong box first.
> **Data.** Sensors in the trucks, probably with gaps and different units; times of loading; complaints with photos. Put them together for one kind of goods and four weeks, by hand if necessary. Suppose that it shows 60% of the loss with waiting at the ramp on hot days.
> **Begin.** Then the first step isn't a model that predicts failures, but a message: "Box 12 has been outside for 20 minutes." Try it at two warehouses. With 50 million a year in berries and 20% loss, one point less is half a million. Predicting broken machines is the second step, and it needs a year of data.

# A Case: Three Banks, One Fraud Team
hard | Forward Deployed, Data Quality, Decomposition
A bank has bought two others. Each of the three has its own system against fraud, with its own rules, customers and case numbers. The new boss wants "one view of everything" in three months.

Write down how you proceed, and what you can promise for the three months.
* Asks what the boss wants to decide or do with the one view
* Asks how each of the three teams works, and what differs
* Proposes one small view for all, before replacing any system
* Explains how the same customer is found in three systems, and what happens if it's unsure
* Keeps the source and the original number of each case
* Names law and security: who may see the data of whom
* Says clearly what won't be done in three months
> **What for?** Perhaps the boss wants to know whether the same people attack all three banks. Or how many people the team needs. The first needs matched customers, the second only three numbers a day.
> **The first month.** Sit with each team for two days. Agree on a small common record: case, customer, amount, kind, status, and where it's from. "Closed" means "checked" in one bank, and "older than 90 days" in the next. This list of meanings is the real work.
> **Matching customers.** Exact matches by tax number first, then by name and date of birth, with a person who looks at the unsure ones. Never merge the originals. Two customers wrongly made one is worse here than one that stays two.
> **The promise.** In three months: one list with all new cases, read only, updated each night, with a link to the old system. Not: one system, common rules, or the history. And from the first week on, the lawyers are in it, as two of the banks may not be allowed to share yet.

# A Case: Cooking Without Seeing Well
medium | Forward Deployed, Discovery, Decomposition
Design something that helps old people who don't see well to cook at home.

It has nothing to do with software at first, and this is the point. Write down how you think about it.
* Begins with the people: who they are, what they can still see, and whether they live alone
* Goes through cooking step by step, and finds where it gets hard or dangerous
* Chooses one or two steps, by danger and frequency
* Considers solutions without any software
* Thinks of hands that are wet, hearing that is weak, and no wish to use an app
* Says how to try it out with a few people soon
* Says how one would notice that it helps
> **Who?** Seeing badly can mean blurred, without contrast, or only at the edge. Most have cooked for fifty years, so they don't need recipes. They want to go on doing what they can.
> **The steps.** Find things, read the package, measure, cut, set the stove, notice when it's done, and switch it off. The dangerous ones are the stove and the knife. The annoying ones are reading and measuring.
> **Ideas, cheap ones first.** Raised dots on the stove at "off" and "medium", a cutting board that is black on one side and white on the other, cups in different sizes instead of a scale. Then devices: a stove that switches itself off. Only then a speaker that reads a package when it's held in front of it.
> **Try it.** Cook with five people in their own kitchens, and say little. In the next week, bring the dots and the board, and come again after two weeks. Are they still there? If somebody cooks warm meals more often than before, it helps. With the speaker, you only begin when you have seen that reading is what stops them.

# A Case: We Don't Trust the Dashboard
medium | Forward Deployed, Data Quality, Communication
You have built a dashboard with the daily sales. After a month, the head of operations says: "We don't trust it", and the team calculates everything in Excel again.

Write down what you do in the next days.
* Asks for a concrete number that seemed wrong, and doesn't defend the dashboard
* Compares this one number with theirs, down to single rows
* Expects that definitions differ, and that both may be right
* Repairs or explains the difference, and shows it to those who noticed it
* Shows on the dashboard what a number means, and how old it is
* Adds a regular check against a source they trust
* Agrees with them when the Excel file can go
> **Ask for one example.** "Last Tuesday, you have 41,200, and we have 39,800." It's the best thing that can happen, as it can be solved. With "in general it's wrong", look together at yesterday.
> **Go down to the rows.** Both lists next to each other, by order number. Perhaps the 1,400 are orders that were cancelled later in the day. The dashboard counts them on the day of the order, and Excel doesn't. Nobody has made a mistake, and nobody has ever decided it.
> **Let them decide**, and write the definition next to the number: "Without cancelled orders, as of 6:00 today." Much distrust comes from numbers that change without an explanation.
> **Win back the trust.** Each morning, a check compares the sum with the cash system, and shows a green or red mark. For two weeks, they calculate both. If all ten days match, the Excel file goes, and they say so to the others, not you.

# A Case: The Map of Emergency Calls
hard | Forward Deployed, Decomposition
A city wants ambulances to arrive faster. There are data on the calls, the traffic, and the positions of the ambulances. You have 45 minutes with the interviewer.

Write down how you take the problem apart, and what you would build first.
* Asks from when to when the time is measured, and what the goal is
* Divides the time into parts, such as answering, deciding, leaving, driving and finding the patient
* Wants to see how long each part takes before choosing one
* Looks at the slowest cases, and not only at the average
* Proposes a first step that is small and can be tested without danger
* Names people and rules: dispatchers, drivers, and what may not be automated
* Thinks of unfair effects, such as districts that wait longer afterwards
> **What does "faster" mean?** From the ring of the phone to the patient, or only the driving? Perhaps the goal is eight minutes in 90% of serious cases, and today it's 78%. The average hides this.
> **The parts.** Answering, understanding where and what, choosing a car, leaving, driving, and finding the door. Suppose that the data says: 25 seconds, 45, 20, 45, 165, and 120, so seven minutes on average. Everybody thinks of traffic, but two minutes to find the right entrance are a surprise.
> **Options by value and risk.** Better places to wait for free cars: old calls can show what it would have brought, with no danger. The exact position from the caller's phone: quick to do. Routes by traffic: many cars have it already.
> **First:** a simulation of last year with other waiting places. Then a proposal on the dispatcher's screen, which they can ignore, in one district and for a month. And check each district by itself: if the center gains two minutes and the edge loses four, this is a decision of the city, and not of your program.

# A Case: The Agent Paid Twice
hard | Forward Deployed, Incidents, AI Engineering
At 9:10, a customer calls: your agent, which pays refunds, has paid some people twice since this morning. Yesterday evening, there was a release with longer waiting times and new retries.

Write down what you do in the next hour, what you do today, and what changes afterwards.
* Stops the payments first, and says how
* Keeps the logs and data that are needed for the search
* Finds out how many people and how much money are affected
* Tells the customer what is known, what isn't, and when they will hear more
* Has an idea of the cause that fits the release: a timeout after the payment, and then a retry
* Repairs it with a key for each refund, so that a repetition pays nothing
* Plans what happens with the money that was paid twice, together with the customer
* Adds a check that would have noticed it within minutes
> **The first ten minutes.** Switch off the tool for payments, and not the whole agent, so that questions are still answered. Go back to yesterday's release. Write to the customer: "Payments have been stopped since 9:16. We're counting how many are affected, and will write again at 9:45."
> **Until ten.** All payments since the release, grouped by refund: which have more than one? 23 people, 1,840 dollars. In the logs, the first call ended with a timeout after 30 seconds, and the retry paid again. The bank had already done the first one.
> **Today.** Each refund gets one key, made from its number and not from the call. It's sent with each try, and the database accepts it only once. After a timeout, first ask the bank what happened. A test does exactly this: it pays, loses the answer, and tries again.
> **With the customer.** They decide whether the money is asked back or is a gift. For 1,840 dollars, perhaps the second. Give them the list and a text that they can send.
> **Afterwards.** An alarm if a refund has two payments, a limit for each day, and releases that first go to 5%. The report doesn't say who wrote the retry, but why a retry could pay twice at all.

# A Case: A Room Without Internet
hard | Forward Deployed, Deployment, Security
A ministry wants your assistant, which answers questions about its documents. It has to run in a network without any connection to the outside. You have only ever run your product in the cloud.

Write down what you clarify, what has to change, and how updates will work.
* Asks what the network allows: machines, graphics cards, systems, and who administers them
* Lists what the product loads or sends to the outside today
* Replaces the model in the cloud by one that runs there, and tests it again with their questions
* Brings everything in one package with versions and checksums, also for an update
* Explains how errors are found without seeing their data
* Practices the installation in a similar network beforehand
* Trains somebody there to run it, and to go back to the old version
* Names the time for approvals, and who gives them
> **Clarify.** Which machines, is there a graphics card, how do files get in, who checks them, and how long does this take? Perhaps every file goes through a scan that takes two weeks. Then the plan follows from this number.
> **What goes outside?** The model, the login, errors that are sent to a service, packages, fonts, the check of the license. Start the product with the network switched off and see what breaks. It's the fastest list.
> **Another model** means another quality. Take 100 of their questions, with answers from their experts, and compare before you promise anything. Perhaps the smaller model is fine for finding the right page, and weak with tables.
> **One package**: images, model, scripts, a list with checksums, and a guide that somebody else can follow. Two people who don't know it install it in a closed room with you outside. An update is the same package, tried first on a second machine, and the old one stays ready.
> **When something breaks**, you see nothing. So the system writes a report without contents: versions, times, kinds of errors. Somebody there reads it before it leaves the building. Plan calls instead of remote access, and one trained person with a deputy.

# A Case: They Ask for Everything
medium | Forward Deployed, Scoping, Communication
In the first workshop, a customer writes 34 wishes on the wall. All are marked as "very important". You have two engineers and eight weeks.

Write down how you get from 34 wishes to a plan that everybody supports.
* Asks for the problem behind the wishes, and finds some that belong together
* Finds a fair way to compare them, such as value against effort
* Gives rough effort, and says how certain it is
* Lets the customer choose, within a clear limit
* Keeps the riskiest question early in the plan
* Writes down what isn't included, and what happens with it
* Plans time for access, tests, training and surprises
* Agrees on how changes are handled later
> **Group them.** Of 34, perhaps nine are about the same thing: "I don't know where my order is." Others are ideas for solutions. For each group, one sentence: who can't do what today?
> **Compare.** "If you only got one of these, what would change on the next day?" Each of the five departments gets ten points to give away. Next to it you write the effort: days, weeks, or unknown. Unknown is a valid answer, and means two days of looking first.
> **Show the limit.** Two people, eight weeks: 80 days on paper. Without holidays, access, tests and training, 45 remain. Put the cards on a line until the 45 are used up, and let *them* move the cards. It's no longer you who says no.
> **The plan.** In week one, try the connection to the old system, as half of the cards depend on it. Something can be used after week four. Below the line is a list named "later", with a date on which you look at it together. For a new wish, another card of the same size moves down.

# A Case: It Gets Worse Every Week
medium | Forward Deployed, Debugging, AI Engineering
Your assistant for an insurance company was praised at the start. Now, two months later, they say: "It's getting worse every week." You haven't released anything since then.

Write down how you investigate this, and how you keep it from happening again.
* Takes the complaint seriously, and asks for concrete examples
* Checks with numbers whether it's really getting worse, and since when
* Lists what can change without a release: model, documents, questions, users, or systems around it
* Runs the tests from the start again, and compares
* Looks at real conversations, and groups the mistakes
* Repairs the largest group first, and adds these cases to the tests
* Reports back with numbers
* Sets up something that will notice it earlier next time
> **Examples first.** Ask for ten bad answers with the time. Take also 100 random conversations each from the first and the last week, and judge them without knowing which is which. Suppose that it's 88 good ones then, and 71 now. So they're right.
> **What has changed?** The model, if only its name without a version is used. The documents: new rates came in May, and the old ones are still there. The questions: in the beginning, only the ten people of the pilot asked, and now everybody does. Or the search is slower and gets cut off.
> **Narrow it down.** The 60 tests from the start still give the same result, so it isn't the model. Of the 29 bad ones, 19 quote the old rates. That's the cause.
> **Repair and report.** Old versions are marked and left out of the search, and the 19 questions become tests. "Of 100 answers, 71 were good last week, and 87 are now. Nine of the remaining ones are about car insurance, for which we have no documents. Can you give us these?"
> **Next time.** The tests run each night, 50 real answers are judged each week, and somebody at the customer is responsible for each document and its date. "Nothing has been released" doesn't mean that nothing has changed.
