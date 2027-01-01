# What a Branch Is
easy | Software Engineering, Git
What does Git store for a branch?
+ The id of one commit
- A copy of all files at the time it was made
- The list of commits that were made on it
- The differences from the main branch
> A branch is a small file with one id. The history follows from the commits, as each one knows its parents. That's why making a branch takes no time, even in a huge repository.

# Fetch or Pull
easy | Software Engineering, Git
You want to see what others have pushed, without changing your files or your branch. Which command?
+ `git fetch`
- `git pull`
- `git merge`
- `git checkout`
> `fetch` only updates what you know about the server, such as `origin/main`. `pull` is a `fetch` and then a merge or rebase into your branch. After a fetch, `git log HEAD..origin/main` shows what is new.

# Undo What Others Already Have
easy | Software Engineering, Git
A commit on `main` has broken something. It was pushed an hour ago, and others have pulled it. How do you take it back?
+ `git revert`, and push the new commit
- `git reset --hard HEAD~1`, and push with force
- `git commit --amend`, and push with force
- `git stash`, and push what is left
> `revert` adds a commit that does the opposite, so nobody's history changes. The others would rewrite a history that your colleagues already have: their next push brings the old commit back, or they lose work.

# The Lost Commit
medium | Software Engineering, Git
You typed `git reset --hard HEAD~3`, and then notice that you need these three commits. They were never pushed. What now?
+ Find the old commit in `git reflog`, and go back to it
- Nothing, as `--hard` has deleted the commits
- Run `git fetch`, as the server still has a copy of these commits
- Run `git stash pop`, as they were put there
> Commits aren't deleted by a reset, only the branch points somewhere else. The reflog lists where it has pointed before, and Git keeps such commits for weeks. Changes that were *never committed* are really gone, though.

# Merge or Rebase
medium | Software Engineering, Git
What is the difference after bringing your branch up to date with `main`?
+ A rebase writes your commits again on top of `main`, a merge connects both histories
- A merge writes the commits of `main` again, a rebase leaves all of them as they are
- A rebase keeps only your last commit, a merge keeps all of them
- A merge can have conflicts, and a rebase can't
> After a rebase, your commits have new ids, and the history is a line. A merge keeps the old ones, and adds a commit with two parents. Both can have conflicts, a rebase even one for each commit.

# When Not to Rebase
medium | Software Engineering, Git
When is a rebase a bad idea?
+ On a branch from which others have already begun to work
- On a branch of your own that nobody else has seen or copied yet
- On a branch with more than ten commits
- On a branch that is behind `main`
> A rebase replaces commits with new ones. Whoever has built on the old ones now has both, and gets conflicts with themselves. On your own branch, it's a good way to clean up before the review.

# Three Places
easy | Software Engineering, Git
You have changed a file and run `git add`. Then you change the same file again and run `git commit`. What is in the commit?
+ The file as it was when you ran `git add`
- The file with both changes
- Nothing, as the file was changed after `git add`
- Only the second change
> `add` copies the file into the staging area, and `commit` takes what is there. `git status` then lists the same file twice: under changes to be committed, and under changes that aren't staged. `git diff --staged` shows what will be in the commit.

# Ignored, and Still There
medium | Software Engineering, Git
`config.env` was committed weeks ago. You now write it into `.gitignore`, but each change of it still shows up in `git status`. Why?
+ Rules only count for files that Git doesn't track yet
- The rule needs a `/` at the beginning for a file
- The `.gitignore` has to be pushed first
- Git reads the file only when a repository is cloned
> Tracked files stay tracked. `git rm --cached config.env` removes it from Git, and leaves it on the disk. If there was a password in it, it's still in the history, so change the password.

# A Key in the History
medium | Software Engineering, Git, Security
You have pushed a commit with the key of a payment service to a public repository. What comes first?
+ Make the key invalid, and create a new one
- Delete the file with a new commit
- Rewrite the history without it, and push with force
- Make the repository private
> Programs look for keys in public repositories all the time, and need only minutes. Nothing you do with the repository takes the key back from somebody who has it. Cleaning the history is good, but second.

