# Design a URL Shortener
easy | Caching, Databases
from: url-shortener

Design a service such as Bitly: it turns a long address into a short one, and sends everybody who opens the short one to the long one.

- 100 million people use it each day. Each opens about one short link a day.
- For each new link, 100 links are opened.
- A link may have a name of the user's choice and a date on which it ends.
- Opening a link has to take less than 200 ms, and no link may ever be lost.

Accounts and statistics aren't needed.

## Estimates
How many links are opened per second on average? | 1e8 / 1e5 | per second
How many new links are saved per second on average? | 1e8 / 1e5 / 100 | per second
A saved link needs about 500 bytes. How much do 1 billion links need? | 1e9 * 500 / 1e9 | GB

## Checklist
- Says that reads are far more common than writes, and designs for reads first
- Explains how two links never get the same short code, also with several servers
- Checks that the codes are long enough for years of links
- Chooses between 301 and 302, and says what the browser remembers
- Puts a cache in front of the database, and says what happens if it is empty
- Says how the database is copied or split, and by which key
- Handles names that are taken, and links that have ended
- Thinks about codes that can be guessed, or about links to harmful pages

## Answer
### Requirements
Make a short link, open it, optional own name and end date. It has to be fast and always there. It is fine if a new link works everywhere only after a second. Losing one isn't.

### Estimates
- 100 million / 100,000 seconds = 1,000 opened per second, perhaps 10,000 at the peak
- A hundredth of that is saved: 10 per second
- 1 billion × 500 bytes = 500 GB, which fits on one server

Writes are no problem at all. Everything is about reads.

### API
- `POST /links` with `{ url, name?, endsAt? }` returns the short link, or 409 if the name is taken
- `GET /{code}` answers with 302 and the long address, or with 404

### Data
One table: `links(code, url, userId, createdAt, endsAt)` with `code` as the key. We only ever look up by code, so a key-value store works as well as SQL.

### Drawing
```mermaid
flowchart TD
  U[Browser] --> L[Load balancer]
  L --> R[Open links]
  L --> W[Make links]
  R --> C[(Cache)]
  R --> D[(Copies)]
  W --> N[(Counter)]
  W --> M[(Main database)]
  M -.-> D
```

### Deep dives
**Unique codes.** A counter in Redis gives each new link a number, which we write with 62 letters and digits. Seven characters are enough for 62⁷, about 3.5 trillion links. Each server takes 1,000 numbers at once, so the counter is rarely asked and may be away for a moment. Numbers in a row can be guessed, so we mix them with a fixed, reversible step before we write them.

**Fast reads.** The cache keeps the links that are opened most and drops those that nobody has used for longest. If a link isn't there, we read it from a copy of the database and put it in. A new link may not have reached the copies yet, so after a miss there we ask the main database once.

### Trade-offs
- **Counter or random codes?** Random ones can't be guessed, but each needs a check for whether it is taken. Hashes of the address have the same problem.
- **301 or 302?** A browser remembers 301, which saves us requests. But then we can't change or end a link, and never see the click. We take 302.
- **Ten times as big?** Split the table by code. Each lookup still goes to a single part.

=====
# Design an API Rate Limiter
medium | Caching, Networks
from: numbers:rate-limiter-memory
more: rate-limiter

Your public API needs limits, such as 100 requests per minute for each client. Whoever sends more gets an error until they wait.

- 10 million clients send something within the same minute.
- At the peak, 1 million requests arrive per second, at many gateways at once.
- The check may add at most 10 ms to a request.
- Limits differ by client and by address, and change without a restart.

## Estimates
For each client, you store an ID, the tokens left and a time: 8 bytes each, and 40 more that the store itself needs. How much memory do 10 million clients take? | 1e7 * 64 / 1e6 | MB
You store the time of each of the last 100 requests instead, with 8 bytes each, next to the same 64 bytes. How much memory is it now? | 1e7 * 864 / 1e9 | GB
One node of the store checks 100,000 requests per second. How many nodes does the peak need at least? | 1e6 / 1e5 | nodes

