# Design a Notification Service
medium | Messaging, Databases
from: alert-notification-system, numbers:notification-system

Many services of a company want to tell users something: by push message, e-mail or text message. Design the one service that all of them use.

- It sends 1 billion notifications a day. At the peak, it's 5 times the average.
- One-time codes arrive within seconds. Advertising may wait.
- Users choose what they want to get, and how.
- Nothing important gets lost, and nobody gets the same message twice.

Push, mail and text messages go out through providers outside.

## Estimates
How many notifications are sent per second at the peak? | 1e9 / 1e5 * 5 / 1e3 | thousand per second
A worker has 50 calls to a provider open at once, and each takes 100 ms. How many workers does the peak need? | 1e9 / 1e5 * 5 / (50 / 0.1) | workers
For each notification, 200 bytes are kept for 30 days. How much storage is that? | 1e9 * 200 * 30 / 1e12 | TB

## Checklist
- Takes requests quickly, and sends in the background
- Has separate queues for each way, and for important messages
- Checks what the user wants, and quiet hours
- Recognises repeated requests
- Tries again after errors, with longer breaks, and keeps what failed for good
- Respects the limits of providers, and has a second one
- Removes addresses and devices that no longer exist
- Can tell what happened to a notification

## Answer
### Requirements
Accept, check, send, know the result. Once we have accepted something, it goes out at least once. We do our best that it's only once.

### Estimates
- 1 billion / 100,000 × 5 = 50,000 per second
- One worker sends 50 / 0.1 = 500 per second, so 100 workers
- 1 billion × 200 bytes × 30 = 6 TB

### API
- `POST /notifications` with `{ id, userIds, template, values, kind }` answers 202
- `GET /notifications/{id}` with the state for each user
- `PUT /me/settings` for what a user wants

The service sends a template and values instead of a text, so that we can choose the language.

### Data
- `settings(userId, kind, way, isOn)` and `devices(userId, token)`, in SQL with a cache
- `notifications(id, userId, way, status, at)`, which ends after 30 days, in a store that takes many writes

### Drawing
```mermaid
flowchart TD
  S[Services] --> A[Accept]
  A --> Q[[Important, or not]]
  Q --> C[Check and write]
  C --> U[(Settings)]
  C --> P[[Push]]
  C --> M[[Mail]]
  C --> T[[Text]]
  P --> X[Providers]
  M --> X
  T --> X
  X -. result .-> D[(What happened)]
```

### Deep dives
**Important ones first.** One-time codes and advertising have their own queues and workers. So a campaign to 100 million people can't hold up a login. If a provider for text messages is slow, only that queue grows, and mails still go out.

**Not twice.** The calling service gives each notification an ID. If the same one comes again, we answer as before. A worker notes `(id, user, way)` before it sends, and skips what's already noted as sent. One gap remains: a worker can die after the provider took the message, and before it noted so. Some providers accept an ID of ours, which closes it.

**Errors.** "Try again later" goes back into the queue, after 1, 2, 4 and 8 minutes. "This device is gone" deletes the device. After an hour, a one-time code is worthless, so messages have an end time.

**Providers.** Each has a limit per second, which all workers share. If more than a few percent fail, we switch to the second provider.

### Trade-offs
- **At least once or at most once?** A code that comes twice is harmless, and one that doesn't come isn't. For advertising, it's the other way round.
- **Together or one by one?** "Ann and 5 others liked your post" is nicer than six messages. But we have to wait some minutes before we send it.
- **Ten times as big?** More parts of the queues and more workers. The limits of the providers come first.

=====
# Design a Top Ten of Videos
hard | Messaging, Databases
from: top-k

Show the most viewed videos of the last hour, the last day and the last month, and of all time.

- There are 1 billion videos, and 500,000 views per second.
- A view counts within a minute.
- The list opens within 500 ms. `k` is at most 1,000.

Exact numbers would be good. Say what it would cost, and what you save if they may be a bit wrong.