# Two Parents
medium | Software Engineering, Git
`main` has the commits A and B. You make a branch from B, and commit C and D. Nobody has changed `main`. What does `git merge` of your branch into `main` do by default?
+ `main` moves forward to D, without a new commit
- It makes a commit with the parents B and D
- It copies C and D as new commits after B
- It makes one commit with the changes of C and D
> As B is an ancestor of D, there is nothing to merge: a *fast-forward*. `--no-ff` makes a merge commit anyway, so that one sees later what belonged together. One commit with everything is a *squash*.

# How Many Tries
easy | Software Engineering, Git, Debugging
Between the last version that works and the one that doesn't, there are 1,000 commits that could have broken it. How many of them does `git bisect` have to try at most?
= 10 commits
> Each try halves what is left, and 2¹⁰ = 1,024 is the first power of two that isn't smaller than 1,000. So it's worth it even if each try takes five minutes.

# A Commit Worth Reading
easy | Software Engineering, Git
Which message helps somebody most who finds the commit in a year?
+ `Round prices after adding the tax, as invoices were off by a cent`
- `Fix the bug in calculatePrice that I described in my mail from Tuesday`
- `Changed line 42 of price.js from floor to round`
- `WIP, tests are green now, will clean up later`
> What has changed is in the commit itself. What isn't there is the reason. A first line that says what it does, and why if it isn't obvious, is enough. Mails and chats won't be there in a year.

# Take Just This One
medium | Software Engineering, Git, Releases
An urgent repair is on `main`, together with twenty other commits that aren't ready for users. How do you get only the repair onto the branch `release-2.3`?
+ `git cherry-pick` of this commit on the release branch
- `git merge main` into the release branch
- `git rebase main` on the release branch
- `git revert` of the twenty others on `main`
> It applies the change of one commit to another branch, as a new commit. So small commits that do one thing are worth it: a repair that is mixed with a new feature can't be taken alone.

# Big Files for Ever
medium | Software Engineering, Git
Somebody has committed a video with 400 MB, and deleted it with the next commit. Why does cloning still take minutes?
+ The video is still part of the history that is cloned
- The server needs some days until it deletes a file
- Git compresses the deleted file again each time
- The `.gitignore` has no rule for videos
> Every clone gets all versions of all files. Only rewriting the history removes it, which is trouble for everybody. Large files belong into a storage of their own, or into Git LFS. `git clone --depth 1` only hides the problem.

# What a Unit Test Is For
easy | Software Engineering, Testing
Which of these is the best reason for a unit test?
+ It says within seconds which rule is broken after a change
- It proves that the program has no mistakes left in any of its parts
- It shows that all parts work together
- It makes the program run faster
> Tests can show that there are mistakes, and never that there are none. That the parts work together is shown by integration tests, which are slower and fewer.

# Few at the Top
easy | Software Engineering, Testing
Why do many teams have a lot of unit tests, and only a few that click through the whole application?
+ Those at the top are slow, and fail for many reasons
- Those at the top can't find any mistakes in the logic
- Unit tests see everything that the others would see
- Browsers allow only a few tests for each page
> This is the *test pyramid*. A test through the browser is the closest to the user, but if it's red, it could be anything. So use it for the few ways that have to work, such as buying something, and test the many cases below.

# The Values at the Edge
easy | Software Engineering, Testing
Orders of 50 or more have free shipping. Which three amounts are the best test cases?
+ 49.99, 50, 50.01
- 10, 60, 100
- 0, 1,000, 1,000,000
- 50, 51, 52
> Mistakes sit at the border: `>` instead of `>=`. Only values right at it show the difference. 10, 60 and 100 pass with both, so they'd give confidence for nothing.

# Coverage of 100 Percent
medium | Software Engineering, Testing
All lines of a function ran in the tests, and all tests are green. What do you know?
+ That no line crashes for the values that were tried
- That the function gives the right result for all values
- That each condition was tried with both results
- That the tests check what the function returns
> Coverage counts what was run. A test without any check gets the same percentage. Even `a && b` in one line counts as covered after one of its cases. The useful part is the list of what *wasn't* run.

