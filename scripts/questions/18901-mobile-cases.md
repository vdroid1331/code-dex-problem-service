# A Case: It Only Crashes on Old Phones
medium | Mobile Development, Performance, Debugging
Since the last release, your shop's Android app crashes for 2% of the users. Nearly all of them have phones with 2 or 3 GB of memory, and it happens on the page with the product photos. On the phones of the team, everything works.

Write down how you find the cause, what you do for users in the meantime, and how you prevent it in the future.
* Stops the rollout or turns the change off before looking for the cause
* Looks at the crash reports: which error, which version, which devices, and what happened before
* Suspects memory, and can say why: size of pictures in pixels, and not of the files
* Reproduces it on a slow device or an emulator with little memory
* Names a repair: smaller pictures, a cache with a limit, no references to closed screens
* Checks the repair with numbers, and not only by looking
* Proposes how to notice it earlier next time
> **First the users.** Stop the staged rollout. If the new gallery has a switch on the server, turn it off. In a store, there's no quick way back, so this switch is worth a lot.
> **Then the reports.** `OutOfMemoryError` in the code for pictures, only since this version, and after several products in a row. What has changed? Perhaps the photos now come in full size: 4,000 × 3,000 × 4 bytes are 48 MB for each.
> **Reproduce it.** An emulator with 2 GB, open ten products one after the other, and watch the memory. If it goes up and never down, something holds the closed pages as well. LeakCanary shows who.
> **Repair and prove it.** Load pictures in the size in which they're shown, limit the cache to a part of the memory, and empty it if the system asks for this. Measure the same ten products again. Then 1%, 10%, 100%.
> **Next time.** One weak phone in the team, a test that fails if memory grows over a limit, and an alarm for crashes *by device class*: an average hides 2%.

# A Case: An App for the Basement
hard | Mobile Development, Offline, Architecture
Technicians check elevators, often in basements without a connection. They fill in a checklist with 60 points, and take up to 20 photos. Today they use paper. Your task is an app for their phones, and the office should see the results on the same day.

Write down how the app works without a connection, how the data gets to the office, and what can go wrong.
* Keeps everything in a local database first, and the screen reads only from it
* Loads what is needed for the day while there is still a connection
* Has a queue for what has to be sent, which survives a restart of the app or the phone
* Sends the small data first, and photos separately, smaller and with the possibility to continue
* Gives each inspection an id on the device, so that sending twice does no harm
* Shows the technician what is sent, and what is still waiting
* Says what happens if the office has changed the same inspection
* Mentions a lost or broken phone, and how the data on it is protected
> **Before the basement.** In the morning, the app loads the jobs of the day with checklists and the last report. The screen always shows the local database, so there is no special "offline mode" that nobody has tested.
> **During the work.** Each tick is saved at once. Photos are files, made smaller to about 300 KB, and the database only has their names.
> **The queue.** "Finished" puts the inspection into the queue, with an id that was made on the device. With a connection, the checklist goes first (some KB), so the office sees it within minutes. Photos follow one by one, and may wait for Wi-Fi. The server recognizes ids it already knows.
> **Show it honestly.** "3 sent, 1 waiting, 12 photos left". Without this, technicians will keep a paper copy as well, and rightly so.
> **Conflicts.** An inspection belongs to one technician until it's sent. If the office has given it to somebody else in between, keep both, and let a person decide. Never throw one away quietly.
> **Security.** Encrypted storage, a screen lock, and the possibility to remove the data from afar. Whatever hasn't been sent is lost with the phone, so the app should warn if something has been waiting for more than a day.

# A Case: Three Seconds to the First Screen
medium | Mobile Development, Performance
Your news app needs 3.2 seconds from the tap until the first article can be read. The competitor needs 1.1. Your boss wants "under 1.5 by the end of the quarter".