## Estimates
You keep one count for each of the 1 billion videos, with 16 bytes. How much memory is that? | 1e9 * 16 / 1e9 | GB
An event for a view has 100 bytes. How much arrives per day? | 5e5 * 100 * 1e5 / 1e12 | TB
For the last month, you keep a list of the best 1,000 for each hour, with 16 bytes for each entry. How much is that for 30 days? | 30 * 24 * 1000 * 16 / 1e6 | MB

## Checklist
- Splits the views by video, so that each video is counted in one place
- Finds the best of all parts by joining the best of each
- Uses a heap, and says why not everything has to be sorted
- Explains how old views leave a window, such as the last hour
- Prepares the lists, so that readers don't calculate anything
- Says how counts survive a server that fails
- Handles views that arrive late
- Compares exact counts with an estimate such as a count-min sketch
- Handles one video that gets a large part of all views

## Answer
### Requirements
The best `k` for four windows. Being a minute late is fine. We count exactly, if the numbers allow it.

### Estimates
- 1 billion × 16 bytes = 16 GB, so all counts fit in the memory of a few servers
- 500,000 × 100 bytes × 100,000 = 5 TB of events per day
- 720 × 1,000 × 16 bytes ≈ 12 MB

The first number is the surprise: exact counting is possible. The problem is the number of changes, not the memory.

### API
`GET /top?window=day&k=100` returns video IDs with their views. `window` is `hour`, `day`, `month` or `all`.

### Data
- In the memory of each counter: the views per video and minute, for the last hour
- `views(videoId, hour, count)` in a database, split by video
- In Redis: one ready list for each window

### Drawing
```mermaid
flowchart TD
  P[Players] --> E[Events]
  E --> Q[[By video]]
  Q --> C1[Counter 1]
  Q --> C2[Counter 2]
  C1 --> D[(Views by hour)]
  C2 --> D
  C1 -- best 1,000 --> J[Join]
  C2 -- best 1,000 --> J
  J --> R[(Ready lists)]
  A[App] --> R
```

### Deep dives
**Counting.** All views of a video go to the same counter, which adds them up in memory for some seconds before it writes. 100,000 views of one video become a single write.

**The best of all.** Each counter knows its best 1,000, which a heap of this size finds without sorting the rest. A video is only in one counter, so the best 1,000 of all must be among these lists. Joining 20 lists takes a few milliseconds, so we do it every few seconds and save the result.

**Windows.** For the last hour, a counter has 60 numbers for each active video. Each minute it adds a new one and takes the oldest away. Day and month work the same with hours. It isn't enough to join the best lists of 24 hours for a day, since a video on place 1,001 in each hour would be missing. So day and month also use full counts.

**A counter fails.** It notes how far it has read in the queue together with its counts. The next one loads both and goes on from there, so nothing is missing or counted twice.

### Trade-offs
- **Exact or not?** A count-min sketch needs some megabytes instead of 16 GB, and is never too low, but sometimes too high. For rare videos the error is large, for the top ten it hardly matters. If money is paid for views, count exactly.
- **One video with a tenth of all views** would be too much for one counter. The servers that take the events can add up for a second first, so only one message per server and second remains.
- **Late views** still count for the day and the month. For the last hour, we ignore whatever is more than a minute late.

=====
# Design a Counter for Ad Clicks
hard | Messaging, Databases
more: ad-click-aggregator

Advertisers pay for each click on their ads. Count the clicks, and show them how their ads did, minute by minute.

- 10 million ads are active. At the peak, 10,000 clicks come per second.
- After a click, the user is on the page of the advertiser at once.
- Reports are at most a minute old, and open within a second, also for a whole year.
- Every click counts once. It's about money.

## Estimates
A click has 200 bytes. How much is that per day if the peak lasts all day? | 1e4 * 200 * 1e5 / 1e9 | GB
At most 1 million ads get clicks within the same minute. How many rows by minute are made per day at most? | 1e6 * 1440 / 1e9 | billion rows
An advertiser looks at one ad over a year, by day. How many rows is that if you also keep sums by day? | 365 | rows

## Checklist
- Sends users on through its own server, so that no click is missed
- Saves raw clicks before anything is calculated
- Adds up in the background, by ad and minute
- Keeps sums by hour and day for long reports
- Recognises a click that comes twice, or is forged
- Uses a database by columns for reports, and says why
- Calculates everything again from the raw clicks, and compares
- Handles an ad that suddenly gets most of the clicks

