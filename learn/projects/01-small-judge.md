# A Small Judge
track: Software engineering
level: hard
hours: 40
skills: processes, queues, security, testing
Run programs that strangers wrote, compare what they print, and give a verdict. A small CodeDex of your own.
---
People send a program and get back "right", "wrong" or "too slow". It sounds like a text comparison. In truth, it's about processes, limits and a healthy distrust of every line you run.

```mermaid
flowchart TB
  U[User] --> A[API] --> Q[(Queue)] --> W[Worker] --> S[Sandbox]
  S --> W --> D[(Database)] --> A
```

**Not part of it:** accounts, a pretty editor, more than two languages.

**In an interview, you can talk about** why the API doesn't run the code itself, what happens if a worker dies, and how you keep a program from reading your files.
## run: Run one program
read: processes-and-threads
A command line tool: it takes a program and a folder with tests, runs each, and prints a verdict.
- [ ] It starts the program as its own process, and gives it the input of a test
- [ ] It tells right, wrong and crashed apart
- [ ] An endless loop is stopped after two seconds, with all processes it has started
- [ ] Spaces at the end of a line don't make an answer wrong
> hint: Kill the whole process group. Otherwise, the children of the program stay alive.
> hint: Read what it prints while it runs. If nobody reads, the pipe gets full and the program waits forever.
## sandbox: Trust nobody
read: memory
Now each program runs in a container that can do as little as possible.
- [ ] There is no network, and the program isn't root
- [ ] Memory, processors and the number of processes are limited
- [ ] A program that prints without end is stopped
- [ ] You have tried to break out yourself: read a file of the host, fill the disk, start a thousand processes
> hint: With Docker, look at `--network none`, `--memory`, `--pids-limit`, `--read-only` and `--user`.
## queue: One after the other
read: queues-and-failure
solve: scheduler-for-jobs
An API takes programs, a queue keeps them, and workers judge them.
- [ ] `POST /submissions` answers at once with an id, and `GET` tells how far it is
- [ ] Two workers never judge the same program twice
- [ ] If a worker is killed while it judges, another one finishes the job
- [ ] The README says how many programs a minute one worker can do, as you measured it
> hint: What is done twice must not do any harm. Save a verdict under the id of the submission.
## tests: Prove that it works
read: tests-you-can-trust
Programs with known verdicts are the tests of a judge.
- [ ] There is at least one program for each verdict in each language
- [ ] One command starts everything and checks all of them
- [ ] The tests run on each push, and have failed at least once for a good reason
## show: Show it
read: how-to-solve-it-aloud
Somebody else has to understand it in five minutes.
- [ ] The README begins with what it does, a picture, and the one command that starts it
- [ ] It names two decisions, and what you would do differently today
- [ ] Somebody who has never seen it got it running with only the README