Write down how you measure it, where you expect the time to be, and in which order you do what.
* Says exactly what is measured: cold start, until something useful can be read, on which devices
* Uses numbers from real users, as well as a trace on one device
* Takes the time apart into phases: process, libraries, first screen, network, pictures
* Moves what isn't needed at once out of the start
* Shows saved articles first, and loads new ones behind them
* Goes by how much each step saves, and not by how interesting it is
* Protects the result, for example with a test that measures each build
> **Measure.** Cold start, median and the slowest 10%, by device class. "Until it can be read" is what counts. An empty frame after 0.5 seconds looks good in a report, and helps nobody.
> **Take it apart.** Suppose a trace shows: 0.4 s process, 1.1 s for nine libraries, 0.3 s first screen, 1.2 s for the request, 0.2 s drawing. Two of these are almost three quarters.
> **The request (1.2 s).** Show the articles of the last visit from the local database, and load new ones quietly. This is the largest win, and it also works without a connection.
> **The libraries (1.1 s).** Ask for each: does the first screen need it? Crash reports, yes. Ads, maps and analytics, later. That leaves perhaps 0.3 s.
> **The rest.** Baseline profiles on Android, fewer nested layouts, smaller preview pictures. Together perhaps 0.2 s.
> **Keep it.** Libraries come back. A benchmark in each build, which fails if it gets slower than 1.5 s, costs a day, and saves the next quarter.

# A Case: Ratings Went From 4.6 to 2.1
easy | Mobile Development, Releases
On Friday evening, version 5.0 with a new design came out for everybody at once. On Monday, there are 900 reviews with one star: "I can't find my tickets", "logged out again and again", "give me the old one back".