## Answer
### Requirements
Count, send the user on, show reports. No click is lost or counted twice. Reports may be a minute old, but should end up exact.

### Estimates
- 10,000 × 200 bytes × 100,000 = 200 GB per day, so keeping all raw clicks is cheap
- 1 million × 1,440 = 1.44 billion rows per day at most
- 365 rows from the sums by day, instead of 525,600 by minute

### API
- `GET /click?ad=&impression=&signature=` answers with 302 to the page of the advertiser
- `GET /reports/{adId}?from=&to=&by=minute`, or by hour or day

### Data
- Raw clicks: `(impressionId, adId, userId, at)`, in files in an object store, by hour
- Sums: `clicks(adId, minute, count)`, and the same by hour and day, in a database by columns

### Drawing
```mermaid
flowchart TD
  U[User] --> C[Clicks]
  C -- 302 --> U
  C --> Q[[Events by ad]]
  Q --> S[Add up by minute]
  S --> D[(Sums)]
  Q --> O[(Raw clicks)]
  O --> N[Every night]
  N --> D
  A[Advertiser] --> R[Reports]
  R --> D
```

### Deep dives
**No click is missed.** If the browser went to the advertiser and told us on the side, a blocker or a closed tab would lose clicks. So the link leads to us. We write the event to the queue, which keeps copies, and answer with 302. This takes some milliseconds.

**Only once.** Each time an ad is shown, it gets an ID with a signature, which is part of the link. A click without a right signature is forged. An ID that was already clicked doesn't count again. We remember the IDs of the last days in Redis.

**Adding up.** A stream processor such as Flink holds the counts of the current minute for each ad and writes them when the minute is over, plus some seconds for late events. It saves its place in the queue together with the counts, so a failure changes nothing. The sum has the key `(ad, minute)`, and writing it again replaces it.

**Every night,** a job counts all raw clicks again and corrects the sums. So errors in the fast way, such as very late events, don't reach the bill.

### Trade-offs
- **Two ways** mean two programs that calculate the same. With an exact stream alone, we would save one. But the comparison also finds our own mistakes, and with money that's worth it.
- **A database by columns** reads only the columns that a report needs, and adds up quickly. Changing single rows is slow there, which we hardly do.
- **One famous ad** fills one part of the queue. For such ads, we add a number from 0 to 9 to the key, and add up ten parts at the end.

=====
# Design a System for Metrics and Alerts
hard | Messaging, Databases
from: metrics-monitoring

Design a system such as Prometheus or Datadog: servers report numbers, such as how busy they are. People look at charts, and are woken up when something is wrong.

- 500,000 servers report 100 numbers each, every 10 seconds.
- A chart opens within 2 seconds, also for the last year.
- An alert goes out within a minute, and isn't lost while the rest has problems.

## Estimates
How many numbers arrive per second? | 5e5 * 100 / 10 / 1e6 | million per second
Well compressed, a number with its time takes 2 bytes. How much storage does a day need? | 5e6 * 2 * 1e5 / 1e12 | TB
A chart shows one number of one server over a year. How many points would that be with one every 10 seconds? | 365 * 86400 / 10 / 1e6 | million

## Checklist
- Collects on each server, and sends many numbers at once
- Puts a queue between receiving and storing
- Uses a database for time series, and says what it does better
- Keeps old data less exactly
- Limits how many different labels there can be
- Says how alerts are checked, and avoids waking people for a single peak
- Groups alerts, and passes them on if nobody answers
- Watches the system itself from outside

## Answer
### Requirements
Collect, show, alert. Losing a few numbers is fine. An alert that doesn't come isn't. Seeing data a minute late is fine for charts.

### Estimates
- 500,000 × 100 / 10 = 5 million numbers per second
- × 2 bytes × 100,000 = 1 TB per day
- A year at 10 seconds is about 3.2 million points, which no screen can show

### API
- `POST /metrics` with many `{ name, labels, value, at }`
- `GET /query?q=avg(cpu{region="west"})&from=&to=&step=`
- `PUT /rules/{id}` with `{ query, limit, for: "5m", tell: [...] }`