# Green Today, Red Tomorrow
medium | Software Engineering, Testing
This test passes on some days of the month, and fails on others. What is the best repair?
```js
test("an offer runs for 30 days", () => {
  const offer = makeOffer();
  expect(offer.endsAt.getMonth()).toBe(new Date().getMonth() + 1);
});
```
+ Give `makeOffer` the current time as a parameter, and use a fixed date
- Run the test again automatically up to three times, and take the last result
- Compare with `getMonth()` or `getMonth() + 1`
- Run the test only in the middle of a month
> The test depends on the real clock. On January 1, 30 days later is still January, and in December, `+ 1` gives a 13th month. With a fixed date, you can test exactly these days. Trying again or allowing both only hides what was wrong.

# A Test That Can't Fail
medium | Software Engineering, Testing
Why is this test green, no matter what `save` does?
```js
test("saving without a name is refused", () => {
  save({ name: "" }).catch(error => {
    expect(error.message).toBe("Name is missing");
  });
});
```
+ The test is over before the check runs, and without an error the check never runs
- `catch` replaces the message of the error with the expected one, so both are always equal
- `toBe` compares only the types of two texts
- `save` is never called, as the test isn't `async`
> The test neither returns the promise nor waits for it. And if `save` succeeds, nobody notices that there was no error. Right is `await expect(save({ name: "" })).rejects.toThrow("Name is missing")`. Let each new test fail once on purpose.

# What to Replace
medium | Software Engineering, Testing
You test a function that calculates a discount, saves the order, and sends a mail. What is best replaced by a stand-in?
+ The mail service
- The calculation of the discount
- The class for the order
- The function that rounds amounts
> Replace what is slow, costs something, or can't be undone, and whatever belongs to others. If you replace your own logic too, the test only checks that the code is written as it's written. A database can often be a real one in a container.

# The Test Breaks, the Program Doesn't
hard | Software Engineering, Testing
You rename a private method and split it in two. What users see is the same, but 30 tests are red. What does this say?
+ The tests check how it's done, and not what comes out
- There were too few tests before the change
- The change should have been made in smaller steps
- Private methods must not be changed without asking the whole team
> Tests should survive a change that doesn't alter the behavior, since this is when they're needed most. Call what others call, and check what they'd see. Lists of expected calls to stand-ins are the usual cause.

# First a Red Test
easy | Software Engineering, Testing, Debugging
A customer reports a wrong total. You have found the cause. Why write a test *before* you repair it?
+ It shows that you have found the cause, as it has to fail now and pass after
- It is faster to write a test before the repair, as the code is shorter at this point
- It makes sure that other functions are not affected
- It tells the customer what was wrong
> A test that you have never seen red could be green for the wrong reason. And it stays: this mistake won't come back unnoticed.

# Only Red Together
hard | Software Engineering, Testing
A test passes alone, and fails when all tests run. What is the most likely cause?
+ Another test has left something behind, such as a row or a global variable
- The computer has too little memory for all tests, so some are ended by the system
- The test framework runs only a part of the tests
- The test needs more time than the others
> Tests share something: a database, a file, the clock, a variable. Each test should make what it needs itself, and not rely on an empty table. Running them in random order finds such friends early.

# All Tests Are Green
medium | Software Engineering, Testing
Two pull requests are green, each for itself. After both were merged, `main` is broken. There was no conflict. How can that be?
+ One has renamed a function, and the other has added a new call with the old name
- Git has lost one of the changes while merging
- The tests of the second one have overwritten those of the first, as both had the same names
- Tests on `main` are stricter than those on branches
> Git compares lines, and not meanings. Each branch was right with the *old* `main`. So the tests should run on the merged state before it lands, which is what a merge queue does.

# Read the Trace
easy | Software Engineering, Debugging
Where do you look first?
```text
Traceback (most recent call last):
  File "app.py", line 12, in <module>
    print(report("orders.csv"))
  File "app.py", line 8, in report
    return total(rows) / len(rows)
  File "app.py", line 3, in total
    return sum(row["price"] for row in rows)
TypeError: unsupported operand type(s) for +: 'int' and 'str'
```
+ Line 3: a price is a text and not a number
- Line 12: the file `orders.csv` can't be found
- Line 8: a division by zero, as there are no rows
- Line 3: a row has no column `price`
> In Python, the last line says what has happened, and the one above it where. A CSV file only has texts, so somebody forgot `float(...)` while reading. A missing column would be a `KeyError`. Java prints the same the other way round, with the place at the top.