Write down what you do on Monday, and what you change about releases.
* Sorts the reviews into groups, and counts them, before repairing anything
* Tells a bug (logged out) from a matter of design (can't find the tickets)
* Does first what helps users today: a switch, a repair, or the old way to the tickets
* Answers the reviews, without excuses
* Knows that there is no simple way back in a store, and that a new version needs a review
* Changes the way of releasing: in steps, with switches, and not on a Friday evening
* Would have tested the new design with a few users before
> **Read and count.** Suppose 500 of the 900 are about being logged out, 300 about tickets, and 100 don't like change. The first is a bug and comes first. The second is a mistake in the design, and not the users'.
> **Today.** Perhaps the new version reads the token from another place. Write a small repair, test the update *from 4.9*, which was probably never tested, and ask the store for a quick review. If the new navigation has a switch on the server, show "My tickets" on the first page again at once.
> **Answer.** "You're right, this is our mistake. Version 5.0.1 repairs it, and is out since this morning." Many change their rating after that.
> **From now on.** 1%, 10%, 50%, 100%, with a day in between, and numbers at which it stops. Large changes behind a switch. Releases on Tuesdays. And for a new design: five ticket buyers who are asked to find their tickets, before anybody writes code.

# A Case: The Chat That Loses Messages
hard | Mobile Development, Offline, Debugging
In your chat app, messages are sometimes missing. It is rare, about one in 5,000. Users say: "I have sent it, it had a tick, and she never got it." The server team says that its log has no such message.

Write down where the message could be lost, and how you find out.
* Follows the way of a message from one phone to the other, step by step
* Asks what exactly the tick means: saved on the phone, or confirmed by the server
* Gives each message an id on the phone that appears in all logs
* Thinks of the app being ended between sending and answer
* Thinks of errors that are swallowed, such as an answer with 400 that removes the message from the queue
* Has a way to compare both sides, such as a number for each message of a chat
* Repairs the meaning of the tick, and not only the one bug
> **The way.** Typed → saved on the phone → request → server saves → server tells the other phone → this one saves it → it's shown. It can be lost at each arrow.
> **The tick.** If it appears as soon as the request *begins*, it promises too much. One tick should mean "the server has confirmed it", and before that, there is a clock.
> **Find it.** An id for each message, made on the phone, in the logs of phone and server. Then ask the other way round: which ids had a tick, and never reached the server? Group them by app version, network and what happened just before.
> **Suspects.** The queue lives only in memory, and the system ended the app in the background. Or the message is removed from the queue *before* the answer. Or the server answers 401 as the login has expired, and the app treats each answer as a success. The last one would explain why the server has no message in its log.
> **Repair.** The queue is in the database, and an entry goes only after a clear yes. Numbers for each chat let the receiver notice a gap (17, 18, 20), and ask for the missing one. Then the app repairs itself, also for bugs that nobody has found yet.

# A Case: Should We Write It Twice?
medium | Mobile Development, Architecture
A company with a web shop wants an app for Android and iOS. The team has four web developers who know React, and nobody has ever built an app. The budget is for half a year. The head asks you: "Two native apps, one shared, or is our website enough?"

Write down which questions you ask, what you recommend, and what would change your mind.
* Asks what the app should do that the website can't
* Compares at least three ways, with advantages and disadvantages for this team
* Takes into account what the team knows, the time, and who maintains it in two years
* Gives a clear recommendation, and not only a list
* Names the risks of the recommendation, and how to reduce them
* Says what would lead to another decision
* Proposes a small first step that shows whether it works
> **Ask first.** What is an app for? "Everybody has one" is no reason. "Customers order the same things each week, in the shop, with a bad connection, and we want to tell them about their delivery" is one.
> **The ways.** *The website, made better for phones:* cheap, and today also with push messages, but less good offline. *React Native:* the team knows React, one code, and a good result for lists and forms. *Two native apps:* the best result, and for four web developers in half a year twice something they have never done.
> **Recommendation.** React Native, as it's a shop: lists, pictures, a cart, and payment. The logic for prices stays on the server, so it isn't there three times.
> **Risks.** The stores have rules, reviews, and certificates that nobody knows yet. So hire somebody for a day a week who has done it, and bring an almost empty app into both stores in month one.
> **What would change it.** If scanning codes with the camera for hours is the core, or a watch, rather go native. If nobody can say what the app is for, improve the website, and look again in half a year.

# A Case: Where Is My Package?
medium | Mobile Development, Background Work, Permissions
Drivers of a delivery service have an app, and customers should see on a map where their package is. The first version asked for the location every second. The battery was empty by noon, and some drivers have taken the permission away again.

Write down how you would build it, what you tell the drivers, and how precise it has to be.
* Asks how precise and how recent the position has to be for the customer
* Reduces the location requests, and says by what: distance, time, or speed
* Collects positions, and sends several at once
* Handles times without a connection
* Uses what the systems provide for this, such as a visible notification during work
* Takes the location only during a delivery, and says so to the drivers
* Thinks about what customers may see, such as not the whole route or the driver's home
* Measures the use of the battery on a real day
> **What is needed?** "Three stops before you" and a point that moves every 30 seconds are enough. Nobody needs meters.
> **Less often.** A new position after 100 meters or 30 seconds, and none while standing still. Near the customer, more often. Without GPS, positions from cell towers and Wi-Fi are good enough between towns.
> **Send together.** Every 30 seconds to a minute, one request with all positions. In a tunnel, they wait on the phone, each with its time.
> **The system.** On Android, a service with a visible notification: "Delivery is running". On iOS, location in the background with the blue sign. Both are honest, and both are required by the systems.
> **The drivers.** From the start of the tour to its end, and never in between or after. They can see when it's on. Talk to them, and the works council, *before* building it. What they don't trust, they turn off.
> **The customer** sees the van only when they are next, and never earlier stops.
> **Check it.** A phone at the beginning of a shift with 100% should have at least 40% after eight hours. If not, look at where it goes, and change that.

# A Case: The Form With Forty Fields
easy | Mobile Development, Accessibility, Architecture
An insurance company brings its form for accidents into the app, with the same forty fields as on paper. Only 12% of those who begin also finish it. Most of them stop after the first page.

Write down what you would change, and how you find out what helps.
* Looks at where people stop, field by field
* Asks for each field whether it is needed now, or known already
* Uses what a phone can do: camera, location, date picker, the right keyboard
* Splits it into small steps, and shows how many are left
* Saves everything at once, so that somebody can go on later
* Says what is wrong right at the field, in plain words
* Thinks of people who stand at the road after an accident, and of large letters and screen readers
* Changes one thing after the other, and measures it
> **Who uses it?** Somebody who stands at the road, nervous, perhaps in the rain, with one hand free. Forty fields are the wrong question.
> **Leave out.** Name, contract and car are known after the login. Place and time come from the phone. The other car's plate is a photo. Of forty fields, perhaps nine are left, and the rest can be asked by phone the next day.
> **Steps.** "Is anybody hurt?" first, with the number for emergencies. Then photos, what happened, who else was there. One question for each page, and "2 of 5" above it.
> **Never lose anything.** Each answer is saved at once, and a message in the evening reminds them: "Your report is almost done".
> **Errors** appear at the field, when somebody leaves it, and say what to do: "The plate is missing, you find it at the back of the car". Not in red alone, and read aloud by the screen reader.
> **Measure it.** How many finish, how long it takes, and how often somebody has to ask again. Change the largest first, and watch ten people with it. They show more than the numbers.