### Data
- A series is a name with its labels, such as `cpu{server=12, region=west}`. An index leads from labels to series.
- For each series, blocks of two hours with times and values. New blocks are in memory and in a log, and old ones in files.
- Rules and people in SQL

### Drawing
```mermaid
flowchart TD
  S[Servers with an agent] --> R[Receive]
  R --> Q[[Queue by series]]
  Q --> W[Write]
  W --> T[(Time series)]
  T --> J[Make it coarser]
  J --> O[(Old data)]
  C[Charts] --> T
  C --> O
  A[Check rules] --> T
  A --> N[Tell people]
```

### Deep dives
**Why a special database?** Times come every 10 seconds, and values hardly change. If we store only the differences, a number needs 2 bytes instead of 16. New values are always added at the end, and old ones are deleted in whole blocks. A normal table with an index would have to do much more for each of the 5 million.

**Coarser with age.** We keep 10 seconds for a week, one minute for a month and one hour for years, each with the smallest, the largest, the sum and the count. A chart of a year reads 8,760 points.

**Alerts.** Each rule is checked every 15 seconds. It has to be true for some minutes before anybody is told, so one peak wakes nobody. If 1,000 servers fail because of one switch, people get one message, not 1,000. If nobody answers within 5 minutes, the next person is called.

**Who watches it?** A small second system, somewhere else, expects a sign of life every minute. If none comes, it raises the alarm.

### Trade-offs
- **Should servers send, or should we ask them?** If we ask, we notice at once when one is gone. Sending works through firewalls and for jobs that live only for seconds. We let agents send, and they also say "I'm alive".
- **Labels.** A user ID as a label makes millions of series and fills the index. So each name gets a limit, and such data belongs in the logs.
- **If the queue is full,** the agents keep some minutes on their own disk, and then drop the oldest.

=====
# Design a Place for All Logs
medium | Search, Storage
from: logging-system

Hundreds of services write logs. Developers want to search them all in one place, by service, time and words.

- 200,000 lines arrive per second, with 500 bytes each.
- A line can be found within 10 seconds.
- The last 7 days are searched often. Everything is kept for a year.
- The services must not become slower, even if this system is down.

## Estimates
How much arrives per day? | 2e5 * 500 * 1e5 / 1e12 | TB
Compressed, a log takes a tenth. How much does a year need? | 2e5 * 500 * 1e5 * 365 / 10 / 1e12 | TB
For 7 days, the lines and an index for searching are kept uncompressed, which together takes twice the size of the lines. How much is that? | 2e5 * 500 * 1e5 * 7 * 2 / 1e12 | TB

## Checklist
- Writes logs locally first, and sends them from there
- Puts a queue in between, for times when much arrives
- Uses a fixed form with time, service and level
- Separates hot and cold storage, and says what each costs
- Splits the index by time, so that old parts can be dropped
- Connects the lines of one request by an ID
- Limits services that suddenly write too much
- Keeps passwords and personal data out, and says who may read what

## Answer
### Requirements
Collect, search, keep. Losing some lines in an emergency is fine, slowing down services isn't. Nobody needs an exact order over all servers.

### Estimates
- 200,000 × 500 bytes × 100,000 = 10 TB per day
- × 365 / 10 = 365 TB per year, compressed
- 10 TB × 7 × 2 = 140 TB for the fast part

The fast part for a week would cost far more than the year on slow storage. So not everything can be fast.

### API
- Services just write lines as JSON to their output
- `GET /logs?service=&level=&q=&from=&to=&after=` returns lines, newest first
- `GET /logs/live?service=` sends new lines while they arrive

### Data
A line has `at, service, server, level, requestId, text` and further fields. The fast part has an index for each day. The slow part has compressed files in an object store, by day and service.

### Drawing
```mermaid
flowchart TD
  S[Service] --> F[File on the server]
  F --> A[Agent]
  A --> Q[[Queue]]
  Q --> I[Index writers]
  I --> H[(Index for 7 days)]
  Q --> P[Packer]
  P --> O[(Files for a year)]
  U[Developer] --> R[Search]
  R --> H
  R --> O
```