## Checklist
- Says who is counted: a user, a key or an address, and why an address alone isn't fair
- Compares at least two algorithms and chooses one
- Keeps the count where all gateways see it
- Reads and changes the count in one step, so that two requests can't both take the last token
- Returns 429, and says when to try again
- Decides what happens if the store can't be reached
- Says how rules are changed and how they reach the gateways
- Spreads clients over several nodes

## Answer
### Requirements
Recognise the client, find its limit, allow or refuse. It has to be fast and always there. It doesn't have to be exact: letting 102 requests through is fine, and refusing everybody isn't.

### Estimates
- Token bucket: 10 million × 64 bytes = 640 MB
- All times: 10 million × 864 bytes = 8.64 GB, more than 13 times as much
- 1 million / 100,000 = 10 nodes, so we split because of the requests and not because of the memory

### API
It is a step in the gateway, not a service for users: `allow(clientId, rule)` returns whether the request may go on, how many are left and when there will be more. A refused client sees `429 Too Many Requests` with `Retry-After`.

### Data
- In Redis: `limit:{clientId}:{rule}` with the tokens and the time of the last change. It disappears by itself once the bucket would be full again.
- In a database: the rules. Each gateway keeps a copy in memory and hears about changes.

### Drawing
```mermaid
flowchart TD
  C[Client] --> G[Gateway]
  G --> S[(Redis nodes)]
  G --> A[Services]
  P[Admin panel] --> D[(Rules)]
  D -.-> G
```

### Deep dives
**Token bucket.** Each client has a bucket of 100 tokens, and a request takes one. We don't fill it with a timer: when a request arrives, we calculate how many tokens came since the last one. Short bursts are allowed, and the average stays right.

**Two gateways at once.** If both read "1 left" and then both write "0", two requests pass. So reading, calculating and writing happen in one small Lua script, which Redis runs without interruption.

**Many nodes.** The client's ID decides the node, so all counts of one client are together. Each node has a copy that takes over.

### Trade-offs
- **Open or closed?** If Redis is away, we let requests through, and each gateway counts on its own for a while. For logins, we would rather refuse.
- **Other algorithms.** Counting per minute is the simplest, but allows 200 requests around the full minute. A list of times is exact and needs 13 times the memory.
- **Where?** In the gateway, services never see the extra requests. But a limit that depends on the content of a request belongs in the service.

=====
# Design a Distributed Cache
hard | Caching, Distributed Systems
from: distributed-cache

Design a cache such as Redis that is spread over many servers: set, get and delete a value by its key.

- It holds up to 1 TB, and answers 100,000 requests per second.
- Each request takes less than 10 ms.
- Values can have a time to live. If the memory is full, those go that were unused for longest.
- Servers come, go and fail, without a break for everybody else.

## Estimates
One server answers 20,000 requests per second. How many servers do the requests need? | 1e5 / 2e4 | servers
One server has 24 GB of memory for values. How many servers does 1 TB need? | 1000 / 24 | servers
50 servers share the keys evenly, and one is added. With consistent hashing, which share of the keys moves? | 100 / 51 | %

## Checklist
- Finds out whether memory or requests decide the number of servers
- Explains how get, set and removing the oldest value all take constant time
- Uses consistent hashing, and says what is wrong with the rest of a division
- Uses virtual nodes, so that servers get about the same share
- Keeps copies, and says what can get lost when a server fails
- Says how values that have ended disappear
- Has an answer for one key that everybody reads
- Says how clients find the right server

## Answer
### Requirements
Set, get, delete, a time to live, and a limit for the memory. A cache may be a bit out of date and may lose values, since the database has them. It may not be slow.

### Estimates
- 100,000 / 20,000 = 5 servers for the requests
- 1,000 GB / 24 GB ≈ 42 servers for the memory, so about 50 with some space

Memory decides, and each server has little to do.