# The First Step
easy | Software Engineering, Debugging
"The export is broken", writes a colleague. What is the most useful thing to do first?
+ Find out how to make it happen again: which file, which user, which message
- Read the code of the export from the beginning to the end, and mark all that looks odd
- Go back to the version of last week
- Add more memory to the server
> Without a way to reproduce it, you can neither find the cause nor show that it's gone. What did you do, what did you expect, and what happened instead? These three questions often solve half of it.

# One Thing at a Time
medium | Software Engineering, Debugging
You have changed four things, and now it works. What is the problem?
+ You don't know which one it was, and what the others do
- The four changes should have been made on four branches by four people
- Nothing, if the tests are green
- The change can't be taken back any more
> Three of them are perhaps useless, or wait as the next mistake. Take them back one by one. Debugging means to have a guess, to change *one* thing that could disprove it, and to look.

# It Works on My Computer
medium | Software Engineering, Debugging
The same commit works on your computer, and fails on the server. Which difference is the **least** likely cause?
+ The name of the branch
- The version of the language or a library
- An environment variable that isn't set
- Upper and lower case in the name of a file
> Mac and Windows usually find `Header.js` also as `header.js`, and Linux doesn't. Versions are fixed by a lock file and a container, and variables should be checked when the program starts. The name of the branch isn't part of the running program.

# It Disappears if You Look
hard | Software Engineering, Debugging, Concurrency
A mistake is gone as soon as you add a line that prints something. What do you suspect?
+ Two threads, whose timing has changed by this line
- A wrong value in the cache that this line has removed
- A missing value that the line has set
- A full disk that stops the program
> Printing takes time, and often a lock. So the order in which threads get their turn changes. Look for data that several threads write without a lock. In C and C++, uninitialized memory can behave like this, too.

# It Gets Slower Each Day
medium | Software Engineering, Debugging, Performance
A service is fast after each start, and slow after three days. Memory grows slowly all the time. What is the best next step?
+ Compare what is in memory after an hour and after a day
- Restart it every night with a timer
- Give it twice the memory
- Rewrite the slowest function in a language that is closer to the machine
> Something is kept that nobody needs: a cache without a limit, or listeners that are never removed. Two heap dumps show which kind of object has grown. A restart every night is fine as a bandage, if somebody still looks for the cause.

# Explain It to the Duck
easy | Software Engineering, Debugging
You have been looking for a mistake for two hours. When is the right time to ask somebody?
+ Now, with what you have tried and what you expect
- Only after you have read all of the code it could come from
- Never in the first year, as it looks bad
- Immediately after each new error message
> A limit such as 30 to 60 minutes helps: try for yourself first, then ask with a good description. While writing it, many find the answer, which is why some explain it to a rubber duck first.

# What a Review Is For
easy | Software Engineering, Code Review
What should a reviewer look at **first**?
+ Whether the change does the right thing, and fits into the system
- Whether all names follow the rules
- Whether the lines are short enough, and have no spaces at their ends
- Whether it could be written with fewer lines
> If the approach is wrong, comments about names are wasted. What a program can check, such as spaces and formatting, should be checked by one before anybody looks at it.

# Two Thousand Lines
medium | Software Engineering, Code Review
You are asked to review a pull request with 2,000 changed lines: a new feature, a renamed module, and new formatting. What do you do?
+ Ask for separate pull requests: renaming, formatting, feature
- Approve it, as nobody can read this anyway
- Read all of it in one go, and write at least one comment on each page
- Ask somebody else with more time
> Large changes get fewer useful comments, and not more. Renaming and formatting are quick to check if they're alone, and hide everything else if they aren't.

# How to Say It
easy | Software Engineering, Code Review, Communication
Which comment is the best one?
+ "If `items` is empty, this divides by zero. Should we return 0 here?"
- "This is wrong. Did you even test it?"
- "I would have done this differently, and I think most people here would, too."
- "Please look at this function again."
> It names the case, what happens, and a proposal, and it's about the code and not the person. Also say what is necessary and what is only taste, for example with "nit:" in front.