### Deep dives
**Services don't notice anything.** They write to a file on their own server, which is fast and needs nobody else. A small agent follows the file, sends many lines at once, and remembers how far it got. If our system is away, the agent waits. If the disk gets full, old lines go.

**A bad day.** When something breaks, services write ten times as much, just when we need the logs. The queue takes that, and the index follows some minutes later. Each service has a limit. Above it, we keep all errors and only one in ten of the rest, and say so in the search.

**Hot and cold.** The index for 7 days finds any word in a second. After that, we delete the index of that day as a whole. For older logs, a search reads the files of one service and some hours from the object store, which takes perhaps a minute. People only need that rarely.

**One request, many services.** The gateway gives each request an ID, and all services write it in each line. So one search shows its whole way.

### Trade-offs
- **Index all words or only labels?** With only service, level and time in the index, it's much smaller, and words are found by reading. That's cheaper, but slow for rare words in much text.
- **Personal data.** The agent removes what looks like passwords and card numbers. But it's safer if services never write them.
- **Keeping everything** for a year may not be needed. Debug lines could go after 3 days.

=====
# Design a Job Scheduler
hard | Distributed Systems, Databases
from: job-scheduler-service

Design a service that runs jobs at a certain time: once, now or later, or again and again, such as each night at 2.

- At the peak, 10,000 jobs are due per second.
- A job starts at most 2 seconds late.
- Each job runs at least once, also if servers fail. Running twice should be rare.
- Users see what happened to their jobs.

## Estimates
Jobs take 5 seconds on average. How many run at the same time at the peak? | 1e4 * 5 / 1e3 | thousand
A worker runs 50 jobs at once. How many workers does the peak need? | 1e4 * 5 / 50 | workers
For each run, 200 bytes are kept. How much is that per day if the peak lasts all day? | 1e4 * 200 * 1e5 / 1e9 | GB

## Checklist
- Separates a job from its single runs
- Finds due jobs with an index, and not by going through all
- Makes sure that two schedulers don't take the same job
- Puts a queue between finding and running
- Notices that a worker died, and runs the job again
- Explains why jobs should be able to run twice without harm
- Tries again with longer breaks, and stops at some point
- Plans the next run of a repeated job, also with time zones
- Handles the many jobs that are due at midnight

## Answer
### Requirements
Plan, run, watch, cancel. At least once is a must. Exactly once isn't possible if a job does something outside and the worker dies right after.

### Estimates
- 10,000 × 5 seconds = 50,000 jobs at the same time
- / 50 = 1,000 workers
- 10,000 × 200 bytes × 100,000 = 200 GB per day, so old runs are deleted after some weeks

### API
- `POST /jobs` with `{ id, task, values, at }`, or `cron` and `timeZone` instead of `at`
- `GET /jobs/{id}/runs?before=`
- `DELETE /jobs/{id}`

### Data
- `jobs(id, userId, task, values, cron, timeZone)`
- `runs(id, jobId, dueAt, status, attempt, workerId, aliveAt)`, with an index on `(status, dueAt)`

Both are in SQL, split by job. Only the next run of a repeated job is there. When it starts, the one after it is added.

### Drawing
```mermaid
flowchart TD
  U[Users] --> A[Jobs]
  A --> D[(Jobs and runs)]
  S[Schedulers] --> D
  S --> Q[[Due soon]]
  Q --> W[Workers]
  W --> D
  W --> X[Whatever the task needs]
  C[Look for dead workers] --> D
  C --> Q
```

### Deep dives
**On time.** A scheduler looks every 10 seconds for runs that are due in the next 20, and puts them into the queue with a delay. So it doesn't matter that the database is asked rarely, and workers get them to the second. A job that is due within seconds goes straight into the queue.

**Not by two schedulers.** Each takes its runs with `SELECT ... FOR UPDATE SKIP LOCKED LIMIT 1000` and sets them to `queued` in the same transaction. Others skip rows that are locked. If one dies before the end, the database undoes it. If it dies between the queue and the database, a run may be queued twice. So a worker begins with `UPDATE ... SET status = 'running' WHERE status = 'queued'`, and only one of them succeeds.