### API
- `set(key, value, seconds?)`
- `get(key)` returns the value or nothing
- `delete(key)`

### Data
On each server, a hash map leads from the key to an entry in a list that is linked in both directions. Whatever is used moves to the front, and the last entry goes first. So everything takes constant time.

### Drawing
```mermaid
flowchart TD
  A[Service with the client] --> R[Ring of hashes]
  R --> S1[Server 1]
  R --> S2[Server 2]
  R --> S3[Server 3]
  S1 -.-> C1[Copy of 1]
  S2 -.-> C2[Copy of 2]
  S3 -.-> C3[Copy of 3]
  M[Watcher] -.-> R
```
The client library knows the ring and asks the right server at once.

### Deep dives
**Which server has the key?** With `hash(key) % 50`, nearly every key would move when a server is added, and all requests would hit the database. On a ring, each server owns a stretch, and a new one takes over only 1 / 51 of the keys. Each server is on the ring at about 100 places, so that the stretches are even, and the keys of one that fails go to many others.

**A server fails.** Each one sends its changes to a copy without waiting. If it stops answering, the watchers agree on that and make the copy the new owner. The last few changes may be lost.

**Time to live.** We check on each `get`, and a small job also looks at some random keys, since values that nobody asks for would stay forever.

**One very popular key.** Store it as `key#1` to `key#5` on different servers, and read a random one. Or keep it in the memory of the service for a second.

### Trade-offs
- **Waiting for the copy** loses nothing, but makes each `set` slower. For a cache, that isn't worth it.
- **Client library or proxy?** The library saves a step. A proxy is easier if services use many languages.
- **Ten times the requests?** The 50 servers can do it. Ten times the data needs ten times the servers.

=====
# Design a Generator of Unique IDs
medium | Distributed Systems, Databases

Many services in several data centers need IDs for orders, messages and posts.

- Each ID is unique, a number of at most 64 bits, and newer ones are larger, at least roughly.
- At the peak, 2 million IDs are needed per second, each within a few milliseconds.
- It goes on if single servers or connections fail.

## Estimates
41 bits hold the milliseconds since a start that you choose. For how many years is that enough? | 2**41 / 1000 / 86400 / 365 | years
12 bits count the IDs of one machine in one millisecond. How many can one machine make per second? | 4096 * 1000 | per second
10 bits are for the number of the machine. How many machines can there be? | 1024 | machines

## Checklist
- Asks what the IDs are for, and whether they have to be in order
- Says why a counter in one database isn't enough
- Divides the 64 bits, and calculates how long and for how many machines they last
- Says how a machine gets a number that no other has
- Handles a clock that goes backwards
- Handles more IDs in a millisecond than the counter has
- Compares with random IDs, such as UUIDs
- Mentions that such IDs tell when something was made

## Answer
### Requirements
Unique without exception, 64 bits, roughly in the order of time. "Roughly" is important: a strict order over all data centers would need one place that everybody asks.

### Estimates
- 2⁴¹ ms ≈ 69.7 years
- 2¹² = 4,096 per millisecond, so about 4.1 million per second for each machine
- 2¹⁰ = 1,024 machines

One machine could nearly serve everybody. We need several only because one can fail.

### API
`nextId()` returns a number. It is a library inside each service, so no request over the network is needed. JavaScript can't hold 64 bits exactly, so the API sends IDs as text.

### Data
One bit stays 0, then 41 bits of time, 10 bits for the machine and 12 bits that count. Since the time comes first, sorting by ID is sorting by time. Databases like this too: new rows go to the end of the index.

### Drawing
```mermaid
flowchart TD
  Z[(Numbers of machines)] -. once at the start .-> A
  Z -.-> B
  A[Order service 1] --> G1[Library]
  B[Order service 2] --> G2[Library]
  G1 --> D[(Database)]
  G2 --> D
```

### Deep dives
**The number of the machine.** When a service starts, it borrows a free number from a store such as etcd, and renews it every few seconds. If it can't renew it, it stops making IDs before the number is given to another. Without this, two machines could make the same ID.

