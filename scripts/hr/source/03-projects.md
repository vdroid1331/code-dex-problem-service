# The Project You Are Most Proud Of
easy | Projects | tih, hr30, amazon
Q: Tell me about the project you are most proud of.
Why: You choose the topic, so they expect you to know every corner of it. They want to hear what you did yourself, and what you decided.
Good: "An online judge. You send a program, and it says whether it is right. I'm proud of one part: each submission gets exactly one final verdict, whatever breaks. At first, I lost some whenever I restarted a service. I wrote a test that kills the judge in the middle of its work, and it failed for a week. In the end, three things together solved it: the job stays in the queue until it is done, a check every minute looks for lost ones, and the database only takes the first verdict. The test has passed since then. I could show you that code in two minutes."
Weak: "We made an e-commerce website with React and Node. It had a login, a cart and payments."
Avoid:
- Features instead of decisions. Every shop has a cart.
- "We" in every sentence. Say what was yours.
- A project that you can't answer a third question about.
Checklist:
- One sentence that a stranger understands
- What was hard about it
- What you decided, and what else you could have done
- A result that can be checked
- Clear what was yours and what wasn't
=====
# The Hardest Bug You Fixed
medium | Projects | tih
Q: What was the most difficult bug you have fixed?
Why: They look at your method. Did you guess, or did you narrow it down?
Good: "Our tests failed about once a day, always another one. First I made it visible: I let the same tests run two hundred times overnight, and noted the order. The failures only came when two certain tests ran at the same time. Then I halved: I removed half of the code of one of them, and looked whether it still happened. After five rounds I had ten lines left. Both wrote a file with the same name to the temporary folder. The fix was one line. But I also added a check that refuses fixed names there, because three other tests did the same and just hadn't failed yet."
Weak: "There was a bug for days. I tried many things, and suddenly it worked."
Avoid:
- Not knowing why it works now.
- A bug that was only a typing mistake, unless the search was interesting.
- So many details that nobody can follow. Two sentences about the system are enough.
Checklist:
- What the user or the team noticed
- How you made it happen again
- How you narrowed it down, step by step
- The real cause, in one sentence
- What you did so that it doesn't come back
=====
# A Hard Technical Decision
medium | Projects
Q: Tell me about a difficult technical decision you made.
Why: There is rarely one right answer. They want to hear what you compared, what you gave up, and whether you would do it again.
Good: "I had to decide how users see a result: the browser asks every second, or the server sends it. Asking is simple and always works. But with a thousand users who wait, that's a thousand requests a second for nothing. Sending needs an open connection, and something to do when it breaks. I took the connection, and kept the asking as a second way, every few seconds while something is open. The price is that there are two ways to test. Half a year later, I'd do the same, but I'd start with the simple way and add the other one when I need it. I had eleven users."
Weak: "We used MongoDB, because it's faster than SQL."
Avoid:
- A decision that was none, because there was no other way.
- Claiming that there were no downsides.
- Reasons such as "it's modern" or "everybody uses it".
Checklist:
- At least two real options
- What mattered for the choice, such as time, load or the team
- What you gave up
- How it turned out
- What you would do differently today
=====
# When You Had to Learn Something Fast
easy | Projects
Q: Tell me about a time when you had to learn something new in a short time.
Why: On their first day, everybody lacks something. They want to see how you go about it.
Good: "In the second week of my internship, the person who knew our deployment scripts fell ill, and a release was planned for Friday. I had never seen Ansible. I didn't start with a course. I took the script, went through it line by line, and looked up only what it used. That was about a tenth of Ansible. On Wednesday I ran it against a test server and broke that twice. On Thursday I asked a colleague from another team to look at my notes for half an hour, and he found one wrong assumption. The release went out on Friday, two hours late. My notes are now the manual."
Weak: "I learn everything very fast. I learned Python in two days."
Avoid:
- Saying that you know something fully after a weekend.
- Leaving out how you checked that you understood it.
- Hiding that somebody helped you.
Checklist:
- Why it had to be fast
- What you left out on purpose
- How you practiced without doing harm
- Whom you asked, and when
- What is left of it for others
=====
# A Project That Took Months
medium | Projects | tih
Q: Tell me about something you had to keep at for months.
Why: Starting is easy. They want to know what you do in the middle, when the fun is over and the end isn't near.
Good: "I moved the data of our student library to a new program: 40,000 books, entered by hand over twenty years. I thought it would take three weeks, and it took five months, next to my courses. The worst part was after six weeks, when I saw that the same author was written in nine ways. What helped was that I stopped counting what was left and made a list for each week that could really be finished. Every Friday, I sent two lines to the librarian. Once I had nothing to write, and that made me notice that I was stuck. All books were moved in February, and 300 that I couldn't solve are on a list with reasons."
Weak: "My degree. It took four years, and I never gave up."
Avoid:
- Only the length, and not what was hard about it.
- Sounding like a hero who never doubted.
- A project without an end, without saying why.
Checklist:
- What the goal was, and how long you thought it would take
- The moment when you wanted to stop
- What you changed then
- How others could see the progress
- How it ended, also what was left
=====
# Explain It to Somebody Who Is Not Technical
medium | Projects | tih
Q: Explain a technical idea you work with to somebody who doesn't know anything about it. Choose one.
Why: You will talk to customers, to sales and to new colleagues. They watch whether you look at the other person or hide behind words.
Good: "A cache. Imagine you work in a library, and people ask for the same five books all day. The shelves are in the basement. So you put those five on your desk. Most people get their book at once, and you walk less. But there are two catches. Your desk is small, so you have to decide what goes back down. And if somebody brings a new edition to the basement, the one on your desk is old, and you don't know it. In our programs it's the same: the fast copy is easy. Knowing when it is old is the hard part. Does that make sense, or should I take another example?"
Weak: "A cache is an in-memory key-value store with a TTL and LRU eviction, which reduces the latency of the database."
Avoid:
- Explaining a word with three others that they don't know.
- Talking down to them.
- A picture that is wrong at the important point.
Checklist:
- No technical word without an explanation
- One picture from everyday life, used until the end
- Says why anybody would care
- Names where the picture stops being right, or what is hard
- Checks whether the other person could follow
=====
# A Good Idea of Yours
easy | Projects
Q: Tell me about a time when you made something simpler or better without being asked.
Why: They look for people who see a small daily pain and do something about it, in the right size.
Good: "Every new person in our team needed a day to set up the project, with a document of 31 steps. When I started, step 14 was wrong. Instead of correcting it, I turned the steps into a script, one each evening, for about two weeks. Then I gave it to the next one who joined, sat next to them and didn't say anything. It stopped twice, and I fixed that. Now it takes 20 minutes. Later I heard that two other teams use it, too. I had asked my manager before, because it took about ten hours of my time."
Weak: "I suggested many ideas, but nobody listened."
Avoid:
- An idea without anything that came of it.
- Forgetting to ask those who have to live with it.
- A very large change as an example of a small one.
Checklist:
- The pain, and who had it
- What you did, in small steps
- You tried it with somebody else
- How much better it got, in time or mistakes
- It still works without you
=====
# What You Would Do Differently
medium | Projects | tih
Q: Think of a project you finished. What would you do differently today?
Why: Somebody who finds nothing has learned nothing. They want a clear look back, without drama.
Good: "In my judge, I split everything into services from the first day, because I wanted to learn that. I did learn it, but for the first two months I spent more time on how the parts talk to each other than on what they do. A change of one field took three releases. Today, I'd begin with one program with clear parts inside, and take out only the one that runs code of strangers, because that has to be apart for safety. The rest could follow when there's a reason. What I'd keep is that the messages between the parts are checked. That has found a mistake almost every week."
Weak: "Nothing, it was perfect." Or: "Everything, the code was bad."
Avoid:
- Blaming the time or other people.
- Only small things, such as names of variables.
- Saying what was wrong, without what you would do instead.
Checklist:
- One decision, not a general feeling
- Why it made sense at that time
- What it cost
- What you would do instead
- Something you would keep