# Find the Hole
medium | Software Engineering, Code Review, Security
What is the most important comment about this change?
```python
@app.get("/invoices/<int:id>")
@login_required
def invoice(id):
    row = db.execute("SELECT * FROM invoices WHERE id = ?", [id]).fetchone()
    return render("invoice.html", invoice=row)
```
+ Everybody who is logged in can read all invoices, by trying numbers
- The question mark makes an SQL injection possible, as the value isn't escaped
- `SELECT *` is slower than naming the columns
- The function should be called `get_invoice`
> It checks *who* somebody is, and not *what they may see*. `AND customer_id = ?` is missing. This is one of the most frequent holes in real applications. The question mark is right: the database gets the value separately.

# Quietly Swallowed
medium | Software Engineering, Code Review
What is the best comment about this code?
```java
try {
    payments.charge(order);
} catch (Exception e) {
    // should never happen
}
order.setStatus("paid");
```
+ If the payment fails, the order counts as paid, and nobody notices
- `Exception` is too general, so the name of the variable should be longer than `e`
- The comment should be written in Javadoc
- `charge` should be called after `setStatus`
> An empty `catch` turns an error into wrong data. Either handle it, here with another status, or let it go up to where somebody can. "Should never happen" is the moment for a loud message.

# It Isn't Perfect
medium | Software Engineering, Code Review
A pull request makes the code clearly better. You would have solved one detail more elegantly, but it works and has tests. What do you do?
+ Approve it, and mention the detail as optional
- Ask for changes until it is the best solution
- Say nothing about the detail, and approve it
- Rewrite the detail yourself, and push it to the branch
> The question is whether the system is better with the change than without it. Google's guide for reviewers says the same: there is no perfect code, only better code. Waiting for days costs more than the detail.

# Count the Errors
easy | Software Engineering, Command Line
Which command tells how many lines of `app.log` contain `ERROR`?
+ `grep -c ERROR app.log`
- `grep -v ERROR app.log`
- `grep -n ERROR app.log`
- `grep -r ERROR app.log`
> `-c` counts lines. `-v` shows those without it, `-n` adds line numbers, and `-r` searches folders. `grep ERROR app.log | wc -l` gives the same number.

# The Five Loudest
medium | Software Engineering, Command Line
The first column of `access.log` is the address of the visitor. What prints the five with the most requests?
+ `cut -d' ' -f1 access.log | sort | uniq -c | sort -rn | head -5`
- `cut -d' ' -f1 access.log | uniq -c | sort -rn | uniq | head -5`
- `sort access.log | head -5 | cut -d' ' -f1 | uniq -c`
- `cut -d' ' -f1 access.log | sort -u | head -5`
> `uniq` only sees equal lines that follow each other, so it needs `sort` before it. Then sort by number, the largest first. `sort -u` throws away how often each one occurs.

# Who Is on My Port?
easy | Software Engineering, Command Line
`Error: listen EADDRINUSE: address already in use :::3000`. What does this mean?
+ Another program already listens on port 3000
- Port 3000 is blocked by the firewall
- Port 3000 needs the rights of an administrator
- The address of the server is written wrongly
> Often it's your own server from before, in another window. `lsof -i :3000` shows which one. Only ports below 1024 need special rights on most systems.

# 644
medium | Software Engineering, Command Line
A script has the permissions `-rw-r--r--`. What happens with `./deploy.sh`, and why?
+ "Permission denied", as nobody has the right to execute it
- It runs, as the owner may read and write it
- "Command not found", as the folder isn't in the `PATH`
- It runs, but can't write any files
> The `x` is missing for all three groups. `chmod +x deploy.sh` adds it. `bash deploy.sh` works without it, as then `bash` is executed, and only reads the file.

# And, Or, Anyway
medium | Software Engineering, Command Line
`npm test && ./deploy.sh`. When is the second command run?
+ Only if the first one ends with the code 0
- Only if the first one ends with a code other than 0
- Always, after the first one has ended
- At the same time as the first one
> 0 means success. `||` runs the second only after a failure, `;` always, and `&` at the same time. Build servers work the same way: a script has to *end* with a code other than 0, and not only print "failed".