**The clock goes back.** Clocks are corrected now and then. The library remembers the last time it used. If the clock is a few milliseconds behind that, it waits. If it is more, it refuses and reports it.

**The counter is full.** After 4,096 IDs in one millisecond, it waits for the next.

### Trade-offs
- **UUIDs** need no coordination at all, but have 128 bits. Random ones are in no order, which makes indexes larger and slower. Version 7 begins with the time, and is the best choice if 128 bits are fine.
- **A database that hands out ranges** of 1,000 numbers is simple and has no trouble with clocks. But the order is only per range, and the database has to be there.
- **They tell something.** Anybody can read from an ID when it was made. If that matters, show users another, random one.

=====
# Design a Message Queue
hard | Messaging, Distributed Systems

Design a system such as Kafka. Services write messages to a topic, and other services read them, each at its own speed.

- 1 million messages arrive per second, each with 1 KB.
- Messages are kept for 7 days, in 3 copies, so that readers can also start again from an earlier place.
- Messages with the same key are read in the order in which they were written.
- A message that was confirmed may not be lost if one server fails.

## Estimates
How much data arrives per second, without copies? | 1e6 * 1e3 / 1e9 | GB
How much storage do 7 days with 3 copies need? | 1e9 * 1e5 * 7 * 3 / 1e15 | PB
A partition takes 10 MB per second. How many partitions are needed at least? | 1e9 / 1e7 | partitions

## Checklist
- Splits topics into partitions, and promises the order only within one
- Says how the key decides the partition
- Explains why adding to the end of a file is fast
- Keeps copies, and says when a message counts as written
- Lets readers remember their own place, and share the partitions in a group
- Explains at least once and at most once, and what readers do about doubles
- Says who notices that a leader failed, and how the next one is chosen
- Handles readers that are too slow, or messages that fail again and again

## Answer
### Requirements
Write, read in order per key, read again, keep for a week. It has to take a lot of data and lose nothing that was confirmed. A delay of some milliseconds is fine.

### Estimates
- 1 million × 1 KB = 1 GB per second
- × 100,000 seconds × 7 days × 3 copies ≈ 2.1 PB
- 1 GB / 10 MB = 100 partitions, better 200 to have space

With 20 TB on each server, that is more than 100 servers: the week of storage decides, not the speed.

### API
- `send(topic, key, message)` returns the partition and the place in it
- `read(topic, group)` returns the next messages of the partitions that this reader has
- `commit(group, partition, place)` says what is done

### Data
A partition is a file to which we only add. Every gigabyte a new file begins, and a small index says where which place is. After 7 days, we delete whole files. Who leads which partition, and how far each group has read, is stored apart from that.

### Drawing
```mermaid
flowchart TD
  P[Writers] --> L1[Leader of partition 1]
  P --> L2[Leader of partition 2]
  L1 -.-> F1[Two copies]
  L2 -.-> F2[Two copies]
  L1 --> A[Reader A]
  L2 --> B[Reader B]
  K[Controllers] -.-> L1
  K -.-> L2
```

### Deep dives
**Why is a disk fast enough?** We only write at the end and mostly read in order, so a disk never has to jump. Messages travel in batches, and what was just written is still in the memory of the operating system.

**When is it written?** The leader confirms once the copies that keep up have it too. If it fails, the controllers choose one of those, so nothing that was confirmed is missing. The controllers themselves agree by majority, such as with Raft.

**Readers in a group.** Each partition belongs to one reader of a group, which keeps the order. If one fails, the others take its partitions and go on from the last `commit`. Whatever was done but not committed comes again: at least once. So readers should notice doubles, for example by the ID of an order.

### Trade-offs
- **Order or speed?** One partition would keep everything in order, and only one reader could work.
- **Confirm early** is faster, but loses the newest messages if the leader fails then. For clicks that's fine, for payments it isn't.
- **Messages that always fail** would block their partition. After a few tries, they go to another topic where people look at them.