**A worker dies.** While a job runs, its worker writes a sign of life every 5 seconds. If there is none for 30 seconds, the run goes back into the queue. Perhaps the worker was only slow, and the job now runs twice. So each task gets the ID of the run, with which it can notice that.

**Errors.** We try again after 1, 2, 4 and 8 minutes. After that, the run is `failed`, and its owner hears about it.

### Trade-offs
- **Midnight.** Very many jobs are due at 0:00. We ask users whether "about midnight" is enough, and spread those over some minutes.
- **A queue with a delay or only the database?** Below some hundred jobs per second, workers can take runs straight from the database. That's one part less.
- **Time zones.** "Each day at 2:30" doesn't exist on one day in spring, and comes twice on one in autumn. We calculate each run in the zone of the user, and run it once.

=====
# Design an Online Judge
hard | Security, Messaging
from: leetcode

Design a site such as LeetCode, or CodeDex: people read problems, write code, and hear within seconds whether it's right. In contests, a ranking shows who is ahead.

- 500,000 people use it each day, and each submits 10 times.
- A contest has 100,000 participants for 90 minutes. Many submit in the same minutes.
- The code comes from strangers, and may be slow, endless or malicious.
- The ranking is at most some seconds old.

## Estimates
How many submissions come per second on an average day? | 5e5 * 10 / 1e5 | per second
In a contest, 100,000 people submit within 5 minutes. How many is that per second? | 1e5 / 300 | per second
A submission takes 2 seconds, and a server runs 8 at once. How many servers does this rush need? | 1e5 / 300 * 2 / 8 | servers

## Checklist
- Runs code from strangers in isolation, and names several limits
- Explains what happens with an endless loop, a fork bomb or a full disk
- Puts a queue between submitting and judging, and grows with its length
- Says how the result gets back to the browser
- Keeps the tests secret, and close to the judges
- Judges each submission again if a server fails, without counting it twice
- Uses a sorted set for the ranking
- Gives contests priority over other submissions
- Judges fairly, so that the same code always gets the same time

## Answer
### Requirements
Read, submit, get a result, ranking. Strange code may never reach our data or other people's code. In a rush, a result may take longer, but no submission may disappear.

### Estimates
- 500,000 × 10 / 100,000 = 50 per second
- 100,000 / 300 ≈ 330 per second
- × 2 / 8 ≈ 83 servers, which we need only for some minutes

### API
- `GET /problems?after=` and `GET /problems/{id}`
- `POST /submissions` with `{ problemId, language, code, contestId? }` answers 202 and an ID
- `GET /submissions/{id}`, and a WebSocket that tells the result
- `GET /contests/{id}/ranking?page=`

### Data
- `problems`, and their tests as files in an object store
- `submissions(id, userId, problemId, language, code, status, time, memory)`
- In Redis: a sorted set for each contest

### Drawing
```mermaid
flowchart TD
  B[Browser] --> P[Problems]
  B --> S[Submissions]
  S --> D[(Submissions)]
  S --> Q[[Queue]]
  Q --> J[Judges]
  J --> C[Container without network]
  J --> T[(Tests)]
  J -- result --> S
  S --> R[(Ranking)]
  S --> W[Live results]
  W --> B
```

### Deep dives
**Code from strangers.** Each submission gets a fresh container: no network, a user without rights, files that can only be read, and limits for time, memory, processes and output. Afterwards it's thrown away. An endless loop ends with "time limit exceeded", and a fork bomb hits the limit for processes. Containers share the kernel with the server. So judges run on machines of their own that can't reach the database, and a smaller layer such as gVisor is safer still.

**The rush.** Submitting only writes to the database and the queue, which is fast. New judges start when the queue grows, and before a contest, since we know when it begins. Submissions of a contest have their own queue, which is emptied first.

**A judge dies.** The queue gives the submission to another one after some time. The result is only written if there is none yet, so nobody gets points twice.

**The ranking.** The score is the points, minus a tiny part for the time. Redis finds the first 50 or the place of one person in a sorted set of 100,000 in well under a millisecond. It can be made again from the submissions.