# Where Do the Errors Go?
medium | Software Engineering, Command Line
`./job.sh > job.log` runs every night. The file is empty, although you have seen errors in the terminal. What is missing?
+ `2>&1` at the end, as errors have a stream of their own
- `>>` instead of `>`, as the file is overwritten
- `sudo` in front, as the file is protected
- `cat` in front, as the output has to be read first
> Programs have two outputs: 1 for results, and 2 for errors. `> file` only takes the first. The order matters: `> job.log 2>&1` sends both into the file, and `2>&1 > job.log` doesn't.

# Stop, Please
medium | Software Engineering, Command Line, Operations
Why does one first try `kill 4711`, and only then `kill -9 4711`?
+ The first lets the program finish what it's doing, the second ends it at once
- The first ends only the thread that is waiting, the second all threads of the program
- The second also deletes the files of the program
- The second needs a restart of the computer
> Without a number, it's `SIGTERM`, a request: the program can answer open requests and close files. `-9` is `SIGKILL`, which it doesn't even see. Docker does the same: first the request, and after 10 seconds the other.

# The Disk Is Full
hard | Software Engineering, Command Line, Operations
The disk is full, so you delete a log file with 20 GB. `df` still shows a full disk. Why?
+ A running program still has the file open
- The file was moved to the trash
- `df` is only updated once a day
- The file system needs a restart to be smaller
> Deleting removes the name. The contents go when nobody has the file open any more. `lsof +L1` shows such files. Restart the program, or empty the file instead of deleting it: `> app.log`.

# What a Name Should Say
easy | Software Engineering, Clean Code
`int d; // days since the last login`. What is the best improvement?
+ `int daysSinceLastLogin;`, without the comment
- `int days;`, with the same comment
- `int d;`, with a longer comment
- `int integerDaysCounter;`, without the comment
> The comment is only at one place, and the name is everywhere. The type doesn't belong into the name, as it can be seen anyway. Comments are for what code can't say: the reason.

# Three Times the Same
medium | Software Engineering, Clean Code
Two functions have the same five lines: one checks the age of a driver, the other the age of a voter. Both use 18. Should they share one function?
+ Not necessarily: they're equal by chance, and can change for different reasons
- Yes, equal lines must never occur twice
- Yes, but only after the same lines were needed for a third time in another file
- No, as functions with five lines are too short
> "Don't repeat yourself" is about *knowledge*, and not about lines. If the age for driving changes, the one for voting doesn't. Wrong sharing is harder to remove than a copy, as it grows a parameter for each special case.

# True, False, True
easy | Software Engineering, Clean Code
`sendMail(user, true, false, true)`. What is wrong with this call?
+ Nobody can tell what it does without looking at the function
- A function must not have more than three parameters in most languages
- Truth values can't be given to functions directly
- The user should be the last parameter
> An object with names, or two functions with good names, makes it readable: `sendMail(user, { withInvoice: true, asDraft: false })`. A truth value often is a sign that a function does two things.

# The Comment Lies
easy | Software Engineering, Clean Code
```java
// Retry three times
for (int i = 0; i < 5; i++) { ... }
```
What is the best repair?
+ A constant such as `MAX_ATTEMPTS = 5`, and no comment
- Change the comment to "Retry five times"
- Change the number to 3, as the comment says
- Add a second comment with the date and the author of the change
> Comments that repeat the code become wrong, as nobody has to change them. First find out which number is meant, for example with `git blame`. A name can't contradict itself.

# Only Rebuilding
medium | Software Engineering, Clean Code
What is refactoring?
+ Changing how code is built, without changing what it does
- Rewriting a program in a newer language
- Repairing mistakes that tests have found
- Making code faster by using a better algorithm or a cache
> That's why it needs tests: they show that nothing else has changed. And why it gets a commit of its own: whoever looks for a mistake later wants to know which commits could have changed the behavior.

# For Later
medium | Software Engineering, Clean Code
Only one kind of payment exists, and a second one is "perhaps planned for next year". What do you build today?
+ Simple code for the one kind, in one place, so that it's easy to change
- A system of plugins for any number of kinds of payment
- A table in the database with settings for each kind that could be needed in the future
- Two kinds, where the second one does nothing yet
> *You aren't gonna need it.* Next year, you'll know what the second one needs, and today you'd guess. What does help is that the payment isn't spread over twenty files.

# Integrated All the Time
easy | Software Engineering, Releases
What does continuous integration mean?
+ Everybody brings small changes into the main branch often, and each is built and tested automatically
- Each change is sent to all users a few minutes after it was written, without a person looking at it again
- All branches are merged at the end of each sprint
- A server builds the program once every night
> The word is about the people: branches that live for weeks get large conflicts, however good the server is. Going to users automatically after that is continuous *deployment*.

# Off, but There
medium | Software Engineering, Releases
A new checkout takes three weeks to build. How do you avoid a branch that is three weeks old?
+ Merge small parts into `main` behind a switch that is off
- Merge `main` into the branch on the last day
- Stop all other changes for three weeks
- Work on two branches at the same time, and choose one at the end
> A *feature flag* separates two things: the code is there, and users see it. You can turn it on for yourself, then for 1%, and turn it off within seconds. Remove the switch afterwards, as each one doubles the number of cases.

# Going Back
medium | Software Engineering, Releases, Operations
Ten minutes after a release, errors go up from 0.1% to 8%. What do you do first?
+ Go back to the version before, and then look for the cause
- Look for the cause, and release a repair as soon as it's found
- Wait for an hour, to have more numbers
- Write to all customers that there is a problem
> Users first. The logs and the broken version are still there afterwards. This only works if going back is easy, so the database has to work with both versions.

# The Column That Isn't There
hard | Software Engineering, Releases, Databases
You want to rename the column `name` to `full_name`, while old and new servers run at the same time during the release. What is safe?
+ Add the new column, write both, copy, read the new one, and delete the old one later
- Rename it in the same release as the code, as this takes only milliseconds
- Rename it one minute before the release
- Rename it one minute after the release
> As long as both versions run, both have to find their column. This is called *expand and contract*, and needs several releases. Each step can be taken back, which a renamed column can't without breaking the other version.

# How Long Will It Take?
medium | Software Engineering, Teamwork
Your manager asks how long a feature will take that you have never built before. What is the best answer?
+ "Between three and eight days. After one day of trying the payment API, I can tell you more exactly."
- "Five days", as they need one number
- "I can't say that, as nobody here has done it before. Ask me again when half of it is finished, please."
- "Two days", as it should sound good
> A range is honest, and the next step makes it smaller. One number without a word about the risk is heard as a promise. And if it turns out to be longer, say it on that day, and not on the last one.

# Done Means
easy | Software Engineering, Teamwork
A colleague says "it's done, only the tests and the review are missing". Why do teams write down what "done" means?
+ So that everybody counts the same work, and nothing is left for later unnoticed
- So that managers can measure how fast each person is, and compare the teams with each other
- So that nobody can change the code afterwards
- So that tests can be written by another team
> Otherwise, ten things are "almost done" on the last day. Usually it's: merged, tested, reviewed, described where necessary, and running.

# The Queue in Front of You
medium | Software Engineering, Teamwork
You have begun three tasks, and a colleague waits for your review. What helps the team most?
+ Do the review first, and then finish one of the three
- Begin with a fourth task, as the others are blocked anyway
- Work on all three in turns, so that each of them moves on
- Finish all three, and do the review at the end of the week
> Work that is nearly done is worth nothing until it's there. A review takes half an hour, and lets somebody else go on. Few things at the same time means that each one is done sooner.

# Who Wrote This?
easy | Software Engineering, Git
A line looks wrong, but perhaps there is a reason for it. Which command leads to the commit that changed it last, and to its message?
+ `git blame`
- `git status`
- `git shortlog`
- `git describe`
> It shows the commit, the person and the date for each line. The point isn't to find somebody guilty, but the message and the pull request with the reason. `git log -L 40,50:price.js` even shows the whole history of these lines.