### Trade-offs
- **Containers or virtual machines?** Machines isolate better, and take longer to start. Small ones, such as Firecracker, start in about 100 ms and are a good middle.
- **Asking or being told?** The browser could ask every 2 seconds, which is simpler. A WebSocket is faster and causes less traffic. We keep asking as a way out if the connection fails.
- **Fair times.** If 8 programs share a server, they slow each other down. So each gets its own core, and limits are well above what the reference solution needs.

=====
# Design an AI Chat Assistant
hard | Real Time, Machine Learning Systems
from: chatgpt

Design an app such as ChatGPT or Claude: people write with a language model, see the answer appear word by word, and go on with old chats. The model itself is given, and runs on your own GPUs.

- 200 million people use it each day, and each sends 5 messages.
- At the peak, 20,000 messages come per second.
- The first word appears within a second. A whole answer takes up to 30 seconds.
- A lost connection doesn't lose the answer.

## Estimates
How many messages come per second on average? | 2e8 * 5 / 1e5 / 1e3 | thousand per second
An answer takes 15 seconds on average. How many answers are being written at once at the peak? | 2e4 * 15 / 1e3 | thousand
A GPU writes 50 answers at the same time. How many GPUs does the peak need? | 2e4 * 15 / 50 | GPUs

## Checklist
- Sends the answer word by word, and names a way to do it
- Separates the connection to the user from the work on the GPU
- Goes on with an answer after a lost connection
- Explains why a GPU works on many requests at once
- Handles chats that are longer than the model can read
- Has a queue, with limits and priorities when there are too few GPUs
- Stops an answer when the user presses stop
- Checks questions and answers for harmful content
- Names the GPUs as the largest cost, and has an idea how to save them

## Answer
### Requirements
Chat, see the answer live, go on later. It has to be there always. If there is too much to do, people wait a bit, or paying users come first.

### Estimates
- 200 million × 5 / 100,000 = 10,000 per second
- 20,000 × 15 seconds = 300,000 answers at once
- / 50 = 6,000 GPUs

Everything else together costs little compared with this.

### API
- `POST /chats`, `GET /chats?before=` and `GET /chats/{id}/messages?before=`
- `POST /chats/{id}/messages` with `{ id, text }` returns the ID of an answer
- `GET /answers/{id}/live?after=` stays open and sends the words as events
- `DELETE /answers/{id}` stops it

### Data
- `chats(id, userId, title, updatedAt)`, split by user
- `messages(chatId, number, role, text)`, split by chat
- In Redis: a stream for each running answer, with each piece of text, which is deleted after some minutes

### Drawing
```mermaid
flowchart TD
  U[Browser] --> C[Chats]
  C --> D[(Chats and messages)]
  C --> Q[[Queue with priorities]]
  Q --> M[Model servers]
  M --> R[(Running answers)]
  R --> C
  M --> D
  S[Safety checks] -.-> C
```

### Deep dives
**A lost connection.** The model server doesn't know the user. It writes each piece into the stream of the answer. Any chat server can read this stream and pass it on as server-sent events. If the connection breaks, the browser connects again, perhaps to another server, and says which piece was the last. When the answer is complete, it's saved as a message.

**Many at once.** A GPU calculates the next word for 50 chats nearly as fast as for one. Waiting until 50 requests have come would be slow, and the longest answer would hold up all others. So after each word, finished answers leave and new ones join. This is called continuous batching.

**Long chats.** The model can only read a limited number of words, and each costs time. We send the newest messages in full, and a summary of the older ones. The beginning is often the same as last time. If the chat goes to the same GPU again, its results from then can be used again.

**Too few GPUs.** The queue has places for paying users first. Each person has a limit. If the wait would be longer than some seconds, we offer a smaller model instead.

### Trade-offs
- **Streaming** makes checks harder, since part of the answer is already on the screen. We check the question before, and the answer piece by piece, and take it back if needed.
- **Server-sent events or WebSockets?** Words only go in one direction, so events are enough, and pass through every proxy.
- **Smaller models** for easy questions save the most. But something has to decide what is easy, and will sometimes be wrong.
